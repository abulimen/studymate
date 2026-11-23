import React, { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Card, Chip, EmptyState, Fab, Icon, Row, Text } from '@/components/common/ui';
import { NoteCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getCourses } from '@/services/course.service';
import { getNotes, toggleBookmark } from '@/services/notes.service';
import { showError } from '@/utils/feedback';
import type { Course, Note } from '@/types';

export default function Notes() {
  const router = useRouter();
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [courseId, setCourseId] = useState<number | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const { data: courses } = useData<Course[]>(getCourses, []);
  const { data: notes, loading } = useData<Note[]>(
    () => getNotes({ query, courseId, bookmarkedOnly: bookmarked }), [], [query, courseId, bookmarked]
  );
  const filtering = !!query.trim() || courseId !== null || bookmarked;

  return (
    <Screen fab={<Fab onPress={() => router.push(courseId ? { pathname: '/notes/form', params: { courseId: String(courseId) } } : '/notes/form')} label="Note" />}>
      <Stack.Screen options={{ title: 'Notes' }} />
      <Row style={{ backgroundColor: colors.inputBg, borderRadius: 14, paddingHorizontal: 14 }}>
        <Icon name="Search" size={18} color={colors.muted} />
        <TextInput
          value={query} onChangeText={setQuery} placeholder="Search titles and content…" placeholderTextColor={colors.muted}
          style={{ flex: 1, paddingVertical: 13, fontSize: 15.5, color: colors.text }} returnKeyType="search" autoCorrect={false}
        />
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14 }}>
        <Chip label="Bookmarked" icon="Bookmark" selected={bookmarked} onPress={() => setBookmarked(!bookmarked)} color={colors.warning} />
        <Chip label="All courses" selected={courseId === null} onPress={() => setCourseId(null)} />
        {courses.map((c) => <Chip key={c.id} label={c.course_code} color={c.color} selected={courseId === c.id} onPress={() => setCourseId(courseId === c.id ? null : c.id)} />)}
      </ScrollView>
      {!loading && notes.length === 0 ? (
        <Card>
          <EmptyState
            icon={filtering ? 'Search' : 'NotebookPen'}
            title={filtering ? 'No matching notes' : 'No notes yet'}
            message={filtering ? 'Try a different search or filter.' : 'Capture lecture notes, formulas and ideas for each course.'}
            actionLabel={filtering ? undefined : 'Write a note'}
            onAction={() => router.push('/notes/form')}
          />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          <Text variant="caption" muted>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</Text>
          {notes.map((n) => <NoteCard key={n.id} n={n} onPress={() => router.push(`/notes/${n.id}`)} onBookmark={() => toggleBookmark(n.id).catch(showError)} />)}
        </View>
      )}
    </Screen>
  );
}
