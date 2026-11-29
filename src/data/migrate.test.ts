import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE } from '../lib/metabolic';
import { LocalStore } from './local-store';
import { alreadyMigrated, localData, markMigrated, migrateToCloud } from './migrate';

class Mem implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('pindah data lokal ke akun', () => {
  it('menyalin profil, catatan makan, air, dan berat', async () => {
    const ls = new Mem();
    ls.setItem('takaran/local-id/zaky', 'local-1');
    const local = new LocalStore('local-1', ls);
    await local.saveProfile({ ...DEFAULT_PROFILE, name: 'Zaky', customKcal: 1800 });
    await local.saveLog({ id: 'abc-not-uuid', date: '2026-11-29', slot: 'siang', foodId: 'x', name: 'Nasi goreng', merchant: null, amount: 1, basis: 'porsi', portionLabel: '1 porsi', extras: {}, kcal: 650, p: 20, c: 80, f: 25, conf: 'B', isDrink: false, createdAt: '2026-11-29T05:00:00Z' } as never);
    await local.addWater({ id: 'w1', date: '2026-11-29', ml: 500, at: '2026-11-29T05:00:00Z' });
    await local.addWeight({ id: 'k1', date: '2026-11-29', kg: 70 });
    const data = await localData(ls);
    expect(data).toHaveLength(1);
    const cloud = new LocalStore('cloud', ls);
    const r = await migrateToCloud(cloud, data);
    expect(r).toEqual({ logs: 1, water: 1, weights: 1 });
    expect((await cloud.getProfile())?.customKcal).toBe(1800);
    const logs = await cloud.listLogs('2026-11-29', '2026-11-29');
    expect(logs[0]?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(alreadyMigrated('u1', ls)).toBe(false);
    markMigrated('u1', ls);
    expect(alreadyMigrated('u1', ls)).toBe(true);
  });
});
