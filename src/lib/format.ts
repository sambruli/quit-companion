import { fmt, type Locale } from '../i18n';
import { MS_DAY, MS_HOUR, MS_MIN } from './dates';

export function duration(ms: number, L: Locale): string {
  if (ms < MS_DAY) return fmt(L.progress.durationHours, { h: Math.floor(ms / MS_HOUR), m: Math.floor((ms % MS_HOUR) / MS_MIN) });
  return fmt(L.progress.duration, { d: Math.floor(ms / MS_DAY), h: Math.floor((ms % MS_DAY) / MS_HOUR) });
}

export function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
