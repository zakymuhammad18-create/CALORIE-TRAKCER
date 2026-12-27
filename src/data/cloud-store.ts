import type { SupabaseClient } from '@supabase/supabase-js';
import type { Food } from '../lib/foods';
import type { Profile } from '../lib/metabolic';
import type { LogEntry, Store, WaterEntry, WeightEntry } from './types';

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

/** Penyimpanan Supabase. RLS menjamin tiap akun hanya melihat datanya sendiri. */
export class CloudStore implements Store {
  readonly mode = 'cloud' as const;
  constructor(private readonly db: SupabaseClient, private readonly userId: string) {}

  async getProfile() {
    const rows = check(await this.db.from('profiles').select('data').eq('user_id', this.userId).limit(1));
    return (rows?.[0]?.data as Profile | undefined) ?? null;
  }
  async saveProfile(p: Profile) {
    check(await this.db.from('profiles').upsert({ user_id: this.userId, data: p, updated_at: new Date().toISOString() }));
  }

  async listLogs(from: string, to: string): Promise<LogEntry[]> {
    const rows = check(
      await this.db.from('food_logs').select('*').eq('user_id', this.userId).gte('log_date', from).lte('log_date', to).order('created_at'),
    ) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: r.id as string,
      date: r.log_date as string,
      slot: r.slot as LogEntry['slot'],
      foodId: r.food_id as string,
      name: r.name as string,
      merchant: (r.merchant as string | null) ?? null,
      amount: Number(r.amount),
      basis: r.basis as LogEntry['basis'],
      portionLabel: (r.portion_label as string) ?? '',
      extras: (r.extras as Record<string, number>) ?? {},
      kcal: Number(r.kcal),
      p: Number(r.protein_g),
      c: Number(r.carb_g),
      f: Number(r.fat_g),
      conf: (r.conf as LogEntry['conf']) ?? null,
      isDrink: Boolean(r.is_drink),
      createdAt: r.created_at as string,
    }));
  }
  async saveLog(e: LogEntry) {
    check(
      await this.db.from('food_logs').upsert({
        id: e.id,
        user_id: this.userId,
        log_date: e.date,
        slot: e.slot,
        food_id: e.foodId,
        name: e.name,
        merchant: e.merchant,
        amount: e.amount,
        basis: e.basis,
        portion_label: e.portionLabel,
        extras: e.extras,
        kcal: e.kcal,
        protein_g: e.p,
        carb_g: e.c,
        fat_g: e.f,
        conf: e.conf,
        is_drink: e.isDrink,
        created_at: e.createdAt,
      }),
    );
  }
  async deleteLog(id: string) { check(await this.db.from('food_logs').delete().eq('user_id', this.userId).eq('id', id)); }

  async listWater(from: string, to: string): Promise<WaterEntry[]> {
    const rows = check(await this.db.from('water_logs').select('*').eq('user_id', this.userId).gte('log_date', from).lte('log_date', to).order('at')) as Record<string, unknown>[];
    return rows.map((r) => ({ id: r.id as string, date: r.log_date as string, ml: Number(r.ml), at: r.at as string }));
  }
  async addWater(e: WaterEntry) {
    check(await this.db.from('water_logs').insert({ id: e.id, user_id: this.userId, log_date: e.date, ml: e.ml, at: e.at }));
  }
  async deleteWater(id: string) { check(await this.db.from('water_logs').delete().eq('user_id', this.userId).eq('id', id)); }

  async listWeights(): Promise<WeightEntry[]> {
    const rows = check(await this.db.from('weight_logs').select('*').eq('user_id', this.userId).order('log_date')) as Record<string, unknown>[];
    return rows.map((r) => ({ id: r.id as string, date: r.log_date as string, kg: Number(r.kg) }));
  }
  async addWeight(e: WeightEntry) {
    check(await this.db.from('weight_logs').upsert({ id: e.id, user_id: this.userId, log_date: e.date, kg: e.kg }, { onConflict: 'user_id,log_date' }));
  }

  async listCustomFoods(): Promise<Food[]> {
    const rows = check(await this.db.from('custom_foods').select('data').eq('user_id', this.userId).order('created_at')) as { data: Food }[];
    return rows.map((r) => r.data);
  }
  async saveCustomFood(f: Food) {
    check(await this.db.from('custom_foods').upsert({ id: f.id, user_id: this.userId, data: f }));
  }

  async listFavorites(): Promise<string[]> {
    const rows = check(await this.db.from('favorites').select('food_id').eq('user_id', this.userId)) as { food_id: string }[];
    return rows.map((r) => r.food_id);
  }
  async setFavorite(foodId: string, on: boolean) {
    if (on) check(await this.db.from('favorites').upsert({ user_id: this.userId, food_id: foodId }));
    else check(await this.db.from('favorites').delete().eq('user_id', this.userId).eq('food_id', foodId));
  }
}
