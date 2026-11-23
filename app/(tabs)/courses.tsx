import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Chip, Dot, EmptyState, Fab, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getCourses } from '@/services/course.service';
import type { Course } from '@/types';

export default function CoursesTab() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data: courses, loading } = useData<Course[]>(getCourses, []);

  return (
    <Screen
      tab
      title="Courses"
      subtitle={`${courses.length} ${courses.length === 1 ? 'course' : 'courses'} this semester`}
      fab={<Fab onPress={() => router.push('/courses/form')} label="Course" />}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        <Chip label="Notes" icon="NotebookPen" onPress={() => router.push('/notes')} />
        <Chip label="Materials" icon="FileText" onPress={() => router.push('/materials')} />
        <Chip label="Exams" icon="GraduationCap" onPress={() => router.push('/examinations')} />
        <Chip label="Analytics" icon="ChartColumn" onPress={() => router.push('/analytics')} />
      </ScrollView>

      {loading && courses.length === 0 ? (
        <Text muted>Loading courses...</Text>
      ) : courses.length === 0 ? (
        <EmptyState
          icon="Library"
          title="No courses yet"
          message="Add your courses to keep lectures, assignments, notes, materials, and exams organized."
          actionLabel="Add course"
          onAction={() => router.push('/courses/form')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {courses.map((c) => (
            <Card key={c.id} onPress={() => router.push(`/courses/${c.id}`)} accessibilityLabel={`${c.course_code} ${c.course_title}`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Row gap={8}>
                    <Dot color={c.color} size={10} />
                    <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>{c.course_code}</Text>
                  </Row>
                  <Text style={{ marginTop: 2 }} numberOfLines={2}>{c.course_title}</Text>
                  {c.credit_unit || c.lecturer ? (
                    <Text variant="caption" muted style={{ marginTop: 4 }} numberOfLines={1}>
                      {[c.credit_unit ? `${c.credit_unit} credit unit${c.credit_unit > 1 ? 's' : ''}` : null, c.lecturer || null].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                </View>
                <Icon name="ChevronRight" size={18} color={colors.muted} />
              </Row>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
