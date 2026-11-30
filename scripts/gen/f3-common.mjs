/**
 * F3 (bakery, jajan pasar, oleh-oleh, martabak) — komponen bersama.
 * Bukan generator: items() mengembalikan [] agar loader scripts/gen tetap aman.
 *
 * X = komponen antara per 100 g (sudah matang / siap makan), dirakit dari resep standar
 * dan dicek Atwater (selisih ≤10%). Sumber acuan: USDA SR Legacy (croissant, danish, puff pastry,
 * yeast doughnut, sponge cake, frankfurter, almond, wijen), TKPI 2017 (abon, kue basah), resep toko roti umum.
 */
import { ING, sum, mk } from './lib.mjs';
import { readFileSync } from 'node:fs';

export function items() { return []; }

export const X = {
  air: [0, 0, 0, 0],
  // roti & pastry (matang)
  roti_manis: [300, 8.5, 52, 6.5], // adonan roti manis: terigu, gula 15%, margarin 10%, telur, susu bubuk
  roti_soft: [320, 8.5, 50, 9.5], // roti susu ala Jepang/Korea (tangzhong, mentega)
  roti_gandum: [250, 10, 43, 3.5],
  baguette: [270, 10.5, 54, 1.5],
  croissant: [406, 8.2, 45.8, 21], // USDA croissant butter
  danish: [400, 6, 47, 21],
  puff: [558, 7.4, 45.7, 38.5], // USDA puff pastry baked
  donat: [390, 7, 44, 21], // donat ragi goreng tanpa topping
  donat_kentang: [380, 6, 46, 19],
  glaze: [370, 0, 92, 0.5],
  coating_cok: [540, 4, 60, 32], // cokelat compound celup
  coating_putih: [550, 5, 60, 33],
  // cake
  bolu: [370, 6, 50, 16], // bolu panggang mentega
  sponge: [290, 5.5, 60, 3],
  chiffon: [300, 6, 45, 11],
  lapis_legit: [430, 6, 40, 27], // kuning telur + butter tinggi
  lapis_sby: [380, 6, 45, 19.5],
  brownies: [430, 5, 55, 21],
  brownies_kukus: [360, 5, 52, 15],
  cheesecake: [320, 5.5, 25, 22],
  buttercream: [520, 0.5, 55, 33],
  ganache: [405, 4, 35, 28],
  cc_frosting: [405, 3, 40, 26],
  vla: [130, 3.5, 20, 4],
  custard: [200, 4, 28, 8],
  krim_keju: [330, 5, 20, 26],
  coklat_isi: [450, 4, 62, 21],
  // isian gurih
  abon: [480, 22, 30, 30],
  daging_asap: [140, 18, 3, 6.5],
  sosis_sapi: [295, 11.5, 3.5, 26],
  ragout: [140, 7, 10, 8],
  ayam_suwir: [190, 22, 5, 9],
  tuna_mayo: [250, 14, 3, 20.5],
  // isian manis
  srikaya: [300, 4, 50, 10],
  pasta_kmerah: [240, 5, 52, 1],
  pasta_khijau: [230, 7, 45, 2.5],
  unti: [340, 2, 50, 15], // kelapa parut + gula merah
  dodol: [380, 1.5, 70, 10],
  // kulit / pembungkus
  ketan_santan: [200, 3.5, 36, 4.5],
  kulit_dadar: [200, 6, 30, 6],
  tepung_roti: [390, 13, 72, 5.5],
  kulit_pastel: [400, 8, 55, 16],
  kulit_lumpia: [290, 9, 58, 1.5],
  isi_sayur: [110, 3, 15, 4],
  // topping
  almond: [579, 21, 22, 50],
  wijen: [573, 17.7, 23.5, 49.7],
  kismis: [299, 3.1, 79, 0.5],
  oreo: [480, 5, 69, 20],
  ovomaltine: [530, 4.5, 60, 30],
  susu_bubuk: [496, 26, 38, 27],
  mochi: [235, 4, 52, 1],
  talas: [142, 0.5, 35, 0.1],
  pisang_raja: [120, 1.2, 31, 0.3],
  nangka: [95, 1.7, 23, 0.6],
  durian: [147, 1.5, 27, 5.3],
  keju_mozza: [300, 22, 2.2, 22.4],
  sprinkle: [450, 1, 85, 12],
  kacang_mete: [553, 18, 30, 44],
  kulit_kue_kering: [500, 6, 60, 26], // adonan mentega: terigu, butter, gula halus, kuning telur
};

const ALL = { ...ING, ...X };
const resolve = (parts) => parts.map(([k, g]) => {
  if (typeof k !== 'string') return [k, g];
  const v = ALL[k];
  if (!v) throw new Error(`Komponen F3 tidak dikenal: ${k}`);
  return [v, g];
});

/** Item dari komponen. o.sl wajib bila ingin label khusus; o.sg override berat porsi. */
export function piece(o, parts) {
  const t = sum(resolve(parts));
  const sg = o.sg ?? t.g;
  return mk({
    ...o, kcal: t.kcal, p: t.p, c: t.c, f: t.f, sg,
    sl: o.sl ?? `1 porsi (±${sg} g)`,
    ref: o.ref ?? parts.filter(([k]) => k !== 'air').map(([k, g]) => `${typeof k === 'string' ? k.replace(/_/g, ' ') : 'bahan'} ${g}`).join(' + '),
  });
}

/** Skala daftar komponen. */
export const scale = (parts, k) => parts.map(([i, g]) => [i, Math.round(g * k * 10) / 10]);

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const key = (x) => `${norm(x.n)}|${norm(x.m ?? '')}`;
let OLD = null;
function oldKeys() {
  if (OLD) return OLD;
  try {
    const { items } = JSON.parse(readFileSync('public/foods.json', 'utf8'));
    OLD = new Set(items.filter((x) => !x.id.startsWith('g')).map(key));
  } catch { OLD = new Set(); }
  return OLD;
}
/** Buang item yang nama+merek-nya sudah ada di DB lama, dan duplikat internal. */
export function dedupe(list) {
  const old = oldKeys();
  const seen = new Set();
  const ids = new Set();
  return list.filter((x) => {
    const k = key(x);
    if (old.has(k) || seen.has(k) || ids.has(x.id)) return false;
    seen.add(k); ids.add(x.id);
    return true;
  });
}
