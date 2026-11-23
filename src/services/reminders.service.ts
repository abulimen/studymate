import * as notifications from './notification.service';
import { getPendingAssignments } from '@/repositories/assignment.repository';
import { getExaminations } from '@/repositories/examination.repository';
import { getAllLectures } from '@/repositories/timetable.repository';
import { getUpcomingSessions } from '@/repositories/study.repository';
import { isPast } from './exam.service';

/** Rebuilds every reminder from the database (after toggling settings, restoring a backup, …). */
export async function rescheduleAll(): Promise<void> {
  await notifications.cancelEverything();
  const [assignments, exams, lectures, sessions] = await Promise.all([
    getPendingAssignments(),
    getExaminations(),
    getAllLectures(),
    getUpcomingSessions(),
  ]);
  for (const a of assignments) await notifications.scheduleAssignment(a);
  for (const e of exams) if (!isPast(e)) await notifications.scheduleExamination(e);
  for (const l of lectures) await notifications.scheduleLecture(l);
  for (const s of sessions) await notifications.scheduleStudySession(s);
}
