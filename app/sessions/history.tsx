import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, EmptyState, Row, Text } from '@/components/common/ui';
import { SessionCard } from '@/components/cards/cards';
import { useData } from '@/hooks/useData';
import { getStudySessions } from '@/services/study.service';
import { getStudyStatistics } from '@/services/analytics.service';
import { formatDuration } from '@/utils/date';
import type { StudySession } from '@/types';

const PAGE = 20;

export default function StudyHistory() {
  const router = useRouter();
  const [limit, setLimit] = useState(PAGE);
  const { data } = useData(
    async () => ({ sessions: await getStudySessions({ limit: limit + 1 }), stats: await getStudyStatistics() }),
    { sessions: [] as StudySession[], stats: null as Awaited<ReturnType<typeof getStudyStatistics>> | null },
    [limit]
  );
  const more = data.sessions.length > limit;
  const rows = data.sessions.slice(0, limit).filter((s) => s.status === 'completed' || s.status === 'cancelled' || new Date(s.scheduled_start) < new Date());

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Study History' }} />
      <Row gap={12}>
        <Card style={{ flex: 1 }}><Text variant="title">{formatDuration(data.stats?.totalMinutes ?? 0)}</Text><Text variant="caption" muted>total studied</Text></Card>
        <Card style={{ flex: 1 }}><Text variant="title">{data.stats?.sessionsCompleted ?? 0}</Text><Text variant="caption" muted>sessions completed</Text></Card>
      </Row>
      <Text variant="heading" style={{ marginTop: 22, marginBottom: 10 }}>Past sessions</Text>
      {rows.length === 0 ? (
        <Card><EmptyState icon="History" title="No history yet" message="Completed and past sessions will be listed here." actionLabel="Start focus timer" onAction={() => router.push('/sessions/timer')} /></Card>
      ) : (
        <View style={{ gap: 10 }}>
          {rows.map((s) => <SessionCard key={s.id} s={s} onPress={() => router.push(`/sessions/${s.id}`)} />)}
          {more ? <Button title="Load more" variant="secondary" onPress={() => setLimit(limit + PAGE)} /> : null}
        </View>
      )}
    </Screen>
  );
}
