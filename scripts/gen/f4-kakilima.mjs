/**
 * F4 — Kaki lima nasional (gerobak, tenda, warung tenda). Dekomposisi komponen (lihat f4-base.mjs).
 * Asumsi utama: nasi goreng gerobak = nasi 220 g + minyak 12 g + kecap 10 g; porsi jumbo = +50% semua komponen;
 * bakso halus 25 g/butir, urat 30 g; mie ayam = mi 170 g + minyak ayam 10 g; sate ayam 10 g daging matang/tusuk,
 * kambing/sapi 12 g/tusuk; bumbu kacang 5 g/tusuk; pecel lele = lele goreng + sambal + lalapan.
 */
import { gen, dedupe, K } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'kakilima', cat: 'Kaki lima', ...o }));
const JUMBO = [['', []], ['(porsi jumbo)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]];
const egg = [['tanpa telur', []], ['+ telur ceplok', [['telur_ceplok', 55]]], ['+ telur dadar', [['telur_dadar', 55]]], ['+ telur dobel', [['telur_dadar', 110]]]];

// ---------- nasi goreng gerobak ----------
const ng = [['biasa', []], ['spesial (ayam, bakso, sosis)', [['ayam_suwir', 30], ['bakso_sapi', 25], ['sosis_ayam', 20]]], ['ayam', [['ayam_suwir', 50]]], ['seafood', [['udang', 30], ['cumi', 30]]], ['kambing', [['kambing_gulai', 60]]], ['pete', [['pete', 30]]], ['ati ampela', [['ati_ampela', 50]]], ['gila', [['sosis_ayam', 25], ['bakso_sapi', 25], ['ayam_suwir', 20], ['saus_tomat', 15], ['sayur_mentah', 20]]], ['sosis', [['sosis_ayam', 40]]], ['bakso', [['bakso_sapi', 50]]], ['teri', [['teri_goreng', 20]]], ['babat', [['babat', 50]]], ['kornet', [['kornet_sapi', 40]]], ['udang', [['udang', 50]]], ['cumi', [['cumi', 50]]], ['jawa (ayam suwir + kol)', [['ayam_suwir', 30], ['kol', 30]]], ['petai teri', [['pete', 20], ['teri_goreng', 12]]], ['ikan asin', [['ikan_asin', 20]]]];
R({ n: 'Nasi goreng gerobak', a: ['nasi goreng', 'nasgor', 'nasi goreng tek tek'], unit: 'piring', base: [['nasi', 220], ['minyak', 12], ['kecap_manis', 10], ['bawang_goreng_t', 2], ['kerupuk', 5], ['acar', 15]], dims: [ng, egg, JUMBO] });

// ---------- mie / kwetiau / bihun tek-tek ----------
const top = [['telur', [['telur_dadar', 55]]], ['ayam', [['ayam_suwir', 40], ['telur_dadar', 30]]], ['bakso', [['bakso_sapi', 40], ['telur_dadar', 30]]], ['sosis', [['sosis_ayam', 35], ['telur_dadar', 30]]], ['seafood', [['udang', 25], ['cumi', 25], ['telur_dadar', 30]]], ['spesial (ayam, bakso, sosis, telur)', [['ayam_suwir', 30], ['bakso_sapi', 25], ['sosis_ayam', 20], ['telur_dadar', 55]]]];
const styles = [['goreng', [['minyak', 12], ['kecap_manis', 10]]], ['rebus', [['kuah_mi_ayam', 300], ['minyak', 5], ['kecap_manis', 5]]], ['nyemek', [['kuah_mi_ayam', 100], ['minyak', 9], ['kecap_manis', 8]]]];
for (const [nm, carb, g] of [['Mie', 'mi_kuning_basah', 170], ['Kwetiau', 'kwetiau_rebus', 200], ['Bihun', 'bihun_rebus', 180], ['Mie instan', 'mi_instan_matang', 160]]) {
  R({ n: `${nm} tek-tek`, a: ['tek tek', 'mie tektek', 'mi gerobak', nm.toLowerCase()], unit: 'piring', base: [[carb, g], ['kol', 30], ['sayur_daun', 20], ['bawang_goreng_t', 2]], dims: [styles, top, JUMBO] });
}
R({ n: 'Capcay gerobak', a: ['capcay', 'cap cay tek tek'], base: [['sayur_daun', 70], ['kol', 50], ['wortel', 30], ['minyak', 10], ['tepung_tapioka', 6]], dims: [[['goreng', []], ['kuah', [['kuah_kaldu_sapi', 150]]]], top, K.nasi] });

// ---------- bakso ----------
const bakso = [['halus (6 butir)', [['bakso_sapi', 150]]], ['urat (5 butir)', [['bakso_urat', 150]]], ['telur (1 besar + 3 kecil)', [['bakso_sapi', 125], ['telur', 50]]], ['mercon (1 besar + 3 kecil)', [['bakso_urat', 140], ['sambal_cabai_minyak', 25]]], ['tetelan', [['bakso_sapi', 100], ['tetelan', 50]]], ['keju (1 besar + 3 kecil)', [['bakso_sapi', 125], ['keju_olahan', 20]]], ['beranak (1 besar isi 4 kecil)', [['bakso_sapi', 170]]], ['jumbo urat (1 besar + 4 kecil)', [['bakso_urat', 120], ['bakso_sapi', 100]]], ['campur (halus + urat + tahu)', [['bakso_sapi', 75], ['bakso_urat', 60], ['tahu_isi', 40]]], ['ayam (6 butir)', [['bakso_ayam', 150]]], ['ikan (6 butir)', [['bakso_ikan', 150]]], ['iga', [['bakso_sapi', 75], ['iga_sapi', 100]]]];
const bcarb = [['kuah saja', []], ['+ mie kuning', [['mi_kuning_basah', 80]]], ['+ bihun', [['bihun_rebus', 80]]], ['+ mie + bihun', [['mi_kuning_basah', 50], ['bihun_rebus', 50]]], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]];
R({ n: 'Bakso', a: ['bakso', 'baso', 'bakso gerobak'], unit: 'mangkuk', base: [['kuah_bakso', 300], ['sayur_daun', 20], ['tauge', 10], ['bawang_goreng_t', 3], ['kecap_manis', 5], ['saus_sambal', 8]], dims: [bakso, bcarb, JUMBO] });

// ---------- mie ayam ----------
const ma = [['biasa', []], ['bakso', [['bakso_sapi', 50]]], ['pangsit goreng', [['pangsit_goreng', 25]]], ['pangsit rebus', [['pangsit_rebus', 50]]], ['ceker', [['ceker', 70]]], ['jamur', [[[30, 3, 5, 0.3], 40]]], ['ceker bakso', [['ceker', 50], ['bakso_sapi', 40]]], ['komplit (bakso, pangsit, ceker)', [['bakso_sapi', 40], ['pangsit_goreng', 20], ['ceker', 50]]], ['bakso pangsit', [['bakso_sapi', 40], ['pangsit_goreng', 20]]], ['telur', [['telur', 55]]], ['tetelan', [['tetelan', 40]]]];
R({ n: 'Mie ayam gerobak', a: ['mie ayam', 'mi ayam', 'bakmi ayam'], unit: 'mangkuk', base: [['mi_telur_rebus', 170], ['minyak', 10], ['ayam_suwir', 35], ['kecap_manis', 8], ['sayur_daun', 25], ['kuah_mi_ayam', 150]], dims: [ma, [['', []], ['yamin manis', [['kecap_manis', 8]]]], JUMBO] });

// ---------- soto gerobak ----------
const soto = [['ayam', [['ayam_suwir', 50]]], ['sapi', [['sapi_rebus', 50]]], ['babat', [['babat', 60]]], ['campur (daging + babat)', [['sapi_rebus', 30], ['babat', 30]]], ['ceker', [['ceker', 70]]], ['ati ampela', [['ati_ampela', 50]]], ['ayam kampung', [['ayam_kampung', 60]]]];
R({ n: 'Soto gerobak', a: ['soto', 'soto ayam', 'soto daging'], unit: 'mangkuk', base: [['bihun_rebus', 30], ['kol', 15], ['tauge', 15], ['bawang_goreng_t', 3]], dims: [soto, [['kuah bening', [['kuah_soto_bening', 280]]], ['kuah santan', [['kuah_soto_santan', 280]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]], [['', []], ['+ perkedel', [['perkedel', 40]]], ['+ sate telur puyuh', [['telur_puyuh', 33]]]]] });

// ---------- sate ----------
const sateUtama = [
  ['ayam', 'ayam_sate', 10, [['bumbu kacang', 'bumbu_kacang', 5], ['bumbu kecap', 'kecap_cabai', 4]]],
  ['ayam kulit', 'kulit_ayam_goreng', 4, [['bumbu kacang', 'bumbu_kacang', 5], ['bumbu kecap', 'kecap_cabai', 4]]],
  ['kambing', 'kambing_sate', 12, [['bumbu kecap', 'kecap_cabai', 4], ['bumbu kacang', 'bumbu_kacang', 5]]],
  ['sapi', 'sapi_sate', 12, [['bumbu kacang', 'bumbu_kacang', 5], ['bumbu kecap', 'kecap_cabai', 4]]],
  ['maranggi', 'sapi_sate', 14, [['sambal oncom', 'oncom', 4], ['sambal tomat', 'sambal_tomat', 4]]],
  ['taichan', 'ayam_suwir', 12, [['sambal', 'sambal_cabai_minyak', 3]]],
  ['ayam Madura', 'ayam_sate', 10, [['bumbu kacang', 'bumbu_kacang', 6]]],
  ['kelinci', 'ayam_suwir', 12, [['bumbu kacang', 'bumbu_kacang', 5]]],
];
for (const [nm, v, g, sauces] of sateUtama) {
  const extra = nm === 'ayam kulit' ? [['ayam_sate', 6]] : [];
  T.push(...gen({ v: 'kakilima', cat: 'Sate', n: `Sate ${nm} (1 tusuk, tanpa bumbu)`, a: ['sate', `sate ${nm}`], s: ['snack', 'utama'], base: [[v, g], ...extra], dims: [] }));
  for (const cnt of [5, 10, 15, 20]) {
    R({ n: `Sate ${nm} (${cnt} tusuk`, a: ['sate', `sate ${nm}`], cat: 'Sate', base: [[v, g * cnt], ...extra.map(([i, x]) => [i, x * cnt])], dims: [sauces.map(([l, k, s]) => [`+ ${l})`, [[k, s * cnt]]]), [['', []], ['+ lontong', [['lontong', 150]]], ['+ nasi', [['nasi', 150]]]]] });
  }
}
const sateKecil = [['usus', 'usus_ayam_goreng', 15], ['kulit', 'kulit_ayam_goreng', 15], ['telur puyuh', 'telur_puyuh', 33], ['ati ampela', 'ati_ampela', 25], ['kerang', 'kerang', 20], ['jamur', [30, 3, 5, 0.3], 30], ['bakso', 'bakso_sapi', 30], ['sosis', 'sosis_ayam', 25], ['cumi', 'cumi_goreng', 25], ['jantung ayam', [185, 26, 0.1, 8], 20]];
for (const [nm, v, g] of sateKecil) {
  R({ n: `Sate ${nm} bakar`, a: ['sate', `sate ${nm}`], cat: 'Sate', s: ['snack'], base: [], dims: [[[`(5 tusuk)`, [[v, g * 5], ['kecap_manis', 10]]], [`(10 tusuk)`, [[v, g * 10], ['kecap_manis', 20]]]]] });
}
R({ n: 'Gule kambing gerobak sate', a: ['gulai kambing', 'gule'], cat: 'Sate', unit: 'mangkuk', base: [['kambing_gulai', 70], ['kuah_gulai', 200]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]]] });
R({ n: 'Tongseng sapi', a: ['tongseng'], base: [['sapi_rebus', 80], ['kuah_gulai', 120], ['kol', 40], ['kecap_manis', 15]], dims: [K.nasi] });

