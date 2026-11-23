import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Icon, Row, Text } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import { requestPermission } from '@/services/notification.service';
import { NotificationPrefs } from '@/types';
import { showError, showInfo } from '@/utils/feedback';

const OPTIONS: { key: keyof Omit<NotificationPrefs, 'enabled'>; label: string; sub: string }[] = [
  { key: 'lectures', label: 'Lecture reminders', sub: '15 minutes before each lecture' },
  { key: 'assignments', label: 'Assignment deadlines', sub: '24 hours and 1 hour before due' },
  { key: 'exams', label: 'Examination reminders', sub: '1 day and 2 hours before' },
  { key: 'study', label: 'Study sessions', sub: 'When a planned session begins' },
];

export default function NotificationSetup() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { prefs, updatePrefs, colors } = useApp();
  const [n, setN] = useState<NotificationPrefs>(prefs.notifications);
  const [busy, setBusy] = useState(false);

  const finish = async (enable: boolean) => {
    setBusy(true);
    try {
      let enabled = enable;
      if (enable) {
        const granted = await requestPermission();
        if (!granted) {
          enabled = false;
          showInfo('Notifications are off', 'You can enable them later from Profile → Notification Settings.');
        }
      }
      await updatePrefs({ onboarded: true, notifications: { ...n, enabled } });
      router.replace('/(tabs)');
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: insets.top + 24 }}>
      <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Icon name="BellRing" size={34} color={colors.primary} />
      </View>
      <Text variant="hero" style={{ fontSize: 28 }}>Stay on track</Text>
      <Text muted style={{ marginTop: 6, marginBottom: 20 }}>Choose which reminders you want. They are scheduled on your device; no internet required.</Text>
      <Card style={{ gap: 4 }}>
        {OPTIONS.map((o) => (
          <Row key={o.key} style={{ paddingVertical: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="label" style={{ fontSize: 15 }}>{o.label}</Text>
              <Text variant="caption" muted>{o.sub}</Text>
            </View>
            <Switch value={n[o.key]} onValueChange={(v) => setN({ ...n, [o.key]: v })} trackColor={{ true: colors.primary }} />
          </Row>
        ))}
      </Card>
      <View style={{ gap: 10, marginTop: 24 }}>
        <Button title="Allow notifications & start" onPress={() => finish(true)} loading={busy} />
        <Button title="Maybe later" variant="ghost" onPress={() => finish(false)} disabled={busy} />
      </View>
    </Screen>
  );
}
