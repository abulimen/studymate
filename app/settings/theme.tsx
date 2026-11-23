import React from 'react';
import { Stack } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Icon, IconName, ListRow } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import type { ThemeMode } from '@/types';

const OPTIONS: { value: ThemeMode; label: string; sub: string; icon: IconName }[] = [
  { value: 'system', label: 'System default', sub: 'Follow your device setting', icon: 'Smartphone' },
  { value: 'light', label: 'Light', sub: 'Warm paper and ink', icon: 'Sun' },
  { value: 'dark', label: 'Dark', sub: 'Easier on the eyes at night', icon: 'Moon' },
];

export default function ThemeSettings() {
  const { prefs, updatePrefs, colors } = useApp();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Theme Settings' }} />
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {OPTIONS.map((o, idx) => {
          const active = prefs.theme === o.value;
          return (
            <ListRow
              key={o.value}
              icon={o.icon}
              iconColor={active ? colors.primary : colors.muted}
              title={o.label}
              subtitle={o.sub}
              onPress={() => updatePrefs({ theme: o.value })}
              right={active ? <Icon name="CircleCheck" color={colors.primary} size={20} /> : <Icon name="Circle" color={colors.border} size={20} />}
              last={idx === OPTIONS.length - 1}
            />
          );
        })}
      </Card>
    </Screen>
  );
}
