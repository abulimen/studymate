import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PomodoroSettings } from '@/types';

/**
 * Pure, timestamp-based timer maths.
 *
 * The timer never counts ticks. Elapsed time = (time accumulated while paused) + (Date.now() - startedAt),
 * so JS timers being throttled or the app being backgrounded can never corrupt the recorded duration.
 */
export type Phase = 'focus' | 'short' | 'long';

export interface TimerState {
  phase: Phase;
  running: boolean;
  /** Epoch ms when the current run segment started (null while paused). */
  startedAt: number | null;
  /** Milliseconds already accumulated in this phase before the current run segment. */
  elapsedMs: number;
  targetMs: number;
  completedFocus: number;
  /** Focus milliseconds banked from phases that have already finished (current focus phase excluded). */
  focusMsDone: number;
  sessionId: number | null;
  courseId: number | null;
  title: string;
  /** When the first focus segment started — used as scheduled_start for free-form sessions. */
  runStartedAt: number | null;
  notificationId: string | null;
}

export const phaseMinutes = (phase: Phase, s: PomodoroSettings): number =>
  phase === 'focus' ? s.focus : phase === 'short' ? s.short : s.long;

export const phaseLabel: Record<Phase, string> = {
  focus: 'Focus',
  short: 'Short Break',
  long: 'Long Break',
};

export function initialTimer(s: PomodoroSettings): TimerState {
  return {
    phase: 'focus',
    running: false,
    startedAt: null,
    elapsedMs: 0,
    targetMs: s.focus * 60000,
    completedFocus: 0,
    focusMsDone: 0,
    sessionId: null,
    courseId: null,
    title: '',
    runStartedAt: null,
    notificationId: null,
  };
}

export const elapsedNow = (t: TimerState, now: number): number =>
  t.elapsedMs + (t.running && t.startedAt ? Math.max(0, now - t.startedAt) : 0);

export const remainingMs = (t: TimerState, now: number): number => Math.max(0, t.targetMs - elapsedNow(t, now));

/** Total focused milliseconds so far (finished phases + the current focus phase, capped at its target). */
export const totalFocusMs = (t: TimerState, now: number): number =>
  t.focusMsDone + (t.phase === 'focus' ? Math.min(elapsedNow(t, now), t.targetMs) : 0);

/** Moves to the next phase (paused, ready to start). `completed` = the phase ran to its end naturally. */
export function advancePhase(t: TimerState, s: PomodoroSettings, now: number, completed: boolean): TimerState {
  const elapsed = Math.min(elapsedNow(t, now), t.targetMs);
  const focusMsDone = t.focusMsDone + (t.phase === 'focus' ? elapsed : 0);
  const completedFocus = t.completedFocus + (t.phase === 'focus' && completed ? 1 : 0);
  let phase: Phase = 'focus';
  if (t.phase === 'focus') {
    phase = completed && completedFocus % Math.max(1, s.longEvery) === 0 ? 'long' : 'short';
  }
  return {
    ...t,
    phase,
    running: false,
    startedAt: null,
    elapsedMs: 0,
    targetMs: phaseMinutes(phase, s) * 60000,
    completedFocus,
    focusMsDone,
    notificationId: null,
  };
}

const KEY = 'studymate.timer.v1';

export async function loadTimer(): Promise<TimerState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TimerState) : null;
  } catch {
    return null;
  }
}

export async function saveTimer(t: TimerState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(t));
  } catch {}
}
