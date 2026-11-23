import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import * as notifRepo from '@/repositories/notification.repository';
import { loadPrefs } from './preferences.service';
import { combine, timeToMinutes } from '@/utils/date';
import type { Assignment, Examination, Lecture, StudySession } from '@/types';

/**
 * Local notification scheduling. Delivery time is controlled by the OS and is best-effort;
 * every call fails soft so a denied permission never breaks the app.
 */
const CHANNEL_ID = 'studymate-reminders';
const supported = Platform.OS !== 'web';

export async function configureNotifications(): Promise<void> {
  if (!supported) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
  } catch {}
}

export async function hasPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted;
  } catch {
    return false;
  }
}

export async function requestPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

async function schedule(
  refType: string,
  refId: number,
  kind: string,
  when: Date,
  title: string,
  body: string
): Promise<void> {
  if (when.getTime() <= Date.now() + 5000) return; // never schedule in the past
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL_ID },
    });
    await notifRepo.addRecord({
      reference_type: refType,
      reference_id: refId,
      notification_type: kind,
      scheduled_at: when.toISOString(),
      notification_identifier: id,
    });
  } catch {}
}

/** Cancels and forgets every notification linked to a record. */
export async function cancelFor(refType: string, refId: number): Promise<void> {
  try {
    const recs = await notifRepo.getRecordsFor(refType, refId);
    for (const r of recs) {
      try {
        if (supported) await Notifications.cancelScheduledNotificationAsync(r.notification_identifier);
      } catch {}
    }
    await notifRepo.deleteRecordsFor(refType, refId);
  } catch {}
}

export async function cancelEverything(): Promise<void> {
  try {
    if (supported) await Notifications.cancelAllScheduledNotificationsAsync();
    await notifRepo.deleteAllRecords();
  } catch {}
}

async function allowed(kind: 'assignments' | 'exams' | 'lectures' | 'study'): Promise<boolean> {
  if (!supported) return false;
  const p = await loadPrefs();
  if (!p.notifications.enabled || !p.notifications[kind]) return false;
  return hasPermission();
}

const minutesBefore = (d: Date, m: number) => new Date(d.getTime() - m * 60000);

/** (Re)schedules assignment reminders: 24h and 1h before the deadline. Completed assignments get none. */
export async function scheduleAssignment(a: Assignment): Promise<void> {
  await cancelFor('assignment', a.id);
  if (a.status === 'completed' || !(await allowed('assignments'))) return;
  const due = new Date(a.deadline);
  const label = `${a.course_code}: ${a.title}`;
  await schedule('assignment', a.id, 'due_24h', minutesBefore(due, 1440), 'Assignment due tomorrow', label);
  await schedule('assignment', a.id, 'due_1h', minutesBefore(due, 60), 'Assignment due in 1 hour', label);
}

export async function scheduleExamination(e: Examination): Promise<void> {
  await cancelFor('examination', e.id);
  if (!(await allowed('exams'))) return;
  const start = combine(e.exam_date, e.start_time);
  const label = `${e.course_code}: ${e.title}${e.venue ? ' · ' + e.venue : ''}`;
  await schedule('examination', e.id, 'exam_1d', minutesBefore(start, 1440), 'Exam tomorrow', label);
  await schedule('examination', e.id, 'exam_2h', minutesBefore(start, 120), 'Exam in 2 hours', label);
}

/** Weekly repeating reminder 15 minutes before a lecture starts. */
export async function scheduleLecture(l: Lecture): Promise<void> {
  await cancelFor('timetable', l.id);
  if (!(await allowed('lectures'))) return;
  let weekday = l.day_of_week + 1; // expo: 1 = Sunday … 7 = Saturday
  let mins = timeToMinutes(l.start_time) - 15;
  if (mins < 0) {
    mins += 1440;
    weekday = weekday === 1 ? 7 : weekday - 1;
  }
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${l.course_code} starts in 15 minutes`,
        body: `${l.course_title}${l.venue ? ' · ' + l.venue : ''}`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour: Math.floor(mins / 60),
        minute: mins % 60,
        channelId: CHANNEL_ID,
      },
    });
    await notifRepo.addRecord({
      reference_type: 'timetable',
      reference_id: l.id,
      notification_type: 'lecture_weekly',
      scheduled_at: null,
      notification_identifier: id,
    });
  } catch {}
}

export async function scheduleStudySession(s: StudySession): Promise<void> {
  await cancelFor('study_session', s.id);
  if (s.status !== 'scheduled' || !(await allowed('study'))) return;
  await schedule(
    'study_session', s.id, 'session_start',
    new Date(s.scheduled_start),
    'Time to study',
    `${s.course_code}: ${s.title}`
  );
}

/** One-off notification used by the focus timer so phase ends are announced while backgrounded. */
export async function scheduleTimerEnd(seconds: number, title: string, body: string): Promise<string | null> {
  if (!supported || seconds < 1) return null;
  try {
    if (!(await hasPermission())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelById(id: string | null): Promise<void> {
  if (!id || !supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {}
}
