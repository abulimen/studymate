import React, { useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/common/ui';
import { OptionChips, TextField } from '@/components/forms/fields';
import { useApp } from '@/contexts/AppContext';
import { ACADEMIC_LEVELS } from '@/constants';
import { showError } from '@/utils/feedback';
import { Errors, hasErrors, isEmpty } from '@/utils/validation';

export default function PersonalInfo() {
  const router = useRouter();
  const { profile, saveProfile } = useApp();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [level, setLevel] = useState<string | null>(profile?.academic_level || null);
  const [errors, setErrors] = useState<Errors>({});

  const save = async () => {
    const e: Errors = {};
    if (isEmpty(name)) e.name = 'Name is required.';
    if (isEmpty(institution)) e.institution = 'Institution is required.';
    if (!level) e.level = 'Select your academic level.';
    setErrors(e);
    if (hasErrors(e)) return;
    try {
      await saveProfile({ full_name: name, institution, department, academic_level: level! });
      router.back();
    } catch (err) { showError(err); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Personal Information' }} />
      <TextField label="Your name" value={name} onChangeText={setName} error={errors.name} autoCapitalize="words" />
      <TextField label="Institution" value={institution} onChangeText={setInstitution} error={errors.institution} autoCapitalize="words" />
      <TextField label="Department (optional)" value={department} onChangeText={setDepartment} autoCapitalize="words" />
      <OptionChips label="Academic level" options={ACADEMIC_LEVELS.map((l) => ({ value: l, label: l }))} value={level} onChange={setLevel} error={errors.level} />
      <Button title="Save" icon="Save" onPress={save} />
    </Screen>
  );
}
