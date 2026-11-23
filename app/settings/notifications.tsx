import React, { useEffect, useState } from 'react';
import { Linking, Switch } from 'react-native';
import { Stack } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Row, Text } from '@/components/common/ui';
import { View } from 'react-native';
import { useApp } from '@/contexts/AppContext';
import { hasPermission, requestPermission } from '@/services/notification.service';
import type { NotificationPrefs } from '@/types';
import { showError, showInfo } from '@/utils/feedback';

const OPTIONS: { key: keyof Omit<NotificationPrefs, 'enabled'>; label: string; sub: string }[] = [
  { key: 'lectures', label: 'Lecture reminders', sub: '15 minutes before each lecture, every week' },
  { key: 'assignments', label: 'Assignment deadlines', sub: '24 hours and 1 hour before the deadline' },
  { key: 'exams', label: 'Examination reminders', sub: '1 day and 2 hours before the exam' },
  { key: 'study', label: 'Study sessions', sub: 'When a planned session is due to begin' },
];

export default function NotificationSettings() {
  const { prefs, updatePrefs, colors } = useApp();
  const [granted, setGranted] = useState<boolean | null>(null);
  const n = prefs.notifications;

  useEffect(() => { hasPermission().then(setGranted); }, []);

  const set = async (patch: Partial<NotificationPrefs>) => {
    try {
      if ((patch.enabled || (patch.enabled === undefined && n.enabled)) && !granted) {
        const ok = await requestPermission();
        setGranted(ok);
        if (!ok) showInfo('Permission needed', 'Allow notifications for StudyMate in your device settings to receive reminders.');
      }
      await updatePrefs({ notifications: { ...n, ...patch } });
    } catch (e) { showError(e); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Notification Settings' }} />
      {granted === false ? (
        <Card style={{ backgroundColor: colors.warningSoft, borderColor: colors.warning, marginBottom: 14 }}>
          <Text variant="label">Notifications are blocked</Text>
          <Text variant="caption" muted style={{ marginTop: 4 }}>Reminders can't be delivered until you allow notifications.</Text>
          <Row gap={10} style={{ marginTop: 10 }}>
            <Button small title="Allow" onPress={async () => setGranted(await requestPermission())} />
            <Button small variant="secondary" title="Open settings" onPress={() => Linking.openSettings()} />
          </Row>
        </Card>
      ) : null}
      <Card>
        <Row style={{ paddingVertical: 4 }}>
          <View style={{ flex: 1 }}>
            <Text variant="heading">Enable reminders</Text>
            <Text variant="caption" muted>Master switch for all notifications</Text>
          </View>
          <Switch value={n.enabled} onValueChange={(v) => set({ enabled: v })} trackColor={{ true: colors.primary }} />
        </Row>
      </Card>
      <Card style={{ marginTop: 12, gap: 8, opacity: n.enabled ? 1 : 0.5 }}>
        {OPTIONS.map((o) => (
          <Row key={o.key} style={{ paddingVertical: 6 }}>
            <View style={{ flex: 1 }}>
              <Text variant="label" style={{ fontSize: 15 }}>{o.label}</Text>
              <Text variant="caption" muted>{o.sub}</Text>
            </View>
            <Switch disabled={!n.enabled} value={n[o.key]} onValueChange={(v) => set({ [o.key]: v })} trackColor={{ true: colors.primary }} />
          </Row>
        ))}
      </Card>
      <Text variant="caption" muted style={{ marginTop: 14 }}>
        Reminders are scheduled locally on your device. Your phone's operating system controls exact delivery time, so a reminder may arrive a little late.
      </Text>
    </Screen>
  );
}
