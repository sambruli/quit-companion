import type { Profile, Settings } from './types';
import { calendarDaysBetween, fromISODate, hm, inWindow, minutesOfDay, toISODate } from './dates';

export type Phase = 'prep' | 'early' | 'later' | 'maintenance';
export interface NudgePools {
  prep: string[];
  early: string[];
  later: string[];
}

/** A nudge stays deliverable for this long after its slot time (e.g. phone was off). */
const SLOT_GRACE_MIN = 180;

export function phaseFor(quitDate: string, now: Date): { phase: Phase; day: number } {
  const day = calendarDaysBetween(fromISODate(quitDate), now);
  if (day < 0) return { phase: 'prep', day };
  if (day < 28) return { phase: 'early', day };
  if (day < 84) return { phase: 'later', day };
  return { phase: 'maintenance', day };
}

/** Slot times ("HH:MM") scheduled for the calendar day of `now`. */
export function slotsForDay(profile: Profile, settings: Settings, now: Date): { slot: 'morning' | 'hard'; time: string }[] {
  const { phase, day } = phaseFor(profile.quitDate, now);
  const morning = { slot: 'morning' as const, time: profile.morningTime };
  switch (phase) {
    case 'prep':
      return [morning];
    case 'early':
      return [morning, { slot: 'hard', time: profile.hardTime }];
    case 'later':
      // Alternating gaps of 2 and 3 days.
      return [0, 2].includes((day - 28) % 5) ? [morning] : [];
    case 'maintenance':
      return settings.nudgesAfter12Weeks && (day - 84) % 3 === 0 ? [morning] : [];
  }
}

export function isQuiet(profile: Profile, now: Date): boolean {
  return inWindow(minutesOfDay(now), hm(profile.quietHours.start), hm(profile.quietHours.end));
}

export function isPaused(settings: Settings, now: Date): boolean {
  return !!settings.nudgePausedUntil && settings.nudgePausedUntil > now.getTime();
}

/** The slot that should fire now, or null. Respects pause and quiet hours. */
export function dueSlot(profile: Profile, settings: Settings, now: Date): string | null {
  if (isPaused(settings, now) || isQuiet(profile, now)) return null;
  const m = minutesOfDay(now);
  for (const s of slotsForDay(profile, settings, now)) {
    const id = `${toISODate(now)}-${s.slot}`;
    const start = hm(s.time);
    if (m >= start && m - start < SLOT_GRACE_MIN && !settings.sentNudgeSlots.includes(id)) return id;
  }
  return null;
}

/** Pick the next message for the phase, rotating through the pool; {reason} is filled from her own reasons. */
export function pickMessage(pools: NudgePools, phase: Phase, cursor: number, reasons: string[]): string {
  const pool = phase === 'prep' ? pools.prep : phase === 'early' ? pools.early : pools.later;
  const usable = reasons.filter((r) => r.trim()).length ? pool : pool.filter((m) => !m.includes('{reason}'));
  const msg = usable[cursor % usable.length];
  const rs = reasons.filter((r) => r.trim());
  return rs.length ? msg.replace('{reason}', rs[cursor % rs.length].trim()) : msg;
}

/** Returns the updated settings and the text to deliver, or null when nothing is due. */
export function runNudge(
  profile: Profile,
  settings: Settings,
  pools: NudgePools,
  now: Date,
): { settings: Settings; text: string } | null {
  const slot = dueSlot(profile, settings, now);
  if (!slot) return null;
  const { phase } = phaseFor(profile.quitDate, now);
  const text = pickMessage(pools, phase, settings.nudgeCursor, profile.reasons);
  return {
    text,
    settings: {
      ...settings,
      sentNudgeSlots: [...settings.sentNudgeSlots, slot].slice(-20),
      nudgeCursor: settings.nudgeCursor + 1,
      lastNudgeAt: now.getTime(),
      lastNudgeText: text,
    },
  };
}
