import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, EmptyState, Fab, IconButton, Row, Segmented, Text } from '@/components/common/ui';
import { LectureCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { getWeeklyTimetable, lectureStateToday } from '@/services/timetable.service';
import { getCourses } from '@/services/course.service';
import { DAY_NAMES, DAY_SHORT, WEEK_ORDER } from '@/constants';
import { timeToMinutes } from '@/utils/date';
import type { Course, Lecture } from '@/types';

/** Lectures that overlap another lecture on the same day. */
function conflictIds(list: Lecture[]): Set<number> {
  const ids = new Set<number>();
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (timeToMinutes(a.start_time) < timeToMinutes(b.end_time) && timeToMinutes(a.end_time) > timeToMinutes(b.start_time)) {
        ids.add(a.id); ids.add(b.id);
      }
    }
  return ids;
}

export default function Schedule() {
  const router = useRouter();
  const { colors } = useTheme();
  const now = useNow(30000);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [day, setDay] = useState(new Date().getDay());

  const { data: week, loading } = useData(getWeeklyTimetable, { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] } as Record<number, Lecture[]>);
  const { data: courses, loading: coursesLoading } = useData<Course[]>(getCourses, []);

  const openLecture = (l: Lecture) => router.push({ pathname: '/timetable/form', params: { id: String(l.id) } });
  const addLecture = (d?: number) => router.push({ pathname: '/timetable/form', params: d !== undefined ? { day: String(d) } : {} });
  const total = Object.values(week).reduce((s, l) => s + l.length, 0);

  const renderDay = (d: number, showTitle: boolean) => {
    const list = week[d];
    const conflicts = conflictIds(list);
    return (
      <View key={d} style={{ gap: 10, marginBottom: showTitle ? 18 : 0 }}>
        {showTitle ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="heading" color={d === now.getDay() ? colors.primary : colors.text}>
              {DAY_NAMES[d]}{d === now.getDay() ? ' · Today' : ''}
            </Text>
            <Pressable onPress={() => addLecture(d)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Add lecture on ${DAY_NAMES[d]}`}>
              <Text variant="label" color={colors.primary}>+ Add</Text>
            </Pressable>
          </Row>
        ) : null}
        {list.length === 0 ? (
          showTitle ? <Text muted variant="caption">No lectures</Text> : (
            <EmptyState
              icon="CalendarDays"
              title={`Nothing on ${DAY_NAMES[d]}`}
              message="Free day. Add a lecture or plan a study session."
              actionLabel="Add lecture"
              onAction={() => addLecture(d)}
            />
          )
        ) : (
          list.map((l) => (
            <View key={l.id} style={{ gap: 6 }}>
              <LectureCard lecture={l} state={d === now.getDay() ? lectureStateToday(l, now) : undefined} onPress={() => openLecture(l)} />
              {conflicts.has(l.id) ? <Badge label="Overlaps with another lecture" color={colors.warning} /> : null}
            </View>
          ))
        )}
      </View>
    );
  };

  return (
    <Screen
      tab
      title="Schedule"
      subtitle={`${total} weekly ${total === 1 ? 'lecture' : 'lectures'} · ${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`}
      right={<IconButton name="Library" onPress={() => router.push('/courses')} color={colors.primary} bg={colors.primarySoft} accessibilityLabel="Manage courses" />}
      fab={courses.length > 0 ? <Fab onPress={() => addLecture(view === 'day' ? day : undefined)} label="Lecture" /> : undefined}
    >
      {coursesLoading && courses.length === 0 ? (
        <Text muted>Loading schedule...</Text>
      ) : courses.length === 0 ? (
        <EmptyState
          icon="Library"
          title="Add your first course"
          message="Courses are the building blocks of your timetable, assignments, notes, and exams."
          actionLabel="Add course"
          onAction={() => router.push('/courses/form')}
        />
      ) : (
        <>
          <Segmented options={[{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }]} value={view} onChange={setView} />
          {view === 'day' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 4, marginVertical: 16 }}>
                {WEEK_ORDER.map((d) => {
                  const active = d === day;
                  return (
                    <Pressable
                      key={d}
                      onPress={() => setDay(d)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${DAY_NAMES[d]}, ${week[d].length} lectures`}
                      style={{
                        flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center',
                        paddingVertical: 8, paddingHorizontal: 2, borderRadius: 12,
                        backgroundColor: active ? colors.primary : colors.card,
                        borderWidth: 1, borderColor: active ? colors.primary : colors.border,
                      }}
                    >
                      <Text maxFontSizeMultiplier={1.15} variant="caption" color={active ? colors.onPrimary : colors.muted} style={{ fontWeight: '700' }} numberOfLines={1}>
                        {DAY_SHORT[d].slice(0, 3)}
                      </Text>
                      <Text maxFontSizeMultiplier={1.15} variant="caption" color={active ? colors.onPrimary : colors.muted}>
                        {week[d].length || '·'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {loading && total === 0 ? <Text muted>Loading lectures...</Text> : renderDay(day, false)}
            </>
          ) : (
            <View style={{ marginTop: 18 }}>{WEEK_ORDER.map((d) => renderDay(d, true))}</View>
          )}
        </>
      )}
    </Screen>
  );
}
