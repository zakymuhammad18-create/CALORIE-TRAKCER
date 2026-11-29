import { describe, expect, it } from 'vitest';
import { dailyWindow, endFast, fastStatus, fmtDur, startFast, streak } from './fasting';
import { DEFAULT_FASTING } from './metabolic';

describe('intermittent fasting', () => {
  it('puasa 36 jam dengan jendela makan 45 menit', () => {
    const s0 = { ...DEFAULT_FASTING, enabled: true, fastHours: 36, eatMinutes: 45 };
    const t0 = Date.parse('2026-11-01T20:00:00Z');
    const s1 = startFast(s0, new Date(t0));
    const mid = fastStatus(s1, t0 + 20 * 3_600_000);
    expect(mid.phase).toBe('puasa');
    expect(mid.remainingMs).toBe(16 * 3_600_000);
    expect(mid.targetReached).toBe(false);
    expect(fastStatus(s1, t0 + 36 * 3_600_000).targetReached).toBe(true);
    const s2 = endFast(s1, new Date(t0 + 36 * 3_600_000));
    expect(streak(s2)).toBe(1);
    const eat = fastStatus(s2, t0 + 36 * 3_600_000 + 30 * 60_000);
    expect(eat.phase).toBe('makan');
    expect(eat.remainingMs).toBe(15 * 60_000);
    expect(fastStatus(s2, t0 + 37 * 3_600_000).phase).toBe('siap');
    expect(dailyWindow(s0)).toBeNull(); // > 24 jam: bukan jadwal harian
  });

  it('jadwal harian 16:8 dan format durasi', () => {
    expect(dailyWindow({ ...DEFAULT_FASTING, eatStart: '12:00' })).toEqual({ start: '12:00', end: '20:00' });
    expect(fmtDur(37 * 3_600_000 + 5 * 60_000)).toBe('1h 13j 5m');
  });
});
