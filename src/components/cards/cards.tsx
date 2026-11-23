import React from 'react';
import { Pressable, View } from 'react-native';
import { Badge, Card, Dot, Icon, ProgressBar, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { PRIORITIES, SESSION_COLOR, SESSION_LABEL, STATUS_COLOR, STATUS_LABEL } from '@/constants';
import { countdownFor } from '@/services/exam.service';
import { LectureState } from '@/services/timetable.service';
import {
  dueLabel, formatDate, formatDateTime, formatDuration, formatShortDate, formatTime,
} from '@/utils/date';
import type { Assignment, Examination, Lecture, Note, StudySession } from '@/types';

export function LectureCard({ lecture, state, onPress, showDay }: { lecture: Lecture; state?: LectureState; onPress?: () => void; showDay?: string }) {
  const { colors } = useTheme();
  const finished = state === 'finished';
  return (
    <Card onPress={onPress} style={{ opacity: finished ? 0.65 : 1 }} accessibilityLabel={`${lecture.course_code} ${lecture.course_title}`}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row gap={7}>
            <Dot color={lecture.course_color} size={9} />
            <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>{lecture.course_code}</Text>
          </Row>
          <Text muted numberOfLines={1} style={{ marginTop: 2 }}>{lecture.course_title}</Text>
        </View>
        {state === 'ongoing' ? <Badge label="Now" color={colors.success} /> : null}
        {state === 'finished' ? <Badge label="Finished" color={colors.muted} /> : null}
        {showDay ? <Badge label={showDay} color={lecture.course_color} /> : null}
      </Row>
      <Row wrap style={{ marginTop: 10 }} gap={12}>
        <Row gap={5}>
          <Icon name="Clock" size={14} color={colors.muted} />
          <Text variant="caption" muted>{formatTime(lecture.start_time)} - {formatTime(lecture.end_time)}</Text>
        </Row>
        {lecture.venue ? (
          <Row gap={5} style={{ flexShrink: 1, minWidth: 0 }}>
            <Icon name="MapPin" size={14} color={colors.muted} />
            <Text variant="caption" muted numberOfLines={1} style={{ flexShrink: 1 }}>{lecture.venue}</Text>
          </Row>
        ) : null}
      </Row>
    </Card>
  );
}

export function AssignmentCard({ a, onPress, onToggle }: { a: Assignment; onPress: () => void; onToggle?: () => void }) {
  const { colors } = useTheme();
  const pr = PRIORITIES.find((p) => p.value === a.priority)!;
  const done = a.display_status === 'completed';
  return (
    <Card onPress={onPress} accessibilityLabel={a.title}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        {onToggle ? (
          <Pressable
            onPress={onToggle}
            hitSlop={12}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={done ? `Mark ${a.title} incomplete` : `Mark ${a.title} complete`}
            style={{ minWidth: 28, minHeight: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={done ? 'CircleCheck' : 'Circle'} size={24} color={done ? colors.success : colors.muted} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Row gap={6}>
            <Dot color={a.course_color} size={8} />
            <Text variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>{a.course_code} · {formatDateTime(a.deadline)}</Text>
          </Row>
          <Text variant="heading" numberOfLines={2} style={{ textDecorationLine: done ? 'line-through' : 'none', opacity: done ? 0.6 : 1 }}>
            {a.title}
          </Text>
          <Row wrap gap={6} style={{ marginTop: 4 }}>
            <Badge label={STATUS_LABEL[a.display_status]} color={STATUS_COLOR[a.display_status]} />
            <Badge label={pr.label} color={pr.color} />
            {!done ? <Text variant="caption" color={a.display_status === 'overdue' ? colors.danger : colors.muted}>{dueLabel(a.deadline)}</Text> : null}
          </Row>
        </View>
      </Row>
    </Card>
  );
}

export function SessionCard({ s, onPress }: { s: StudySession; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={s.title}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row gap={6} style={{ marginBottom: 2 }}>
            <Dot color={s.course_color} size={8} />
            <Text variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>{s.course_code} · {formatDateTime(s.scheduled_start)}</Text>
          </Row>
          <Text variant="heading" numberOfLines={1}>{s.title}</Text>
        </View>
        <Badge label={SESSION_LABEL[s.status]} color={SESSION_COLOR[s.status]} />
      </Row>
      <Row wrap gap={12} style={{ marginTop: 8 }}>
        <Row gap={5}>
          <Icon name="Hourglass" size={14} color={colors.muted} />
          <Text variant="caption" muted>Planned {formatDuration(s.planned_duration)}</Text>
        </Row>
        {s.status === 'completed' ? (
          <Row gap={5}>
            <Icon name="Check" size={14} color={colors.success} />
            <Text variant="caption" color={colors.success}>Studied {formatDuration(s.actual_duration)}</Text>
          </Row>
        ) : null}
      </Row>
    </Card>
  );
}

export function ExamCard({ e, onPress }: { e: Examination; onPress: () => void }) {
  const { colors } = useTheme();
  const cd = countdownFor(e);
  const pct = e.total_tasks ? Math.round((e.done_tasks / e.total_tasks) * 100) : 0;
  return (
    <Card onPress={onPress} accessibilityLabel={`${e.course_code} ${e.title}`}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row gap={6} style={{ marginBottom: 2 }}>
            <Dot color={e.course_color} size={8} />
            <Text variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>{e.course_code} · {formatShortDate(e.exam_date)} · {formatTime(e.start_time)}</Text>
          </Row>
          <Text variant="heading" numberOfLines={2}>{e.title}</Text>
        </View>
        <Badge label={cd.label} color={cd.days <= 3 && cd.label !== 'Completed' ? colors.danger : colors.primary} />
      </Row>
      {e.venue ? (
        <Row gap={5} style={{ marginTop: 8 }}>
          <Icon name="MapPin" size={14} color={colors.muted} />
          <Text variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>{e.venue}</Text>
        </Row>
      ) : null}
      <View style={{ marginTop: 12, gap: 6 }}>
        <Row wrap style={{ justifyContent: 'space-between' }}>
          <Text variant="caption" muted>Preparation</Text>
          <Text variant="caption" muted>{e.done_tasks}/{e.total_tasks} tasks · {pct}%</Text>
        </Row>
        <ProgressBar value={pct} color={pct === 100 ? colors.success : e.course_color} />
      </View>
    </Card>
  );
}

export function NoteCard({ n, onPress, onBookmark }: { n: Note; onPress: () => void; onBookmark: () => void }) {
  const { colors } = useTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={n.title}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Row gap={6}><Dot color={n.course_color} size={8} /><Text variant="caption" muted numberOfLines={1}>{n.course_code}</Text></Row>
          <Text variant="heading" numberOfLines={1}>{n.title}</Text>
        </View>
        <Pressable
          onPress={onBookmark}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={n.is_bookmarked ? 'Remove bookmark' : 'Bookmark note'}
          style={{ minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="Bookmark" size={21} color={n.is_bookmarked ? colors.warning : colors.muted} />
        </Pressable>
      </Row>
      {n.content ? <Text muted numberOfLines={2} style={{ marginTop: 6 }}>{n.content}</Text> : null}
      <Text variant="caption" muted style={{ marginTop: 8 }}>Edited {formatDate(n.updated_at)}</Text>
    </Card>
  );
}
