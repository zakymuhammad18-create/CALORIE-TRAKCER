/**
 * F5 — Hidangan siap saji minimarket: Indomaret, Alfamart, Alfamidi, Lawson, FamilyMart, Circle K.
 * Semua nilai = AI Food Decomposition (conf 'AI'): nasi/roti + lauk matang + saus + minyak,
 * dengan berat per kemasan realistis gerai (onigiri ±110 g, bento ±300–350 g, sandwich ±130 g).
 * Komposisi sama antar gerai bila produknya sejenis (resep pabrikan tidak dipublikasikan).
 */
import { dish, X } from './f5-util.mjs';

const AIR = Object.defineProperty([0, 0, 0, 0], 'nm', { value: 'air/es' });
const TEH = 'teh_seduh';
const CHOCO = Object.defineProperty([400, 6, 78, 7], 'nm', { value: 'bubuk cokelat minuman' });

const STORES = {
  Indomaret: { a: ['indomaret', 'yummy choice', 'idm'], oden: 1, cafe: 'Point Coffee' },
  Alfamart: { a: ['alfamart', 'alfa'], oden: 0, cafe: 'Alfamart' },
  Alfamidi: { a: ['alfamidi', 'midi'], oden: 0, cafe: null },
  Lawson: { a: ['lawson'], oden: 1, cafe: 'Lawson' },
  FamilyMart: { a: ['familymart', 'family mart', 'famima', 'fami'], oden: 1, cafe: 'FamilyMart' },
  'Circle K': { a: ['circle k', 'circlek', 'ck'], oden: 1, cafe: 'Circle K' },
};

// Nama yang sudah ada di database (Indomaret/Yummy Choice) → dilewati untuk Indomaret
const SKIP_IDM = new Set([
  'Onigiri Tuna Mayo', 'Onigiri Ayam Mayo', 'Onigiri Ayam Teriyaki', 'Onigiri Spicy Chicken Mayo',
  'Onigiri Salmon Teriyaki', 'Onigiri Tuna Jagung', 'Onigiri Ayam Balado', 'Siomay Ikan Saus Kacang',
  'Fried Chicken Dada Original', 'Fried Chicken Paha Atas Original', 'Fried Chicken Paha Bawah Original',
  'Fried Chicken Sayap Original', 'Nasi Ayam Geprek Sambal Bawang', 'Bento Beef Yakiniku',
]);

const ONIGIRI = [
  ['Tuna Mayo', [[X.tuna_kaleng, 12], ['mayones', 6]]],
  ['Spicy Tuna', [[X.tuna_kaleng, 12], ['mayones', 5], ['saus_sambal', 3]]],
  ['Ayam Teriyaki', [[X.ayam_teriyaki, 18], [X.saus_teriyaki, 4]]],
  ['Ayam Mayo', [[X.ayam_suwir_bumbu, 14], ['mayones', 6]]],
  ['Spicy Chicken Mayo', [[X.ayam_suwir_bumbu, 14], ['mayones', 6], ['saus_sambal', 3]]],
  ['Salmon Mayo', [[X.salmon, 12], ['mayones', 5]]],
  ['Salmon Teriyaki', [[X.salmon, 14], [X.saus_teriyaki, 4]]],
  ['Ayam Balado', [[X.ayam_suwir_bumbu, 15], ['sambal_cabai_minyak', 6]]],
  ['Cakalang Rica', [[X.tuna_kaleng, 14], ['sambal_cabai_minyak', 6]]],
  ['Beef Yakiniku', [[X.beef_slice, 16], [X.saus_teriyaki, 4]]],
  ['Rendang', [[X.rendang_daging, 16]]],
  ['Ayam Sambal Matah', [[X.ayam_suwir_bumbu, 14], [X.sambal_matah, 6]]],
  ['Tuna Jagung', [[X.tuna_kaleng, 10], [X.jagung_manis, 5], ['mayones', 5]]],
  ['Ebi Mentai', [['udang', 12], [X.saus_mentai, 6]]],
  ['Ayam Telur Asin', [[X.ayam_suwir_bumbu, 14], ['telur', 6], ['mayones', 4]]],
];

