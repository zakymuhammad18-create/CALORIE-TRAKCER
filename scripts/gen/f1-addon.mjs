/**
 * F1 — Add-on warteg / universal per porsi kecil (sdt, sdm, keping, butir, potong, sendok sayur, centong).
 * Tujuan: pengguna bisa menyusun isi piring sendiri (nasi + lauk + sambal + kerupuk + kuah).
 * Nilai per 100 g dari TKPI 2017 / USDA SR Legacy (dibulatkan); gorengan = bahan + minyak terserap.
 */
import { mk, ING } from './lib.mjs';

const r1 = (x) => Math.round(x * 10) / 10;
/** porsi dari vektor per 100 g */
const por = (v, g) => ({ kcal: Math.round((v[0] * g) / 100), p: r1((v[1] * g) / 100), c: r1((v[2] * g) / 100), f: r1((v[3] * g) / 100) });

// [nama, vektor per 100 g, [[label, gram], ...], alias, ref]
const SAMBAL = [
  ['Sambal Terasi', [150, 3, 14, 9.5], 'terasi, cabai, tomat, minyak ±9%'],
  ['Sambal Bawang', [330, 2, 10, 32], 'cabai rawit + bawang putih + minyak ±32% (sambal bawang Jatim)'],
  ['Sambal Matah', [190, 1.5, 9, 17], 'bawang merah, serai, cabai, minyak kelapa ±17%'],
  ['Sambal Ijo (warteg)', [140, 2, 9, 11], 'cabai hijau, bawang, tomat hijau, minyak ±11%'],
  ['Sambal Korek', [380, 2, 9, 37], 'cabai rawit + bawang putih + minyak panas ±37%'],
  ['Sambal Dabu-dabu', [70, 1.2, 6, 4.8], 'tomat, cabai, bawang merah, jeruk, sedikit minyak'],
  ['Sambal Tomat', [90, 1.5, 9, 5.5], 'tomat, cabai, minyak ±5%'],
  ['Sambal Goreng (cabai digoreng)', [210, 2, 11, 18], 'cabai merah + bawang digoreng, minyak ±18%'],
  ['Sambal Kecap', [180, 3, 38, 2], 'kecap manis + cabai rawit + bawang merah'],
  ['Sambal Kacang', [400, 15, 25, 27], 'bumbu kacang pedas'],
  ['Sambal Bajak', [230, 2, 22, 15], 'cabai, gula merah, minyak ±15%'],
  ['Sambal Rica-rica', [170, 2, 10, 14], 'cabai, bawang, jahe, minyak ±14%'],
  ['Sambal Pecak / Penyet', [160, 2.5, 10, 12.5], 'cabai, terasi, bawang goreng, minyak ±12%'],
  ['Sambal Teri Medan', [300, 25, 10, 18], 'teri medan goreng + sambal'],
  ['Sambal Cumi Asin', [260, 18, 10, 16.5], 'cumi asin + sambal berminyak'],
  ['Sambal Roa', [290, 18, 8, 21], 'ikan roa asap + cabai + minyak'],
  ['Sambal Bawang Gepuk (sangat berminyak)', [450, 2, 8, 45], 'sambal ayam gepuk: bawang putih + rawit + minyak ±45%'],
  ['Sambal Mangga Muda', [80, 1, 13, 3], 'mangga muda serut + cabai + terasi'],
];
const UK_SAMBAL = [['1 sdt', 5], ['1 sdm', 15], ['1 porsi/cup', 30]];

