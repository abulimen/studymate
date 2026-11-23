import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, EmptyState, Fab, Icon, Row, Segmented, Text } from '@/components/common/ui';
import { AssignmentCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { getAssignments, setStatus } from '@/services/assignment.service';
import { radius } from '@/constants/theme';
import { showError } from '@/utils/feedback';
import type { Assignment } from '@/types';

type Filter = 'pending' | 'overdue' | 'completed' | 'all';
const PAGE = 15;

export default function Tasks() {
  const router = useRouter();
  const { colors } = useTheme();
  useNow(60000);
  const [filter, setFilter] = useState<Filter>('pending');
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const { data: all, loading } = useData<Assignment[]>(() => getAssignments(), []);

  const counts = {
    all: all.length,
    pending: all.filter((a) => a.display_status !== 'completed').length,
    completed: all.filter((a) => a.display_status === 'completed').length,
    overdue: all.filter((a) => a.display_status === 'overdue').length,
  };

  const q = query.trim().toLowerCase();
  const filtered = all
    .filter((a) =>
      filter === 'all' ? true : filter === 'pending' ? a.display_status !== 'completed' : a.display_status === filter
    )
    .filter((a) => (!q ? true : a.title.toLowerCase().includes(q) || a.course_code.toLowerCase().includes(q)))
    .sort((a, b) =>
      filter === 'completed'
        ? (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
        : asc ? a.deadline.localeCompare(b.deadline) : b.deadline.localeCompare(a.deadline)
    );

  const toggle = (a: Assignment) =>
    setStatus(a.id, a.display_status === 'completed' ? 'not_started' : 'completed').catch(showError);

  const emptyText: Record<Filter, [string, string]> = {
    all: ['No assignments yet', 'Add your first assignment to start tracking deadlines.'],
    pending: ['Nothing pending', 'You have no unfinished assignments.'],
    completed: ['Nothing completed yet', 'Completed assignments will appear here.'],
    overdue: ['No overdue work', 'Great, you are on top of your deadlines.'],
  };

  return (
    <Screen
      tab
      title="Tasks"
      subtitle="Assignments & deadlines"
      right={
        <Button
          title="Exams"
          icon="GraduationCap"
          small
          variant="secondary"
          onPress={() => router.push('/examinations')}
        />
      }
      fab={<Fab onPress={() => router.push('/assignments/form')} label="Task" />}
    >
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card,
        borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 46, marginBottom: 12,
      }}>
        <Icon name="Search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search tasks or course code..."
          placeholderTextColor={colors.muted}
          style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 10 }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search">
            <Icon name="X" size={17} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <Segmented
        value={filter}
        onChange={(f) => { setFilter(f); setShown(PAGE); }}
        options={[
          { value: 'pending', label: `Pending (${counts.pending})` },
          { value: 'overdue', label: `Overdue (${counts.overdue})` },
          { value: 'completed', label: 'Done' },
          { value: 'all', label: 'All' },
        ]}
      />

      <Row style={{ justifyContent: 'space-between', marginTop: 12, marginBottom: 10 }}>
        <Text variant="caption" muted>
          {filtered.length} {filtered.length === 1 ? 'task' : 'tasks'}
        </Text>
        {filter !== 'completed' ? (
          <Pressable
            onPress={() => setAsc(!asc)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Toggle deadline sort order"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32 }}
          >
            <Icon name="ArrowUpDown" size={14} color={colors.primary} />
            <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
              {asc ? 'Earliest first' : 'Latest first'}
            </Text>
          </Pressable>
        ) : null}
      </Row>

      {loading && all.length === 0 ? (
        <Text muted>Loading tasks...</Text>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="ClipboardList"
          title={q ? 'No matching tasks' : emptyText[filter][0]}
          message={q ? 'Try a different keyword or clear the search.' : emptyText[filter][1]}
          actionLabel={!q && (filter === 'all' || filter === 'pending') ? 'Add assignment' : undefined}
          onAction={() => router.push('/assignments/form')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {filtered.slice(0, shown).map((a) => (
            <AssignmentCard key={a.id} a={a} onPress={() => router.push(`/assignments/${a.id}`)} onToggle={() => toggle(a)} />
          ))}
          {filtered.length > shown ? (
            <Button title={`Show more (${filtered.length - shown})`} variant="secondary" onPress={() => setShown(shown + PAGE)} />
          ) : null}
        </View>
      )}
    </Screen>
  );
}
