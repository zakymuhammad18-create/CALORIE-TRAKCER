/**
 * F1 — Masakan Padang: lauk per 100 g (+ berat potong), sayur & pelengkap (per 100 g dan per porsi),
 * paket "Nasi Padang + lauk" dengan komponen eksplisit, dan menu rumah makan Padang bermerek.
 *
 * Metode: AI Food Decomposition. Lauk = protein matang (USDA SR Legacy stew/roast, TKPI) + bumbu/kuah
 * yang menempel (gulai, rendang, kalio, balado, bakar, asam padeh, lado mudo) + minyak terserap (goreng).
 * Paket nasi Padang default (riset pilot research/pilot-padang-fcm-pipiltin.md):
 *   nasi 230 g + lauk + kuah gulai 60 g + gulai nangka 60 g + daun singkong 35 g + sambal hijau 20 g + sambal merah 10 g.
 * Nasi dihitung 130 kkal/100 g (USDA, sama dengan ING.nasi).
 */
import { mk, sum, per100, ING } from './lib.mjs';

const A_PADANG = ['nasi padang', 'naspad', 'padang', 'rm padang', 'masakan padang'];

// ---------- vektor per 100 g [kcal, p, c, f] ----------
const V = {
  nasi: [130, 2.7, 28.2, 0.3],
  // protein matang tanpa bumbu (USDA SR Legacy stewed/roasted; TKPI)
  ayam_dada: [184, 27.3, 0, 7.4], // breast meat+skin stewed
  ayam_paha_atas: [232, 23.3, 0, 14.7], // thigh meat+skin stewed
  ayam_paha_bawah: [204, 25.3, 0, 10.6], // drumstick meat+skin stewed
  ayam_sayap: [249, 22.8, 0, 16.8], // wing meat+skin stewed
  ayam_kampung: [195, 26, 0, 10], // ayam kampung, lebih liat & kurang lemak
  sapi: [230, 29, 0, 12.5], // has/sandung lamur braised
  kambing: [190, 25, 0, 10], // kambing dengan sedikit lemak, stew
  paru: [120, 20.4, 0, 3.7],
  babat: [94, 11.7, 2, 4],
  kikil: [160, 25, 0, 6.5],
  usus: [200, 13, 0, 16],
  limpa: [145, 25.1, 0, 4.2],
  otak: [151, 11.7, 0, 10.9],
  hati_sapi: [191, 29.1, 5.1, 5.3],
  ati_ampela: [160, 27, 0.5, 4.6],
  lidah: [284, 19.3, 0, 22.3],
  ikan_kembung: [205, 22, 0, 13],
  tongkol: [132, 28, 0, 1.3],
  kakap: [128, 26.3, 0, 1.7],
  nila: [128, 26.2, 0, 2.7],
  lele: [144, 18.4, 0, 7.6],
  gurame: [130, 22, 0, 4.5],
  bawal: [170, 22, 0, 9],
  patin: [150, 18, 0, 8.5],
  tenggiri: [158, 23.2, 0, 6.3],
  belut: [235, 23.6, 0, 15],
  telur: [155, 12.6, 1.1, 10.6],
  telur_bebek: [185, 13, 1.4, 13.8],
  telur_puyuh: [158, 13, 0.4, 11],
  telur_ikan: [143, 22.3, 1.5, 6.4],
  udang: [99, 24, 0.2, 0.3],
  cumi: [92, 15.6, 3, 1.4],
  tahu: [80, 8, 2, 4.8],
  tempe: [193, 20, 8, 11],
  terong: [25, 1, 6, 0.2],
  jengkol: [140, 6.3, 28.8, 0.1],
  itik: [337, 19, 0, 28.4],
  kentang: [87, 1.9, 20, 0.1],
  // bumbu / kuah yang menempel
  kuah_gulai: ING.kuah_gulai, // 130 kkal
  bumbu_rendang: [380, 5, 14, 34], // santan direduksi sampai berminyak + kelapa + cabai
  kuah_kalio: [200, 3, 7, 18],
  balado: ING.sambal_cabai_minyak, // 180 kkal, minyak ±15%
  lado_mudo: ING.sambal_hijau_padang, // 160 kkal
  bumbu_bakar: [170, 2.5, 8, 14.5], // bumbu gulai kental dioles lalu dibakar
  asam_padeh: [45, 1, 5, 2.5],
  minyak: ING.minyak,
  serundeng_lengkuas: [400, 2, 30, 30],
};

