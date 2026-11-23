import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Card, Dot, EmptyState, Fab, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getCourses } from '@/services/course.service';
import type { Course } from '@/types';

export default function Courses() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data: courses, loading } = useData<Course[]>(getCourses, []);
  return (
    <Screen fab={<Fab onPress={() => router.push('/courses/form')} label="Course" />}>
      <Stack.Screen options={{ title: 'Courses' }} />
      {!loading && courses.length === 0 ? (
        <EmptyState
          icon="Library"
          title="No courses yet"
          message="Add the courses you are taking this semester."
          actionLabel="Add course"
          onAction={() => router.push('/courses/form')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {courses.map((c) => (
            <Card key={c.id} onPress={() => router.push(`/courses/${c.id}`)} accessibilityLabel={`${c.course_code} ${c.course_title}`}>
              <Row>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Row gap={8}>
                    <Dot color={c.color} size={10} />
                    <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>{c.course_code}</Text>
                  </Row>
                  <Text muted numberOfLines={1} style={{ marginTop: 2 }}>{c.course_title}</Text>
                  <Text variant="caption" muted style={{ marginTop: 4 }} numberOfLines={1}>
                    {[c.credit_unit ? `${c.credit_unit} credit unit${c.credit_unit > 1 ? 's' : ''}` : null, c.lecturer || null].filter(Boolean).join(' · ') || 'Tap to view details'}
                  </Text>
                </View>
                <Icon name="ChevronRight" color={colors.muted} />
              </Row>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
