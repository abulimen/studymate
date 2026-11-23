import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Button, Card, EmptyState, IconButton, Row, Text } from '@/components/common/ui';
import { SessionCard } from '@/components/cards/cards';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { getSessionsBetween } from '@/repositories/study.repository';
import { DAY_SHORT } from '@/constants';
import { addDays, formatDate, startOfDay, toDateKey } from '@/utils/date';
import type { StudySession } from '@/types';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Month calendar showing days with study sessions; tap a day to see (and add) sessions. */
export default function StudyCalendar() {
  const router = useRouter();
  const { colors } = useTheme();
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return startOfDay(d); });
  const [selected, setSelected] = useState(toDateKey(new Date()));

  const gridStart = useMemo(() => { const d = new Date(cursor); d.setDate(1 - d.getDay()); return d; }, [cursor]);
  const { data: sessions } = useData<StudySession[]>(
    () => getSessionsBetween(gridStart.toISOString(), addDays(gridStart, 42).toISOString()), [], [gridStart.getTime()]
  );
  const byDay = useMemo(() => {
    const m = new Map<string, StudySession[]>();
    sessions.forEach((s) => { const k = toDateKey(new Date(s.scheduled_start)); m.set(k, [...(m.get(k) ?? []), s]); });
    return m;
  }, [sessions]);

  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const todayKey = toDateKey(new Date());
  const daySessions = byDay.get(selected) ?? [];
  const shift = (n: number) => { const d = new Date(cursor); d.setMonth(d.getMonth() + n); setCursor(d); };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Study Calendar' }} />
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <IconButton name="ChevronLeft" onPress={() => shift(-1)} size={18} accessibilityLabel="Previous month" />
          <Text variant="heading">{MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}</Text>
          <IconButton name="ChevronRight" onPress={() => shift(1)} size={18} accessibilityLabel="Next month" />
        </Row>
        <View style={{ flexDirection: 'row' }}>
          {DAY_SHORT.map((d) => <Text key={d} variant="caption" muted style={{ flex: 1, textAlign: 'center' }}>{d[0]}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {cells.map((d) => {
            const key = toDateKey(d);
            const inMonth = d.getMonth() === cursor.getMonth();
            const isSel = key === selected;
            const n = byDay.get(key)?.length ?? 0;
            return (
              <Pressable
                key={key}
                onPress={() => setSelected(key)}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(d)}, ${n} sessions`}
                style={{ width: `${100 / 7}%`, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingVertical: 3 }}
              >
                <View style={{
                  width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: isSel ? colors.primary : 'transparent',
                  borderWidth: key === todayKey && !isSel ? 1.5 : 0, borderColor: colors.primary,
                }}>
                  <Text maxFontSizeMultiplier={1.15} variant="label" color={isSel ? colors.onPrimary : inMonth ? colors.text : colors.border}>
                    {d.getDate()}
                  </Text>
                </View>
                <View style={{ height: 5, flexDirection: 'row', gap: 2, marginTop: 2 }}>
                  {Array.from({ length: Math.min(n, 3) }).map((_, i) => <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary }} />)}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Text variant="heading" style={{ marginTop: 22, marginBottom: 10 }}>
        {selected === todayKey ? 'Today' : formatDate(new Date(selected + 'T12:00:00'))}
      </Text>
      {daySessions.length === 0 ? (
        <EmptyState
          icon="CalendarDays"
          title="No sessions this day"
          actionLabel="Schedule one"
          onAction={() => router.push({ pathname: '/sessions/form', params: { date: new Date(selected + 'T12:00:00').toISOString() } })}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {daySessions.map((s) => <SessionCard key={s.id} s={s} onPress={() => router.push(`/sessions/${s.id}`)} />)}
          <Button
            title="Add another session"
            variant="secondary"
            icon="Plus"
            onPress={() => router.push({ pathname: '/sessions/form', params: { date: new Date(selected + 'T12:00:00').toISOString() } })}
          />
        </View>
      )}
    </Screen>
  );
}
