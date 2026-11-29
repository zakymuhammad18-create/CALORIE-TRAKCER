import type { Food } from '../lib/foods';
import type { Profile } from '../lib/metabolic';
import type { LogEntry, Store, WaterEntry, WeightEntry } from './types';

/** Penyimpanan di perangkat (mode tanpa server / pratinjau). */
export class LocalStore implements Store {
  readonly mode = 'local' as const;
  constructor(private readonly userKey: string, private readonly ls: Storage = localStorage) {}

  private read<T>(name: string, fallback: T): T {
    try {
      const raw = this.ls.getItem(`takaran/${this.userKey}/${name}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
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
    const all = this.read<LogEntry[]>('logs', []).filter((x) => x.id !== e.id);
    all.push(e);
    this.write('logs', all);
  }
  async deleteLog(id: string) { this.write('logs', this.read<LogEntry[]>('logs', []).filter((x) => x.id !== id)); }

  async listWater(from: string, to: string) {
    return this.read<WaterEntry[]>('water', []).filter((e) => e.date >= from && e.date <= to);
  }
  async addWater(e: WaterEntry) { this.write('water', [...this.read<WaterEntry[]>('water', []), e]); }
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