const NASI_BUNGKUS = [
  ['Nasi Bakar Ayam Suwir', 'nasi_uduk', 160, [[X.ayam_suwir_bumbu, 35], ['minyak', 3]], '1 bungkus (±200 g)'],
  ['Nasi Bakar Cakalang', 'nasi_uduk', 160, [[X.tuna_kaleng, 30], ['sambal_cabai_minyak', 8]], '1 bungkus (±200 g)'],
  ['Nasi Bakar Teri Pete', 'nasi_uduk', 160, [[[300, 40, 2, 15], 15], ['sambal_cabai_minyak', 8]], '1 bungkus (±185 g)'],
  ['Nasi Kepal Ayam Kemangi', 'nasi', 140, [[X.ayam_suwir_bumbu, 30], ['minyak', 3]], '1 buah (±175 g)'],
  ['Nasi Uduk Bungkus Telur Balado', 'nasi_uduk', 170, [['telur', 50], ['sambal_cabai_minyak', 10], ['bawang_goreng', 3]], '1 bungkus (±235 g)'],
  ['Nasi Kuning Bungkus Ayam Suwir', 'nasi_kuning', 170, [[X.ayam_suwir_bumbu, 30], [X.telur_dadar, 20], ['sambal_cabai_minyak', 8]], '1 bungkus (±230 g)'],
  ['Nasi Liwet Teri', 'nasi_uduk', 170, [[[300, 40, 2, 15], 15], ['tahu', 25], ['sambal_cabai_minyak', 8]], '1 bungkus (±220 g)'],
  ['Nasi Ayam Bakar Kecap', 'nasi', 170, [['ayam_paha_kulit', 70], ['kecap_manis', 10], ['sambal_cabai_minyak', 8]], '1 kotak (±260 g)'],
  ['Lontong Isi Ayam', 'lontong', 120, [[X.ayam_suwir_bumbu, 20], ['santan_encer', 5]], '1 buah (±145 g)'],
  ['Arem-arem Ayam', 'nasi_uduk', 110, [[X.ayam_suwir_bumbu, 20], ['wortel', 5]], '1 buah (±135 g)'],
  ['Lemper Ayam', null, 0, [[[136, 2.4, 28, 2.5], 70], [X.ayam_suwir_bumbu, 15], ['santan_kental', 5]], '1 buah (±90 g)'],
  ['Nasi Goreng Kampung Cup', 'nasi_goreng_polos', 200, [['telur', 25], ['bawang_goreng', 3], ['kecap_manis', 5]], '1 cup (±235 g)'],
];

