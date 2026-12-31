import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, bmr, computePlan, tdee, type Profile } from './metabolic';

describe('R1.1 metabolic safety hold', () => {
  it('preserves pure Mifflin-St Jeor formula fixture', () => {
    expect(bmr(DEFAULT_PROFILE)).toBeCloseTo(1642.5, 1);
    expect(bmr({ ...DEFAULT_PROFILE, sex: 'wanita' })).toBeCloseTo(1476.5, 1);
    expect(tdee(DEFAULT_PROFILE)).toBeCloseTo(1642.5 * 1.375, 1);
  });
  for (const fixture of [{}, { ageYears: 16 }, { ageYears: NaN }, { goal: 'diet', dietLevel: 'ekstrem', customKcal: 1 }, { goal: 'bulking', bulkLevel: 'agresif', waterTargetMl: 999999 }] as Partial<Profile>[]) {
    it('suppresses automated targets without changing stored fields', () => {
      const p = { ...DEFAULT_PROFILE, ...fixture };
      const before = { ...p };
      const plan = computePlan(p);
      expect(plan.trackingOnly).toBe(true);
      for (const n of [plan.targetKcal, plan.proteinG, plan.carbG, plan.fatG, plan.waterMl, plan.deltaKcal, plan.tdee, plan.bmr]) expect(n).toBe(0);
      expect(plan.weeksToTarget).toBeNull();
      expect(plan.custom).toBe(false);
      expect(p).toEqual(before);
    });
  }
});
