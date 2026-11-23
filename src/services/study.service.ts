import * as repo from '@/repositories/study.repository';
import * as notifications from './notification.service';
import type { StudySessionInput } from '@/types';
import { addDays, startOfDay } from '@/utils/date';
import { isEmpty } from '@/utils/validation';

export const getStudySessions = repo.getStudySessions;
export const getUpcomingSessions = repo.getUpcomingSessions;
export const getCompletedSessions = repo.getCompletedSessions;
export const getSessionById = repo.getSessionById;

function validate(d: StudySessionInput) {
  if (isEmpty(d.title)) throw new Error('Session title is required.');
  if (!d.course_id) throw new Error('Please select a course.');
  if (Number.isNaN(new Date(d.scheduled_start).getTime())) throw new Error('Please choose a valid date and time.');
  if (!Number.isInteger(d.planned_duration) || d.planned_duration <= 0 || d.planned_duration > 720)
    throw new Error('Duration must be between 1 and 720 minutes.');
}

async function refreshReminder(id: number) {
  const s = await repo.getSessionById(id);
  if (s) await notifications.scheduleStudySession(s);
}

export async function createStudySession(d: StudySessionInput): Promise<number> {
  validate(d);
  const id = await repo.insertSession(d);
  await refreshReminder(id);
  return id;
}

export async function updateStudySession(id: number, d: StudySessionInput): Promise<void> {
  validate(d);
  await repo.updateSessionRow(id, d);
  await refreshReminder(id);
}

export async function startStudySession(id: number): Promise<void> {
  await repo.setSessionStatus(id, 'in_progress');
  await notifications.cancelFor('study_session', id);
}

/** `duration` is the ACTUAL time studied in minutes (stored separately from the planned duration). */
export async function completeStudySession(id: number, duration: number): Promise<void> {
  await repo.setSessionStatus(id, 'completed', Math.max(0, Math.round(duration)));
  await notifications.cancelFor('study_session', id);
}

export async function cancelStudySession(id: number): Promise<void> {
  await repo.setSessionStatus(id, 'cancelled');
  await notifications.cancelFor('study_session', id);
}

export async function reopenStudySession(id: number): Promise<void> {
  await repo.setSessionStatus(id, 'scheduled');
  await refreshReminder(id);
}

export async function deleteStudySession(id: number): Promise<void> {
  await repo.deleteSessionRow(id);
  await notifications.cancelFor('study_session', id);
}

/** Records a finished free-form focus run as a completed session. */
export async function logCompletedFocus(input: {
  course_id: number; title: string; startedAt: Date; minutes: number; planned: number;
}): Promise<number> {
  return repo.insertCompletedSession({
    course_id: input.course_id,
    title: input.title || 'Focus session',
    description: '',
    scheduled_start: input.startedAt.toISOString(),
    planned_duration: Math.max(1, input.planned),
    actual_duration: Math.max(0, Math.round(input.minutes)),
    completed_at: new Date().toISOString(),
  });
}

export type StudyRange = 'today' | 'week' | 'month' | 'all';

/** Total completed study minutes in a range (counts completed sessions only). */
export function getTotalStudyTime(range: StudyRange = 'all'): Promise<number> {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1).toISOString();
  switch (range) {
    case 'today': return repo.sumStudyMinutes(today.toISOString(), tomorrow);
    case 'week': return repo.sumStudyMinutes(addDays(today, -6).toISOString(), tomorrow);
    case 'month': return repo.sumStudyMinutes(addDays(today, -29).toISOString(), tomorrow);
    default: return repo.sumStudyMinutes();
  }
}
