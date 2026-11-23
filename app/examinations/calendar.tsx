import React from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Card, EmptyState, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { countdownFor, getExaminations, isPast } from '@/services/exam.service';
import { MONTHS, formatTime, parseDateKey } from '@/utils/date';
import type { Examination } from '@/types';

/** Examination calendar: all exams grouped by month, with day tiles. */
export default function ExamCalendar() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data: exams } = useData<Examination[]>(getExaminations, []);

  const groups = new Map<string, Examination[]>();
  exams.forEach((e) => {
    const k = e.exam_date.slice(0, 7);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  });

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Examination Calendar' }} />
      {exams.length === 0 ? (
        <Card><EmptyState icon="CalendarDays" title="No examinations scheduled" actionLabel="Add examination" onAction={() => router.push('/examinations/form')} /></Card>
      ) : (
        [...groups.entries()].map(([key, list]) => {
          const d = parseDateKey(key + '-01');
          return (
            <View key={key} style={{ marginBottom: 20, gap: 10 }}>
              <Text variant="heading">{MONTHS[d.getMonth()]} {d.getFullYear()}</Text>
              {list.map((e) => {
                const date = parseDateKey(e.exam_date);
                const past = isPast(e);
                return (
                  <Card key={e.id} onPress={() => router.push(`/examinations/${e.id}`)} style={{ opacity: past ? 0.6 : 1 }}>
                    <Row gap={14}>
                      <View style={{ width: 54, height: 58, borderRadius: 14, backgroundColor: e.course_color + '22', alignItems: 'center', justifyContent: 'center' }}>
                        <Text variant="title" color={e.course_color}>{date.getDate()}</Text>
                        <Text variant="caption" color={e.course_color}>{MONTHS[date.getMonth()]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text variant="heading" numberOfLines={1}>{e.title}</Text>
                        <Text variant="caption" muted>{e.course_code} · {formatTime(e.start_time)}{e.end_time ? ` – ${formatTime(e.end_time)}` : ''}</Text>
                        {e.venue ? <Text variant="caption" muted numberOfLines={1}>{e.venue}</Text> : null}
                      </View>
                      <Badge label={countdownFor(e).label} color={past ? colors.muted : colors.primary} />
                    </Row>
                  </Card>
                );
              })}
            </View>
          );
        })
      )}
    </Screen>
  );
}