// ---------- seblak ----------
const seblak = [['kerupuk', []], ['makaroni', [['makaroni_rebus', 70]]], ['ceker', [['ceker', 80]]], ['bakso', [['bakso_sapi', 60]]], ['sosis', [['sosis_ayam', 50]]], ['seafood', [['bakso_ikan', 40], ['cumi', 30]]], ['mie', [['mi_instan_matang', 80]]], ['tulang ayam', [[[180, 18, 0, 12], 70]]], ['komplit (ceker, bakso, sosis, makaroni)', [['ceker', 50], ['bakso_sapi', 40], ['sosis_ayam', 30], ['makaroni_rebus', 40]]], ['kwetiau', [['kwetiau_rebus', 80]]], ['siomay & dumpling', [['siomay_ikan', 60]]], ['batagor', [['tahu_isi', 60]]], ['tahu & otak-otak', [['tahu_goreng', 30], ['otak_otak', 30]]]];
R({ n: 'Seblak', a: ['seblak', 'seblak prasmanan', 'seblak level'], s: ['snack', 'utama'], unit: 'mangkuk', base: [['kerupuk_seblak', 60], ['sayur_daun', 15], ['minyak', 8]], dims: [seblak, [['kuah', [['kuah_seblak', 200]]], ['kering', [['minyak', 4]]]], [['', []], ['+ telur', [['telur', 55]]]], [['level 1', []], ['level 3', [['sambal_cabai_minyak', 8]]], ['level 5', [['sambal_cabai_minyak', 15]]]]], note: 'level = cabai + minyak cabai bertambah; level (cabai) tidak mengubah kalori secara berarti; minyak cabai ikut dihitung' });

