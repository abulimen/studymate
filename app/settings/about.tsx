import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Icon, Row, Text } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import { APP_NAME, TAGLINE } from '@/constants';

const FACTS = [
  'Local-first: all data lives in an on-device SQLite database.',
  'Works fully offline: no account, no server, no tracking.',
  'Imported files are kept in the app\'s private storage.',
  'Reminders are scheduled locally with your device notifications.',
  'Export or delete your data at any time from Profile → Data Management.',
];

export default function About() {
  const { colors } = useApp();
  return (
    <Screen>
      <Stack.Screen options={{ title: `About ${APP_NAME}` }} />
      <View style={{ alignItems: 'center', gap: 8, marginVertical: 16 }}>
        <View style={{ width: 88, height: 88, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="GraduationCap" size={46} color="#fff" />
        </View>
        <Text variant="hero">{APP_NAME}</Text>
        <Text muted>{TAGLINE}</Text>
        <Text variant="caption" muted>Version 1.0.0</Text>
      </View>
      <Card style={{ gap: 14 }}>
        {FACTS.map((f) => (
          <Row key={f} gap={12} style={{ alignItems: 'flex-start' }}>
            <Icon name="Check" size={18} color={colors.success} strokeWidth={3} />
            <Text style={{ flex: 1 }}>{f}</Text>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