const KERUPUK = [
  ['Kerupuk Putih (kerupuk kaleng)', [470, 1.8, 72, 19.5], [['1 keping besar', 10], ['2 keping besar', 20]], ['kerupuk blek', 'kerupuk uyel']],
  ['Kerupuk Udang', [500, 9, 63, 24], [['1 keping', 8], ['3 keping', 24]], ['krupuk udang']],
  ['Kerupuk Kulit Sapi (rambak)', [520, 58, 2, 31], [['1 genggam', 15], ['1 bungkus kecil', 30]], ['rambak', 'jangek']],
  ['Kerupuk Aci / Seblak Kering', [480, 0.5, 74, 20.5], [['1 genggam', 15], ['1 bungkus kecil', 30]], ['kerupuk aci']],
  ['Kerupuk Bawang', [500, 2, 70, 24], [['1 genggam', 15], ['1 bungkus kecil', 30]], ['krupuk bawang']],
  ['Kerupuk Ikan / Kemplang', [440, 9, 68, 15], [['1 keping', 10], ['3 keping', 30]], ['kemplang', 'kerupuk ikan']],
  ['Kerupuk Gendar / Puli', [450, 5, 70, 17], [['1 keping', 10], ['3 keping', 30]], ['karak', 'gendar']],
  ['Kerupuk Merah (kerupuk mi)', [490, 1.5, 70, 23], [['1 genggam', 10], ['1 bungkus kecil', 25]], ['kerupuk mie', 'kerupuk warna']],
  ['Kerupuk Kulit Ikan', [540, 30, 25, 36], [['1 genggam', 15], ['1 bungkus kecil', 30]], ['kulit ikan crispy']],
  ['Kerupuk Jengkol / Emping Jengkol', [460, 6, 62, 21], [['1 genggam', 15]], ['emping jengkol']],
  ['Kerupuk Opak Singkong', [420, 1.5, 75, 13], [['1 keping', 15]], ['opak']],
  ['Kerupuk Gurilem', [480, 1, 70, 22], [['1 genggam', 15]], ['gurilem']],
];

const LALAP = [
  ['Lalapan Timun (5 iris)', [15, 0.7, 3.6, 0.1], 40], ['Lalapan Kol Mentah', [25, 1.3, 5.8, 0.1], 30], ['Lalapan Kemangi', [23, 3.2, 2.7, 0.6], 10],
  ['Lalapan Selada', [15, 1.4, 2.9, 0.2], 15], ['Lalapan Terong Bulat', [25, 1, 6, 0.2], 30], ['Lalapan Pete (1 papan)', [142, 8, 26, 1.7], 20],
  ['Lalapan Kacang Panjang Mentah', [47, 2.8, 8, 0.4], 30], ['Lalapan Daun Kenikir', [40, 3.2, 7, 0.5], 15],
  ['Lalapan Komplit (timun, kol, kemangi, selada)', [19, 1.2, 4, 0.2], 80], ['Jengkol Mentah (lalap)', [140, 6.3, 28.8, 0.1], 20],
  ['Leunca Mentah', [33, 2.8, 5.7, 0.4], 15], ['Tomat Iris', [18, 0.9, 3.9, 0.2], 30],
];

// telur: [nama, total satu porsi {komponen}, label, alias]
const T = ING.telur; // 143 mentah
const TELUR = [
  ['Telur Ceplok (1 butir, minyak sedikit)', [[T, 55], [ING.minyak, 4]], ['telor ceplok', 'mata sapi']],
  ['Telur Ceplok Banjir Minyak (1 butir)', [[T, 55], [ING.minyak, 9]], ['telur ceplok garing']],
  ['Telur Dadar (1 butir)', [[T, 55], [ING.minyak, 6]], ['telor dadar', 'omelet']],
  ['Telur Dadar 2 Telur (warteg)', [[T, 110], [[30, 1.3, 6.5, 0.2], 15], [ING.minyak, 12]], ['dadar warteg']],
  ['Telur Rebus (1 butir)', [[[155, 12.6, 1.1, 10.6], 50]], ['telor rebus']],
  ['Telur Balado (1 butir)', [[[155, 12.6, 1.1, 10.6], 50], [ING.minyak, 3], [ING.sambal_cabai_minyak, 15]], ['telor balado']],
  ['Telur Orak-arik (1 butir)', [[T, 55], [ING.minyak, 5]], ['orak arik']],
  ['Telur Bacem (1 butir)', [[[155, 12.6, 1.1, 10.6], 50], [ING.gula_aren, 5], [ING.kecap_manis, 3]], ['telor bacem']],
  ['Semur Telur (1 butir + kuah)', [[[155, 12.6, 1.1, 10.6], 50], [[90, 1.5, 15, 3], 30]], ['telur kecap']],
  ['Telur Asin (1 butir)', [[[185, 13.8, 1, 13.6], 60]], ['telor asin', 'telur bebek asin']],
  ['Telur Puyuh Rebus (5 butir)', [[ING.telur_puyuh, 45]], ['puyuh']],
  ['Sate Telur Puyuh Bacem (1 tusuk, 4 butir)', [[ING.telur_puyuh, 36], [ING.kecap_manis, 4], [ING.gula_aren, 2]], ['sate puyuh', 'sate telur']],
  ['Telur Mata Sapi Setengah Matang (1 butir)', [[T, 55], [ING.minyak, 3]], ['telur setengah matang']],
  ['Telur Ceplok Balado (1 butir)', [[T, 55], [ING.minyak, 5], [ING.sambal_cabai_minyak, 15]], ['ceplok balado']],
];

