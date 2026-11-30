/**
 * F3 — Martabak manis / terang bulan, martabak telur, roti bakar & pisang bakar (kaki lima + Roti Bakar Eddy).
 *
 * Dekomposisi martabak manis loyang reguler (Bangka tebal, Ø ±22 cm, 8 potong):
 *   adonan terigu 250 g + gula 30 g + telur 50 g + air tertahan ±230 g (matang ±560 g),
 *   margarin/mentega oles 45 g + gula tabur 15 g, SKM 30–60 g, topping 50–80 g. Mentega & SKM dihitung eksplisit.
 * Loyang kecil (Ø ±18 cm, 6 potong) ≈ 0,65×; loyang besar ≈ 1,4×; 1 potong = 1/8 loyang reguler.
 * Martabak telur 1 porsi: kulit (terigu 50 g + minyak 5 g), telur, daging cincang 50–80 g, daun bawang/bombay 40 g,
 * minyak goreng terserap ±25–35 g. Semua conf 'AI'.
 */
import { piece, scale, dedupe } from './f3-common.mjs';

const BISCOFF = [584, 3, 57, 38];
const MILO = [410, 8.5, 70, 9];
const TELUR_BEBEK = [185, 13, 1.5, 14];
const ACAR = [30, 0.6, 7, 0.1];

const DOUGH = [['tepung_terigu', 250], ['gula', 30], ['telur', 50], ['air', 230], ['margarin', 45], ['gula', 15]];

const TOP = {
  'cokelat': [['meses', 70], ['skm', 40]],
  'keju': [['keju_olahan', 70], ['skm', 40]],
  'kacang': [['kacang_tanah', 50], ['gula', 10], ['skm', 30]],
  'wijen': [['wijen', 15], ['skm', 30]],
  'susu': [['skm', 60]],
  'pisang': [['pisang', 80], ['skm', 30]],
  'cokelat keju': [['meses', 50], ['keju_olahan', 50], ['skm', 40]],
  'cokelat kacang': [['meses', 50], ['kacang_tanah', 35], ['skm', 40]],
  'keju susu': [['keju_olahan', 60], ['skm', 60]],
  'keju kacang': [['keju_olahan', 50], ['kacang_tanah', 35], ['skm', 40]],
  'cokelat kacang wijen': [['meses', 45], ['kacang_tanah', 30], ['wijen', 10], ['skm', 40]],
  'spesial (cokelat keju kacang wijen)': [['meses', 40], ['keju_olahan', 40], ['kacang_tanah', 30], ['wijen', 10], ['skm', 40]],
  'cokelat pisang': [['meses', 50], ['pisang', 60], ['skm', 30]],
  'keju pisang': [['keju_olahan', 50], ['pisang', 60], ['skm', 30]],
  'cokelat keju pisang': [['meses', 40], ['keju_olahan', 40], ['pisang', 50], ['skm', 30]],
  'keju jagung': [['keju_olahan', 50], ['jagung_rebus', 50], ['skm', 40]],
  'Nutella': [['selai_cokelat', 80], ['mentega', 10]],
  'Nutella keju': [['selai_cokelat', 60], ['keju_olahan', 50], ['mentega', 10]],
  'Ovomaltine': [['ovomaltine', 80], ['mentega', 10]],
  'Ovomaltine keju': [['ovomaltine', 60], ['keju_olahan', 50]],
  'Toblerone': [['milk_choc', 60], ['skm', 30]],
  'Toblerone keju': [['milk_choc', 45], ['keju_olahan', 50], ['skm', 20]],
  'KitKat': [['milk_choc', 60], ['skm', 30]],
  'Silverqueen': [['milk_choc', 60], ['kacang_mete', 10], ['skm', 30]],
  'Oreo': [['oreo', 50], ['skm', 40]],
  'Oreo keju': [['oreo', 40], ['keju_olahan', 50], ['skm', 30]],
  'Oreo cream cheese': [['oreo', 40], ['cc_frosting', 50]],
  'Milo': [[MILO, 40], ['skm', 50]],
  'Milo keju': [[MILO, 30], ['keju_olahan', 50], ['skm', 40]],
  'Biscoff': [[BISCOFF, 70], ['mentega', 5]],
  'matcha': [['coating_putih', 50], ['matcha_bubuk', 3], ['skm', 20]],
  'cream cheese': [['cc_frosting', 70]],
  'ketan hitam susu': [['skm', 50], ['tepung_ketan', 20]],
};
const BASED = ['cokelat', 'keju', 'cokelat keju', 'keju susu', 'Nutella', 'Ovomaltine', 'Oreo', 'cream cheese', 'Toblerone keju', 'Milo'];
const BASES = { 'pandan': [], 'red velvet': [['cokelat_bubuk', 4]], 'green tea': [['matcha_bubuk', 4]], 'black (charcoal)': [], 'ketan hitam': [['tepung_terigu', -60], ['tepung_ketan', 60]] };
const UNITS = [['1 potong', 1 / 8, 'potong'], ['1 loyang kecil', 0.65, 'loyang kecil (6 potong)'], ['1 loyang', 1, 'loyang (8 potong)']];

