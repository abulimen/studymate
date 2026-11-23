import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, EmptyState, Fab, Icon, Row, SectionHeader, Text } from '@/components/common/ui';
import { SessionCard } from '@/components/cards/cards';
import { ProgressRing } from '@/components/charts/charts';
import { useTheme } from '@/contexts/AppContext';
import { useTimer } from '@/contexts/TimerContext';
import { phaseLabel } from '@/services/timer.service';
import { useData } from '@/hooks/useData';
import { getStudyStatistics } from '@/services/analytics.service';
import { getUpcomingSessions } from '@/services/study.service';
import { formatClock, formatDuration } from '@/utils/date';

export default function Study() {
  const router = useRouter();
  const { colors } = useTheme();
  const timer = useTimer();
  const { data } = useData(
    async () => ({ sessions: await getUpcomingSessions(6), stats: await getStudyStatistics() }),
    null as null | { sessions: Awaited<ReturnType<typeof getUpcomingSessions>>; stats: Awaited<ReturnType<typeof getStudyStatistics>> }
  );
  const active = timer.state.running || timer.state.elapsedMs > 0;

  return (
    <Screen tab title="Focus & Study" subtitle="Pomodoro timer and planned sessions" fab={<Fab onPress={() => router.push('/sessions/form')} label="Session" />}>
      <Card onPress={() => router.push('/sessions/timer')} style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
        <Row gap={16}>
          <ProgressRing progress={timer.progress} size={78} thickness={7} color={colors.onPrimary}>
            <Icon name={timer.state.running ? 'Pause' : 'Play'} color={colors.onPrimary} size={24} />
          </ProgressRing>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text color={colors.onPrimary} variant="label" style={{ opacity: 0.85 }}>
              {active ? `${phaseLabel[timer.state.phase]} ${timer.state.running ? 'running' : 'paused'}` : 'Focus Timer'}
            </Text>
            <Text color={colors.onPrimary} variant="hero" style={{ fontVariant: ['tabular-nums'] }}>
              {active ? formatClock(timer.remainingSec) : `${Math.round(timer.state.targetMs / 60000)}:00`}
            </Text>
            <Text color={colors.onPrimary} variant="caption" style={{ opacity: 0.85 }}>
              {active ? 'Tap to continue' : 'Tap to start focusing'}
            </Text>
          </View>
        </Row>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text variant="caption" muted>Today</Text>
            <Text variant="title">{formatDuration(data?.stats.todayMinutes ?? 0)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="caption" muted>This week</Text>
            <Text variant="title">{formatDuration(data?.stats.weekMinutes ?? 0)}</Text>
          </View>
        </Row>
      </Card>

      <SectionHeader title="Upcoming Sessions" action="History" onAction={() => router.push('/sessions/history')} />
      {data && data.sessions.length > 0 ? (
        <View style={{ gap: 10 }}>
          {data.sessions.map((s) => <SessionCard key={s.id} s={s} onPress={() => router.push(`/sessions/${s.id}`)} />)}
          <Button title="Study calendar" variant="secondary" icon="CalendarDays" onPress={() => router.push('/sessions/calendar')} />
        </View>
      ) : (
        <EmptyState
          icon="Timer"
          title="No sessions planned"
          message="Schedule a study session or start the focus timer directly."
          actionLabel="Plan a session"
          onAction={() => router.push('/sessions/form')}
        />
      )}
    </Screen>
  );
}
