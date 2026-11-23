import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/common/ui';
import { CourseSelect, TextField } from '@/components/forms/fields';
import { createNote, getNoteById, updateNote } from '@/services/notes.service';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty } from '@/utils/validation';

export default function NoteForm() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; courseId?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const [courseId, setCourseId] = useState<number | null>(params.courseId ? Number(params.courseId) : null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editId) return;
    getNoteById(editId).then((n) => { if (n) { setCourseId(n.course_id); setTitle(n.title); setContent(n.content); } });
  }, [editId]);

  const save = async () => {
    const e: Errors = {};
    if (isEmpty(title)) e.title = 'Note title cannot be empty.';
    if (!courseId) e.course = 'Select a course.';
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    try {
      if (editId) await updateNote(editId, { course_id: courseId!, title, content });
      else await createNote({ course_id: courseId!, title, content });
      router.back();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit Note' : 'Add Note' }} />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Lecture 5: Graph traversal" error={errors.title} autoCapitalize="sentences" />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <TextField label="Content" value={content} onChangeText={setContent} multiline style={{ minHeight: 260 }} placeholder="Start typing your note…" />
      <Button title={editId ? 'Save changes' : 'Save note'} onPress={save} loading={saving} icon="Save" />
    </Screen>
  );
}
