import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, EmptyState, Icon, IconButton, ProgressBar, Row, SectionHeader, Text } from '@/components/common/ui';
import { AssignmentCard, LectureCard } from '@/components/cards/cards';
import { useApp } from '@/contexts/AppContext';
import { useTimer } from '@/contexts/TimerContext';
import { useData } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { getCourseCount, getStudyStatistics } from '@/services/analytics.service';
import { getPendingAssignments, setStatus } from '@/services/assignment.service';
import { countdownFor, getUpcomingExaminations } from '@/services/exam.service';
import { getTimetableByDay, getUpcomingLectures, lectureStateToday } from '@/services/timetable.service';
import { DAY_NAMES } from '@/constants';
import { formatClock, formatDate, formatDuration, formatShortDate, formatTime, greeting } from '@/utils/date';
import { showError } from '@/utils/feedback';
import type { Assignment } from '@/types';

const DAILY_GOAL_MIN = 120;

export default function Today() {
  const router = useRouter();
  const { profile, colors } = useApp();
  const timer = useTimer();
  const now = useNow(30000);

  const { data, loading, error, reload } = useData(
    async () => {
      const today = new Date().getDay();
      const [lectures, upcoming, pending, exams, study, courses] = await Promise.all([
        getTimetableByDay(today),
        getUpcomingLectures(4),
        getPendingAssignments(),
        getUpcomingExaminations(),
        getStudyStatistics(),
        getCourseCount(),
      ]);
      return { lectures, upcoming, pending, exams, study, courses };
    },
    null as null | {
      lectures: Awaited<ReturnType<typeof getTimetableByDay>>;
      upcoming: Awaited<ReturnType<typeof getUpcomingLectures>>;
      pending: Awaited<ReturnType<typeof getPendingAssignments>>;
      exams: Awaited<ReturnType<typeof getUpcomingExaminations>>;
      study: Awaited<ReturnType<typeof getStudyStatistics>>;
      courses: number;
    }
  );

  const firstName = profile?.full_name?.trim().split(' ')[0];
  const nextExam = data?.exams[0];
  const cd = nextExam ? countdownFor(nextExam, now) : null;
  const todayMin = data?.study.todayMinutes ?? 0;
  const goalPct = Math.min(100, Math.round((todayMin / DAILY_GOAL_MIN) * 100));
  const deadlines = (data?.pending ?? []).slice(0, 3);
  const nextUpcomingNotToday = (data?.upcoming ?? []).find((l) => l.occursOn.getDay() !== now.getDay());

  const toggleTask = (a: Assignment) =>
    setStatus(a.id, a.display_status === 'completed' ? 'not_started' : 'completed').catch(showError);

  return (
    <Screen
      tab
      title={`${greeting(now)}${firstName ? ', ' + firstName : ''}`}
      subtitle={formatDate(now)}
      right={
        <Row gap={8}>
          <IconButton name="Timer" onPress={() => router.push('/sessions/timer')} color={colors.primary} bg={colors.primarySoft} accessibilityLabel="Open focus timer" />
          <IconButton name="User" onPress={() => router.push('/profile')} accessibilityLabel="Profile and settings" />
        </Row>
      }
    >
      {error ? (
        <Card style={{ marginBottom: 14 }}>
          <EmptyState icon="TriangleAlert" title="Could not load your day" message={error} actionLabel="Retry" onAction={reload} />
        </Card>
      ) : null}

      {timer.state.running || timer.state.elapsedMs > 0 ? (
        <Card onPress={() => router.push('/sessions/timer')} style={{ marginBottom: 14, backgroundColor: colors.primary, borderColor: colors.primary }}>
          <Row>
            <Icon name="Timer" color={colors.onPrimary} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text color={colors.onPrimary} variant="label">{timer.state.running ? 'Focus timer running' : 'Focus timer paused'}</Text>
              <Text color={colors.onPrimary} variant="caption" style={{ opacity: 0.85 }}>Tap to open</Text>
            </View>
            <Text color={colors.onPrimary} variant="title" style={{ fontVariant: ['tabular-nums'] }}>{formatClock(timer.remainingSec)}</Text>
          </Row>
        </Card>
      ) : null}

      {data && data.courses === 0 ? (
        <EmptyState
          icon="Library"
          title="Start by adding your courses"
          message="Once your courses are added, your timetable, assignments, notes, and exams all organize around them."
          actionLabel="Add first course"
          onAction={() => router.push('/courses/form')}
        />
      ) : (
        <>
          <SectionHeader title="Today's classes" action="Timetable" onAction={() => router.push('/schedule')} />
          {loading && !data ? (
            <Text muted>Loading classes...</Text>
          ) : data && data.lectures.length > 0 ? (
            <View style={{ gap: 10 }}>
              {data.lectures.map((l) => (
                <LectureCard key={l.id} lecture={l} state={lectureStateToday(l, now)} onPress={() => router.push({ pathname: '/timetable/form', params: { id: String(l.id) } })} />
              ))}
            </View>
          ) : (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="label">No classes today</Text>
                  <Text variant="caption" muted style={{ marginTop: 2 }}>
                    {nextUpcomingNotToday
                      ? `Next: ${nextUpcomingNotToday.course_code} on ${DAY_NAMES[nextUpcomingNotToday.day_of_week]} at ${formatTime(nextUpcomingNotToday.start_time)}`
                      : 'Add lectures to your timetable to see them here.'}
                  </Text>
                </View>
                <Button title="Add" small variant="secondary" onPress={() => router.push('/timetable/form')} />
              </Row>
            </Card>
          )}

          <SectionHeader title="Due soon" action="See all" onAction={() => router.push('/tasks')} />
          {deadlines.length > 0 ? (
            <View style={{ gap: 10 }}>
              {deadlines.map((a) => (
                <AssignmentCard key={a.id} a={a} onPress={() => router.push(`/assignments/${a.id}`)} onToggle={() => toggleTask(a)} />
              ))}
            </View>
          ) : (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="label">All caught up</Text>
                  <Text variant="caption" muted style={{ marginTop: 2 }}>No pending assignments right now.</Text>
                </View>
                <Button title="Add task" small variant="secondary" onPress={() => router.push('/assignments/form')} />
              </Row>
            </Card>
          )}

          {nextExam && cd ? (
            <>
              <SectionHeader title="Next exam" action="All exams" onAction={() => router.push('/examinations')} />
              <Card onPress={() => router.push(`/examinations/${nextExam.id}`)}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="heading" numberOfLines={1}>{nextExam.title}</Text>
                    <Text variant="caption" muted numberOfLines={1}>
                      {nextExam.course_code} · {formatShortDate(nextExam.exam_date)} · {formatTime(nextExam.start_time)}
                    </Text>
                  </View>
                  <Badge label={`${cd.days} ${cd.days === 1 ? 'day' : 'days'} left`} color={cd.days <= 3 ? colors.danger : colors.primary} />
                </Row>
              </Card>
            </>
          ) : null}

          <SectionHeader title="Today's study" action="History" onAction={() => router.push('/sessions/history')} />
          <Card style={{ gap: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="title">{formatDuration(todayMin)}</Text>
                <Text variant="caption" muted>Goal {formatDuration(DAILY_GOAL_MIN)} · {goalPct}% complete</Text>
              </View>
              <Button title="Focus" icon="Play" small onPress={() => router.push('/sessions/timer')} />
            </Row>
            <ProgressBar value={goalPct} />
          </Card>
        </>
      )}
    </Screen>
  );
}
