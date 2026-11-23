import type { SQLiteDatabase } from 'expo-sqlite';
import { SCHEMA_V1 } from './schema';

/**
 * Versioned migrations driven by PRAGMA user_version.
 * Migrations are additive and never drop user tables, so existing records survive upgrades.
 * To add a migration: append `{ version: n, up: [...sql] }`.
 */
interface Migration {
  version: number;
  up: string[];
}

const MIGRATIONS: Migration[] = [{ version: 1, up: SCHEMA_V1 }];

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    await db.withTransactionAsync(async () => {
      for (const sql of m.up) await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${m.version}`);
    });
  }
}
