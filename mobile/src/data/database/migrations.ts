import type { SQLiteDatabase } from 'expo-sqlite';

import { DATABASE_VERSION, SCHEMA_V1 } from '@/data/database/schema-v1';

type UserVersionRow = {
  user_version: number;
};

type ForeignKeyViolation = {
  table: string;
};

export async function migrateDatabase(database: SQLiteDatabase): Promise<void> {
  const versionRow = await database.getFirstAsync<UserVersionRow>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error(
      `Database version ${currentVersion} is newer than supported version ${DATABASE_VERSION}`,
    );
  }

  if (currentVersion < 1) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(SCHEMA_V1);
      await database.execAsync('PRAGMA user_version = 1');
    });
  }

  const violations = await database.getAllAsync<ForeignKeyViolation>('PRAGMA foreign_key_check');
  if (violations.length > 0) {
    throw new Error(`Foreign key check failed for ${violations.length} row(s)`);
  }
}
