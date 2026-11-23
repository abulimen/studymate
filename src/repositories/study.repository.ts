import { emitChange, getDb } from '@/database';
import type { SessionStatus, StudySession, StudySessionInput } from '@/types';

const SELECT = `SELECT s.*, c.course_code, c.course_title, c.color AS course_color
  FROM study_sessions s JOIN courses c ON c.id = s.course_id`;

export async function getStudySessions(opts?: { limit?: number; offset?: number }): Promise<StudySession[]> {
  const db = await getDb();
  const lim = opts?.limit ? ` LIMIT ${Math.floor(opts.limit)} OFFSET ${Math.floor(opts.offset ?? 0)}` : '';
  return db.getAllAsync<StudySession>(`${SELECT} ORDER BY s.scheduled_start DESC${lim}`);
}

/** Scheduled / in-progress sessions that have not been completed or cancelled, soonest first. */
export async function getUpcomingSessions(limit?: number): Promise<StudySession[]> {
  const db = await getDb();
  const lim = limit ? ` LIMIT ${Math.floor(limit)}` : '';
  return db.getAllAsync<StudySession>(
    `${SELECT} WHERE s.status IN ('scheduled','in_progress') ORDER BY s.scheduled_start ASC${lim}`
  );
}

export async function getCompletedSessions(limit = 200, offset = 0): Promise<StudySession[]> {
  const db = await getDb();
  return db.getAllAsync<StudySession>(
    `${SELECT} WHERE s.status = 'completed' ORDER BY s.completed_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
}

export async function getSessionsBetween(fromIso: string, toIso: string): Promise<StudySession[]> {
  const db = await getDb();
  return db.getAllAsync<StudySession>(
    `${SELECT} WHERE s.scheduled_start >= ? AND s.scheduled_start < ? ORDER BY s.scheduled_start`,
    [fromIso, toIso]
  );
}

export async function getSessionById(id: number): Promise<StudySession | null> {
  const db = await getDb();
  return db.getFirstAsync<StudySession>(`${SELECT} WHERE s.id = ?`, [id]);
}

export async function getSessionsByCourse(courseId: number): Promise<StudySession[]> {
  const db = await getDb();
  return db.getAllAsync<StudySession>(`${SELECT} WHERE s.course_id = ? ORDER BY s.scheduled_start DESC`, [courseId]);
}

export async function insertSession(d: StudySessionInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO study_sessions (course_id, title, description, scheduled_start, planned_duration, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'scheduled', ?, ?)`,
    [d.course_id, d.title.trim(), d.description.trim(), d.scheduled_start, d.planned_duration, now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

/** Inserts an already-completed session (used by the free-form focus timer). */
export async function insertCompletedSession(
  d: StudySessionInput & { actual_duration: number; completed_at: string }
): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO study_sessions (course_id, title, description, scheduled_start, planned_duration, actual_duration, status, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?)`,
    [d.course_id, d.title.trim(), d.description.trim(), d.scheduled_start, d.planned_duration, d.actual_duration, d.completed_at, now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateSessionRow(id: number, d: StudySessionInput): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE study_sessions SET course_id = ?, title = ?, description = ?, scheduled_start = ?, planned_duration = ?, updated_at = ? WHERE id = ?`,
    [d.course_id, d.title.trim(), d.description.trim(), d.scheduled_start, d.planned_duration, new Date().toISOString(), id]
  );
  emitChange();
}

export async function setSessionStatus(id: number, status: SessionStatus, actual?: number | null): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  if (status === 'completed') {
    await db.runAsync(
      'UPDATE study_sessions SET status = ?, actual_duration = ?, completed_at = ?, updated_at = ? WHERE id = ?',
      [status, actual ?? 0, now, now, id]
    );
  } else {
    await db.runAsync('UPDATE study_sessions SET status = ?, updated_at = ? WHERE id = ?', [status, now, id]);
  }
  emitChange();
}

export async function deleteSessionRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM study_sessions WHERE id = ?', [id]);
  emitChange();
}

/** Sum of ACTUAL minutes of COMPLETED sessions whose completion falls in [from, to). Omit bounds for all time. */
export async function sumStudyMinutes(fromIso?: string, toIso?: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(actual_duration) AS total FROM study_sessions
     WHERE status = 'completed' AND completed_at >= ? AND completed_at < ?`,
    [fromIso ?? '0000', toIso ?? '9999']
  );
  return row?.total ?? 0;
}