const TEMPE_TAHU = [
  ['Tempe Goreng (1 potong sedang)', [[ING.tempe, 25], [ING.minyak, 3]], ['tempe goreng']],
  ['Tempe Goreng Tepung (1 potong)', [[ING.tempe, 25], [ING.tepung_terigu, 8], [ING.minyak, 6]], ['tempe krispi']],
  ['Tempe Mendoan (1 lembar)', [[ING.tempe, 25], [ING.tepung_terigu, 12], [ING.minyak, 7]], ['mendoan']],
  ['Tempe Bacem (1 potong)', [[ING.tempe, 30], [ING.gula_aren, 5], [ING.kecap_manis, 2], [ING.minyak, 2]], ['bacem tempe']],
  ['Tempe Penyet (1 potong + sambal)', [[ING.tempe, 30], [ING.minyak, 4], [[160, 2.5, 10, 12.5], 15]], ['penyet tempe']],
  ['Tempe Balado (1 potong)', [[ING.tempe, 30], [ING.minyak, 4], [ING.sambal_cabai_minyak, 10]], ['tempe sambal']],
  ['Orek Tempe (1 sendok makan besar)', [[ING.tempe, 25], [ING.kecap_manis, 6], [ING.gula_aren, 2], [ING.minyak, 4]], ['tempe orek', 'oseng tempe']],
  ['Kering Tempe (1 sdm)', [[ING.tempe, 12], [ING.minyak, 3], [ING.gula_aren, 4], [ING.kacang_tanah, 3]], ['tempe kering']],
  ['Tahu Goreng (1 potong)', [[ING.tahu, 40], [ING.minyak, 4]], ['tahu goreng']],
  ['Tahu Goreng Tepung (1 potong)', [[ING.tahu, 40], [ING.tepung_terigu, 8], [ING.minyak, 6]], ['tahu krispi']],
  ['Tahu Bacem (1 potong)', [[ING.tahu, 45], [ING.gula_aren, 5], [ING.kecap_manis, 2], [ING.minyak, 2]], ['bacem tahu']],
  ['Tahu Isi Sayur (1 pcs)', [[ING.tahu, 30], [[30, 2, 6, 0.2], 15], [ING.tepung_terigu, 8], [ING.minyak, 7]], ['tahu isi', 'tahu brontak', 'tahu susur']],
  ['Tahu Bulat (5 pcs)', [[ING.tahu, 40], [ING.tepung_tapioka, 5], [ING.minyak, 5]], ['tahu bulat']],
  ['Tahu Balado (1 potong)', [[ING.tahu, 40], [ING.minyak, 4], [ING.sambal_cabai_minyak, 10]], ['tahu sambal']],
  ['Tahu Penyet (1 potong + sambal)', [[ING.tahu, 45], [ING.minyak, 4], [[160, 2.5, 10, 12.5], 15]], ['penyet tahu']],
  ['Tahu Sumedang (5 pcs)', [[ING.tahu, 60], [ING.minyak, 7]], ['tahu sumedang']],
  ['Perkedel Kentang (1 pcs)', [[ING.kentang_rebus, 40], [ING.telur, 6], [ING.minyak, 5]], ['bergedel', 'perkedel']],
  ['Perkedel Jagung (1 pcs)', [[ING.jagung_rebus, 25], [ING.tepung_terigu, 8], [ING.telur, 5], [ING.minyak, 6]], ['bakwan jagung', 'dadar jagung']],
  ['Perkedel Tahu (1 pcs)', [[ING.tahu, 35], [ING.telur, 6], [ING.tepung_terigu, 4], [ING.minyak, 5]], ['perkedel tahu']],
  ['Perkedel Kornet (1 pcs)', [[ING.kentang_rebus, 30], [ING.kornet, 10], [ING.telur, 6], [ING.minyak, 5]], ['perkedel daging']],
];

// kuah sayur per sendok sayur (±60 ml) dan per mangkok kecil (±150 ml), termasuk sedikit isi
const KUAH = [
  ['Kuah Sayur Lodeh', [70, 1.5, 4, 5.5]], ['Kuah Sayur Sop', [15, 0.8, 2, 0.4]], ['Kuah Sayur Asem', [20, 0.6, 4.5, 0.1]],
  ['Kuah Sayur Bayam Bening', [12, 0.8, 2, 0.1]], ['Kuah Kari Ayam', [120, 2, 6, 10]], ['Kuah Opor', [110, 1.5, 4, 10]],
  ['Kuah Soto Bening', [15, 1, 1, 0.8]], ['Kuah Soto Santan', [70, 1.5, 3, 6]], ['Kuah Rawon', [45, 2, 3, 2.7]], ['Kuah Gulai Santan', [130, 2, 5, 11.5]],
  ['Kuah Semur', [90, 1.5, 15, 3]], ['Kuah Sayur Labu Siam Santan', [60, 1, 4, 4.5]],
];

