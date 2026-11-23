import { getDb } from '@/database';
import { addDays, startOfDay, toDateKey, DAY_LABELS } from '@/utils/analytics-helpers';
import { combine } from '@/utils/date';
import { progressPercent } from '@/repositories/examination.repository';
import { deriveStatus } from '@/repositories/assignment.repository';

/** All analytics are computed from the records stored locally — nothing is cached. */

export interface DayActivity {
  date: string;
  label: string;
  minutes: number;
}

interface SessionRow {
  actual_duration: number;
  completed_at: string;
}

async function completedSessionsSince(fromIso: string): Promise<SessionRow[]> {
  const db = await getDb();
  return db.getAllAsync<SessionRow>(
    `SELECT actual_duration, completed_at FROM study_sessions
     WHERE status = 'completed' AND completed_at >= ? AND actual_duration IS NOT NULL`,
    [fromIso]
  );
}

/** Study minutes for each of the last `days` days (oldest first). */
export async function getDailyActivity(days: number): Promise<DayActivity[]> {
  const today = startOfDay(new Date());
  const first = addDays(today, -(days - 1));
  const rows = await completedSessionsSince(first.toISOString());
  const byDay = new Map<string, number>();
  rows.forEach((r) => {
    const key = toDateKey(new Date(r.completed_at));
    byDay.set(key, (byDay.get(key) ?? 0) + r.actual_duration);
  });
  return Array.from({ length: days }, (_, i) => {
    const d = addDays(first, i);
    const key = toDateKey(d);
    return { date: key, label: DAY_LABELS[d.getDay()], minutes: byDay.get(key) ?? 0 };
  });
}

export const getWeeklyStudyActivity = () => getDailyActivity(7);

export interface StudyStatistics {
  totalMinutes: number;
  sessionsCompleted: number;
  todayMinutes: number;
  weekMinutes: number;
  avgDailyMinutes: number;
  longestSessionMinutes: number;
  activeDays: number;
}

export async function getStudyStatistics(): Promise<StudyStatistics> {
  const db = await getDb();
  const totals = await db.getFirstAsync<{ total: number | null; n: number; longest: number | null }>(
    `SELECT SUM(actual_duration) AS total, COUNT(*) AS n, MAX(actual_duration) AS longest
     FROM study_sessions WHERE status = 'completed'`
  );
  const month = await getDailyActivity(30);
  const week = month.slice(-7);
  const weekMinutes = week.reduce((s, d) => s + d.minutes, 0);
  return {
    totalMinutes: totals?.total ?? 0,
    sessionsCompleted: totals?.n ?? 0,
    todayMinutes: week[6]?.minutes ?? 0,
    weekMinutes,
    avgDailyMinutes: Math.round(weekMinutes / 7),
    longestSessionMinutes: totals?.longest ?? 0,
    activeDays: month.filter((d) => d.minutes > 0).length,
  };
}

export interface AssignmentStatistics {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completionPercent: number;
  inProgress: number;
  notStarted: number;
}

export async function getAssignmentStatistics(): Promise<AssignmentStatistics> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ status: 'not_started' | 'in_progress' | 'completed'; deadline: string }>(
    'SELECT status, deadline FROM assignments'
  );
  const now = Date.now();
  let completed = 0, overdue = 0, inProgress = 0, notStarted = 0;
  rows.forEach((r) => {
    const s = deriveStatus(r, now);
    if (s === 'completed') completed++;
    else if (s === 'overdue') overdue++;
    else if (s === 'in_progress') inProgress++;
    else notStarted++;
  });
  return {
    total: rows.length,
    completed,
    pending: rows.length - completed,
    overdue,
    inProgress,
    notStarted,
    completionPercent: progressPercent(completed, rows.length),
  };
}

export interface CourseStatistics {
  id: number;
  course_code: string;
  course_title: string;
  color: string;
  studyMinutes: number;
  assignmentsTotal: number;
  assignmentsCompleted: number;
}

