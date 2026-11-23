import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';

export type { SQLiteDatabase } from 'expo-sqlite';
export { emitChange, subscribeToChanges } from './events';

const DB_NAME = 'studymate.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Opens (once) and migrates the local database. All repositories go through this. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await runMigrations(db);
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  await getDb();
}

/** Runs `fn` inside a transaction so related changes succeed or fail together. */
export async function transaction<T>(fn: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const db = await getDb();
  let result!: T;
  await db.withTransactionAsync(async () => {
    result = await fn(db);
  });
  return result;
}
