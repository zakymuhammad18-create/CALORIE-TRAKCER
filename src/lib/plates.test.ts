import { describe, expect, it } from 'vitest';
import type { Food } from './foods';
import {
  defaultGrams, gramsFromExtras, gramsToExtras, matchPlate, PER100, PLATE_ADDONS, plateById, plateLabel, PLATES, plateTotal,
} from './plates';

const food = (n: string, extra: Partial<Food> = {}): Food => ({
  id: n, n, m: null, cat: '', b: 'porsi', kcal: 700, p: 30, c: 80, f: 30, conf: 'B', v: 'padang', s: ['utama'], d: 0, a: [], rec: 0, sl: '1 porsi', ...extra,
});

describe('matchPlate', () => {
  it('mengenali menu piring umum', () => {
    expect(matchPlate(food('Nasi Padang Ayam Gulai'))?.id).toBe('nasi-padang-ayam-gulai');
    expect(matchPlate(food('Nasi padang'))?.id).toBe('nasi-padang-ayam-gulai');
    expect(matchPlate(food('Nasi Padang Rendang'))?.id).toBe('nasi-padang-rendang');
    expect(matchPlate(food('Nasi padang telur balado'))?.id).toBe('nasi-padang-telur-balado');
    expect(matchPlate(food('Nasi Padang Gulai Udang'))?.id).toBe('nasi-padang-seafood');
    expect(matchPlate(food('Nasi padang dendeng balado'))?.id).toBe('nasi-padang-dendeng');
    expect(matchPlate(food('Nasi Rames'))?.id).toBe('nasi-rames');
    expect(matchPlate(food('Nasi warteg (nasi + 2 lauk)'))?.id).toBe('nasi-rames');
    expect(matchPlate(food('Nasi campur'))?.id).toBe('nasi-rames');
    expect(matchPlate(food('Nasi uduk komplit'))?.id).toBe('nasi-uduk-komplit');
    expect(matchPlate(food('Nasi pecel'))?.id).toBe('nasi-pecel');
    expect(matchPlate(food('Nasi goreng spesial'))?.id).toBe('nasi-goreng');
    expect(matchPlate(food('Gado-gado'))?.id).toBe('gado-gado');
    expect(matchPlate(food('Soto ayam lamongan'))?.id).toBe('soto');
    expect(matchPlate(food('Soto betawi'))?.id).toBe('soto-santan');
    expect(matchPlate(food('Bakso urat'))?.id).toBe('bakso');
    expect(matchPlate(food('Mie ayam bakso'))?.id).toBe('mie-ayam');
  });

  it('tidak mengurai data resmi, minuman, produk instan, atau menu lain', () => {
    expect(matchPlate(food('Nasi goreng', { conf: 'A' }))).toBeNull();
    expect(matchPlate(food('Es teh soto', { d: 1 }))).toBeNull();
    expect(matchPlate(food('Indomie goreng rasa soto'))).toBeNull();
    expect(matchPlate(food('Bumbu nasi goreng instan'))).toBeNull();
    expect(matchPlate(food('Keripik bakso'))).toBeNull();
    expect(matchPlate(food('Sate telur puyuh'))).toBeNull();
    expect(matchPlate(food('Lalapan'))).toBeNull();
    expect(matchPlate(food('Nasi putih'))).toBeNull();
  });
});

describe('plateTotal', () => {
  const padang = plateById('nasi-padang-ayam-gulai')!;

  it('nasi padang ayam gulai bawaan ≈ 705 kkal (nasi 130 kkal/100 g)', () => {
    const g = defaultGrams(padang);
    expect(g).toMatchObject({ nasi: 230, lauk: 90, kuah: 60, nangka: 60, 'daun-singkong': 35, 'sambal-hijau': 20, 'sambal-merah': 10 });
    const t = plateTotal(padang, g);
    expect(Math.abs(t.kcal - 705)).toBeLessThanOrEqual(8);
    // makro konsisten dengan energi (Atwater ±10%)
    const atw = 4 * t.p + 4 * t.c + 9 * t.f;
    expect(Math.abs(atw - t.kcal) / t.kcal).toBeLessThan(0.1);
  });

  it('perubahan gram mengubah total secara linear', () => {
    const g = defaultGrams(padang);
    const base = plateTotal(padang, g).kcal;
    const plus = plateTotal(padang, { ...g, nasi: g.nasi! + 100 }).kcal;
    const plus2 = plateTotal(padang, { ...g, nasi: g.nasi! + 200 }).kcal;
    expect(plus - base).toBeCloseTo(PER100.nasi.kcal, 6);
    expect(plus2 - base).toBeCloseTo(2 * (plus - base), 6);
  });

  it('komponen opsional dimatikan mengurangi total', () => {
    const g = defaultGrams(padang);
    const base = plateTotal(padang, g);
    const { 'sambal-hijau': _s, ...noSambal } = g;
    const t = plateTotal(padang, noSambal);
    expect(base.kcal - t.kcal).toBeCloseTo((20 * PER100.sambalHijau.kcal) / 100, 6);
    expect(plateTotal(padang, { ...g, kuah: 0 }).kcal).toBeLessThan(base.kcal);
  });

  it('add-on ikut dihitung, id tak dikenal diabaikan', () => {
    const g = defaultGrams(padang);
    const base = plateTotal(padang, g).kcal;
    expect(plateTotal(padang, { ...g, '+kerupuk': 10 }).kcal - base).toBeCloseTo(52, 6);
    expect(plateTotal(padang, { ...g, 'tidak-ada': 500 }).kcal).toBeCloseTo(base, 6);
  });

  it('label & penyimpanan di extras bisa dibaca ulang', () => {
    const g = { ...defaultGrams(padang), '+perkedel': 50 };
    expect(plateLabel(padang, g)).toMatch(/^Piring: nasi 230 g, ayam gulai 90 g, kuah 60 g/);
    expect(plateLabel(padang, g)).toContain('perkedel 50 g');
    expect(gramsFromExtras({ minyak: 1, ...gramsToExtras(g) })).toEqual(g);
    expect(gramsFromExtras({ minyak: 1 })).toBeNull();
  });
});

describe('data komponen', () => {
  const all = [...PLATES.flatMap((t) => t.components), ...PLATE_ADDONS];

  it('gizi per 100 g lolos Atwater 4-4-9 (±20%) dan tidak ada nol palsu', () => {
    for (const c of all) {
      const { kcal, p, c: k, f } = c.per100;
      expect(kcal, c.label).toBeGreaterThan(0);
      const atw = 4 * p + 4 * k + 9 * f;
      expect(Math.abs(atw - kcal) / kcal, c.label).toBeLessThanOrEqual(0.2);
    }
  });

  it('batas gram masuk akal dan id unik per template', () => {
    for (const t of PLATES) {
      const ids = t.components.map((c) => c.id);
      expect(new Set(ids).size, t.id).toBe(ids.length);
      for (const c of t.components) {
        expect(c.gMin, `${t.id}/${c.id}`).toBeLessThanOrEqual(c.gDefault);
        expect(c.gMax, `${t.id}/${c.id}`).toBeGreaterThanOrEqual(c.gDefault);
        expect(c.step, `${t.id}/${c.id}`).toBeGreaterThan(0);
      }
      expect(plateTotal(t, defaultGrams(t)).kcal, t.id).toBeGreaterThan(150);
    }
  });
});
