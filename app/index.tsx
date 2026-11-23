import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { Icon, Text } from '@/components/common/ui';
import { APP_NAME, TAGLINE } from '@/constants';

/** Splash screen: shown briefly while the database opens, then routes to onboarding or the app. */
export default function Splash() {
  const { ready, prefs, colors } = useApp();
  const [minTime, setMinTime] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinTime(true), 900);
    return () => clearTimeout(t);
  }, []);

  if (ready && minTime) return <Redirect href={prefs.onboarded ? '/(tabs)' : '/onboarding/welcome'} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <View style={{ width: 88, height: 88, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="GraduationCap" size={48} color={colors.onPrimary} />
      </View>
      <Text variant="hero" color={colors.onPrimary}>{APP_NAME}</Text>
      <Text color={colors.onPrimary} style={{ opacity: 0.85 }}>{TAGLINE}</Text>
    </View>
  );
}
