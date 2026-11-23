import * as repo from '@/repositories/assignment.repository';
import * as notifications from './notification.service';
import * as files from './file.service';
import type { AssignmentInput, AssignmentStatus } from '@/types';
import { isEmpty } from '@/utils/validation';

export const getAssignments = repo.getAssignments;
export const getPendingAssignments = repo.getPendingAssignments;
export const getCompletedAssignments = repo.getCompletedAssignments;
export const getOverdueAssignments = repo.getOverdueAssignments;
export const getAssignmentById = repo.getAssignmentById;

function validate(d: AssignmentInput) {
  if (isEmpty(d.title)) throw new Error('Assignment title is required.');
  if (!d.course_id) throw new Error('Every assignment must be linked to a course.');
  if (Number.isNaN(new Date(d.deadline).getTime())) throw new Error('Please choose a valid deadline.');
  if (d.estimated_minutes !== null && d.estimated_minutes <= 0) throw new Error('Estimated time must be greater than zero.');
}

async function refreshReminders(id: number) {
  const a = await repo.getAssignmentById(id);
  if (a) await notifications.scheduleAssignment(a);
}

export async function createAssignment(d: AssignmentInput): Promise<number> {
  validate(d);
  const id = await repo.insertAssignment(d);
  await refreshReminders(id);
  return id;
}

/** Editing (including rescheduling the deadline) refreshes the assignment's reminders. */
export async function updateAssignment(id: number, d: AssignmentInput): Promise<void> {
  validate(d);
  await repo.updateAssignmentRow(id, d);
  await refreshReminders(id);
}

export async function setStatus(id: number, status: AssignmentStatus): Promise<void> {
  await repo.setAssignmentStatus(id, status);
  await refreshReminders(id); // completed -> reminders cancelled, re-opened -> reminders restored
}

export const completeAssignment = (id: number) => setStatus(id, 'completed');

export async function deleteAssignment(id: number): Promise<void> {
  const a = await repo.getAssignmentById(id);
  await repo.deleteAssignmentRow(id);
  await notifications.cancelFor('assignment', id);
  if (a?.attachment_uri) files.deleteFileQuietly(a.attachment_uri);
}
