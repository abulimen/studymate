import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useApp } from '@/contexts/AppContext';

/**
 * Loads data from the local database whenever the screen gains focus
 * or any record in the app changes (dataVersion). Keeps statistics in sync.
 */
export function useData<T>(fetcher: () => Promise<T>, initial: T, deps: unknown[] = []) {
  const { dataVersion } = useApp();
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await fetchRef.current());
    } catch (e) {
      console.warn('Failed to load data', e);
      setError(e instanceof Error ? e.message : 'Unable to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load(); }, [load, dataVersion, ...deps]));

  return { data, loading, error, reload: load };
}
