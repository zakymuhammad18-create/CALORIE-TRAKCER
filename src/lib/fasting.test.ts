import { describe, expect, it } from 'vitest';
import { dailyWindow, endFast, fastStatus, fmtDur, startFast, streak } from './fasting';
import { DEFAULT_FASTING, FASTING_PRESETS } from './metabolic';

describe('R1.1 fasting hold', () => {
  it('legacy enabled status cannot activate a timer or recommendation', () => {
    const s = { ...DEFAULT_FASTING, enabled: true };
    expect(startFast(s).enabled).toBe(false);
    expect(startFast(s).current).toBeNull();
    expect(fastStatus(s).phase).toBe('off');
    expect(dailyWindow(s)).toBeNull();
    expect(streak(s)).toBe(0);
    expect(FASTING_PRESETS).toEqual([]);
  });
  it('explicit stop retains previous history and completed record', () => {
    const old = {start: '2026-01-01T00:00:00Z', end: '2026-01-01T01:00:00Z', targetHours: 1};
    const current = {start: '2026-01-02T00:00:00Z', end: null, targetHours: 1};
    const s = { ...DEFAULT_FASTING, enabled: true, current, history: [old] };
    const next = endFast(s, new Date('2026-01-02T00:30:00Z'));
    expect(next.enabled).toBe(false);
    expect(next.current).toBeNull();
    expect(next.history).toEqual([{...current,end:'2026-01-02T00:30:00.000Z'}, old]);
    expect(s.current).toEqual(current);
    expect(fmtDur(65 * 60_000)).toBe('1j 05m');
  });
});
