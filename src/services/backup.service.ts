import { getDb, emitChange, transaction } from '@/database';
import { TABLES_IN_ORDER } from '@/database/schema';
import * as files from './file.service';
import * as notifications from './notification.service';
import { rescheduleAll } from './reminders.service';
import { clearAllStorage } from './preferences.service';

const FORMAT = 'studymate-backup';

interface BackupFile {
  format: string;
  version: number;
  exportedAt: string;
  tables: Record<string, Record<string, unknown>[]>;
}

/** Serialises every table to JSON and opens the share sheet so the user can store it safely. */
export async function exportData(): Promise<void> {
  const db = await getDb();
  const tables: BackupFile['tables'] = {};
  for (const t of TABLES_IN_ORDER) {
    tables[t] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${t}`);
  }
  const payload: BackupFile = { format: FORMAT, version: 1, exportedAt: new Date().toISOString(), tables };
  const stamp = new Date().toISOString().slice(0, 10);
  const uri = files.writeCacheFile(`studymate-backup-${stamp}.json`, JSON.stringify(payload, null, 2));
  await files.shareFile(uri, 'application/json', 'Export StudyMate data');
}

/** Replaces all current data with the contents of a backup file. Runs in one transaction. */
export async function restoreFromFile(uri: string): Promise<{ records: number }> {
  let parsed: BackupFile;
  try {
    parsed = JSON.parse(await files.readTextFile(uri));
  } catch {
    throw new Error('That file could not be read as a StudyMate backup.');
  }
  if (parsed.format !== FORMAT || typeof parsed.tables !== 'object' || !parsed.tables)
    throw new Error('This is not a valid StudyMate backup file.');

  let records = 0;
  await transaction(async (db) => {
    for (const t of [...TABLES_IN_ORDER].reverse()) await db.runAsync(`DELETE FROM ${t}`);
    await db.runAsync('DELETE FROM notifications');
    for (const t of TABLES_IN_ORDER) {
      const rows = parsed.tables[t] ?? [];
      for (const row of rows) {
        const cols = Object.keys(row);
        // column names come from a file, so only accept plain identifiers; values are always bound parameters
        if (!cols.length || !cols.every((c) => /^[a-z_]+$/.test(c))) throw new Error('Backup contains invalid data.');
        await db.runAsync(
          `INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
          cols.map((c) => row[c] as string | number | null)
        );
        records++;
      }
    }
  });
  await rescheduleAll();
  emitChange();
  return { records };
}

/** Permanently deletes ALL data: database rows, managed files, reminders and preferences. */
export async function deleteAllData(): Promise<void> {
  await notifications.cancelEverything();
  await transaction(async (db) => {
    for (const t of [...TABLES_IN_ORDER].reverse()) await db.runAsync(`DELETE FROM ${t}`);
    await db.runAsync('DELETE FROM notifications');
  });
  files.deleteManagedDirectories();
  await clearAllStorage();
  emitChange();
}
