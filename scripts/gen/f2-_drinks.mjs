/**
 * F2 — mesin dekomposisi minuman bersama (kopi, teh/boba, cokelat, minuman warung).
 * File ini hanya berisi helper; items() sengaja kosong agar aman dimuat loadGeneratedFoods().
 *
 * Model volume:
 *  - Hot  : cairan = 90% volume gelas (sisa = foam/ruang kosong).
 *  - Iced : cairan = 70% volume gelas (es batu ±30%, 0 kkal).
 *  - Blended (frappe): cairan = 55% volume gelas (sisanya es serut).
 *  - Takaran sirup/bubuk ditulis untuk cairan acuan 245 ml (cup Regular dingin ±350 ml) lalu diskalakan linear.
 *  - 1 pump sirup ≈ 10 ml (Starbucks ≈ 7,5 ml, sudah tercermin lewat skala), 1 shot espresso = 30 ml.
 * Gizi bahan per 100 g/ml: ING (lib.mjs) + vektor V di bawah (USDA SR Legacy / label umum, dibulatkan).
 */
import { mk, ING } from './lib.mjs';

export function items() { return []; }

/** [kcal, p, c, f] per 100 g/ml + label untuk ref */
export const V = {
  aren: [[280, 0.2, 70, 0], 'sirup gula aren'],
  sirup: [[320, 0, 80, 0], 'sirup rasa'],
  fruktosa: [[280, 0, 70, 0], 'sirup fruktosa'],
  gula: [ING.gula, 'gula pasir'],
  gula_aren_padat: [ING.gula_aren, 'gula aren'],
  skm: [ING.skm, 'SKM'],
  krimer: [ING.krimer_kental, 'krimer cair'],
  creamer_bubuk: [[540, 3, 60, 32], 'creamer bubuk'],
  evap: [[134, 6.8, 10, 7.6], 'susu evaporasi'],
  choc_sauce: [[280, 2.5, 62, 2.5], 'saus cokelat'],
  white_choc_sauce: [[400, 4, 60, 16], 'saus white chocolate'],
  caramel: [[350, 1.5, 68, 8], 'saus karamel'],
  coffee_base: [[300, 0.5, 75, 0], 'sirup base frappe'],
  foam: [[220, 3.5, 10, 18.5], 'cream/cheese foam'],
  sea_salt_foam: [[200, 3, 9, 17], 'sea salt cream'],
  whip: [ING.whipped_cream, 'whipped cream'],
  cocoa: [ING.cokelat_bubuk, 'bubuk kakao'],
  choc_premix: [[400, 6, 78, 7], 'bubuk cokelat premix'],
  matcha: [ING.matcha_bubuk, 'bubuk matcha'],
  matcha_premix: [[400, 5, 80, 6.5], 'bubuk matcha premix'],
  taro: [[415, 3, 80, 9], 'bubuk taro premix'],
  redvelvet: [[400, 4, 80, 7], 'bubuk red velvet premix'],
  thai: [[1, 0, 0.3, 0], 'teh thai seduh'],
  teh: [ING.teh_seduh, 'teh seduh'],
  espresso: [ING.espresso, 'espresso'],
  kopi_seduh: [[2, 0.1, 0.3, 0], 'kopi seduh'],
  susu_full: [ING.susu_full, 'susu full cream'],
  susu_oat: [ING.susu_oat, 'susu oat'],
  susu_almond: [ING.susu_almond, 'susu almond'],
  susu_soy: [[43, 3, 3.5, 1.8], 'susu kedelai'],
  susu_skim: [ING.susu_skim, 'susu skim'],
  boba: [ING.boba, 'boba/pearl'],
  brown_syrup: [[300, 0, 75, 0], 'sirup brown sugar'],
  pudding: [[130, 2.5, 22, 3.5], 'pudding'],
  cincau: [[30, 0.1, 7.3, 0], 'grass jelly'],
  nata: [ING.jelly_kelapa, 'nata/coconut jelly'],
  aloe: [[50, 0, 12.5, 0], 'aloe vera'],
  popping: [[80, 0, 20, 0], 'popping boba'],
  red_bean: [[185, 5, 40, 0.4], 'kacang merah manis'],
  yakult: [[70, 1.2, 16, 0], 'yakult'],
  oreo: [[476, 5, 69, 20], 'remahan biskuit cokelat'],
  fruit_syrup: [[250, 0, 62, 0], 'sirup/selai buah'],
  lemon: [[22, 0.4, 7, 0.2], 'perasan lemon'],
  jeruk: [[45, 0.7, 10.4, 0.2], 'perasan jeruk'],
  markisa: [[97, 2.2, 23, 0.7], 'markisa'],
  mangga: [ING.mangga, 'mangga'],
  alpukat: [ING.alpukat, 'alpukat'],
  pisang: [ING.pisang, 'pisang'],
  es_krim: [ING.es_krim, 'es krim'],
  soft_serve: [[180, 4, 26, 6.5], 'soft serve'],
  yogurt: [ING.yogurt_plain, 'yogurt'],
  milo: [[410, 9, 72, 9], 'bubuk Milo'],
  malt_premix: [[410, 9, 72, 9], 'bubuk malt cokelat'],
  biscoff: [[480, 5, 72, 19], 'remahan biskuit karamel'],
  pandan_syrup: [[300, 0, 75, 0], 'sirup pandan'],
  santan: [ING.santan_encer, 'santan'],
  kelapa_muda: [[98, 1, 8, 7], 'daging kelapa muda'],
  air_kelapa: [[19, 0.7, 3.7, 0.2], 'air kelapa'],
  jahe: [[30, 0.5, 7, 0.2], 'air rebusan jahe'],
  susu_bubuk_full: [[496, 26, 38, 27], 'susu bubuk full cream'],
};

