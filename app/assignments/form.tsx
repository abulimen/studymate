import React, { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Icon, IconButton, Row, Text } from '@/components/common/ui';
import { CourseSelect, DateTimeField, Field, OptionChips, TextField } from '@/components/forms/fields';
import { useTheme } from '@/contexts/AppContext';
import { PRIORITIES, STATUS_LABEL } from '@/constants';
import { createAssignment, getAssignmentById, updateAssignment } from '@/services/assignment.service';
import { copyIntoManagedStorage, deleteFileQuietly, pickDocument } from '@/services/file.service';
import { addDays } from '@/utils/date';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty, parsePositiveInt } from '@/utils/validation';
import type { AssignmentStatus, Priority } from '@/types';

function defaultDeadline(): Date {
  const d = addDays(new Date(), 1);
  d.setHours(17, 0, 0, 0);
  return d;
}

export default function AssignmentForm() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string; courseId?: string }>();
  const editId = params.id ? Number(params.id) : null;

  const [courseId, setCourseId] = useState<number | null>(params.courseId ? Number(params.courseId) : null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState<Date>(defaultDeadline());
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<AssignmentStatus>('not_started');
  const [minutes, setMinutes] = useState('');
  const [attachment, setAttachment] = useState<{ uri: string; name: string } | null>(null);
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<Awaited<ReturnType<typeof pickDocument>>>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [showMore, setShowMore] = useState(Boolean(editId));

  useEffect(() => {
    if (!editId) return;
    getAssignmentById(editId).then((a) => {
      if (!a) return;
      setCourseId(a.course_id); setTitle(a.title); setDescription(a.description); setDeadline(new Date(a.deadline));
      setPriority(a.priority); setStatus(a.status); setMinutes(a.estimated_minutes?.toString() ?? '');
      if (a.attachment_uri) { setAttachment({ uri: a.attachment_uri, name: a.attachment_name ?? 'Attachment' }); setOriginalUri(a.attachment_uri); }
    });
  }, [editId]);

  const pick = async () => {
    try {
      const f = await pickDocument('*/*');
      if (f) { setPendingFile(f); setAttachment({ uri: f.uri, name: f.name }); }
    } catch (e) { showError(e); }
  };

  const save = async () => {
    const e: Errors = {};
    if (isEmpty(title)) e.title = 'Assignment title is required.';
    if (!courseId) e.course = 'Every assignment must belong to a course.';
    const est = minutes.trim() ? parsePositiveInt(minutes) : null;
    if (minutes.trim() && est === null) e.minutes = 'Enter a whole number of minutes.';
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    let newUri: string | null = null;
    try {
      let attUri = attachment?.uri ?? null;
      if (pendingFile) {
        newUri = copyIntoManagedStorage(pendingFile, 'attachments').uri;
        attUri = newUri;
      }
      const data = {
        course_id: courseId!, title, description, deadline: deadline.toISOString(), priority, status,
        estimated_minutes: est, attachment_uri: attUri, attachment_name: attachment?.name ?? null,
      };
      if (editId) await updateAssignment(editId, data);
      else await createAssignment(data);
      if (originalUri && originalUri !== attUri) deleteFileQuietly(originalUri);
      router.back();
    } catch (err) {
      if (newUri) deleteFileQuietly(newUri);
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit Assignment' : 'Add Assignment' }} />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Binary trees problem set" error={errors.title} autoCapitalize="sentences" />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <DateTimeField label="Deadline" mode="datetime" value={deadline} onChange={setDeadline} />
      <OptionChips label="Priority" options={PRIORITIES.map((p) => ({ value: p.value, label: p.label, color: p.color }))} value={priority} onChange={setPriority} />
      {!showMore ? (
        <Button title="More details (notes, estimate, file)" variant="ghost" small onPress={() => setShowMore(true)} style={{ alignSelf: 'flex-start', marginBottom: 8 }} />
      ) : (
        <>
          {editId ? (
            <OptionChips
              label="Status"
              options={(['not_started', 'in_progress', 'completed'] as AssignmentStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
              value={status}
              onChange={setStatus}
            />
          ) : null}
          <TextField label="Description (optional)" value={description} onChangeText={setDescription} multiline placeholder="Requirements, links, instructions..." />
          <TextField label="Estimated time in minutes (optional)" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="90" error={errors.minutes} />
          <Field label="Attachment (optional)">
            {attachment ? (
              <Card style={{ padding: 12 }}>
                <Row>
                  <Icon name="Paperclip" size={18} color={colors.primary} />
                  <Text style={{ flex: 1 }} numberOfLines={1}>{attachment.name}</Text>
                  <IconButton name="X" onPress={() => { setAttachment(null); setPendingFile(null); }} size={16} />
                </Row>
              </Card>
            ) : (
              <Button title="Attach a file" variant="secondary" icon="Paperclip" onPress={pick} />
            )}
          </Field>
        </>
      )}
      <View style={{ height: 6 }} />
      <Button title={editId ? 'Save changes' : 'Add assignment'} onPress={save} loading={saving} icon="Save" />
    </Screen>
  );
}
