import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { openAppDatabase } from '@/data/database/open-database';
import { EXPECTED_TABLES } from '@/data/database/schema-v1';
import { runWriteTransaction } from '@/data/database/transaction-runner';
import { SqliteCoreRepository } from '@/data/repositories/sqlite-core-repository';
import {
  enqueueResearchEvent,
  setResearchConsent,
} from '@/data/events/event-outbox';
import { toLocalDate } from '@/utils/system-platform';

type Check = {
  name: string;
  passed: boolean;
};

type TableRow = {
  name: string;
};

type NumberRow = {
  count: number;
};

type StringRow = {
  value_json: string;
};

type UserVersionRow = {
  user_version: number;
};

type JournalModeRow = {
  journal_mode: string;
};

class IntegrationClock {
  now(): Date {
    return new Date('2026-01-01T03:00:00.000Z');
  }

  timeZone(): string {
    return 'Asia/Seoul';
  }
}

class IntegrationIds {
  private next = 0;

  create(): string {
    this.next += 1;
    return `integration-id-${this.next}`;
  }
}

export type SqliteIntegrationResult = {
  checks: Check[];
  databaseVersion: number;
  passed: boolean;
  tableCount: number;
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function expectSqliteFailure(task: () => Promise<unknown>): Promise<void> {
  let failed = false;
  try {
    await task();
  } catch {
    failed = true;
  }
  assert(failed, 'Expected SQLite operation to fail');
}

async function checkSchema(database: SQLiteDatabase, checks: Check[]): Promise<void> {
  const rows = await database.getAllAsync<TableRow>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const tables = rows.map((row) => row.name);
  const expected = [...EXPECTED_TABLES].sort();
  assert(JSON.stringify(tables) === JSON.stringify(expected), 'Schema table list does not match');
  checks.push({ name: 'schema has 13 expected tables', passed: true });

  const version = await database.getFirstAsync<UserVersionRow>('PRAGMA user_version');
  assert(version?.user_version === 1, 'Database version should be 1');
  checks.push({ name: 'migration sets user_version=1', passed: true });

  const journal = await database.getFirstAsync<JournalModeRow>('PRAGMA journal_mode');
  assert(journal?.journal_mode.toLowerCase() === 'wal', 'Journal mode should be WAL');
  checks.push({ name: 'journal mode is WAL', passed: true });
}

async function checkConstraints(database: SQLiteDatabase, checks: Check[]): Promise<void> {
  const now = '2026-01-01T00:00:00.000Z';

  await expectSqliteFailure(() =>
    database.runAsync(
      `INSERT INTO goals (
        id, direction_id, title, kind, state, start_local_date,
        completion_policy, timezone, created_at, updated_at
      ) VALUES (?, ?, ?, 'finite', 'draft', '2026-01-01', 'manual', 'Asia/Seoul', ?, ?)`,
      'bad-goal',
      'missing-direction',
      'Foreign key test',
      now,
      now,
    ),
  );
  checks.push({ name: 'foreign keys are enforced', passed: true });

  await database.runAsync(
    `INSERT INTO goals (
      id, title, kind, state, start_local_date,
      completion_policy, timezone, created_at, updated_at
    ) VALUES (?, ?, 'finite', 'draft', '2026-01-01', 'manual', 'Asia/Seoul', ?, ?)`,
    'goal-1',
    'Constraint test',
    now,
    now,
  );
  await database.runAsync(
    `INSERT INTO goal_revisions (
      id, goal_id, sequence_no, revision_type, effective_at,
      actor, after_json, created_at
    ) VALUES (?, ?, 1, 'initial', ?, 'user', '{}', ?)`,
    'revision-1',
    'goal-1',
    now,
    now,
  );
  await database.runAsync(
    `INSERT INTO actions (
      id, goal_id, title, measurement_type, is_primary, status, created_at, updated_at
    ) VALUES (?, ?, ?, 'completion', 1, 'active', ?, ?)`,
    'action-1',
    'goal-1',
    'First primary',
    now,
    now,
  );
  await expectSqliteFailure(() =>
    database.runAsync(
      `INSERT INTO actions (
        id, goal_id, title, measurement_type, is_primary, status, created_at, updated_at
      ) VALUES (?, ?, ?, 'completion', 1, 'active', ?, ?)`,
      'action-2',
      'goal-1',
      'Second primary',
      now,
      now,
    ),
  );
  checks.push({ name: 'partial unique index limits active primary action', passed: true });
}

async function checkRollback(database: SQLiteDatabase, checks: Check[]): Promise<void> {
  try {
    await runWriteTransaction(database, async (transaction) => {
      await transaction.runAsync(
        'INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
        'rollback-test',
        'true',
        '2026-01-01T00:00:00.000Z',
      );
      throw new Error('rollback requested');
    });
  } catch (error) {
    assert(error instanceof Error && error.message === 'rollback requested', 'Unexpected rollback error');
  }

  const row = await database.getFirstAsync<StringRow>(
    'SELECT value_json FROM app_settings WHERE key = ?',
    'rollback-test',
  );
  assert(row === null, 'Rolled back row should not exist');
  checks.push({ name: 'transaction rolls back all writes', passed: true });
}

async function checkConsentOutbox(database: SQLiteDatabase, checks: Check[]): Promise<void> {
  const event = {
    consentVersion: 'v1',
    eventId: 'event-1',
    eventName: 'database_smoke',
    eventVersion: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    properties: { source: 'integration' },
  } as const;

  const beforeConsent = await enqueueResearchEvent(database, event);
  assert(beforeConsent === false, 'Event should not enqueue without consent');

  await setResearchConsent(
    database,
    { granted: true, version: 'v1' },
    'participant-smoke',
    event.occurredAt,
  );
  assert(await enqueueResearchEvent(database, event), 'Event should enqueue with consent');
  assert(await enqueueResearchEvent(database, event), 'Duplicate event should be idempotent');

  const count = await database.getFirstAsync<NumberRow>(
    'SELECT COUNT(*) AS count FROM analytics_events WHERE event_id = ?',
    event.eventId,
  );
  assert(count?.count === 1, 'Duplicate event should only be stored once');
  checks.push({ name: 'consent-gated event outbox is idempotent', passed: true });
}

async function checkCoreFlow(database: SQLiteDatabase, checks: Check[]): Promise<string> {
  const repository = new SqliteCoreRepository(database, new IntegrationClock(), new IntegrationIds());
  const goalId = await repository.createGoal(
    {
      actionTitle: 'Write ten minutes',
      completionPolicy: 'manual',
      directionTitle: 'Create consistently',
      goalKind: 'ongoing',
      goalTitle: 'Daily writing',
      ifThenCueText: 'after breakfast',
      measurementType: 'duration',
      plannedValue: 10,
      scheduleKind: 'one_time',
      startLocalDate: '2026-01-01',
      timeZone: 'Asia/Seoul',
      unit: 'minutes',
    },
    true,
  );

  const initial = await repository.listToday('2026-01-01');
  assert(initial.length === 1 && !initial[0].outcome, 'Today should contain one unrecorded action');
  const occurrenceId = initial[0].id;

  const completed = {
    actionLocalDate: '2026-01-01',
    actualValue: 10,
    idempotencyKey: 'core-log-1',
    occurrenceId,
    outcome: 'completed' as const,
  };
  await repository.saveLog(completed);
  await repository.saveLog(completed);
  let logCount = await database.getFirstAsync<NumberRow>(
    'SELECT COUNT(*) AS count FROM action_log_versions WHERE occurrence_id = ?',
    occurrenceId,
  );
  assert(logCount?.count === 1, 'Duplicate log request should only create one version');

  await repository.saveLog({
    ...completed,
    actualValue: 5,
    expectedVersion: 1,
    idempotencyKey: 'core-log-2',
    outcome: 'partial',
  });
  let current = await repository.getOccurrence(occurrenceId);
  assert(current?.outcome === 'partial' && current.version === 2, 'Correction should replace active log');

  await repository.deleteLog(occurrenceId, 'core-log-delete', 2);
  current = await repository.getOccurrence(occurrenceId);
  assert(!current?.outcome, 'Deleted log should derive as unrecorded');

  await repository.saveLog({ ...completed, idempotencyKey: 'core-log-3' });
  current = await repository.getOccurrence(occurrenceId);
  assert(current?.outcome === 'completed' && current.version === 4, 'Logging after delete should append a version');

  const detail = await repository.getGoalDetail(goalId);
  assert(detail?.executionCount === 1 && detail.completedCount === 1, 'Progress should count only latest effective log');
  logCount = await database.getFirstAsync<NumberRow>(
    "SELECT COUNT(*) AS count FROM action_log_versions WHERE occurrence_id = ? AND version_status = 'active'",
    occurrenceId,
  );
  assert(logCount?.count === 1, 'Occurrence should have one active log');
  checks.push({ name: 'core goal-occurrence-log-correction flow is atomic and idempotent', passed: true });
  return goalId;
}

export async function runSqliteIntegrationSuite(): Promise<SqliteIntegrationResult> {
  const name = `behavior-integration-${Date.now()}.db`;
  const checks: Check[] = [];
  let database: SQLiteDatabase | null = null;

  try {
    database = await openAppDatabase(name);
    await checkSchema(database, checks);
    await checkConstraints(database, checks);
    await checkRollback(database, checks);
    await checkConsentOutbox(database, checks);
    const coreGoalId = await checkCoreFlow(database, checks);

    assert(
      toLocalDate(new Date('2026-01-01T15:30:00.000Z'), 'Asia/Seoul') === '2026-01-02',
      'Timezone conversion should cross the local date boundary',
    );
    checks.push({ name: 'date-fns/tz works in the Hermes runtime', passed: true });

    await database.runAsync(
      'INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
      'persistence-test',
      JSON.stringify('persisted'),
      '2026-01-01T00:00:00.000Z',
    );
    await database.closeAsync();
    database = await openAppDatabase(name);
    const persisted = await database.getFirstAsync<StringRow>(
      'SELECT value_json FROM app_settings WHERE key = ?',
      'persistence-test',
    );
    assert(persisted?.value_json === JSON.stringify('persisted'), 'Data should persist after reopen');
    checks.push({ name: 'data persists after database reopen', passed: true });

    const reopenedRepository = new SqliteCoreRepository(
      database,
      new IntegrationClock(),
      new IntegrationIds(),
    );
    const reopenedGoal = await reopenedRepository.getGoalDetail(coreGoalId);
    assert(reopenedGoal?.completedCount === 1, 'Core flow should persist after database reopen');
    checks.push({ name: 'core flow persists after database reopen', passed: true });

    return {
      checks,
      databaseVersion: 1,
      passed: checks.every((check) => check.passed),
      tableCount: EXPECTED_TABLES.length,
    };
  } finally {
    if (database) {
      await database.closeAsync();
    }
    await SQLite.deleteDatabaseAsync(name).catch(() => undefined);
  }
}