const BENTO = [
  ['Bento Ayam Teriyaki', [[X.ayam_teriyaki, 90], [X.saus_teriyaki, 15], ['sayur_daun', 30]]],
  ['Bento Chicken Katsu', [[X.ayam_katsu, 90], ['saus_tomat', 10], ['mayones', 8], ['kol', 30]]],
  ['Bento Chicken Karage', [[X.ayam_karage, 90], ['mayones', 10], ['kol', 30]]],
  ['Bento Beef Yakiniku', [[X.beef_slice, 80], [X.saus_teriyaki, 15], ['sayur_daun', 30]]],
  ['Bento Ayam Geprek Sambal Bawang', [[X.ayam_goreng_tepung, 100], [X.sambal_bawang, 20], ['timun', 15]]],
  ['Nasi Ayam Geprek Sambal Bawang', [[X.ayam_goreng_tepung, 100], [X.sambal_bawang, 20], ['timun', 15]]],
  ['Bento Ayam Bakar Madu', [['ayam_paha_kulit', 90], ['madu', 8], ['kecap_manis', 8], ['sambal_cabai_minyak', 10], ['sayur_daun', 25]]],
  ['Bento Rendang Daging', [[X.rendang_daging, 70], ['daun_singkong', 30], ['sambal_hijau_padang', 10]]],
  ['Bento Ayam Sambal Matah', [[X.ayam_goreng_tepung, 90], [X.sambal_matah, 20], ['sayur_daun', 25]]],
  ['Bento Ayam Rica-rica', [['ayam_paha_kulit', 90], ['sambal_cabai_minyak', 20], ['sayur_daun', 25]]],
  ['Bento Chicken Blackpepper', [[X.ayam_goreng_tepung, 85], [[120, 2, 18, 4.5], 30], ['buncis', 25]]],
  ['Bento Dory Sambal Matah', [['ikan_putih', 70], ['tepung_terigu', 12], ['minyak', 10], [X.sambal_matah, 15], ['sayur_daun', 25]]],
  ['Bento Japanese Chicken Curry', [[X.ayam_katsu, 80], ['kuah_kari_santan', 80], ['wortel', 15], ['kentang_rebus', 25]]],
  ['Bento Chicken Salted Egg', [[X.ayam_goreng_tepung, 90], [[330, 8, 12, 28], 25], ['sayur_daun', 25]]],
  ['Bento Cumi Hitam', [['cumi', 70], ['sambal_cabai_minyak', 15], ['minyak', 6], ['sayur_daun', 25]]],
  ['Bento Telur Balado', [['telur', 100], ['sambal_cabai_minyak', 20], ['tempe', 30], ['sayur_daun', 25]]],
  ['Bento Semur Ayam', [[X.semur_ayam, 100], ['kentang_rebus', 30], ['telur', 25]]],
  ['Bento Ayam Woku', [['ayam_paha_kulit', 90], [[110, 1.5, 6, 9], 30], ['sayur_daun', 25]]],
  ['Bento Ikan Cakalang Fufu', [[X.tuna_kaleng, 70], ['sambal_cabai_minyak', 15], ['sayur_daun', 25]]],
];

const MIE_BENTO = [
  ['Mie Goreng Spesial Cup', [['mi_telur_rebus', 180], ['minyak', 10], ['kecap_manis', 10], ['sosis_ayam', 20], ['sayur_daun', 25]], '1 cup (±245 g)'],
  ['Bihun Goreng Ayam Cup', [['bihun_rebus', 180], ['minyak', 10], ['kecap_manis', 8], [X.ayam_suwir_bumbu, 25], ['sayur_daun', 20]], '1 cup (±245 g)'],
  ['Spaghetti Bolognese Cup', [[[158, 5.8, 31, 0.9], 180], [[100, 6, 7, 5.5], 90], ['keju_cheddar', 5]], '1 cup (±275 g)'],
  ['Kwetiau Goreng Seafood Cup', [['kwetiau_rebus', 180], ['minyak', 10], ['kecap_manis', 8], ['udang', 15], ['bakso_sapi', 15], ['sayur_daun', 20]], '1 cup (±250 g)'],
  ['Spaghetti Carbonara Cup', [[[158, 5.8, 31, 0.9], 170], [[180, 5, 6, 15], 80], [X.smoked_beef, 15]], '1 cup (±265 g)'],
];

const SANDWICH = [
  ['Sandwich Telur Mayo', [['roti_tawar', 60], ['telur', 40], ['mayones', 12]]],
  ['Sandwich Tuna Mayo', [['roti_tawar', 60], [X.tuna_kaleng, 35], ['mayones', 12], [X.selada, 8]]],
  ['Sandwich Smoked Beef Keju', [['roti_tawar', 60], [X.smoked_beef, 25], [X.keju_slice, 15], ['mayones', 6], [X.selada, 8]]],
  ['Sandwich Ayam Mayo', [['roti_tawar', 60], [X.ayam_suwir_bumbu, 35], ['mayones', 12], [X.selada, 8]]],
  ['Sandwich Chicken Katsu', [['roti_tawar', 60], [X.ayam_katsu, 50], ['saus_tomat', 8], ['kol', 15]]],
  ['Club Sandwich', [['roti_tawar', 90], [X.ayam_suwir_bumbu, 25], [X.smoked_beef, 15], ['telur', 20], [X.keju_slice, 10], ['mayones', 10], [X.selada, 10]]],
  ['Sandwich Beef Bulgogi', [['roti_tawar', 60], [X.beef_slice, 35], [X.saus_teriyaki, 8], [X.selada, 8]]],
  ['Sandwich Keju Selai Stroberi', [['roti_tawar', 60], [X.keju_slice, 15], ['selai_buah', 20]]],
  ['Sandwich Cokelat Kacang', [['roti_tawar', 60], ['selai_cokelat', 15], ['kacang_tanah', 8]]],
];

