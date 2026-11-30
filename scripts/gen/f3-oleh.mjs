/**
 * F3 — Oleh-oleh khas daerah (per buah/potong + per kotak), termasuk brand oleh-oleh yang nyata:
 * Bakpia Pathok 25, Bakpia Kurnia Sari, Pia Legong, Pie Susu Dhian, Lapis Kukus Pahlawan,
 * Lapis Bogor Sangkuriang, Brownies Amanda, Bolu Meranti, Bika Ambon Zulaikha, Dodol Picnic,
 * Wingko Babat Cap Kereta Api, Lumpia Gang Lombok, Pempek Candy, Malang Strudel, Getuk Goreng Sokaraja H. Tohirin.
 *
 * Metode: dekomposisi kulit + isian (komponen X) dengan berat per buah dari kemasan umum.
 * Nilai = estimasi (conf 'AI'), bukan label resmi; varian rasa memakai isian yang setara.
 */
import { piece, scale, dedupe, X } from './f3-common.mjs';
import { mk, per100, sum } from './lib.mjs';

const KULIT_BAKPIA = [430, 7, 55, 20];
const PIA_KULIT = [450, 6.5, 55, 22.5]; // kulit pia berlapis (terigu + mentega putih)
const LAPIS_KUKUS = [340, 5, 50, 13.5];
const TALAS_CAKE = [300, 4.5, 45, 11.5];
const IKAN_TENGGIRI = [110, 21, 0, 2.5];
const PEMPEK = [200, 9, 33, 3]; // adonan pempek matang rebus (tenggiri:sagu ≈ 1:1)
const CUKO = [120, 0.5, 30, 0.2];
const MOCI = [250, 3, 55, 2];

const FL = {
  'kacang hijau': [['pasta_khijau', 1]],
  'keju': [['pasta_khijau', 0.6], ['keju_olahan', 0.4]],
  'cokelat': [['coklat_isi', 1]],
  'kumbu hitam': [['pasta_kmerah', 1]],
  'durian': [['pasta_khijau', 0.7], ['durian', 0.3]],
  'nanas': [['selai_buah', 1]],
  'green tea': [['pasta_khijau', 0.95], ['matcha_bubuk', 0.05]],
  'ubi ungu': [['ubi_rebus', 0.7], ['gula', 0.2], ['margarin', 0.1]],
  'cokelat keju': [['coklat_isi', 0.6], ['keju_olahan', 0.4]],
  'kacang merah': [['pasta_kmerah', 1]],
  'mocca': [['pasta_khijau', 0.7], ['buttercream', 0.3]],
  'strawberry': [['selai_buah', 1]],
  'pandan': [['srikaya', 1]],
};
const fill = (key, g) => FL[key].map(([k, f]) => [k, Math.round(g * f * 10) / 10]);

function boxed(o, parts, unit, n, box) {
  const out = [];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  out.push(piece({ ...o, sl: `1 ${unit} (±${g} g)` }, parts));
  if (box) {
    const pp = scale(parts, box);
    out.push(piece({ ...o, n: `${o.n} (1 kotak isi ${box})`, sl: `1 kotak isi ${box} (±${Math.round(g * box)} g)` }, pp));
  }
  return out;
}

function brandFlavors({ m, prefix, cat = 'Oleh-oleh', a, unit = 'buah', box, flavors, base, fillG, s = ['snack'] }) {
  return flavors.flatMap((fk) => boxed({ n: `${prefix} ${fk}`, m, cat: m ?? cat, v: m ? 'merchant' : 'umum', s, a }, [...base, ...fill(fk, fillG)], unit, 1, box));
}

function slice(n, m, a, parts, unit = 'potong') {
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  return piece({ n, m, cat: m ?? 'Oleh-oleh', v: m ? 'merchant' : 'umum', s: ['snack'], a, sl: `1 ${unit} (±${g} g)` }, parts);
}

