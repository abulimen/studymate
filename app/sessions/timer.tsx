import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Icon, Row, Text } from '@/components/common/ui';
import { ProgressRing } from '@/components/charts/charts';
import { CourseSelect, TextField } from '@/components/forms/fields';
import { useApp } from '@/contexts/AppContext';
import { phaseLabel, useTimer } from '@/contexts/TimerContext';
import { formatClock, formatDuration } from '@/utils/date';
import { confirmAction, showError, showInfo } from '@/utils/feedback';
import type { PomodoroSettings } from '@/types';

const SETTING_ROWS: { key: keyof PomodoroSettings; label: string; min: number; max: number; unit: string }[] = [
  { key: 'focus', label: 'Focus session', min: 1, max: 120, unit: 'min' },
  { key: 'short', label: 'Short break', min: 1, max: 30, unit: 'min' },
  { key: 'long', label: 'Long break', min: 1, max: 60, unit: 'min' },
  { key: 'longEvery', label: 'Long break after', min: 2, max: 8, unit: 'sessions' },
];

export default function FocusTimer() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors, prefs, updatePrefs } = useApp();
  const t = useTimer();
  const [showSettings, setShowSettings] = useState(false);

  const s = t.state;
  const isFocus = s.phase === 'focus';
  const tint = isFocus ? colors.primary : colors.success;
  const started = s.running || s.elapsedMs > 0 || s.focusMsDone > 0;
  const ringSize = Math.min(250, Math.max(190, width - 84));

  const step = (key: keyof PomodoroSettings, delta: number, min: number, max: number) => {
    const v = Math.max(min, Math.min(max, prefs.pomodoro[key] + delta));
    updatePrefs({ pomodoro: { ...prefs.pomodoro, [key]: v } });
  };

  const confirmReset = () => {
    if (!started) return;
    confirmAction({
      title: 'Reset focus timer?',
      message: 'This clears your current timer and unsaved focus minutes.',
      confirmLabel: 'Reset',
      destructive: true,
      onConfirm: t.reset,
    });
  };

  const finish = async () => {
    try {
      const r = await t.finish();
      if (!r.saved) return showInfo('Not saved yet', r.reason);
      showInfo('Session saved', `You focused for ${formatDuration(r.minutes)}.`);
      router.back();
    } catch (e) {
      showError(e);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Focus Timer' }} />
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Badge label={phaseLabel[s.phase]} color={tint} />
        <View style={{ marginTop: 16 }}>
          <ProgressRing progress={t.progress} size={ringSize} thickness={13} color={tint}>
            <Text
              maxFontSizeMultiplier={1.1}
              style={{
                fontSize: ringSize < 220 ? 44 : 52,
                lineHeight: ringSize < 220 ? 52 : 60,
                fontWeight: '800',
                fontVariant: ['tabular-nums'],
                includeFontPadding: false,
              }}
            >
              {formatClock(t.remainingSec)}
            </Text>
            <Text muted style={{ marginTop: 2 }}>{s.running ? 'Stay focused' : started ? 'Paused' : 'Ready'}</Text>
          </ProgressRing>
        </View>

        <Row gap={14} style={{ marginTop: 22 }}>
          <Pressable
            onPress={confirmReset}
            disabled={!started}
            accessibilityRole="button"
            accessibilityLabel="Reset timer"
            style={{
              width: 52, height: 52, borderRadius: 26, backgroundColor: colors.inputBg,
              alignItems: 'center', justifyContent: 'center', opacity: started ? 1 : 0.4,
            }}
          >
            <Icon name="RotateCcw" size={21} />
          </Pressable>
          <Pressable
            onPress={s.running ? t.pause : t.start}
            accessibilityRole="button"
            accessibilityLabel={s.running ? 'Pause timer' : 'Start timer'}
            style={{ width: 78, height: 78, borderRadius: 39, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={s.running ? 'Pause' : 'Play'} size={32} color={isFocus ? colors.onPrimary : '#fff'} />
          </Pressable>
          <Pressable
            onPress={t.skip}
            accessibilityRole="button"
            accessibilityLabel="Skip to next phase"
            style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="SkipForward" size={21} />
          </Pressable>
        </Row>

        <Row wrap gap={8} style={{ marginTop: 20, justifyContent: 'center' }}>
          {Array.from({ length: prefs.pomodoro.longEvery }, (_, i) => (
            <View
              key={i}
              style={{
                width: 11, height: 11, borderRadius: 6,
                backgroundColor: i < s.completedFocus % prefs.pomodoro.longEvery || (s.completedFocus > 0 && s.completedFocus % prefs.pomodoro.longEvery === 0 && s.phase === 'long') ? colors.primary : colors.border,
              }}
            />
          ))}
          <Text variant="caption" muted> {s.completedFocus} focus session{s.completedFocus === 1 ? '' : 's'} done</Text>
        </Row>
      </View>

      <Card style={{ marginTop: 22 }}>
        <Text variant="heading" style={{ marginBottom: 12 }}>{s.sessionId ? 'Linked study session' : 'What are you studying?'}</Text>
        {s.sessionId ? (
          <>
            <Text variant="label" style={{ fontSize: 15 }}>{s.title}</Text>
            <Text variant="caption" muted style={{ marginTop: 4 }}>Time focused is saved to this session when you finish.</Text>
            {!s.running ? (
              <Button title="Unlink session" variant="ghost" small onPress={() => t.bindSession({ sessionId: null, courseId: s.courseId ?? 0, title: s.title })} style={{ marginTop: 8, alignSelf: 'flex-start' }} />
            ) : null}
          </>
        ) : (
          <>
            <CourseSelect value={s.courseId} onChange={(id) => t.setDetails({ courseId: id })} />
            <TextField label="Topic (optional)" value={s.title} onChangeText={(v) => t.setDetails({ title: v })} placeholder="e.g. Chapter 4 practice" />
          </>
        )}
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text muted>Focused so far</Text>
          <Text variant="heading">{formatDuration(t.focusMinutes)}</Text>
        </Row>
        <Button title="Finish & save session" icon="CircleCheck" onPress={finish} disabled={!started} style={{ marginTop: 14 }} />
        {started ? <Button title="Discard" variant="ghost" onPress={confirmReset} style={{ marginTop: 6 }} /> : null}
      </Card>

      <Button
        title={showSettings ? 'Hide Pomodoro settings' : 'Pomodoro settings'}
        icon="Settings"
        variant="ghost"
        onPress={() => setShowSettings((v) => !v)}
        style={{ marginTop: 12 }}
      />

      {showSettings ? (
        <Card style={{ marginTop: 6, gap: 6 }}>
          {SETTING_ROWS.map((r) => (
            <Row key={r.key} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
              <Text style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{r.label}</Text>
              <Row gap={8} style={{ flexShrink: 0 }}>
                <Pressable
                  onPress={() => step(r.key, -1, r.min, r.max)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease ${r.label}`}
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text variant="heading">−</Text>
                </Pressable>
                <Text variant="label" style={{ minWidth: 62, textAlign: 'center' }} numberOfLines={1}>
                  {prefs.pomodoro[r.key]} {r.unit}
                </Text>
                <Pressable
                  onPress={() => step(r.key, 1, r.min, r.max)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Increase ${r.label}`}
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text variant="heading">+</Text>
                </Pressable>
              </Row>
            </Row>
          ))}
          <Text variant="caption" muted style={{ marginTop: 6 }}>
            Time is calculated from timestamps, so the timer stays accurate in the background.
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
