import type { SupabaseClient } from '@supabase/supabase-js';
import { persistedNutrient, type Food } from '../lib/foods';
import { checkedRowForReplay, entryToRow, sameLog, sameLogSnapshot, validLogDate, validLogMetadata, validateLogSnapshot } from './log-snapshot';
import type { Profile } from '../lib/metabolic';
import type { LogEntry, MealSlot, Store, WaterEntry, WeightEntry } from './types';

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
    return rows.map((r) => {
      const kcal = persistedNutrient(r.kcal);
      if (kcal === null) throw new Error('Invalid energy snapshot; record preserved, repair required.');
      return ({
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
      kcal,
      p: persistedNutrient(r.protein_g),
      c: persistedNutrient(r.carb_g),
      f: persistedNutrient(r.fat_g),
      conf: (r.conf as LogEntry['conf']) ?? null,
      isDrink: Boolean(r.is_drink),
      createdAt: r.created_at as string,
    }); });
  }
  private async findDiary(id: string): Promise<LogEntry | null> {
    const rows = check(await this.db.from('food_logs').select('*').eq('user_id', this.userId).eq('id', id).limit(1));
    const row = rows?.[0];
    // Never treat a foreign owner or malformed historical row as an exact replay.
    return row?.user_id === this.userId ? checkedRowForReplay(row) : null;
  }
  async saveLog(e: LogEntry) {
    validateLogSnapshot(e);
    const r = await this.db.from('food_logs').insert(entryToRow(e, this.userId));
    if (!r.error) return;
    if (r.error.code !== '23505') { check(r); return; }
    const current = await this.findDiary(e.id);
    if (current && sameLog(current, e)) return;
    throw new Error('Diary operation ID conflict');
  }
  async editLogMetadata(original: LogEntry, date: string, slot: MealSlot) {
    if (!validLogMetadata(date, slot)) throw new Error('Invalid diary metadata');
    const current = await this.findDiary(original.id);
    if (!current || !sameLogSnapshot(current, original)) throw new Error('Diary metadata edit conflict');
    if (current.date === date && current.slot === slot) return;
    if (!sameLog(current, original)) throw new Error('Diary metadata edit conflict');
    // Compare old metadata in the UPDATE itself; never include nutrient columns.
    const rows = check(await this.db.from('food_logs').update({ log_date: date, slot })
      .eq('user_id', this.userId).eq('id', original.id).eq('log_date', original.date).eq('slot', original.slot)
      .eq('created_at', original.createdAt).select('id'));
    if (rows?.length === 1) return;
    // Concurrent identical edit may already be committed; other changes are conflicts.
    const latest = await this.findDiary(original.id);
    if (latest && sameLog(latest, { ...original, date, slot })) return;
    throw new Error('Diary metadata edit conflict');
  }
  async deleteLog(id: string) { check(await this.db.from('food_logs').delete().eq('user_id', this.userId).eq('id', id)); }

  async listWater(from: string, to: string): Promise<WaterEntry[]> {
    const rows = check(await this.db.from('water_logs').select('*').eq('user_id', this.userId).gte('log_date', from).lte('log_date', to).order('at')) as Record<string, unknown>[];
    return rows.map((r) => ({ id: r.id as string, date: r.log_date as string, ml: Number(r.ml), at: r.at as string }));
  }
  async addWater(e: WaterEntry) {
    if (!Number.isSafeInteger(e.ml) || e.ml <= 0 || e.ml > 3000 || !validLogDate(e.date) || !Number.isFinite(Date.parse(e.at))) throw new Error('Invalid water volume or timestamp');
    const r = await this.db.from('water_logs').insert({ id: e.id, user_id: this.userId, log_date: e.date, ml: e.ml, at: e.at });
    if (!r.error) return;
    if (r.error.code !== '23505') { check(r); return; }
    // An identical operation retried after a successful or ambiguous commit
    // is idempotent. Never overwrite a conflicting operation or another owner.
    const rows = check(await this.db.from('water_logs').select('log_date,ml,at').eq('user_id', this.userId).eq('id', e.id).limit(1));
    const existing = rows?.[0];
    if (existing && existing.log_date === e.date && Number(existing.ml) === e.ml && Date.parse(existing.at) === Date.parse(e.at)) return;
    throw new Error('Water operation ID conflict');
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
