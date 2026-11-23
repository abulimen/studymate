import { emitChange, getDb } from '@/database';
import type { Material, Note, NoteInput } from '@/types';

const NOTE_SELECT = `SELECT n.*, c.course_code, c.course_title, c.color AS course_color
  FROM notes n JOIN courses c ON c.id = n.course_id`;

export async function getNotes(opts?: { courseId?: number | null; query?: string; bookmarkedOnly?: boolean; limit?: number; offset?: number }): Promise<Note[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts?.courseId) {
    where.push('n.course_id = ?');
    params.push(opts.courseId);
  }
  if (opts?.bookmarkedOnly) where.push('n.is_bookmarked = 1');
  const q = opts?.query?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    where.push(`(n.title LIKE ? ESCAPE '\\' OR n.content LIKE ? ESCAPE '\\')`);
    params.push(like, like);
  }
  const lim = opts?.limit ? ` LIMIT ${Math.floor(opts.limit)} OFFSET ${Math.floor(opts.offset ?? 0)}` : '';
  return db.getAllAsync<Note>(
    `${NOTE_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY n.is_bookmarked DESC, n.updated_at DESC${lim}`,
    params
  );
}

export async function getNoteById(id: number): Promise<Note | null> {
  const db = await getDb();
  return db.getFirstAsync<Note>(`${NOTE_SELECT} WHERE n.id = ?`, [id]);
}

export async function insertNote(d: NoteInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const res = await db.runAsync(
    'INSERT INTO notes (course_id, title, content, is_bookmarked, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)',
    [d.course_id, d.title.trim(), d.content, now, now]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function updateNoteRow(id: number, d: NoteInput): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE notes SET course_id = ?, title = ?, content = ?, updated_at = ? WHERE id = ?', [
    d.course_id, d.title.trim(), d.content, new Date().toISOString(), id,
  ]);
  emitChange();
}

export async function deleteNoteRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
  emitChange();
}

export async function toggleBookmark(id: number): Promise<void> {
  const db = await getDb();
  // Bookmarking is not an edit of the note content, so updated_at is left untouched.
  await db.runAsync('UPDATE notes SET is_bookmarked = 1 - is_bookmarked WHERE id = ?', [id]);
  emitChange();
}

/* ------------------------------ Materials ------------------------------ */

const MAT_SELECT = `SELECT m.*, c.course_code, c.course_title, c.color AS course_color
  FROM materials m JOIN courses c ON c.id = m.course_id`;

export async function getMaterials(courseId?: number | null): Promise<Material[]> {
  const db = await getDb();
  if (courseId) return db.getAllAsync<Material>(`${MAT_SELECT} WHERE m.course_id = ? ORDER BY m.created_at DESC`, [courseId]);
  return db.getAllAsync<Material>(`${MAT_SELECT} ORDER BY m.created_at DESC`);
}

export async function getMaterialById(id: number): Promise<Material | null> {
  const db = await getDb();
  return db.getFirstAsync<Material>(`${MAT_SELECT} WHERE m.id = ?`, [id]);
}

export async function insertMaterial(d: {
  course_id: number; title: string; file_name: string; file_uri: string; file_type: string; file_size: number;
}): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO materials (course_id, title, file_name, file_uri, file_type, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [d.course_id, d.title.trim(), d.file_name, d.file_uri, d.file_type, d.file_size, new Date().toISOString()]
  );
  emitChange();
  return res.lastInsertRowId;
}

export async function deleteMaterialRow(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM materials WHERE id = ?', [id]);
  emitChange();
}

export async function getMaterialUrisByCourse(courseId: number): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ file_uri: string }>('SELECT file_uri FROM materials WHERE course_id = ?', [courseId]);
  return rows.map((r) => r.file_uri);
}

/** Number of material rows referencing a file (used to avoid deleting a file that is still referenced). */
export async function countMaterialsWithUri(uri: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM materials WHERE file_uri = ?', [uri]);
  return row?.n ?? 0;
}
