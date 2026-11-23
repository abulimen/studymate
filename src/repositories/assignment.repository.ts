import { emitChange, getDb } from '@/database';
import type { Assignment, AssignmentInput, AssignmentStatus } from '@/types';

const SELECT = `SELECT a.*, c.course_code, c.course_title, c.color AS course_color
  FROM assignments a JOIN courses c ON c.id = a.course_id`;

type Row = Omit<Assignment, 'display_status'>;

/** Overdue is derived: not completed and deadline already passed. */
export function deriveStatus(a: Pick<Row, 'status' | 'deadline'>, now = Date.now()): Assignment['display_status'] {
  if (a.status === 'completed') return 'completed';
  if (new Date(a.deadline).getTime() < now) return 'overdue';
  return a.status;
}

function withDerived(rows: Row[]): Assignment[] {
  const now = Date.now();
  return rows.map((r) => ({ ...r, display_status: deriveStatus(r, now) }));
}

export interface PageOpts {
  limit?: number;
  offset?: number;
}
const page = (o?: PageOpts) => (o?.limit ? ` LIMIT ${Math.floor(o.limit)} OFFSET ${Math.floor(o.offset ?? 0)}` : '');

/** All assignments sorted by deadline (earliest first). */
export async function getAssignments(opts?: PageOpts): Promise<Assignment[]> {
  const db = await getDb();
  return withDerived(await db.getAllAsync<Row>(`${SELECT} ORDER BY a.deadline ASC${page(opts)}`));
}

export async function getPendingAssignments(opts?: PageOpts): Promise<Assignment[]> {
  const db = await getDb();
  return withDerived(
    await db.getAllAsync<Row>(`${SELECT} WHERE a.status != 'completed' ORDER BY a.deadline ASC${page(opts)}`)
  );
}

export async function getCompletedAssignments(opts?: PageOpts): Promise<Assignment[]> {
  const db = await getDb();
  return withDerived(
    await db.getAllAsync<Row>(`${SELECT} WHERE a.status = 'completed' ORDER BY a.completed_at DESC${page(opts)}`)
  );
}

export async function getOverdueAssignments(opts?: PageOpts): Promise<Assignment[]> {
  const db = await getDb();
  return withDerived(
    await db.getAllAsync<Row>(
      `${SELECT} WHERE a.status != 'completed' AND a.deadline < ? ORDER BY a.deadline ASC${page(opts)}`,
      [new Date().toISOString()]
    )
  );
}

export async function getAssignmentsByCourse(courseId: number): Promise<Assignment[]> {
  const db = await getDb();
  return withDerived(await db.getAllAsync<Row>(`${SELECT} WHERE a.course_id = ? ORDER BY a.deadline ASC`, [courseId]));
}

export async function getAssignmentById(id: number): Promise<Assignment | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>(`${SELECT} WHERE a.id = ?`, [id]);
  return row ? withDerived([row])[0] : null;
}

export async function insertAssignment(d: AssignmentInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const completedAt = d.status === 'completed' ? now : null;
  const res = await db.runAsync(
    `INSERT INTO assignments (course_id, title, description, deadline, priority, status, estimated_minutes, completed_at,
       attachment_uri, attachment_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.course_id, d.title.trim(), d.description.trim(), d.deadline, d.priority, d.status, d.estimated_minutes,
      completedAt, d.attachment_uri, d.attachment_name, now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateAssignmentRow(id: number, d: AssignmentInput): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<{ completed_at: string | null }>(
    'SELECT completed_at FROM assignments WHERE id = ?', [id]
  );
  // Completed assignments keep their completion date; un-completing clears it.
  const completedAt = d.status === 'completed' ? existing?.completed_at ?? now : null;
  await db.runAsync(
    `UPDATE assignments SET course_id = ?, title = ?, description = ?, deadline = ?, priority = ?, status = ?,
       estimated_minutes = ?, completed_at = ?, attachment_uri = ?, attachment_name = ?, updated_at = ? WHERE id = ?`,
    [d.course_id, d.title.trim(), d.description.trim(), d.deadline, d.priority, d.status, d.estimated_minutes,
      completedAt, d.attachment_uri, d.attachment_name, now, id]
  );
  emitChange();
}

export async function setAssignmentStatus(id: number, status: AssignmentStatus): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    'UPDATE assignments SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?',
    [status, status === 'completed' ? now : null, now, id]
  );
  emitChange();
}

export async function deleteAssignmentRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM assignments WHERE id = ?', [id]);
  emitChange();
}
