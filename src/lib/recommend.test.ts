import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LogEntry } from '../data/types';
import { hydrate, type Food } from './foods';
import { computePlan, DEFAULT_PROFILE, type Profile } from './metabolic';
import { recommend, slotBudgets } from './recommend';

const foods = (JSON.parse(readFileSync('public/foods.json', 'utf8')) as { items: Food[] }).items.map(hydrate);
const profile: Profile = { ...DEFAULT_PROFILE };
const plan = computePlan(profile);
const at = (h: number) => new Date(2026, 10, 29, h, 15);

function log(slot: LogEntry['slot'], kcal: number): LogEntry {
  return { id: slot, date: '2026-11-29', slot, foodId: 'x', name: 'x', merchant: null, amount: 1, basis: 'porsi', portionLabel: '', extras: {}, kcal, p: 0, c: 0, f: 0, conf: 'A', isDrink: false, createdAt: '' };
}

describe('recommend', () => {
  it('anggaran = sisa kalori dibagi waktu makan yang tersisa', () => {
    const b = slotBudgets(plan, [log('sarapan', 600)], 12);
    expect(b.sarapan.state).toBe('tercatat');
    expect(b.siang.state).toBe('sekarang');
    const sum = b.siang.budget + b.snack_sore.budget + b.malam.budget;
    expect(Math.abs(sum - (plan.targetKcal - 600))).toBeLessThan(3);
  });

  it('memberi 3 saran per waktu makan dan pas anggaran', () => {
    const r = recommend({ foods, profile, plan, todayLogs: [], recentFoodIds: [], now: at(7), seed: 'u1' });
    expect(r).toHaveLength(5);
    for (const s of r) {
      expect(s.suggestions.length).toBe(3);
      for (const g of s.suggestions) expect(g.total.kcal).toBeLessThan(s.budgetKcal * 1.6 + 150);
    }
  });

  it('berganti tiap jam tapi stabil dalam jam yang sama', () => {
    const a = recommend({ foods, profile, plan, todayLogs: [], recentFoodIds: [], now: at(9), seed: 'u1' });
    const b = recommend({ foods, profile, plan, todayLogs: [], recentFoodIds: [], now: new Date(2026, 10, 29, 9, 55), seed: 'u1' });
    const c = recommend({ foods, profile, plan, todayLogs: [], recentFoodIds: [], now: at(10), seed: 'u1' });
    const keys = (x: typeof a) => x.map((s) => s.suggestions.map((g) => g.key).join()).join('|');
    expect(keys(a)).toBe(keys(b));
    expect(keys(a)).not.toBe(keys(c));
  });

  it('mode masak hanya racikan; persona bos condong ke merchant', () => {
    const m = recommend({ foods, profile: { ...profile, prefer: 'masak' }, plan, todayLogs: [], recentFoodIds: [], now: at(12), seed: 'u1' });
    expect(m.every((s) => s.suggestions.every((g) => g.venue === 'racik'))).toBe(true);
    const boss = recommend({ foods, profile: { ...profile, persona: 'bos', prefer: 'beli' }, plan, todayLogs: [], recentFoodIds: [], now: at(12), seed: 'u1' });
    const siang = boss.find((s) => s.slot === 'siang')!;
    expect(siang.suggestions.filter((g) => g.venue === 'merchant').length).toBeGreaterThanOrEqual(2);
  });
});