// warteg: komponen per sendok (±50 g) dan per porsi (±100 g); vektor per 100 g
const WARTEG = [
  ['Tumis Kangkung', [75, 2.6, 4, 5.5]], ['Tumis Toge', [70, 2.8, 5, 4.5]], ['Tumis Buncis', [75, 2, 6, 5]], ['Tumis Kacang Panjang', [80, 2.5, 7, 5]],
  ['Tumis Labu Siam', [55, 1, 5, 3.5]], ['Tumis Pare', [60, 1.2, 4.5, 4.2]], ['Tumis Jamur', [70, 2.5, 4.5, 5]], ['Tumis Sawi Hijau', [60, 1.8, 3.5, 4.5]],
  ['Capcay Sayur', [80, 2.5, 6, 5.2]], ['Oseng Tempe Kacang Panjang', [150, 8, 9, 9.5]], ['Kentang Balado', [170, 2, 22, 8.5]],
  ['Sambal Goreng Ati Kentang', [165, 8, 13, 9.5]], ['Sambal Goreng Krecek', [190, 10, 10, 12.5]], ['Mi Goreng Warteg', [190, 4.5, 27, 7.2]],
  ['Bihun Goreng Warteg', [180, 2.5, 29, 6.2]], ['Terong Balado', [95, 1.2, 8, 6.7]], ['Semur Jengkol', [190, 5.5, 28, 6.5]], ['Semur Kentang', [110, 1.8, 18, 3.5]],
  ['Ikan Tongkol Balado', [190, 22, 3, 10]], ['Ikan Asin Goreng', [300, 42, 0, 14.5]], ['Teri Kacang', [430, 30, 15, 28]], ['Cumi Asin Cabe Ijo', [180, 18, 4, 10]],
  ['Sayur Nangka Santan', [95, 1.7, 9, 6]], ['Sayur Toge Tahu Santan', [90, 4, 5, 6]], ['Oseng Kikil', [190, 20, 6, 9.5]], ['Ati Ampela Kecap', [190, 22, 9, 7]],
  ['Ayam Suwir Pedas', [200, 22, 5, 10]], ['Kering Kentang', [450, 3, 52, 25]], ['Urap Sayur', [110, 3.5, 8, 7.2]], ['Gado-gado Sayur (tanpa lontong)', [150, 6, 10, 10]],
  ['Pepes Tahu', [100, 8, 3.5, 6.2]], ['Telur Dadar Iris Kecap', [190, 11, 6, 13.5]], ['Bakwan Sayur', [280, 5.5, 30, 15.5]], ['Ikan Pindang Goreng', [210, 24, 0, 12.5]],
  ['Sayur Asem (dengan isi)', [35, 1.2, 7, 0.3]], ['Sayur Sop (dengan isi)', [35, 1.5, 6, 0.6]], ['Sayur Lodeh (dengan isi)', [80, 2, 6, 5.5]], ['Sayur Bayam Jagung', [30, 1.8, 5.5, 0.3]],
  ['Tumis Daun Pepaya', [90, 5, 8, 4.5]], ['Oseng Mercon', [230, 18, 4, 16]],
  ['Tumis Brokoli Wortel', [65, 2.5, 6, 3.8]], ['Tumis Kol', [60, 1.3, 5.5, 3.8]], ['Tumis Genjer', [60, 1.7, 4.5, 4]], ['Tumis Daun Singkong', [95, 4, 7, 5.8]],
  ['Sayur Godog / Pepaya Muda Santan', [70, 1, 6, 4.8]], ['Sayur Oyong Bihun', [45, 1, 7, 1.5]], ['Balado Teri Kentang', [230, 12, 18, 12.5]],
  ['Sambal Goreng Tempe Kering', [380, 14, 35, 21]], ['Sambal Goreng Kentang Pete', [170, 3, 20, 9]], ['Perkedel Kentang Warteg', [195, 4, 20, 11.2]],
  ['Bihun Jagung Goreng', [175, 2, 30, 5.5]], ['Ikan Kembung Goreng', [260, 23, 0, 18.5]], ['Ikan Lele Goreng', [240, 18, 3, 17.5]],
  ['Ayam Semur Kecap', [190, 18, 8, 9.5]], ['Ayam Goreng Kuning', [260, 25, 1, 17.2]], ['Ayam Bakar Kecap', [230, 24, 8, 11.5]],
  ['Rendang Ayam Warteg', [235, 20, 4, 15.5]], ['Ayam Opor', [170, 15, 3, 11]], ['Telur Balado Iris', [195, 11, 4, 15]], ['Usus Ayam Goreng', [260, 17, 4, 19.5]],
  ['Paru Sapi Goreng', [270, 26, 2, 17.5]], ['Ati Ampela Goreng', [220, 25, 2, 12.5]], ['Ceker Ayam Kecap', [200, 18, 6, 11.5]], ['Kepala Ayam Goreng', [270, 18, 2, 21]],
];

