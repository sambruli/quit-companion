import { describe, expect, it } from 'vitest';
import { computeStats, shouldSuggestHelp } from './stats';
import { defaultProfile, defaultSettings } from './defaults';
import type { LogEvent } from './types';

const profile = { ...defaultProfile('it', []), quitDate: '2026-12-01', cigsPerDay: 20, packPrice: 9.5, cigsPerPack: 20 };
const slip = (iso: string, count = 1): LogEvent => ({ id: iso, type: 'slip', timestamp: new Date(iso).getTime(), triggers: [], count });

describe('computeStats', () => {
  it('counts down before quit day', () => {
    const s = computeStats(profile, [], new Date('2026-11-28T10:00'));
    expect(s.beforeQuit).toBe(true);
    expect(s.daysUntilQuit).toBe(3);
    expect(s.smokeFreeDays).toBe(0);
    expect(s.moneySaved).toBe(0);
  });

  it('counts complete days, cigarettes and money', () => {
    const s = computeStats(profile, [], new Date('2026-12-11T00:00'));
    expect(s.smokeFreeDays).toBe(10);
    expect(s.cigsNotSmoked).toBeCloseTo(200);
    expect(s.moneySaved).toBeCloseTo(95);
  });

  it('a slip today never lowers smoke-free days; it only restarts the current run', () => {
    const now = new Date('2026-12-11T18:00');
    const before = computeStats(profile, [], now);
    const after = computeStats(profile, [slip('2026-12-11T17:00', 2)], now);
    expect(after.smokeFreeDays).toBe(before.smokeFreeDays);
    expect(after.currentRunMs).toBe(3_600_000);
    expect(after.cigsNotSmoked).toBeCloseTo(before.cigsNotSmoked - 2);
  });

  it('slips on past days cost only those days, never a reset to zero', () => {
    const s = computeStats(profile, [slip('2026-12-03T12:00'), slip('2026-12-03T20:00'), slip('2026-12-07T09:00')], new Date('2026-12-11T12:00'));
    expect(s.smokeFreeDays).toBe(8);
  });

  it('money is null when price info is missing', () => {
    expect(computeStats({ ...profile, packPrice: undefined }, [], new Date('2026-12-05')).moneySaved).toBeNull();
  });
});

describe('shouldSuggestHelp', () => {
  const now = new Date('2026-12-11T12:00');
  const three = [slip('2026-12-05T12:00'), slip('2026-12-08T12:00'), slip('2026-12-11T10:00')];
  it('fires at 3 slips in 7 days', () => {
    expect(shouldSuggestHelp(three.slice(0, 2), defaultSettings(), now)).toBe(false);
    expect(shouldSuggestHelp(three, defaultSettings(), now)).toBe(true);
  });
  it('only once', () => {
    expect(shouldSuggestHelp(three, { ...defaultSettings(), slipHelpShownAt: 1 }, now)).toBe(false);
  });
  it('ignores older slips', () => {
    expect(shouldSuggestHelp([slip('2026-12-01T12:00'), ...three.slice(1)], defaultSettings(), now)).toBe(false);
  });
});
