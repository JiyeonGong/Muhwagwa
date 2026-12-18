import type { SQLiteDatabase } from 'expo-sqlite';

let writeQueue: Promise<void> = Promise.resolve();

export function runWriteTransaction<T>(
  database: SQLiteDatabase,
  task: (database: SQLiteDatabase) => Promise<T>,
): Promise<T> {
  const operation = writeQueue.then(async () => {
    let completed = false;
    let result!: T;

    await database.withTransactionAsync(async () => {
      result = await task(database);
      completed = true;
    });

    if (!completed) {
      throw new Error('Transaction completed without a result');
    }

    return result;
  });

  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}
