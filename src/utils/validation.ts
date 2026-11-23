import { timeToMinutes } from './date';

export type Errors = Record<string, string>;

export const isEmpty = (v: string | null | undefined) => !v || v.trim().length === 0;

export function validateTimeRange(start: string, end: string): string | null {
  if (timeToMinutes(end) <= timeToMinutes(start)) return 'End time must be later than start time.';
  return null;
}

export function parsePositiveInt(v: string): number | null {
  const n = Number(v.trim());
  if (!v.trim() || !Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

export const hasErrors = (e: Errors) => Object.keys(e).length > 0;
