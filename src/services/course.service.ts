import * as courseRepo from '@/repositories/course.repository';
import * as timetableRepo from '@/repositories/timetable.repository';
import * as assignmentRepo from '@/repositories/assignment.repository';
import * as examRepo from '@/repositories/examination.repository';
import * as studyRepo from '@/repositories/study.repository';
import * as notesRepo from '@/repositories/notes.repository';
import * as notifications from './notification.service';
import * as files from './file.service';
import type { CourseInput } from '@/types';
import { isEmpty } from '@/utils/validation';

export const getCourses = courseRepo.getCourses;
export const getCourseById = courseRepo.getCourseById;

function validate(d: CourseInput) {
  if (isEmpty(d.course_code)) throw new Error('Course code is required.');
  if (isEmpty(d.course_title)) throw new Error('Course title is required.');
  if (d.credit_unit !== null && (!Number.isInteger(d.credit_unit) || d.credit_unit < 0 || d.credit_unit > 30))
    throw new Error('Credit unit must be a whole number between 0 and 30.');
}

export async function createCourse(d: CourseInput): Promise<number> {
  validate(d);
  return courseRepo.insertCourse(d);
}

export async function updateCourse(id: number, d: CourseInput): Promise<void> {
  validate(d);
  await courseRepo.updateCourseRow(id, d);
}

/**
 * Deletes a course and everything that belongs to it:
 *  1. gathers reminders & files that need external cleanup,
 *  2. deletes the course row (SQLite cascades to timetable, assignments, sessions, notes, materials, exams, tasks),
 *  3. cancels the reminders and removes the managed files.
 */
export async function deleteCourse(id: number): Promise<void> {
  const [lectures, assignments, exams, sessions, uris] = await Promise.all([
    timetableRepo.getLecturesByCourse(id),
    assignmentRepo.getAssignmentsByCourse(id),
    examRepo.getExaminationsByCourse(id),
    studyRepo.getSessionsByCourse(id),
    notesRepo.getMaterialUrisByCourse(id),
  ]);
  await courseRepo.deleteCourseRow(id);
  await Promise.all([
    ...lectures.map((l) => notifications.cancelFor('timetable', l.id)),
    ...assignments.map((a) => notifications.cancelFor('assignment', a.id)),
    ...exams.map((e) => notifications.cancelFor('examination', e.id)),
    ...sessions.map((s) => notifications.cancelFor('study_session', s.id)),
  ]);
  for (const uri of uris) await files.deleteManagedFile(uri);
  for (const a of assignments) if (a.attachment_uri) files.deleteFileQuietly(a.attachment_uri);
}
