import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/common/ui';
import { CourseSelect, DateTimeField, OptionChips, TextField } from '@/components/forms/fields';
import { createStudySession, getSessionById, updateStudySession } from '@/services/study.service';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty, parsePositiveInt } from '@/utils/validation';

const DURATIONS = [25, 45, 60, 90, 120];

function nextHour(): Date {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
}

export default function SessionForm() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const editId = params.id ? Number(params.id) : null;

  const [courseId, setCourseId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [start, setStart] = useState<Date>(() => {
    if (params.date) { const d = new Date(params.date); if (!isNaN(d.getTime())) { d.setHours(new Date().getHours() + 1, 0, 0, 0); return d; } }
    return nextHour();
  });
  const [duration, setDuration] = useState('60');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editId) return;
    getSessionById(editId).then((s) => {
      if (!s) return;
      setCourseId(s.course_id); setTitle(s.title); setObjective(s.description);
      setStart(new Date(s.scheduled_start)); setDuration(String(s.planned_duration));
    });
  }, [editId]);

  const save = async () => {
    const e: Errors = {};
    if (isEmpty(title)) e.title = 'Give the session a title.';
    if (!courseId) e.course = 'Select a course.';
    const mins = parsePositiveInt(duration);
    if (mins === null || mins > 720) e.duration = 'Enter a duration between 1 and 720 minutes.';
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    try {
      const data = { course_id: courseId!, title, description: objective, scheduled_start: start.toISOString(), planned_duration: mins! };
      if (editId) await updateStudySession(editId, data);
      else await createStudySession(data);
      router.back();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit Study Session' : 'Add Study Session' }} />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Revise sorting algorithms" error={errors.title} autoCapitalize="sentences" />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <DateTimeField label="Date & start time" mode="datetime" value={start} onChange={setStart} />
      <OptionChips
        label="Planned duration"
        options={DURATIONS.map((d) => ({ value: String(d), label: d >= 60 ? `${d / 60}h` : `${d}m` }))}
        value={DURATIONS.includes(Number(duration)) ? duration : null}
        onChange={setDuration}
      />
      <TextField label="Duration in minutes" value={duration} onChangeText={setDuration} keyboardType="number-pad" error={errors.duration} />
      <TextField label="Study objectives (optional)" value={objective} onChangeText={setObjective} multiline placeholder="What do you want to achieve in this session?" />
      <Button title={editId ? 'Save changes' : 'Schedule session'} onPress={save} loading={saving} icon="Save" />
    </Screen>
  );
}
