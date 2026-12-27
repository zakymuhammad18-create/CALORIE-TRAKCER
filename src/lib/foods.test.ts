import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  completeNutrientsFor, readLabelNumber, buildIndex, editDistance, extraNutrients, FUZZY_MIN_RESULTS, hydrate, normalize, nutrientsFor, portionOptions, search,
  searchDetailed, type Food, type SearchIndex,
} from './foods';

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
  it('tidak mengubah kalori atau makro untuk label maupun estimasi', () => {
    for (const conf of ['AI', 'A', 'U'] as const) {
      for (const kcal of [0, 100, 200, 299, 300, 500, 1200]) {
        const n = { kcal, p: 10, c: 30, f: 4 };
        expect(nutrientsFor({ ...n, b: 'porsi', conf }, 1)).toEqual(n);
      }
    }
    expect(nutrientsFor({ b: 'g', kcal: 400, p: 10, c: 60, f: 12 }, 45))
      .toEqual({ kcal: 180, p: 4.5, c: 27, f: 5.4 });
  });

  it('mempertahankan nol eksplisit dan menolak simpan saat makro belum tersedia', () => {
    const n = { b: 'ml' as const, kcal: 40, p: null, c: 6, f: 0 };
    expect(nutrientsFor(n, 250)).toEqual({ kcal: 100, p: null, c: 15, f: 0 });
    expect(completeNutrientsFor(n, 250)).toBeNull();
    for (const x of [0, -1, Infinity, NaN]) expect(nutrientsFor(n, x)).toBeNull();
    expect(readLabelNumber('1,25')).toBe(1.25);
    expect(readLabelNumber('0')).toBe(0);
    for (const x of [' ', '-1', 'Infinity', '12g']) expect(readLabelNumber(x)).toBeNull();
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

/**
 * Salinan algoritma pencarian SEBELUM pencarian toleran ditambahkan (sinonim lama, semua kata wajib cocok).
 * Dipakai untuk memastikan urutan teratas query normal tidak berubah.
 */
const LEGACY_SYNONYMS: Record<string, string[]> = {
  mekdi: ['mcdonald'], mcd: ['mcdonald'], kfc: ['kfc'], telor: ['telur'], indomi: ['indomie'], aqua: ['air mineral'],
  es: ['es', 'iced'], kopi: ['kopi', 'coffee'], ayam: ['ayam', 'chicken'], sapi: ['sapi', 'beef'], mie: ['mie', 'mi', 'noodle'],
  mi: ['mie', 'mi'], nasgor: ['nasi goreng'], migor: ['mie goreng'], bakwan: ['bakwan', 'bala bala'],
  gorengan: ['gorengan', 'bakwan', 'tahu goreng', 'tempe goreng', 'pisang goreng'], geprek: ['geprek'], starbak: ['starbucks'],
  sbux: ['starbucks'], boba: ['boba', 'bubble'], cokelat: ['chocolate', 'choco', 'coklat', 'cocoa'],
  coklat: ['cokelat', 'chocolate', 'choco', 'cocoa'], choco: ['chocolate', 'cokelat', 'coklat'], chocolate: ['cokelat', 'coklat', 'choco'],
  kue: ['cake', 'kek'], cake: ['kue', 'bolu'], roti: ['bread', 'bun'], susu: ['milk'], keju: ['cheese'], cheese: ['keju'], teh: ['tea'],
  jus: ['juice'], krim: ['cream'], fcm: ['fried chicken master'], hokben: ['hoka hoka bento'], naspad: ['nasi padang'],
  martabak: ['martabak', 'terang bulan'],
};
function legacySearch(index: SearchIndex, query: string, limit = 40): Food[] {
  const groups = normalize(query).split(' ').filter(Boolean).map((t) => [t, ...(LEGACY_SYNONYMS[t] ?? [])]);
  if (groups.length === 0) return [];
  const nq = normalize(query);
  const scored: { f: Food; s: number }[] = [];
  for (let i = 0; i < index.foods.length; i += 1) {
    const key = index.keys[i]!;
    const f = index.foods[i]!;
    const name = index.names[i]!;
    let ok = true;
    let s = 0;
    for (const g of groups) {
      const hit = g.find((t) => key.includes(t));
      if (!hit) { ok = false; break; }
      if (name.startsWith(hit)) s += 6;
      else if (name.includes(` ${hit}`)) s += 4;
      else s += 1;
    }
    if (!ok) continue;
    if (name === nq) s += 20;
    if (f.kcal !== null) s += 5;
    if (f.conf === 'A') s += 2;
    if (f.core) s += 4;
    if (f.custom) s += 6;
    if (!f.m) s += 3;
    if (f.src === 'usda') s -= 12;
    s -= name.length / 40;
    scored.push({ f, s });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((x) => x.f);
}

describe('pencarian toleran (salah ketik, kata ekstra)', () => {
  const ids = (xs: Food[]) => xs.map((f) => f.id);

  it('query normal: urutan teratas sama persis dengan algoritma lama', () => {
    for (const q of [
      'nasi goreng', 'es teh', 'ayam goreng', 'mie ayam', 'kopi susu', 'bakso', 'mekdi', 'telor', 'sate ayam', 'indomie goreng',
      'teh manis', 'martabak manis', 'pisang goreng', 'kopi kenangan', 'mie gacoan', 'nasi padang', 'chatime', 'soto ayam',
    ]) {
      const before = ids(legacySearch(idx, q, 10));
      expect(before.length, q).toBeGreaterThanOrEqual(FUZZY_MIN_RESULTS);
      expect(ids(search(idx, q, 10)), q).toEqual(before);
    }
  });

  it('hasil persis tidak tercampur hasil longgar bila sudah cukup', () => {
    const r = searchDetailed(idx, 'nasi goreng', 60);
    expect(r.exact).toBe(r.items.length);
    expect(r.corrected + r.partial).toBe(0);
    expect(r.corrections).toEqual([]);
  });

  it('salah ketik "nasi gorng" tetap menemukan nasi goreng', () => {
    expect(legacySearch(idx, 'nasi gorng')).toEqual([]);
    const r = searchDetailed(idx, 'nasi gorng', 20);
    expect(r.corrections).toContainEqual({ from: 'gorng', to: 'goreng' });
    expect(r.items.length).toBeGreaterThanOrEqual(10);
    expect(r.items.slice(0, 10).every((f) => normalize(f.n).includes('nasi goreng'))).toBe(true);
  });

  it('salah ketik nama brand: "kopi kenagan" -> Kopi Kenangan', () => {
    expect(foods.some((f) => f.m === 'Kopi Kenangan')).toBe(true);
    const top = search(idx, 'kopi kenagan', 10);
    expect(top.length).toBe(10);
    expect(top.every((f) => f.m === 'Kopi Kenangan')).toBe(true);
    expect(search(idx, 'starbuks', 5).every((f) => /starbucks/i.test(f.m ?? ''))).toBe(true);
  });

  it('mi / mie / salah ketik "gacon" sama-sama menemukan Mie Gacoan', () => {
    for (const q of ['mie gacoan', 'mi gacoan', 'mie gacon']) {
      const top = search(idx, q, 5);
      expect(top.length, q).toBe(5);
      expect(top.every((f) => f.m === 'Mie Gacoan'), q).toBe(true);
    }
  });

  it('kata yang masih diketik tidak "dikoreksi", salah ketik di tengah ketikan tetap terbantu', () => {
    const r = searchDetailed(idx, 'nasi gore', 10);
    expect(r.corrections).toEqual([]);
    expect(r.exact).toBe(10);
    expect(search(idx, 'nasi gorn', 5).every((f) => normalize(f.n).includes('nasi goreng'))).toBe(true);
  });

  it('kata gabungan tanpa spasi dipecah ("nasigoreng", "ayamgeprek")', () => {
    expect(normalize(search(idx, 'nasigoreng', 1)[0]!.n)).toContain('nasi goreng');
    expect(normalize(search(idx, 'ayamgeprek', 1)[0]!.n)).toContain('ayam geprek');
  });

  it('query panjang dengan kata ekstra tetap memberi hasil relevan', () => {
    const q = 'ayam geprek bensu paha level 5';
    expect(legacySearch(idx, q).length).toBeLessThan(FUZZY_MIN_RESULTS);
    const r = searchDetailed(idx, q, 20);
    expect(r.items.length).toBe(20);
    expect(r.partial).toBeGreaterThan(0);
    // hasil persis tetap paling atas
    expect(ids(r.items.slice(0, r.exact))).toEqual(ids(legacySearch(idx, q, r.exact)));
    expect(r.items.slice(0, 10).every((f) => f.m === 'Geprek Bensu' && /paha/i.test(f.n))).toBe(true);

    const nasgor = search(idx, 'nasi goreng spesial telur ceplok pedas', 10);
    expect(legacySearch(idx, 'nasi goreng spesial telur ceplok pedas')).toEqual([]);
    expect(nasgor.length).toBe(10);
    expect(nasgor.every((f) => normalize(f.n).includes('nasi goreng'))).toBe(true);
    expect(nasgor.slice(0, 3).every((f) => /spesial/i.test(f.n) && /telur/i.test(f.n))).toBe(true);

    const indomie = search(idx, 'indomie goreng rasa rendang', 5);
    expect(indomie.every((f) => /indomie/i.test(f.n) && /rendang/i.test(f.n))).toBe(true);
  });

  it('kata terpanjang = kata terlangka tidak membuat hasil longgar kosong ("ayam bakar madu pedas")', () => {
    // "pedas" sekaligus kata terpanjang & terlangka; tidak ada item ayam bakar madu yang memuat "pedas".
    expect(legacySearch(idx, 'ayam bakar madu pedas')).toEqual([]);
    const top = search(idx, 'ayam bakar madu pedas', 10);
    expect(top.length).toBe(10);
    expect(top.slice(0, 5).every((f) => /ayam/i.test(f.n) && /bakar madu/i.test(f.n))).toBe(true);
    // salah ketik di kata langka: hasil "es teh manis" tetap muncul, bukan hanya menu "Gede Banget"
    const esteh = search(idx, 'es teh manis bnget', 5);
    expect(esteh.length).toBe(5);
    expect(esteh.every((f) => normalize(f.n).includes('es teh') && /manis/i.test(f.n))).toBe(true);
  });

  it('padanan Inggris-Indonesia hanya membantu bila hasil persis sedikit', () => {
    expect(normalize(search(idx, 'banana goreng', 1)[0]!.n)).toContain('pisang goreng');
    // "chicken mayo" sudah punya banyak hasil persis -> tidak diperluas ke "ayam"
    expect(ids(search(idx, 'chicken mayo', 10))).toEqual(ids(legacySearch(idx, 'chicken mayo', 10)));
  });

  it('opsi typo/partial false = perilaku ketat lama', () => {
    expect(search(idx, 'nasi gorng', 40, [], { typo: false, partial: false })).toEqual([]);
    const q = 'ayam geprek bensu paha level 5';
    expect(ids(search(idx, q, 40, [], { partial: false }))).toEqual(ids(legacySearch(idx, q, 40)));
  });

  it('query acak tidak menghasilkan apa-apa', () => {
    expect(search(idx, 'xyzqwv')).toEqual([]);
    expect(search(idx, 'qwertyuiop asdfgh')).toEqual([]);
  });

  it('jarak Damerau-Levenshtein', () => {
    expect(editDistance('goreng', 'goreng')).toBe(0);
    expect(editDistance('gorng', 'goreng', 1)).toBe(1);
    expect(editDistance('gorneg', 'goreng', 1)).toBe(1); // tukar 2 huruf
    expect(editDistance('kenagan', 'kenangan', 2)).toBe(1);
    expect(editDistance('abcdef', 'uvwxyz', 1)).toBe(2); // berhenti lebih awal: max + 1
    expect(editDistance('ab', 'abcdef', 2)).toBe(3);
  });

  it('kosakata dibangun sekali di buildIndex', () => {
    expect(idx.vocab?.count.get('goreng')).toBeGreaterThan(100);
    expect(idx.vocab?.count.has('gorng')).toBe(false);
    // indeks tanpa kosakata (dibuat manual) tetap bisa dikoreksi
    const bare: SearchIndex = { foods: idx.foods, keys: idx.keys, names: idx.names };
    expect(ids(search(bare, 'kopi kenagan', 5))).toEqual(ids(search(idx, 'kopi kenagan', 5)));
  });
});

