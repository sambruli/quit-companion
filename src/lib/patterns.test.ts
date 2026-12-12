import { describe, expect, it } from 'vitest';
import { computePatterns } from './patterns';
import type { LogEvent } from './types';

const ev = (iso: string, triggers: LogEvent['triggers'] = []): LogEvent => ({ id: iso, type: 'craving', timestamp: new Date(iso).getTime(), triggers });

describe('patterns', () => {
  it('waits for 14 days of logs', () => {
    const p = computePatterns([ev('2026-12-05T08:00')], new Date('2026-12-12T08:00'));
    expect(p.ready).toBe(false);
    expect(p.daysLeft).toBe(7);
  });
  it('finds the top time of day and trigger', () => {
    const p = computePatterns(
      [ev('2026-11-20T08:00', ['coffee']), ev('2026-11-21T09:00', ['coffee', 'stress']), ev('2026-11-25T20:00', ['alcohol'])],
      new Date('2026-12-12T08:00'),
    );
    expect(p.ready).toBe(true);
    expect(p.topBucket).toBe('morning');
    expect(p.topTrigger).toBe('coffee');
    expect(p.byBucket.evening).toBe(1);
  });
});