export function items() {
  const o = [];
  // Bakpia
  o.push(...brandFlavors({ m: 'Bakpia Pathok 25', prefix: 'Bakpia', a: ['bakpia 25', 'bakpia pathok', 'oleh oleh jogja'], box: 20, base: [[KULIT_BAKPIA, 12]], fillG: 20, flavors: ['kacang hijau', 'keju', 'cokelat', 'kumbu hitam', 'durian', 'nanas', 'green tea', 'ubi ungu'] }));
  o.push(...brandFlavors({ m: 'Bakpia Kurnia Sari', prefix: 'Bakpia Kurnia Sari', a: ['kurnia sari', 'bakpia basah', 'oleh oleh jogja'], box: 15, base: [[KULIT_BAKPIA, 13], ['air', 3]], fillG: 22, flavors: ['kacang hijau', 'keju', 'cokelat', 'kumbu hitam', 'ubi ungu', 'green tea', 'durian', 'mocca'] }));
  o.push(...brandFlavors({ m: null, prefix: 'Bakpia isi', a: ['bakpia'], base: [[KULIT_BAKPIA, 12]], fillG: 20, flavors: ['kacang hijau', 'keju', 'cokelat', 'kumbu hitam', 'durian', 'ubi ungu', 'cokelat keju'] }));
  o.push(...brandFlavors({ m: null, prefix: 'Bakpia mini isi', a: ['bakpia mini', 'bakpia kukus'], base: [[KULIT_BAKPIA, 7]], fillG: 11, flavors: ['kacang hijau', 'keju', 'cokelat'] }));
  // Pia
  o.push(...brandFlavors({ m: 'Pia Legong', prefix: 'Pia Legong', a: ['pia legong', 'oleh oleh bali'], box: 6, base: [[PIA_KULIT, 25]], fillG: 30, flavors: ['cokelat', 'keju', 'kacang hijau', 'green tea', 'cokelat keju'] }));
  o.push(...brandFlavors({ m: null, prefix: 'Pia', a: ['pia', 'bakpia pia'], base: [[PIA_KULIT, 20]], fillG: 25, flavors: ['keju', 'cokelat', 'durian', 'kumbu hitam', 'kacang merah', 'green tea'] }));
  // Pie susu
  for (const [t, extra] of [['original', []], ['cokelat', [['meses', 2]]], ['keju', [['keju_cheddar', 2]]], ['green tea', [['coating_putih', 2]]], ['strawberry', [['selai_buah', 3]]], ['pandan', []], ['tiramisu', [['coating_putih', 2]]]]) {
    o.push(...boxed({ n: `Pie Susu Dhian ${t}`, m: 'Pie Susu Dhian', cat: 'Pie Susu Dhian', v: 'merchant', s: ['snack'], a: ['pie susu', 'pie susu bali', 'oleh oleh bali'] }, [['kulit_kue_kering', 10], [[200, 5, 28, 7.5], 10], ...extra], 'buah', 1, 10));
  }
  // Lapis Kukus Pahlawan (Surabaya)
  for (const [t, extra] of [['Original', []], ['Cokelat', [['meses', 3]]], ['Keju', [['keju_cheddar', 4]]], ['Pandan', []], ['Strawberry', [['selai_buah', 5]]], ['Ketan Hitam', []], ['Tiramisu', [['krim_keju', 4]]], ['Cheese Cake', [['krim_keju', 5]]], ['Blueberry', [['selai_buah', 5]]], ['Green Tea', [['coating_putih', 3]]]]) {
    o.push(slice(`Lapis Kukus ${t} (1 potong)`, 'Lapis Kukus Pahlawan', ['lapis kukus', 'lapis surabaya', 'oleh oleh surabaya'], [[LAPIS_KUKUS, 45], ...extra]));
  }
  // Lapis Bogor Sangkuriang
  for (const [t, extra] of [['Original Talas', []], ['Keju', [['keju_cheddar', 4]]], ['Cokelat', [['meses', 3]]], ['Brownies Talas', [['brownies', 10]]], ['Talas Pandan', []], ['Talas Ubi Ungu', [['ubi_rebus', 5]]], ['Talas Nangka', [['nangka', 5]]]]) {
    o.push(slice(`Lapis Bogor ${t} (1 potong)`, 'Lapis Bogor Sangkuriang', ['lapis bogor', 'lapis talas', 'oleh oleh bogor'], [[TALAS_CAKE, 50], ...extra]));
  }
  // Brownies Amanda
  for (const [t, extra] of [['Original', []], ['Keju', [['keju_olahan', 6]]], ['Double Cokelat', [['meses', 4]]], ['Pandan', []], ['Tiramisu', [['krim_keju', 6]]], ['Green Tea', [['coating_putih', 4]]], ['Cheese Cake', [['krim_keju', 8]]], ['Blueberry', [['selai_buah', 6]]], ['Almond', [['almond', 4]]], ['Kacang', [['kacang_tanah', 4]]]]) {
    o.push(slice(`Brownies Amanda ${t} (1 potong)`, 'Amanda Brownies', ['amanda', 'brownies kukus amanda', 'oleh oleh bandung'], [['brownies_kukus', 50], ...extra]));
  }
  // Bolu Meranti (Medan)
  for (const [t, extra] of [['Original Keju', [['buttercream', 10], ['keju_olahan', 6]]], ['Cokelat', [['buttercream', 10], ['meses', 4]]], ['Srikaya', [['srikaya', 15]]], ['Mocca', [['buttercream', 14]]], ['Durian', [['buttercream', 8], ['durian', 6]]], ['Blueberry', [['selai_buah', 14]]], ['Strawberry', [['selai_buah', 14]]], ['Pandan Srikaya', [['srikaya', 15]]], ['Keju Cokelat', [['buttercream', 8], ['keju_olahan', 4], ['meses', 3]]], ['Tiramisu', [['buttercream', 12]]]]) {
    o.push(slice(`Bolu Meranti ${t} (1 potong)`, 'Bolu Meranti', ['bolu meranti', 'bolu gulung medan', 'oleh oleh medan'], [['sponge', 35], ...extra]));
  }
  // Bika Ambon Zulaikha
  for (const [t, extra] of [['Original Pandan', []], ['Keju', [['keju_cheddar', 5]]], ['Durian', [['durian', 8]]], ['Cokelat', [['meses', 4]]], ['Pandan Keju', [['keju_cheddar', 4]]], ['Moka', []]]) {
    o.push(slice(`Bika Ambon Zulaikha ${t} (1 potong)`, 'Bika Ambon Zulaikha', ['bika ambon', 'zulaikha', 'oleh oleh medan'], [['tepung_tapioka', 12], ['gula', 12], ['telur', 12], ['santan_kental', 20], ['air', 4], ...extra]));
  }
  // Dodol
  const dodolF = [['original', []], ['wijen', [['wijen', 0.5]]], ['durian', [['durian', 1.5]]], ['nangka', [['nangka', 1.5]]], ['sirsak', []], ['stroberi', []], ['cokelat', [['meses', 0.8]]], ['kacang', [['kacang_tanah', 1]]], ['kelapa muda', [['kelapa_parut', 1]]], ['jahe', []]];
  for (const [t, extra] of dodolF) o.push(slice(`Dodol Garut ${t} (1 pcs)`, 'Dodol Picnic', ['dodol garut', 'dodol picnic', 'oleh oleh garut'], [['dodol', 10], ...extra], 'pcs'));
  for (const [n, parts] of [['Dodol Betawi (1 potong)', [['dodol', 30]]], ['Lempok durian (1 potong)', [['dodol', 15], ['durian', 15]]], ['Jenang Kudus (1 pcs)', [['dodol', 12]]], ['Wajit Cililin (1 pcs)', [['ketan_santan', 6], ['gula_aren', 8], ['santan_kental', 2]]], ['Geplak Bantul (1 pcs)', [['kelapa_parut', 6], ['gula', 9]]], ['Yangko (1 pcs)', [['tepung_ketan', 5], ['gula', 4], ['kacang_tanah', 1]]], ['Brem Madiun (1 pcs)', [[[370, 0.5, 90, 0.5], 15]]], ['Kue satu (1 pcs)', [[[400, 7, 80, 4], 10]]], ['Almond crispy cheese (1 keping)', [['kulit_kue_kering', 3], ['almond', 1.5], ['keju_cheddar', 0.5]]]]) {
    o.push(slice(n.replace(/ \(1 (pcs|potong|keping)\)/, ' (1 $1)'), null, ['oleh oleh'], parts, n.match(/\(1 (\w+)\)/)[1]));
  }
  // Wingko babat
  for (const [t, extra] of [['original', []], ['cokelat', [['meses', 3]]], ['nangka', [['nangka', 5]]], ['durian', [['durian', 5]]], ['pandan', []], ['keju', [['keju_olahan', 4]]], ['kelapa muda', [['kelapa_parut', 3]]]]) {
    o.push(slice(`Wingko Babat Cap Kereta Api ${t} (1 pcs)`, 'Wingko Babat Cap Kereta Api', ['wingko', 'wingko babat', 'oleh oleh semarang'], [['tepung_ketan', 14], ['kelapa_parut', 12], ['gula', 10], ['air', 4], ...extra], 'pcs'));
  }
  // Lumpia Semarang
  const lumpIsi = [['sayur_daun', 45], ['udang', 10], ['telur', 12], ['ayam_suwir', 8], ['minyak', 3], ['gula', 3]];
  const saus = [[[150, 1, 35, 0.5], 25], ['kol', 5]]; // saus tauco kental manis + acar/daun bawang
  for (const [t, extra] of [['goreng', [['kulit_lumpia', 15], ['minyak', 8]]], ['basah', [['kulit_lumpia', 15]]], ['goreng + saus & acar', [['kulit_lumpia', 15], ['minyak', 8], ...saus]], ['basah + saus & acar', [['kulit_lumpia', 15], ...saus]]]) {
    o.push(slice(`Lumpia Semarang ${t}`, 'Lumpia Gang Lombok', ['lumpia semarang', 'lumpia gang lombok', 'oleh oleh semarang'], [...lumpIsi, ...extra], 'buah'));
    o.push(slice(`Lumpia Semarang ${t}`, null, ['lumpia semarang', 'lumpia rebung'], [...lumpIsi, ...extra], 'buah'));
  }
  // Pempek Palembang (Candy)
  const P = [
    ['Kapal Selam Besar', [[PEMPEK, 150], ['telur', 50], ['minyak', 6]]],
    ['Kapal Selam Kecil', [[PEMPEK, 60], ['telur_puyuh', 10], ['minyak', 3]]],
    ['Lenjer Besar (1 potong)', [[PEMPEK, 80], ['minyak', 3]]],
    ['Lenjer Kecil', [[PEMPEK, 30], ['minyak', 1.5]]],
    ['Adaan', [[PEMPEK, 25], ['minyak', 3]]],
    ['Kulit', [[[260, 12, 25, 12], 25], ['minyak', 3]]],
    ['Keriting', [[PEMPEK, 30], ['minyak', 2]]],
    ['Pistel (isi pepaya muda)', [[PEMPEK, 30], ['isi_sayur', 10], ['minyak', 2]]],
    ['Telur Kecil', [[PEMPEK, 30], ['telur', 10], ['minyak', 2]]],
    ['Tahu', [[PEMPEK, 20], ['tahu', 15], ['minyak', 2]]],
    ['Lenggang Panggang (1 porsi)', [[PEMPEK, 100], ['telur', 50], ['minyak', 3]]],
  ];
  for (const [t, parts] of P) {
    o.push(slice(`Pempek Candy ${t}`, 'Pempek Candy', ['pempek candy', 'empek empek', 'oleh oleh palembang'], parts, 'buah'));
    o.push(slice(`Pempek Candy ${t} + cuko`, 'Pempek Candy', ['pempek candy', 'empek empek'], [...parts, [CUKO, Math.round(parts[0][1] * 0.4)]], 'buah'));
  }
  o.push(slice('Tekwan (1 mangkok)', null, ['tekwan', 'palembang'], [[PEMPEK, 70], ['kuah_bening', 250], ['bihun_rebus', 30], [[22, 2, 4, 0.3], 20]], 'mangkok'));
  o.push(slice('Model ikan Palembang (1 mangkok)', null, ['model', 'palembang'], [[PEMPEK, 90], ['tahu', 20], ['kuah_bening', 250], ['bihun_rebus', 30], ['minyak', 4]], 'mangkok'));
  o.push(slice('Celimpungan (1 mangkok)', null, ['celimpungan', 'palembang'], [[PEMPEK, 90], ['kuah_gulai', 200]], 'mangkok'));
  // Malang Strudel
  for (const [t, f] of [['Apel', [[[60, 0.3, 15, 0.2], 18], ['gula', 3]]], ['Cokelat Keju', [['coklat_isi', 10], ['keju_olahan', 6]]], ['Pisang Cokelat', [['pisang', 15], ['coklat_isi', 6]]], ['Nanas', [['selai_buah', 18]]], ['Keju', [['krim_keju', 15]]], ['Durian', [['durian', 10], ['custard', 8]]], ['Nangka', [['nangka', 12], ['custard', 6]]], ['Ubi Ungu', [['ubi_rebus', 15], ['gula', 3]]]]) {
    o.push(slice(`Malang Strudel ${t} (1 potong)`, 'Malang Strudel', ['strudel malang', 'oleh oleh malang'], [['puff', 25], ...f]));
  }
  // Getuk goreng Sokaraja
  for (const [t, extra] of [['original gula merah', []], ['keju', [['keju_olahan', 5]]], ['cokelat', [['meses', 4]]]]) {
    o.push(slice(`Getuk Goreng H. Tohirin ${t} (1 potong)`, 'Getuk Goreng Sokaraja H. Tohirin', ['getuk goreng', 'sokaraja', 'oleh oleh purwokerto'], [['singkong_rebus', 30], ['gula_aren', 8], ['tepung_terigu', 3], ['minyak', 5], ...extra]));
  }
  // Moci Sukabumi
  for (const t of ['kacang', 'cokelat', 'durian', 'keju', 'green tea', 'wijen', 'kacang merah']) {
    const isi = t === 'kacang' ? [['kacang_tanah', 4], ['gula', 3]] : t === 'cokelat' ? [['coklat_isi', 7]] : t === 'durian' ? [['durian', 4], ['pasta_khijau', 4]] : t === 'keju' ? [['keju_olahan', 3], ['gula', 3]] : t === 'green tea' ? [['pasta_khijau', 7]] : t === 'wijen' ? [['wijen', 2], ['pasta_khijau', 5]] : [['pasta_kmerah', 7]];
    o.push(...boxed({ n: `Moci Sukabumi ${t}`, m: null, cat: 'Oleh-oleh', v: 'umum', s: ['snack'], a: ['moci', 'mochi', 'oleh oleh sukabumi'] }, [[MOCI, 18], ['tepung_tapioka', 1], ...isi], 'buah', 1, 10));
  }
  // Kue balok Bandung
  for (const [t, extra] of [['original', []], ['cokelat lumer', [['coklat_isi', 10]]], ['keju', [['keju_olahan', 8]]], ['green tea', [['coating_putih', 6]]], ['red velvet', [['cc_frosting', 6]]], ['ovomaltine', [['ovomaltine', 8]]]]) {
    o.push(slice(`Kue balok ${t}`, null, ['kue balok', 'oleh oleh bandung'], [['tepung_terigu', 12], ['telur', 6], ['gula', 6], ['susu_full', 8], ['margarin', 4], ['air', 4], ...extra], 'buah'));
  }
  // Bingka, kue bagea, klappertaart, pancake durian, spiku, bolu kemojo
  for (const [n, parts, unit] of [
    ['Bingka kentang (1 potong)', [['kentang_rebus', 20], ['telur', 10], ['santan_kental', 20], ['gula', 12], ['tepung_terigu', 4]], 'potong'],
    ['Bingka pandan (1 potong)', [['tepung_terigu', 8], ['telur', 10], ['santan_kental', 25], ['gula', 12]], 'potong'],
    ['Bingka tapai (1 potong)', [['tape_singkong', 20], ['telur', 10], ['santan_kental', 20], ['gula', 10]], 'potong'],
    ['Bagea kenari (1 keping)', [['tepung_tapioka', 9], ['gula', 4], ['almond', 2]], 'keping'],
    ['Bagea sagu kelapa (1 keping)', [['tepung_tapioka', 9], ['gula', 4], ['kelapa_parut', 2]], 'keping'],
    ['Klappertaart original (1 cup)', [['kelapa_parut', 25], ['susu_full', 60], ['telur', 15], ['gula', 15], ['tepung_terigu', 8], ['mentega', 8], ['kismis', 5], ['almond', 4]], 'cup'],
    ['Klappertaart kenari keju (1 cup)', [['kelapa_parut', 25], ['susu_full', 60], ['telur', 15], ['gula', 15], ['tepung_terigu', 8], ['mentega', 8], ['keju_cheddar', 6], ['almond', 6]], 'cup'],
    ['Klappertaart durian (1 cup)', [['kelapa_parut', 20], ['susu_full', 60], ['telur', 15], ['gula', 15], ['tepung_terigu', 8], ['mentega', 8], ['durian', 15]], 'cup'],
    ['Pancake durian Medan (1 pcs)', [['kulit_dadar', 12], ['whipped_cream', 25], ['durian', 25]], 'pcs'],
    ['Spiku Surabaya (1 potong)', [['lapis_sby', 50]], 'potong'],
    ['Bolu kemojo Riau (1 potong)', [['tepung_terigu', 10], ['telur', 12], ['santan_kental', 20], ['gula', 12]], 'potong'],
    ['Bolu cukke Bugis (1 buah)', [['tepung_beras', 15], ['gula_aren', 12], ['telur', 5], ['air', 8]], 'buah'],
    ['Kue lapis legit Medan (1 potong)', [['lapis_legit', 35]], 'potong'],
  ]) o.push(slice(n, null, ['oleh oleh'], parts, unit));
  // Bakpao Telo (Malang/Pasuruan)
  for (const t of ['kacang hijau', 'cokelat', 'kacang merah', 'keju', 'ubi ungu', 'durian']) {
    o.push(...boxed({ n: `Bakpao Telo ${t}`, m: 'Bakpao Telo', cat: 'Bakpao Telo', v: 'merchant', s: ['snack'], a: ['bakpao telo', 'oleh oleh malang'] }, [['roti_manis', 30], ['ubi_rebus', 12], ...fill(t, 22)], 'buah', 1, 6));
  }

  // Keripik & camilan oleh-oleh (per 100 g, basis g)
  const KP = [
    ['Keripik Sanjay balado', [['singkong_rebus', 0], [[520, 2, 60, 30], 100]], ['sanjay', 'keripik balado', 'oleh oleh padang'], 30],
    ['Keripik singkong pedas manis', [[[515, 2, 62, 28], 100]], ['keripik singkong'], 30],
    ['Keripik pisang Lampung cokelat', [[[520, 3, 62, 28], 100]], ['keripik pisang lampung'], 30],
    ['Keripik pisang Lampung keju', [[[525, 4, 60, 29], 100]], ['keripik pisang lampung'], 30],
    ['Keripik pisang Lampung manis', [[[515, 2.3, 64, 27], 100]], ['keripik pisang lampung'], 30],
    ['Keripik tempe Malang', [[[510, 14, 40, 33], 100]], ['keripik tempe'], 30],
    ['Keripik buah nangka Malang', [[[450, 3, 70, 17.5], 100]], ['keripik buah', 'keripik nangka'], 25],
    ['Keripik buah apel Malang', [[[440, 1.5, 72, 16], 100]], ['keripik apel'], 25],
    ['Amplang Samarinda', [[[480, 10, 60, 22], 100]], ['amplang', 'kerupuk ikan'], 30],
    ['Kerupuk kulit (rambak)', [[[540, 60, 1, 33], 100]], ['rambak', 'kerupuk kulit'], 20],
    ['Kemplang Palembang panggang', [[[400, 12, 78, 3.5], 100]], ['kemplang'], 25],
    ['Keripik kentang balado', [[[530, 5, 55, 32], 100]], ['kentang balado'], 30],
    ['Rengginang ketan', [[[490, 6.5, 65, 22.5], 100]], ['rengginang'], 25],
    ['Kacang bawang', [[[600, 25, 18, 48], 100]], ['kacang bawang'], 30],
    ['Kacang disko (kacang telur)', [[[520, 15, 45, 31], 100]], ['kacang telur', 'kacang atom'], 30],
    ['Emping melinjo', [[[480, 12, 60, 22], 100]], ['emping'], 20],
    ['Keripik paru', [[[540, 40, 12, 37], 100]], ['keripik paru'], 25],
    ['Telur gabus keju', [[[520, 7, 55, 30], 100]], ['telur gabus', 'kue lebaran'], 30],
  ];
  for (const [n, parts, a, sg] of KP) {
    const t = sum(parts.filter(([, g]) => g > 0));
    o.push(mk({ n, cat: 'Camilan oleh-oleh', v: 'kemasan', b: 'g', s: ['snack'], a, sg, sl: `1 genggam (±${sg} g)`, ...per100(t), ref: 'estimasi per 100 g: bahan digoreng (minyak ±28–33%) + bumbu/gula' }));
  }
  return dedupe(o);
}