/** Metode masak → komponen per 100 g protein matang. Mengembalikan daftar [vektor, gram]. */
const METODE = {
  gulai: (b) => [[V[b], 100], [V.kuah_gulai, 30]],
  rendang: (b) => [[V[b], 100], [V.bumbu_rendang, 25]],
  kalio: (b) => [[V[b], 100], [V.kuah_kalio, 30]],
  balado: (b) => [[V[b], 100], [V.minyak, 5], [V.balado, 25]],
  bakar: (b) => [[V[b], 100], [V.bumbu_bakar, 15]],
  goreng: (b) => [[V[b], 100], [V.minyak, 8]],
  pop: (b) => [[V[b], 100], [V.minyak, 3]],
  lado_mudo: (b) => [[V[b], 100], [V.minyak, 5], [V.lado_mudo, 25]],
  lengkuas: (b) => [[V[b], 100], [V.minyak, 8], [V.serundeng_lengkuas, 10]],
  asam_padeh: (b) => [[V[b], 100], [V.asam_padeh, 40]],
};
const METODE_KET = {
  gulai: 'kuah gulai 30%', rendang: 'bumbu rendang 25%', kalio: 'kuah kalio 30%', balado: 'minyak 5% + sambal balado 25%',
  bakar: 'bumbu bakar 15%', goreng: 'minyak terserap 8%', pop: 'direbus air kelapa, digoreng sebentar (minyak 3%)',
  lado_mudo: 'minyak 5% + sambal hijau 25%', lengkuas: 'minyak 8% + serundeng lengkuas 10%', asam_padeh: 'kuah asam padeh 40% (tanpa santan)',
};

// ---------- daftar lauk: [nama, basis, metode, gram potong (protein), alias tambahan] ----------
const AYAM_BAGIAN = [
  ['dada', 'ayam_dada', 100], ['paha atas', 'ayam_paha_atas', 90], ['paha bawah', 'ayam_paha_bawah', 70], ['sayap', 'ayam_sayap', 55],
  ['ayam kampung', 'ayam_kampung', 80],
];
const AYAM_METODE = [
  ['Gulai Ayam', 'gulai'], ['Rendang Ayam', 'rendang'], ['Kalio Ayam', 'kalio'], ['Ayam Balado', 'balado'],
  ['Ayam Bakar Padang', 'bakar'], ['Ayam Goreng Padang', 'goreng'], ['Ayam Pop', 'pop'], ['Ayam Lado Mudo (cabe hijau)', 'lado_mudo'],
  ['Ayam Goreng Lengkuas', 'lengkuas'],
];