const merge = (parts) => {
  const m = new Map();
  for (const [k, g] of parts) { const kk = typeof k === 'string' ? k : JSON.stringify(k); m.set(kk, [k, (m.get(kk)?.[1] ?? 0) + g]); }
  return [...m.values()].filter(([, g]) => g > 0);
};

function manis() {
  const o = [];
  const add = (label, parts, aliasExtra = []) => {
    for (const [u, f, ul] of UNITS) {
      const p = scale(parts, f);
      const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
      o.push(piece({ n: `${label} (${u})`, cat: 'Martabak', v: 'kakilima', s: ['snack'], a: ['martabak manis', 'terang bulan', 'martabak bangka', ...aliasExtra], sl: `1 ${ul} (±${g} g)` }, p));
    }
  };
  for (const [t, top] of Object.entries(TOP)) add(`Martabak manis ${t}`, merge([...DOUGH, ...top]));
  for (const [b, adj] of Object.entries(BASES)) for (const t of BASED) add(`Martabak manis ${b} ${t}`, merge([...DOUGH, ...adj, ...TOP[t]]), [b]);
  for (const t of ['cokelat', 'keju', 'cokelat keju', 'spesial (cokelat keju kacang wijen)', 'Nutella', 'Ovomaltine']) {
    const p = scale(merge([...DOUGH, ...TOP[t]]), 1.4);
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `Martabak manis ${t} (1 loyang besar)`, cat: 'Martabak', v: 'kakilima', s: ['snack'], a: ['martabak manis', 'terang bulan'], sl: `1 loyang besar (±${g} g)` }, p));
  }
  // tipis kering
  const TIPIS = [['tepung_terigu', 110], ['gula', 25], ['telur', 25], ['air', 40], ['margarin', 25]];
  const TT = { 'cokelat': [['meses', 40], ['skm', 20]], 'keju': [['keju_olahan', 40], ['skm', 20]], 'cokelat keju': [['meses', 30], ['keju_olahan', 30], ['skm', 20]], 'kacang': [['kacang_tanah', 30], ['skm', 20]], 'Nutella': [['selai_cokelat', 45]], 'Ovomaltine': [['ovomaltine', 45]], 'Oreo': [['oreo', 30], ['skm', 20]], 'Toblerone': [['milk_choc', 35], ['skm', 15]], 'matcha': [['coating_putih', 30], ['matcha_bubuk', 2]], 'KitKat': [['milk_choc', 35], ['skm', 15]] };
  for (const [t, top] of Object.entries(TT)) {
    for (const [u, f] of [['1 potong', 1 / 8], ['1 loyang', 1]]) {
      const p = scale([...TIPIS, ...top], f);
      const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
      o.push(piece({ n: `Martabak tipis kering ${t} (${u})`, cat: 'Martabak', v: 'kakilima', s: ['snack'], a: ['martabak tipis', 'tipker', 'terang bulan tipis'], sl: `${u} (±${g} g)` }, p));
    }
  }
  // mini
  for (const t of ['cokelat', 'keju', 'cokelat keju', 'kacang', 'Nutella', 'Ovomaltine', 'Oreo', 'matcha', 'red velvet cream cheese', 'cokelat kacang']) {
    const top = t === 'red velvet cream cheese' ? TOP['cream cheese'] : TOP[t];
    const p = merge([...scale(DOUGH, 0.11), ...scale(top, 0.14)]);
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `Martabak mini ${t} (1 pcs)`, cat: 'Martabak', v: 'kakilima', s: ['snack'], a: ['martabak mini', 'terang bulan mini'], sl: `1 pcs (±${g} g)` }, p));
  }
  return o;
}

