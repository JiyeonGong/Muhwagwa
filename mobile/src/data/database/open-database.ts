import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDatabase } from '@/data/database/migrations';

export const DATABASE_NAME = 'behavior-mvp.db';

export async function openAppDatabase(
  databaseName: string = DATABASE_NAME,
): Promise<SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(databaseName);

  await database.execAsync('PRAGMA journal_mode = WAL');
  await database.execAsync('PRAGMA foreign_keys = ON');
  await migrateDatabase(database);

  return database;
}

export async function deleteAppDatabase(databaseName: string = DATABASE_NAME): Promise<void> {
  await SQLite.deleteDatabaseAsync(databaseName);
}