const LAUK = [];
for (const [bag, base, g] of AYAM_BAGIAN) {
  for (const [nm, met] of AYAM_METODE) LAUK.push([`${nm} (${bag})`, base, met, g, ['ayam', bag]]);
}
const L = (n, base, met, g, a = []) => LAUK.push([n, base, met, g, a]);
// sapi & kambing
L('Rendang Daging Sapi (potong besar)', 'sapi', 'rendang', 85, ['randang', 'rendang']);
L('Gulai Daging Sapi', 'sapi', 'gulai', 70, ['gulai daging']);
L('Kalio Daging Sapi', 'sapi', 'kalio', 75, ['kalio']);
L('Daging Sapi Balado', 'sapi', 'balado', 60, ['daging balado']);
L('Daging Sapi Lado Mudo', 'sapi', 'lado_mudo', 60, ['daging cabe hijau']);
L('Rendang Kambing', 'kambing', 'rendang', 75, ['randang kambiang']);
L('Gulai Kambing Padang', 'kambing', 'gulai', 80, ['gulai kambiang']);
L('Kalio Kambing', 'kambing', 'kalio', 75);
// jeroan
L('Gulai Paru', 'paru', 'gulai', 60, ['paru']);
L('Paru Balado', 'paru', 'balado', 50, ['paru']);
L('Rendang Paru', 'paru', 'rendang', 50, ['paru']);
L('Gulai Babat', 'babat', 'gulai', 70, ['babat']);
L('Babat Balado', 'babat', 'balado', 60, ['babat']);
L('Gulai Kikil (tunjang)', 'kikil', 'gulai', 70, ['tunjang', 'kikil']);
L('Kikil Balado', 'kikil', 'balado', 60, ['tunjang balado']);
L('Gulai Usus Sapi', 'usus', 'gulai', 60, ['usus', 'iso']);
L('Gulai Limpa', 'limpa', 'gulai', 60, ['limpa']);
L('Limpa Goreng Padang', 'limpa', 'goreng', 50, ['limpa']);
L('Gulai Otak Sapi', 'otak', 'gulai', 70, ['otak']);
L('Otak Goreng Padang', 'otak', 'goreng', 60, ['otak']);
L('Gulai Hati Sapi', 'hati_sapi', 'gulai', 60, ['hati']);
L('Hati Sapi Balado Padang', 'hati_sapi', 'balado', 55, ['hati balado']);
L('Rendang Hati Sapi', 'hati_sapi', 'rendang', 55, ['hati']);
L('Gulai Ati Ampela', 'ati_ampela', 'gulai', 60, ['ati ampela']);
L('Ati Ampela Balado Padang', 'ati_ampela', 'balado', 55, ['ati ampela']);
L('Gulai Lidah Sapi', 'lidah', 'gulai', 60, ['lidah']);
L('Lidah Sapi Balado Padang', 'lidah', 'balado', 55, ['lidah']);
// ikan
for (const [ikan, base, g, mets] of [
  ['Kembung', 'ikan_kembung', 90, ['gulai', 'balado', 'asam_padeh', 'lado_mudo']],
  ['Tongkol', 'tongkol', 80, ['gulai', 'balado', 'asam_padeh', 'goreng', 'lado_mudo']],
  ['Kakap (potong)', 'kakap', 100, ['gulai', 'bakar', 'goreng', 'asam_padeh', 'balado']],
  ['Nila', 'nila', 110, ['gulai', 'balado', 'goreng', 'lado_mudo']],
  ['Lele', 'lele', 90, ['goreng', 'balado', 'lado_mudo', 'gulai']],
  ['Gurame', 'gurame', 130, ['goreng', 'bakar', 'balado']],
  ['Bawal', 'bawal', 110, ['goreng', 'bakar', 'balado', 'gulai']],
  ['Patin', 'patin', 100, ['gulai', 'asam_padeh', 'bakar']],
  ['Tenggiri', 'tenggiri', 80, ['gulai', 'balado', 'goreng']],
  ['Belut', 'belut', 50, ['balado', 'goreng']],
]) {
  const nmet = { gulai: 'Gulai Ikan X', balado: 'Ikan X Balado Padang', asam_padeh: 'Asam Padeh Ikan X', lado_mudo: 'Ikan X Lado Mudo', goreng: 'Ikan X Goreng Padang', bakar: 'Ikan X Bakar Padang' };
  for (const met of mets) {
    let n = nmet[met].replace('X', ikan);
    if (ikan === 'Belut') n = n.replace('Ikan ', '');
    L(n, base, met, g, ['ikan', ikan.toLowerCase().replace(/ \(.*\)/, '')]);
  }
}
// telur, seafood, nabati, itik
L('Gulai Telur Ayam', 'telur', 'gulai', 55, ['telur']);
L('Rendang Telur', 'telur', 'rendang', 55, ['telur rendang']);
L('Telur Lado Mudo', 'telur', 'lado_mudo', 55, ['telur cabe hijau']);
L('Gulai Telur Bebek', 'telur_bebek', 'gulai', 65, ['telur itik']);
L('Telur Bebek Balado Padang', 'telur_bebek', 'balado', 65, ['telur itik']);
L('Telur Puyuh Balado Padang (5 butir)', 'telur_puyuh', 'balado', 50, ['puyuh']);
L('Gulai Telur Puyuh (5 butir)', 'telur_puyuh', 'gulai', 50, ['puyuh']);
L('Gulai Telur Ikan', 'telur_ikan', 'gulai', 60, ['telur ikan']);
L('Udang Lado Mudo', 'udang', 'lado_mudo', 60, ['udang cabe hijau']);
L('Udang Goreng Padang', 'udang', 'goreng', 60, ['udang']);
L('Gulai Udang Galah', 'udang', 'gulai', 90, ['udang besar']);
L('Cumi Balado Padang', 'cumi', 'balado', 70, ['cumi']);
L('Cumi Lado Mudo', 'cumi', 'lado_mudo', 70, ['cumi cabe hijau']);
L('Gulai Tahu Padang', 'tahu', 'gulai', 60, ['tahu']);
L('Tahu Goreng Padang', 'tahu', 'goreng', 50, ['tahu']);
L('Tahu Lado Mudo', 'tahu', 'lado_mudo', 50, ['tahu cabe hijau']);
L('Tempe Goreng Padang', 'tempe', 'goreng', 40, ['tempe']);
L('Tempe Lado Mudo', 'tempe', 'lado_mudo', 40, ['tempe cabe hijau']);
L('Terong Balado Padang', 'terong', 'balado', 80, ['terung balado', 'terong']);
L('Terong Lado Mudo', 'terong', 'lado_mudo', 80, ['terong cabe hijau']);
L('Gulai Terong', 'terong', 'gulai', 80, ['terong']);
L('Rendang Jengkol', 'jengkol', 'rendang', 50, ['jariang']);
L('Gulai Jengkol', 'jengkol', 'gulai', 50, ['jariang']);
L('Jengkol Balado Padang', 'jengkol', 'balado', 50, ['jariang']);
L('Gulai Itik', 'itik', 'gulai', 80, ['gulai bebek', 'itiak']);
L('Itik Lado Mudo (Itiak Lado Mudo)', 'itik', 'lado_mudo', 80, ['bebek cabe hijau', 'itiak lado mudo']);
L('Bebek Balado Padang', 'itik', 'balado', 80, ['itik balado']);
L('Kentang Balado Padang', 'kentang', 'balado', 70, ['kentang']);