export async function getCourseStatistics(): Promise<CourseStatistics[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number; course_code: string; course_title: string; color: string;
    study_minutes: number; a_total: number; a_done: number;
  }>(
    `SELECT c.id, c.course_code, c.course_title, c.color,
      COALESCE((SELECT SUM(actual_duration) FROM study_sessions s WHERE s.course_id = c.id AND s.status = 'completed'), 0) AS study_minutes,
      (SELECT COUNT(*) FROM assignments a WHERE a.course_id = c.id) AS a_total,
      (SELECT COUNT(*) FROM assignments a WHERE a.course_id = c.id AND a.status = 'completed') AS a_done
     FROM courses c ORDER BY study_minutes DESC, c.course_code`
  );
  return rows.map((r) => ({
    id: r.id,
    course_code: r.course_code,
    course_title: r.course_title,
    color: r.color,
    studyMinutes: r.study_minutes,
    assignmentsTotal: r.a_total,
    assignmentsCompleted: r.a_done,
  }));
}

export interface ExamStatistics {
  upcomingCount: number;
  averageProgress: number;
  exams: { id: number; title: string; course_code: string; color: string; exam_date: string; progress: number; total: number }[];
}

export async function getExamStatistics(): Promise<ExamStatistics> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number; title: string; course_code: string; color: string; exam_date: string; start_time: string; end_time: string | null;
    total: number; done: number;
  }>(
    `SELECT e.id, e.title, e.exam_date, e.start_time, e.end_time, c.course_code, c.color,
      (SELECT COUNT(*) FROM revision_tasks r WHERE r.examination_id = e.id) AS total,
      (SELECT COUNT(*) FROM revision_tasks r WHERE r.examination_id = e.id AND r.is_completed = 1) AS done
     FROM examinations e JOIN courses c ON c.id = e.course_id ORDER BY e.exam_date, e.start_time`
  );
  const now = Date.now();
  const upcoming = rows.filter((r) => combine(r.exam_date, r.end_time || r.start_time).getTime() >= now);
  const exams = upcoming.map((r) => ({
    id: r.id, title: r.title, course_code: r.course_code, color: r.color, exam_date: r.exam_date,
    total: r.total, progress: progressPercent(r.done, r.total),
  }));
  const avg = exams.length ? Math.round(exams.reduce((s, e) => s + e.progress, 0) / exams.length) : 0;
  return { upcomingCount: exams.length, averageProgress: avg, exams };
}

export async function getCourseCount(): Promise<number> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM courses');
  return r?.n ?? 0;
}

export interface AcademicOverview {
  courses: number;
  study: StudyStatistics;
  assignments: AssignmentStatistics;
  exams: ExamStatistics;
  courseStats: CourseStatistics[];
  weekly: DayActivity[];
}

export async function getAcademicOverview(): Promise<AcademicOverview> {
  const [courses, study, assignments, exams, courseStats, weekly] = await Promise.all([
    getCourseCount(),
    getStudyStatistics(),
    getAssignmentStatistics(),
    getExamStatistics(),
    getCourseStatistics(),
    getWeeklyStudyActivity(),
  ]);
  return { courses, study, assignments, exams, courseStats, weekly };
}

export interface ActivityItem {
  type: 'assignment' | 'session' | 'note' | 'revision';
  title: string;
  sub: string;
  at: string;
}

/** Most recent things the student did: completed work, finished sessions, edited notes, ticked revision tasks. */
export async function getRecentActivity(limit = 5): Promise<ActivityItem[]> {
  const db = await getDb();
  return db.getAllAsync<ActivityItem>(
    `SELECT * FROM (
      SELECT 'assignment' AS type, a.title AS title, c.course_code AS sub, a.completed_at AS at
        FROM assignments a JOIN courses c ON c.id = a.course_id WHERE a.status = 'completed' AND a.completed_at IS NOT NULL
      UNION ALL
      SELECT 'session', s.title, c.course_code, s.completed_at
        FROM study_sessions s JOIN courses c ON c.id = s.course_id WHERE s.status = 'completed' AND s.completed_at IS NOT NULL
      UNION ALL
      SELECT 'note', n.title, c.course_code, n.updated_at
        FROM notes n JOIN courses c ON c.id = n.course_id
      UNION ALL
      SELECT 'revision', r.title, e.title, r.completed_at
        FROM revision_tasks r JOIN examinations e ON e.id = r.examination_id WHERE r.is_completed = 1 AND r.completed_at IS NOT NULL
    ) ORDER BY at DESC LIMIT ?`,
    [limit]
  );
}
