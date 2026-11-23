import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Chip, EmptyState, ProgressBar, Row, SectionHeader, Text } from '@/components/common/ui';
import { ActivityStrip, BarChart, DonutChart, HorizontalBars, Legend, ProgressRing } from '@/components/charts/charts';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { DayActivity, getAcademicOverview, getDailyActivity } from '@/services/analytics.service';
import { formatDuration, formatHours, formatShortDate } from '@/utils/date';

type Tab = 'overview' | 'study' | 'assignments' | 'courses' | 'exams';
const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'study', label: 'Study' },
  { value: 'assignments', label: 'Assignments' },
  { value: 'courses', label: 'Courses' },
  { value: 'exams', label: 'Exams' },
];

export default function Analytics() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>('overview');
  const { data } = useData(
    async () => ({ o: await getAcademicOverview(), month: await getDailyActivity(28) }),
    null as null | { o: Awaited<ReturnType<typeof getAcademicOverview>>; month: DayActivity[] }
  );

  const o = data?.o;
  const noStudy = !o || o.study.sessionsCompleted === 0;
  const narrow = width < 380;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Academic Analytics' }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
        {TABS.map((t) => <Chip key={t.value} label={t.label} selected={tab === t.value} onPress={() => setTab(t.value)} />)}
      </ScrollView>

      {!o ? <Text muted>Loading...</Text> : (
        <>
          {tab === 'overview' && (
            <>
              <Card style={{ gap: 12 }}>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Total study hours</Text><Text variant="label">{formatHours(o.study.totalMinutes)}h</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Sessions completed</Text><Text variant="label">{o.study.sessionsCompleted}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Assignments done</Text><Text variant="label">{o.assignments.completionPercent}%</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Average per day (7 days)</Text><Text variant="label">{formatDuration(o.study.avgDailyMinutes)}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Active days (last 30)</Text><Text variant="label">{o.study.activeDays}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Overdue assignments</Text><Text variant="label" color={o.assignments.overdue ? colors.danger : colors.text}>{o.assignments.overdue}</Text></Row>
              </Card>
              <SectionHeader title="This week" />
              <Card>
                {o.study.weekMinutes === 0 ? (
                  <EmptyState icon="ChartColumn" title="No study time this week" message="Complete a study session or focus timer run to see your chart." />
                ) : (
                  <BarChart data={o.weekly.map((d) => ({ label: d.label, value: d.minutes }))} />
                )}
              </Card>
            </>
          )}

          {tab === 'study' && (
            <>
              <Card style={{ gap: 12 }}>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Total study time</Text><Text variant="label">{formatDuration(o.study.totalMinutes)}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>This week</Text><Text variant="label">{formatDuration(o.study.weekMinutes)}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Longest session</Text><Text variant="label">{formatDuration(o.study.longestSessionMinutes)}</Text></Row>
                <Row wrap style={{ justifyContent: 'space-between' }}><Text muted>Avg per day</Text><Text variant="label">{formatDuration(o.study.avgDailyMinutes)}</Text></Row>
              </Card>
              <SectionHeader title="Weekly study hours" />
              <Card>
                {noStudy ? (
                  <EmptyState icon="ChartColumn" title="No completed sessions yet" message="Only completed sessions count towards your study hours." />
                ) : (
                  <BarChart data={o.weekly.map((d) => ({ label: d.label, value: d.minutes }))} />
                )}
              </Card>
              <SectionHeader title="Daily activity · last 28 days" />
              <Card style={{ gap: 10 }}>
                <ActivityStrip days={data!.month} />
                <Text variant="caption" muted>Darker squares mean more study time. Oldest day first.</Text>
              </Card>
            </>
          )}

          {tab === 'assignments' && (
            <>
              {o.assignments.total === 0 ? (
                <EmptyState icon="ClipboardList" title="No assignments yet" message="Add assignments to see completion statistics." actionLabel="Add assignment" onAction={() => router.push('/assignments/form')} />
              ) : (
                <>
                  <Card>
                    <View style={{ flexDirection: narrow ? 'column' : 'row', alignItems: 'center', gap: 18 }}>
                      <DonutChart
                        segments={[
                          { value: o.assignments.completed, color: colors.success },
                          { value: o.assignments.inProgress, color: colors.primary },
                          { value: o.assignments.notStarted, color: colors.muted },
                          { value: o.assignments.overdue, color: colors.danger },
                        ]}
                        centerLabel={`${o.assignments.completionPercent}%`}
                        centerSub="completed"
                        size={136}
                      />
                      <View style={{ flex: narrow ? undefined : 1, width: narrow ? '100%' : undefined }}>
                        <Legend items={[
                          { label: 'Completed', color: colors.success, value: String(o.assignments.completed) },
                          { label: 'In progress', color: colors.primary, value: String(o.assignments.inProgress) },
                          { label: 'Not started', color: colors.muted, value: String(o.assignments.notStarted) },
                          { label: 'Overdue', color: colors.danger, value: String(o.assignments.overdue) },
                        ]} />
                      </View>
                    </View>
                  </Card>
                  <Card style={{ marginTop: 12, gap: 10 }}>
                    <Row style={{ justifyContent: 'space-between' }}><Text muted>Total assignments</Text><Text variant="label">{o.assignments.total}</Text></Row>
                    <Row style={{ justifyContent: 'space-between' }}><Text muted>Pending</Text><Text variant="label">{o.assignments.pending}</Text></Row>
                  </Card>
                </>
              )}
            </>
          )}

          {tab === 'courses' && (
            <>
              {o.courseStats.length === 0 ? (
                <EmptyState icon="Library" title="No courses yet" actionLabel="Add course" onAction={() => router.push('/courses/form')} />
              ) : (
                <>
                  <SectionHeader title="Study time per course" />
                  <Card>
                    {o.courseStats.every((c) => c.studyMinutes === 0) ? (
                      <Text muted style={{ textAlign: 'center' }}>No completed study time recorded yet.</Text>
                    ) : (
                      <HorizontalBars
                        items={o.courseStats.filter((c) => c.studyMinutes > 0).map((c) => ({
                          label: `${c.course_code} · ${c.course_title}`,
                          value: c.studyMinutes,
                          color: c.color,
                        }))}
                      />
                    )}
                  </Card>
                  <SectionHeader title="Assignments per course" />
                  <Card style={{ gap: 16 }}>
                    {o.courseStats.map((c) => (
                      <View key={c.id} style={{ gap: 6 }}>
                        <Row wrap style={{ justifyContent: 'space-between' }}>
                          <Text variant="label" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{c.course_code} · {c.course_title}</Text>
                          <Text variant="caption" muted>{c.assignmentsCompleted}/{c.assignmentsTotal} completed</Text>
                        </Row>
                        <ProgressBar value={c.assignmentsTotal ? (c.assignmentsCompleted / c.assignmentsTotal) * 100 : 0} color={c.color} />
                      </View>
                    ))}
                  </Card>
                </>
              )}
            </>
          )}

          {tab === 'exams' && (
            <>
              {o.exams.exams.length === 0 ? (
                <EmptyState icon="GraduationCap" title="No upcoming exams" message="Add exams and revision tasks to track preparation." actionLabel="Add examination" onAction={() => router.push('/examinations/form')} />
              ) : (
                <>
                  <Card>
                    <Row gap={18}>
                      <ProgressRing progress={o.exams.averageProgress / 100} size={100} thickness={10}>
                        <Text variant="title">{o.exams.averageProgress}%</Text>
                      </ProgressRing>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text variant="heading">Average preparation</Text>
                        <Text muted>{o.exams.upcomingCount} upcoming {o.exams.upcomingCount === 1 ? 'exam' : 'exams'}</Text>
                      </View>
                    </Row>
                  </Card>
                  <SectionHeader title="Preparation by exam" />
                  <Card style={{ gap: 16 }}>
                    {o.exams.exams.map((e) => (
                      <View key={e.id} style={{ gap: 6 }}>
                        <Row wrap style={{ justifyContent: 'space-between' }}>
                          <Text variant="label" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{e.course_code} · {e.title}</Text>
                          <Text variant="caption" muted>{e.total ? `${e.progress}%` : 'No tasks'} · {formatShortDate(e.exam_date)}</Text>
                        </Row>
                        <ProgressBar value={e.progress} color={e.color} />
                      </View>
                    ))}
                  </Card>
                </>
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