function telur() {
  const o = [];
  const FILL = { 'daging sapi': [['daging_sapi', 50]], 'daging ayam': [['ayam_dada', 50], ['minyak', 2]], 'kornet': [['kornet', 50]], 'sosis': [['sosis_ayam', 50]], 'tuna': [['ikan_putih', 45], ['minyak', 2]], 'keju mozzarella': [['daging_sapi', 40], ['keju_mozza', 30]], 'daging kambing': [['kambing', 50], ['minyak', 3]] };
  const EGG = { '2 telur': [['telur', 100]], '3 telur': [['telur', 150]], 'spesial 4 telur': [['telur', 200]], 'telur bebek 2': [[TELUR_BEBEK, 140]], 'telur bebek 3': [[TELUR_BEBEK, 210]] };
  for (const [fk, fp] of Object.entries(FILL)) {
    for (const [ek, ep] of Object.entries(EGG)) {
      const k = ek.startsWith('spesial') ? 1.5 : 1;
      const parts = merge([['tepung_terigu', 50], ['air', 25], ['minyak', 5], ...ep, ...scale(fp, k), ['sayur_daun', 40], ['minyak', ek.includes('3') || ek.startsWith('spesial') ? 32 : 26]]);
      for (const [u, f, ul] of [['1 porsi', 1, 'porsi (±8–10 potong)'], ['1 potong', 1 / 8, 'potong']]) {
        const p = scale(parts, f);
        const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
        o.push(piece({ n: `Martabak telur ${fk} ${ek} (${u})`, cat: 'Martabak', v: 'kakilima', s: ['utama', 'snack'], a: ['martabak telor', 'martabak asin', 'martabak telur'], sl: `1 ${ul} (±${g} g)` }, p));
      }
    }
  }
  const extras = [
    ['Acar martabak (timun, wortel, cabai rawit)', [[ACAR, 50], ['gula', 3]], 'porsi'],
    ['Kuah cuka martabak', [[[40, 0.3, 10, 0], 40]], 'porsi'],
    ['Martabak Har Palembang (telur bebek + kuah kari kentang)', [['tepung_terigu', 50], ['air', 25], ['minyak', 25], [TELUR_BEBEK, 70], ['kuah_kari_santan', 120], ['kentang_rebus', 40], ['daging_sapi', 10]], 'porsi'],
    ['Martabak mie telur (1 porsi)', [['tepung_terigu', 45], ['air', 20], ['mi_instan_matang', 120], ['telur', 100], ['sayur_daun', 30], ['minyak', 25]], 'porsi'],
    ['Martabak tahu Lamongan (1 porsi)', [['tepung_terigu', 45], ['air', 20], ['tahu', 80], ['telur', 50], ['sayur_daun', 30], ['minyak', 22], [[50, 1, 11, 0.2], 30]], 'porsi'],
    ['Martabak kentang (1 buah)', [['tepung_terigu', 25], ['kentang_rebus', 50], ['daging_sapi', 15], ['telur', 15], ['minyak', 10]], 'buah'],
    ['Martabak telur mini (1 pcs)', [['tepung_terigu', 12], ['air', 6], ['telur', 25], ['daging_sapi', 10], ['sayur_daun', 8], ['minyak', 7]], 'pcs'],
  ];
  for (const [n, p, u] of extras) {
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n, cat: 'Martabak', v: 'kakilima', s: ['utama', 'snack'], a: ['martabak'], sl: `1 ${u} (±${g} g)` }, p));
  }
  return o;
}

