/**
 * F4 — Tambahan: hidangan Lebaran/hajatan, rice bowl kekinian, nasi kotak, seafood & ikan bakar tenda,
 * pentol, burger/hotdog/kentang gerobak, jagung bakar, rujak, serta beberapa menu daerah yang belum tercakup.
 * Dekomposisi komponen (lihat f4-base.mjs).
 */
import { gen, dedupe, K } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'umum', cat: 'Masakan rumahan', ...o }));
const egg = [['', []], ['+ telur ceplok', [['telur_ceplok', 55]]]];

// ---------- Lebaran & hajatan ----------
const opor = [['paha', [['ayam_gulai', 110]]], ['dada', [['ayam_gulai', 120]]], ['sayap', [['ayam_gulai', 60]]], ['telur', [['telur', 55]]], ['ayam kampung', [['ayam_kampung', 100]]]];
R({ n: 'Opor ayam', a: ['opor', 'lebaran'], base: [['kuah_kari', 100]], dims: [opor, [['', []], ['+ ketupat', [['ketupat', 150]]], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]], ['+ ketupat + sambal goreng ati', [['ketupat', 150], ['ati_ampela', 30], ['sambal_goreng_kentang', 40]]]]] });
R({ n: 'Sambal goreng ati kentang', a: ['sambal goreng ati', 'lebaran'], base: [['ati_ampela', 50], ['sambal_goreng_kentang', 80]], dims: [[['', []], ['+ krecek', [['krecek', 30]]]], K.nasi] });
R({ n: 'Semur daging Lebaran', a: ['semur daging', 'lebaran'], base: [['sapi_semur', 90], ['kentang_rebus', 30]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ ketupat', [['ketupat', 150]]]]] });
R({ n: 'Semur ayam', a: ['semur ayam'], base: [['ayam_bakar', 110], ['kecap_manis', 10], ['kentang_rebus', 30]], dims: [K.nasi] });
R({ n: 'Paket Lebaran', a: ['lebaran', 'ketupat lebaran'], base: [['ketupat', 150], ['kuah_lontong_sayur', 100], ['labu_siam', 40], ['kerupuk', 8]], dims: [[['opor ayam + sambal goreng ati', [['ayam_gulai', 100], ['ati_ampela', 30], ['sambal_goreng_kentang', 40]]], ['rendang + opor', [['daging_sapi_rendang_mentah', 60], ['santan_kental', 10], ['ayam_gulai', 80]]], ['semur daging + opor telur', [['sapi_semur', 60], ['telur', 55]]], ['komplit (opor, rendang, sambal goreng ati, telur)', [['ayam_gulai', 80], ['daging_sapi_rendang_mentah', 50], ['santan_kental', 8], ['ati_ampela', 25], ['sambal_goreng_kentang', 30], ['telur', 27]]]]] });
const kotak = [['ayam goreng', [['ayam_goreng', 90]]], ['ayam bakar', [['ayam_bakar', 90]]], ['rendang', [['daging_sapi_rendang_mentah', 60], ['santan_kental', 10]]], ['ayam bumbu bali', [['ayam_goreng', 90], ['sambal_cabai_minyak', 15]]], ['semur daging', [['sapi_semur', 70]]], ['ikan fillet asam manis', [['ikan_goreng', 80], [[90, 1, 20, 0.3], 40]]], ['ayam goreng + rendang', [['ayam_goreng', 80], ['daging_sapi_rendang_mentah', 40], ['santan_kental', 6]]]];
R({ n: 'Nasi kotak hajatan', a: ['nasi kotak', 'nasi box', 'catering', 'nasi dus'], base: [['nasi', 180], ['mi_goreng_polos', 40], ['sambal_goreng_kentang', 30], ['telur_balado', 30], ['kerupuk', 8], ['acar', 15]], dims: [kotak] });

// ---------- rice bowl kekinian ----------
const bowl = [['ayam teriyaki', [['ayam_bakar', 100], ['kecap_manis', 10]]], ['ayam blackpepper', [['ayam_goreng_tepung', 100], [[120, 2, 18, 4.5], 30]]], ['ayam sambal matah', [['ayam_goreng_tepung', 100], ['sambal_matah', 25]]], ['ayam geprek', [['ayam_goreng_tepung', 100], ['sambal_bawang', 25]]], ['chicken katsu', [['ayam_goreng_tepung', 110], [[120, 2, 18, 4.5], 30]]], ['ayam salted egg', [['ayam_goreng_tepung', 100], ['telur_bebek', 20], ['mentega', 8], ['skm', 5]]], ['ayam cabe garam', [['ayam_goreng_tepung', 100], ['minyak', 5], ['bawang_goreng_t', 5]]], ['ayam rica', [['ayam_rica', 100], ['bumbu_rica', 20]]], ['beef yakiniku', [['sapi_semur', 80], ['kol', 20]]], ['cumi cabe garam', [['cumi_tepung', 100], ['minyak', 4]]], ['ayam mentai', [['ayam_goreng_tepung', 100], ['mayones', 20], [[100, 15, 1, 4], 5]]], ['ayam sambal ijo', [['ayam_goreng_tepung', 100], ['sambal_hijau_padang', 25]]], ['dori sambal matah', [['ikan_goreng', 100], ['sambal_matah', 25]]], ['ayam korean spicy', [['ayam_goreng_tepung', 100], [[200, 2, 35, 6], 30]]]];
R({ n: 'Rice bowl', a: ['rice bowl', 'ricebowl', 'nasi bowl'], v: 'kakilima', cat: 'Rice bowl', base: [], dims: [bowl, [['', [['nasi', 150]]], ['(nasi jumbo)', [['nasi', 250]]]], egg] });

// ---------- seafood tenda & ikan bakar ----------
const sea = [['kerang hijau', 'kerang', 150], ['kerang dara', 'kerang', 120], ['cumi', 'cumi_goreng', 150], ['udang', 'udang_goreng', 150], ['kepiting', 'kepiting', 200], ['rajungan', 'kepiting', 150]];
const cara = [['rebus', []], ['saus Padang', [['saus_padang', 60]]], ['asam manis', [[[90, 1, 20, 0.3], 60]]], ['saus tiram', [[[110, 2, 20, 2.5], 40], ['minyak', 6]]], ['goreng mentega', [['mentega', 15], ['kecap_manis', 10]]]];
for (const [nm, v, g] of sea) {
  R({ n: `Seafood tenda ${nm}`, a: ['seafood', 'seafood tenda', 'seafood 99', nm], v: 'kakilima', cat: 'Seafood tenda', base: [[v, g]], dims: [cara, K.nasi] });
}
const ikan = [['nila', 180], ['gurame', 200], ['bawal', 180], ['kembung', 150], ['kakap', 200], ['baronang', 180], ['tongkol', 150], ['bandeng', 180]];
const bumbu = [['bumbu kecap', [['kecap_manis', 20], ['minyak', 5]]], ['bumbu rica', [['bumbu_rica', 30]]], ['bumbu Jimbaran', [['sambal_matah', 20], ['kecap_manis', 10]]]];
for (const [nm, g] of ikan) {
  R({ n: `Ikan ${nm} bakar`, a: ['ikan bakar', nm], v: 'kakilima', cat: 'Ikan bakar', base: [[nm === 'bandeng' ? 'bandeng' : 'ikan_bakar', g], ['sayur_mentah', 30], ['sambal_terasi', 15]], dims: [bumbu, K.nasi] });
}

// ---------- jajanan gerobak modern ----------
R({ n: 'Pentol', a: ['pentol', 'pentol bakar', 'bakso pentol'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [], dims: [[['bakar', [['kecap_manis', 10], ['saus_sambal', 10]]], ['kuah', [['kuah_bakso', 150], ['saus_sambal', 8]]], ['goreng', [['minyak', 8], ['saus_sambal', 10]]]], [['(10 butir)', [[[190, 8, 20, 8], 100]]], ['(20 butir)', [[[190, 8, 20, 8], 200]]], ['isi telur (5 butir)', [[[190, 8, 20, 8], 100], ['telur_puyuh', 50]]]]] });
R({ n: 'Burger gerobak', a: ['burger', 'burger kaki lima'], v: 'kakilima', cat: 'Kaki lima', s: ['snack', 'utama'], base: [[[280, 9, 50, 4.5], 60], ['margarin', 5], ['saus_sambal', 10], ['mayones', 8], ['sayur_mentah', 15]], dims: [[['daging', [[[250, 15, 6, 18], 40]]], ['ayam', [[[230, 14, 8, 16], 40]]], ['daging telur', [[[250, 15, 6, 18], 40], ['telur_ceplok', 50]]], ['daging keju', [[[250, 15, 6, 18], 40], ['keju_olahan', 15]]], ['double daging keju telur', [[[250, 15, 6, 18], 80], ['keju_olahan', 15], ['telur_ceplok', 50]]]]] });
R({ n: 'Hotdog gerobak', a: ['hotdog', 'hot dog'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [[[280, 9, 50, 4.5], 50], ['margarin', 4], ['saus_sambal', 10], ['mayones', 8]], dims: [[['sosis ayam', [['sosis_ayam', 40]]], ['sosis sapi', [[[300, 12, 4, 26], 40]]], ['sosis keju', [['sosis_ayam', 40], ['keju_olahan', 15]]]]] });
R({ n: 'Kentang goreng gerobak', a: ['french fries', 'kentang goreng'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [], dims: [[['original', [['saus_sambal', 10]]], ['bumbu balado', [[[300, 8, 50, 8], 4]]], ['bumbu keju', [[[400, 10, 50, 18], 4]]], ['bumbu BBQ', [[[300, 8, 55, 6], 4]]], ['saus keju', [['saus_keju', 30]]]], [['(kecil ±100 g)', [['kentang_goreng', 100]]], ['(besar ±170 g)', [['kentang_goreng', 170]]]]] });
R({ n: 'Jagung bakar', a: ['jagung bakar'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [['jagung_rebus', 150]], dims: [[['original (olesan margarin)', [['margarin', 8]]], ['pedas manis', [['margarin', 8], ['kecap_manis', 10], ['saus_sambal', 8]]], ['keju', [['margarin', 8], ['keju_olahan', 15], ['skm', 10]]], ['balado', [['margarin', 8], ['sambal_cabai_minyak', 10]]]]] });
R({ n: 'Rujak uleg', a: ['rujak', 'rujak buah', 'rujak ulek'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [['mangga', 50], [[45, 0.4, 11, 0.1], 50], ['timun', 40], [[38, 0.7, 9, 0.1], 50], [[50, 0.5, 13, 0.1], 40]], dims: [[['bumbu gula merah', [['bumbu_rujak_gula', 40]]], ['bumbu kacang', [['bumbu_rujak_gula', 25], ['kacang_tanah', 12]]], ['bumbu petis', [['bumbu_rujak_petis', 40]]]], [['', []], ['(porsi besar)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]]] });
R({ n: 'Lumpia basah Bandung', a: ['lumpia basah', 'sunda'], v: 'kakilima', cat: 'Kaki lima', s: ['snack'], base: [['tepung_terigu', 20], [[38, 0.7, 9, 0.1], 60], ['tauge', 40], ['telur', 30], ['minyak', 5], [[140, 1, 32, 1], 30]], dims: [[['(1 porsi)', []], ['+ ekstra telur', [['telur', 30]]]]] });

// ---------- daerah tambahan ----------
R({ n: 'Soto mie Bogor', a: ['bogor', 'soto mie'], cat: 'Masakan daerah', unit: 'mangkuk', base: [['mi_kuning_basah', 80], ['kuah_soto_santan', 250], ['kol', 20], ['tomat', 15], [[250, 5, 30, 12], 40]], dims: [[['daging', [['sapi_rebus', 50]]], ['kikil', [['kikil', 60]]], ['babat', [['babat', 60]]], ['campur', [['sapi_rebus', 30], ['kikil', 30]]]], [['', []], ['+ nasi', [['nasi', 150]]]]], note: 'termasuk risol 40 g' });
R({ n: 'Sauto Tegal', a: ['tegal', 'sauto', 'soto tauco'], cat: 'Masakan daerah', unit: 'mangkuk', base: [['kuah_soto_bening', 250], [[120, 4, 15, 5], 25], ['tauge', 20]], dims: [[['daging', [['sapi_rebus', 50]]], ['ayam', [['ayam_suwir', 50]]]], [['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]]] });
R({ n: 'Soto ayam Ambengan', a: ['surabaya', 'soto ambengan'], cat: 'Masakan daerah', unit: 'mangkuk', base: [['ayam_suwir', 50], ['kuah_soto_bening', 280], ['telur', 27], ['bihun_rebus', 30], [[480, 8, 60, 24], 8]], dims: [K.soto] });
R({ n: 'Mie lethek Bantul', a: ['jogja', 'mie lethek'], cat: 'Masakan daerah', unit: 'piring', base: [[[120, 0.5, 29, 0.2], 180], ['ayam_kampung', 30], ['kol', 30]], dims: [[['goreng', [['minyak', 12], ['kecap_manis', 10]]], ['godog', [['kuah_mi_ayam', 300], ['minyak', 6]]]], [['telur ayam', [['telur', 55]]], ['telur bebek', [['telur_bebek', 65]]]]], note: 'mi singkong/gaplek' });
R({ n: 'Mie kopyok Semarang', a: ['semarang', 'mie kopyok'], cat: 'Masakan daerah', unit: 'mangkuk', base: [['mi_kuning_basah', 120], ['lontong', 80], ['tahu_goreng', 30], ['tauge', 30], ['kuah_bening', 250], ['kerupuk', 8], ['kecap_manis', 8]], dims: [K.none] });
R({ n: 'Sate kambing muda Tegal (batibul)', a: ['tegal', 'batibul', 'sate kambing tegal'], cat: 'Masakan daerah', base: [['kecap_cabai', 15], ['sayur_mentah', 20]], dims: [[['(1 tusuk besar)', [['kambing_sate', 40]]], ['(5 tusuk besar)', [['kambing_sate', 200]]], ['(10 tusuk besar)', [['kambing_sate', 400], ['kecap_cabai', 15]]]], K.nasi] });
R({ n: 'Nasi bogana Tegal', a: ['tegal', 'bogana'], cat: 'Masakan daerah', base: [['nasi', 170], ['ayam_gulai', 70], ['telur_balado', 55], ['sambal_goreng_kentang', 30], ['serundeng', 8]], dims: [K.none] });
R({ n: 'Tahu aci Tegal', a: ['tegal', 'tahu aci'], s: ['snack'], cat: 'Masakan daerah', base: [], dims: [[['(1 pcs)', [['tahu_goreng', 20], ['tepung_tapioka', 6], ['minyak', 3]]], ['(5 pcs)', [['tahu_goreng', 100], ['tepung_tapioka', 30], ['minyak', 15]]]]] });
R({ n: 'Tahu pong Semarang', a: ['semarang', 'tahu pong'], cat: 'Masakan daerah', base: [['tahu_goreng', 80], [[260, 10, 25, 14], 30], ['telur', 27], ['kecap_cabai', 25], ['petis', 10]], dims: [K.none] });
R({ n: 'Nasi kuning Manado', a: ['manado', 'nasi kuning cakalang'], cat: 'Masakan daerah', s: ['sarapan'], base: [['nasi_kuning', 170], ['cakalang_fufu', 40], ['bumbu_rica', 15], ['telur', 27], ['abon', 8]], dims: [K.none] });
R({ n: 'Ayam bakar Solo (warung)', a: ['ayam bakar solo'], v: 'kakilima', base: [['ayam_bakar', 120], ['kecap_manis', 10], ['sayur_mentah', 30], ['sambal_terasi', 15]], dims: [K.nasi] });

export function items() {
  return dedupe(T);
}
