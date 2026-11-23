import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, useWindowDimensions, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Text } from '@/components/common/ui';
import { CourseSelect, DateTimeField, OptionChips, TextField } from '@/components/forms/fields';
import { useTheme } from '@/contexts/AppContext';
import { DAY_NAMES, WEEK_ORDER } from '@/constants';
import { checkLectureConflict, createLecture, deleteLecture, getLectureById, updateLecture } from '@/services/timetable.service';
import { formatTime, timeToDate, toTimeString } from '@/utils/date';
import { confirmAction, showError } from '@/utils/feedback';
import { Errors, hasErrors, validateTimeRange } from '@/utils/validation';
import type { LectureInput } from '@/types';

export default function LectureForm() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string; courseId?: string; day?: string }>();
  const editId = params.id ? Number(params.id) : null;

  const [courseId, setCourseId] = useState<number | null>(params.courseId ? Number(params.courseId) : null);
  const [day, setDay] = useState<number>(params.day !== undefined ? Number(params.day) : new Date().getDay());
  const [start, setStart] = useState<Date>(timeToDate('08:00'));
  const [end, setEnd] = useState<Date>(timeToDate('10:00'));
  const [venue, setVenue] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editId) return;
    getLectureById(editId).then((l) => {
      if (!l) return;
      setCourseId(l.course_id); setDay(l.day_of_week); setStart(timeToDate(l.start_time)); setEnd(timeToDate(l.end_time));
      setVenue(l.venue); setNotes(l.notes);
    });
  }, [editId]);

  const persist = async (data: LectureInput) => {
    if (editId) await updateLecture(editId, data);
    else await createLecture(data);
    router.back();
  };

  const save = async () => {
    const e: Errors = {};
    if (!courseId) e.course = 'Select a course.';
    const range = validateTimeRange(toTimeString(start), toTimeString(end));
    if (range) e.end = range;
    setErrors(e);
    if (hasErrors(e)) return;
    const data: LectureInput = {
      course_id: courseId!, day_of_week: day, start_time: toTimeString(start), end_time: toTimeString(end), venue, notes,
    };
    setSaving(true);
    try {
      const conflicts = await checkLectureConflict(data, editId ?? undefined);
      if (conflicts.length) {
        const list = conflicts.map((c) => `• ${c.course_code} (${formatTime(c.start_time)} – ${formatTime(c.end_time)})`).join('\n');
        Alert.alert('Timetable conflict', `This lecture overlaps with:\n${list}\n\nDo you want to save it anyway?`, [
          { text: 'Change time', style: 'cancel', onPress: () => setSaving(false) },
          { text: 'Save anyway', onPress: () => persist(data).catch(showError).finally(() => setSaving(false)) },
        ]);
        return;
      }
      await persist(data);
    } catch (err) {
      showError(err);
    }
    setSaving(false);
  };

  const remove = () =>
    confirmAction({
      title: 'Delete lecture?', message: 'This lecture will be removed from your timetable.', confirmLabel: 'Delete', destructive: true,
      onConfirm: async () => { await deleteLecture(editId!); router.back(); },
    });

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit Lecture' : 'Add Lecture' }} />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <OptionChips label="Day of the week" options={WEEK_ORDER.map((d) => ({ value: d, label: DAY_NAMES[d].slice(0, 3) }))} value={day} onChange={setDay} />
      <View style={{ flexDirection: width < 380 ? 'column' : 'row', gap: width < 380 ? 0 : 12 }}>
        <View style={{ flex: 1 }}><DateTimeField label="Starts" mode="time" value={start} onChange={setStart} /></View>
        <View style={{ flex: 1 }}><DateTimeField label="Ends" mode="time" value={end} onChange={setEnd} error={errors.end} /></View>
      </View>
      <TextField label="Venue (optional)" value={venue} onChangeText={setVenue} placeholder="Lecture Theatre 2" />
      <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline placeholder="Anything to remember?" />
      <Card style={{ marginBottom: 16 }}>
        <Text variant="caption" muted>Overlapping lectures are detected when you save, and you'll be warned before they are added to the timetable. A reminder is sent 15 minutes before this lecture every week.</Text>
      </Card>
      <Button title={editId ? 'Save changes' : 'Add lecture'} onPress={save} loading={saving} icon="Save" />
      {editId ? <Button title="Delete lecture" variant="danger" icon="Trash2" onPress={remove} style={{ marginTop: 10 }} /> : null}
    </Screen>
  );
}
