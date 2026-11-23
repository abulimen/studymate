import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_PREFS } from '@/constants';
import { Colors, darkColors, lightColors } from '@/constants/theme';
import { initDatabase, subscribeToChanges } from '@/database';
import { getProfile, saveProfile as saveProfileRow } from '@/repositories/user.repository';
import { loadPrefs, savePrefs } from '@/services/preferences.service';
import { configureNotifications } from '@/services/notification.service';
import { rescheduleAll } from '@/services/reminders.service';
import type { Prefs, UserProfile } from '@/types';

interface AppContextValue {
  ready: boolean;
  error: string | null;
  prefs: Prefs;
  profile: UserProfile | null;
  /** Increments whenever any record changes; screens use it to refresh. */
  dataVersion: number;
  colors: Colors;
  isDark: boolean;
  updatePrefs: (patch: Partial<Prefs>) => Promise<void>;
  saveProfile: (p: Pick<UserProfile, 'full_name' | 'institution' | 'department' | 'academic_level'>) => Promise<void>;
  /** Reloads preferences/profile from storage (after a data reset or restore). */
  reload: () => Promise<void>;
}

const Ctx = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  const reload = useCallback(async () => {
    const [p, u] = await Promise.all([loadPrefs(), getProfile()]);
    setPrefs(p);
    setProfile(u);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        await configureNotifications();
        await reload();
        setReady(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to open the local database.');
      }
    })();
  }, [reload]);

  useEffect(
    () =>
      subscribeToChanges(() => {
        setDataVersion((v) => v + 1);
        getProfile().then(setProfile).catch(() => {});
      }),
    []
  );

  const updatePrefs = useCallback(
    async (patch: Partial<Prefs>) => {
      const next = { ...prefs, ...patch };
      setPrefs(next);
      await savePrefs(next);
      if (patch.notifications) await rescheduleAll();
    },
    [prefs]
  );

  const saveProfile = useCallback<AppContextValue['saveProfile']>(async (p) => {
    await saveProfileRow(p);
    setProfile(await getProfile());
  }, []);

  const isDark = prefs.theme === 'system' ? scheme === 'dark' : prefs.theme === 'dark';

  const value = useMemo<AppContextValue>(
    () => ({
      ready, error, prefs, profile, dataVersion,
      colors: isDark ? darkColors : lightColors,
      isDark, updatePrefs, saveProfile, reload,
    }),
    [ready, error, prefs, profile, dataVersion, isDark, updatePrefs, saveProfile, reload]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}

export const useTheme = () => {
  const { colors, isDark } = useApp();
  return { colors, isDark };
};