const r = (x) => Math.round(x);

/**
 * Hitung minuman dari bagian [[kunciV|vektor, ml/g], ...]. Bagian <0,5 ml dibuang.
 * Mengembalikan item Food porsi minuman.
 */
export function drinkItem(o, parts) {
  let k = 0, p = 0, c = 0, f = 0;
  const refs = [];
  for (const [key, amt] of parts) {
    if (!(amt >= 0.5)) continue;
    const [v, label] = typeof key === 'string' ? (V[key] ?? [ING[key], key.replace(/_/g, ' ')]) : key;
    if (!v) throw new Error(`Bahan tidak dikenal: ${key}`);
    const x = amt / 100;
    k += v[0] * x; p += v[1] * x; c += v[2] * x; f += v[3] * x;
    refs.push(`${label} ${r(amt)}`);
  }
  return mk({
    v: 'merchant', d: 1, s: ['sarapan', 'snack'], ...o,
    kcal: k, p, c, f,
    ref: o.ref ?? refs.join(' + '),
  });
}

const MILK = { full: ['susu_full', ''], oat: ['susu_oat', 'Oat Milk'], almond: ['susu_almond', 'Almond Milk'], soy: ['susu_soy', 'Soy Milk'], skim: ['susu_skim', 'Skim Milk'] };
export const COFFEE_KINDS = new Set(['black', 'latte', 'cap', 'flat', 'frap', 'kopsus']);

/**
 * Bangun satu varian minuman kopi/non-kopi.
 * d   : { n, k, sw:[[key,amt]], ad:[[key,amt]], top:[[key,g]], xs (pengali shot), mr (rasio susu untuk teh susu) }
 * size: { l, ml, shots, noIce }
 */
