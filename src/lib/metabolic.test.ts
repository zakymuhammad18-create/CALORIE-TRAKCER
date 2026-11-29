import { describe, expect, it } from 'vitest';
import { ABSOLUTE_FLOOR, DEFAULT_PROFILE, bmr, computePlan, tdee, type Profile } from './metabolic';

const p = (o: Partial<Profile>): Profile => ({ ...DEFAULT_PROFILE, ...o });

describe('metabolic', () => {
  it('Mifflin-St Jeor sesuai rumus', () => {
    // pria 70 kg, 170 cm, 25 th: 700 + 1062.5 - 125 + 5 = 1642.5
    expect(bmr(p({}))).toBeCloseTo(1642.5, 1);
    expect(bmr(p({ sex: 'wanita' }))).toBeCloseTo(1476.5, 1);
    expect(tdee(p({}))).toBeCloseTo(1642.5 * 1.375, 1);
  });

  it('defisit mengikuti laju per minggu', () => {
    const sedang = computePlan(p({ goal: 'diet', dietLevel: 'sedang' }));
    expect(sedang.deltaKcal).toBeLessThan(-500);
    expect(sedang.deltaKcal).toBeGreaterThan(-600);
    const ekstrem = computePlan(p({ goal: 'diet', dietLevel: 'ekstrem', weightKg: 100, heightCm: 180 }));
    expect(ekstrem.deltaKcal).toBeLessThanOrEqual(-1090);
    expect(ekstrem.warnings.some((w) => w.includes('Ekstrem'))).toBe(true);
  });

  it('mode ekstrem tetap tidak menembus lantai mutlak', () => {
    const small = computePlan(p({ sex: 'wanita', weightKg: 50, heightCm: 155, ageYears: 30, activity: 'sedentari', dietLevel: 'ekstrem' }));
    expect(small.targetKcal).toBe(ABSOLUTE_FLOOR.wanita);
    expect(small.floored).toBe(true);
  });

  it('bulking memberi surplus', () => {
    const b = computePlan(p({ goal: 'bulking', bulkLevel: 'standar' }));
    expect(b.deltaKcal).toBeGreaterThan(400);
    expect(b.deltaKcal).toBeLessThan(470);
  });

  it('remaja dibatasi ke defisit ringan', () => {
    const t = computePlan(p({ ageYears: 16, dietLevel: 'ekstrem' }));
    expect(t.deltaKcal).toBeGreaterThan(-300);
  });

  it('makro menjumlah ke target (±20 kkal)', () => {
    const pl = computePlan(p({}));
    expect(Math.abs(pl.proteinG * 4 + pl.carbG * 4 + pl.fatG * 9 - pl.targetKcal)).toBeLessThan(20);
  });

  it('estimasi minggu ke target', () => {
    const pl = computePlan(p({ targetWeightKg: 65, dietLevel: 'sedang' }));
    expect(pl.weeksToTarget).toBeGreaterThanOrEqual(9);
    expect(pl.weeksToTarget).toBeLessThanOrEqual(11);
  });
  it('target kalori manual menggantikan hitungan otomatis', () => {
    const plan = computePlan(p({ customKcal: 2345 }));
    expect(plan.custom).toBe(true);
    expect(plan.targetKcal).toBe(2350);
    expect(computePlan(p({ customKcal: 100 })).targetKcal).toBe(500);
    expect(computePlan(p({ customKcal: null })).custom).toBe(false);
    expect(computePlan(p({ waterTargetMl: 3200 })).waterMl).toBe(3200);
  });
});
