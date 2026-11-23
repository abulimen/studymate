import { useEffect, useState } from 'react';

/** Re-renders every `intervalMs` so "due in…" / "ongoing" labels stay fresh. */
export function useNow(intervalMs = 30000): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