export function cupVariant(brand, d, size, temp, sugar, milkKey) {
  const hot = temp === 'Hot';
  const L = size.noIce ? size.ml : hot ? size.ml * 0.9 : d.k === 'frap' ? size.ml * 0.55 : size.ml * 0.7;
  const sF = L / 245;
  const parts = [];
  const shots = COFFEE_KINDS.has(d.k) && d.k !== 'kopsus_nc' ? Math.max(0, Math.round((size.shots ?? 1) * (d.xs ?? 1))) : 0;
  const esp = shots * 30;
  if (esp) parts.push(['espresso', esp]);
  let used = esp;
  for (const [key, amt] of d.sw ?? []) { const a = amt * sF * sugar.f; parts.push([key, a]); used += a; }
  for (const [key, amt] of d.ad ?? []) { const a = amt * sF; parts.push([key, a]); used += a * (d.k === 'frap' ? 0.5 : 0.8); }
  const rest = Math.max(0, L - used);
  const mv = MILK[milkKey ?? 'full'][0];
  if (d.k === 'latte' || d.k === 'nc' || d.k === 'kopsus' || d.k === 'frap') parts.push([mv, rest]);
  else if (d.k === 'cap') parts.push([mv, hot ? rest * 0.7 : rest]);
  else if (d.k === 'flat') parts.push([mv, rest * 0.9]);
  else if (d.k === 'tea') parts.push(['teh', rest]);
  else if (d.k === 'teamilk') { const mr = d.mr ?? 0.5; parts.push([mv, rest * mr]); parts.push(['teh', rest * (1 - mr)]); }
  // black: sisa = air (0 kkal)
  for (const [key, g] of d.top ?? []) parts.push([key, g * Math.sqrt(sF)]);
  const tags = [size.l, size.noIce ? null : temp, sugar.l || null, milkKey && milkKey !== 'full' ? MILK[milkKey][1] : null].filter(Boolean);
  const plain = !(d.sw?.length) && !(d.top?.length) && ['black', 'latte', 'cap', 'flat'].includes(d.k);
  return drinkItem({
    n: `${d.n} (${tags.join(', ')})`,
    m: brand.m, cat: brand.cat ?? brand.m,
    a: [...(brand.a ?? []), ...(d.a ?? [])],
    s: d.s ?? brand.s ?? ['sarapan', 'snack'],
    sl: `1 ${size.u ?? 'cup'} ${size.l} (±${size.ml} ml${hot || size.noIce ? '' : ', dengan es'})`,
    sg: r(L),
    conf: plain ? 'B' : 'AI',
  }, parts);
}

export const SUGAR = {
  normal: { l: 'Normal Sugar', f: 1 },
  less: { l: 'Less Sugar', f: 0.5 },
  none: { l: 'No Sugar', f: 0 },
  plain: { l: '', f: 1 },
};

/** Ekspansi menu brand kopi: ukuran × hangat/dingin × gula × susu. */
export function expandBrand(brand) {
  const out = [];
  for (const d of brand.menu) {
    const temps = [];
    if (d.iced !== false) for (const s of brand.sizes.iced) temps.push([s, 'Iced']);
    if (d.hot !== false && brand.sizes.hot) for (const s of brand.sizes.hot) temps.push([s, 'Hot']);
    if (d.k === 'frap') { temps.length = 0; for (const s of brand.sizes.frap ?? brand.sizes.iced) temps.push([s, 'Blended']); }
    for (const s of d.extraSizes ?? []) temps.push([s, 'Iced']);
    const sugars = d.sw?.length ? (d.sugars ?? brand.sugars ?? ['normal', 'less']).map((x) => SUGAR[x]) : [SUGAR.plain];
    const milkable = ['latte', 'cap', 'flat', 'nc', 'kopsus', 'teamilk', 'frap'].includes(d.k) && d.milk !== false;
    const milks = milkable ? (d.milks ?? brand.milks ?? ['full']) : ['full'];
    for (const [size, temp] of temps) for (const sg of sugars) for (const mk2 of milks) {
      out.push(cupVariant(brand, d, size, temp, sg, mk2));
    }
  }
  return out;
}