const ROTI = [
  ['Roti Sosis', [[X.roti_manis, 55], ['sosis_ayam', 25], ['mayones', 5], ['saus_tomat', 5]], '1 buah (±90 g)'],
  ['Roti Abon Sapi', [[X.roti_manis, 60], [[321, 18, 40, 10], 10], ['mayones', 8]], '1 buah (±80 g)'],
  ['Roti Cokelat', [[X.roti_manis, 60], ['selai_cokelat', 15]], '1 buah (±75 g)'],
  ['Roti Keju', [[X.roti_manis, 60], ['keju_olahan', 15], ['margarin', 4]], '1 buah (±80 g)'],
  ['Roti Srikaya', [[X.roti_manis, 60], [[300, 4, 45, 12], 18]], '1 buah (±80 g)'],
  ['Donat Gula Halus', [[X.donat_goreng, 50], ['gula', 4]], '1 buah (±55 g)'],
  ['Donat Cokelat Meses', [[X.donat_goreng, 50], ['selai_cokelat', 8], ['meses', 4]], '1 buah (±60 g)'],
  ['Croissant Butter', [[X.croissant, 60]], '1 buah (±60 g)'],
  ['Croissant Cokelat', [[X.croissant, 60], ['selai_cokelat', 12]], '1 buah (±70 g)'],
  ['Roti Pisang Cokelat', [[X.roti_manis, 55], ['pisang', 20], ['selai_cokelat', 8]], '1 buah (±85 g)'],
  ['Roti Kopi Mentega', [[X.roti_manis, 60], [[480, 4, 50, 30], 15]], '1 buah (±75 g)'],
  ['Burger Ayam', [[[270, 9, 49, 4], 55], [X.ayam_goreng_tepung, 50], ['mayones', 8], [X.selada, 8], ['saus_tomat', 6]], '1 buah (±125 g)'],
  ['Hotdog Sosis Sapi', [[[270, 9, 49, 4], 50], [X.sosis_sapi, 45], ['mayones', 6], ['saus_tomat', 8]], '1 buah (±110 g)'],
  ['Garlic Bread', [['roti_tawar', 45], ['mentega', 8]], '2 potong (±55 g)'],
];

const CHICKEN = [
  ['Fried Chicken Dada Original', [['ayam_dada', 95], ['tepung_terigu', 15], ['minyak', 12]], '1 potong dada (±120 g)'],
  ['Fried Chicken Paha Atas Original', [['ayam_paha_kulit', 80], ['tepung_terigu', 12], ['minyak', 10]], '1 potong paha atas (±100 g)'],
  ['Fried Chicken Paha Bawah Original', [['ayam_paha_kulit', 55], ['tepung_terigu', 9], ['minyak', 7]], '1 potong paha bawah (±70 g)'],
  ['Fried Chicken Sayap Original', [['ayam_sayap_kulit', 40], ['tepung_terigu', 8], ['minyak', 6]], '1 potong sayap (±55 g)'],
  ['Fried Chicken Dada Pedas', [['ayam_dada', 95], ['tepung_terigu', 15], ['minyak', 13]], '1 potong dada (±125 g)'],
  ['Fried Chicken Paha Atas Pedas', [['ayam_paha_kulit', 80], ['tepung_terigu', 12], ['minyak', 11]], '1 potong paha atas (±105 g)'],
  ['Fried Chicken Paha Bawah Pedas', [['ayam_paha_kulit', 55], ['tepung_terigu', 9], ['minyak', 8]], '1 potong paha bawah (±70 g)'],
  ['Fried Chicken Sayap Pedas', [['ayam_sayap_kulit', 40], ['tepung_terigu', 8], ['minyak', 7]], '1 potong sayap (±55 g)'],
  ['Ayam Geprek (tanpa nasi)', [[X.ayam_goreng_tepung, 110], [X.sambal_bawang, 20]], '1 potong + sambal (±130 g)'],
  ['Paket Nasi Ayam Goreng', [['nasi', 180], ['ayam_paha_kulit', 80], ['tepung_terigu', 12], ['minyak', 10], ['saus_sambal', 10]], '1 paket (±290 g)'],
  ['Chicken Popcorn', [[X.ayam_karage, 100], ['saus_sambal', 10]], '1 cup (±110 g)'],
];

