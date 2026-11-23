/**
 * SQLite schema (version 1).
 *
 * Foreign keys are enabled on every connection (see database/index.ts).
 * Deleting a course CASCADES to its timetable entries, assignments, study sessions,
 * notes, materials and examinations. Deleting an examination CASCADES to its revision tasks.
 * The polymorphic `notifications` table is cleaned up by the services (it cannot use a FK).
 */
export const SCHEMA_V1: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    full_name TEXT NOT NULL DEFAULT '',
    institution TEXT NOT NULL DEFAULT '',
    department TEXT NOT NULL DEFAULT '',
    academic_level TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_code TEXT NOT NULL,
    course_title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    credit_unit INTEGER,
    lecturer TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '#6C4CF1',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS timetable (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    venue TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    deadline TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'medium',
    status TEXT NOT NULL DEFAULT 'not_started',
    estimated_minutes INTEGER,
    completed_at TEXT,
    attachment_uri TEXT,
    attachment_name TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    scheduled_start TEXT NOT NULL,
    planned_duration INTEGER NOT NULL,
    actual_duration INTEGER,
    status TEXT NOT NULL DEFAULT 'scheduled',
    completed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    is_bookmarked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_uri TEXT NOT NULL,
    file_type TEXT NOT NULL DEFAULT '',
    file_size INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS examinations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    exam_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    venue TEXT NOT NULL DEFAULT '',
    instructions TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS revision_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    examination_id INTEGER NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    is_completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_type TEXT NOT NULL,
    reference_id INTEGER NOT NULL,
    notification_type TEXT NOT NULL,
    scheduled_at TEXT,
    notification_identifier TEXT NOT NULL,
    is_enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_timetable_day ON timetable(day_of_week, start_time)`,
  `CREATE INDEX IF NOT EXISTS idx_timetable_course ON timetable(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_assignments_deadline ON assignments(deadline)`,
  `CREATE INDEX IF NOT EXISTS idx_assignments_course ON assignments(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_start ON study_sessions(scheduled_start)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_course ON study_sessions(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_notes_course ON notes(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_materials_course ON materials(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_exams_date ON examinations(exam_date)`,
  `CREATE INDEX IF NOT EXISTS idx_revision_exam ON revision_tasks(examination_id)`,
  `CREATE INDEX IF NOT EXISTS idx_notifications_ref ON notifications(reference_type, reference_id)`,
];

/** Tables in dependency order (parents first). Used for export / restore / reset. */
export const TABLES_IN_ORDER = [
  'users',
  'courses',
  'timetable',
  'assignments',
  'study_sessions',
  'notes',
  'materials',
  'examinations',
  'revision_tasks',
] as const;
