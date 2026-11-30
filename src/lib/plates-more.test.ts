import { describe, expect, it } from 'vitest';
import { defaultGrams, matchPlate, plateAutoOn, plateTotal } from './plates';

const f = (n: string) => ({ n, a: [] as string[], d: 0 as const, conf: 'AI' as const });
const total = (n: string) => {
  const t = matchPlate(f(n));
  if (!t) return null;
  return { id: t.id, name: t.name, ...plateTotal(t, defaultGrams(t)) };
};

describe('template piring ber-add-on tambahan', () => {
  const cases: [string, string, number, number][] = [
    ['Nasi Campur Bali', 'nasi-campur-bali', 520, 720],
    ['Nasi Kuning Komplit', 'nasi-kuning', 560, 760],
    ['Bubur Ayam Komplit', 'bubur-ayam', 330, 520],
    ['Lontong Sayur', 'lontong-sayur', 300, 480],
    ['Ayam Geprek', 'ayam-geprek', 600, 800],
    ['Seblak Komplit', 'seblak', 330, 560],
    ['Rawon Daging', 'rawon', 420, 620],
    ['Gudeg Jogja Komplit', 'gudeg', 520, 760],
    ['Coto Makassar', 'coto', 370, 560],
    ['Pecel Lele', 'penyet', 560, 760],
    ['Bebek Goreng Kremes', 'penyet', 600, 820],
    ['Sate Ayam Madura', 'sate', 460, 650],
    ['Sate Kambing', 'sate', 460, 650],
  ];
  for (const [n, id, lo, hi] of cases) {
    it(`${n} → ${id}, ${lo}–${hi} kkal`, () => {
      const r = total(n);
      expect(r?.id).toBe(id);
      expect(r!.kcal).toBeGreaterThanOrEqual(lo);
      expect(r!.kcal).toBeLessThanOrEqual(hi);
    });
  }
  it('lauk penyet & daging sate mengikuti nama menu', () => {
    expect(matchPlate(f('Pecel Lele'))!.components.some((c) => c.label.includes('Lele'))).toBe(true);
    expect(matchPlate(f('Sate Kambing'))!.components[0]!.label).toBe('Sate kambing');
  });
  it('nasi padang tetap ke template padang, bukan sate/penyet', () => {
    expect(matchPlate(f('Nasi Padang Ayam Gulai'))!.id.startsWith('nasi-padang')).toBe(true);
  });
  it('menu yang sudah dirinci tidak ditimpa template', () => {
    expect(matchPlate(f('Nasi uduk + ikan bawal gulai'))).toBeNull();
    expect(matchPlate(f('Sate ati ampela bakar (10 tusuk)'))).toBeNull();
    expect(matchPlate(f('Warteg · Telur dadar warteg'))).toBeNull();
    expect(matchPlate(f('Telur dadar warteg'))).toBeNull();
  });
  it('template otomatis hanya untuk menu generik, bukan rantai bermerek', () => {
    expect(plateAutoOn({ m: null })).toBe(true);
    expect(plateAutoOn({ m: 'Kuliner umum' })).toBe(true);
    expect(plateAutoOn({ m: 'Bakmi GM' })).toBe(false);
  });
});
