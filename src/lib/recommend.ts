/** R1.1: recommendation engine is paused pending clinical and allergen review. */
import type { LogEntry, MealSlot } from '../data/types';
import { MEAL_SLOTS, slotForHour } from '../data/types';
import type { Food, Nutrients, Venue } from './foods';
import type { Plan, Profile } from './metabolic';

export interface Suggestion {
  key: string;
  title: string;
  subtitle: string;
  venue: Venue | 'racik';
  items: { food: Food; amount: number; label: string }[];
  total: Nutrients;
}

export interface SlotRecommendation {
  slot: MealSlot;
  label: string;
  state: 'lewat' | 'sekarang' | 'nanti' | 'tercatat';
  budgetKcal: number;
  suggestions: Suggestion[];
}

export interface RecommendInput {
  foods: Food[];
  profile: Profile;
  plan: Plan;
  todayLogs: LogEntry[];
  recentFoodIds: string[];
  now: Date;
  seed: string;
  perSlot?: number;
}

export function recommend(_input: RecommendInput): SlotRecommendation[] { return []; }

/** Slot states remain useful for diary display; zero is a sentinel, not a meal target. */
export function slotBudgets(_plan: Plan, logs: LogEntry[], hour: number): Record<MealSlot, { budget: number; state: SlotRecommendation['state'] }> {
  const currentIdx = MEAL_SLOTS.findIndex(s => s.id === slotForHour(hour));
  return Object.fromEntries(MEAL_SLOTS.map((s, i) => [s.id, { budget: 0, state: logs.some(l => l.slot === s.id) ? 'tercatat' : i < currentIdx ? 'lewat' : i === currentIdx ? 'sekarang' : 'nanti' }])) as Record<MealSlot, { budget: number; state: SlotRecommendation['state'] }>;
}
