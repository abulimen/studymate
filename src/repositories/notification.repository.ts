import { getDb } from '@/database';

export interface NotificationRecord {
  id: number;
  reference_type: string;
  reference_id: number;
  notification_type: string;
  scheduled_at: string | null;
  notification_identifier: string;
  is_enabled: number;
}

export async function addRecord(r: {
  reference_type: string;
  reference_id: number;
  notification_type: string;
  scheduled_at: string | null;
  notification_identifier: string;
}): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO notifications (reference_type, reference_id, notification_type, scheduled_at, notification_identifier, is_enabled, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
    [r.reference_type, r.reference_id, r.notification_type, r.scheduled_at, r.notification_identifier, new Date().toISOString()]
  );
}

export async function getRecordsFor(type: string, id: number): Promise<NotificationRecord[]> {
  const db = await getDb();
  return db.getAllAsync<NotificationRecord>(
    'SELECT * FROM notifications WHERE reference_type = ? AND reference_id = ?',
    [type, id]
  );
}

export async function getAllRecords(): Promise<NotificationRecord[]> {
  const db = await getDb();
  return db.getAllAsync<NotificationRecord>('SELECT * FROM notifications');
}

export async function deleteRecordsFor(type: string, id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notifications WHERE reference_type = ? AND reference_id = ?', [type, id]);
}

export async function deleteAllRecords(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notifications');
}
