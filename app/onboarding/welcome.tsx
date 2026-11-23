import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text } from '@/components/common/ui';
import { useApp } from '@/contexts/AppContext';
import { APP_NAME, TAGLINE } from '@/constants';

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, updatePrefs } = useApp();

  const skip = async () => {
    await updatePrefs({ onboarded: true });
    router.replace('/(tabs)');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
        <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="GraduationCap" size={38} color={colors.primary} />
        </View>
        <Text variant="hero" style={{ fontSize: 34 }}>Welcome to {APP_NAME}</Text>
        <Text muted style={{ fontSize: 16.5, lineHeight: 24 }}>
          {TAGLINE} Timetable, assignments, notes, study sessions, and exams stored privately on your phone.
        </Text>
        <View style={{ gap: 10, marginTop: 8 }}>
          {['Works fully offline', 'No account or password needed', 'Your data stays on this device'].map((t) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="Check" size={18} color={colors.primary} strokeWidth={2.5} />
              <Text style={{ flex: 1 }}>{t}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Button title="Get started" onPress={() => router.push('/onboarding/personalize')} icon="ArrowRight" />
        <Button title="Skip setup" variant="ghost" onPress={skip} />
      </View>
    </View>
  );
}
