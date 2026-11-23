import * as repo from '@/repositories/notes.repository';
import * as files from './file.service';
import type { NoteInput } from '@/types';
import { isEmpty } from '@/utils/validation';

export const getNotes = repo.getNotes;
export const getNotesByCourse = (courseId: number) => repo.getNotes({ courseId });
export const searchNotes = (query: string) => repo.getNotes({ query });
export const getNoteById = repo.getNoteById;
export const toggleBookmark = repo.toggleBookmark;
export const deleteNote = repo.deleteNoteRow;

export const getMaterials = repo.getMaterials;
export const getMaterialsByCourse = (courseId: number) => repo.getMaterials(courseId);
export const getMaterialById = repo.getMaterialById;

function validate(d: NoteInput) {
  if (isEmpty(d.title)) throw new Error('Note title cannot be empty.');
  if (!d.course_id) throw new Error('Please select a course.');
}

export async function createNote(d: NoteInput): Promise<number> {
  validate(d);
  return repo.insertNote(d);
}

export async function updateNote(id: number, d: NoteInput): Promise<void> {
  validate(d);
  await repo.updateNoteRow(id, d);
}

export const importMaterial = files.importMaterial;

/** Removes the database row and then the managed file (if no other record still references it). */
export async function deleteMaterial(id: number): Promise<void> {
  const m = await repo.getMaterialById(id);
  await repo.deleteMaterialRow(id);
  if (m) await files.deleteManagedFile(m.file_uri);
}
