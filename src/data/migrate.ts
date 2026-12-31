import type { Store, LogEntry, WaterEntry, WeightEntry } from './types';
import type { Profile } from '../lib/metabolic';
import type { Food } from '../lib/foods';

const DONE = 'takaran/migrated-to';

/** Data yang pernah dicatat dalam mode lokal di peramban ini (semua nama/email lokal). */
export async function localData(_ls: Storage = localStorage): Promise<LocalData[]> {
  // Never enumerate local records using an unauthenticated name/email mapping.
  return [];
}

export type LocalData = {
  id: string; profile: Profile | null; logs: LogEntry[]; water: WaterEntry[];
  weights: WeightEntry[]; custom: Food[]; favorites: string[];
};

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

/** Legacy aliases are not proof of account ownership. No write, deletion, or migration. */
export async function migrateToCloud(_cloud: Store, _data: LocalData[]): Promise<{ logs: number; water: number; weights: number }> {
  throw new Error('Migrasi lokal ditunda hingga verifikasi kepemilikan tersedia.');
}