// ---------- cilok, cimol, cireng, batagor, siomay ----------
R({ n: 'Cilok', a: ['cilok', 'aci dicolok'], s: ['snack'], base: [], dims: [[['bumbu kacang', [['bumbu_kacang_encer', 30]]], ['kuah', [['kuah_bakso', 150], ['saus_sambal', 10]]], ['isi telur puyuh + bumbu kacang', [['telur_puyuh', 30], ['bumbu_kacang_encer', 30]]], ['isi daging + bumbu kacang', [['bakso_sapi', 25], ['bumbu_kacang_encer', 30]]], ['goang (kuah pedas)', [['kuah_seblak', 150]]]], [['(10 butir)', [['cilok', 100]]], ['(15 butir)', [['cilok', 150]]], ['(20 butir)', [['cilok', 200]]]]] });
R({ n: 'Cimol', a: ['cimol'], s: ['snack'], base: [], dims: [[['original', [[[400, 4, 30, 30], 3]]], ['bumbu balado', [[[300, 8, 50, 8], 4]]], ['bumbu keju', [[[400, 10, 50, 18], 4]]], ['isi mozarella', [['keju_olahan', 20]]]], [['(porsi kecil ±100 g)', [['cimol', 100]]], ['(porsi besar ±150 g)', [['cimol', 150]]]]] });
R({ n: 'Cireng', a: ['cireng'], s: ['snack'], base: [], dims: [[['polos', []], ['isi ayam', [['ayam_suwir', 8]]], ['isi keju', [['keju_olahan', 6]]], ['isi sosis', [['sosis_ayam', 8]]], ['isi bakso', [['bakso_sapi', 8]]], ['isi ayam pedas', [['ayam_suwir', 8], ['sambal_cabai_minyak', 3]]]], [['(1 pcs)', [['cireng', 25]]], ['(5 pcs + sambal rujak)', [['cireng', 125], ['bumbu_rujak_gula', 25]]]]] });
R({ n: 'Siomay gerobak', a: ['siomay', 'somay'], s: ['snack', 'utama'], base: [['bumbu_kacang_encer', 50], ['kecap_manis', 5], ['saus_sambal', 5]], dims: [[['(isi 4: siomay, kentang, kol, tahu)', [['siomay_ikan', 50], ['kentang_rebus', 30], ['kol', 15], ['tahu_putih', 20]]], ['(isi 6 + telur)', [['siomay_ikan', 80], ['kentang_rebus', 30], ['kol', 15], ['tahu_putih', 20], ['telur', 55]]], ['(isi 8 + telur + pare)', [['siomay_ikan', 110], ['kentang_rebus', 40], ['kol', 20], ['tahu_putih', 40], ['telur', 55], [[20, 1, 4, 0.2], 20]]]]] });

