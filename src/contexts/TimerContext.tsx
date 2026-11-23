import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useApp } from './AppContext';
import {
  TimerState, advancePhase, elapsedNow, initialTimer, loadTimer, phaseLabel, phaseMinutes,
  remainingMs, saveTimer, totalFocusMs,
} from '@/services/timer.service';
import { cancelById, scheduleTimerEnd } from '@/services/notification.service';
import { completeStudySession, logCompletedFocus, startStudySession } from '@/services/study.service';

interface TimerApi {
  state: TimerState;
  /** Current epoch ms (re-rendered while running). */
  now: number;
  remainingSec: number;
  progress: number;
  focusMinutes: number;
  start: () => void;
  pause: () => void;
  skip: () => void;
  reset: () => void;
  bindSession: (s: { sessionId: number | null; courseId: number; title: string; plannedMinutes?: number }) => void;
  setDetails: (p: { courseId?: number | null; title?: string }) => void;
  /** Saves the focused time (to the linked session, or a new completed one) and resets the timer. */
  finish: () => Promise<{ saved: boolean; minutes: number; reason?: string }>;
}

const Ctx = createContext<TimerApi | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { prefs, ready } = useApp();
  const pomodoro = prefs.pomodoro;
  const [state, setState] = useState<TimerState>(() => initialTimer(pomodoro));
  const [now, setNow] = useState(Date.now());
  const ref = useRef(state);
  const hydrated = useRef(false);

  const commit = useCallback((next: TimerState) => {
    ref.current = next;
    setState(next);
    if (hydrated.current) saveTimer(next);
  }, []);

  // Restore persisted timer after the app is (re)opened — timestamps keep it accurate.
  useEffect(() => {
    if (!ready || hydrated.current) return;
    loadTimer().then((saved) => {
      hydrated.current = true;
      if (saved) commit(saved);
      setNow(Date.now());
    });
  }, [ready, commit]);

  // Apply changed durations when the timer is idle.
  useEffect(() => {
    const s = ref.current;
    if (!s.running && s.elapsedMs === 0) {
      const target = phaseMinutes(s.phase, pomodoro) * 60000;
      if (target !== s.targetMs) commit({ ...s, targetMs: target });
    }
  }, [pomodoro, commit]);

  const checkCompletion = useCallback(() => {
    const t = Date.now();
    setNow(t);
    const s = ref.current;
    if (s.running && remainingMs(s, t) <= 0) {
      cancelById(s.notificationId);
      commit(advancePhase(s, pomodoro, t, true));
    }
  }, [commit, pomodoro]);

  useEffect(() => {
    if (!state.running) return;
    const id = setInterval(checkCompletion, 500);
    return () => clearInterval(id);
  }, [state.running, checkCompletion]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') checkCompletion();
    });
    return () => sub.remove();
  }, [checkCompletion]);

  const start = useCallback(() => {
    const s = ref.current;
    if (s.running) return;
    const t = Date.now();
    const remaining = s.targetMs - s.elapsedMs;
    commit({ ...s, running: true, startedAt: t, runStartedAt: s.runStartedAt ?? t });
    setNow(t);
    if (s.sessionId && s.phase === 'focus') startStudySession(s.sessionId).catch(() => {});
    // Announce the end of the phase even if the app is backgrounded.
    scheduleTimerEnd(
      remaining / 1000,
      s.phase === 'focus' ? 'Focus session complete 🎉' : 'Break is over',
      s.phase === 'focus' ? 'Time for a break.' : 'Ready to focus again?'
    ).then((id) => {
      if (id) {
        if (ref.current.running) commit({ ...ref.current, notificationId: id });
        else cancelById(id);
      }
    });
  }, [commit]);

  const pause = useCallback(() => {
    const s = ref.current;
    if (!s.running) return;
    const t = Date.now();
    cancelById(s.notificationId);
    commit({ ...s, running: false, startedAt: null, elapsedMs: elapsedNow(s, t), notificationId: null });
    setNow(t);
  }, [commit]);

  const skip = useCallback(() => {
    const s = ref.current;
    cancelById(s.notificationId);
    commit(advancePhase(s, pomodoro, Date.now(), false));
  }, [commit, pomodoro]);

  const reset = useCallback(() => {
    cancelById(ref.current.notificationId);
    commit(initialTimer(pomodoro));
  }, [commit, pomodoro]);

  const bindSession = useCallback<TimerApi['bindSession']>(
    (b) => {
      const s = ref.current;
      if (s.sessionId === b.sessionId && s.running) return;
      commit({ ...s, sessionId: b.sessionId, courseId: b.courseId, title: b.title });
    },
    [commit]
  );

  const setDetails = useCallback<TimerApi['setDetails']>(
    (p) => {
      const s = ref.current;
      commit({
        ...s,
        courseId: p.courseId !== undefined ? p.courseId : s.courseId,
        title: p.title !== undefined ? p.title : s.title,
      });
    },
    [commit]
  );

  const finish = useCallback<TimerApi['finish']>(async () => {
    const s = ref.current;
    const t = Date.now();
    const minutes = Math.round(totalFocusMs(s, t) / 60000);
    if (s.running) {
      cancelById(s.notificationId);
    }
    if (s.sessionId) {
      await completeStudySession(s.sessionId, minutes);
    } else {
      if (minutes < 1) return { saved: false, minutes, reason: 'Focus for at least a minute before saving a session.' };
      if (!s.courseId) return { saved: false, minutes, reason: 'Choose a course so the session can be saved.' };
      await logCompletedFocus({
        course_id: s.courseId,
        title: s.title,
        startedAt: new Date(s.runStartedAt ?? t - minutes * 60000),
        minutes,
        planned: Math.round(s.targetMs / 60000) || pomodoro.focus,
      });
    }
    commit(initialTimer(pomodoro));
    return { saved: true, minutes };
  }, [commit, pomodoro]);

  const value = useMemo<TimerApi>(
    () => ({
      state,
      now,
      remainingSec: Math.ceil(remainingMs(state, now) / 1000),
      progress: state.targetMs ? Math.min(1, elapsedNow(state, now) / state.targetMs) : 0,
      focusMinutes: Math.round(totalFocusMs(state, now) / 60000),
      start, pause, skip, reset, bindSession, setDetails, finish,
    }),
    [state, now, start, pause, skip, reset, bindSession, setDetails, finish]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTimer(): TimerApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTimer must be used inside <TimerProvider>');
  return v;
}

export { phaseLabel };
