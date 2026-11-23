import type { AssignmentDisplayStatus, Priority, Prefs, SessionStatus } from '@/types';

export const APP_NAME = 'StudyMate';
export const TAGLINE = 'Your Academics. Organized.';

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Display order of the week (Monday first). Values use the DB convention (0 = Sunday). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const ACADEMIC_LEVELS = [
  '100 Level',
  '200 Level',
  '300 Level',
  '400 Level',
  '500 Level',
  'Postgraduate',
  'Other',
];

export const PRIORITIES: { value: Priority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: '#15803D' },
  { value: 'medium', label: 'Medium', color: '#1D4ED8' },
  { value: 'high', label: 'High', color: '#B45309' },
  { value: 'urgent', label: 'Urgent', color: '#B91C1C' },
];
export const PRIORITY_WEIGHT: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

export const STATUS_LABEL: Record<AssignmentDisplayStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
  overdue: 'Overdue',
};
export const STATUS_COLOR: Record<AssignmentDisplayStatus, string> = {
  not_started: '#57534E',
  in_progress: '#1D4ED8',
  completed: '#15803D',
  overdue: '#B91C1C',
};

export const SESSION_LABEL: Record<SessionStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
export const SESSION_COLOR: Record<SessionStatus, string> = {
  scheduled: '#1D4ED8',
  in_progress: '#B45309',
  completed: '#15803D',
  cancelled: '#57534E',
};

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  theme: 'system',
  notifications: { enabled: true, assignments: true, exams: true, lectures: true, study: true },
  pomodoro: { focus: 25, short: 5, long: 15, longEvery: 4 },
};

export const REVISION_SUGGESTIONS = [
  'Read Chapter 1',
  'Revise Chapter 2',
  'Solve past questions',
  'Review lecture notes',
  'Complete practice questions',
];
