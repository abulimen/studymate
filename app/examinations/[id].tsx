import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Chip, Dot, Icon, IconButton, ProgressBar, Row, SectionHeader, Text } from '@/components/common/ui';
import { TextField } from '@/components/forms/fields';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import {
  completeRevisionTask, countdownFor, createRevisionTask, deleteExamination, deleteRevisionTask,
  getExaminationById, getRevisionTasks,
} from '@/services/exam.service';
import { REVISION_SUGGESTIONS } from '@/constants';
import { formatDate, formatTime } from '@/utils/date';
import { confirmAction, showError } from '@/utils/feedback';
import { progressPercent } from '@/repositories/examination.repository';

export default function ExamDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const now = useNow(60000);
  const { id } = useLocalSearchParams<{ id: string }>();
  const eid = Number(id);
  const [task, setTask] = useState('');
  const { data, loading } = useData(
    async () => ({ exam: await getExaminationById(eid), tasks: await getRevisionTasks(eid) }),
    null as null | { exam: Awaited<ReturnType<typeof getExaminationById>>; tasks: Awaited<ReturnType<typeof getRevisionTasks>> },
    [eid]
  );
  const exam = data?.exam;
  if (!exam) return <Screen><Stack.Screen options={{ title: 'Examination' }} /><Text muted>{loading ? 'Loading…' : 'This examination no longer exists.'}</Text></Screen>;

  const tasks = data!.tasks;
  const done = tasks.filter((t) => t.is_completed).length;
  const pct = progressPercent(done, tasks.length);
  const cd = countdownFor(exam, now);
  const existing = new Set(tasks.map((t) => t.title.toLowerCase()));

  const add = async (title: string) => {
    try { await createRevisionTask(eid, title); setTask(''); } catch (e) { showError(e); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Examination' }} />
      <Card>
        <Row gap={6}><Dot color={exam.course_color} size={8} /><Text variant="caption" muted style={{ flex: 1 }} numberOfLines={1}>{exam.course_code} · {exam.course_title}</Text></Row>
        <Text variant="title" style={{ marginTop: 4 }}>{exam.title}</Text>
        <Row gap={8} style={{ marginTop: 10 }}><Badge label={cd.label} color={cd.days <= 3 && cd.label !== 'Completed' ? colors.danger : colors.primary} /></Row>
        <View style={{ gap: 12, marginTop: 14 }}>
          <Row><Icon name="CalendarDays" size={18} color={colors.primary} /><Text style={{ flex: 1 }}>{formatDate(exam.exam_date)}</Text></Row>
          <Row><Icon name="Clock" size={18} color={colors.primary} /><Text style={{ flex: 1 }}>{formatTime(exam.start_time)}{exam.end_time ? ` - ${formatTime(exam.end_time)}` : ''}</Text></Row>
          {exam.venue ? <Row><Icon name="MapPin" size={18} color={colors.primary} /><Text style={{ flex: 1 }}>{exam.venue}</Text></Row> : null}
        </View>
        {exam.instructions ? <View style={{ marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: colors.inputBg }}><Text variant="label" muted>Instructions</Text><Text style={{ marginTop: 4 }}>{exam.instructions}</Text></View> : null}
      </Card>

      <SectionHeader title="Revision Checklist" />
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <Text variant="label">Preparation progress</Text>
          <Text variant="heading" color={pct === 100 ? colors.success : colors.primary}>{pct}%</Text>
        </Row>
        <ProgressBar value={pct} height={10} color={pct === 100 ? colors.success : colors.primary} />
        <Text variant="caption" muted style={{ marginTop: 6 }}>{done} of {tasks.length} tasks completed</Text>

        <View style={{ marginTop: 14, gap: 4 }}>
          {tasks.length === 0 ? <Text muted style={{ textAlign: 'center', paddingVertical: 12 }}>No revision tasks yet. Add some below.</Text> : null}
          {tasks.map((t) => (
            <Row key={t.id} style={{ paddingVertical: 8 }} gap={12}>
              <Pressable onPress={() => completeRevisionTask(t.id, !t.is_completed).catch(showError)} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: !!t.is_completed }}>
                <Icon name={t.is_completed ? 'CircleCheck' : 'Circle'} size={24} color={t.is_completed ? colors.success : colors.muted} />
              </Pressable>
              <Text style={{ flex: 1, minWidth: 0, textDecorationLine: t.is_completed ? 'line-through' : 'none', opacity: t.is_completed ? 0.55 : 1 }}>{t.title}</Text>
              <IconButton
                name="X"
                size={15}
                accessibilityLabel={`Remove ${t.title}`}
                onPress={() => confirmAction({
                  title: 'Remove revision task?',
                  message: `"${t.title}" will be removed from this checklist.`,
                  confirmLabel: 'Remove',
                  destructive: true,
                  onConfirm: () => deleteRevisionTask(t.id),
                })}
              />
            </Row>
          ))}
        </View>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <TextField label="Add revision task" value={task} onChangeText={setTask} placeholder="e.g. Solve past questions" returnKeyType="done" onSubmitEditing={() => task.trim() && add(task)} />
        <Button title="Add task" icon="Plus" small onPress={() => add(task)} disabled={!task.trim()} />
        <Text variant="caption" muted style={{ marginTop: 14, marginBottom: 8 }}>Suggestions</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {REVISION_SUGGESTIONS.filter((s) => !existing.has(s.toLowerCase())).map((s) => <Chip key={s} label={s} onPress={() => add(s)} />)}
        </View>
      </Card>

      <View style={{ gap: 10, marginTop: 22 }}>
        <Button title="Edit examination" variant="secondary" icon="Pencil" onPress={() => router.push({ pathname: '/examinations/form', params: { id: String(eid) } })} />
        <Button
          title="Delete examination" variant="danger" icon="Trash2"
          onPress={() => confirmAction({ title: 'Delete examination?', message: 'Its revision tasks will be deleted too.', confirmLabel: 'Delete', destructive: true, onConfirm: async () => { await deleteExamination(eid); router.back(); } })}
        />
      </View>
    </Screen>
  );
}
