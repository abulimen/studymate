import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/common/ui';
import { ColorPicker, TextField } from '@/components/forms/fields';
import { COURSE_COLORS } from '@/constants/theme';
import { createCourse, getCourseById, updateCourse } from '@/services/course.service';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty } from '@/utils/validation';

export default function CourseForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [credit, setCredit] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [color, setColor] = useState(COURSE_COLORS[0]);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getCourseById(Number(id)).then((c) => {
      if (!c) return;
      setCode(c.course_code); setTitle(c.course_title); setDescription(c.description);
      setCredit(c.credit_unit?.toString() ?? ''); setLecturer(c.lecturer); setColor(c.color);
    });
  }, [id]);

  const save = async () => {
    const e: Errors = {};
    if (isEmpty(code)) e.code = 'Course code is required (e.g. CSC 201).';
    if (isEmpty(title)) e.title = 'Course title is required.';
    const cu = credit.trim() ? Number(credit) : null;
    if (cu !== null && (!Number.isInteger(cu) || cu < 0 || cu > 30)) e.credit = 'Enter a whole number between 0 and 30.';
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    try {
      const data = { course_code: code, course_title: title, description, credit_unit: cu, lecturer, color };
      if (editing) await updateCourse(Number(id), data);
      else await createCourse(data);
      router.back();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editing ? 'Edit Course' : 'Add Course' }} />
      <TextField label="Course code" value={code} onChangeText={setCode} placeholder="CSC 201" autoCapitalize="characters" error={errors.code} />
      <TextField label="Course title" value={title} onChangeText={setTitle} placeholder="Data Structures" autoCapitalize="words" error={errors.title} />
      <TextField label="Description (optional)" value={description} onChangeText={setDescription} multiline placeholder="What is this course about?" />
      <TextField label="Credit unit (optional)" value={credit} onChangeText={setCredit} keyboardType="number-pad" placeholder="3" error={errors.credit} />
      <TextField label="Lecturer (optional)" value={lecturer} onChangeText={setLecturer} placeholder="Dr. Adeyemi" autoCapitalize="words" />
      <ColorPicker value={color} onChange={setColor} />
      <Button title={editing ? 'Save changes' : 'Add course'} onPress={save} loading={saving} icon="Save" />
    </Screen>
  );
}
