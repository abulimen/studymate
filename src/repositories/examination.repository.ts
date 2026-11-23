import { emitChange, getDb } from '@/database';
import type { Examination, ExaminationInput, RevisionTask } from '@/types';

const SELECT = `SELECT e.*, c.course_code, c.course_title, c.color AS course_color,
    (SELECT COUNT(*) FROM revision_tasks r WHERE r.examination_id = e.id) AS total_tasks,
    (SELECT COUNT(*) FROM revision_tasks r WHERE r.examination_id = e.id AND r.is_completed = 1) AS done_tasks
  FROM examinations e JOIN courses c ON c.id = e.course_id`;

export async function getExaminations(): Promise<Examination[]> {
  const db = await getDb();
  return db.getAllAsync<Examination>(`${SELECT} ORDER BY e.exam_date ASC, e.start_time ASC`);
}

export async function getExaminationById(id: number): Promise<Examination | null> {
  const db = await getDb();
  return db.getFirstAsync<Examination>(`${SELECT} WHERE e.id = ?`, [id]);
}

export async function getExaminationsByCourse(courseId: number): Promise<Examination[]> {
  const db = await getDb();
  return db.getAllAsync<Examination>(`${SELECT} WHERE e.course_id = ? ORDER BY e.exam_date`, [courseId]);
}

export async function insertExamination(d: ExaminationInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO examinations (course_id, title, exam_date, start_time, end_time, venue, instructions, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.course_id, d.title.trim(), d.exam_date, d.start_time, d.end_time, d.venue.trim(), d.instructions.trim(), now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateExaminationRow(id: number, d: ExaminationInput): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE examinations SET course_id = ?, title = ?, exam_date = ?, start_time = ?, end_time = ?, venue = ?, instructions = ?, updated_at = ? WHERE id = ?`,
    [d.course_id, d.title.trim(), d.exam_date, d.start_time, d.end_time, d.venue.trim(), d.instructions.trim(), new Date().toISOString(), id]
  );
  emitChange();
}

export async function deleteExaminationRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM examinations WHERE id = ?', [id]);
  emitChange();
}

/* ---------------------------- Revision tasks ---------------------------- */

export async function getRevisionTasks(examId: number): Promise<RevisionTask[]> {
  const db = await getDb();
  return db.getAllAsync<RevisionTask>(
    'SELECT * FROM revision_tasks WHERE examination_id = ? ORDER BY is_completed ASC, id ASC',
    [examId]
  );
}

export async function insertRevisionTask(examId: number, title: string): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO revision_tasks (examination_id, title, is_completed, created_at) VALUES (?, ?, 0, ?)',
    [examId, title.trim(), new Date().toISOString()]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function setRevisionTaskDone(id: number, done: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE revision_tasks SET is_completed = ?, completed_at = ? WHERE id = ?', [
    done ? 1 : 0,
    done ? new Date().toISOString() : null,
    id,
  ]);
  emitChange();
}

export async function deleteRevisionTaskRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM revision_tasks WHERE id = ?', [id]);
  emitChange();
}

/** Completed revision tasks / total revision tasks × 100 (0 when there are no tasks). */
export async function getPreparationProgress(examId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number; done: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(is_completed), 0) AS done FROM revision_tasks WHERE examination_id = ?`,
    [examId]
  );
  return progressPercent(row?.done ?? 0, row?.total ?? 0);
}

export function progressPercent(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}
