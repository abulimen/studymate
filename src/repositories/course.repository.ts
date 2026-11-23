import { emitChange, getDb } from '@/database';
import type { Course, CourseInput } from '@/types';

export async function getCourses(): Promise<Course[]> {
  const db = await getDb();
  return db.getAllAsync<Course>('SELECT * FROM courses ORDER BY course_code COLLATE NOCASE');
}

export async function getCourseById(id: number): Promise<Course | null> {
  const db = await getDb();
  return db.getFirstAsync<Course>('SELECT * FROM courses WHERE id = ?', [id]);
}

export async function insertCourse(data: CourseInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO courses (course_code, course_title, description, credit_unit, lecturer, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.course_code.trim(), data.course_title.trim(), data.description.trim(), data.credit_unit, data.lecturer.trim(), data.color, now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateCourseRow(id: number, data: CourseInput): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE courses SET course_code = ?, course_title = ?, description = ?, credit_unit = ?, lecturer = ?, color = ?, updated_at = ?
     WHERE id = ?`,
    [data.course_code.trim(), data.course_title.trim(), data.description.trim(), data.credit_unit, data.lecturer.trim(), data.color, new Date().toISOString(), id]
  );
  emitChange();
}

/** Raw delete. Children are removed by ON DELETE CASCADE. Use course.service.deleteCourse for full cleanup. */
export async function deleteCourseRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM courses WHERE id = ?', [id]);
  emitChange();
}

export async function getCourseCounts(id: number) {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    lectures: number; assignments: number; sessions: number; notes: number; materials: number; exams: number;
  }>(
    `SELECT
      (SELECT COUNT(*) FROM timetable WHERE course_id = ?1) AS lectures,
      (SELECT COUNT(*) FROM assignments WHERE course_id = ?1) AS assignments,
      (SELECT COUNT(*) FROM study_sessions WHERE course_id = ?1) AS sessions,
      (SELECT COUNT(*) FROM notes WHERE course_id = ?1) AS notes,
      (SELECT COUNT(*) FROM materials WHERE course_id = ?1) AS materials,
      (SELECT COUNT(*) FROM examinations WHERE course_id = ?1) AS exams`,
    [id]
  );
  return row ?? { lectures: 0, assignments: 0, sessions: 0, notes: 0, materials: 0, exams: 0 };
}