const SOSIS = [
  ['Sosis Bakar Jumbo Sapi', [[X.sosis_bakar_jumbo, 80], [X.saus_bbq, 10]], '1 tusuk (±90 g)'],
  ['Sosis Bakar Ayam', [['sosis_ayam', 60], ['saus_sambal', 8]], '1 tusuk (±70 g)'],
  ['Sosis Keju Bakar', [[X.sosis_bakar_jumbo, 75], ['keju_olahan', 8], [X.saus_bbq, 8]], '1 tusuk (±90 g)'],
  ['Sosis Bakar Pedas', [[X.sosis_bakar_jumbo, 80], ['saus_sambal', 12]], '1 tusuk (±90 g)'],
  ['Sosis Bratwurst Bakar', [[X.sosis_sapi, 75], [X.saus_bbq, 8]], '1 tusuk (±85 g)'],
  ['Corn Dog Sosis Mozzarella', [[X.sosis_sapi, 30], ['keju_olahan', 25], [[300, 7, 45, 10], 50], ['minyak', 10], ['saus_tomat', 8]], '1 tusuk (±125 g)'],
];

const DIMSUM = [
  ['Siomay Ayam (3 pcs)', [[X.siomay_ikan, 75], ['kecap_manis', 5]], '3 pcs (±80 g)'],
  ['Hakau Udang (3 pcs)', [[X.hakau_udang, 75]], '3 pcs (±75 g)'],
  ['Lumpia Kulit Tahu (2 pcs)', [[X.lumpia_goreng, 70]], '2 pcs (±70 g)'],
  ['Bakpao Ayam', [[X.pao_kulit, 70], [X.ayam_suwir_bumbu, 25], ['kecap_manis', 4]], '1 buah (±100 g)'],
  ['Bakpao Cokelat', [[X.pao_kulit, 70], ['selai_cokelat', 20]], '1 buah (±90 g)'],
  ['Bakpao Kacang Hijau', [[X.pao_kulit, 70], [[230, 9, 45, 1], 25]], '1 buah (±95 g)'],
  ['Siomay Ikan Saus Kacang', [[X.siomay_ikan, 100], ['bumbu_kacang', 25], ['kentang_rebus', 30], ['tahu', 30]], '1 cup (±185 g)'],
  ['Dimsum Mix (4 pcs)', [[X.siomay_ikan, 50], [X.hakau_udang, 50]], '4 pcs (±100 g)'],
  ['Shumai Mentai (3 pcs)', [[X.siomay_ikan, 75], [X.saus_mentai, 12]], '3 pcs (±87 g)'],
];