const LAIN = [
  ['Bawang Goreng', [480, 6, 50, 28], [['1 sdt', 3], ['1 sdm', 8]], ['brambang goreng']],
  ['Emping Melinjo Goreng', [431, 12, 63, 14], [['5 keping', 15], ['10 keping', 30], ['1 genggam besar', 45]], ['emping']],
  ['Rempeyek Kacang', [490, 13, 45, 29], [['1 keping kecil', 12], ['1 keping besar', 25]], ['peyek kacang']],
  ['Rempeyek Teri', [470, 15, 44, 26], [['1 keping kecil', 12], ['1 keping besar', 25]], ['peyek teri']],
  ['Rempeyek Rebon', [470, 14, 45, 26], [['1 keping kecil', 12], ['1 keping besar', 25]], ['peyek rebon']],
  ['Rempeyek Kedelai', [480, 14, 42, 28], [['1 keping', 20]], ['peyek kedelai']],
  ['Minyak Goreng Tambahan', [884, 0, 0, 100], [['1 sdt', 4.5], ['1 sdm', 13]], ['minyak', 'minyak jelantah', 'siram minyak']],
  ['Minyak Sambal (sisa sambal berminyak)', [800, 0.5, 3, 88], [['1 sdt', 5], ['1 sdm', 14]], ['minyak sambal', 'sambal minyak']],
  ['Kecap Manis', ING.kecap_manis, [['1 sdt', 6], ['1 sdm', 18]], ['kecap']],
  ['Saus Sambal Sachet', ING.saus_sambal, [['1 sachet', 9], ['1 sdm', 16]], ['saos sambal']],
  ['Saus Tomat Sachet', ING.saus_tomat, [['1 sachet', 9], ['1 sdm', 16]], ['saos tomat']],
  ['Mayones Sachet', ING.mayones, [['1 sachet', 10], ['1 sdm', 14]], ['mayo', 'mayonaise']],
  ['Kremesan Ayam', [520, 4, 45, 36], [['1 sdm', 10], ['1 porsi', 25]], ['kremes']],
  ['Serundeng Kelapa', [450, 5, 35, 33], [['1 sdm', 10], ['1 porsi', 20]], ['serundeng']],
  ['Bumbu Kacang (pecel/sate)', [400, 15, 25, 27], [['1 sdm', 20], ['1 porsi', 50]], ['saus kacang']],
  ['Kulit Ayam Goreng Crispy', [540, 22, 15, 44], [['1 genggam', 30], ['1 porsi', 60]], ['kulit crispy']],
  ['Kentang Mustofa', [470, 3, 55, 27], [['1 sdm', 15], ['1 porsi', 40]], ['kering kentang']],
  ['Abon Sapi', [430, 18, 45, 20], [['1 sdm', 8], ['2 sdm', 16]], ['abon']],
];

const NASI = [
  ['Nasi Putih', [130, 2.7, 28.2, 0.3]], ['Nasi Uduk', ING.nasi_uduk], ['Nasi Kuning', ING.nasi_kuning], ['Nasi Merah', ING.nasi_merah, ['1 centong, 100 g']], ['Nasi Liwet', [165, 3, 29, 4]],
];
const UK_NASI = [['½ centong', 50], ['1 centong', 100], ['1 piring warteg', 200], ['1 bungkus', 250]];

const A_ADD = ['add on', 'tambahan', 'lauk tambahan'];

