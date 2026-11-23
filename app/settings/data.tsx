import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Icon, Row, Text } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import { deleteAllData, exportData, restoreFromFile } from '@/services/backup.service';
import { pickDocument } from '@/services/file.service';
import { confirmAction, showError, showInfo } from '@/utils/feedback';

export default function DataManagement() {
  const router = useRouter();
  const { colors, reload } = useApp();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e) { showError(e); } finally { setBusy(null); }
  };

  const restore = () =>
    confirmAction({
      title: 'Restore from backup?', message: 'This REPLACES all data currently on this device with the contents of the backup file.',
      confirmLabel: 'Choose file', destructive: true,
      onConfirm: () => run('restore', async () => {
        const f = await pickDocument(['application/json', 'text/plain', '*/*']);
        if (!f) return;
        const res = await restoreFromFile(f.uri);
        showInfo('Restore complete', `${res.records} records restored.`);
      }),
    });

  const wipe = () =>
    confirmAction({
      title: 'Delete ALL data?',
      message: 'Courses, timetable, assignments, study sessions, notes, materials, exams, and settings will be erased. Export a backup first if you might need them.',
      confirmLabel: 'Continue',
      destructive: true,
      onConfirm: () =>
        confirmAction({
          title: 'Are you completely sure?',
          message: 'This permanently erases everything on this device and cannot be undone.',
          confirmLabel: 'Erase everything',
          destructive: true,
          onConfirm: () =>
            run('wipe', async () => {
              await deleteAllData();
              await reload();
              router.replace('/');
            }),
        }),
    });

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Data Management' }} />
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <Row gap={12} style={{ alignItems: 'flex-start' }}>
          <Icon name="ShieldCheck" color={colors.primary} />
          <Text style={{ flex: 1 }} variant="caption">Everything is stored privately on this device. Nothing is uploaded. Because there is no cloud backup, uninstalling the app or losing your phone means losing your data; export a backup regularly.</Text>
        </Row>
      </Card>

      <View style={{ gap: 12, marginTop: 18 }}>
        <Card style={{ gap: 10 }}>
          <Text variant="heading">Export data</Text>
          <Text muted variant="caption">Save a JSON backup of all your courses, timetable, assignments, sessions, notes, material records, exams and profile. Share it to Files, Drive, email…</Text>
          <Button title="Export backup" icon="Upload" loading={busy === 'export'} onPress={() => run('export', exportData)} />
        </Card>
        <Card style={{ gap: 10 }}>
          <Text variant="heading">Restore data</Text>
          <Text muted variant="caption">Import a StudyMate backup file. Imported PDFs and attachments are not included in backups (only their records).</Text>
          <Button title="Restore from backup" variant="secondary" icon="Download" loading={busy === 'restore'} onPress={restore} />
        </Card>
        <Card style={{ gap: 10, borderColor: colors.danger }}>
          <Text variant="heading" color={colors.danger}>Delete all data</Text>
          <Text muted variant="caption">Permanently erases every record, imported file and setting from this device.</Text>
          <Button title="Delete everything" variant="danger" icon="Trash2" loading={busy === 'wipe'} onPress={wipe} />
        </Card>
      </View>
    </Screen>
  );
}
