import * as repo from '@/repositories/examination.repository';
import * as notifications from './notification.service';
import type { Examination, ExaminationInput } from '@/types';
import { combine, daysBetween } from '@/utils/date';
import { isEmpty, validateTimeRange } from '@/utils/validation';

export const getExaminations = repo.getExaminations;
export const getExaminationById = repo.getExaminationById;
export const getRevisionTasks = repo.getRevisionTasks;
export const getPreparationProgress = repo.getPreparationProgress;

function validate(d: ExaminationInput) {
  if (isEmpty(d.title)) throw new Error('Examination title is required.');
  if (!d.course_id) throw new Error('Please select a course.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.exam_date)) throw new Error('Please choose the examination date.');
  if (d.end_time) {
    const err = validateTimeRange(d.start_time, d.end_time);
    if (err) throw new Error(err);
  }
}

async function refresh(id: number) {
  const e = await repo.getExaminationById(id);
  if (e) await notifications.scheduleExamination(e);
}

export async function createExamination(d: ExaminationInput): Promise<number> {
  validate(d);
  const id = await repo.insertExamination(d);
  await refresh(id);
  return id;
}

export async function updateExamination(id: number, d: ExaminationInput): Promise<void> {
  validate(d);
  await repo.updateExaminationRow(id, d);
  await refresh(id);
}

export async function deleteExamination(id: number): Promise<void> {
  await repo.deleteExaminationRow(id);
  await notifications.cancelFor('examination', id);
}

export async function createRevisionTask(examId: number, title: string): Promise<void> {
  if (isEmpty(title)) throw new Error('Task title is required.');
  await repo.insertRevisionTask(examId, title);
}

export const completeRevisionTask = (id: number, done = true) => repo.setRevisionTaskDone(id, done);
export const deleteRevisionTask = repo.deleteRevisionTaskRow;

/** An exam is "past" once its end (or start, if no end time) has passed. */
export function isPast(e: Examination, now: Date = new Date()): boolean {
  return combine(e.exam_date, e.end_time || e.start_time).getTime() < now.getTime();
}

export async function getUpcomingExaminations(): Promise<Examination[]> {
  const all = await repo.getExaminations();
  return all.filter((e) => !isPast(e));
}

export async function getPastExaminations(): Promise<Examination[]> {
  const all = await repo.getExaminations();
  return all.filter((e) => isPast(e)).reverse();
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  label: string;
}

export function countdownFor(e: Examination, now: Date = new Date()): Countdown {
  const start = combine(e.exam_date, e.start_time);
  const diff = start.getTime() - now.getTime();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, label: isPast(e, now) ? 'Completed' : 'In progress' };
  const days = daysBetween(now, start);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const label = days === 0 ? (hours > 0 ? `In ${hours}h ${minutes}m` : `In ${minutes}m`) : days === 1 ? 'Tomorrow' : `${days} days`;
  return { days, hours, minutes, label };
}
