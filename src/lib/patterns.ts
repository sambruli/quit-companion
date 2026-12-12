import type { LogEvent, Trigger } from './types';
import { TRIGGERS } from './types';
import { MS_DAY } from './dates';

export type Bucket = 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';
export const BUCKETS: Bucket[] = ['morning', 'midday', 'afternoon', 'evening', 'night'];

export function bucketOf(d: Date): Bucket {
  const h = d.getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 14) return 'midday';
  if (h >= 14 && h < 18) return 'afternoon';
  if (h >= 18 && h < 22) return 'evening';
  return 'night';
}

export const PATTERN_MIN_DAYS = 14;

export interface Patterns {
  ready: boolean;
  daysLeft: number;
  total: number;
  byBucket: Record<Bucket, number>;
  byTrigger: Record<Trigger, number>;
  topBucket: Bucket | null;
  topTrigger: Trigger | null;
}

/** Cravings and slips both count as "moments". Needs 14 days of logs before it says anything. */
export function computePatterns(events: LogEvent[], now: Date): Patterns {
  const byBucket = Object.fromEntries(BUCKETS.map((b) => [b, 0])) as Record<Bucket, number>;
  const byTrigger = Object.fromEntries(TRIGGERS.map((t) => [t, 0])) as Record<Trigger, number>;
  const first = events.reduce((m, e) => Math.min(m, e.timestamp), Infinity);
  const span = first === Infinity ? 0 : (now.getTime() - first) / MS_DAY;
  for (const e of events) {
    byBucket[bucketOf(new Date(e.timestamp))]++;
    for (const t of e.triggers) byTrigger[t]++;
  }
  const top = <K extends string>(r: Record<K, number>): K | null => {
    const entries = Object.entries(r) as [K, number][];
    const best = entries.reduce((a, b) => (b[1] > a[1] ? b : a), entries[0]);
    return best && best[1] > 0 ? best[0] : null;
  };
  return {
    ready: span >= PATTERN_MIN_DAYS && events.length > 0,
    daysLeft: Math.max(0, Math.ceil(PATTERN_MIN_DAYS - span)),
    total: events.length,
    byBucket,
    byTrigger,
    topBucket: top(byBucket),
    topTrigger: top(byTrigger),
  };
}
