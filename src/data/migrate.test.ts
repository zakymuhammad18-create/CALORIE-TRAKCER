import { describe, expect, it } from 'vitest';
import { LocalStore } from './local-store';
import { localData, migrateToCloud } from './migrate';
import { DEFAULT_PROFILE } from '../lib/metabolic';

class Mem implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('R1.1 legacy migration hold', () => {
  it('never enumerates or copies unauthenticated aliases; existing data stays', async () => {
    const ls = new Mem();
    ls.setItem('takaran/local-id/fixture-a', 'local-a');
    const source = new LocalStore('local-a', ls);
    const other = new LocalStore('local-b', ls);
    await source.saveProfile({ ...DEFAULT_PROFILE, name: 'fixture-a' });
    expect(await localData(ls)).toEqual([]);
    await expect(migrateToCloud(other, [{ id: 'local-a', profile: await source.getProfile(), logs: [], water: [], weights: [], custom: [], favorites: [] }])).rejects.toThrow();
    expect(await other.getProfile()).toBeNull();
    expect((await source.getProfile())?.name).toBe('fixture-a');
  });
});
