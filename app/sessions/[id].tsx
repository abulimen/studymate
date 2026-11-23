import React from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Dot, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useTimer } from '@/contexts/TimerContext';
import { useData } from '@/hooks/useData';
import { cancelStudySession, completeStudySession, deleteStudySession, getSessionById, reopenStudySession } from '@/services/study.service';
import { SESSION_COLOR, SESSION_LABEL } from '@/constants';
import { formatDateTime, formatDuration } from '@/utils/date';
import { confirmAction, showError } from '@/utils/feedback';

export default function SessionDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const timer = useTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sid = Number(id);
  const { data: s, loading } = useData(() => getSessionById(sid), null, [sid]);

  if (!s) return <Screen><Stack.Screen options={{ title: 'Study Session' }} /><Text muted>{loading ? 'Loading…' : 'This session no longer exists.'}</Text></Screen>;

  const open = s.status === 'scheduled' || s.status === 'in_progress';
  const startFocus = () => {
    if (timer.state.running && timer.state.sessionId !== sid) return showError(new Error('Another focus timer is already running. Finish or reset it first.'), 'Timer busy');
    timer.bindSession({ sessionId: sid, courseId: s.course_id, title: s.title });
    router.push('/sessions/timer');
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Study Session' }} />
      <Card>
        <Row gap={6}><Dot color={s.course_color} size={8} /><Text variant="caption" muted style={{ flex: 1 }} numberOfLines={1}>{s.course_code} · {s.course_title}</Text></Row>
        <Text variant="title" style={{ marginTop: 4 }}>{s.title}</Text>
        <Row style={{ marginTop: 10 }}><Badge label={SESSION_LABEL[s.status]} color={SESSION_COLOR[s.status]} /></Row>
        {s.description ? <Text style={{ marginTop: 12 }}>{s.description}</Text> : null}
      </Card>
      <Card style={{ marginTop: 12, gap: 14 }}>
        <Row><Icon name="CalendarClock" size={18} color={colors.primary} /><View style={{ flex: 1, minWidth: 0 }}><Text variant="caption" muted>Scheduled</Text><Text variant="label" style={{ fontSize: 15 }}>{formatDateTime(s.scheduled_start)}</Text></View></Row>
        <Row><Icon name="Hourglass" size={18} color={colors.primary} /><View style={{ flex: 1, minWidth: 0 }}><Text variant="caption" muted>Planned duration</Text><Text variant="label" style={{ fontSize: 15 }}>{formatDuration(s.planned_duration)}</Text></View></Row>
        {s.status === 'completed' ? (
          <Row><Icon name="CircleCheck" size={18} color={colors.success} /><View style={{ flex: 1, minWidth: 0 }}><Text variant="caption" muted>Actual time studied</Text><Text variant="label" style={{ fontSize: 15 }}>{formatDuration(s.actual_duration)}{s.completed_at ? ` · ${formatDateTime(s.completed_at)}` : ''}</Text></View></Row>
        ) : null}
      </Card>

      <View style={{ gap: 10, marginTop: 20 }}>
        {open ? (
          <>
            <Button title={s.status === 'in_progress' ? 'Resume in focus timer' : 'Start with focus timer'} icon="Play" onPress={startFocus} />
            <Button title={`Mark complete (${formatDuration(s.planned_duration)})`} variant="secondary" icon="CircleCheck" onPress={() => completeStudySession(sid, s.planned_duration).catch(showError)} />
            <Button
              title="Cancel session"
              variant="ghost"
              icon="X"
              onPress={() => confirmAction({
                title: 'Cancel this session?',
                message: 'You can still reschedule it later.',
                confirmLabel: 'Cancel session',
                destructive: true,
                onConfirm: () => cancelStudySession(sid),
              })}
            />
          </>
        ) : (
          <Button title="Reschedule as new" variant="secondary" icon="RotateCcw" onPress={() => reopenStudySession(sid).catch(showError)} />
        )}
        <Button title="Edit" variant="secondary" icon="Pencil" onPress={() => router.push({ pathname: '/sessions/form', params: { id: String(sid) } })} />
        <Button
          title="Delete" variant="danger" icon="Trash2"
          onPress={() => confirmAction({ title: 'Delete session?', message: 'This also removes its study time from your analytics.', confirmLabel: 'Delete', destructive: true, onConfirm: async () => { await deleteStudySession(sid); router.back(); } })}
        />
      </View>
    </Screen>
  );
}
