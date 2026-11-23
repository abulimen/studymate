import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/common/Screen';
import { Button, Text } from '@/components/common/ui';
import { OptionChips, TextField } from '@/components/forms/fields';
import { useApp } from '@/contexts/AppContext';
import { ACADEMIC_LEVELS } from '@/constants';
import { showError } from '@/utils/feedback';
import { isEmpty } from '@/utils/validation';

export default function Personalize() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, saveProfile } = useApp();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [level, setLevel] = useState<string | null>(profile?.academic_level || null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const next = async () => {
    const e: Record<string, string> = {};
    if (isEmpty(name)) e.name = 'Please tell us what to call you.';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await saveProfile({ full_name: name, institution, department, academic_level: level ?? '' });
      router.push('/onboarding/notifications');
    } catch (err) {
      showError(err);
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: insets.top + 20 }}>
      <Text variant="hero" style={{ fontSize: 28 }}>Let's personalise StudyMate</Text>
      <Text muted style={{ marginTop: 6, marginBottom: 22 }}>
        No account needed. This stays on your device and you can change it any time.
      </Text>
      <TextField label="Your name" value={name} onChangeText={setName} placeholder="e.g. Amara" error={errors.name} autoCapitalize="words" />
      <TextField label="Institution (optional)" value={institution} onChangeText={setInstitution} placeholder="e.g. University of Lagos" autoCapitalize="words" />
      <TextField label="Department (optional)" value={department} onChangeText={setDepartment} placeholder="e.g. Computer Science" autoCapitalize="words" />
      <OptionChips label="Academic level (optional)" options={ACADEMIC_LEVELS.map((l) => ({ value: l, label: l }))} value={level} onChange={setLevel} />
      <View style={{ marginTop: 8 }}>
        <Button title="Continue" onPress={next} icon="ArrowRight" />
      </View>
    </Screen>
  );
}
