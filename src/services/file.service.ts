import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as notesRepo from '@/repositories/notes.repository';

/**
 * Managed file storage. Picked files are COPIED into the app's private document directory
 * (never rely on temporary picker URIs). The database stores only the file reference.
 */
const MATERIALS_DIR = 'materials';
const ATTACHMENTS_DIR = 'attachments';

function ensureDir(name: string): Directory {
  const dir = new Directory(Paths.document, name);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

const safeName = (n: string) => n.replace(/[^\w.\-]+/g, '_').slice(-80) || 'file';

export interface PickedFile {
  uri: string;
  name: string;
  size: number;
  mimeType: string;
}

export async function pickDocument(types: string | string[] = '*/*'): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return { uri: a.uri, name: a.name, size: a.size ?? 0, mimeType: a.mimeType ?? '' };
}

/** Copies a picked file into managed storage and returns the permanent location. */
export function copyIntoManagedStorage(file: PickedFile, folder: 'materials' | 'attachments'): { uri: string; size: number } {
  const dir = ensureDir(folder === 'materials' ? MATERIALS_DIR : ATTACHMENTS_DIR);
  const dest = new File(dir, `${Date.now()}-${safeName(file.name)}`);
  new File(file.uri).copy(dest);
  return { uri: dest.uri, size: dest.exists ? dest.size ?? file.size : file.size };
}

export async function importMaterial(input: { courseId: number; title: string; file: PickedFile }): Promise<number> {
  const copied = copyIntoManagedStorage(input.file, 'materials');
  try {
    return await notesRepo.insertMaterial({
      course_id: input.courseId,
      title: input.title,
      file_name: input.file.name,
      file_uri: copied.uri,
      file_type: input.file.mimeType || extensionOf(input.file.name),
      file_size: copied.size,
    });
  } catch (e) {
    deleteFileQuietly(copied.uri); // don't leave an orphaned copy behind
    throw e;
  }
}

export function extensionOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

export function isPdf(fileType: string, fileName: string): boolean {
  return fileType.includes('pdf') || extensionOf(fileName) === 'pdf';
}

export function fileExists(uri: string | null | undefined): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export function deleteFileQuietly(uri: string | null | undefined): void {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}

/** Deletes a managed file only if it lives in our private folders and no other record uses it. */
export async function deleteManagedFile(uri: string): Promise<void> {
  const managed = uri.includes(`/${MATERIALS_DIR}/`) || uri.includes(`/${ATTACHMENTS_DIR}/`);
  if (!managed) return;
  if ((await notesRepo.countMaterialsWithUri(uri)) > 0) return;
  deleteFileQuietly(uri);
}

export async function openExternally(uri: string, mimeType?: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Opening files is not supported on this device.');
  await Sharing.shareAsync(uri, { mimeType: mimeType || undefined, dialogTitle: 'Open with…' });
}

/** Writes text into the cache folder and returns its URI (used for backups). */
export function writeCacheFile(name: string, content: string): string {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(content);
  return f.uri;
}

export async function readTextFile(uri: string): Promise<string> {
  return new File(uri).text();
}

export function deleteManagedDirectories(): void {
  for (const name of [MATERIALS_DIR, ATTACHMENTS_DIR]) {
    try {
      const d = new Directory(Paths.document, name);
      if (d.exists) d.delete();
    } catch {}
  }
}

export async function shareFile(uri: string, mimeType: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: title, UTI: 'public.json' });
}
