import { uid } from '../lib/date';
import { LocalStore } from './local-store';
import type { Store } from './types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fixId = (id: string) => (UUID.test(id) ? id : uid());
const DONE = 'takaran/migrated-to';

/** Data yang pernah dicatat dalam mode lokal di peramban ini (semua nama/email lokal). */
export async function localData(ls: Storage = localStorage) {
  const ids = new Set<string>();
  for (let i = 0; i < ls.length; i += 1) {
    const k = ls.key(i) ?? '';
    const m = /^takaran\/local-id\/(.+)$/.exec(k);
    if (m) { const id = ls.getItem(k); if (id) ids.add(id); }
  }
  const out = [];
  for (const id of ids) {
    const s = new LocalStore(id, ls);
    const [profile, logs, water, weights, custom, favorites] = await Promise.all([
      s.getProfile(), s.listLogs('0000-01-01', '9999-12-31'), s.listWater('0000-01-01', '9999-12-31'),
      s.listWeights(), s.listCustomFoods(), s.listFavorites(),
    ]);
    if (profile || logs.length || water.length || weights.length || custom.length) out.push({ id, profile, logs, water, weights, custom, favorites });
  }
  return out;
}

export type LocalData = Awaited<ReturnType<typeof localData>>[number];

export function alreadyMigrated(cloudUserId: string, ls: Storage = localStorage): boolean {
  try { return (JSON.parse(ls.getItem(DONE) ?? '[]') as string[]).includes(cloudUserId); } catch { return false; }
}

export function markMigrated(cloudUserId: string, ls: Storage = localStorage) {
  try {
    const list = new Set(JSON.parse(ls.getItem(DONE) ?? '[]') as string[]);
    list.add(cloudUserId);
    ls.setItem(DONE, JSON.stringify([...list]));
  } catch { /* abaikan */ }
}

/** Salin data lokal ke akun. Profil hanya disalin bila akun belum punya profil. Data lokal tidak dihapus. */
export async function migrateToCloud(cloud: Store, data: LocalData[]): Promise<{ logs: number; water: number; weights: number }> {
  let logs = 0; let water = 0; let weights = 0;
  const hasProfile = !!(await cloud.getProfile());
  const withProfile = data.find((d) => d.profile);
  if (!hasProfile && withProfile?.profile) await cloud.saveProfile(withProfile.profile);
  for (const d of data) {
    for (const f of d.custom) await cloud.saveCustomFood(f);
    for (const id of d.favorites) await cloud.setFavorite(id, true);
    for (const e of d.logs) { await cloud.saveLog({ ...e, id: fixId(e.id) }); logs += 1; }
    for (const w of d.water) {
      try { await cloud.addWater({ ...w, id: fixId(w.id), ml: Math.min(3000, Math.max(1, Math.round(w.ml))) }); water += 1; } catch { /* sudah ada */ }
    }
    for (const w of d.weights) { await cloud.addWeight({ ...w, id: fixId(w.id) }); weights += 1; }
  }
  return { logs, water, weights };
}
