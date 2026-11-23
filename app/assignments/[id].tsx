import React from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Dot, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { deleteAssignment, getAssignmentById, setStatus } from '@/services/assignment.service';
import { fileExists, openExternally } from '@/services/file.service';
import { PRIORITIES, STATUS_COLOR, STATUS_LABEL } from '@/constants';
import { dueLabel, formatDateTime, formatDuration } from '@/utils/date';
import { confirmAction, showError, showInfo } from '@/utils/feedback';

export default function AssignmentDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const aid = Number(id);
  const { data: a, loading } = useData(() => getAssignmentById(aid), null, [aid]);

  if (!a) return <Screen><Stack.Screen options={{ title: 'Assignment' }} /><Text muted>{loading ? 'Loading…' : 'This assignment no longer exists.'}</Text></Screen>;

  const pr = PRIORITIES.find((p) => p.value === a.priority)!;
  const done = a.display_status === 'completed';

  const openAttachment = async () => {
    if (!a.attachment_uri || !fileExists(a.attachment_uri)) return showInfo('File unavailable', 'The attached file is missing from this device.');
    try { await openExternally(a.attachment_uri); } catch (e) { showError(e); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Assignment' }} />
      <Card>
        <Row gap={6}><Dot color={a.course_color} size={8} /><Text variant="caption" muted style={{ flex: 1 }} numberOfLines={1}>{a.course_code} · {a.course_title}</Text></Row>
        <Text variant="title" style={{ marginTop: 4 }}>{a.title}</Text>
        <Row gap={8} style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Badge label={STATUS_LABEL[a.display_status]} color={STATUS_COLOR[a.display_status]} />
          <Badge label={`${pr.label} priority`} color={pr.color} />
        </Row>
        {a.description ? <Text style={{ marginTop: 14 }}>{a.description}</Text> : null}
      </Card>

      <Card style={{ marginTop: 12, gap: 14 }}>
        <Row><Icon name="CalendarClock" size={18} color={colors.primary} /><View style={{ flex: 1, minWidth: 0 }}><Text variant="caption" muted>Deadline</Text><Text variant="label" style={{ fontSize: 15 }}>{formatDateTime(a.deadline)}</Text></View></Row>
        {!done ? <Row><Icon name="Clock" size={18} color={a.display_status === 'overdue' ? colors.danger : colors.primary} /><Text style={{ flex: 1 }} color={a.display_status === 'overdue' ? colors.danger : colors.text}>{dueLabel(a.deadline)}</Text></Row> : null}
        {a.estimated_minutes ? <Row><Icon name="Hourglass" size={18} color={colors.primary} /><Text style={{ flex: 1 }}>Estimated {formatDuration(a.estimated_minutes)}</Text></Row> : null}
        {a.completed_at ? <Row><Icon name="CircleCheck" size={18} color={colors.success} /><Text style={{ flex: 1 }}>Completed {formatDateTime(a.completed_at)}</Text></Row> : null}
        {a.attachment_uri ? <Row><Icon name="Paperclip" size={18} color={colors.primary} /><Text style={{ flex: 1 }} numberOfLines={1} onPress={openAttachment} color={colors.primary}>{a.attachment_name ?? 'Attachment'}</Text></Row> : null}
      </Card>

      <View style={{ gap: 10, marginTop: 20 }}>
        {done ? (
          <Button title="Mark as not completed" variant="secondary" icon="RotateCcw" onPress={() => setStatus(aid, 'not_started').catch(showError)} />
        ) : (
          <>
            <Button title="Mark as completed" icon="CircleCheck" onPress={() => setStatus(aid, 'completed').catch(showError)} />
            {a.status === 'not_started' ? <Button title="Start working" variant="secondary" icon="Play" onPress={() => setStatus(aid, 'in_progress').catch(showError)} /> : null}
          </>
        )}
        <Button title="Edit" variant="secondary" icon="Pencil" onPress={() => router.push({ pathname: '/assignments/form', params: { id: String(aid) } })} />
        <Button
          title="Delete" variant="danger" icon="Trash2"
          onPress={() => confirmAction({ title: 'Delete assignment?', message: `"${a.title}" will be permanently removed.`, confirmLabel: 'Delete', destructive: true, onConfirm: async () => { await deleteAssignment(aid); router.back(); } })}
        />
      </View>
    </Screen>
  );
}