function rotiBakar() {
  const o = [];
  const BASE = [['roti_tawar', 100], ['margarin', 15]]; // roti Bandung tebal 2 lembar (1 tangkap)
  const T = {
    'cokelat': [['meses', 25], ['skm', 15]], 'keju': [['keju_olahan', 25], ['skm', 15]], 'cokelat keju': [['meses', 20], ['keju_olahan', 20], ['skm', 15]],
    'srikaya': [['srikaya', 30]], 'stroberi': [['selai_buah', 30]], 'blueberry': [['selai_buah', 30]], 'nanas': [['selai_buah', 30]],
    'kacang': [[[588, 25, 20, 50], 25]], 'cokelat kacang': [['meses', 20], ['kacang_tanah', 12], ['skm', 10]], 'susu': [['skm', 30]],
    'Nutella': [['selai_cokelat', 35]], 'Ovomaltine': [['ovomaltine', 35]], 'Oreo susu': [['oreo', 20], ['skm', 20]], 'Toblerone': [['milk_choc', 30], ['skm', 10]],
    'telur keju (asin)': [['telur', 50], ['keju_olahan', 15], ['mayones', 8]], 'kornet keju (asin)': [['kornet', 30], ['keju_olahan', 15], ['mayones', 8]],
    'sosis keju (asin)': [['sosis_ayam', 30], ['keju_olahan', 15], ['saus_tomat', 8]], 'smoked beef keju (asin)': [['daging_asap', 25], ['keju_olahan', 15], ['mayones', 8]],
    'pisang cokelat keju': [['pisang', 40], ['meses', 15], ['keju_olahan', 15], ['skm', 10]], 'green tea': [['coating_putih', 25], ['matcha_bubuk', 1]],
  };
  for (const [t, top] of Object.entries(T)) {
    const asin = t.includes('asin');
    for (const [u, f] of [['1 porsi', 1], ['setengah porsi', 0.5]]) {
      const p = scale([...BASE, ...top], f);
      const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
      o.push(piece({ n: `Roti bakar Bandung ${t} (${u})`, cat: 'Roti bakar', v: 'kakilima', s: asin ? ['sarapan', 'snack'] : ['snack', 'sarapan'], a: ['roti bakar', 'roti bandung'], sl: `${u} (±${g} g)` }, p));
    }
  }
  const m = 'Roti Bakar Eddy';
  for (const t of ['cokelat', 'keju', 'cokelat keju', 'srikaya', 'stroberi', 'kacang', 'susu', 'telur keju (asin)', 'kornet keju (asin)', 'smoked beef keju (asin)']) {
    const p = [['roti_tawar', 80], ['margarin', 12], ...scale(T[t], 0.9)];
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `Roti Bakar ${t.replace(' (asin)', '')}`, m, cat: m, v: 'merchant', s: ['snack', 'sarapan'], a: ['roti bakar eddy', 'eddy'], sl: `1 porsi (±${g} g)` }, p));
  }
  const PB = { 'cokelat': [['meses', 20], ['skm', 15]], 'keju': [['keju_olahan', 20], ['skm', 15]], 'cokelat keju': [['meses', 15], ['keju_olahan', 15], ['skm', 15]], 'susu': [['skm', 25]], 'gula aren': [['gula_aren', 20]], 'Nutella': [['selai_cokelat', 30]], 'Ovomaltine': [['ovomaltine', 30]], 'srikaya': [['srikaya', 25]] };
  for (const [t, top] of Object.entries(PB)) {
    const p = [['pisang', 150], ['margarin', 10], ...top];
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `Pisang bakar ${t} (1 porsi)`, cat: 'Roti bakar', v: 'kakilima', s: ['snack'], a: ['pisang bakar'], sl: `1 porsi 2 pisang (±${g} g)` }, p));
  }
  return o;
}

export function items() {
  return dedupe([...manis(), ...telur(), ...rotiBakar()]);
}
