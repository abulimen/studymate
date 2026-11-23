import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Card, Chip, Dot, EmptyState, Fab, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getCourses } from '@/services/course.service';
import { getMaterials } from '@/services/notes.service';
import { fileExists, isPdf } from '@/services/file.service';
import { formatBytes, formatShortDate } from '@/utils/date';
import type { Course, Material } from '@/types';

export default function Materials() {
  const router = useRouter();
  const { colors } = useTheme();
  const [courseId, setCourseId] = useState<number | null>(null);
  const { data: courses } = useData<Course[]>(getCourses, []);
  const { data: items, loading } = useData<Material[]>(() => getMaterials(courseId), [], [courseId]);

  return (
    <Screen fab={<Fab onPress={() => router.push(courseId ? { pathname: '/materials/import', params: { courseId: String(courseId) } } : '/materials/import')} icon="FileUp" label="Import" />}>
      <Stack.Screen options={{ title: 'Materials Library' }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        <Chip label="All courses" selected={courseId === null} onPress={() => setCourseId(null)} />
        {courses.map((c) => <Chip key={c.id} label={c.course_code} color={c.color} selected={courseId === c.id} onPress={() => setCourseId(courseId === c.id ? null : c.id)} />)}
      </ScrollView>
      {loading && items.length === 0 ? (
        <Text muted>Loading materials...</Text>
      ) : items.length === 0 ? (
        <EmptyState
          icon="FileText"
          title="No materials yet"
          message="Import PDFs, slides, and other files. They are copied into the app's private storage."
          actionLabel="Import material"
          onAction={() => router.push('/materials/import')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((m) => {
            const missing = !fileExists(m.file_uri);
            const pdf = isPdf(m.file_type, m.file_name);
            return (
              <Card key={m.id} onPress={() => router.push(`/materials/${m.id}`)} accessibilityLabel={m.title}>
                <Row gap={12}>
                  <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: pdf ? colors.dangerSoft : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="FileText" color={pdf ? colors.danger : colors.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Row gap={6}>
                      <Dot color={m.course_color} size={8} />
                      <Text variant="caption" muted numberOfLines={1} style={{ flex: 1 }}>{m.course_code}</Text>
                    </Row>
                    <Text variant="heading" numberOfLines={1}>{m.title}</Text>
                    <Text variant="caption" muted numberOfLines={1}>
                      {pdf ? 'PDF' : m.file_name.split('.').pop()?.toUpperCase()} · {formatBytes(m.file_size)} · {formatShortDate(m.created_at)}
                    </Text>
                    {missing ? <View style={{ marginTop: 4, alignSelf: 'flex-start' }}><Badge label="File missing" color={colors.danger} /></View> : null}
                  </View>
                </Row>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