// lauk khusus (komponen ditulis langsung, gram total = berat yang dimakan)
const KHUSUS = [
  ['Gulai Kepala Ikan Kakap (bagian yang dimakan)', [[V.kakap, 110], [V.ikan_kembung, 10], [V.kuah_gulai, 90]], ['kepala kakap', 'gulai kepala ikan']],
  ['Dendeng Lambok', [[[330, 45, 2, 16], 40], [V.minyak, 4], [V.lado_mudo, 25]], ['dendeng']],
  ['Dendeng Kering Balado', [[[330, 45, 2, 16], 35], [V.minyak, 4], [V.balado, 15]], ['dendeng']],
  ['Paru Goreng Padang (kering)', [[V.paru, 70], [V.minyak, 7]], ['paru goreng']],
  ['Telur Dadar Padang (1 potong tebal)', [[V.telur, 60], [[30, 1.3, 6.5, 0.2], 15], [V.minyak, 10]], ['telur dadar barendo', 'dadar padang']],
  ['Telur Barendo', [[V.telur, 50], [V.minyak, 12]], ['telur renda']],
  ['Gulai Tambusu (usus isi telur)', [[V.usus, 40], [V.telur, 40], [V.kuah_gulai, 30]], ['tambusu']],
  ['Gulai Cincang Sapi', [[V.sapi, 60], [V.kikil, 20], [V.kuah_gulai, 40]], ['cincang']],
  ['Gulai Cumi Isi Tahu Telur', [[V.cumi, 60], [V.tahu, 20], [V.telur, 15], [V.kuah_gulai, 30]], ['cumi isi']],
  ['Ikan Bilih Goreng Balado (1 porsi kecil)', [[[220, 20, 0, 15], 40], [V.minyak, 6], [V.balado, 10]], ['bilih', 'ikan bilih']],
  ['Ikan Bilih Goreng Kering', [[[220, 20, 0, 15], 40], [V.minyak, 8]], ['bilih', 'ikan bilih']],
  ['Teri Balado Kacang', [[[300, 50, 0, 10], 15], [ING.kacang_tanah, 10], [V.minyak, 4], [V.balado, 10]], ['teri kacang balado']],
  ['Belut Lado Mudo', [[V.belut, 50], [V.minyak, 4], [V.lado_mudo, 15]], ['belut cabe hijau']],
  ['Perkedel Jagung Padang', [[[96, 3.4, 21, 1.5], 30], [ING.tepung_terigu, 8], [V.telur, 5], [V.minyak, 6]], ['bakwan jagung', 'perkedel jagung']],
  ['Kering Kentang Balado', [[ING.kentang_goreng, 30], [V.balado, 8], [ING.gula, 3]], ['kentang mustofa', 'kering kentang']],
  ['Rendang Suwir Sapi', [[V.sapi, 40], [V.bumbu_rendang, 15]], ['rendang suwir', 'abon rendang']],
];

const fmt = (x) => Math.round(x);
function laukTotal(base, met, g) {
  const parts = METODE[met](base).map(([v, w]) => [v, (w * g) / 100]);
  return sum(parts);
}

/** Semua lauk generik sebagai {n, t (total satu potong), sl, ref, a} */
function semuaLauk() {
  const out = [];
  for (const [n, base, met, g, a] of LAUK) {
    const t = laukTotal(base, met, g);
    const unit = /\(\d+ butir\)/.test(n) ? `1 porsi (±${t.g} g)` : `1 potong (±${t.g} g)`;
    out.push({ n, t, sl: unit, ref: `${base.replace(/_/g, ' ')} matang ${g} g + ${METODE_KET[met]}; USDA/TKPI`, a, met });
  }
  for (const [n, parts, a] of KHUSUS) {
    const t = sum(parts);
    out.push({ n, t, sl: `1 potong/porsi (±${t.g} g)`, ref: 'dekomposisi komponen; USDA/TKPI', a, met: 'khusus' });
  }
  return out;
}

