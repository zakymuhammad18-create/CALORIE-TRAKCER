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

/** Perkiraan fase tubuh secara umum (bervariasi tiap orang). */
export function stageFor(hours: number): string {
  if (hours < 4) return 'Mencerna makanan terakhir';
  if (hours < 12) return 'Gula darah turun, cadangan glikogen mulai dipakai';
  if (hours < 18) return 'Pembakaran lemak meningkat';
  if (hours < 24) return 'Tubuh mulai memproduksi keton (ketosis ringan)';
  if (hours < 48) return 'Ketosis lebih dalam; jaga elektrolit (garam, kalium, magnesium)';
  return 'Puasa sangat panjang: lakukan hanya dengan pengawasan tenaga kesehatan';
}

export function fastStatus(s: FastingSettings, now = Date.now()): FastStatus {
  if (!s.enabled) return { phase: 'off', elapsedMs: 0, remainingMs: 0, progress: 0, targetReached: false, stage: '' };
  if (s.current) {
    const elapsed = Math.max(0, now - Date.parse(s.current.start));
    const target = s.current.targetHours * H;
    return {
      phase: 'puasa', elapsedMs: elapsed, remainingMs: Math.max(0, target - elapsed),
      progress: Math.min(1, elapsed / target), targetReached: elapsed >= target, stage: stageFor(elapsed / H),
    };
  }
  const last = s.history[0];
  if (last?.end) {
    const since = Math.max(0, now - Date.parse(last.end));
    const win = s.eatMinutes * 60_000;
    if (since < win) return { phase: 'makan', elapsedMs: since, remainingMs: win - since, progress: since / win, targetReached: false, stage: 'Jendela makan terbuka' };
  }
  return { phase: 'siap', elapsedMs: 0, remainingMs: 0, progress: 0, targetReached: false, stage: 'Siap memulai puasa berikutnya' };
}

export function startFast(s: FastingSettings, at = new Date()): FastingSettings {
  return { ...s, enabled: true, current: { start: at.toISOString(), end: null, targetHours: s.fastHours } };
}

export function endFast(s: FastingSettings, at = new Date()): FastingSettings {
  if (!s.current) return s;
  const done: FastingSession = { ...s.current, end: at.toISOString() };
  return { ...s, current: null, history: [done, ...s.history].slice(0, 60) };
}

export function durationH(x: FastingSession, now = Date.now()): number {
  return ((x.end ? Date.parse(x.end) : now) - Date.parse(x.start)) / H;
}

/** Puasa beruntun yang mencapai target (dari riwayat terbaru). */
export function streak(s: FastingSettings): number {
  let n = 0;
  for (const x of s.history) {
    if (durationH(x) + 1e-9 >= x.targetHours) n += 1;
    else break;
  }
  return n;
}

export function fmtDur(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  return d > 0 ? `${d}h ${h}j ${m}m` : `${h}j ${String(m).padStart(2, '0')}m`;
}

/** Jadwal harian untuk pola <= 24 jam: jendela makan mulai eatStart selama eatMinutes. */
export function dailyWindow(s: FastingSettings): { start: string; end: string } | null {
  if (s.fastHours + s.eatMinutes / 60 > 24.01) return null;
  const [hh, mm] = s.eatStart.split(':').map(Number);
  const startMin = (hh ?? 12) * 60 + (mm ?? 0);
  const endMin = (startMin + s.eatMinutes) % 1440;
  const f = (x: number) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  return { start: f(startMin), end: f(endMin) };
}