export function items() {
  const out = [];
  const add = (o) => out.push(mk({ v: 'warteg', cat: 'Add-on & Lauk Pendamping', s: ['utama'], conf: 'B', ...o }));
  for (const [n, v, ref] of SAMBAL) for (const [lab, g] of UK_SAMBAL) add({ n: `${n} (${lab}, ${g} g)`, ...por(v, g), sg: g, sl: `${lab} (±${g} g)`, a: ['sambal', 'sambel', ...A_ADD], ref: `${ref}; ${v[0]} kkal/100 g` });
  for (const [n, v, uk, a] of KERUPUK) for (const [lab, g] of uk) add({ n: `${n} (${lab}, ${g} g)`, ...por(v, g), sg: g, sl: `${lab} (±${g} g)`, s: ['utama', 'snack'], a: ['kerupuk', 'krupuk', ...a, ...A_ADD], ref: `kerupuk goreng ${v[0]} kkal/100 g (TKPI/USDA)` });
  for (const [n, v, g] of LALAP) add({ n, ...por(v, g), sg: g, sl: `1 porsi (±${g} g)`, a: ['lalap', 'lalapan', ...A_ADD], ref: `mentah ${g} g; TKPI` });
  const comp = (parts) => parts.reduce((t, [v, g]) => { t.kcal += (v[0] * g) / 100; t.p += (v[1] * g) / 100; t.c += (v[2] * g) / 100; t.f += (v[3] * g) / 100; t.g += g; return t; }, { kcal: 0, p: 0, c: 0, f: 0, g: 0 });
  const SKIP = new Set(['Telur Dadar (1 butir)', 'Telur Rebus (1 butir)', 'Telur Balado (1 butir)']);
  for (const [n, parts, a] of [...TELUR, ...TEMPE_TAHU]) {
    if (SKIP.has(n)) continue;
    const t = comp(parts);
    add({ n, kcal: t.kcal, p: t.p, c: t.c, f: t.f, sg: t.g, sl: n.match(/\(([^)]+)\)/)?.[1] ?? '1 porsi', a: [...a, ...A_ADD], ref: parts.map(([v, g]) => `${v[0]}kkal/100g×${g}g`).join(' + ') });
  }
  for (const [n, v] of KUAH) {
    add({ n: `${n} (1 sendok sayur, 60 ml)`, ...por(v, 60), sg: 60, sl: '1 sendok sayur (±60 ml)', a: ['kuah', ...A_ADD], ref: `${v[0]} kkal/100 ml` });
    add({ n: `${n} (1 mangkok kecil, 150 ml)`, ...por(v, 150), sg: 150, sl: '1 mangkok kecil (±150 ml)', a: ['kuah', ...A_ADD], ref: `${v[0]} kkal/100 ml` });
  }
  for (const [n, v] of WARTEG) {
    add({ n: `${n} (1 sendok warteg, 50 g)`, ...por(v, 50), sg: 50, sl: '1 sendok saji (±50 g)', a: ['warteg', 'sayur', ...A_ADD], ref: `${v[0]} kkal/100 g, resep warteg tipikal` });
    add({ n: `${n} (1 porsi warteg, 100 g)`, ...por(v, 100), sg: 100, sl: '1 porsi (±100 g)', a: ['warteg', 'sayur', ...A_ADD], ref: `${v[0]} kkal/100 g, resep warteg tipikal` });
  }
  for (const [n, v, uk, a] of LAIN) for (const [lab, g] of uk) add({ n: `${n} (${lab}, ${g} g)`, ...por(v, g), sg: g, sl: `${lab} (±${g} g)`, a: [...a, ...A_ADD], ref: `${v[0]} kkal/100 g` });
  for (const [n, v, skip = []] of NASI) for (const [lab, g] of UK_NASI) if (!skip.includes(`${lab}, ${g} g`)) add({ n: `${n} (${lab}, ${g} g)`, ...por(v, g), sg: g, sl: `${lab} (±${g} g)`, a: ['nasi', 'centong', ...A_ADD], ref: `${v[0]} kkal/100 g matang` });
  // gorengan sambal ekstra combos umum: sambal + minyak (pecel lele)
  for (const [n, v] of [['Sambal Pecel Lele + Minyak', [260, 2.5, 10, 23.5]], ['Sambal Terasi + Lalapan (paket)', [70, 1.8, 7, 4]]]) {
    for (const [lab, g] of [['1 porsi kecil', 30], ['1 porsi', 60]]) add({ n: `${n} (${lab}, ${g} g)`, ...por(v, g), sg: g, sl: `${lab} (±${g} g)`, a: ['sambal', 'pecel lele', ...A_ADD], ref: `${v[0]} kkal/100 g` });
  }
  return out;
}
