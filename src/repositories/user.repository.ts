import { emitChange, getDb } from '@/database';
import type { UserProfile } from '@/types';

export async function getProfile(): Promise<UserProfile | null> {
  const db = await getDb();
  return db.getFirstAsync<UserProfile>('SELECT * FROM users ORDER BY id LIMIT 1');
}

export async function saveProfile(
  data: Pick<UserProfile, 'full_name' | 'institution' | 'department' | 'academic_level'>
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await getProfile();
  if (existing) {
    await db.runAsync(
      'UPDATE users SET full_name = ?, institution = ?, department = ?, academic_level = ?, updated_at = ? WHERE id = ?',
      [data.full_name.trim(), data.institution.trim(), data.department.trim(), data.academic_level, now, existing.id]
    );
  } else {
    await db.runAsync(
      'INSERT INTO users (id, full_name, institution, department, academic_level, created_at, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?)',
      [data.full_name.trim(), data.institution.trim(), data.department.trim(), data.academic_level, now, now]
    );
  }
  emitChange();
}
