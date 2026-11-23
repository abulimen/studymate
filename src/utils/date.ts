/** Date & time helpers. All "key" strings are local calendar dates: YYYY-MM-DD. */

const pad = (n: number) => String(n).padStart(2, '0');

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toTimeString(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Combine a local date key and "HH:mm" into a Date. */
export function combine(dateKey: string, time: string): Date {
  const d = parseDateKey(dateKey);
  const [h, m] = (time || '00:00').split(':').map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function timeToDate(t: string, base: Date = new Date()): Date {
  const d = new Date(base);
  const [h, m] = t.split(':').map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: Date, to: Date): number {
  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime();
  return Math.round((b - a) / 86400000);
}

export function isSameDay(a: Date, b: Date): boolean {
  return toDateKey(a) === toDateKey(b);
}

export function formatTime(t: string | null | undefined): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

function asDate(input: string | Date): Date {
  if (typeof input !== 'string') return input;
  return input.length === 10 ? parseDateKey(input) : new Date(input);
}

export function formatDate(input: string | Date): string {
  const d = asDate(input);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(input: string | Date): string {
  const d = asDate(input);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${formatShortDate(d)}, ${formatTime(toTimeString(d))}`;
}

export function formatDuration(minutes: number | null | undefined): string {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function formatHours(minutes: number): string {
  return (minutes / 60).toFixed(1);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** Human readable "due in …" text for a deadline. */
export function dueLabel(iso: string, now: Date = new Date()): string {
  const due = new Date(iso);
  const mins = Math.round((due.getTime() - now.getTime()) / 60000);
  if (mins < 0) {
    const a = Math.abs(mins);
    if (a < 60) return `Overdue by ${a}m`;
    if (a < 1440) return `Overdue by ${Math.floor(a / 60)}h`;
    return `Overdue by ${Math.floor(a / 1440)}d`;
  }
  if (mins < 60) return `Due in ${mins}m`;
  if (mins < 1440) return `Due in ${Math.floor(mins / 60)}h`;
  const days = daysBetween(now, due);
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
