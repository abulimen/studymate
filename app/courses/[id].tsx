import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Dot, EmptyState, ListRow, Row, SectionHeader, Segmented, Text } from '@/components/common/ui';
import { AssignmentCard, ExamCard, LectureCard, NoteCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getCourseById, deleteCourse } from '@/services/course.service';
import { getCourseCounts } from '@/repositories/course.repository';
import { getLecturesByCourse } from '@/services/timetable.service';
import { getAssignments, setStatus } from '@/services/assignment.service';
import { getExaminations } from '@/services/exam.service';
import { getNotesByCourse, getMaterialsByCourse, toggleBookmark } from '@/services/notes.service';
import { DAY_SHORT } from '@/constants';
import { confirmAction, showError } from '@/utils/feedback';
import type { Assignment, Note } from '@/types';

type HubTab = 'overview' | 'work' | 'library';

export default function CourseDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cid = Number(id);
  const [tab, setTab] = useState<HubTab>('overview');

  const { data, loading } = useData(
    async () => ({
      course: await getCourseById(cid),
      counts: await getCourseCounts(cid),
      lectures: await getLecturesByCourse(cid),
      assignments: (await getAssignments()).filter((a) => a.course_id === cid),
      exams: (await getExaminations()).filter((e) => e.course_id === cid),
      notes: await getNotesByCourse(cid),
      materials: await getMaterialsByCourse(cid),
    }),
    null as null | {
      course: Awaited<ReturnType<typeof getCourseById>>;
      counts: Awaited<ReturnType<typeof getCourseCounts>>;
      lectures: Awaited<ReturnType<typeof getLecturesByCourse>>;
      assignments: Awaited<ReturnType<typeof getAssignments>>;
      exams: Awaited<ReturnType<typeof getExaminations>>;
      notes: Awaited<ReturnType<typeof getNotesByCourse>>;
      materials: Awaited<ReturnType<typeof getMaterialsByCourse>>;
    },
    [cid]
  );

  const course = data?.course;
  if (!course) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Course' }} />
        <Text muted>{loading ? 'Loading...' : 'This course no longer exists.'}</Text>
      </Screen>
    );
  }
  const c = data!.counts;

  const remove = () => {
    const parts = [
      c.lectures && `${c.lectures} lecture${c.lectures > 1 ? 's' : ''}`,
      c.assignments && `${c.assignments} assignment${c.assignments > 1 ? 's' : ''}`,
      c.sessions && `${c.sessions} study session${c.sessions > 1 ? 's' : ''}`,
      c.notes && `${c.notes} note${c.notes > 1 ? 's' : ''}`,
      c.materials && `${c.materials} material${c.materials > 1 ? 's' : ''}`,
      c.exams && `${c.exams} exam${c.exams > 1 ? 's' : ''}`,
    ].filter(Boolean);
    confirmAction({
      title: `Delete ${course.course_code}?`,
      message: parts.length ? `This will also permanently delete: ${parts.join(', ')}.` : 'This course has no linked records.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => { await deleteCourse(cid); router.back(); },
    });
  };

  const toggleTask = (a: Assignment) =>
    setStatus(a.id, a.display_status === 'completed' ? 'not_started' : 'completed').catch(showError);

  const onBookmark = (n: Note) => toggleBookmark(n.id).catch(showError);

  return (
    <Screen>
      <Stack.Screen options={{ title: course.course_code }} />
      <Card style={{ marginBottom: 14 }}>
        <Row gap={8}>
          <Dot color={course.color} size={11} />
          <Text variant="title" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{course.course_code}</Text>
        </Row>
        <Text variant="heading" style={{ marginTop: 4 }}>{course.course_title}</Text>
        {course.description ? <Text muted style={{ marginTop: 8 }}>{course.description}</Text> : null}
        <Row wrap gap={8} style={{ marginTop: 12 }}>
          {course.credit_unit ? <Badge label={`${course.credit_unit} credit unit${course.credit_unit > 1 ? 's' : ''}`} color={course.color} /> : null}
          {course.lecturer ? <Badge label={course.lecturer} color={colors.muted} /> : null}
        </Row>
      </Card>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Lectures' },
          { value: 'work', label: `Tasks (${c.assignments + c.exams})` },
          { value: 'library', label: `Notes (${c.notes + c.materials})` },
        ]}
      />

      {tab === 'overview' && (
        <>
          <SectionHeader
            title="Lecture schedule"
            action="+ Add lecture"
            onAction={() => router.push({ pathname: '/timetable/form', params: { courseId: String(cid) } })}
          />
          {data!.lectures.length === 0 ? (
            <EmptyState
              icon="CalendarDays"
              title="No lectures scheduled"
              message="Add weekly lecture times for this course."
              actionLabel="Add lecture"
              onAction={() => router.push({ pathname: '/timetable/form', params: { courseId: String(cid) } })}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {data!.lectures.map((l) => (
                <LectureCard
                  key={l.id}
                  lecture={l}
                  showDay={DAY_SHORT[l.day_of_week]}
                  onPress={() => router.push({ pathname: '/timetable/form', params: { id: String(l.id) } })}
                />
              ))}
            </View>
          )}
          <View style={{ gap: 10, marginTop: 24 }}>
            <Button title="Edit course" variant="secondary" icon="Pencil" onPress={() => router.push({ pathname: '/courses/form', params: { id: String(cid) } })} />
            <Button title="Delete course" variant="danger" icon="Trash2" onPress={remove} />
          </View>
        </>
      )}

      {tab === 'work' && (
        <>
          <SectionHeader
            title="Assignments"
            action="+ Add task"
            onAction={() => router.push({ pathname: '/assignments/form', params: { courseId: String(cid) } })}
          />
          {data!.assignments.length === 0 ? (
            <Text muted>No assignments for this course yet.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {data!.assignments.map((a) => (
                <AssignmentCard key={a.id} a={a} onPress={() => router.push(`/assignments/${a.id}`)} onToggle={() => toggleTask(a)} />
              ))}
            </View>
          )}

          <SectionHeader
            title="Examinations"
            action="+ Add exam"
            onAction={() => router.push({ pathname: '/examinations/form', params: { courseId: String(cid) } })}
          />
          {data!.exams.length === 0 ? (
            <Text muted>No examinations for this course yet.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {data!.exams.map((e) => (
                <ExamCard key={e.id} e={e} onPress={() => router.push(`/examinations/${e.id}`)} />
              ))}
            </View>
          )}
        </>
      )}

      {tab === 'library' && (
        <>
          <SectionHeader
            title="Notes"
            action="+ Add note"
            onAction={() => router.push({ pathname: '/notes/form', params: { courseId: String(cid) } })}
          />
          {data!.notes.length === 0 ? (
            <Text muted>No notes for this course yet.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {data!.notes.map((n) => (
                <NoteCard key={n.id} n={n} onPress={() => router.push(`/notes/${n.id}`)} onBookmark={() => onBookmark(n)} />
              ))}
            </View>
          )}

          <SectionHeader
            title="Study materials"
            action="+ Import"
            onAction={() => router.push({ pathname: '/materials/import', params: { courseId: String(cid) } })}
          />
          {data!.materials.length === 0 ? (
            <Text muted>No imported files for this course yet.</Text>
          ) : (
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {data!.materials.map((m, idx) => (
                <ListRow
                  key={m.id}
                  icon="FileText"
                  title={m.title}
                  subtitle={m.file_name}
                  onPress={() => router.push(`/materials/${m.id}`)}
                  last={idx === data!.materials.length - 1}
                />
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
