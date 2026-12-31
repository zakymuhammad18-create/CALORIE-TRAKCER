import type { Food } from '../lib/foods';
import { sameLog, sameLogSnapshot, validLogDate, validLogMetadata, validateLogSnapshot } from './log-snapshot';
import type { Profile } from '../lib/metabolic';
import type { LogEntry, MealSlot, Store, WaterEntry, WeightEntry } from './types';

/** Penyimpanan di perangkat (mode tanpa server / pratinjau). */
export class LocalStore implements Store {
  readonly mode = 'local' as const;
  constructor(private readonly userKey: string, private readonly ls: Storage = localStorage) {}

  private read<T>(name: string, fallback: T): T {
    try {
      const raw = this.ls.getItem(`takaran/${this.userKey}/${name}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      throw new Error("Local data unreadable; no overwrite allowed.");
    }
  }
  private write(name: string, v: unknown): void {
    this.ls.setItem(`takaran/${this.userKey}/${name}`, JSON.stringify(v));
  }

  async getProfile() { return this.read<Profile | null>('profile', null); }
  async saveProfile(p: Profile) { this.write('profile', p); }

  async listLogs(from: string, to: string) {
    return this.read<LogEntry[]>('logs', []).filter((e) => e.date >= from && e.date <= to);
  }
  async saveLog(e: LogEntry) {
    validateLogSnapshot(e);
    const all = this.read<LogEntry[]>('logs', []);
    const existing = all.filter(x => x.id === e.id);
    if (existing.length) {
      if (existing.length === 1 && sameLog(existing[0]!, e)) return;
      throw new Error('Diary operation ID conflict');
    }
    this.write('logs', [...all, e]);
  }
  async editLogMetadata(original: LogEntry, date: string, slot: MealSlot) {
    if (!validLogMetadata(date, slot)) throw new Error('Invalid diary metadata');
    const all = this.read<LogEntry[]>('logs', []);
    const matches = all.filter(x => x.id === original.id);
    const current = matches[0];
    if (matches.length !== 1 || !current || !sameLogSnapshot(current, original))
      throw new Error('Diary metadata edit conflict');
    if (current.date === date && current.slot === slot) return;
    if (!sameLog(current, original)) throw new Error('Diary metadata edit conflict');
    this.write('logs', all.map(x => x.id === original.id ? { ...x, date, slot } : x));
  }
  async deleteLog(id: string) { this.write('logs', this.read<LogEntry[]>('logs', []).filter((x) => x.id !== id)); }

  async listWater(from: string, to: string) {
    return this.read<WaterEntry[]>('water', []).filter((e) => e.date >= from && e.date <= to);
  }
  async addWater(e: WaterEntry) {
    if (!Number.isSafeInteger(e.ml) || e.ml <= 0 || e.ml > 3000 || !validLogDate(e.date) || !Number.isFinite(Date.parse(e.at))) throw new Error('Invalid water volume or timestamp');
    const rows = this.read<WaterEntry[]>('water', []);
    const existing = rows.find(x => x.id === e.id);
    if (existing) {
      if (existing.ml !== e.ml || existing.date !== e.date || existing.at !== e.at) throw new Error('Water operation ID conflict');
      return;
    }
    this.write('water', [...rows, e]);
  }
  async deleteWater(id: string) { this.write('water', this.read<WaterEntry[]>('water', []).filter((x) => x.id !== id)); }

  async listWeights() { return this.read<WeightEntry[]>('weights', []).sort((a, b) => a.date.localeCompare(b.date)); }
  async addWeight(e: WeightEntry) {
    this.write('weights', [...this.read<WeightEntry[]>('weights', []).filter((x) => x.date !== e.date), e]);
  }

  async listCustomFoods() { return this.read<Food[]>('custom-foods', []); }
  async saveCustomFood(f: Food) {
    this.write('custom-foods', [...this.read<Food[]>('custom-foods', []).filter((x) => x.id !== f.id), f]);
  }

  async listFavorites() { return this.read<string[]>('favorites', []); }
  async setFavorite(id: string, on: boolean) {
    const s = new Set(this.read<string[]>('favorites', []));
    if (on) s.add(id); else s.delete(id);
    this.write('favorites', [...s]);
  }
}
