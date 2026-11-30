/**
 * Pustaka bersama untuk generator database (scripts/gen/*.mjs).
 *
 * Setiap generator mengekspor `export function items()` yang mengembalikan array Food.
 * Pakai `ING` (gizi bahan per 100 g/ml) + `sum()` untuk AI Food Decomposition yang konsisten,
 * lalu `mk()` untuk membuat item dengan id stabil (id = hash(merek|nama|basis), awalan "g").
 *
 * Sumber nilai bahan: USDA FoodData Central SR Legacy / TKPI 2017 (dibulatkan).
 * Jangan isi nilai yang tidak diketahui dengan 0 — lebih baik item tidak dibuat.
 */
import { createHash } from 'node:crypto';

/** Gizi per 100 g (atau 100 ml untuk cairan): [kcal, protein, karbo, lemak] */
export const ING = {
  // karbohidrat pokok (matang)
  nasi: [130, 2.7, 28.2, 0.3],
  nasi_merah: [111, 2.6, 23, 0.9],
  nasi_uduk: [165, 3, 28, 4.5],
  nasi_kuning: [160, 3, 28, 4],
  nasi_goreng_polos: [168, 3.2, 26, 5.5],
  lontong: [118, 2, 26, 0.2],
  ketupat: [118, 2, 26, 0.2],
  mi_telur_rebus: [138, 4.5, 25, 2.1],
  mi_instan_matang: [190, 4, 26, 7.5],
  bihun_rebus: [109, 0.9, 25, 0.2],
  kwetiau_rebus: [109, 1.8, 24, 0.2],
  kentang_rebus: [87, 1.9, 20, 0.1],
  kentang_goreng: [312, 3.4, 41, 15],
  singkong_rebus: [160, 1.4, 38, 0.3],
  ubi_rebus: [86, 1.6, 20, 0.1],
  jagung_rebus: [96, 3.4, 21, 1.5],
  roti_tawar: [266, 8, 50, 3.3],
  tepung_terigu: [364, 10.3, 76, 1],
  tepung_beras: [366, 6, 80, 1.4],
  tepung_tapioka: [358, 0.2, 88.7, 0],
  tepung_ketan: [370, 6.7, 80, 1.2],
  // protein (matang polos)
  ayam_dada: [165, 31, 0, 3.6],
  ayam_paha_kulit: [229, 24, 0, 15],
  ayam_sayap_kulit: [254, 24, 0, 17],
  daging_sapi: [250, 26, 0, 15],
  daging_sapi_rendang_mentah: [198, 20, 0, 13],
  kambing: [143, 27, 0, 3],
  ikan_putih: [128, 26, 0, 2.7],
  ikan_lemak: [205, 22, 0, 13],
  udang: [99, 24, 0.2, 0.3],
  cumi: [92, 15.6, 3, 1.4],
  telur: [143, 12.6, 0.7, 9.5],
  telur_puyuh: [158, 13, 0.4, 11],
  tahu: [80, 8, 2, 4.8],
  tempe: [193, 20, 8, 11],
  sosis_ayam: [220, 12, 6, 16],
  bakso_sapi: [190, 12, 10, 11],
  kornet: [250, 27, 0, 15],
  // sayur & buah
  sayur_daun: [25, 2.5, 4, 0.3],
  daun_singkong: [40, 3.7, 7, 0.5],
  nangka_muda: [50, 2, 11, 0.3],
  kol: [25, 1.3, 6, 0.1],
  tauge: [30, 3, 6, 0.2],
  wortel: [41, 0.9, 10, 0.2],
  terong: [25, 1, 6, 0.2],
  buncis: [31, 1.8, 7, 0.2],
  kacang_panjang: [47, 2.8, 8, 0.4],
  labu_siam: [19, 0.8, 4.5, 0.1],
  timun: [15, 0.7, 3.6, 0.1],
  tomat: [18, 0.9, 3.9, 0.2],
  bawang_goreng: [480, 6, 50, 28],
  pisang: [89, 1.1, 23, 0.3],
  mangga: [60, 0.8, 15, 0.4],
  alpukat: [160, 2, 8.5, 14.7],
  // lemak, gula, saus, bumbu
  minyak: [884, 0, 0, 100],
  mentega: [717, 0.9, 0.1, 81],
  margarin: [717, 0.2, 0.7, 80],
  santan_kental: [230, 2.3, 5.5, 24],
  santan_encer: [100, 1, 3, 10],
  gula: [387, 0, 100, 0],
  gula_aren: [375, 0.5, 94, 0],
  madu: [304, 0.3, 82, 0],
  sirup_gula: [260, 0, 65, 0],
  skm: [321, 7.9, 54.4, 8.7],
  kecap_manis: [260, 3, 62, 0],
  saus_sambal: [100, 1, 23, 0.5],
  saus_tomat: [101, 1.2, 25, 0.1],
  mayones: [680, 1, 0.6, 75],
  saus_keju: [180, 6, 8, 14],
  bumbu_kacang: [400, 15, 25, 27],
  sambal_cabai_minyak: [180, 2, 10, 15],
  sambal_hijau_padang: [160, 2, 8, 13.5],
  kuah_gulai: [130, 2, 5, 11.5],
  kuah_kari_santan: [120, 2, 6, 10],
  kuah_bening: [10, 0.5, 1.5, 0.2],
  kuah_soto_santan: [70, 1.5, 3, 6],
  // susu & minuman
  susu_full: [61, 3.2, 4.8, 3.3],
  susu_skim: [34, 3.4, 5, 0.1],
  susu_oat: [48, 1, 7, 1.5],
  susu_almond: [17, 0.6, 0.6, 1.3],
  krimer_kental: [130, 1, 12, 9],
  whipped_cream: [257, 3.2, 12.5, 22],
  espresso: [9, 0.1, 1.7, 0.2],
  teh_seduh: [1, 0, 0.3, 0],
  boba: [150, 0.1, 37, 0],
  jelly_kelapa: [70, 0, 17, 0],
  cokelat_bubuk: [228, 19.6, 57.9, 13.7],
  dark_choc_70: [598, 7.8, 45.9, 42.6],
  dark_choc_55: [546, 4.9, 61, 31],
  milk_choc: [535, 7.7, 59.4, 29.7],
  matcha_bubuk: [324, 30, 39, 5],
  es_krim: [207, 3.5, 23.6, 11],
  yogurt_plain: [61, 3.5, 4.7, 3.3],
  // bakery & kue
  keju_cheddar: [403, 24.9, 1.3, 33.1],
  keju_olahan: [330, 18, 7, 26],
  cream_cheese: [342, 6, 4, 34],
  selai_cokelat: [540, 6, 58, 31],
  selai_buah: [250, 0.4, 65, 0.1],
  meses: [480, 4, 70, 21],
  kacang_tanah: [585, 24, 21.5, 49.7],
  kelapa_parut: [354, 3.3, 15, 33.5],
  kacang_hijau_rebus: [105, 7, 19, 0.4],
  kacang_merah_rebus: [127, 8.7, 22.8, 0.5],
  tape_singkong: [173, 0.5, 42, 0.1],
};

