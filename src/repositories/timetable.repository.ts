import { emitChange, getDb } from '@/database';
import type { Lecture, LectureInput } from '@/types';

const SELECT = `SELECT t.*, c.course_code, c.course_title, c.color AS course_color, c.lecturer
  FROM timetable t JOIN courses c ON c.id = t.course_id`;

export async function getAllLectures(): Promise<Lecture[]> {
  const db = await getDb();
  return db.getAllAsync<Lecture>(`${SELECT} ORDER BY t.day_of_week, t.start_time`);
}

export async function getLecturesByDay(day: number): Promise<Lecture[]> {
  const db = await getDb();
  return db.getAllAsync<Lecture>(`${SELECT} WHERE t.day_of_week = ? ORDER BY t.start_time`, [day]);
}

export async function getLecturesByCourse(courseId: number): Promise<Lecture[]> {
  const db = await getDb();
  return db.getAllAsync<Lecture>(`${SELECT} WHERE t.course_id = ? ORDER BY t.day_of_week, t.start_time`, [courseId]);
}

export async function getLectureById(id: number): Promise<Lecture | null> {
  const db = await getDb();
  return db.getFirstAsync<Lecture>(`${SELECT} WHERE t.id = ?`, [id]);
}

export async function insertLecture(d: LectureInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO timetable (course_id, day_of_week, start_time, end_time, venue, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.course_id, d.day_of_week, d.start_time, d.end_time, d.venue.trim(), d.notes.trim(), now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateLectureRow(id: number, d: LectureInput): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE timetable SET course_id = ?, day_of_week = ?, start_time = ?, end_time = ?, venue = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    [d.course_id, d.day_of_week, d.start_time, d.end_time, d.venue.trim(), d.notes.trim(), new Date().toISOString(), id]
  );
  emitChange();
}

export async function deleteLectureRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM timetable WHERE id = ?', [id]);
  emitChange();
}

/** Lectures on `day` whose time range overlaps [start, end). Optionally ignores one lecture (when editing). */
export async function findOverlapping(
  day: number,
  start: string,
  end: string,
  ignoreId?: number
): Promise<Lecture[]> {
  const db = await getDb();
  return db.getAllAsync<Lecture>(
    `${SELECT} WHERE t.day_of_week = ? AND t.start_time < ? AND t.end_time > ? AND t.id != ? ORDER BY t.start_time`,
    [day, end, start, ignoreId ?? -1]
  );
}
