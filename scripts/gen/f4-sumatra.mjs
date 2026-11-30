/**
 * F4 — Masakan daerah Sumatra: Aceh, Sumut/Batak/Medan, Minang (non-lauk Padang), Riau/Kepri/Jambi/Bengkulu,
 * Palembang/Babel, Lampung. AI Food Decomposition per komponen (lihat f4-base.mjs).
 * Asumsi umum: nasi 150 g, lontong/ketupat 150 g, minyak tumis 8–12 g/porsi, kuah santan sesuai jenis.
 * Item non-halal selalu diberi "(babi)" di nama dan alias "non-halal".
 */
import { gen, dish, dedupe, K, SZ } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'umum', cat: 'Masakan daerah', ...o }));

// ================= ACEH =================
{
  const a = ['aceh', 'masakan aceh'];
  const prot = [
    ['daging', [['sapi_rebus', 50]]], ['ayam', [['ayam_suwir', 50]]], ['udang', [['udang', 50]]],
    ['kepiting', [['kepiting', 60]]], ['cumi', [['cumi', 50]]], ['seafood', [['udang', 30], ['cumi', 30]]],
    ['telur', [['telur_dadar', 50]]], ['daging telur', [['sapi_rebus', 50], ['telur_dadar', 50]]],
    ['spesial (daging, udang, telur)', [['sapi_rebus', 40], ['udang', 30], ['telur_dadar', 50]]],
  ];
  const add = [['', []], ['+ emping', [['emping', 15]]]];
  R({ n: 'Mie Aceh goreng', a: [...a, 'mi aceh', 'mie aceh'], unit: 'piring', base: [['mi_kuning_basah', 200], ['minyak', 12], ['kuah_kari', 20], ['sayur_mentah', 40]], dims: [prot, add], note: 'mi tebal, bumbu kari ditumis' });
  R({ n: 'Mie Aceh tumis (goreng basah)', a: [...a, 'mi aceh', 'mie aceh basah'], unit: 'piring', base: [['mi_kuning_basah', 200], ['minyak', 10], ['kuah_kari', 80], ['sayur_mentah', 40]], dims: [prot, add] });
  R({ n: 'Mie Aceh kuah', a: [...a, 'mi aceh', 'mie aceh rebus'], unit: 'mangkuk', base: [['mi_kuning_basah', 200], ['minyak', 5], ['kuah_kaldu_sapi', 200], ['kuah_kari', 50], ['sayur_mentah', 40]], dims: [prot, add] });
  R({ n: 'Kuah beulangong', a: [...a, 'gulai beulangong'], unit: 'mangkuk', base: [['nangka_muda', 60], ['kuah_gulai', 150]], dims: [[['kambing', [['kambing_gulai', 120]]], ['sapi', [['sapi_rebus', 120]]]], K.nasi] });
  R({ n: 'Ayam tangkap', a: [...a, 'ayam tangkap aceh'], base: [['minyak', 8], ['sayur_mentah', 10]], dims: [[['(1 porsi ±4 potong kecil)', [['ayam_goreng', 150]]], ['(1/2 ekor kampung)', [['ayam_goreng', 250], ['minyak', 5]]], ['(1 ekor kampung)', [['ayam_goreng', 500], ['minyak', 12]]]], K.nasi], note: 'ayam kampung goreng + daun temurui/pandan goreng' });
  R({ n: 'Sie reuboh', a: [...a, 'sie reuboh aceh'], base: [['sie_reuboh', 100]], dims: [K.nasi] });
  R({ n: 'Sie itek (gulai bebek Aceh)', a: [...a, 'gulai bebek'], base: [['bebek_bakar', 110], ['kuah_gulai', 100]], dims: [K.nasi], note: 'daging bebek dimasak kari kental' });
  R({ n: 'Kari kambing Aceh', a: [...a, 'kari kambing'], base: [['kambing_gulai', 100], ['kuah_kari', 150]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ roti cane', [['roti_cane', 100]]], ['+ nasi gurih', [['nasi_uduk', 150]]]]] });
  R({ n: 'Asam keueng ikan tongkol', a: [...a, 'asam keueng'], base: [['ikan_tongkol', 100], ['kuah_pindang', 150], ['minyak', 3]], dims: [K.nasi] });
  R({ n: 'Keumamah (gulai ikan kayu)', a: [...a, 'keumamah', 'ikan kayu'], base: [['ikan_asar', 60], ['kuah_gulai', 70], ['kentang_rebus', 40]], dims: [K.nasi], ai: 1 });
  R({ n: 'Kuah pliek u', a: [...a, 'pliek u', 'gulai pliek'], base: [['sayur_daun', 60], ['nangka_muda', 40], ['kacang_panjang', 30], ['kuah_gulai', 120], ['kelapa_parut', 15]], dims: [K.nasi], ai: 1 });
  R({ n: 'Nasi gurih Aceh', a: [...a, 'nasi gurih'], base: [['nasi_uduk', 200], ['kerupuk', 5], ['sambal_cabai_minyak', 10]], dims: [[['ayam goreng', [['ayam_goreng', 90]]], ['telur balado', [['telur_balado', 60]]], ['daging masak merah', [['sapi_semur', 70]]], ['kari ayam', [['ayam_gulai', 90], ['kuah_kari', 40]]], ['ikan teri kacang', [['teri_goreng', 15], ['kacang_goreng', 10]]], ['komplit', [['ayam_goreng', 70], ['telur_balado', 55], ['teri_goreng', 10], ['perkedel', 40]]]]] });
  R({ n: 'Nasi briyani Aceh', a: [...a, 'nasi kebuli aceh', 'biryani'], base: [['nasi', 220], ['minyak', 12], ['acar', 30]], dims: [[['kambing', [['kambing_gulai', 110]]], ['ayam', [['ayam_gulai', 120]]], ['sapi', [['sapi_rebus', 100]]]]] });
  R({ n: 'Martabak Aceh', a: [...a, 'martabak aceh'], s: ['snack', 'utama'], base: [['roti_cane', 90], ['minyak', 12], ['acar', 30]], dims: [[['telur ayam', [['telur', 110]]], ['telur bebek', [['telur_bebek', 130]]], ['daging telur', [['telur', 110], ['kornet_sapi', 40]]], ['spesial telur bebek daging', [['telur_bebek', 130], ['kornet_sapi', 50]]]], [['', []], ['+ kuah kari', [['kuah_kari', 60]]]]] });
  R({ n: 'Roti cane', a: [...a, 'roti canai', 'roti cane aceh'], s: ['sarapan', 'snack'], base: [['roti_cane', 100]], dims: [[['polos', []], ['gula', [['gula', 12]]], ['susu kental manis', [['skm', 25]]], ['cokelat', [['meses', 15], ['skm', 15]]], ['keju', [['keju_olahan', 20], ['skm', 15]]], ['telur', [['telur_dadar', 55]]], ['kari kambing', [['kambing_gulai', 50], ['kuah_kari', 100]]], ['kari ayam', [['ayam_gulai', 60], ['kuah_kari', 100]]], ['kari sapi', [['sapi_rebus', 50], ['kuah_kari', 100]]], ['kuah kari saja', [['kuah_kari', 100]]]]] });
  R({ n: 'Timphan', a: [...a, 'timphan aceh'], s: ['snack'], cat: 'Kue daerah', unit: 'pcs', base: [['tepung_ketan', 18], ['pisang', 15], ['santan_kental', 6]], dims: [[['pisang isi srikaya', [['skm', 6], ['telur', 4], ['gula', 4]]], ['pisang isi kelapa', [['kelapa_parut', 10], ['gula_aren', 5]]]]] });
  R({ n: 'Mie caluk', a: [...a, 'mie caluk', 'mi caluk'], unit: 'porsi', base: [['mi_kuning_basah', 150], ['bumbu_kacang_encer', 40], ['sayur_mentah', 40], ['kerupuk', 5]], dims: [[['', []], ['+ telur', [['telur', 55]]]]], ai: 1 });
}

// ================= SUMUT / BATAK / MEDAN =================
{
  const a = ['medan', 'sumut'];
  const ab = ['batak', 'sumut'];
  R({ n: 'Soto Medan', a: [...a, 'soto medan'], unit: 'mangkuk', base: [['kuah_soto_susu', 280], ['tauge', 15], ['bawang_goreng_t', 3]], dims: [[['ayam', [['ayam_suwir', 70]]], ['daging', [['sapi_rebus', 70]]], ['babat', [['babat', 70]]], ['udang', [['udang', 60]]], ['campur (daging, babat, paru)', [['sapi_rebus', 40], ['babat', 30], ['paru_goreng', 20]]]], K.soto, [['', []], ['+ perkedel', [['perkedel', 50]]]]] });
  R({ n: 'Lontong Medan', a: [...a, 'lontong medan', 'lontong sayur medan'], s: ['sarapan', 'utama'], base: [['lontong', 200], ['sayur_lodeh', 150], ['kerupuk', 8], ['teri_goreng', 8], ['kacang_goreng', 8], ['serundeng', 8]], dims: [[['', []], ['+ telur balado', [['telur_balado', 60]]], ['+ rendang', [['daging_sapi_rendang_mentah', 50], ['santan_kental', 10]]], ['+ ayam gulai', [['ayam_gulai', 80]]], ['+ tauco udang', [['udang', 30], ['kuah_gulai', 20]]], ['komplit (telur, rendang, teri)', [['telur_balado', 60], ['daging_sapi_rendang_mentah', 40], ['santan_kental', 8]]]]] });
  R({ n: 'Mie gomak', a: [...ab, 'mie gomak', 'mi gomak', 'spaghetti batak'], base: [['mi_kuning_basah', 0], ['makaroni_rebus', 0], ['mi_telur_rebus', 200], ['sayur_mentah', 30]], dims: [[['goreng', [['minyak', 12], ['bumbu_kuning', 20]]], ['kuah', [['kuah_soto_santan', 250], ['minyak', 4]]]], [['', []], ['+ telur', [['telur', 55]]], ['+ ayam', [['ayam_suwir', 50]]]]], note: 'mi lidi tebal + andaliman' });
  R({ n: 'Arsik ikan mas', a: [...ab, 'arsik', 'ikan arsik'], base: [['ikan_mas', 140], ['bumbu_kuning', 50], ['kacang_panjang', 20]], dims: [K.nasi] });
  R({ n: 'Naniura ikan mas', a: [...ab, 'naniura', 'dekke naniura'], base: [['ikan_kuah', 120], ['bumbu_kuning', 25]], dims: [K.nasi], ai: 1, note: 'ikan diasamkan jeruk jungga, tanpa dimasak' });
  R({ n: 'Saksang (babi)', a: [...ab, 'saksang', 'non-halal', 'babi'], base: [['babi_saksang', 150], ['santan_kental', 15]], dims: [K.nasi] });
  R({ n: 'Babi panggang Karo (babi)', a: [...ab, 'bpk', 'babi panggang karo', 'non-halal', 'babi'], base: [['babi_samcan', 120], ['sambal_terasi', 20], ['sayur_daun', 50], ['kuah_bening', 150]], dims: [K.nasi] });
  R({ n: 'Daun ubi tumbuk', a: [...ab, 'daun singkong tumbuk', 'daun ubi tumbuk'], base: [['daun_singkong', 120], ['santan_kental', 25], ['teri_goreng', 8]], dims: [K.nasi] });
  R({ n: 'Ikan sale Batak', a: [...ab, 'ikan sale'], base: [['ikan_asar', 80], ['sambal_cabai_minyak', 20]], dims: [K.nasi], ai: 1 });
  R({ n: 'Kwetiau goreng Medan', a: [...a, 'kwetiau medan', 'kwetiau goreng'], unit: 'piring', base: [['kwetiau_goreng_polos', 250], ['tauge', 20], ['sayur_mentah', 20]], dims: [[['ayam', [['ayam_suwir', 50]]], ['sapi', [['sapi_rebus', 50]]], ['udang', [['udang', 50]]], ['seafood', [['udang', 30], ['cumi', 30]]], ['telur', []], ['kerang', [['kerang', 50]]], ['(babi)', [['babi_char_siu', 50]]]], [['', [['telur', 0]]], ['+ telur', [['telur_dadar', 50]]], ['+ telur bebek', [['telur_bebek', 65]]]]] });
  R({ n: 'Kwetiau siram Medan', a: [...a, 'kwetiau siram'], unit: 'piring', base: [['kwetiau_rebus', 230], ['minyak', 8], ['kuah_kaldu_sapi', 150], ['tepung_tapioka', 6], ['sayur_mentah', 30]], dims: [[['ayam', [['ayam_suwir', 50]]], ['sapi', [['sapi_rebus', 50]]], ['seafood', [['udang', 30], ['cumi', 30]]]], [['', []], ['+ telur', [['telur', 50]]]]] });
  R({ n: 'Mie balap Medan', a: [...a, 'mie balap', 'mi balap'], unit: 'piring', base: [['mi_goreng_polos', 220], ['tauge', 30], ['sayur_mentah', 15]], dims: [[['telur', [['telur_dadar', 50]]], ['ayam', [['ayam_suwir', 50]]], ['udang', [['udang', 50]]], ['kepiting', [['kepiting', 50]]]]] });
  R({ n: 'Bihun bebek Medan', a: [...a, 'bihun bebek'], unit: 'mangkuk', base: [['bihun_rebus', 180], ['kuah_kaldu_sapi', 300], ['sayur_daun', 30]], dims: [[['', [['bebek_bakar', 90]]], ['(paha)', [['bebek_bakar', 130]]]]] });
  R({ n: 'Bakmi Medan pangsit', a: [...a, 'mie pangsit medan', 'bakmi medan'], unit: 'mangkuk', base: [['mi_telur_rebus', 180], ['minyak', 8], ['sayur_daun', 30], ['pangsit_rebus', 40], ['kuah_mi_ayam', 200]], dims: [[['ayam', [['ayam_suwir', 50]]], ['ayam jamur', [['ayam_suwir', 40], ['sayur_daun', 20]]], ['char siu (babi)', [['babi_char_siu', 50]]]]] });
  R({ n: 'Nasi lemak Medan', a: [...a, 'nasi lemak'], s: ['sarapan', 'utama'], base: [['nasi_uduk', 180], ['teri_goreng', 10], ['kacang_goreng', 10], ['timun', 20], ['sambal_cabai_minyak', 15]], dims: [[['telur rebus', [['telur', 55]]], ['ayam goreng', [['ayam_goreng', 90]]], ['rendang', [['daging_sapi_rendang_mentah', 60], ['santan_kental', 10]]], ['komplit', [['telur', 55], ['ayam_goreng', 70]]]]] });
  R({ n: 'Durian pancake Medan', a: [...a, 'pancake durian'], s: ['snack'], cat: 'Kue daerah', unit: 'pcs', base: [['tepung_terigu', 8], ['telur', 6], ['whipped_cream', 15]], dims: [[['', [[[147, 1.5, 27, 5.3], 35]]]]] });
  R({ n: 'Martabak piring Medan', a: [...a, 'martabak piring'], s: ['snack'], cat: 'Kue daerah', unit: 'pcs', base: [['tepung_terigu', 40], ['telur', 25], ['margarin', 10], ['skm', 15], ['gula', 8]], dims: [[['original', []], ['cokelat', [['meses', 15]]], ['keju', [['keju_olahan', 20]]], ['cokelat keju', [['meses', 10], ['keju_olahan', 15]]], ['durian', [[[147, 1.5, 27, 5.3], 40]]], ['kacang', [['kacang_tanah', 15]]]]] });
  R({ n: 'Pecel Medan (sayur + bumbu kacang)', a: [...a, 'pecel medan'], base: [['sayur_daun', 80], ['tauge', 30], ['kol', 30], ['bumbu_kacang_encer', 60], ['kerupuk', 8]], dims: [[['', []], ['+ lontong', [['lontong', 150]]], ['+ mi lidi', [['mi_telur_rebus', 100]]]]] });
  R({ n: 'Ikan nila bakar Batak (andaliman)', a: [...ab, 'nila bakar andaliman'], base: [['ikan_bakar', 150], ['sambal_cabai_minyak', 20]], dims: [K.nasi] });
}

// ================= MINANG (non-lauk Padang) =================
{
  const a = ['minang', 'padang', 'sumbar'];
  for (const [jenis, kuah, al] of [['Padang', 'kuah_sate_padang', 'sate padang'], ['Pariaman', 'kuah_sate_padang', 'sate pariaman'], ['Danguang-Danguang', 'kuah_sate_padang', 'sate danguang']]) {
    R({ n: `Sate ${jenis}`, a: [...a, al], s: ['utama', 'snack'], base: [], dims: [
      [['daging', [['sapi_sate', 12]]], ['lidah', [[[224, 15, 3.7, 16], 12]]], ['jantung', [[[165, 26, 0.2, 5.5], 12]]], ['usus', [['usus_sapi', 12]]], ['campur', [['sapi_sate', 6], ['usus_sapi', 3], [[165, 26, 0.2, 5.5], 3]]]],
      [['(5 tusuk + kuah)', (p) => [...p.map(([i, g]) => [i, g * 4]), [kuah, 60]]], ['(10 tusuk + kuah)', (p) => [...p.map(([i, g]) => [i, g * 9]), [kuah, 100]]], ['(15 tusuk + kuah)', (p) => [...p.map(([i, g]) => [i, g * 14]), [kuah, 140]]]],
      [['', []], ['+ ketupat', [['ketupat', 150]]]],
    ], note: 'per tusuk ±12 g daging rebus-bakar; kuah kental tepung beras' });
  }
  R({ n: 'Lontong pical', a: [...a, 'lontong pecel padang', 'lontong pical'], s: ['sarapan', 'utama'], base: [['lontong', 150], ['sayur_daun', 60], ['tauge', 30], ['kol', 20], ['bumbu_kacang_encer', 70], ['kerupuk', 10]], dims: [[['', []], ['+ telur', [['telur', 55]]], ['+ kerupuk merah', [['kerupuk', 10]]]]] });
  R({ n: 'Lontong sayur Padang', a: [...a, 'lontong padang'], s: ['sarapan', 'utama'], base: [['lontong', 180], ['sayur_nangka', 120], ['kacang_panjang', 20], ['kuah_gulai', 60], ['kerupuk', 8]], dims: [[['', []], ['+ telur balado', [['telur_balado', 60]]], ['+ rendang', [['daging_sapi_rendang_mentah', 50], ['santan_kental', 10]]], ['+ gulai paku', [['pakis', 60]]], ['+ perkedel', [['perkedel', 50]]]]] });
  R({ n: 'Katupek gulai paku', a: [...a, 'ketupat gulai pakis', 'katupek'], s: ['sarapan', 'utama'], base: [['ketupat', 180], ['pakis', 80], ['kuah_gulai', 120]], dims: [[['', []], ['+ telur', [['telur_balado', 60]]], ['+ kerupuk merah', [['kerupuk', 12]]], ['+ tunjang', [['kikil', 60]]], ['+ paru goreng', [['paru_goreng', 40]]]]] });
  R({ n: 'Katupek gulai cubadak', a: [...a, 'ketupat gulai nangka'], s: ['sarapan', 'utama'], base: [['ketupat', 180], ['nangka_muda', 80], ['kuah_gulai', 120]], dims: [[['', []], ['+ telur', [['telur_balado', 60]]], ['+ kerupuk merah', [['kerupuk', 12]]]]] });
  R({ n: 'Soto Padang', a: [...a, 'soto padang'], unit: 'mangkuk', base: [['kuah_kaldu_sapi', 250], ['paru_goreng', 0], ['bihun_rebus', 40], ['perkedel', 40], ['kerupuk', 8], ['bawang_goreng_t', 3]], dims: [[['daging goreng', [['sapi_goreng_suwir', 50]]], ['paru goreng', [['paru_goreng', 50]]], ['campur (daging + paru)', [['sapi_goreng_suwir', 30], ['paru_goreng', 30]]]], K.soto] });
  R({ n: 'Nasi kapau', a: [...a, 'nasi kapau', 'kapau'], unit: 'piring', base: [['nasi', 200], ['sayur_nangka', 80], ['kacang_panjang', 30], ['sambal_hijau_padang', 15]], dims: [[['gulai tambusu', [['usus_sapi', 70], ['telur', 25], ['kuah_gulai', 40]]], ['ayam bakar kapau', [['ayam_bakar', 100]]], ['gulai kepala ikan', [['ikan_kuah', 90], ['kuah_gulai', 60]]], ['rendang', [['daging_sapi_rendang_mentah', 70], ['santan_kental', 12]]], ['gulai tunjang', [['kikil', 80], ['kuah_gulai', 50]]], ['dendeng batokok', [['dendeng_balado', 50]]], ['ayam goreng', [['ayam_goreng', 100]]], ['telur dadar', [['telur_dadar', 70]]]]] });
  R({ n: 'Kerupuk kuah (karupuak kuah)', a: [...a, 'kerupuk kuah', 'karupuak kuah'], s: ['snack'], base: [['kerupuk', 25], ['kuah_sate_padang', 80]], dims: [[['', []], ['+ mi kuning', [['mi_kuning_basah', 60]]], ['+ sate', [['sapi_sate', 25]]]]] });
  R({ n: 'Lamang tapai', a: [...a, 'lemang tapai', 'lamang'], s: ['snack', 'sarapan'], cat: 'Kue daerah', base: [['ketan', 100], ['santan_kental', 10], ['tape_ketan', 50]], dims: [[['(1 potong + tapai)', []], ['(2 potong + tapai)', (p) => p]]] });
  R({ n: 'Es tebak', a: [...a, 'es tebak padang'], d: 1, s: ['snack'], cat: 'Minuman tradisional', base: [['cendol', 30], ['cincau', 30], ['kolang_kaling', 20], ['tape_ketan', 15], ['sirup_merah', 20], ['skm', 20], ['es_batu', 150], ['air_kelapa', 0]], dims: [[['', []], ['+ alpukat', [['alpukat_k', 30]]], ['+ durian', [[[147, 1.5, 27, 5.3], 30]]]]] });
  R({ n: 'Teh talua', a: [...a, 'teh telur', 'teh talua'], d: 1, s: ['sarapan', 'snack'], cat: 'Minuman tradisional', unit: 'gelas', base: [['teh_seduh', 200], ['telur', 20], ['gula', 15]], dims: [[['', []], ['+ susu kental manis', [['skm', 20]]], ['telur bebek', [['telur_bebek', 0]]]]], note: 'kuning telur dikocok dengan gula, dituang teh panas' });
  R({ n: 'Gulai itiak lado mudo', a: [...a, 'bebek cabai hijau', 'itiak lado mudo'], base: [['bebek_bakar', 120], ['sambal_hijau_padang', 30], ['kuah_gulai', 40]], dims: [K.nasi] });
  R({ n: 'Ampiang dadiah', a: [...a, 'dadiah'], s: ['snack', 'sarapan'], base: [[[98, 4, 5, 6.5], 80], [[380, 6, 85, 1], 30], ['gula_aren', 10]], dims: [K.none], ai: 1, note: 'dadih susu kerbau + emping beras' });
  R({ n: 'Sanjai (keripik singkong balado)', a: [...a, 'karupuak sanjai', 'keripik balado'], s: ['snack'], cat: 'Camilan daerah', base: [[[520, 1.5, 62, 29], 30]], dims: [[['(30 g)', []], ['(100 g)', (p) => p.map(([i, g]) => [i, g * 2.333])]]] });
}

// ================= RIAU / KEPRI / JAMBI / BENGKULU =================
{
  const a = ['melayu', 'riau'];
  R({ n: 'Gulai ikan patin', a: [...a, 'gulai patin'], base: [['ikan_patin', 130], ['kuah_gulai', 120]], dims: [K.nasi] });
  R({ n: 'Gulai ikan patin tempoyak', a: [...a, 'jambi', 'patin tempoyak', 'tempoyak'], base: [['ikan_patin', 130], ['kuah_gulai', 80], [[115, 1.5, 27, 0.5], 30]], dims: [K.nasi], ai: 1 });
  for (const [ikan, v] of [['patin', 'ikan_patin'], ['tongkol', 'ikan_tongkol'], ['kakap', 'ikan_kuah'], ['baung', 'ikan_patin'], ['pari', 'ikan_kuah']]) {
    R({ n: `Asam pedas ikan ${ikan}`, a: [...a, 'asam pedas', `asam pedas ${ikan}`], base: [[v, 130], ['kuah_pindang', 150], ['minyak', 5], ['terong', 0]], dims: [K.nasi] });
  }
  R({ n: 'Mie lendir', a: [...a, 'kepri', 'batam', 'mi lendir'], s: ['sarapan', 'utama'], unit: 'piring', base: [['mi_kuning_basah', 150], ['tauge', 30], [[150, 4, 22, 5], 150]], dims: [[['', []], ['+ telur rebus', [['telur', 55]]]]], ai: 1, note: 'kuah kental kacang + ubi' });
  R({ n: 'Otak-otak Kepri', a: [...a, 'kepri', 'otak otak bakar daun'], s: ['snack'], base: [], dims: [[['(1 pcs)', [['otak_otak', 20]]], ['(10 pcs)', [['otak_otak', 200]]], ['(20 pcs)', [['otak_otak', 400]]]], [['', []], ['+ sambal kacang', [['bumbu_kacang_encer', 30]]]]] });
  R({ n: 'Luti gendang', a: [...a, 'kepri', 'luti gendang'], s: ['snack', 'sarapan'], cat: 'Kue daerah', unit: 'pcs', base: [['tepung_terigu', 25], ['minyak', 6], ['teri_goreng', 0], [[180, 10, 8, 12], 15]], dims: [K.none], ai: 1, note: 'roti goreng isi sambal ikan' });
  R({ n: 'Gonggong rebus', a: [...a, 'kepri', 'gonggong'], s: ['utama', 'snack'], base: [[[90, 16, 3, 1.5], 150], ['saus_sambal', 20]], dims: [K.none], ai: 1 });
  R({ n: 'Mie tarempa', a: [...a, 'kepri', 'mie tarempa'], unit: 'piring', base: [['mi_goreng_polos', 200], ['ikan_tongkol', 50], ['sayur_mentah', 20]], dims: [[['', []], ['+ telur', [['telur_dadar', 50]]]]], ai: 1 });
  R({ n: 'Nasi gemuk Jambi', a: [...a, 'jambi', 'nasi gemuk'], s: ['sarapan'], base: [['nasi_uduk', 180], ['teri_goreng', 10], ['kacang_goreng', 10], ['sambal_cabai_minyak', 15], ['timun', 15]], dims: [[['telur', [['telur', 55]]], ['ayam goreng', [['ayam_goreng', 90]]], ['ikan', [['ikan_goreng', 70]]], ['komplit', [['telur', 55], ['ayam_goreng', 70]]]]] });
  R({ n: 'Pendap Bengkulu', a: ['bengkulu', 'pendap'], base: [['ikan_kuah', 70], ['sayur_daun', 60], ['kelapa_parut', 30]], dims: [K.nasi], ai: 1, note: 'ikan + daun talas + kelapa parut dikukus lama' });
  R({ n: 'Gulai kemahang Bengkulu', a: ['bengkulu', 'kemahang'], base: [['sayur_daun', 100], ['kuah_gulai', 120], ['ikan_asin', 15]], dims: [K.nasi], ai: 1 });
  R({ n: 'Gulai ikan baung Riau', a: [...a, 'gulai baung'], base: [['ikan_patin', 130], ['kuah_gulai', 120]], dims: [K.nasi] });
  R({ n: 'Laksa Kepri', a: [...a, 'kepri', 'laksa'], unit: 'mangkuk', base: [['bihun_rebus', 120], ['kuah_kari', 220], ['ikan_tongkol', 40], ['tauge', 20]], dims: [[['', []], ['+ telur', [['telur', 55]]]]], ai: 1 });
}

// ================= PALEMBANG / BABEL =================
{
  const a = ['palembang', 'pempek', 'empek-empek'];
  const pempek = [
    ['kapal selam besar', 'pempek_goreng', 120, [['telur', 55]]], ['kapal selam kecil', 'pempek_goreng', 50, [['telur', 25]]],
    ['lenjer besar', 'pempek_goreng', 120, []], ['lenjer kecil', 'pempek_goreng', 30, []], ['adaan', 'pempek_goreng', 30, [['minyak', 1]]],
    ['kulit', 'pempek_goreng', 30, [['minyak', 1.5]]], ['keriting', 'pempek_goreng', 30, []], ['tahu', 'pempek_goreng', 25, [['tahu_goreng', 15]]],
    ['pistel (isi pepaya muda)', 'pempek_goreng', 40, [['sayur_daun', 10]]], ['telur kecil', 'pempek_goreng', 40, [['telur', 15]]],
    ['lenjer rebus (tanpa goreng)', 'pempek_rebus', 50, []],
  ];
  for (const [nm, base, g, extra] of pempek) {
    R({ n: `Pempek ${nm}`, a, s: ['snack', 'utama'], cat: 'Pempek', base: [[base, g], ...extra], dims: [[['(1 pcs)', []], ['(1 pcs + cuko)', [['cuko', g >= 100 ? 50 : 25]]]]] });
  }
  R({ n: 'Pempek campur', a, s: ['utama', 'snack'], cat: 'Pempek', base: [], dims: [[['(5 pcs kecil + cuko)', [['pempek_goreng', 160], ['cuko', 70]]], ['(10 pcs kecil + cuko)', [['pempek_goreng', 320], ['cuko', 120]]], ['(1 kapal selam + 4 kecil + cuko)', [['pempek_goreng', 240], ['telur', 55], ['cuko', 90]]]], [['', []], ['+ mi kuning', [['mi_kuning_basah', 50]]], ['+ timun & ebi', [['timun', 20], [[290, 60, 2, 3], 3]]]]] });
  R({ n: 'Lenggang Palembang', a: [...a, 'lenggang'], s: ['snack', 'utama'], cat: 'Pempek', base: [['pempek_rebus', 100], ['telur', 55], ['cuko', 50]], dims: [[['goreng', [['minyak', 8]]], ['panggang', []]]] });
  R({ n: 'Tekwan Palembang', a: [...a, 'tekwan'], unit: 'mangkuk', base: [['tekwan_bola', 100], ['kuah_tekwan', 250], ['bihun_rebus', 30], ['bawang_goreng_t', 3]], dims: [[['', []], ['+ jamur & bengkuang', [['sayur_daun', 30]]]], [['', []], ['(porsi jumbo)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]]] });
  R({ n: 'Model ikan Palembang', a: [...a, 'model ikan', 'model'], unit: 'mangkuk', base: [['pempek_goreng', 120], ['tahu_goreng', 25], ['kuah_tekwan', 250], ['bihun_rebus', 30]], dims: [[['', []], ['(model gendum)', [['tepung_terigu', 0]]]]] });
  R({ n: 'Laksan Palembang', a: [...a, 'laksan'], unit: 'mangkuk', base: [['pempek_rebus', 120], ['kuah_kari', 200]], dims: [[['', []], ['+ telur', [['telur', 55]]]]] });
  R({ n: 'Celimpungan Palembang', a: [...a, 'celimpungan'], unit: 'mangkuk', base: [['pempek_rebus', 120], ['kuah_kari', 200]], dims: [[['', []], ['+ telur', [['telur', 55]]]]], note: 'bola pempek besar, kuah santan kuning' });
  R({ n: 'Mie celor', a: [...a, 'mi celor'], unit: 'mangkuk', base: [['mi_kuning_basah', 180], ['kuah_kari', 180], ['udang', 25], ['tauge', 20]], dims: [[['', []], ['+ telur rebus', [['telur', 55]]]]] });
  R({ n: 'Burgo Palembang', a: [...a, 'burgo'], s: ['sarapan'], unit: 'mangkuk', base: [[[160, 2.5, 34, 1.2], 150], ['kuah_kari', 180]], dims: [[['', []], ['+ telur', [['telur', 55]]]]], ai: 1 });
  for (const [nm, v, g] of [['patin', 'ikan_patin', 130], ['baung', 'ikan_patin', 130], ['gabus', 'ikan_gabus', 130], ['daging sapi', 'sapi_rebus', 100], ['tulang sapi (iga)', 'iga_sapi', 120], ['udang', 'udang', 100], ['kepala ikan', 'ikan_kuah', 110]]) {
    R({ n: `Pindang ${nm} Palembang`, a: [...a, 'pindang', `pindang ${nm}`], base: [[v, g], ['kuah_pindang', 200], ['minyak', 2]], dims: [K.nasiOnly, [['', []], ['+ sambal mangga', [['sambal_cabai_minyak', 15], ['mangga', 15]]]]] });
  }
  R({ n: 'Martabak HAR', a: [...a, 'martabak har', 'martabak kari'], s: ['utama', 'snack'], base: [['roti_cane', 90], ['minyak', 10], ['kuah_kari', 120], ['kentang_rebus', 30]], dims: [[['telur ayam', [['telur', 110]]], ['telur bebek', [['telur_bebek', 130]]], ['telur ayam + bebek', [['telur', 55], ['telur_bebek', 65]]]], [['', []], ['+ daging', [['sapi_rebus', 30]]]]] });
  R({ n: 'Nasi minyak Palembang', a: [...a, 'nasi minyak'], base: [['nasi', 200], ['mentega', 8], ['minyak', 4], ['acar', 25]], dims: [[['ayam', [['ayam_gulai', 100]]], ['kambing', [['kambing_gulai', 90]]], ['malbi', [['sapi_semur', 80]]]]] });
  R({ n: 'Malbi Palembang', a: [...a, 'malbi', 'semur palembang'], base: [['sapi_semur', 100], ['kecap_manis', 10]], dims: [K.nasi] });
  R({ n: 'Kemplang panggang', a: [...a, 'kemplang'], s: ['snack'], cat: 'Camilan daerah', base: [], dims: [[['(1 pcs besar)', [[[380, 12, 75, 2], 15]]], ['(5 pcs)', [[[380, 12, 75, 2], 75]]], ['goreng (1 pcs)', [[[500, 9, 62, 24], 12]]]], [['', []], ['+ sambal', [['sambal_tomat', 10]]]]], ai: 1 });
  R({ n: 'Pempek panggang', a, s: ['snack'], cat: 'Pempek', base: [['pempek_rebus', 60]], dims: [[['(2 pcs + cuko)', [['cuko', 35], [[290, 60, 2, 3], 5]]]]] });
  const bb = ['bangka', 'babel'];
  R({ n: 'Mie Bangka', a: [...bb, 'bakmi bangka', 'mie bangka'], unit: 'mangkuk', base: [['mi_telur_rebus', 170], ['minyak', 8], ['tauge', 25], ['kuah_mi_ayam', 200]], dims: [[['ayam', [['ayam_suwir', 50]]], ['sapi', [['sapi_rebus', 50]]], ['ikan', [['bakso_ikan', 50]]], ['(babi)', [['babi_char_siu', 50]]]], [['', []], ['+ bakso', [['bakso_sapi', 40]]], ['+ pangsit', [['pangsit_rebus', 40]]]]] });
  R({ n: 'Lempah kuning ikan', a: [...bb, 'lempah kuning'], base: [['ikan_kuah', 130], ['kuah_kuning', 200]], dims: [[['', []], ['+ nanas', [[[50, 0.5, 13, 0.1], 30]]]], K.nasi] });
  R({ n: 'Otak-otak Bangka', a: [...bb, 'otak otak bangka'], s: ['snack'], base: [], dims: [[['(5 pcs + sambal tauco)', [['otak_otak', 125], ['saus_sambal', 20]]], ['(10 pcs + sambal tauco)', [['otak_otak', 250], ['saus_sambal', 35]]]]] });
}

// ================= LAMPUNG =================
{
  const a = ['lampung'];
  R({ n: 'Seruit Lampung', a: [...a, 'seruit'], base: [['ikan_bakar', 120], ['sambal_terasi', 25], [[115, 1.5, 27, 0.5], 15], ['sayur_mentah', 60]], dims: [K.nasi], note: 'ikan bakar + sambal tempoyak + lalapan' });
  R({ n: 'Gulai taboh', a: [...a, 'gulai taboh'], base: [['kacang_panjang', 40], ['rebung', 40], ['labu_siam', 40], ['kuah_gulai', 150], ['ikan_asar', 30]], dims: [K.nasi], ai: 1 });
  R({ n: 'Pindang ikan baung Lampung', a: [...a, 'pindang lampung'], base: [['ikan_patin', 130], ['kuah_pindang', 200]], dims: [K.nasi] });
  R({ n: 'Gulai ikan simah Lampung', a: [...a, 'gulai simah'], base: [['ikan_kuah', 120], ['kuah_gulai', 120]], dims: [K.nasi], ai: 1 });
}

// fix dims for helper typos: items with zero-gram placeholders are harmless (0 g)
export function items() {
  return dedupe(T.map((x) => ({ ...x, a: [...new Set([...(x.a ?? []), ...(/(babi)/.test(x.n) ? ['non-halal'] : [])])] })));
}
