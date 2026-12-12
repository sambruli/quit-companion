import type { LogEvent, Profile, Settings } from './types';
import { calendarDaysBetween, fromISODate, startOfDay, toISODate, MS_DAY } from './dates';

export interface Stats {
  beforeQuit: boolean;
  daysUntilQuit: number;
  /** ms since the quit date started (0 before). */
  elapsedMs: number;
  /** Complete calendar days since quit day on which no slip was logged. A slip never zeroes this. */
  smokeFreeDays: number;
  /** ms since the later of quit-date start and the most recent slip. */
  currentRunMs: number;
  cigsSmoked: number;
  cigsNotSmoked: number;
  moneySaved: number | null;
}

export function computeStats(profile: Profile, events: LogEvent[], now: Date): Stats {
  const quitStart = fromISODate(profile.quitDate);
  const beforeQuit = now.getTime() < quitStart.getTime();
  const elapsedMs = Math.max(0, now.getTime() - quitStart.getTime());
  const slips = events.filter((e) => e.type === 'slip' && e.timestamp >= quitStart.getTime());

  const completeDays = beforeQuit ? 0 : calendarDaysBetween(quitStart, now);
  const todayStart = startOfDay(now).getTime();
  const slipDays = new Set(slips.filter((s) => s.timestamp < todayStart).map((s) => toISODate(new Date(s.timestamp))));
  const smokeFreeDays = Math.max(0, completeDays - slipDays.size);

  const lastSlip = slips.reduce((m, s) => Math.max(m, s.timestamp), 0);
  const runStart = Math.max(quitStart.getTime(), lastSlip);
  const currentRunMs = beforeQuit ? 0 : Math.max(0, now.getTime() - runStart);

  const cigsSmoked = slips.reduce((n, s) => n + (s.count ?? 1), 0);
  const cigsNotSmoked = profile.cigsPerDay ? Math.max(0, (profile.cigsPerDay * elapsedMs) / MS_DAY - cigsSmoked) : 0;
  const moneySaved =
    profile.cigsPerDay && profile.packPrice && profile.cigsPerPack
      ? (cigsNotSmoked * profile.packPrice) / profile.cigsPerPack
      : null;

  return {
    beforeQuit,
    daysUntilQuit: beforeQuit ? calendarDaysBetween(now, quitStart) : 0,
    elapsedMs,
    smokeFreeDays,
    currentRunMs,
    cigsSmoked,
    cigsNotSmoked,
    moneySaved,
  };
}

/** 3+ slips in the last 7 days, and the suggestion has never been shown. Shown once, ever. */
export function shouldSuggestHelp(events: LogEvent[], settings: Settings, now: Date): boolean {
  if (settings.slipHelpShownAt) return false;
  const since = now.getTime() - 7 * MS_DAY;
  return events.filter((e) => e.type === 'slip' && e.timestamp >= since).length >= 3;
}

export const HIGH_DEPENDENCE = (p: Profile | null) => p?.timeToFirstCig === 'le5' || p?.timeToFirstCig === '6to30';

/** Health milestones, measured from quit day. Wording lives in the locale files; source: WHO (2020). */
export const MILESTONES = [
  { key: 'm20min', ms: 20 * 60_000 },
  { key: 'm12h', ms: 12 * 3_600_000 },
  { key: 'm2w', ms: 14 * MS_DAY },
  { key: 'm1m', ms: 30 * MS_DAY },
  { key: 'm1y', ms: 365 * MS_DAY },
  { key: 'm5y', ms: 5 * 365 * MS_DAY },
  { key: 'm10y', ms: 10 * 365 * MS_DAY },
] as const;
export type MilestoneKey = (typeof MILESTONES)[number]['key'];
