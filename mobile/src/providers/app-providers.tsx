import type { PropsWithChildren } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';

import { InitializationState } from '@/components/InitializationState';
import { AppChangeBus } from '@/application/change-bus';
import { CoreService, type ChangeTopic } from '@/application/core-service';
import { openAppDatabase } from '@/data/database/open-database';
import { SqliteCoreRepository } from '@/data/repositories/sqlite-core-repository';
import { runSqliteIntegrationSuite } from '@/dev/sqlite-integration-suite';
import { CryptoIdGenerator, SystemClock } from '@/utils/system-platform';

type DatabaseContextValue = {
  changes: AppChangeBus;
  database: SQLiteDatabase;
  services: CoreService;
};

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export function useAppDatabase(): SQLiteDatabase {
  const value = useContext(DatabaseContext);
  if (!value) {
    throw new Error('useAppDatabase must be used inside AppProviders');
  }
  return value.database;
}

export function useAppServices(): CoreService {
  const value = useContext(DatabaseContext);
  if (!value) {
    throw new Error('useAppServices must be used inside AppProviders');
  }
  return value.services;
}

export function useChangeRevision(...topics: ChangeTopic[]): number {
  const value = useContext(DatabaseContext);
  const [revision, setRevision] = useState(0);
  const topicKey = topics.join('|');

  useEffect(() => {
    if (!value) return;
    const selected = new Set(topicKey.split('|'));
    return value.changes.subscribe((changed) => {
      if (changed.some((topic) => selected.has(topic))) {
        setRevision((current) => current + 1);
      }
    });
  }, [topicKey, value]);

  return revision;
}

export function AppProviders({ children }: PropsWithChildren) {
  const [attempt, setAttempt] = useState(0);
  const [database, setDatabase] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let opened: SQLiteDatabase | null = null;

    openAppDatabase()
      .then(async (nextDatabase) => {
        opened = nextDatabase;
        if (cancelled) {
          await nextDatabase.closeAsync();
          return;
        }

        setDatabase(nextDatabase);
        if (__DEV__ && process.env.EXPO_PUBLIC_DB_TEST_MODE === '1') {
          const result = await runSqliteIntegrationSuite();
          console.info('SQLITE_SMOKE_RESULT', JSON.stringify(result));
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : '알 수 없는 초기화 오류');
        }
      });

    return () => {
      cancelled = true;
      if (opened) {
        void opened.closeAsync();
      }
    };
  }, [attempt]);

  const value = useMemo(() => {
    if (!database) return null;
    const clock = new SystemClock();
    const ids = new CryptoIdGenerator();
    const changes = new AppChangeBus();
    const repository = new SqliteCoreRepository(database, clock, ids);
    return {
      changes,
      database,
      services: new CoreService(repository, clock, ids, changes),
    };
  }, [database]);

  const retry = () => {
    setDatabase(null);
    setError(null);
    setAttempt((value) => value + 1);
  };

  if (error) {
    return <InitializationState error={error} onRetry={retry} />;
  }
  if (!value) {
    return <InitializationState />;
  }

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>;
}
