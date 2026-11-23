import React, { useState } from 'react';
import { Pressable, View, Text as RNText } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, IconName, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';

const SLIDES: { icon: IconName; title: string; body: string; color: string }[] = [
  { icon: 'CalendarDays', title: 'Never miss a lecture', body: 'Build your weekly timetable, colour-code courses and get warned when lectures overlap.', color: '#6C4CF1' },
  { icon: 'ListTodo', title: 'Beat every deadline', body: 'Track assignments by priority and status, and get reminders before they are due.', color: '#F59E0B' },
  { icon: 'Timer', title: 'Study with focus', body: 'Plan study sessions and use the Pomodoro timer to build a consistent routine.', color: '#10B981' },
  { icon: 'BookOpen', title: 'Notes, PDFs & exams', body: 'Keep notes and materials per course, count down to exams and tick off revision tasks.', color: '#3B82F6' },
  { icon: 'ChartColumn', title: 'See your progress', body: 'Charts show your study hours, completion rate and exam preparation at a glance.', color: '#EC4899' },
];

export default function Features() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
      <View style={{ alignItems: 'flex-end' }}>
        <Pressable onPress={() => router.push('/onboarding/personalize')} hitSlop={10}>
          <RNText style={{ color: colors.muted, fontWeight: '600' }}>Skip</RNText>
        </Pressable>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <View style={{ width: 150, height: 150, borderRadius: 48, backgroundColor: s.color + '22', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 96, height: 96, borderRadius: 30, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={s.icon} size={48} color="#fff" />
          </View>
        </View>
        <Text variant="hero" style={{ textAlign: 'center', fontSize: 28 }}>{s.title}</Text>
        <Text muted style={{ textAlign: 'center', fontSize: 16, lineHeight: 24, paddingHorizontal: 8 }}>{s.body}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
        {SLIDES.map((_, idx) => (
          <View key={idx} style={{ width: idx === i ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: idx === i ? colors.primary : colors.border }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {i > 0 ? <Button title="Back" variant="secondary" onPress={() => setI(i - 1)} style={{ flex: 1 }} /> : null}
        <Button title={last ? 'Continue' : 'Next'} onPress={() => (last ? router.push('/onboarding/personalize') : setI(i + 1))} style={{ flex: 2 }} />
      </View>
    </View>
  );
}