const GORENGAN = [
  ['Kentang Goreng (Regular)', [['kentang_goreng', 90]], '1 cup reguler (±90 g)'],
  ['Kentang Goreng (Large)', [['kentang_goreng', 130]], '1 cup besar (±130 g)'],
  ['Risoles Mayo', [[[300, 7, 38, 13], 45], ['mayones', 8], [X.smoked_beef, 8], ['telur', 8]], '1 buah (±70 g)'],
  ['Pastel Isi Sayur', [[[400, 7, 45, 21], 45], ['wortel', 10], ['kentang_rebus', 10]], '1 buah (±65 g)'],
  ['Martabak Telur Mini', [[[300, 8, 35, 14], 30], ['telur', 25], ['minyak', 6]], '1 buah (±60 g)'],
  ['Kroket Kentang Ayam', [['kentang_rebus', 40], [X.ayam_suwir_bumbu, 10], ['tepung_terigu', 8], ['minyak', 7]], '1 buah (±65 g)'],
  ['Tahu Bakso Goreng', [['tahu', 40], ['bakso_sapi', 20], ['minyak', 4]], '1 buah (±65 g)'],
  ['Pisang Cokelat Goreng', [[X.pisang_cokelat_goreng, 70]], '1 buah (±70 g)'],
  ['Ubi Cilembu Panggang', [[X.ubi_cilembu_panggang, 200]], '1 buah sedang (±200 g)'],
  ['Telur Rebus (1 butir)', [['telur', 55]], '1 butir (±55 g)'],
  ['Jagung Manis Cup', [[X.jagung_manis, 120], ['mentega', 5], ['keju_cheddar', 5]], '1 cup (±130 g)'],
  ['Edamame Rebus', [[X.edamame, 100]], '1 cup (±100 g)'],
];

const SALAD = [
  ['Salad Sayur Saus Wijen', [[X.selada, 60], ['kol', 30], ['wortel', 20], ['timun', 20], [[450, 2, 20, 40], 25]], '1 cup (±155 g)'],
  ['Salad Buah Yogurt', [[X.buah_potong, 150], [X.yogurt_buah, 40], ['keju_cheddar', 5]], '1 cup (±195 g)'],
  ['Buah Potong Melon', [[[34, 0.8, 8, 0.2], 200]], '1 cup (±200 g)'],
  ['Buah Potong Semangka', [[[30, 0.6, 7.6, 0.2], 200]], '1 cup (±200 g)'],
  ['Buah Potong Mix', [[X.buah_potong, 200]], '1 cup (±200 g)'],
  ['Salad Ayam Caesar', [[X.selada, 70], [X.ayam_suwir_bumbu, 40], [[450, 3, 6, 47], 20], ['roti_tawar', 10], ['keju_cheddar', 5]], '1 cup (±145 g)'],
];

const ODEN = [
  ['Telur', [['telur', 55], [X.kuah_oden, 20]]],
  ['Daikon', [[X.daikon_rebus, 60], [X.kuah_oden, 20]]],
  ['Chikuwa', [[X.chikuwa, 40], [X.kuah_oden, 15]]],
  ['Bakso Ikan', [[X.bakso_ikan, 45], [X.kuah_oden, 15]]],
  ['Bakso Sapi', [['bakso_sapi', 45], [X.kuah_oden, 15]]],
  ['Kamaboko', [[X.kamaboko, 40], [X.kuah_oden, 15]]],
  ['Tahu Isi', [[X.tahu_goreng_isi, 50], [X.kuah_oden, 15]]],
  ['Konnyaku', [[X.konnyaku, 50], [X.kuah_oden, 15]]],
  ['Sosis', [['sosis_ayam', 35], [X.kuah_oden, 15]]],
  ['Mochi Kinchaku', [[X.tahu_goreng_isi, 25], [X.mochi_isi, 25], [X.kuah_oden, 15]]],
  ['Fish Roll', [[X.chikuwa, 45], [X.kuah_oden, 15]]],
  ['Crab Stick', [[[95, 7.6, 15, 0.5], 40], [X.kuah_oden, 15]]],
  ['Odeng (Eomuk)', [[[140, 10, 16, 4], 45], [X.kuah_oden, 15]]],
  ['Tsukune Ayam', [[[200, 16, 8, 11.5], 40], [X.kuah_oden, 15]]],
  ['Kol Gulung', [['kol', 40], [[200, 16, 8, 11.5], 15], [X.kuah_oden, 15]]],
];

const SOFT = [
  ['Vanilla', [X.soft_serve, 1]],
  ['Cokelat', [[155, 3.6, 23, 5.6], 1]],
  ['Matcha', [[152, 3.8, 22, 5.5], 1]],
  ['Stroberi', [[150, 3.3, 23, 5.2], 1]],
  ['Mix Vanilla Cokelat', [[152, 3.5, 22.5, 5.5], 1]],
];

