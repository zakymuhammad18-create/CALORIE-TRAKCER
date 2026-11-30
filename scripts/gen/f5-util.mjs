/**
 * F5 — helper bersama untuk generator F5 (minimarket & produk kemasan).
 * File ini sengaja mengekspor items() kosong agar aman dibaca loader scripts/gen.
 *
 * Profil kemasan ditulis sebagai [protein, karbo, lemak] per 100 g/ml (nilai tipikal label
 * kategori di Indonesia / USDA). kcal dihitung Atwater 4-4-9 sehingga selalu konsisten.
 */
import { mk, sum } from './lib.mjs';

export function items() {
  return [];
}

const r1 = (x) => Math.round(x * 10) / 10;

/** Item kemasan per bungkus/botol dari profil per 100 g/ml. prof = [p, c, f] */
export function pack(o, prof, grams) {
  const x = grams / 100;
  const p = prof[0] * x, c = prof[1] * x, f = prof[2] * x;
  const kcal = 4 * p + 4 * c + 9 * f;
  return mk({
    v: 'kemasan',
    s: ['snack'],
    conf: 'AI',
    ...o,
    kcal: Math.round(kcal),
    p: r1(p),
    c: r1(c),
    f: r1(f),
    sg: grams,
    ref: o.ref ?? `estimasi label kategori; profil/100 ${o.d ? 'ml' : 'g'}: P${prof[0]} K${prof[1]} L${prof[2]}`,
  });
}

/** Item hidangan dari komponen (ING lib atau vektor [kcal,p,c,f]/100). */
export function dish(o, parts) {
  const t = sum(parts);
  return mk({
    v: 'merchant',
    conf: 'AI',
    ...o,
    kcal: t.kcal,
    p: t.p,
    c: t.c,
    f: t.f,
    sg: t.g,
    sl: o.sl ?? `1 porsi (±${t.g} ${o.d ? 'ml' : 'g'})`,
    ref: o.ref ?? 'dekomposisi: ' + parts.map(([i, g]) => `${typeof i === 'string' ? i.replace(/_/g, ' ') : (i.nm ?? 'bahan')} ${g}`).join(' + '),
  });
}

/** Bahan tambahan per 100 g di luar ING (USDA SR / TKPI, dibulatkan). [kcal, p, c, f] */
export const X = {
  nori: [35, 5.8, 5.1, 0.3],
  tuna_kaleng: [116, 25.5, 0, 0.8],
  salmon: [208, 20, 0, 13],
  beef_slice: [250, 18, 2, 19],
  ayam_teriyaki: [180, 22, 8, 6.5],
  ayam_katsu: [260, 18, 14, 15],
  ayam_karage: [280, 19, 12, 17.5],
  ayam_goreng_tepung: [270, 22, 10, 16],
  ayam_suwir_bumbu: [190, 25, 4, 8],
  telur_dadar: [190, 13, 1, 15],
  sosis_sapi: [290, 11, 4, 26],
  sosis_bakar_jumbo: [260, 11, 7, 21],
  smoked_beef: [150, 19, 3, 7],
  keju_slice: [330, 18, 7, 26],
  selada: [15, 1.4, 2.9, 0.2],
  roti_manis: [300, 8, 52, 6.5],
  roti_gandum: [250, 12, 43, 3.5],
  croissant: [406, 8.2, 45.8, 21],
  donat_goreng: [420, 6, 50, 22],
  bolu: [370, 5.5, 55, 14.5],
  pao_kulit: [250, 7, 50, 2.5],
  siomay_ikan: [190, 11, 18, 8],
  hakau_udang: [170, 7, 25, 4.5],
  lumpia_goreng: [260, 6, 28, 14],
  daikon_rebus: [18, 0.6, 4, 0.1],
  chikuwa: [120, 12, 13, 2],
  bakso_ikan: [110, 10, 12, 2],
  kamaboko: [98, 12, 10, 1],
  tahu_goreng_isi: [200, 10, 12, 12.5],
  kuah_oden: [12, 1, 1.5, 0.2],
  konnyaku: [10, 0.1, 3, 0],
  mochi_isi: [240, 4, 50, 2.5],
  saus_teriyaki: [150, 5, 30, 0.5],
  saus_bbq: [172, 0.8, 41, 0.6],
  saus_mentai: [400, 3, 10, 39],
  kentang_wedges: [190, 3, 28, 7.5],
  buah_potong: [50, 0.6, 12.5, 0.2],
  yogurt_buah: [95, 3, 16, 2],
  edamame: [121, 12, 9, 5.2],
  jagung_manis: [86, 3.3, 19, 1.2],
  pisang_cokelat_goreng: [280, 3, 42, 11.5],
  ubi_cilembu_panggang: [120, 1.5, 28, 0.2],
  rendang_daging: [260, 22, 6, 16.5],
  semur_ayam: [180, 20, 6, 8.5],
  sambal_bawang: [250, 2, 12, 22],
  sambal_matah: [200, 1.5, 8, 18],
  sirup_karamel: [300, 0.5, 75, 0],
  sirup_hazelnut: [280, 0, 70, 0],
  bubuk_taro: [420, 4, 75, 11],
  bubuk_redvelvet: [410, 4, 78, 9],
  bubuk_thai_tea: [400, 1, 90, 4],
  soft_serve: [150, 3.5, 22, 5.5],
  cone_wafer: [417, 8, 80, 7],
};
for (const [k, v] of Object.entries(X)) Object.defineProperty(v, 'nm', { value: k.replace(/_/g, ' '), enumerable: false });
