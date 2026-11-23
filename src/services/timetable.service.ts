import * as repo from '@/repositories/timetable.repository';
import * as notifications from './notification.service';
import type { Lecture, LectureInput } from '@/types';
import { timeToMinutes, toTimeString } from '@/utils/date';
import { validateTimeRange } from '@/utils/validation';

export const getTimetableByDay = repo.getLecturesByDay;
export const getLectureById = repo.getLectureById;
export const getLecturesByCourse = repo.getLecturesByCourse;

function validate(d: LectureInput) {
  if (!d.course_id) throw new Error('Please select a course.');
  const err = validateTimeRange(d.start_time, d.end_time);
  if (err) throw new Error(err);
}

/** Returns the lectures that overlap the proposed slot (empty array = no conflict). */
export function checkLectureConflict(d: LectureInput, ignoreId?: number): Promise<Lecture[]> {
  return repo.findOverlapping(d.day_of_week, d.start_time, d.end_time, ignoreId);
}

export async function createLecture(d: LectureInput): Promise<number> {
  validate(d);
  const id = await repo.insertLecture(d);
  const l = await repo.getLectureById(id);
  if (l) await notifications.scheduleLecture(l);
  return id;
}

export async function updateLecture(id: number, d: LectureInput): Promise<void> {
  validate(d);
  await repo.updateLectureRow(id, d);
  const l = await repo.getLectureById(id);
  if (l) await notifications.scheduleLecture(l);
}

export async function deleteLecture(id: number): Promise<void> {
  await repo.deleteLectureRow(id);
  await notifications.cancelFor('timetable', id);
}

/** Lectures grouped by day-of-week (0–6). */
export async function getWeeklyTimetable(): Promise<Record<number, Lecture[]>> {
  const all = await repo.getAllLectures();
  const out: Record<number, Lecture[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  all.forEach((l) => out[l.day_of_week].push(l));
  return out;
}

export type LectureState = 'finished' | 'ongoing' | 'upcoming';

/** State of a lecture that is scheduled for today. */
export function lectureStateToday(l: Lecture, now: Date = new Date()): LectureState {
  const cur = timeToMinutes(toTimeString(now));
  if (cur >= timeToMinutes(l.end_time)) return 'finished';
  if (cur >= timeToMinutes(l.start_time)) return 'ongoing';
  return 'upcoming';
}

export interface UpcomingLecture extends Lecture {
  /** Local date the lecture next occurs on. */
  occursOn: Date;
}

/** Next lectures from now (today's finished lectures are excluded), looking up to 7 days ahead. */
export async function getUpcomingLectures(limit = 5, now: Date = new Date()): Promise<UpcomingLecture[]> {
  const week = await getWeeklyTimetable();
  const out: UpcomingLecture[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    for (const l of week[d.getDay()]) {
      if (i === 0 && lectureStateToday(l, now) === 'finished') continue;
      out.push({ ...l, occursOn: d });
    }
  }
  return out.slice(0, limit);
}
