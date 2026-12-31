import type { LogEntry, MealSlot } from './types';
import { MEAL_SLOTS } from './types';
import { persistedNutrient } from '../lib/foods';

/** Distinguish exact operation retries from a user-requested metadata edit.
 * Never use an upsert to resolve a diary operation ID collision. */
export function validLogDate(date: string): boolean {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '0001-01-01') return false;
  const when = Date.parse(date + 'T00:00:00.000Z');
  return Number.isFinite(when) && new Date(when).toISOString().slice(0, 10) === date;
}
export function validLogMetadata(date: string, slot: MealSlot): boolean {
  return validLogDate(date) && MEAL_SLOTS.some(m => m.id === slot);
}

function validExtras(x: unknown): x is Record<string, number> {
  return x !== null && typeof x === 'object' && !Array.isArray(x) &&
    Object.values(x).every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0);
}

function equivalentExtras(a: unknown, b: unknown) {
  if (!validExtras(a) || !validExtras(b)) return false;
  const ak = Object.keys(a), bk = Object.keys(b);
  return ak.length === bk.length && ak.every(k => Object.hasOwn(b, k) && a[k] === b[k]);
}

export function validateLogSnapshot(e: LogEntry) {
  if (!validLogMetadata(e.date, e.slot) || typeof e.id !== 'string' || !e.id ||
      typeof e.name !== 'string' || !e.name.trim() || e.name.length > 200 ||
      typeof e.foodId !== 'string' || !e.foodId ||
      (e.merchant !== null && typeof e.merchant !== 'string') ||
      typeof e.portionLabel !== 'string' || typeof e.isDrink !== 'boolean' ||
      (e.conf !== null && typeof e.conf !== 'string') ||
      !['g', 'ml', 'porsi'].includes(e.basis) ||
      typeof e.amount !== 'number' || !Number.isFinite(e.amount) || e.amount <= 0 || e.amount > 10000 ||
      typeof e.kcal !== 'number' || persistedNutrient(e.kcal) === null || e.kcal > 20000 ||
      [e.p, e.c, e.f].some(v => v !== null && (typeof v !== 'number' || persistedNutrient(v) === null)) ||
      !validExtras(e.extras) || !Number.isFinite(Date.parse(e.createdAt)))
    throw new Error('Invalid nutrient snapshot or diary metadata');
}

export function sameLogSnapshot(a: LogEntry, b: LogEntry): boolean {
  return a.id === b.id && a.foodId === b.foodId && a.name === b.name && a.merchant === b.merchant &&
    a.amount === b.amount && a.basis === b.basis && a.portionLabel === b.portionLabel &&
    equivalentExtras(a.extras, b.extras) && a.kcal === b.kcal && a.p === b.p && a.c === b.c && a.f === b.f &&
    a.conf === b.conf && a.isDrink === b.isDrink && Number.isFinite(Date.parse(a.createdAt)) &&
    Date.parse(a.createdAt) === Date.parse(b.createdAt);
}

export function sameLog(a: LogEntry, b: LogEntry): boolean {
  return sameLogSnapshot(a, b) && a.date === b.date && a.slot === b.slot;
}

export function entryToRow(e: LogEntry, userId: string) {
  return {
    id: e.id, user_id: userId, log_date: e.date, slot: e.slot, food_id: e.foodId,
    name: e.name, merchant: e.merchant, amount: e.amount, basis: e.basis,
    portion_label: e.portionLabel, extras: e.extras, kcal: e.kcal, protein_g: e.p,
    carb_g: e.c, fat_g: e.f, conf: e.conf, is_drink: e.isDrink, created_at: e.createdAt,
  };
}

/** For replay validation, don't equate invalid historical numerics with null.
 * PostgREST may represent numeric columns as JSON numbers or decimal strings. */
export function checkedRowForReplay(r: Record<string, unknown>): LogEntry | null {
  const macros = [r.protein_g, r.carb_g, r.fat_g];
  if (macros.some(v => v !== null && persistedNutrient(v) === null) ||
      persistedNutrient(r.kcal) === null ||
      !['number', 'string'].includes(typeof r.amount) ||
      persistedNutrient(r.amount) === null || Number(r.amount) <= 0 ||
      !validExtras(r.extras) || typeof r.is_drink !== 'boolean') return null;
  return {
    id: r.id as string, date: r.log_date as string, slot: r.slot as MealSlot,
    foodId: r.food_id as string, name: r.name as string,
    merchant: r.merchant as string | null, amount: Number(r.amount), basis: r.basis as LogEntry['basis'],
    portionLabel: r.portion_label as string, extras: r.extras,
    kcal: persistedNutrient(r.kcal)!, p: persistedNutrient(r.protein_g),
    c: persistedNutrient(r.carb_g), f: persistedNutrient(r.fat_g), conf: r.conf as LogEntry['conf'],
    isDrink: r.is_drink, createdAt: r.created_at as string,
  };
}