// ---------- pecel lele & tenda ----------
const tenda = [['lele', [['lele_goreng', 120]]], ['ayam paha', [['ayam_goreng', 110]]], ['ayam dada', [['ayam_goreng', 120]]], ['bebek', [['bebek_goreng', 130]]], ['burung puyuh', [[[290, 22, 1, 22], 80]]], ['tahu tempe', [['tahu_goreng', 50], ['tempe_goreng', 50]]], ['ati ampela', [['ati_ampela', 70], ['minyak', 6]]], ['nila', [['ikan_goreng', 130]]], ['gurame', [['ikan_goreng', 180]]], ['ceker', [['ceker', 100], ['minyak', 6]]], ['usus', [['usus_ayam_goreng', 60]]], ['ayam kampung', [['ayam_goreng', 120]]], ['kepala ayam', [[[230, 18, 1, 17], 60], ['minyak', 6]]], ['cumi', [['cumi_tepung', 100]]], ['udang', [['udang_tepung', 100]]]];
R({ n: 'Pecel', a: ['pecel lele', 'pecel ayam', 'warung tenda lamongan', 'penyetan'], cat: 'Pecel lele tenda', base: [['sambal_terasi', 25], ['sayur_mentah', 40]], dims: [tenda.map(([l, p]) => [`${l} (warung tenda)`, p]), [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi + tahu tempe', [['nasi', 150], ['tahu_goreng', 30], ['tempe_goreng', 30]]]]] });

// ---------- bubur ayam ----------
const bubur = [['komplit', [['cakwe_g', 0]]], ['tanpa sate', []], ['tanpa kerupuk & cakwe', [['kerupuk', -8], [[390, 8, 45, 20], -15]]], ['+ telur rebus', [['telur', 55]]], ['+ sate usus', [['usus_ayam_goreng', 30]]], ['+ sate ati ampela', [['ati_ampela', 40]]], ['+ telur puyuh (3)', [['telur_puyuh', 33]]], ['kuah kuning', [['kuah_kari', 80]]], ['+ ati ampela + telur', [['ati_ampela', 30], ['telur', 55]]]].map(([l, p]) => [l, p.filter(([i]) => i !== 'cakwe_g')]);
R({ n: 'Bubur ayam gerobak', a: ['bubur ayam', 'bubur'], s: ['sarapan'], unit: 'mangkuk', base: [['bubur_nasi', 300], ['ayam_suwir', 35], ['kecap_manis', 8], ['kerupuk', 8], [[390, 8, 45, 20], 15], ['kacang_kedelai_goreng', 8], ['bawang_goreng_t', 3], ['kuah_soto_bening', 50]], dims: [bubur, [['', []], ['(setengah porsi)', (p) => p.map(([i, g]) => [i, -Math.round(g * 0.4)])], ['(porsi jumbo)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]]] });

// ---------- sarapan gerobak ----------
R({ n: 'Lontong sayur gerobak', a: ['lontong sayur'], s: ['sarapan'], base: [['lontong', 180], ['kuah_lontong_sayur', 150], ['labu_siam', 40], ['kerupuk', 8], ['bawang_goreng_t', 2]], dims: [[['', []], ['+ telur', [['telur_balado', 60]]], ['+ tahu', [['tahu_goreng', 40]]], ['+ telur + tahu', [['telur_balado', 60], ['tahu_goreng', 40]]], ['+ semur daging', [['sapi_semur', 40]]], ['+ ayam suwir', [['ayam_suwir', 40]]]]] });
R({ n: 'Ketupat sayur gerobak', a: ['ketupat sayur'], s: ['sarapan'], base: [['ketupat', 180], ['kuah_lontong_sayur', 150], ['nangka_muda', 40], ['kerupuk', 8]], dims: [[['', []], ['+ telur', [['telur_balado', 60]]], ['+ tahu', [['tahu_goreng', 40]]], ['+ rendang', [['daging_sapi_rendang_mentah', 50], ['santan_kental', 8]]], ['+ ayam opor', [['ayam_gulai', 80]]]]] });
R({ n: 'Nasi kuning gerobak', a: ['nasi kuning'], s: ['sarapan'], base: [['nasi_kuning', 170], ['bihun_goreng_polos', 25], ['tempe_bacem', 20], ['kerupuk', 5], ['sambal_cabai_minyak', 8]], dims: [[['+ telur balado', [['telur_balado', 60]]], ['+ ayam goreng', [['ayam_goreng', 80]]], ['+ telur dadar iris', [['telur_dadar', 40]]], ['+ ati ampela', [['ati_ampela', 40]]], ['+ perkedel', [['perkedel', 40]]], ['komplit (ayam, telur, perkedel)', [['ayam_goreng', 70], ['telur_dadar', 30], ['perkedel', 40]]]]] });

// ---------- geprek warung ----------
R({ n: 'Ayam geprek warung', a: ['geprek', 'ayam geprek'], cat: 'Ayam geprek', base: [['sambal_bawang', 25]], dims: [[['dada', [['ayam_goreng_tepung', 130]]], ['paha', [['ayam_goreng_tepung', 120]]]], [['sambal level 1', []], ['sambal level 3', [['sambal_bawang', 10]]], ['sambal level 5', [['sambal_bawang', 20]]]], [['', []], ['+ keju mozarella', [['keju_olahan', 25]]], ['+ keju cheddar parut', [['keju_cheddar', 15]]], ['+ telur ceplok', [['telur_ceplok', 55]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi jumbo', [['nasi', 250]]]]] });

// ---------- jajanan gerobak ----------
R({ n: 'Telur gulung', a: ['telur gulung'], s: ['snack'], base: [], dims: [[['(1 tusuk)', [['telur', 18], ['minyak', 4]]], ['(5 tusuk)', [['telur', 90], ['minyak', 20]]], ['(10 tusuk)', [['telur', 180], ['minyak', 40]]], ['sosis (1 tusuk)', [['telur', 15], ['sosis_ayam', 10], ['minyak', 4]]], ['sosis (5 tusuk)', [['telur', 75], ['sosis_ayam', 50], ['minyak', 20]]]], [['', []], ['+ saus', [['saus_sambal', 10]]]]] });
R({ n: 'Sosis bakar gerobak', a: ['sosis bakar'], s: ['snack'], base: [['margarin', 3], ['saus_sambal', 10], ['mayones', 5]], dims: [[['ayam kecil (1 tusuk)', [['sosis_ayam', 25]]], ['ayam jumbo (1 tusuk)', [['sosis_ayam', 70]]], ['sapi jumbo (1 tusuk)', [[[300, 12, 4, 26], 70]]], ['ayam (3 tusuk)', [['sosis_ayam', 75], ['saus_sambal', 10]]]]] });
R({ n: 'Corn dog lokal', a: ['corndog', 'korean corn dog'], s: ['snack'], base: [['tepung_terigu', 30], ['minyak', 10], [[380, 8, 75, 4], 10]], dims: [[['sosis', [['sosis_ayam', 40]]], ['mozarella', [['keju_olahan', 40]]], ['setengah sosis setengah mozarella', [['sosis_ayam', 20], ['keju_olahan', 20]]], ['kentang sosis', [['sosis_ayam', 30], ['kentang_goreng', 25]]]], [['+ gula', [['gula', 5], ['saus_sambal', 5]]], ['+ saus & mayo', [['saus_sambal', 10], ['mayones', 8]]]]] });
R({ n: 'Pisang bakar gerobak', a: ['pisang bakar'], s: ['snack'], base: [['pisang', 120], ['margarin', 8]], dims: [[['cokelat', [['meses', 15], ['skm', 20]]], ['keju', [['keju_olahan', 20], ['skm', 20]]], ['cokelat keju', [['meses', 10], ['keju_olahan', 15], ['skm', 20]]], ['susu', [['skm', 25]]], ['selai stroberi', [['selai_buah', 20]]], ['selai nanas', [['selai_buah', 20]]], ['kacang', [['kacang_tanah', 15], ['skm', 15]]], ['green tea', [['matcha_bubuk', 2], ['skm', 20]]], ['Nutella-style (selai cokelat)', [['selai_cokelat', 20]]], ['tiramisu', [[[400, 4, 70, 12], 20], ['skm', 10]]]]] });
R({ n: 'Roti bakar gerobak', a: ['roti bakar'], s: ['snack', 'sarapan'], base: [['roti_tawar', 80], ['margarin', 12]], dims: [[['cokelat', [['meses', 20], ['skm', 15]]], ['keju', [['keju_olahan', 25], ['skm', 15]]], ['cokelat keju', [['meses', 15], ['keju_olahan', 20], ['skm', 15]]], ['srikaya', [[[280, 3, 50, 8], 25]]], ['selai stroberi', [['selai_buah', 25]]], ['selai blueberry', [['selai_buah', 25]]], ['kacang', [['kacang_tanah', 20], ['skm', 15]]], ['telur', [['telur_dadar', 55]]], ['kornet telur', [['kornet_sapi', 30], ['telur_dadar', 55]]], ['sosis telur keju', [['sosis_ayam', 25], ['telur_dadar', 55], ['keju_olahan', 15]]], ['tiramisu', [[[400, 4, 70, 12], 20]]], ['green tea', [['matcha_bubuk', 2], ['skm', 20]]]], [['(1 porsi 2 lapis)', []], ['(porsi besar 4 lapis)', (p) => p.map(([i, g]) => [i, g])]]] });
R({ n: 'Sempol ayam', a: ['sempol'], s: ['snack'], base: [], dims: [[['(1 tusuk)', [[[200, 7, 25, 8], 25], ['telur', 5], ['minyak', 3]]], ['(5 tusuk)', [[[200, 7, 25, 8], 125], ['telur', 25], ['minyak', 15]]], ['(10 tusuk)', [[[200, 7, 25, 8], 250], ['telur', 50], ['minyak', 30]]]], [['', []], ['+ saus kacang pedas', [['bumbu_kacang_encer', 20]]], ['+ saus sambal & mayo', [['saus_sambal', 10], ['mayones', 6]]]]] });
R({ n: 'Tahu walik', a: ['tahu walik'], s: ['snack'], base: [], dims: [[['(1 pcs)', [['tahu_goreng', 20], [[200, 7, 25, 8], 15], ['minyak', 3]]], ['(5 pcs)', [['tahu_goreng', 100], [[200, 7, 25, 8], 75], ['minyak', 15]]], ['(10 pcs)', [['tahu_goreng', 200], [[200, 7, 25, 8], 150], ['minyak', 30]]]], [['', []], ['+ sambal kecap', [['kecap_cabai', 15]]]]] });
R({ n: 'Takoyaki lokal', a: ['takoyaki'], s: ['snack'], base: [['tepung_terigu', 10], ['telur', 4], ['kol', 3], ['mayones', 3], ['saus_tomat', 3], [[380, 75, 0, 3], 0.3]], dims: [[['sosis', [['sosis_ayam', 6]]], ['gurita (cumi)', [['cumi', 6]]], ['keju', [['keju_olahan', 6]]], ['ayam', [['ayam_suwir', 6]]], ['crab stick', [[[95, 7, 15, 0.5], 6]]], ['mix (sosis, keju, cumi)', [['sosis_ayam', 2], ['keju_olahan', 2], ['cumi', 2]]]], [['(1 pcs)', []], ['(6 pcs)', (p) => p.map(([i, g]) => [i, g * 5])], ['(10 pcs)', (p) => p.map(([i, g]) => [i, g * 9])]]] });
R({ n: 'Kerak telor gerobak', a: ['kerak telor', 'betawi'], s: ['snack'], base: [['ketan', 90], ['serundeng', 15], ['bawang_goreng_t', 4], ['minyak', 3]], dims: [[['telur ayam', [['telur', 55]]], ['telur bebek', [['telur_bebek', 65]]]]] });
R({ n: 'Cilor', a: ['cilor', 'aci telor'], s: ['snack'], base: [], dims: [[['(1 tusuk)', [['cilok', 20], ['telur', 12], ['minyak', 4]]], ['(5 tusuk)', [['cilok', 100], ['telur', 60], ['minyak', 20]]]], [['', []], ['+ bumbu balado & saus', [[[300, 8, 50, 8], 4], ['saus_sambal', 8]]]]] });

// ---------- es kelapa & es tradisional gerobak ----------
R({ n: 'Es kelapa muda gerobak', a: ['es kelapa', 'es degan'], d: 1, s: ['snack'], cat: 'Minuman tradisional', base: [['air_kelapa', 250], ['daging_kelapa_muda', 60], ['es_batu', 100]], dims: [[['gula merah', [['gula_aren', 25]]], ['sirup merah', [['sirup_merah', 30]]], ['susu kental manis', [['skm', 25]]], ['jeruk nipis + gula', [['gula', 20]]], ['tanpa gula', []]], [['(gelas)', []], ['(batok utuh)', [['air_kelapa', 100], ['daging_kelapa_muda', 60]]]]] });
const es = [['Es campur', [['cincau', 40], ['kolang_kaling', 25], ['nata_de_coco', 30], ['alpukat_k', 30], [[45, 0.4, 11, 0.1], 40], ['sirup_merah', 25]]], ['Es teler', [['alpukat_k', 50], ['nangka', 30], ['daging_kelapa_muda', 40], ['santan_encer', 40], ['sirup_merah', 20]]], ['Es doger', [['tape_singkong', 30], ['ketan', 30], ['alpukat_k', 25], ['santan_encer', 80], ['sirup_merah', 25]]], ['Es cendol', [['cendol', 70], ['santan_encer', 100], ['gula_aren', 35]]], ['Es oyen', [['alpukat_k', 30], ['nangka', 25], ['cincau', 30], ['kolang_kaling', 20], ['sirup_merah', 25]]], ['Es buah', [[[50, 0.6, 12.5, 0.2], 120], ['nata_de_coco', 30], ['sirup_merah', 25]]], ['Es cincau hijau', [['cincau', 100], ['santan_encer', 80], ['gula_aren', 30]]]];
for (const [nm, p] of es) {
  R({ n: `${nm} gerobak`, a: [nm.toLowerCase(), 'es tradisional'], d: 1, s: ['snack'], cat: 'Minuman tradisional', base: [...p, ['es_batu', 100]], dims: [[['+ susu kental manis', [['skm', 20]]], ['tanpa susu', []]], [['(gelas)', []], ['(jumbo)', (pp) => pp.map(([i, g]) => [i, Math.round(g * 0.5)])]]] });
}

export function items() {
  return dedupe(T);
}
