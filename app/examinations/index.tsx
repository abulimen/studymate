import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Dot, EmptyState, Fab, IconButton, Row, Segmented, Text } from '@/components/common/ui';
import { ExamCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { countdownFor, getPastExaminations, getUpcomingExaminations } from '@/services/exam.service';
import type { Examination } from '@/types';

export default function Examinations() {
  const router = useRouter();
  const { colors } = useTheme();
  const now = useNow(60000);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const { data, loading } = useData(
    async () => ({ upcoming: await getUpcomingExaminations(), past: await getPastExaminations() }),
    { upcoming: [] as Examination[], past: [] as Examination[] }
  );
  const list = tab === 'upcoming' ? data.upcoming : data.past;
  const next = data.upcoming[0];
  const cd = next ? countdownFor(next, now) : null;

  return (
    <Screen fab={<Fab onPress={() => router.push('/examinations/form')} label="Exam" />}>
      <Stack.Screen
        options={{
          title: 'Examinations',
          headerRight: () => (
            <IconButton
              name="CalendarDays"
              onPress={() => router.push('/examinations/calendar')}
              color={colors.primary}
              bg="transparent"
              accessibilityLabel="Examination calendar"
            />
          ),
        }}
      />
      {next && cd ? (
        <Card onPress={() => router.push(`/examinations/${next.id}`)} style={{ marginBottom: 16 }}>
          <Row gap={6}>
            <Dot color={next.course_color} size={9} />
            <Text variant="label" muted>NEXT EXAMINATION</Text>
          </Row>
          <Text variant="title" style={{ marginTop: 4 }} numberOfLines={2}>{next.course_code} · {next.title}</Text>
          <Row gap={8} style={{ marginTop: 12 }}>
            {[[cd.days, 'days'], [cd.hours % 24, 'hours'], [cd.minutes, 'mins']].map(([v, l]) => (
              <View
                key={String(l)}
                style={{
                  flex: 1, minWidth: 0, backgroundColor: colors.inputBg,
                  borderRadius: 12, paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center',
                }}
              >
                <Text variant="title" style={{ fontVariant: ['tabular-nums'] }}>{v}</Text>
                <Text variant="caption" muted>{l}</Text>
              </View>
            ))}
          </Row>
        </Card>
      ) : null}
      <Segmented
        options={[
          { value: 'upcoming', label: `Upcoming (${data.upcoming.length})` },
          { value: 'past', label: `Past (${data.past.length})` },
        ]}
        value={tab}
        onChange={setTab}
      />
      <View style={{ gap: 10, marginTop: 16 }}>
        {loading && list.length === 0 ? (
          <Text muted>Loading examinations...</Text>
        ) : list.length === 0 ? (
          <EmptyState
            icon="GraduationCap"
            title={tab === 'upcoming' ? 'No upcoming exams' : 'No past exams'}
            message={tab === 'upcoming' ? 'Add an exam to get a countdown and a revision checklist.' : 'Finished exams will be listed here.'}
            actionLabel={tab === 'upcoming' ? 'Add examination' : undefined}
            onAction={() => router.push('/examinations/form')}
          />
        ) : (
          list.map((e) => <ExamCard key={e.id} e={e} onPress={() => router.push(`/examinations/${e.id}`)} />)
        )}
      </View>
    </Screen>
  );
}
