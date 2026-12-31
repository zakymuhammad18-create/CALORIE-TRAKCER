import { DEFAULT_FASTING, type FastingSession, type FastingSettings } from './metabolic';

export type FastPhase = 'off' | 'puasa' | 'makan' | 'siap';

export interface FastStatus {
  phase: FastPhase;
  /** ms sejak mulai puasa (phase puasa) atau sejak buka puasa (phase makan). */
  elapsedMs: number;
  /** ms tersisa menuju target puasa (puasa) atau akhir jendela makan (makan). */
  remainingMs: number;
  /** 0..1 progres menuju target. */
  progress: number;
  targetReached: boolean;
  stage: string;
}

const H = 3_600_000;

export function fastingOf(s: FastingSettings | undefined): FastingSettings {
  return { ...DEFAULT_FASTING, ...(s ?? {}) };
}

/** R1.1: fasting prescriptions/timers are suspended until clinical review. */
export function stageFor(_hours: number): string { return ''; }

export function fastStatus(_s: FastingSettings, _now = Date.now()): FastStatus {
  return { phase: 'off', elapsedMs: 0, remainingMs: 0, progress: 0, targetReached: false, stage: '' };
}

/** Fail closed even when persisted settings still have enabled=true. */
export function startFast(s: FastingSettings, _at = new Date()): FastingSettings {
  return { ...s, enabled: false };
}

/** Explicit user action only: retain the recorded prior period without scoring or shortening history. */
export function endFast(s: FastingSettings, at = new Date()): FastingSettings {
  if (!s.current) return { ...s, enabled: false };
  const start = Date.parse(s.current.start);
  if (!Number.isFinite(start) || !Number.isFinite(at.getTime()) || at.getTime() < start) return { ...s, enabled: false };
  const done: FastingSession = { ...s.current, end: at.toISOString() };
  return { ...s, enabled: false, current: null, history: [done, ...s.history] };
}

export function durationH(x: FastingSession, now = Date.now()): number {
  return ((x.end ? Date.parse(x.end) : now) - Date.parse(x.start)) / H;
}

export function streak(_s: FastingSettings): number { return 0; }

export function fmtDur(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  return d > 0 ? `${d}h ${h}j ${m}m` : `${h}j ${String(m).padStart(2, '0')}m`;
}

export function dailyWindow(_s: FastingSettings): { start: string; end: string } | null { return null; }
