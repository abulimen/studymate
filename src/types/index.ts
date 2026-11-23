/**
 * Shared TypeScript interfaces for StudyMate.
 *
 * Database relationships (see src/database/schema.ts):
 *   courses 1 ─── * timetable | assignments | study_sessions | notes | materials | examinations
 *   examinations 1 ─── * revision_tasks
 *   assignments / examinations / timetable 1 ─── * notifications (polymorphic reference_type + reference_id)
 *
 * Conventions
 *  - Timestamps (created_at, deadline, scheduled_start, completed_at) are ISO-8601 UTC strings.
 *  - Calendar dates (exam_date) are local "YYYY-MM-DD" strings, clock times are local "HH:mm".
 *  - Durations are stored in minutes.
 *  - day_of_week: 0 = Sunday … 6 = Saturday.
 */

export interface UserProfile {
  id: number;
  full_name: string;
  institution: string;
  department: string;
  academic_level: string;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: number;
  course_code: string;
  course_title: string;
  description: string;
  credit_unit: number | null;
  lecturer: string;
  color: string;
  created_at: string;
  updated_at: string;
}
export type CourseInput = Omit<Course, 'id' | 'created_at' | 'updated_at'>;

export interface CourseRef {
  course_code: string;
  course_title: string;
  course_color: string;
}

export interface Lecture extends CourseRef {
  id: number;
  course_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  venue: string;
  notes: string;
  lecturer: string;
}
export type LectureInput = {
  course_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  venue: string;
  notes: string;
};

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type AssignmentStatus = 'not_started' | 'in_progress' | 'completed';
export type AssignmentDisplayStatus = AssignmentStatus | 'overdue';

export interface Assignment extends CourseRef {
  id: number;
  course_id: number;
  title: string;
  description: string;
  deadline: string;
  priority: Priority;
  status: AssignmentStatus;
  estimated_minutes: number | null;
  completed_at: string | null;
  attachment_uri: string | null;
  attachment_name: string | null;
  created_at: string;
  updated_at: string;
  /** Derived: 'overdue' when not completed and deadline has passed. */
  display_status: AssignmentDisplayStatus;
}
export type AssignmentInput = {
  course_id: number;
  title: string;
  description: string;
  deadline: string;
  priority: Priority;
  status: AssignmentStatus;
  estimated_minutes: number | null;
  attachment_uri: string | null;
  attachment_name: string | null;
};

export type SessionStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export interface StudySession extends CourseRef {
  id: number;
  course_id: number;
  title: string;
  description: string;
  scheduled_start: string;
  planned_duration: number;
  actual_duration: number | null;
  status: SessionStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export type StudySessionInput = {
  course_id: number;
  title: string;
  description: string;
  scheduled_start: string;
  planned_duration: number;
};

export interface Note extends CourseRef {
  id: number;
  course_id: number;
  title: string;
  content: string;
  is_bookmarked: number;
  created_at: string;
  updated_at: string;
}
export type NoteInput = { course_id: number; title: string; content: string };

export interface Material extends CourseRef {
  id: number;
  course_id: number;
  title: string;
  file_name: string;
  file_uri: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export interface Examination extends CourseRef {
  id: number;
  course_id: number;
  title: string;
  exam_date: string;
  start_time: string;
  end_time: string | null;
  venue: string;
  instructions: string;
  created_at: string;
  updated_at: string;
  total_tasks: number;
  done_tasks: number;
}
export type ExaminationInput = {
  course_id: number;
  title: string;
  exam_date: string;
  start_time: string;
  end_time: string | null;
  venue: string;
  instructions: string;
};

export interface RevisionTask {
  id: number;
  examination_id: number;
  title: string;
  is_completed: number;
  completed_at: string | null;
  created_at: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  assignments: boolean;
  exams: boolean;
  lectures: boolean;
  study: boolean;
}

export interface PomodoroSettings {
  focus: number;
  short: number;
  long: number;
  longEvery: number;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Prefs {
  onboarded: boolean;
  theme: ThemeMode;
  notifications: NotificationPrefs;
  pomodoro: PomodoroSettings;
}
