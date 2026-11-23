import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/common/ui';
import { CourseSelect, DateTimeField, TextField } from '@/components/forms/fields';
import { createExamination, getExaminationById, updateExamination } from '@/services/exam.service';
import { addDays, parseDateKey, timeToDate, toDateKey, toTimeString } from '@/utils/date';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty, validateTimeRange } from '@/utils/validation';

export default function ExamForm() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string; courseId?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const [courseId, setCourseId] = useState<number | null>(params.courseId ? Number(params.courseId) : null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date>(addDays(new Date(), 14));
  const [start, setStart] = useState<Date>(timeToDate('09:00'));
  const [end, setEnd] = useState<Date | null>(null);
  const [venue, setVenue] = useState('');
  const [instructions, setInstructions] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editId) return;
    getExaminationById(editId).then((e) => {
      if (!e) return;
      setCourseId(e.course_id); setTitle(e.title); setDate(parseDateKey(e.exam_date)); setStart(timeToDate(e.start_time));
      setEnd(e.end_time ? timeToDate(e.end_time) : null); setVenue(e.venue); setInstructions(e.instructions);
    });
  }, [editId]);

  const save = async () => {
    const er: Errors = {};
    if (isEmpty(title)) er.title = 'Examination title is required.';
    if (!courseId) er.course = 'Select a course.';
    if (end) { const r = validateTimeRange(toTimeString(start), toTimeString(end)); if (r) er.end = r; }
    setErrors(er);
    if (hasErrors(er)) return;
    setSaving(true);
    try {
      const data = {
        course_id: courseId!, title, exam_date: toDateKey(date), start_time: toTimeString(start),
        end_time: end ? toTimeString(end) : null, venue, instructions,
      };
      if (editId) await updateExamination(editId, data);
      else await createExamination(data);
      router.back();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit Examination' : 'Add Examination' }} />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Mid-semester test" error={errors.title} autoCapitalize="sentences" />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <DateTimeField label="Examination date" mode="date" value={date} onChange={setDate} />
      <View style={{ flexDirection: width < 380 ? 'column' : 'row', gap: width < 380 ? 0 : 12 }}>
        <View style={{ flex: 1 }}><DateTimeField label="Starts" mode="time" value={start} onChange={setStart} /></View>
        <View style={{ flex: 1 }}><DateTimeField label="Ends (optional)" mode="time" value={end} onChange={setEnd} optional onClear={() => setEnd(null)} error={errors.end} /></View>
      </View>
      <TextField label="Venue (optional)" value={venue} onChangeText={setVenue} placeholder="Main Hall B" />
      <TextField label="Instructions (optional)" value={instructions} onChangeText={setInstructions} multiline placeholder="Bring calculator, student ID…" />
      <Button title={editId ? 'Save changes' : 'Add examination'} onPress={save} loading={saving} icon="Save" />
    </Screen>
  );
}
