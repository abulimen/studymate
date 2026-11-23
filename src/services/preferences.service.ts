import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PREFS } from '@/constants';
import type { Prefs } from '@/types';

/** Simple key/value preferences live in AsyncStorage. Structured academic data lives in SQLite. */
const KEY = 'studymate.prefs.v1';

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      notifications: { ...DEFAULT_PREFS.notifications, ...(parsed.notifications ?? {}) },
      pomodoro: { ...DEFAULT_PREFS.pomodoro, ...(parsed.pomodoro ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(p: Prefs): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
}

export async function clearAllStorage(): Promise<void> {
  await AsyncStorage.clear();
}
