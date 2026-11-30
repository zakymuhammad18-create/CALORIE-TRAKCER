/**
 * F4 — Masakan Peranakan / Chinese-Indonesian (depot, rumah makan, bakmi).
 * Halal kecuali ditandai "(babi)". Dekomposisi komponen (lihat f4-base.mjs):
 * mi telur matang 170–200 g, minyak tumis 10–15 g untuk menu goreng, kuah kental tapioka 8–12 g.
 */
import { gen, dedupe, K } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'umum', cat: 'Chinese food', a: ['chinese food', 'depot', 'peranakan'], ...o }));
const prot = [
  ['ayam', [['ayam_suwir', 60]]], ['sapi', [['sapi_rebus', 60]]], ['udang', [['udang', 60]]], ['seafood', [['udang', 30], ['cumi', 30], ['bakso_ikan', 20]]],
  ['ayam jamur', [['ayam_suwir', 45], [[30, 3, 5, 0.3], 30]]], ['cumi', [['cumi', 60]]], ['(babi)', [['babi_char_siu', 60]]],
];
const egg = [['', []], ['+ telur', [['telur_dadar', 50]]]];

R({ n: 'Bakmi goreng', unit: 'piring', base: [['mi_telur_rebus', 190], ['minyak', 12], ['kecap_manis', 8], ['sayur_daun', 40]], dims: [prot, egg] });
R({ n: 'Bakmi kuah', unit: 'mangkuk', base: [['mi_telur_rebus', 180], ['minyak', 5], ['kuah_mi_ayam', 300], ['sayur_daun', 40]], dims: [prot, egg] });
R({ n: 'Ifumie', unit: 'piring', base: [['pangsit_goreng', 0], [[480, 9, 60, 23], 80], ['kuah_kaldu_sapi', 200], ['tepung_tapioka', 12], ['sayur_daun', 50]], dims: [prot.slice(0, 6), egg], note: 'mi kering goreng + saus kental' });
R({ n: 'Mie siram', unit: 'piring', base: [['mi_telur_rebus', 180], ['minyak', 6], ['kuah_kaldu_sapi', 200], ['tepung_tapioka', 10], ['sayur_daun', 50]], dims: [prot, egg] });
R({ n: 'Kwetiau siram', unit: 'piring', base: [['kwetiau_rebus', 230], ['minyak', 8], ['kuah_kaldu_sapi', 200], ['tepung_tapioka', 10], ['sayur_daun', 50]], dims: [prot, egg] });
R({ n: 'Kwetiau goreng Chinese', unit: 'piring', base: [['kwetiau_goreng_polos', 250], ['tauge', 20], ['sayur_daun', 20]], dims: [prot, egg] });
R({ n: 'Bihun goreng Chinese', unit: 'piring', base: [['bihun_goreng_polos', 230], ['sayur_daun', 30]], dims: [prot, egg] });
R({ n: 'Nasi goreng Hongkong', unit: 'piring', base: [['nasi', 220], ['minyak', 12], ['telur', 50], [[40, 2.5, 8, 0.4], 20]], dims: [[['ayam', [['ayam_suwir', 50]]], ['udang', [['udang', 50]]], ['sapi', [['sapi_rebus', 50]]], ['seafood', [['udang', 30], ['cumi', 30]]], ['ikan asin', [['ikan_asin', 20]]], ['(babi)', [['babi_char_siu', 50]]]]], note: 'nasi goreng putih (tanpa kecap) + kacang polong' });
R({ n: 'Nasi goreng ikan asin Chinese', unit: 'piring', base: [['nasi', 220], ['minyak', 12], ['ikan_asin', 20], ['sayur_daun', 30]], dims: [[['', []], ['+ telur', [['telur_dadar', 50]]], ['+ ayam', [['ayam_suwir', 50]]]]] });
R({ n: 'Capcay', base: [['sayur_daun', 80], ['kol', 40], ['wortel', 30], [[40, 2, 7, 0.5], 40], ['minyak', 10], ['tepung_tapioka', 6]], dims: [[['goreng', []], ['kuah', [['kuah_kaldu_sapi', 150]]]], prot.slice(0, 6).concat([['bakso + ati ampela', [['bakso_sapi', 30], ['ati_ampela', 30]]], ['vegetarian (tahu)', [['tahu_goreng', 50]]]]), K.nasi] });
R({ n: 'Fuyunghai', base: [['telur', 110], ['minyak', 15], ['kol', 20], [[90, 1, 20, 0.3], 80]], dims: [[['ayam', [['ayam_suwir', 30]]], ['udang', [['udang', 30]]], ['kepiting', [['kepiting', 30]]], ['sayur', []], ['seafood', [['udang', 20], ['kepiting', 15]]]], K.nasi], note: 'saus asam manis 80 g' });
R({ n: 'Sapo tahu', base: [['tahu_goreng', 100], ['sayur_daun', 50], ['kuah_kaldu_sapi', 150], ['tepung_tapioka', 8], ['minyak', 6]], dims: [prot.slice(0, 5).concat([['(babi)', [['babi_char_siu', 40]]]]), K.nasi] });
R({ n: 'Ayam goreng mentega', base: [['ayam_goreng_tepung', 150], ['mentega', 12], ['kecap_manis', 15]], dims: [K.nasi] });
R({ n: 'Ayam saus asam manis', base: [['ayam_goreng_tepung', 150], [[90, 1, 20, 0.3], 80]], dims: [K.nasi] });
R({ n: 'Ayam kungpao', base: [['ayam_goreng', 130], ['kacang_goreng', 15], ['kecap_manis', 10], ['minyak', 6]], dims: [K.nasi] });
R({ n: 'Ayam cah jamur', base: [['ayam_suwir', 100], [[30, 3, 5, 0.3], 60], ['minyak', 10], ['tepung_tapioka', 5]], dims: [K.nasi] });
R({ n: 'Sapi lada hitam', base: [['sapi_rebus', 110], ['sayur_mentah', 40], ['minyak', 10], ['kecap_manis', 8], ['tepung_tapioka', 4]], dims: [K.nasi] });
R({ n: 'Sapi cah brokoli', base: [['sapi_rebus', 90], [[35, 2.8, 7, 0.4], 80], ['minyak', 10], ['tepung_tapioka', 5]], dims: [K.nasi] });
R({ n: 'Udang goreng mentega', base: [['udang_tepung', 150], ['mentega', 12], ['kecap_manis', 15]], dims: [K.nasi] });
R({ n: 'Udang saus asam manis', base: [['udang_tepung', 150], [[90, 1, 20, 0.3], 80]], dims: [K.nasi] });
R({ n: 'Udang telur asin', base: [['udang_tepung', 150], ['telur_bebek', 25], ['mentega', 12]], dims: [K.nasi] });
R({ n: 'Cumi goreng tepung Chinese', base: [['cumi_tepung', 150], ['saus_sambal', 15]], dims: [K.nasi] });
R({ n: 'Cumi saus Padang Chinese', base: [['cumi_goreng', 150], ['saus_padang', 50]], dims: [K.nasi] });
R({ n: 'Kepiting saus Padang', base: [['kepiting', 200], ['saus_padang', 80], ['telur', 25]], dims: [K.nasi] });
R({ n: 'Kepiting saus telur asin', base: [['kepiting', 200], ['telur_bebek', 30], ['mentega', 15]], dims: [K.nasi] });
R({ n: 'Ikan gurame asam manis', base: [['ikan_goreng', 200], [[90, 1, 20, 0.3], 100]], dims: [K.nasi] });
R({ n: 'Ikan kakap tim', base: [['ikan_kuah', 200], ['kuah_kaldu_sapi', 100], ['minyak', 5]], dims: [K.nasi] });
R({ n: 'Tahu goreng telur', base: [['tahu_goreng', 80], ['telur', 55], ['minyak', 8], ['bumbu_kacang_encer', 30], ['kecap_manis', 10]], dims: [K.nasi] });
R({ n: 'Kangkung cah terasi', base: [['kangkung', 150], ['minyak', 10], ['sambal_terasi', 10]], dims: [K.nasi] });
R({ n: 'Tauge cah ikan asin', base: [['tauge', 150], ['ikan_asin', 15], ['minyak', 10]], dims: [K.nasi] });
const hainan = [['ayam rebus (pek cam kee)', [['ayam_kampung', 120]]], ['ayam panggang', [['ayam_bakar', 120]]], ['ayam rebus + panggang', [['ayam_kampung', 60], ['ayam_bakar', 60]]], ['ayam + char siu (babi)', [['ayam_kampung', 60], ['babi_char_siu', 50]]]];
R({ n: 'Nasi ayam Hainan', base: [['nasi', 200], ['minyak', 8], ['timun', 20], ['kuah_kaldu_sapi', 200], ['sambal_tomat', 10]], dims: [hainan] });
const campur = [['', [['babi_char_siu', 50], ['babi_samcan', 40], [[300, 18, 6, 22], 30], ['telur', 27]]], ['(dengan sate manis)', [['babi_char_siu', 50], ['babi_samcan', 40], [[300, 18, 6, 22], 30], [[280, 18, 18, 15], 30], ['telur', 27]]]];
R({ n: 'Nasi campur (babi)', a: ['chinese food', 'nasi campur hokkian', 'non-halal', 'babi'], base: [['nasi', 200], ['kuah_bening', 150], ['acar', 15]], dims: [campur] });
R({ n: 'Nasi campur ayam Chinese', base: [['nasi', 200], ['ayam_bakar', 50], ['ayam_goreng', 40], [[260, 12, 15, 17], 30], ['telur', 27], ['kuah_bening', 150]], dims: [K.none], note: 'versi halal: ayam panggang + ayam goreng + sosis ayam + telur' });
R({ n: 'Nasi tim ayam', s: ['sarapan', 'utama'], base: [['nasi', 200], ['ayam_suwir', 50], [[30, 3, 5, 0.3], 20], ['kecap_manis', 8], ['minyak', 5], ['kuah_kaldu_sapi', 150]], dims: [[['', []], ['+ telur', [['telur', 55]]]]] });
R({ n: 'Bubur ayam Hongkong', a: ['chinese food', 'congee', 'bubur kanton'], s: ['sarapan', 'utama'], unit: 'mangkuk', base: [['bubur_nasi', 350], ['minyak', 3]], dims: [[['ayam', [['ayam_suwir', 50]]], ['ikan', [['ikan_kuah', 60]]], ['century egg (pitan)', [['telur_bebek', 50], ['ayam_suwir', 30]]], ['(babi)', [[[200, 22, 0, 12], 50]]]], [['', []], ['+ cakwe', [[[390, 8, 45, 20], 30]]]]] });
const dim = [['siomay ayam', [['bakso_ayam', 30]], 'pcs'], ['siomay udang', [['bakso_ayam', 15], ['udang', 15]], 'pcs'], ['hakau udang', [['tepung_tapioka', 8], ['udang', 18], ['minyak', 1]], 'pcs'], ['lumpia kulit tahu', [[[260, 14, 12, 17], 35]], 'pcs'], ['bakpao ayam', [['tepung_terigu', 35], ['ayam_suwir', 20], ['gula', 4], ['minyak', 2]], 'pcs'], ['bakpao kacang hijau', [['tepung_terigu', 35], ['kacang_hijau_rebus', 25], ['gula', 8]], 'pcs'], ['bakpao cokelat', [['tepung_terigu', 35], ['selai_cokelat', 15]], 'pcs'], ['bakpao srikaya', [['tepung_terigu', 35], ['skm', 10], ['telur', 5], ['gula', 5]], 'pcs'], ['bakpao char siu (babi)', [['tepung_terigu', 35], ['babi_char_siu', 25], ['gula', 4]], 'pcs'], ['lo mai kai (ketan ayam)', [['ketan', 100], ['ayam_suwir', 30], ['kecap_manis', 5], ['minyak', 4]], 'pcs'], ['ceker ayam saus tausi', [['ceker', 80], [[120, 4, 15, 5], 20]], 'porsi'], ['bakpao mini isi daging ayam', [['tepung_terigu', 20], ['ayam_suwir', 10]], 'pcs'], ['pangsit goreng udang', [['pangsit_goreng', 15], ['udang', 8]], 'pcs'], ['lumpia udang goreng', [['tepung_terigu', 12], ['udang', 15], ['minyak', 6]], 'pcs'], ['xiao long bao ayam', [['tepung_terigu', 10], ['bakso_ayam', 12], ['kuah_kaldu_sapi', 8]], 'pcs'], ['cheong fun udang', [['tepung_beras', 25], ['udang', 25], ['kecap_manis', 10]], 'porsi'], ['bola udang mayo', [['udang_tepung', 30], ['mayones', 8]], 'pcs'], ['mantau goreng', [['tepung_terigu', 30], ['minyak', 5], ['gula', 3]], 'pcs'], ['mantau goreng + susu kental manis', [['tepung_terigu', 30], ['minyak', 5], ['gula', 3], ['skm', 10]], 'pcs']];
for (const [n, p, u] of dim) {
  R({ n: `Dimsum ${n}`, a: ['chinese food', 'dimsum', 'dim sum', ...(/babi/.test(n) ? ['non-halal'] : [])], s: ['snack', 'sarapan'], cat: 'Dimsum', base: p, dims: u === 'pcs' ? [[['(1 pcs)', []], ['(3 pcs)', (pp) => pp.map(([i, g]) => [i, g * 2])], ['(4 pcs)', (pp) => pp.map(([i, g]) => [i, g * 3])]]] : [K.none] });
}
R({ n: 'Lontong Cap Go Meh', a: ['chinese food', 'cap go meh', 'semarang'], base: [['lontong', 150], ['sayur_lodeh', 100], ['ayam_gulai', 50], ['telur', 55], ['sambal_goreng_kentang', 30], ['abon', 8], ['kerupuk', 5]], dims: [K.none] });
R({ n: 'Swike (kodok)', a: ['chinese food', 'swike purwodadi', 'kodok', 'non-halal'], base: [[[73, 16, 0, 0.3], 150], ['kuah_kaldu_sapi', 200], [[120, 4, 15, 5], 20]], dims: [[['kuah tauco', []], ['goreng', [['minyak', 15], ['tepung_terigu', 10]]]], K.nasi], ai: 1 });
R({ n: 'Bakso ikan Kalimantan (pentol)', base: [['bakso_ikan', 100], ['kuah_bakso', 250], ['sayur_daun', 20]], dims: [[['', []], ['+ mi kuning', [['mi_kuning_basah', 80]]], ['+ bihun', [['bihun_rebus', 80]]]]] });
R({ n: 'Bakut (babi)', a: ['chinese food', 'bak kut teh', 'non-halal', 'babi'], unit: 'mangkuk', base: [[[290, 20, 0, 23], 150], ['kuah_kaldu_sapi', 300], ['tahu_goreng', 30]], dims: [K.nasi] });
R({ n: 'Mie pangsit Chinese', unit: 'mangkuk', base: [['mi_telur_rebus', 170], ['minyak', 8], ['sayur_daun', 30], ['kuah_mi_ayam', 200]], dims: [[['ayam + pangsit rebus', [['ayam_suwir', 40], ['pangsit_rebus', 50]]], ['ayam + pangsit goreng', [['ayam_suwir', 40], ['pangsit_goreng', 25]]], ['char siu + pangsit (babi)', [['babi_char_siu', 50], ['pangsit_rebus', 50]]], ['bakso + pangsit', [['bakso_sapi', 50], ['pangsit_rebus', 50]]]], [['', []], ['(porsi jumbo)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]]] });
R({ n: 'Kwetiau sapi kering (kwetiau goreng kering)', unit: 'piring', base: [['kwetiau_goreng_polos', 230], ['sapi_rebus', 60], ['sayur_daun', 30]], dims: [egg] });
R({ n: 'Mun tahu', base: [['tahu_putih', 120], ['udang', 25], ['ayam_suwir', 25], ['kuah_kaldu_sapi', 150], ['tepung_tapioka', 8], ['minyak', 5]], dims: [K.nasi] });
R({ n: 'Puyonghai sayur kuah tomat', base: [['telur', 110], ['minyak', 15], ['sayur_daun', 40], ['saus_tomat', 40]], dims: [K.nasi] });
R({ n: 'Nasi goreng babi (babi)', a: ['chinese food', 'non-halal', 'babi'], unit: 'piring', base: [['nasi', 220], ['minyak', 12], ['babi_char_siu', 50], ['kecap_manis', 8]], dims: [egg] });
R({ n: 'Bakso Akiaw / bakso sapi Chinese', base: [['bakso_sapi', 100], ['kuah_bakso', 250], ['tahu_goreng', 30]], dims: [[['', []], ['+ mi', [['mi_telur_rebus', 100]]], ['+ kwetiau', [['kwetiau_rebus', 100]]]]] });

export function items() {
  return dedupe(T.map((x) => ({ ...x, a: [...new Set([...(x.a ?? []), ...(/(babi)/.test(x.n) ? ['non-halal'] : [])])] })));
}
