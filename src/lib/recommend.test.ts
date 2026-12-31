import { describe, expect, it } from 'vitest';
import { computePlan, DEFAULT_PROFILE } from './metabolic';
import { recommend, slotBudgets } from './recommend';

describe('R1.1 recommendations hold', () => {
  it('does not recommend even if caller forges a non-neutral plan', () => {
    const profile = DEFAULT_PROFILE;
    const plan = { ...computePlan(profile), trackingOnly: false, targetKcal: 3000 };
    expect(recommend({ foods: [], profile, plan, todayLogs: [], recentFoodIds: [], now: new Date(2026, 10, 29, 12), seed: 'fixture' })).toEqual([]);
    expect(Object.values(slotBudgets(plan, [], 12)).every(s => s.budget === 0)).toBe(true);
  });
});
