import type { Food, MeasuredNutrition } from '../lib/foods';
import type { Profile } from '../lib/metabolic';

export type MealSlot = 'sarapan' | 'snack_pagi' | 'siang' | 'snack_sore' | 'malam';

export const MEAL_SLOTS: { id: MealSlot; label: string; share: number; from: number; to: number }[] = [
  { id: 'sarapan', label: 'Sarapan', share: 0.25, from: 4, to: 10 },
  { id: 'snack_pagi', label: 'Snack pagi', share: 0.1, from: 10, to: 11 },
  { id: 'siang', label: 'Makan siang', share: 0.3, from: 11, to: 15 },
  { id: 'snack_sore', label: 'Snack sore', share: 0.1, from: 15, to: 18 },
  { id: 'malam', label: 'Makan malam', share: 0.25, from: 18, to: 28 },
];

export function slotForHour(h: number): MealSlot {
  const hh = h < 4 ? h + 24 : h;
  return MEAL_SLOTS.find((s) => hh >= s.from && hh < s.to)?.id ?? 'malam';
}

export interface LogEntry extends MeasuredNutrition {
  id: string;
  date: string;
  slot: MealSlot;
  foodId: string;
  name: string;
  merchant: string | null;
  /** Jumlah dalam basis makanan (g/ml/porsi). */
  amount: number;
  basis: Food['b'];
  portionLabel: string;
  extras: Record<string, number>;
  conf: Food['conf'];
  isDrink: boolean;
  createdAt: string;
}

export interface WaterEntry {
  id: string;
  date: string;
  ml: number;
  at: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  kg: number;
}

export interface Store {
  readonly mode: 'cloud' | 'local';
  getProfile(): Promise<Profile | null>;
  saveProfile(p: Profile): Promise<void>;
  listLogs(from: string, to: string): Promise<LogEntry[]>;
  saveLog(e: LogEntry): Promise<void>;
  editLogMetadata(original: LogEntry, date: string, slot: MealSlot): Promise<void>;
  deleteLog(id: string): Promise<void>;
  listWater(from: string, to: string): Promise<WaterEntry[]>;
  addWater(e: WaterEntry): Promise<void>;
  deleteWater(id: string): Promise<void>;
  listWeights(): Promise<WeightEntry[]>;
  addWeight(e: WeightEntry): Promise<void>;
  listCustomFoods(): Promise<Food[]>;
  saveCustomFood(f: Food): Promise<void>;
  listFavorites(): Promise<string[]>;
  setFavorite(foodId: string, on: boolean): Promise<void>;
}
