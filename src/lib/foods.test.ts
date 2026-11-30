import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aiBuffer, buildIndex, extraNutrients, hydrate, nutrientsFor, portionOptions, search, type Food } from './foods';

const foods = (JSON.parse(readFileSync('public/foods.json', 'utf8')) as { items: Food[] }).items.map(hydrate);
const idx = buildIndex(foods);

describe('foods', () => {
  it('database termuat dan sebagian besar bergizi', () => {
    expect(foods.length).toBeGreaterThan(6000);
    expect(foods.filter((f) => f.kcal !== null).length).toBeGreaterThan(4800);
  });

  it('gizi per gram dan per porsi', () => {
    const nasi = foods.find((f) => f.id === 'core-nasi-putih')!;
    expect(nutrientsFor(nasi, 200)!.kcal).toBeCloseTo(260, 5);
    const porsi: Food = { ...nasi, b: 'porsi', kcal: 500, p: 20, c: 60, f: 20 };
    expect(nutrientsFor(porsi, 1.5)!.kcal).toBe(750);
    expect(nutrientsFor({ ...nasi, kcal: null }, 100)).toBeNull();
  });

  it('pilihan porsi memakai satuan rumah tangga', () => {
    const telur = foods.find((f) => f.id === 'core-telur-rebus')!;
    expect(portionOptions(telur)[0]!.label).toContain('butir');
  });

  it('tambahan minyak 1 sdm ≈ 119 kkal', () => {
    expect(extraNutrients('minyak', 1).kcal).toBeCloseTo(119.3, 0);
  });

  it('pencarian memahami sebutan sehari-hari', () => {
    expect(search(idx, 'nasi goreng').length).toBeGreaterThan(5);
    expect(search(idx, 'mekdi').some((f) => /mcdonald/i.test(f.m ?? ''))).toBe(true);
    expect(search(idx, 'telor')[0]!.n.toLowerCase()).toContain('telur');
  });

  it('semua makanan punya kalori dan makro lengkap', () => {
    const blank = foods.filter((f) => [f.kcal, f.p, f.c, f.f].some((v) => v === null || v === undefined || !Number.isFinite(v)));
    expect(blank.map((f) => f.n)).toEqual([]);
  });

  it('estimasi AI tidak masuk rekomendasi', () => {
    const ai = foods.filter((f) => f.conf === 'AI');
    expect(ai.length).toBeGreaterThan(1000);
    expect(ai.every((f) => f.rec === 0)).toBe(true);
  });
  it('buffer estimasi AI: +25% di bawah 300 kkal, +75–100 kkal di atasnya', () => {
    expect(aiBuffer(100)).toBe(25);
    expect(aiBuffer(300)).toBe(75);
    expect(aiBuffer(500)).toBe(85);
    expect(aiBuffer(1200)).toBe(100);
    const ai = nutrientsFor({ b: 'porsi', kcal: 400, p: 20, c: 40, f: 15, conf: 'AI' }, 1);
    expect(ai?.kcal).toBe(480);
    expect(ai?.p).toBeCloseTo(24, 5);
    expect(nutrientsFor({ b: 'porsi', kcal: 400, p: 20, c: 40, f: 15, conf: 'A' }, 1)?.kcal).toBe(400);
  });

  it('pencarian brand & sebutan lokal (cokelat pipiltin, fcm)', () => {
    expect(search(idx, 'cokelat pipiltin', 5).some((f) => f.m === 'Pipiltin Cocoa')).toBe(true);
    expect(search(idx, 'fcm', 5).some((f) => f.m === 'Fried Chicken Master')).toBe(true);
  });

  it('nasi padang ayam gulai terkoreksi (±704 kkal per bungkus)', () => {
    const x = foods.find((f) => f.id === 'npcYsmrLA')!;
    expect(nutrientsFor(x, x.sg!)!.kcal).toBeGreaterThan(680);
    expect(nutrientsFor(x, x.sg!)!.kcal).toBeLessThan(730);
  });
});
