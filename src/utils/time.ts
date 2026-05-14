import type { Timestamp } from 'firebase/firestore';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

export function formatRelativeShort(ts?: Timestamp | null): string {
  if (!ts) return '';
  const ms = ts.toMillis();
  const diff = Date.now() - ms;
  if (diff < MINUTE) return 'now';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`;
  if (diff < WEEK) return `${Math.floor(diff / DAY)}d`;
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatTimeOfDay(ts?: Timestamp | null): string {
  if (!ts) return '';
  const d = new Date(ts.toMillis());
  const h = d.getHours();
  const m = d.getMinutes();
  const hh = ((h + 11) % 12) + 1;
  const mm = m < 10 ? `0${m}` : `${m}`;
  return `${hh}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}