// ---------- sayur & pelengkap: [nama, vektor per 100 g, label porsi, gram porsi, alias] ----------
const SAYUR = [
  ['Gulai Nangka (cubadak)', [95, 1.7, 9, 6], '1 porsi siram', 60, ['sayur nangka', 'gulai cubadak', 'nangka padang']],
  ['Daun Singkong Rebus Padang', [55, 5.4, 7.4, 1.1], '1 genggam', 35, ['daun ubi', 'daun singkong']],
  ['Gulai Daun Singkong', [85, 4, 6.4, 5.3], '1 porsi siram', 60, ['gulai daun ubi']],
  ['Gulai Nangka + Daun Singkong (sayur campur)', [82, 2.8, 8.2, 4.2], '1 porsi siram', 95, ['sayur padang', 'sayur campur padang']],
  ['Gulai Pakis', [80, 2.5, 6.5, 5.2], '1 porsi', 60, ['gulai paku', 'pakis']],
  ['Gulai Rebung', [75, 2, 6, 5], '1 porsi', 60, ['rebung']],
  ['Gulai Kol Padang', [70, 1.6, 6.5, 4.6], '1 porsi', 60, ['sayur kol', 'gulai kubis']],
  ['Gulai Buncis Padang', [80, 2.1, 7, 5], '1 porsi', 60, ['sayur buncis']],
  ['Gulai Kacang Panjang', [82, 2.4, 7.2, 5], '1 porsi', 60, ['sayur kacang panjang']],
  ['Gulai Labu Siam', [65, 1.4, 5, 4.6], '1 porsi', 60, ['sayur labu']],
  ['Daun Pepaya Rebus Padang', [87, 8, 11.9, 2], '1 genggam', 30, ['daun pepaya']],
  ['Sambal Hijau Padang (lado mudo)', V.lado_mudo, '1 sdm', 20, ['sambal ijo', 'lado mudo', 'sambal cabe hijau']],
  ['Sambal Merah Balado Padang', V.balado, '1 sdm', 10, ['sambal balado', 'lado merah']],
  ['Sambal Lado Tanak (sambal santan)', [150, 2.5, 8, 12], '1 sdm', 20, ['lado tanak']],
  ['Sambal Lado Teri', [300, 25, 10, 18], '1 sdm', 15, ['sambal teri']],
  ['Sambal Hijau Teri Padang', [220, 13, 8, 15.5], '1 sdm', 20, ['sambal ijo teri']],
  ['Kuah Gulai Siraman Padang', V.kuah_gulai, '1 sendok sayur', 60, ['kuah gulai', 'kuah santan', 'siram kuah']],
  ['Kuah Rendang Siraman (bumbu rendang)', V.bumbu_rendang, '1 sdm', 15, ['bumbu rendang', 'kuah rendang']],
  ['Kuah Kalio / Kari Siraman', V.kuah_kalio, '1 sendok sayur', 50, ['kuah kari', 'kuah kalio']],
  ['Kuah Asam Padeh', V.asam_padeh, '1 sendok sayur', 60, ['asam padeh']],
  ['Kerupuk Jangek (kulit sapi)', [520, 58, 2, 31], '1 genggam', 15, ['jangek', 'kerupuk kulit']],
  ['Kerupuk Merah Padang', [500, 2, 70, 24], '2 keping', 10, ['kerupuk merah']],
  ['Kerupuk Sanjai Balado', [520, 1.5, 62, 29], '1 genggam', 25, ['sanjai', 'keripik balado']],
  ['Peyek Kacang Padang', [490, 13, 45, 29], '1 keping', 20, ['rempeyek', 'peyek']],
  ['Peyek Ikan Bilih', [480, 16, 42, 27.5], '1 keping', 20, ['peyek bilih']],
  ['Emping Melinjo Padang', [480, 12, 63, 20], '5 keping', 15, ['emping']],
  ['Acar Timun Wortel Padang', [40, 0.7, 9, 0.1], '1 porsi', 30, ['acar']],
  ['Lalapan Timun Kol Padang', [18, 0.9, 4, 0.1], '1 porsi', 40, ['lalapan']],
  ['Gulai Kentang Padang', [105, 1.9, 13.5, 5], '1 porsi', 70, ['kentang gulai']],
  ['Gulai Toco Kacang Merah', [120, 5, 14, 5], '1 porsi', 60, ['kacang merah gulai']],
];

