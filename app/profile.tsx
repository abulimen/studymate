import React from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, ListRow, Text } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import { APP_NAME } from '@/constants';

export default function Profile() {
  const router = useRouter();
  const { profile, colors } = useApp();
  const name = profile?.full_name || 'Student';
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'S';

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Profile & Settings' }} />
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="title" color={colors.onPrimary}>{initials}</Text>
        </View>
        <Text variant="title" style={{ marginTop: 6 }}>{name}</Text>
        {profile?.institution ? <Text muted>{profile.institution}</Text> : null}
        {profile?.department || profile?.academic_level ? (
          <Text variant="caption" muted>{[profile?.department, profile?.academic_level].filter(Boolean).join(' · ')}</Text>
        ) : null}
      </Card>

      <Text variant="label" muted style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }}>ACADEMIC</Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <ListRow icon="User" title="Personal Information" subtitle="Name, institution, level" onPress={() => router.push('/settings/personal')} />
        <ListRow icon="Library" title="My Courses" subtitle="Manage the courses you take" onPress={() => router.push('/courses')} />
        <ListRow icon="ChartColumn" title="Academic Analytics" subtitle="Study hours, assignments, exams" onPress={() => router.push('/analytics')} last />
      </Card>

      <Text variant="label" muted style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }}>PREFERENCES & DATA</Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <ListRow icon="Bell" title="Notifications" subtitle="Lecture, deadline and exam reminders" onPress={() => router.push('/settings/notifications')} />
        <ListRow icon="Palette" title="Theme" subtitle="Light, dark or system" onPress={() => router.push('/settings/theme')} />
        <ListRow icon="Database" title="Backup & Data" subtitle="Export, restore or erase local data" onPress={() => router.push('/settings/data')} />
        <ListRow icon="Info" title={`About ${APP_NAME}`} subtitle="Version and offline privacy" onPress={() => router.push('/settings/about')} last />
      </Card>
    </Screen>
  );
}
