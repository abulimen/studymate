import React from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, Dot, IconButton, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { deleteNote, getNoteById, toggleBookmark } from '@/services/notes.service';
import { formatDateTime } from '@/utils/date';
import { confirmAction, showError } from '@/utils/feedback';

export default function NoteDetails() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const nid = Number(id);
  const { data: n, loading } = useData(() => getNoteById(nid), null, [nid]);

  if (!n) return <Screen><Stack.Screen options={{ title: 'Note' }} /><Text muted>{loading ? 'Loading…' : 'This note no longer exists.'}</Text></Screen>;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Note',
          headerRight: () => (
            <IconButton name="Bookmark" color={n.is_bookmarked ? colors.warning : colors.muted} onPress={() => toggleBookmark(nid).catch(showError)} />
          ),
        }}
      />
      <Row gap={8}><Dot color={n.course_color} /><Text variant="label" muted>{n.course_code} · {n.course_title}</Text></Row>
      <Text variant="hero" style={{ fontSize: 26, marginTop: 8 }}>{n.title}</Text>
      <Text variant="caption" muted style={{ marginTop: 6 }}>Created {formatDateTime(n.created_at)} · Edited {formatDateTime(n.updated_at)}</Text>
      <Card style={{ marginTop: 16, minHeight: 160 }}>
        <Text selectable style={{ lineHeight: 24 }}>{n.content || 'This note has no content yet.'}</Text>
      </Card>
      <View style={{ gap: 10, marginTop: 20 }}>
        <Button title="Edit note" variant="secondary" icon="Pencil" onPress={() => router.push({ pathname: '/notes/form', params: { id: String(nid) } })} />
        <Button
          title="Delete note" variant="danger" icon="Trash2"
          onPress={() => confirmAction({ title: 'Delete note?', message: `"${n.title}" will be permanently removed.`, confirmLabel: 'Delete', destructive: true, onConfirm: async () => { await deleteNote(nid); router.back(); } })}
        />
      </View>
    </Screen>
  );
}