// Minuman gerai: [nama, komponen untuk ukuran "Iced Regular" (±350 ml cup dengan es)]
const CAFE = [
  ['Americano', [['espresso', 60], [AIR, 200]]],
  ['Cafe Latte', [['espresso', 60], ['susu_full', 200]]],
  ['Cappuccino', [['espresso', 60], ['susu_full', 150]]],
  ['Kopi Susu Gula Aren', [['espresso', 60], ['susu_full', 150], ['gula_aren', 20], ['krimer_kental', 10]]],
  ['Caramel Latte', [['espresso', 60], ['susu_full', 190], [X.sirup_karamel, 20]]],
  ['Hazelnut Latte', [['espresso', 60], ['susu_full', 190], [X.sirup_hazelnut, 20]]],
  ['Vanilla Latte', [['espresso', 60], ['susu_full', 190], ['sirup_gula', 20]]],
  ['Mocha', [['espresso', 60], ['susu_full', 170], [CHOCO, 20], ['gula', 5]]],
  ['Chocolate', [['susu_full', 220], [CHOCO, 30], ['gula', 8]]],
  ['Matcha Latte', [['susu_full', 220], ['matcha_bubuk', 6], ['gula', 18]]],
  ['Red Velvet Latte', [['susu_full', 200], [X.bubuk_redvelvet, 30]]],
  ['Taro Latte', [['susu_full', 200], [X.bubuk_taro, 30]]],
  ['Thai Tea', [[TEH, 150], ['skm', 30], ['krimer_kental', 15], ['gula', 10]]],
  ['Lemon Tea', [[TEH, 250], ['gula', 25], [X.buah_potong, 10]]],
  ['Lychee Tea', [[TEH, 250], ['sirup_gula', 30], [X.buah_potong, 20]]],
  ['Milk Tea', [[TEH, 150], ['skm', 30], ['susu_full', 50]]],
  ['Kopi Susu Klasik', [['espresso', 60], ['skm', 30], ['susu_full', 120]]],
];
const SIZES = [
  ['Hot', 'Regular', 0.8, '1 cup hot (±240 ml)'],
  ['Iced', 'Regular', 1, '1 cup iced regular (±350 ml)'],
  ['Iced', 'Large', 1.35, '1 cup iced large (±470 ml)'],
];
const scale = (parts, k) => parts.map(([i, g]) => [i, Math.round(g * k)]);

