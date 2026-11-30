/**
 * F4 — pustaka bersama generator masakan daerah, peranakan & kaki lima.
 * File ini TIDAK menghasilkan item (items() = []); dipakai oleh scripts/gen/f4-*.mjs.
 *
 * Metode: AI Food Decomposition — setiap porsi = jumlah komponen matang (gram) × gizi per 100 g
 * (ING dari lib.mjs + X di bawah; nilai dibulatkan dari USDA FDC SR Legacy / TKPI 2017).
 * Minyak terserap ditulis eksplisit (gorengan 8–15% berat, tumisan 5–10 g/porsi).
 * Varian (lauk × karbo × ukuran) dihitung ulang dari komponen, bukan dikali rata.
 * Item yang nama+merek-nya (atau susunan katanya) sudah ada di database lama dibuang otomatis.
 */
import { readFileSync, existsSync } from 'node:fs';
import { ING, mk } from './lib.mjs';

/** Bahan tambahan per 100 g siap makan: [kcal, protein, karbo, lemak] */
export const X = {
  // ---- unggas & telur
  ayam_suwir: [165, 31, 0, 3.6],
  ayam_kampung: [190, 27, 0, 9],
  ayam_goreng: [260, 27, 0, 16.5], // goreng tanpa tepung, dengan kulit
  ayam_goreng_tepung: [280, 22, 10, 17],
  ayam_bakar: [215, 25, 6, 10], // bumbu kecap/olesan
  ayam_gulai: [215, 22, 3, 13], // daging + sedikit kuah menempel
  ayam_rica: [230, 23, 4, 13.5],
  ayam_betutu: [210, 24, 3, 11.5],
  ayam_sate: [210, 24, 5, 10],
  bebek_goreng: [330, 22, 1, 26.5],
  bebek_bakar: [290, 22, 4, 21],
  ati_ampela: [155, 25, 0.5, 5.5],
  ceker: [215, 19, 0.2, 14.6],
  kulit_ayam_goreng: [450, 20, 12, 36],
  usus_ayam_goreng: [300, 17, 10, 21],
  telur_ceplok: [196, 13.6, 0.8, 15.3],
  telur_dadar: [185, 12, 1.5, 14.5],
  telur_bebek: [185, 13, 1.5, 14],
  telur_balado: [210, 12, 4, 16],
  // ---- sapi, kambing, jeroan
  sapi_rebus: [215, 27, 0, 11.5],
  sapi_semur: [230, 24, 7, 12],
  sapi_sate: [215, 26, 3, 11],
  sapi_goreng_suwir: [300, 30, 4, 18], // empal/dendeng basah
  empal: [280, 27, 8, 15],
  iga_sapi: [290, 24, 0, 21],
  buntut: [262, 30.9, 0, 14.1],
  tetelan: [280, 18, 0, 23],
  babat: [94, 12, 1.6, 4],
  usus_sapi: [190, 13, 0, 15],
  paru_goreng: [270, 20, 6, 19],
  kikil: [150, 30, 0, 3],
  otak_sapi: [151, 11.7, 1, 10.5],
  jeroan: [160, 18, 1, 9],
  kambing_gulai: [200, 25, 0, 11],
  kambing_sate: [210, 26, 1, 11.5],
  tulang_kambing: [180, 20, 0, 11], // daging melekat pada tulang (bagian termakan)
  kornet_sapi: [250, 27, 0, 15],
  sie_reuboh: [300, 22, 1, 23.5],
  dendeng_balado: [380, 40, 15, 17],
  // ---- non-halal (selalu ditandai di nama)
  babi_guling: [300, 25, 0, 22],
  babi_samcan: [420, 16, 0, 39],
  babi_sei: [280, 26, 1, 19],
  babi_saksang: [270, 22, 2, 19.5],
  babi_char_siu: [270, 24, 10, 15],
  // ---- ikan & seafood
  ikan_goreng: [220, 24, 2, 13],
  ikan_bakar: [165, 24, 5, 5.5],
  ikan_kuah: [120, 23, 0, 3], // daging ikan rebus/kuah
  ikan_patin: [140, 18, 0, 7.5],
  ikan_tongkol: [130, 25, 0, 3],
  ikan_mas: [162, 22.9, 0, 7.2],
  lele_goreng: [240, 18, 3, 17.5],
  bandeng: [190, 26, 0, 9],
  ikan_asin: [200, 42, 0, 3],
  teri_goreng: [380, 50, 3, 19],
  cakalang_fufu: [185, 35, 0, 5],
  ikan_asar: [180, 34, 0, 5],
  ikan_gabus: [110, 24, 0, 1.5],
  udang_goreng: [180, 22, 3, 9],
  udang_tepung: [260, 14, 20, 14],
  cumi_goreng: [175, 18, 7, 8.5],
  cumi_tepung: [250, 13, 20, 13],
  kepiting: [85, 18, 0, 1],
  kerang: [148, 25.5, 5, 2],
  kupang: [86, 12, 3.7, 2.2],
  lorjuk: [100, 16, 4, 2],
  pempek_rebus: [200, 8, 38, 1.5],
  pempek_goreng: [255, 8, 38, 7.5],
  siomay_ikan: [150, 9, 20, 3.5],
  tekwan_bola: [140, 9, 22, 1.5],
  otak_otak: [180, 9, 22, 6],
  bakso_urat: [210, 14, 9, 13],
  bakso_ikan: [110, 10, 13, 2],
  bakso_ayam: [180, 12, 11, 9.5],
  bakso_goreng: [270, 10, 22, 16],
  pangsit_goreng: [430, 9, 50, 21],
  pangsit_rebus: [190, 9, 25, 6],
  // ---- kedelai & olahan
  tahu_goreng: [200, 12, 6, 14.5],
  tahu_putih: [80, 8, 2, 4.8],
  tempe_goreng: [300, 19, 12, 20],
  tempe_bacem: [240, 15, 18, 12],
  tempe_mendoan: [280, 13, 22, 16],
  tahu_isi: [230, 7, 20, 13.5],
  oncom: [187, 13, 22, 6],
  perkedel: [220, 4, 22, 13],
  // ---- karbo
  bubur_nasi: [46, 1, 10, 0.1],
  nasi_liwet: [150, 3, 28, 2.5],
  nasi_jagung: [125, 2.8, 27, 0.8],
  roti_cane: [330, 7, 45, 13],
  papeda: [70, 0.1, 17.5, 0.1],
  sagu_lempeng: [360, 0.5, 88, 0.3],
  talas_rebus: [142, 0.5, 34.6, 0.1],
  jagung_bose: [140, 4, 22, 4],
  mi_kuning_basah: [138, 4.5, 25, 2.1],
  mi_goreng_polos: [200, 4.5, 28, 7.5], // mi kuning ditumis minyak + kecap
  bihun_goreng_polos: [180, 1.5, 30, 6],
  kwetiau_goreng_polos: [190, 2, 28, 7.5],
  makaroni_rebus: [158, 5.8, 31, 0.9],
  kerupuk_seblak: [140, 0.5, 33, 0.5], // kerupuk direndam & direbus
  cilok: [180, 2.5, 38, 2],
  cimol: [330, 0.5, 60, 10],
  cireng: [300, 0.5, 52, 10],
  ketan: [180, 3.5, 38, 1.5],
  tiwul: [150, 1, 36, 0.4],
  // ---- sayur & pelengkap
  sayur_mentah: [30, 2, 6, 0.2],
  kangkung: [25, 2.6, 3.7, 0.3],
  pakis: [34, 4.5, 5.5, 0.4],
  daun_pepaya: [80, 8, 12, 2],
  rebung: [27, 2.6, 5, 0.3],
  jengkol_semur: [190, 5, 30, 5.5],
  pete: [142, 8, 15, 5.5],
  gudeg_kering: [190, 2.5, 30, 7],
  gudeg_basah: [140, 2, 20, 6],
  krecek: [200, 9, 12, 13],
  lawar: [170, 10, 8, 11],
  urap: [110, 3, 9, 7],
  sayur_lodeh: [70, 2, 6, 4.5],
  sayur_nangka: [95, 2, 9, 6],
  sambal_goreng_kentang: [210, 4, 22, 12],
  acar: [40, 0.8, 9, 0.2],
  kerupuk: [480, 4, 65, 22],
  emping: [520, 8, 60, 28],
  rempeyek: [500, 13, 45, 30],
  kerupuk_kulit: [540, 60, 0, 33],
  kacang_kedelai_goreng: [470, 35, 30, 23],
  kacang_goreng: [600, 25, 20, 49],
  serundeng: [450, 6, 30, 35],
  abon: [420, 25, 40, 18],
  bawang_goreng_t: [480, 6, 50, 28],
  sambal_matah: [160, 1.5, 8, 14],
  sambal_tomat: [90, 1.5, 9, 5.5],
  sambal_terasi: [120, 3, 12, 7],
  sambal_bawang: [300, 1.5, 9, 29],
  dabu_dabu: [60, 1, 6, 3.5],
  cabai_rawit: [40, 2, 8, 0.4],
  // ---- kuah & bumbu siap saji
  kuah_rawon: [40, 2.5, 2, 2.5],
  kuah_soto_bening: [25, 1.5, 1.5, 1.5],
  kuah_soto_susu: [55, 2, 3, 4], // soto betawi susu+santan sebagian
  kuah_coto: [70, 4, 4, 4.5],
  kuah_konro: [45, 3, 2, 3],
  kuah_kuning: [25, 1, 3, 1],
  kuah_pindang: [20, 1.5, 2.5, 0.5],
  kuah_sate_padang: [90, 2, 9, 5.5],
  kuah_garang_asem: [40, 2, 3, 2],
  kuah_kaldu_sapi: [30, 2.5, 1, 2],
  kuah_bakso: [15, 1, 1, 1],
  kuah_mi_ayam: [20, 1.5, 1, 1.3],
  kuah_tengkleng: [60, 2.5, 3, 4.5],
  kuah_tekwan: [20, 1.2, 2.5, 0.5],
  kuah_seblak: [60, 1, 6, 3.5],
  kuah_kari: [120, 2, 6, 10],
  kuah_pucung: [50, 2, 3, 3.5],
  kuah_pallubasa: [110, 4, 4, 9], // kelapa sangrai
  kuah_timlo: [25, 1.5, 2.5, 1],
  kuah_selat: [70, 1, 12, 2],
  kuah_lontong_sayur: [80, 1.8, 6, 5.5],
  cuko: [160, 0.5, 39, 0.3],
  bumbu_pecel: [400, 15, 25, 27],
  bumbu_kacang_encer: [220, 8, 16, 14], // bumbu kacang diencerkan (gado-gado/ketoprak/siomay)
  bumbu_rujak_petis: [230, 8, 40, 4.5],
  bumbu_rujak_gula: [280, 4, 55, 5.5],
  petis: [200, 15, 35, 0.5],
  kecap_cabai: [180, 2, 42, 0.5],
  saus_padang: [120, 1.5, 15, 6.5],
  bumbu_betutu: [150, 2, 8, 12.5],
  bumbu_taliwang: [180, 2, 10, 14.5],
  bumbu_rica: [160, 2, 8, 13.5],
  bumbu_woku: [80, 1.5, 6, 5.5],
  bumbu_kuning: [100, 1.5, 7, 7.5],
  // ---- manis & minuman
  santan_k: [230, 2.3, 5.5, 24],
  cendol: [100, 0.2, 24.5, 0.2],
  cincau: [30, 0.1, 7, 0.1],
  kolang_kaling: [27, 0.7, 6, 0.2],
  nata_de_coco: [70, 0, 17, 0],
  daging_kelapa_muda: [120, 1.2, 6, 10],
  air_kelapa: [19, 0.7, 3.7, 0.2],
  alpukat_k: [160, 2, 8.5, 14.7],
  nangka: [95, 1.7, 23, 0.6],
  sirup_merah: [260, 0, 65, 0],
  tape_ketan: [170, 3, 38, 0.5],
  roti_tawar_k: [266, 8, 50, 3.3],
  ubi_ungu: [86, 1.6, 20, 0.1],
  es_batu: [0, 0, 0, 0],
};

