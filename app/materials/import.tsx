import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Icon, IconButton, Row, Text } from '@/components/common/ui';
import { CourseSelect, Field, TextField } from '@/components/forms/fields';
import { useTheme } from '@/contexts/AppContext';
import { PickedFile, pickDocument } from '@/services/file.service';
import { importMaterial } from '@/services/notes.service';
import { formatBytes } from '@/utils/date';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty } from '@/utils/validation';

export default function ImportMaterial() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ courseId?: string }>();
  const [courseId, setCourseId] = useState<number | null>(params.courseId ? Number(params.courseId) : null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const pick = async () => {
    try {
      const f = await pickDocument(['application/pdf', 'image/*', 'text/*', 'application/*']);
      if (f) {
        setFile(f);
        if (isEmpty(title)) setTitle(f.name.replace(/\.[^.]+$/, ''));
      }
    } catch (e) { showError(e); }
  };

  const save = async () => {
    const e: Errors = {};
    if (!courseId) e.course = 'Select a course.';
    if (!file) e.file = 'Choose a file to import.';
    if (isEmpty(title)) e.title = 'Give the material a title.';
    setErrors(e);
    if (hasErrors(e)) return;
    setSaving(true);
    try {
      await importMaterial({ courseId: courseId!, title, file: file! });
      router.back();
    } catch (err) {
      showError(err, 'Import failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Import Material' }} />
      <CourseSelect value={courseId} onChange={setCourseId} error={errors.course} />
      <Field label="File" error={errors.file} hint="The file is copied into StudyMate's private storage, so it stays available even if the original moves.">
        {file ? (
          <Card style={{ padding: 12 }}>
            <Row>
              <Icon name="FileText" color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} variant="label">{file.name}</Text>
                <Text variant="caption" muted>{formatBytes(file.size)}</Text>
              </View>
              <IconButton name="X" size={16} onPress={() => setFile(null)} />
            </Row>
          </Card>
        ) : (
          <Button title="Choose PDF or document" variant="secondary" icon="FileUp" onPress={pick} />
        )}
      </Field>
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="Week 3 slides" error={errors.title} />
      <Button title="Import" onPress={save} loading={saving} icon="Download" />
    </Screen>
  );
}