const r1 = (x) => Math.round(x * 10) / 10;

/**
 * Jumlahkan komponen: sum([['nasi', 230], ['ayam_paha_kulit', 90], ...]).
 * Bisa juga [ [kcal,p,c,f]-per-100, gram ] untuk bahan di luar ING.
 * Hasil: { kcal, p, c, f, g } untuk total berat g.
 */
export function sum(parts) {
  let k = 0, p = 0, c = 0, f = 0, g = 0;
  for (const [ing, grams] of parts) {
    const v = typeof ing === 'string' ? ING[ing] : ing;
    if (!v) throw new Error(`Bahan tidak dikenal: ${ing}`);
    const x = grams / 100;
    k += v[0] * x; p += v[1] * x; c += v[2] * x; f += v[3] * x; g += grams;
  }
  return { kcal: Math.round(k), p: r1(p), c: r1(c), f: r1(f), g: Math.round(g) };
}

/** Skala nilai total ke per-100 g (untuk basis g/ml). */
export function per100(t) {
  const x = 100 / t.g;
  return { kcal: Math.round(t.kcal * x), p: r1(t.p * x), c: r1(t.c * x), f: r1(t.f * x) };
}

/**
 * Buat item Food. Wajib: n, kcal, p, c, f. Default: basis porsi, conf AI, venue umum.
 * opsi: m (merek), cat, v, b ('porsi'|'g'|'ml'), s (array slot), d (1 = minuman), a (alias),
 *       sl (label porsi), sg (gram porsi), conf ('A'|'B'|'AI'), ref (asumsi/sumber singkat), u (satuan rumah tangga)
 */
export function mk(o) {
  for (const k of ['kcal', 'p', 'c', 'f']) {
    if (!Number.isFinite(o[k]) || o[k] < 0) throw new Error(`Nilai ${k} tidak valid untuk ${o.n}`);
  }
  const b = o.b ?? 'porsi';
  const m = o.m ?? null;
  const item = {
    id: 'g' + createHash('sha1').update(`${m ?? ''}|${o.n}|${b}`).digest('base64url').slice(0, 8),
    n: o.n,
    m,
    cat: o.cat ?? (m || 'Kuliner Indonesia'),
    b,
    kcal: Math.round(o.kcal),
    p: r1(o.p),
    c: r1(o.c),
    f: r1(o.f),
    conf: o.conf ?? 'AI',
    v: o.v ?? 'umum',
    s: o.s ?? ['utama'],
    d: o.d ? 1 : 0,
    a: o.a ?? [],
    rec: 0,
    src: 'extra',
  };
  if (b === 'porsi') {
    item.sl = o.sl ?? '1 porsi';
    if (o.sg) item.sg = Math.round(o.sg);
  } else {
    item.sg = Math.round(o.sg ?? (item.d ? 250 : 100));
    item.sl = o.sl ?? `1 porsi (${item.sg} ${b})`;
  }
  if (o.ref) item.ref = String(o.ref).slice(0, 160);
  if (o.u) item.u = o.u;
  return item;
}

/** Item porsi dari daftar komponen: mkSum({ n, m, ... }, [['nasi',200], ...]) */
export function mkSum(o, parts) {
  const t = sum(parts);
  const sl = o.sl ?? `1 porsi (±${t.g} ${o.d ? 'ml' : 'g'})`;
  return mk({ ...o, ...t, sl, sg: t.g, ref: o.ref ?? parts.map(([i, g]) => `${typeof i === 'string' ? i.replace(/_/g, ' ') : 'bahan'} ${g}`).join(' + ') });
}
