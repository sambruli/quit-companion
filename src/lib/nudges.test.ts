import { describe, expect, it } from 'vitest';
import { dueSlot, phaseFor, pickMessage, runNudge, slotsForDay } from './nudges';
import { defaultProfile, defaultSettings } from './defaults';
import { LOCALES } from '../i18n';

const profile = { ...defaultProfile('it', []), quitDate: '2026-12-01', morningTime: '08:30', hardTime: '19:30', quietHours: { start: '22:00', end: '07:30' } };
const settings = defaultSettings();
const at = (s: string) => new Date(s);

describe('schedule', () => {
  it('phases', () => {
    expect(phaseFor(profile.quitDate, at('2026-11-25T09:00')).phase).toBe('prep');
    expect(phaseFor(profile.quitDate, at('2026-12-01T09:00')).phase).toBe('early');
    expect(phaseFor(profile.quitDate, at('2026-12-29T09:00')).phase).toBe('later');
    expect(phaseFor(profile.quitDate, at('2027-02-23T09:00')).phase).toBe('maintenance');
  });

  it('1/day before, 2/day weeks 1-4, every 2-3 days weeks 5-12, off after unless enabled', () => {
    expect(slotsForDay(profile, settings, at('2026-11-25T09:00'))).toHaveLength(1);
    expect(slotsForDay(profile, settings, at('2026-12-10T09:00'))).toHaveLength(2);
    // weeks 5-12: count over 30 days
    let n = 0;
    for (let d = 0; d < 30; d++) n += slotsForDay(profile, settings, new Date(2026, 11, 29 + d, 9)).length;
    expect(n).toBeGreaterThanOrEqual(10);
    expect(n).toBeLessThanOrEqual(15);
    let m = 0;
    for (let d = 0; d < 30; d++) m += slotsForDay(profile, settings, new Date(2027, 1, 23 + d, 9)).length;
    expect(m).toBe(0);
    let k = 0;
    for (let d = 0; d < 30; d++) k += slotsForDay(profile, { ...settings, nudgesAfter12Weeks: true }, new Date(2027, 1, 23 + d, 9)).length;
    expect(k).toBe(10);
  });

  it('fires after the slot time, once per slot', () => {
    expect(dueSlot(profile, settings, at('2026-12-10T08:00'))).toBeNull();
    expect(dueSlot(profile, settings, at('2026-12-10T08:31'))).toBe('2026-12-10-morning');
    expect(dueSlot(profile, { ...settings, sentNudgeSlots: ['2026-12-10-morning'] }, at('2026-12-10T08:40'))).toBeNull();
    expect(dueSlot(profile, settings, at('2026-12-10T19:45'))).toBe('2026-12-10-hard');
    expect(dueSlot(profile, settings, at('2026-12-10T13:00'))).toBeNull(); // past the grace window
  });

  it('respects quiet hours', () => {
    const late = { ...profile, hardTime: '22:30' };
    expect(dueSlot(late, settings, at('2026-12-10T22:40'))).toBeNull();
    const morningQuiet = { ...profile, quietHours: { start: '21:00', end: '09:00' } };
    expect(dueSlot(morningQuiet, settings, at('2026-12-10T08:45'))).toBeNull();
  });

  it('respects pause', () => {
    const paused = { ...settings, nudgePausedUntil: at('2026-12-15T00:00').getTime() };
    expect(dueSlot(profile, paused, at('2026-12-10T08:45'))).toBeNull();
    expect(dueSlot(profile, paused, at('2026-12-16T08:45'))).toBe('2026-12-16-morning');
  });
});

describe('messages', () => {
  it('runNudge records the slot and advances the cursor', () => {
    const r = runNudge(profile, settings, LOCALES.it.nudges, at('2026-12-10T08:35'))!;
    expect(r.settings.sentNudgeSlots).toContain('2026-12-10-morning');
    expect(r.settings.nudgeCursor).toBe(1);
    expect(runNudge(profile, r.settings, LOCALES.it.nudges, at('2026-12-10T08:50'))).toBeNull();
  });

  it('fills {reason} from her reasons, and skips those messages when she has none', () => {
    const pools = { prep: ['A', 'Because {reason}'], early: [], later: [] };
    expect(pickMessage(pools, 'prep', 1, ['my kids'])).toBe('Because my kids');
    expect(pickMessage(pools, 'prep', 1, [])).toBe('A');
  });

  for (const [lang, L] of Object.entries(LOCALES)) {
    it(`${lang}: ~60 messages, all under 160 characters`, () => {
      const all = [...L.nudges.prep, ...L.nudges.early, ...L.nudges.later];
      expect(all.length).toBeGreaterThanOrEqual(55);
      for (const m of all) expect(m.replace('{reason}', 'x'.repeat(40)).length, m).toBeLessThanOrEqual(160);
    });
  }
});