// ---------- paket nasi Padang ----------
const PAKET_LAUK = [
  'Gulai Ayam (dada)', 'Gulai Ayam (paha atas)', 'Gulai Ayam (paha bawah)', 'Gulai Ayam (sayap)',
  'Rendang Ayam (dada)', 'Rendang Ayam (paha atas)', 'Ayam Balado (dada)', 'Ayam Balado (paha atas)',
  'Ayam Bakar Padang (dada)', 'Ayam Bakar Padang (paha atas)', 'Ayam Bakar Padang (paha bawah)',
  'Ayam Goreng Padang (dada)', 'Ayam Goreng Padang (paha atas)', 'Ayam Goreng Padang (paha bawah)', 'Ayam Goreng Padang (sayap)',
  'Ayam Pop (dada)', 'Ayam Pop (paha atas)', 'Ayam Lado Mudo (cabe hijau) (dada)', 'Ayam Lado Mudo (cabe hijau) (paha atas)',
  'Kalio Ayam (paha atas)', 'Ayam Goreng Lengkuas (paha atas)', 'Ayam Goreng Lengkuas (dada)',
  'Rendang Daging Sapi (potong besar)', 'Gulai Daging Sapi', 'Kalio Daging Sapi', 'Daging Sapi Balado',
  'Rendang Kambing', 'Gulai Kambing Padang', 'Dendeng Lambok', 'Dendeng Kering Balado',
  'Gulai Paru', 'Paru Balado', 'Paru Goreng Padang (kering)', 'Gulai Babat', 'Gulai Kikil (tunjang)', 'Gulai Usus Sapi',
  'Gulai Limpa', 'Gulai Otak Sapi', 'Gulai Hati Sapi', 'Gulai Ati Ampela', 'Gulai Tambusu (usus isi telur)', 'Gulai Cincang Sapi',
  'Gulai Kepala Ikan Kakap (bagian yang dimakan)', 'Gulai Ikan Kakap (potong)', 'Ikan Kakap (potong) Bakar Padang',
  'Gulai Ikan Kembung', 'Ikan Kembung Balado Padang', 'Asam Padeh Ikan Tongkol', 'Gulai Ikan Tongkol', 'Ikan Tongkol Balado Padang',
  'Ikan Nila Goreng Padang', 'Ikan Nila Balado Padang', 'Ikan Lele Goreng Padang', 'Ikan Lele Lado Mudo', 'Ikan Gurame Bakar Padang',
  'Ikan Bawal Bakar Padang', 'Gulai Ikan Patin', 'Asam Padeh Ikan Patin', 'Gulai Ikan Tenggiri', 'Belut Balado Padang',
  'Ikan Bilih Goreng Balado (1 porsi kecil)', 'Gulai Telur Ayam', 'Rendang Telur', 'Telur Dadar Padang (1 potong tebal)',
  'Telur Bebek Balado Padang', 'Gulai Telur Ikan', 'Udang Lado Mudo', 'Gulai Udang Galah', 'Cumi Balado Padang',
  'Gulai Cumi Isi Tahu Telur', 'Gulai Tahu Padang', 'Tempe Lado Mudo', 'Terong Balado Padang', 'Rendang Jengkol',
  'Gulai Itik', 'Itik Lado Mudo (Itiak Lado Mudo)', 'Gulai Lidah Sapi', 'Hati Sapi Balado Padang', 'Rendang Paru', 'Kikil Balado',
];

const nmPendek = (n) => n.replace(/ \((potong besar|bagian yang dimakan|1 porsi kecil|1 potong tebal|kering|usus isi telur|cabe hijau|Itiak Lado Mudo)\)/g, '').replace(/ Padang\b/g, '').replace(/\s+/g, ' ').trim();