const r1 = (x) => Math.round(x * 10) / 10;
const vec = (k) => (typeof k === 'string' ? X[k] ?? ING[k] : k);

/** Jumlahkan [[bahan, gram], ...] → { kcal, p, c, f, g, ref } */
export function tot(parts) {
  let k = 0, p = 0, c = 0, f = 0, g = 0;
  const ref = [];
  for (const [ing, grams] of parts) {
    const v = vec(ing);
    if (!v) throw new Error(`F4: bahan tidak dikenal ${ing}`);
    const x = grams / 100;
    k += v[0] * x; p += v[1] * x; c += v[2] * x; f += v[3] * x;
    if (ing !== 'es_batu') g += grams;
    if (grams) ref.push(`${typeof ing === 'string' ? ing.replace(/_/g, ' ') : 'bahan'} ${Math.round(grams)}`);
  }
  return { kcal: Math.round(k), p: r1(p), c: r1(c), f: r1(f), g: Math.round(g), ref: ref.join(' + ') };
}

export const scale = (parts, m) => parts.map(([i, g]) => [i, Math.round(g * m)]);

/** Buat satu item dari komponen. o: { n, cat, v, s, a, d, unit, ai, note, sl } */
export function dish(o, parts) {
  const t = tot(parts);
  const unit = o.unit ?? (/\(1 pcs/.test(o.n) ? 'pcs' : /\(1 tusuk/.test(o.n) ? 'tusuk' : 'porsi');
  const sl = o.sl ?? `1 ${unit} (±${t.g} ${o.d ? 'ml' : 'g'})`;
  const ref = (o.note ? o.note + '; ' : '') + t.ref;
  return mk({
    n: o.n, m: null, cat: o.cat ?? 'Masakan daerah', v: o.v ?? 'umum', b: 'porsi',
    s: o.s ?? ['utama'], d: o.d ? 1 : 0, a: o.a ?? [], sl, sg: t.g,
    kcal: t.kcal, p: t.p, c: t.c, f: t.f, conf: o.ai ? 'AI' : 'B', ref,
  });
}

/**
 * Ekspansi kombinatorial yang dibatasi: base + tiap dimensi [label, parts].
 * spec: { n, base, dims: [[ [label, parts], ... ], ...], ...opsi dish }
 */
export function gen(spec) {
  const out = [];
  const dims = spec.dims ?? [];
  const rec = (i, label, parts) => {
    if (i === dims.length) {
      const n = [spec.n, ...label].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      out.push(dish({ ...spec, n }, parts));
      return;
    }
    for (const [l, p] of dims[i]) rec(i + 1, [...label, l], [...parts, ...(typeof p === 'function' ? p(parts) : p)]);
  };
  rec(0, [], spec.base ?? []);
  return out;
}

/** Pilihan karbo umum. */
export const K = {
  none: [['', []]],
  nasi: [['', []], ['+ nasi', [['nasi', 150]]]],
  nasiOnly: [['+ nasi', [['nasi', 150]]]],
  soto: [['', []], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]],
  sotoK: [['', []], ['+ nasi', [['nasi', 150]]], ['+ ketupat', [['ketupat', 150]]]],
  lontong: [['', []], ['+ lontong', [['lontong', 150]]]],
  ketupat: [['', []], ['+ ketupat', [['ketupat', 150]]]],
  nasiLontong: [['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]],
};
/** Ukuran porsi: dimensi yang mengalikan semua komponen sebelumnya. */
export const SZ = [
  ['', []],
  ['(porsi jumbo)', (prev) => prev.map(([i, g]) => [i, Math.round(g * 0.5)])],
];

// ---------- anti duplikat terhadap database lama ----------
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['dengan', 'pakai', 'porsi', 'biasa', 'warung', 'kaki', 'lima', 'gerobak', 'dan', 'khas', 'ala']);
const bag = (s) => norm(s).split(' ').filter((w) => w && !STOP.has(w)).sort().join(' ');
let OLD = null;
function oldSets() {
  if (OLD) return OLD;
  const exact = new Set();
  const fuzzy = new Set();
  if (existsSync('public/foods.json')) {
    const { items } = JSON.parse(readFileSync('public/foods.json', 'utf8'));
    for (const x of items) {
      if (x.id.startsWith('g')) continue; // hanya database lama (bukan generator)
      exact.add(`${norm(x.n)}|${norm(x.m ?? '')}`);
      if (!x.m) fuzzy.add(bag(x.n));
    }
  }
  OLD = { exact, fuzzy };
  return OLD;
}
/** Buang item yang sudah ada di database lama (nama sama / susunan kata sama) dan duplikat internal. */
export function dedupe(list) {
  const { exact, fuzzy } = oldSets();
  const seen = new Set();
  const out = [];
  for (const x of list) {
    const k = `${norm(x.n)}|${norm(x.m ?? '')}`;
    const b = bag(x.n);
    if (exact.has(k) || fuzzy.has(b) || seen.has(k) || seen.has('b:' + b) || seen.has('id:' + x.id)) continue;
    seen.add(k); seen.add('b:' + b); seen.add('id:' + x.id);
    out.push(x);
  }
  return out;
}

export function items() {
  return [];
}