export function items() {
  const out = [];
  for (const [store, cfg] of Object.entries(STORES)) {
    const base = { m: store, cat: store, a: cfg.a };
    const add = (n, parts, o = {}) => {
      if (store === 'Indomaret' && SKIP_IDM.has(n)) return;
      out.push(dish({ ...base, n, s: o.s ?? ['utama'], sl: o.sl, d: o.d, a: [...cfg.a, ...(o.a ?? [])], ...(o.v ? { v: o.v } : {}) }, parts));
    };
    for (const [f, fill] of ONIGIRI) add(`Onigiri ${f}`, [['nasi', 95], [X.nori, 2.5], ['gula', 1.5], ...fill], { s: ['sarapan', 'snack'], sl: '1 buah (±115 g)', a: ['nasi kepal jepang'] });
    for (const [n, carb, g, rest, sl] of NASI_BUNGKUS) add(n, typeof carb === 'string' ? [[carb, g], ...rest] : rest, { s: ['sarapan', 'utama'], sl });
    for (const [n, rest] of BENTO) add(n, [['nasi', 180], ...rest], { sl: '1 kotak bento (±300–330 g)', a: ['bento', 'nasi kotak'] });
    for (const [n, parts, sl] of MIE_BENTO) add(n, parts, { sl });
    for (const [n, parts] of SANDWICH) add(n, parts, { s: ['sarapan', 'snack'], sl: '1 pack (2 potong segitiga)' });
    for (const [n, parts, sl] of ROTI) add(n, parts, { s: ['sarapan', 'snack'], sl });
    for (const [n, parts, sl] of CHICKEN) add(n, parts, { sl, a: ['ayam goreng'] });
    for (const [n, parts, sl] of SOSIS) add(n, parts, { s: ['snack'], sl });
    for (const [n, parts, sl] of DIMSUM) add(n, parts, { s: ['snack', 'sarapan'], sl });
    for (const [n, parts, sl] of GORENGAN) add(n, parts, { s: ['snack'], sl });
    for (const [n, parts, sl] of SALAD) add(n, parts, { s: ['snack'], sl });
    if (cfg.oden) {
      for (const [n, parts] of ODEN) add(`Oden ${n} (1 tusuk)`, parts, { s: ['snack'], sl: '1 tusuk + kuah', a: ['oden'] });
      add('Oden Paket 3 Tusuk (telur, chikuwa, bakso ikan)', [...ODEN[0][1], ...ODEN[2][1], ...ODEN[3][1]], { s: ['snack'], sl: '3 tusuk + kuah', a: ['oden'] });
      add('Oden Paket 5 Tusuk (telur, daikon, chikuwa, bakso ikan, tahu isi)', [...ODEN[0][1], ...ODEN[1][1], ...ODEN[2][1], ...ODEN[3][1], ...ODEN[6][1]], { s: ['snack', 'utama'], sl: '5 tusuk + kuah', a: ['oden'] });
    }
    if (store === 'FamilyMart' || store === 'Lawson') {
      for (const [f, [v]] of SOFT) {
        add(`Soft Cream ${f} (cone)`, [[v, 120], [X.cone_wafer, 12]], { s: ['snack'], sl: '1 cone (±130 g)', a: ['soft serve', 'es krim'] });
        add(`Soft Cream ${f} (cup)`, [[v, 130]], { s: ['snack'], sl: '1 cup (±130 g)', a: ['soft serve', 'es krim'] });
      }
    }
    if (store === 'FamilyMart') {
      add('Fami Chicken Original', [['ayam_paha_kulit', 90], ['tepung_terigu', 12], ['minyak', 11]], { sl: '1 potong (±110 g)', a: ['famichiki', 'fami chicken'] });
      add('Fami Chicken Spicy', [['ayam_paha_kulit', 90], ['tepung_terigu', 12], ['minyak', 12], ['saus_sambal', 5]], { sl: '1 potong (±115 g)', a: ['famichiki', 'fami chicken'] });
    }
    if (store === 'Circle K') {
      for (const [f, v] of [['Cola', [0, 0, 10.5, 0]], ['Stroberi', [0, 0, 11, 0]], ['Blue Lagoon', [0, 0, 11, 0]], ['Leci', [0, 0, 11, 0]], ['Mangga', [0.1, 0, 11.5, 0]]]) {
        const kv = [Math.round(v[2] * 4), 0, v[2], 0];
        add(`Froster ${f} (Regular)`, [[Object.defineProperty(kv, 'nm', { value: 'slush' }), 400]], { s: ['snack'], d: 1, sl: '1 cup regular (±400 ml)', a: ['froster', 'slush'] });
        add(`Froster ${f} (Large)`, [[Object.defineProperty([...kv], 'nm', { value: 'slush' }), 600]], { s: ['snack'], d: 1, sl: '1 cup large (±600 ml)', a: ['froster', 'slush'] });
      }
    }
    if (cfg.cafe) {
      const cb = { m: cfg.cafe, cat: cfg.cafe === 'Point Coffee' ? 'Point Coffee (Indomaret)' : store };
      for (const [n, parts] of CAFE) {
        for (const [t, sz, k, sl] of SIZES) {
          out.push(dish({ ...cb, n: `${t} ${n} (${sz})`, s: ['snack', 'sarapan'], d: 1, sl, a: [...cfg.a, 'kopi', 'cafe minimarket'] }, scale(parts, k)));
        }
      }
    }
  }
  return out;
}