export function items() {
  const out = [];
  const lauk = semuaLauk();
  const byName = new Map(lauk.map((x) => [x.n, x]));

  // 1. Lauk per 100 g dengan berat potong
  for (const x of lauk) {
    const v = per100(x.t);
    out.push(mk({
      n: x.n, ...v, b: 'g', sg: x.t.g, sl: x.sl, v: 'padang', cat: 'Masakan Padang', s: ['utama'],
      a: [...A_PADANG, ...x.a], conf: 'B', ref: x.ref,
    }));
  }

  // 2. Sayur & pelengkap: per 100 g dan per porsi
  for (const [n, vec, lab, g, a] of SAYUR) {
    const t = sum([[vec, g]]);
    out.push(mk({ n, kcal: vec[0], p: vec[1], c: vec[2], f: vec[3], b: 'g', sg: g, sl: `${lab} (±${g} g)`, v: 'padang', cat: 'Masakan Padang', s: ['utama'], a: [...A_PADANG, ...a], conf: 'B', ref: 'TKPI/USDA; per 100 g' }));
    out.push(mk({ n: `${n} — ${lab} (${g} g)`, ...t, sl: `${lab} (±${g} g)`, sg: g, v: 'padang', cat: 'Masakan Padang', s: ['utama'], a: [...A_PADANG, ...a, 'add on', 'tambahan'], conf: 'B', ref: `${g} g; TKPI/USDA` }));
  }

  // 3. Paket nasi Padang (komponen eksplisit)
  const KUAH = [V.kuah_gulai, 60], NANGKA = [[95, 1.7, 9, 6], 60], DAUN = [[55, 5.4, 7.4, 1.1], 35], SH = [V.lado_mudo, 20], SM = [V.balado, 10];
  const PERKEDEL = [[195, 4, 20, 11.2], 50], TELUR_BALADO = laukTotal('telur', 'balado', 55);
  const VARIAN = [
    ['lengkap', 230, true, null, 'nasi 230 + lauk + kuah 60 + nangka 60 + daun singkong 35 + sambal hijau 20 + sambal merah 10'],
    ['tanpa kuah', 230, false, null, 'nasi 230 + lauk + nangka 60 + daun singkong 35 + sambal 30; tanpa siraman kuah'],
    ['nasi setengah', 115, true, null, 'nasi 115 + lauk + kuah 60 + nangka 60 + daun singkong 35 + sambal 30'],
    ['nasi tambah', 345, true, null, 'nasi 345 (tambah ½ porsi) + lauk + kuah 60 + sayur 95 + sambal 30'],
    ['lauk 2: + perkedel', 230, true, 'perkedel', 'paket lengkap + perkedel kentang 50 g'],
  ];
  for (const ln of PAKET_LAUK) {
    const lk = byName.get(ln);
    if (!lk) throw new Error(`lauk paket tidak ada: ${ln}`);
    const laukPart = [[[lk.t.kcal * 100 / lk.t.g, lk.t.p * 100 / lk.t.g, lk.t.c * 100 / lk.t.g, lk.t.f * 100 / lk.t.g], lk.t.g]];
    for (const [vn, nasiG, kuah, extra, ket] of VARIAN) {
      const parts = [[V.nasi, nasiG], ...laukPart, NANGKA, DAUN, SH, SM];
      if (kuah) parts.push(KUAH);
      if (extra === 'perkedel') parts.push(PERKEDEL);
      const t = sum(parts);
      out.push(mk({
        n: `Nasi Padang ${nmPendek(ln)} (${vn})`, ...t, sg: t.g,
        sl: `1 bungkus/piring (±${t.g} g)`, v: 'padang', cat: 'Nasi Padang', s: ['utama'],
        a: [...A_PADANG, 'nasi bungkus', ...lk.a], conf: 'B',
        ref: `${ket}; lauk ${lk.t.g} g (${lk.t.kcal} kkal); nasi 130 kkal/100 g`,
      }));
    }
  }
  // + telur balado sebagai lauk kedua untuk lauk ayam paling populer
  for (const ln of PAKET_LAUK.slice(0, 22)) {
    const lk = byName.get(ln);
    const t = sum([[V.nasi, 230], [[lk.t.kcal * 100 / lk.t.g, lk.t.p * 100 / lk.t.g, lk.t.c * 100 / lk.t.g, lk.t.f * 100 / lk.t.g], lk.t.g],
      [[TELUR_BALADO.kcal * 100 / TELUR_BALADO.g, TELUR_BALADO.p * 100 / TELUR_BALADO.g, TELUR_BALADO.c * 100 / TELUR_BALADO.g, TELUR_BALADO.f * 100 / TELUR_BALADO.g], TELUR_BALADO.g],
      KUAH, NANGKA, DAUN, SH, SM]);
    out.push(mk({ n: `Nasi Padang ${nmPendek(ln)} + Telur Balado`, ...t, sg: t.g, sl: `1 bungkus/piring (±${t.g} g)`, v: 'padang', cat: 'Nasi Padang', s: ['utama'], a: [...A_PADANG, 'nasi bungkus', 'lauk 2', ...lk.a], conf: 'B', ref: `paket lengkap + telur balado ${TELUR_BALADO.g} g` }));
  }

  // 4. Rumah makan Padang bermerek (porsi makan di tempat: nasi 200 g)
  const BRAND = [
    ['Sederhana', ['sederhana', 'rm sederhana', 'restoran sederhana', 'sederhana bintaro']],
    ['Garuda', ['rm garuda', 'restoran garuda', 'garuda padang']],
    ['Pagi Sore', ['rm pagi sore', 'pagi sore']],
    ['Simpang Raya', ['rm simpang raya', 'simpang raya']],
    ['Natrabu', ['rm natrabu', 'natrabu minang']],
    ['Pondok Ibu', ['rm pondok ibu', 'pondok ibu']],
    ['Sari Ratu', ['rm sari ratu', 'sari ratu']],
  ];
  const BRAND_LAUK = [
    'Rendang Daging Sapi (potong besar)', 'Ayam Pop (paha atas)', 'Gulai Ayam (paha atas)', 'Ayam Bakar Padang (paha atas)',
    'Ayam Goreng Padang (paha atas)', 'Ayam Balado (dada)', 'Dendeng Lambok', 'Gulai Kikil (tunjang)', 'Gulai Otak Sapi',
    'Paru Goreng Padang (kering)', 'Gulai Kepala Ikan Kakap (bagian yang dimakan)', 'Telur Dadar Padang (1 potong tebal)',
    'Gulai Tambusu (usus isi telur)',
  ];
  const brandNm = (ln) => nmPendek(ln).replace(' Padang', '').replace('Rendang Daging Sapi', 'Rendang').replace('Gulai Kepala Ikan Kakap', 'Gulai Kepala Kakap');
  for (const [m, a] of BRAND) {
    for (const ln of BRAND_LAUK) {
      const lk = byName.get(ln);
      const nm = brandNm(ln);
      // lauk satuan (1 potong + bumbu)
      out.push(mk({ n: `${nm} (1 potong, ${m})`, ...lk.t, sg: lk.t.g, sl: lk.sl, m: `RM ${m}`, cat: `RM ${m}`, v: 'padang', s: ['utama'], a: [...A_PADANG, ...a, ...lk.a], conf: 'AI', ref: `estimasi generik lauk Padang: ${lk.ref}`.slice(0, 160) }));
      // nasi + lauk + sayur + sambal (piring makan di tempat)
      const t = sum([[V.nasi, 200], [[lk.t.kcal * 100 / lk.t.g, lk.t.p * 100 / lk.t.g, lk.t.c * 100 / lk.t.g, lk.t.f * 100 / lk.t.g], lk.t.g], [V.kuah_gulai, 50], NANGKA, DAUN, SH]);
      out.push(mk({ n: `Nasi ${nm} (${m})`, ...t, sg: t.g, sl: `1 piring (±${t.g} g)`, m: `RM ${m}`, cat: `RM ${m}`, v: 'padang', s: ['utama'], a: [...A_PADANG, ...a, ...lk.a], conf: 'AI', ref: `nasi 200 + lauk ${lk.t.g} + kuah 50 + nangka 60 + daun singkong 35 + sambal hijau 20` }));
    }
  }

  // 5. Sate Padang (generik)
  const KUAH_SATE = [[110, 2.5, 13, 5.5], 80]; // kuah kental tepung beras + santan + minyak
  const KETUPAT = [ING.ketupat, 150];
  for (const [nm, base, g] of [['Daging Sapi', [250, 28, 2, 14], 60], ['Lidah Sapi', [284, 19.3, 1, 22.3], 60], ['Usus/Jeroan', [190, 14, 2, 14], 60], ['Ayam', [190, 28, 2, 8], 60]]) {
    for (const [vn, extra] of [['10 tusuk + kuah + ketupat', [KETUPAT]], ['10 tusuk + kuah (tanpa ketupat)', []]]) {
      const t = sum([[base, g], KUAH_SATE, ...extra]);
      out.push(mk({ n: `Sate Padang ${nm} (${vn})`, ...t, sg: t.g, sl: `1 porsi (±${t.g} g)`, v: 'padang', cat: 'Sate Padang', s: ['utama'], a: ['sate padang', 'sate', 'padang', 'ajo ramon'], conf: 'AI', ref: `isi sate ${g} g + kuah kental 80 g${extra.length ? ' + ketupat 150 g' : ''}` }));
    }
  }
  return out;
}
