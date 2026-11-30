/**
 * F1 — Resto keluarga & chain casual (hanya menu yang belum ada di DB).
 * Tidak ada label gizi resmi → conf 'AI' (ai_decomposed). Setiap menu = jumlah komponen (gram) × gizi per 100 g
 * (USDA SR Legacy / TKPI, dibulatkan). Nasi 130 kkal/100 g (USDA, = ING.nasi). Minyak masak dihitung eksplisit.
 */
import { mk } from './lib.mjs';

// komponen per 100 g / 100 ml: [kcal, p, c, f]
const C = {
  nasi: [130, 2.7, 28.2, 0.3], nasi_goreng: [168, 3.2, 26, 5.5], nasi_lemak: [190, 3, 30, 6.5], nasi_hainam: [175, 3, 30, 4.5],
  mi_telur: [138, 4.5, 25, 2.1], kwetiau: [109, 1.8, 24, 0.2], bihun: [109, 0.9, 25, 0.2], ifumie: [430, 9, 55, 19], spaghetti: [158, 5.8, 31, 0.9],
  udon: [105, 2.6, 21.6, 0.4], lontong: [118, 2, 26, 0.2], roti_tawar: [266, 8, 50, 3.3], roti_kukus: [250, 7.5, 48, 3],
  ayam_tumis: [190, 25, 2, 9], ayam_katsu: [260, 20, 13, 14], ayam_crispy: [270, 19, 14, 15.5], ayam_goreng: [260, 25, 1, 17.2], ayam_bakar: [230, 24, 8, 11.5],
  ayam_suwir: [190, 26, 1, 9], ayam_rebus: [180, 25, 0, 8.5], ayam_penyet: [265, 24, 3, 17.5],
  sapi_tumis: [230, 22, 3, 14.5], gyudon: [210, 13, 8, 14], iga_bakar: [300, 24, 8, 19], buntut: [260, 25, 0, 17.5],
  udang_tumis: [120, 22, 2, 3], udang_goreng_tepung: [240, 15, 18, 12], cumi_goreng_tepung: [230, 14, 18, 11], ikan_fillet_tepung: [220, 15, 14, 11.5],
  ikan_bakar: [170, 25, 3, 6.5], gurame_goreng: [230, 20, 3, 15.5], lele_goreng: [240, 18, 3, 17.5], bebek_goreng: [330, 20, 2, 27], bebek_bakar: [300, 20, 7, 21.5],
  telur_ceplok: [196, 13.6, 0.8, 15], telur_dadar: [190, 11, 1, 15.5], telur_rebus: [155, 12.6, 1.1, 10.6], telur_setengah: [143, 12.6, 0.7, 9.5],
  tahu_goreng: [175, 11, 4, 13.5], tempe_goreng: [260, 18, 9, 17.5], bakso: [190, 12, 10, 11], sosis: [260, 11, 6, 21.5], kornet: [250, 27, 0, 15],
  sayur_tumis: [70, 2, 6, 4.5], capcay: [80, 2.5, 6, 5.2], lalapan: [19, 1.2, 4, 0.2], timun: [15, 0.7, 3.6, 0.1], kol_goreng: [140, 1.3, 6, 12.5],
  saus_lada: [110, 1.5, 14, 5.5], saus_teriyaki: [150, 3, 28, 2], saus_asam_manis: [140, 0.5, 32, 1.2], saus_mentega: [220, 1, 18, 16], saus_tiram: [110, 2, 20, 2.5],
  saus_padang: [150, 2, 14, 10], saus_bolognese: [110, 6, 8, 6.2], saus_carbonara: [190, 5, 6, 16], saus_keju: [180, 6, 8, 14], saus_kari_jepang: [130, 2, 12, 8],
  saus_salted_egg: [300, 6, 10, 26], saus_gochujang: [190, 3, 38, 3],
  kuah_kaldu: [15, 1, 1, 0.8], kuah_bakso: [20, 1.5, 1, 1], kuah_soto: [70, 1.5, 3, 6], kuah_laksa: [110, 2.5, 6, 8.5], kuah_sop_buntut: [25, 1.5, 2, 1.2],
  sambal: [150, 3, 14, 9.5], sambal_bawang: [330, 2, 10, 32], sambal_matah: [190, 1.5, 9, 17], kerupuk: [470, 1.8, 72, 19.5], bawang_goreng: [480, 6, 50, 28],
  minyak: [884, 0, 0, 100], mentega: [717, 0.9, 0.1, 81], srikaya: [300, 3.5, 52, 9], meses: [480, 4, 70, 21], selai_cokelat: [540, 6, 58, 31], keju: [403, 24.9, 1.3, 33.1],
  mozza: [300, 22, 2.2, 22], susu_kental: [321, 7.9, 54.4, 8.7], gula: [387, 0, 100, 0], gula_aren: [375, 0.5, 94, 0], susu: [61, 3.2, 4.8, 3.3],
  espresso: [9, 0.1, 1.7, 0.2], kopi_tubruk: [2, 0.1, 0, 0], teh: [1, 0, 0.3, 0], milo_bubuk: [410, 9, 70, 9], krimer: [545, 4, 55, 34], es_krim: [207, 3.5, 23.6, 11],
  jus_buah: [50, 0.5, 12, 0.2], alpukat: [160, 2, 8.5, 14.7], mangga: [60, 0.8, 15, 0.4], sirup: [260, 0, 65, 0], soda: [42, 0, 10.6, 0], lemon: [29, 1.1, 9, 0.3],
  indomie_goreng: [190, 4, 26, 7.5], indomie_kuah: [75, 1.6, 10.6, 2.9], roti_bakar_tebal: [290, 8, 48, 7], pisang: [89, 1.1, 23, 0.3], kentang_goreng: [312, 3.4, 41, 15],
  tteokbokki: [190, 3.5, 40, 1.5], kimchi: [23, 1.7, 4, 0.5], ramyeon: [190, 4, 26, 7.5], ayam_korea: [290, 18, 18, 16], ayam_yangnyeom: [280, 16, 22, 14],
  bubur: [55, 1, 12, 0.2], cakwe: [400, 8, 45, 20], pangsit_goreng: [430, 9, 48, 22], siomay: [180, 10, 18, 7.5], hakau: [150, 6, 22, 4], lumpia: [250, 7, 25, 13.5],
  dimsum_ayam: [200, 12, 15, 10], tahu_isi: [220, 8, 15, 14], tempe_mendoan: [300, 12, 25, 17.5], mie_ayam_topping: [200, 18, 10, 10],
  sate_ayam: [220, 24, 6, 11], bumbu_kacang: [400, 15, 25, 27], kecap: [260, 3, 62, 0], onsen_tamago: [143, 12.6, 0.7, 9.5], salad_sayur: [20, 1.2, 4, 0.2],
  wijen_dressing: [450, 3, 15, 42], miso_sup: [30, 2, 3, 1.2], gyoza: [220, 9, 24, 9.5], karaage: [280, 18, 12, 18], korokke: [230, 5, 25, 12],
};

const r1 = (x) => Math.round(x * 10) / 10;
function tot(parts) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, g: 0 };
  for (const [k, g] of parts) {
    const v = typeof k === 'string' ? C[k] : k;
    if (!v) throw new Error(`komponen? ${k}`);
    t.kcal += (v[0] * g) / 100; t.p += (v[1] * g) / 100; t.c += (v[2] * g) / 100; t.f += (v[3] * g) / 100; t.g += g;
  }
  return { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), f: r1(t.f), g: Math.round(t.g) };
}
const refOf = (parts) => parts.map(([k, g]) => `${typeof k === 'string' ? k.replace(/_/g, ' ') : 'bahan'} ${g}`).join(' + ');

// minuman generik (ml)
const DR = {
  es_teh_manis: [['teh', 280], ['gula', 20]],
  teh_tawar: [['teh', 300]],
  es_jeruk: [['jus_buah', 200], ['gula', 15]],
  lemon_tea: [['teh', 270], ['lemon', 15], ['gula', 22]],
  jus_mangga: [['mangga', 150], ['gula', 15], ['susu_kental', 10]],
  jus_jambu: [['jus_buah', 220], ['gula', 15]],
  jus_strawberry: [['jus_buah', 200], ['gula', 15], ['susu_kental', 10]],
  jus_alpukat: [['alpukat', 120], ['gula', 15], ['susu_kental', 20]],
  soda_gembira: [['soda', 250], ['sirup', 20], ['susu_kental', 20]],
  kopi_susu_panas: [['kopi_tubruk', 170], ['susu_kental', 30]],
  es_kopi_susu: [['kopi_tubruk', 150], ['susu_kental', 35]],
  kopi_o: [['kopi_tubruk', 200], ['gula', 12]],
  kopi_o_kosong: [['kopi_tubruk', 200]],
  teh_tarik: [['teh', 180], ['susu_kental', 35], ['krimer', 5]],
  teh_o: [['teh', 200], ['gula', 12]],
  milo_dinosaur: [['susu', 150], ['milo_bubuk', 35], ['susu_kental', 15]],
  es_milo: [['susu', 150], ['milo_bubuk', 25], ['gula', 5]],
  cola: [['soda', 330]],
};
const drinkTot = (k) => tot(DR[k]);

const BRANDS = [];
const B = (m, a, menus, opt = {}) => BRANDS.push({ m, a, menus, ...opt });
// menu: [nama, parts|drinkKey, slot?, label?]

B('Solaria', ['solaria'], [
  ['Nasi Goreng Kampung', [['nasi_goreng', 300], ['telur_ceplok', 50], ['kerupuk', 8], ['sambal', 10]]],
  ['Nasi Goreng Ikan Asin', [['nasi_goreng', 300], [[300, 42, 0, 14.5], 20], ['telur_dadar', 30], ['minyak', 3]]],
  ['Nasi Goreng Cabe Hijau', [['nasi_goreng', 300], ['ayam_tumis', 50], [[160, 2, 8, 13.5], 20]]],
  ['Nasi Goreng Pete', [['nasi_goreng', 300], [[142, 8, 26, 1.7], 25], ['ayam_tumis', 40], ['telur_ceplok', 50]]],
  ['Nasi Goreng Sosis', [['nasi_goreng', 300], ['sosis', 50], ['telur_ceplok', 50]]],
  ['Nasi Goreng Kornet', [['nasi_goreng', 300], ['kornet', 40], ['telur_ceplok', 50]]],
  ['Nasi Goreng Jawa', [['nasi_goreng', 300], ['ayam_suwir', 40], ['telur_dadar', 30], ['kecap', 10]]],
  ['Mie Goreng Seafood', [['mi_telur', 220], ['udang_tumis', 40], [[92, 15.6, 3, 1.4], 30], ['sayur_tumis', 40], ['minyak', 12]]],
  ['Mie Goreng Ayam', [['mi_telur', 220], ['ayam_tumis', 60], ['sayur_tumis', 40], ['minyak', 12]]],
  ['Mie Kuah Spesial', [['mi_telur', 200], ['ayam_tumis', 40], ['bakso', 30], ['udang_tumis', 20], ['sayur_tumis', 40], ['kuah_kaldu', 300]]],
  ['Mie Siram Seafood', [['mi_telur', 200], ['udang_tumis', 35], [[92, 15.6, 3, 1.4], 30], ['sayur_tumis', 50], [[60, 1, 7, 3], 200]]],
  ['Kwetiau Goreng Seafood', [['kwetiau', 250], ['udang_tumis', 40], [[92, 15.6, 3, 1.4], 30], ['sayur_tumis', 40], ['minyak', 14]]],
  ['Kwetiau Goreng Ayam', [['kwetiau', 250], ['ayam_tumis', 60], ['sayur_tumis', 40], ['minyak', 14]]],
  ['Kwetiau Siram Seafood', [['kwetiau', 250], ['udang_tumis', 35], [[92, 15.6, 3, 1.4], 30], ['sayur_tumis', 50], [[60, 1, 7, 3], 200], ['minyak', 8]]],
  ['Bihun Goreng Spesial', [['bihun', 220], ['ayam_tumis', 40], ['udang_tumis', 25], ['sayur_tumis', 40], ['minyak', 12]]],
  ['Bihun Kuah Ayam', [['bihun', 200], ['ayam_tumis', 50], ['sayur_tumis', 40], ['kuah_kaldu', 300]]],
  ['Ifumie Ayam', [['ifumie', 70], ['ayam_tumis', 60], ['sayur_tumis', 60], [[60, 1, 7, 3], 200]]],
  ['Nasi Ayam Saus Mentega', [['nasi', 200], ['ayam_crispy', 110], ['saus_mentega', 40]]],
  ['Nasi Ayam Asam Manis', [['nasi', 200], ['ayam_crispy', 110], ['saus_asam_manis', 60]]],
  ['Nasi Ayam Saus Tiram', [['nasi', 200], ['ayam_tumis', 110], ['saus_tiram', 40], ['sayur_tumis', 30], ['minyak', 6]]],
  ['Nasi Ayam Saus Padang', [['nasi', 200], ['ayam_crispy', 110], ['saus_padang', 50]]],
  ['Nasi Ayam Teriyaki', [['nasi', 200], ['ayam_tumis', 110], ['saus_teriyaki', 40], ['minyak', 6]]],
  ['Nasi Ayam Saus Telur Asin', [['nasi', 200], ['ayam_crispy', 110], ['saus_salted_egg', 35]]],
  ['Nasi Sapi Saus Tiram', [['nasi', 200], ['sapi_tumis', 100], ['saus_tiram', 40], ['sayur_tumis', 30], ['minyak', 6]]],
  ['Nasi Sapi Cabe Hijau', [['nasi', 200], ['sapi_tumis', 100], [[160, 2, 8, 13.5], 30]]],
  ['Nasi Sapi Teriyaki', [['nasi', 200], ['sapi_tumis', 100], ['saus_teriyaki', 40]]],
  ['Nasi Udang Saus Mentega', [['nasi', 200], ['udang_goreng_tepung', 100], ['saus_mentega', 40]]],
  ['Nasi Udang Asam Manis', [['nasi', 200], ['udang_goreng_tepung', 100], ['saus_asam_manis', 60]]],
  ['Nasi Cumi Goreng Tepung', [['nasi', 200], ['cumi_goreng_tepung', 100], ['saus_asam_manis', 20]]],
  ['Nasi Cumi Saus Padang', [['nasi', 200], ['cumi_goreng_tepung', 100], ['saus_padang', 50]]],
  ['Nasi Ikan Fillet Asam Manis', [['nasi', 200], ['ikan_fillet_tepung', 110], ['saus_asam_manis', 60]]],
  ['Nasi Ikan Fillet Saus Mentega', [['nasi', 200], ['ikan_fillet_tepung', 110], ['saus_mentega', 40]]],
  ['Nasi Fuyunghai', [['nasi', 200], ['telur_dadar', 120], ['udang_tumis', 20], ['saus_asam_manis', 60]]],
  ['Nasi Capcay Ayam', [['nasi', 200], ['capcay', 150], ['ayam_tumis', 40]]],
  ['Nasi Chicken Katsu', [['nasi', 200], ['ayam_katsu', 120], ['saus_teriyaki', 20], ['salad_sayur', 30]]],
  ['Nasi Chicken Cordon Bleu', [['nasi', 200], ['ayam_katsu', 110], ['keju', 15], [[200, 18, 2, 13], 20], ['saus_keju', 30]]],
  ['Capcay Kuah Seafood', [['capcay', 200], ['udang_tumis', 30], [[92, 15.6, 3, 1.4], 25], [[60, 1, 7, 3], 100]]],
  ['Fuyunghai (tanpa nasi)', [['telur_dadar', 120], ['udang_tumis', 20], ['saus_asam_manis', 60]]],
  ['Sup Jagung Ayam', [[[60, 2.5, 9, 1.5], 250], ['telur_rebus', 10]]],
  ['Sup Ayam Sayur', [['ayam_rebus', 50], ['sayur_tumis', 60], ['kuah_kaldu', 250]]],
  ['Spaghetti Bolognese', [['spaghetti', 220], ['saus_bolognese', 120], ['keju', 5]]],
  ['Spaghetti Carbonara', [['spaghetti', 220], ['saus_carbonara', 110], [[300, 18, 1, 25], 20]]],
  ['Kentang Goreng', [['kentang_goreng', 120]], ['snack']],
  ['Es Teh Manis Jumbo', [['teh', 450], ['gula', 30]], ['snack'], 'd'],
  ['Es Teh Tawar', 'teh_tawar', ['snack']],
  ['Lemon Tea', 'lemon_tea', ['snack']],
  ['Jus Mangga', 'jus_mangga', ['snack']],
  ['Jus Jambu', 'jus_jambu', ['snack']],
  ['Jus Strawberry', 'jus_strawberry', ['snack']],
  ['Soda Gembira', 'soda_gembira', ['snack']],
  ['Es Milo', 'es_milo', ['snack']],
  ['Es Kopi Susu', 'es_kopi_susu', ['snack']],
]);

B('Kopi Tiam Oey', ['kopitiam oey', 'kopi tiam oey', 'oey', 'bondan'], [
  ['Roti Bakar Srikaya Mentega', [['roti_tawar', 60], ['srikaya', 20], ['mentega', 10]], ['sarapan', 'snack']],
  ['Roti Bakar Cokelat Keju', [['roti_tawar', 60], ['meses', 15], ['keju', 15], ['mentega', 8], ['susu_kental', 10]], ['sarapan', 'snack']],
  ['Roti Bakar Selai Kacang', [['roti_tawar', 60], [[590, 22, 20, 50], 20], ['mentega', 6]], ['sarapan', 'snack']],
  ['Roti Bakar Gula Mentega', [['roti_tawar', 60], ['gula', 10], ['mentega', 10]], ['sarapan', 'snack']],
  ['Roti Kukus Srikaya', [['roti_kukus', 70], ['srikaya', 25], ['mentega', 8]], ['sarapan', 'snack']],
  ['Roti Kukus Cokelat Keju', [['roti_kukus', 70], ['selai_cokelat', 15], ['keju', 15], ['mentega', 6]], ['sarapan', 'snack']],
  ['Telur Setengah Matang (2 butir)', [['telur_setengah', 100], ['kecap', 5]], ['sarapan']],
  ['Paket Roti Srikaya + Telur Setengah Matang + Kopi Susu', [['roti_tawar', 60], ['srikaya', 20], ['mentega', 10], ['telur_setengah', 100], ['kopi_tubruk', 170], ['susu_kental', 30]], ['sarapan']],
  ['Nasi Lemak Ayam', [['nasi_lemak', 200], ['ayam_goreng', 90], ['telur_rebus', 25], [[300, 50, 0, 10], 10], [[585, 24, 21.5, 49.7], 10], ['sambal', 25], ['timun', 20]]],
  ['Nasi Lemak Rendang', [['nasi_lemak', 200], [[260, 24, 3, 17], 80], ['telur_rebus', 25], [[300, 50, 0, 10], 10], [[585, 24, 21.5, 49.7], 10], ['sambal', 25]]],
  ['Nasi Hainam Ayam Rebus', [['nasi_hainam', 220], ['ayam_rebus', 110], ['kuah_kaldu', 200], ['sambal', 10], ['timun', 20]]],
  ['Nasi Hainam Ayam Panggang', [['nasi_hainam', 220], ['ayam_bakar', 110], ['kuah_kaldu', 200], ['sambal', 10]]],
  ['Nasi Goreng Oey', [['nasi_goreng', 300], ['ayam_suwir', 40], ['telur_ceplok', 50], ['kerupuk', 8]]],
  ['Nasi Goreng Teri', [['nasi_goreng', 300], [[300, 50, 0, 10], 20], ['telur_ceplok', 50], ['minyak', 3]]],
  ['Nasi Campur Oey', [['nasi', 200], ['ayam_bakar', 50], [[260, 24, 3, 17], 30], ['telur_rebus', 25], ['sayur_tumis', 50], ['sambal', 15]]],
  ['Mie Ayam Oey', [['mi_telur', 200], ['mie_ayam_topping', 60], ['sayur_tumis', 30], ['kuah_kaldu', 200], ['minyak', 6]]],
  ['Mie Goreng Oey', [['mi_telur', 220], ['ayam_tumis', 50], ['telur_ceplok', 50], ['sayur_tumis', 30], ['minyak', 12]]],
  ['Kwetiau Siram Sapi Oey', [['kwetiau', 250], ['sapi_tumis', 70], ['sayur_tumis', 50], [[60, 1, 7, 3], 200], ['minyak', 8]]],
  ['Laksa Oey', [['bihun', 150], ['ayam_suwir', 40], ['udang_tumis', 25], ['telur_rebus', 25], ['tahu_goreng', 20], ['kuah_laksa', 300]]],
  ['Bubur Ayam Oey', [['bubur', 350], ['ayam_suwir', 40], ['cakwe', 15], ['kecap', 8], ['bawang_goreng', 3], ['telur_rebus', 25]], ['sarapan']],
  ['Soto Ayam Oey', [['nasi', 150], ['ayam_suwir', 50], ['kuah_soto', 300], ['telur_rebus', 25], ['bihun', 30]]],
  ['Pisang Goreng Keju', [['pisang', 100], [[364, 10.3, 76, 1], 15], ['minyak', 10], ['keju', 15], ['susu_kental', 10]], ['snack']],
  ['Kopi Susu Panas', 'kopi_susu_panas', ['sarapan', 'snack']],
  ['Es Kopi Susu', 'es_kopi_susu', ['snack']],
  ['Kopi O (kopi hitam manis)', 'kopi_o', ['sarapan', 'snack']],
  ['Kopi O Kosong (tanpa gula)', 'kopi_o_kosong', ['sarapan', 'snack']],
  ['Teh Tarik Panas', 'teh_tarik', ['sarapan', 'snack']],
  ['Es Teh Tarik', [['teh', 200], ['susu_kental', 40], ['krimer', 5]], ['snack'], 'd'],
  ['Teh O (teh manis)', 'teh_o', ['snack']],
  ['Milo Dinosaur', 'milo_dinosaur', ['snack']],
  ['Es Milo', 'es_milo', ['snack']],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
  ['Es Kopi Susu Gula Aren', [['kopi_tubruk', 150], ['susu', 100], ['gula_aren', 20]], ['snack'], 'd'],
]);

B('Mie Gacoan', ['gacoan', 'mie gacoan'], [
  ...[0, 2, 4, 6, 7].map((lv) => [`Mie Gacoan level ${lv}`, [['mi_telur', 200], ['mie_ayam_topping', 50], ['minyak', 10], [[220, 2, 18, 15], 10 + 2 * lv], ['pangsit_goreng', 8]]]),
  ...[0, 2, 4, 6, 7].map((lv) => [`Mie Hompimpa level ${lv}`, [['mi_telur', 200], ['mie_ayam_topping', 50], ['minyak', 8], [[150, 2, 30, 2], 15], [[220, 2, 18, 15], 8 + 2 * lv], ['pangsit_goreng', 8]]]),
  ['Mie Suit + Extra Pangsit', [['mi_telur', 200], ['mie_ayam_topping', 50], ['minyak', 10], ['pangsit_goreng', 25]]],
  ['Siomay Ayam (2 pcs)', [['siomay', 50]], ['snack']],
  ['Udang Keju (1 pcs)', [[[260, 10, 22, 14.5], 30]], ['snack']],
  ['Lumpia Udang (1 pcs)', [['lumpia', 35]], ['snack']],
  ['Pangsit Goreng (1 pcs)', [['pangsit_goreng', 12]], ['snack']],
  ['Es Teh Manis (besar)', [['teh', 450], ['gula', 30]], ['snack'], 'd'],
  ['Es Teh Tawar', 'teh_tawar', ['snack']],
  ['Es Jeruk (besar)', [['jus_buah', 300], ['gula', 22]], ['snack'], 'd'],
  ['Lemon Tea (besar)', [['teh', 400], ['lemon', 20], ['gula', 32]], ['snack'], 'd'],
]);

B('Richeese Factory', ['richeese', 'richeese factory', 'rf'], [
  ...[0, 1, 2, 3, 4, 5].map((lv) => [`Fire Chicken level ${lv} (paha atas)`, [['ayam_crispy', 95], [[190, 2, 26, 8], 18 + lv * 2]]]),
  ...[0, 1, 2, 3, 4, 5].map((lv) => [`Fire Chicken level ${lv} (dada)`, [['ayam_crispy', 125], [[190, 2, 26, 8], 22 + lv * 2]]]),
  ['Fire Chicken 2 pcs + Nasi', [['ayam_crispy', 220], [[190, 2, 26, 8], 45], ['nasi', 150]]],
  ['Paket Fire Chicken + Nasi + Saus Keju + Minum', [['ayam_crispy', 110], [[190, 2, 26, 8], 25], ['nasi', 150], ['saus_keju', 30], ['soda', 300]]],
  ['Fire Wings (4 pcs)', [['ayam_crispy', 120], [[190, 2, 26, 8], 35]], ['snack']],
  ['Fire Wings (6 pcs)', [['ayam_crispy', 180], [[190, 2, 26, 8], 50]], ['snack']],
  ['Rice Bowl Fire Chicken', [['nasi', 150], ['ayam_crispy', 70], [[190, 2, 26, 8], 20], ['saus_keju', 20]]],
  ['Rice Bowl Teriyaki', [['nasi', 150], ['ayam_crispy', 70], ['saus_teriyaki', 30]]],
  ['Chicken Strips (3 pcs)', [['ayam_crispy', 90]], ['snack']],
  ['Saus Keju (besar)', [['saus_keju', 60]], ['snack']],
  ['Cheese Fries (besar)', [['kentang_goreng', 130], ['saus_keju', 40]], ['snack']],
  ['Cheese Burger Ayam', [[[270, 9, 49, 3.5], 60], ['ayam_crispy', 70], ['saus_keju', 25], ['salad_sayur', 15]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Cola (reguler)', 'cola', ['snack']],
]);

B('Yoshinoya', ['yoshinoya', 'yoshinoya indonesia', 'gyudon'], [
  ['Beef Bowl Spicy Large', [['nasi', 300], ['gyudon', 130], [[190, 2, 26, 8], 25]]],
  ['Beef Bowl + Onsen Tamago (reguler)', [['nasi', 220], ['gyudon', 90], ['onsen_tamago', 50]]],
  ['Beef Bowl + Cheese (reguler)', [['nasi', 220], ['gyudon', 90], ['keju', 20]]],
  ['Chicken Teriyaki Bowl Large', [['nasi', 300], ['ayam_tumis', 130], ['saus_teriyaki', 35]]],
  ['Chicken Teriyaki Bowl Small', [['nasi', 160], ['ayam_tumis', 70], ['saus_teriyaki', 20]]],
  ['Yakiniku Bowl Large', [['nasi', 300], ['sapi_tumis', 120], ['saus_teriyaki', 30], ['sayur_tumis', 30]]],
  ['Yakiniku Bowl Small', [['nasi', 160], ['sapi_tumis', 65], ['saus_teriyaki', 18], ['sayur_tumis', 20]]],
  ['Curry Beef Bowl Large', [['nasi', 300], ['gyudon', 110], ['saus_kari_jepang', 150]]],
  ['Chicken Karaage Bowl', [['nasi', 220], ['karaage', 110]]],
  ['Beef & Chicken Teriyaki Combo Bowl', [['nasi', 220], ['gyudon', 60], ['ayam_tumis', 60], ['saus_teriyaki', 20]]],
  ['Chicken Katsu Bowl', [['nasi', 220], ['ayam_katsu', 110], ['telur_dadar', 40], ['saus_teriyaki', 25]]],
  ['Chicken Karaage (5 pcs)', [['karaage', 110]], ['snack']],
  ['Gyoza (3 pcs)', [['gyoza', 75]], ['snack']],
  ['Korokke (1 pcs)', [['korokke', 70]], ['snack']],
  ['Onsen Tamago', [['onsen_tamago', 50]], ['utama']],
  ['Salad Wijen', [['salad_sayur', 80], ['wijen_dressing', 15]]],
  ['Ocha Dingin', 'teh_tawar', ['snack']],
  ['Iced Lemon Tea', 'lemon_tea', ['snack']],
]);

B('Ayam Bakar Wong Solo', ['wong solo', 'ayam bakar wong solo'], [
  ...['dada', 'paha atas', 'paha bawah', 'sayap'].flatMap((b) => {
    const g = { dada: 110, 'paha atas': 90, 'paha bawah': 70, sayap: 55 }[b];
    return [
      [`Ayam Bakar (${b})`, [['ayam_bakar', g], [[90, 1, 15, 3], 15]]],
      [`Ayam Goreng (${b})`, [['ayam_goreng', g]]],
      [`Paket Nasi Ayam Bakar (${b}) + Lalapan + Sambal`, [['nasi', 200], ['ayam_bakar', g], [[90, 1, 15, 3], 15], ['lalapan', 50], ['sambal', 20]]],
    ];
  }),
  ['Ayam Penyet Wong Solo (paha atas) + Nasi', [['nasi', 200], ['ayam_penyet', 90], ['sambal', 30], ['lalapan', 40]]],
  ['Pecel Lele + Nasi', [['nasi', 200], ['lele_goreng', 110], ['sambal', 25], ['lalapan', 40]]],
  ['Gurame Goreng (1 ekor sedang)', [['gurame_goreng', 250], ['sambal', 25]]],
  ['Gurame Bakar (1 ekor sedang)', [['ikan_bakar', 250], [[90, 1, 15, 3], 25], ['sambal', 25]]],
  ['Sayur Asem', [[[35, 1.2, 7, 0.3], 200]]],
  ['Tumis Kangkung', [[[75, 2.6, 4, 5.5], 120]]],
  ['Tahu Tempe Goreng', [['tahu_goreng', 40], ['tempe_goreng', 35]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
  ['Jus Alpukat', 'jus_alpukat', ['snack']],
]);

B('Ayam Penyet Ria', ['penyet ria', 'ayam penyet ria', 'ayam penyet'], [
  ...['dada', 'paha atas', 'paha bawah'].flatMap((b) => {
    const g = { dada: 110, 'paha atas': 90, 'paha bawah': 70 }[b];
    return [
      [`Ayam Penyet (${b}) + Nasi`, [['nasi', 200], ['ayam_penyet', g], ['sambal', 30], ['lalapan', 40], ['tahu_goreng', 25], ['tempe_goreng', 20]]],
      [`Ayam Penyet (${b}) tanpa nasi`, [['ayam_penyet', g], ['sambal', 30], ['lalapan', 40]]],
    ];
  }),
  ['Bebek Penyet + Nasi', [['nasi', 200], ['bebek_goreng', 120], ['sambal', 30], ['lalapan', 40]]],
  ['Iga Penyet + Nasi', [['nasi', 200], ['iga_bakar', 130], ['sambal', 30], ['lalapan', 40]]],
  ['Empal Penyet + Nasi', [['nasi', 200], [[280, 26, 10, 15], 80], ['sambal', 30], ['lalapan', 40]]],
  ['Lele Penyet + Nasi', [['nasi', 200], ['lele_goreng', 110], ['sambal', 30], ['lalapan', 40]]],
  ['Nila Penyet + Nasi', [['nasi', 200], [[200, 22, 2, 11.5], 130], ['sambal', 30], ['lalapan', 40]]],
  ['Tahu Tempe Penyet + Nasi', [['nasi', 200], ['tahu_goreng', 50], ['tempe_goreng', 50], ['sambal', 30], ['lalapan', 40]]],
  ['Sop Buntut', [['buntut', 120], ['kuah_sop_buntut', 300], [[87, 1.9, 20, 0.1], 50], [[41, 0.9, 10, 0.2], 30]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Bebek Goreng H. Slamet', ['bebek slamet', 'h slamet', 'haji slamet', 'bebek goreng'], [
  ['Bebek Goreng (paha)', [['bebek_goreng', 130], [[520, 4, 45, 36], 10]]],
  ['Bebek Goreng (dada)', [['bebek_goreng', 140], [[520, 4, 45, 36], 10]]],
  ['Paket Bebek Goreng (paha) + Nasi + Sambal + Lalapan', [['nasi', 200], ['bebek_goreng', 130], [[520, 4, 45, 36], 10], ['sambal', 25], ['lalapan', 40]]],
  ['Paket Bebek Goreng (dada) + Nasi + Sambal + Lalapan', [['nasi', 200], ['bebek_goreng', 140], [[520, 4, 45, 36], 10], ['sambal', 25], ['lalapan', 40]]],
  ['Bebek Goreng 1 Ekor', [['bebek_goreng', 600], [[520, 4, 45, 36], 40]]],
  ['Ayam Goreng Kampung (paha) + Nasi', [['nasi', 200], ['ayam_goreng', 80], ['sambal', 25], ['lalapan', 40]]],
  ['Ati Ampela Goreng', [[[220, 25, 2, 12.5], 50]]],
  ['Tahu Goreng (2 potong)', [['tahu_goreng', 80]]],
  ['Tempe Goreng (2 potong)', [['tempe_goreng', 60]]],
  ['Sambal Korek (1 porsi)', [[[380, 2, 9, 37], 30]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Bebek Kaleyo', ['kaleyo', 'bebek kaleyo'], [
  ['Bebek Bakar Madu (tanpa nasi)', [['bebek_bakar', 140], [[304, 0.3, 82, 0], 10]]],
  ['Bebek Goreng Cabe Ijo + Nasi', [['nasi', 200], ['bebek_goreng', 130], [[160, 2, 8, 13.5], 30]]],
  ['Bebek Goreng Sambal Matah + Nasi', [['nasi', 200], ['bebek_goreng', 130], ['sambal_matah', 25]]],
  ['Ayam Goreng Kremes (tanpa nasi)', [['ayam_goreng', 90], [[520, 4, 45, 36], 20]]],
  ['Ayam Bakar Madu + Nasi', [['nasi', 200], ['ayam_bakar', 100], [[304, 0.3, 82, 0], 10], ['sambal', 20]]],
  ['Sop Bebek', [['bebek_goreng', 80], ['kuah_kaldu', 300], ['sayur_tumis', 50]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Ayam Goreng Mbok Berek', ['mbok berek', 'ayam mbok berek'], [
  ['Ayam Goreng Mbok Berek (dada)', [['ayam_goreng', 90], [[520, 4, 45, 36], 15]]],
  ['Ayam Goreng Mbok Berek (paha)', [['ayam_goreng', 75], [[520, 4, 45, 36], 15]]],
  ['Paket Nasi Ayam Goreng Mbok Berek (paha)', [['nasi', 200], ['ayam_goreng', 75], [[520, 4, 45, 36], 15], ['sambal', 20], ['lalapan', 40]]],
  ['Ayam Bakar Mbok Berek (paha)', [['ayam_bakar', 80], ['sambal', 15]]],
  ['Sayur Asem', [[[35, 1.2, 7, 0.3], 200]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
]);

B('Bakso Lapangan Tembak Senayan', ['bakso lapangan tembak', 'blts', 'bakso senayan'], [
  ['Bakso Urat Komplit', [['bakso', 150], ['mi_telur', 60], ['bihun', 40], ['sayur_tumis', 20], ['kuah_bakso', 300], ['bawang_goreng', 3]]],
  ['Bakso Halus Komplit', [['bakso', 140], ['mi_telur', 60], ['bihun', 40], ['kuah_bakso', 300], ['bawang_goreng', 3]]],
  ['Bakso Telur', [['bakso', 100], ['telur_rebus', 50], ['mi_telur', 60], ['kuah_bakso', 300]]],
  ['Bakso Kuah (tanpa mi)', [['bakso', 150], ['kuah_bakso', 300], ['bawang_goreng', 3]]],
  ['Mie Ayam Bakso', [['mi_telur', 180], ['mie_ayam_topping', 50], ['bakso', 60], ['kuah_bakso', 200], ['minyak', 6]]],
  ['Mie Ayam Pangsit', [['mi_telur', 180], ['mie_ayam_topping', 50], ['pangsit_goreng', 20], ['kuah_bakso', 200], ['minyak', 6]]],
  ['Mie Goreng Bakso', [['mi_telur', 200], ['bakso', 60], ['sayur_tumis', 30], ['minyak', 12]]],
  ['Nasi Goreng Bakso', [['nasi_goreng', 300], ['bakso', 60], ['telur_ceplok', 50]]],
  ['Siomay Goreng (5 pcs)', [['siomay', 100], ['minyak', 6]], ['snack']],
  ['Pangsit Goreng (5 pcs)', [['pangsit_goreng', 60]], ['snack']],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Warunk Upnormal', ['upnormal', 'warunk upnormal', 'warunk'], [
  ['Indomie Goreng Telur', [['indomie_goreng', 200], ['telur_ceplok', 50]]],
  ['Indomie Goreng Double + Telur', [['indomie_goreng', 380], ['telur_ceplok', 50]]],
  ['Indomie Goreng Keju', [['indomie_goreng', 200], ['keju', 20]]],
  ['Indomie Goreng Kornet Keju', [['indomie_goreng', 200], ['kornet', 40], ['keju', 15]]],
  ['Indomie Goreng Ayam Geprek', [['indomie_goreng', 200], ['ayam_crispy', 80], ['sambal_bawang', 20]]],
  ['Indomie Goreng Rendang Telur', [['indomie_goreng', 200], ['telur_ceplok', 50], [[260, 24, 3, 17], 40]]],
  ['Indomie Goreng Salted Egg', [['indomie_goreng', 200], ['ayam_crispy', 60], ['saus_salted_egg', 30]]],
  ['Indomie Goreng Carbonara', [['indomie_goreng', 200], ['saus_carbonara', 80], [[300, 18, 1, 25], 15]]],
  ['Indomie Kuah Telur', [['indomie_kuah', 450], ['telur_rebus', 50]]],
  ['Indomie Kuah Kornet Keju', [['indomie_kuah', 450], ['kornet', 40], ['keju', 15]]],
  ['Indomie Kuah Soto Telur', [['indomie_kuah', 450], ['telur_rebus', 50], ['ayam_suwir', 20]]],
  ['Nasi Telur Upnormal', [['nasi', 200], ['telur_dadar', 60], ['kecap', 8], ['sambal', 10]]],
  ['Nasi Ayam Geprek Upnormal', [['nasi', 200], ['ayam_crispy', 100], ['sambal_bawang', 25]]],
  ['Nasi Ayam Sambal Matah', [['nasi', 200], ['ayam_crispy', 100], ['sambal_matah', 25]]],
  ['Nasi Goreng Upnormal', [['nasi_goreng', 300], ['telur_ceplok', 50], ['ayam_suwir', 30], ['kerupuk', 8]]],
  ['Nasi Chicken Katsu Curry', [['nasi', 200], ['ayam_katsu', 100], ['saus_kari_jepang', 120]]],
  ['Roti Bakar Cokelat Keju', [['roti_bakar_tebal', 120], ['meses', 20], ['keju', 20], ['mentega', 10], ['susu_kental', 15]], ['snack']],
  ['Roti Bakar Cokelat Kacang', [['roti_bakar_tebal', 120], ['meses', 20], [[585, 24, 21.5, 49.7], 15], ['mentega', 10], ['susu_kental', 15]], ['snack']],
  ['Roti Bakar Srikaya', [['roti_bakar_tebal', 120], ['srikaya', 30], ['mentega', 10]], ['snack']],
  ['Roti Bakar Keju Susu', [['roti_bakar_tebal', 120], ['keju', 30], ['mentega', 10], ['susu_kental', 20]], ['snack']],
  ['Roti Bakar Green Tea', [['roti_bakar_tebal', 120], [[540, 6, 60, 30], 25], ['mentega', 10]], ['snack']],
  ['Pisang Bakar Cokelat Keju', [['pisang', 120], ['mentega', 8], ['meses', 15], ['keju', 15], ['susu_kental', 15]], ['snack']],
  ['Kentang Goreng', [['kentang_goreng', 120]], ['snack']],
  ['Cireng Rujak (5 pcs)', [[[300, 0.5, 52, 10], 100], [[200, 1, 45, 2], 25]], ['snack']],
  ['Tahu Cabe Garam', [['tahu_goreng', 120], [[364, 10.3, 76, 1], 10], ['minyak', 6]], ['snack']],
  ['Es Kopi Susu Gula Aren', [['kopi_tubruk', 150], ['susu', 100], ['gula_aren', 20]], ['snack'], 'd'],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Teh Tarik', [['teh', 200], ['susu_kental', 40], ['krimer', 5]], ['snack'], 'd'],
  ['Es Milo', 'es_milo', ['snack']],
  ['Es Cokelat', [['susu', 200], [[228, 19.6, 57.9, 13.7], 15], ['gula', 20]], ['snack'], 'd'],
  ['Es Lemon Tea', 'lemon_tea', ['snack']],
  ['Jus Alpukat', 'jus_alpukat', ['snack']],
]);

B('Gildak', ['gildak', 'ayam korea', 'korean street food'], [
  ['Ayam Goreng Korea Original (4 pcs)', [['ayam_korea', 200]]],
  ['Ayam Yangnyeom (4 pcs)', [['ayam_yangnyeom', 220]]],
  ['Ayam Honey Garlic (4 pcs)', [['ayam_yangnyeom', 210], [[304, 0.3, 82, 0], 10]]],
  ['Ayam Snow Cheese (4 pcs)', [['ayam_korea', 200], [[480, 20, 30, 32], 15]]],
  ['Rice Bowl Ayam Yangnyeom', [['nasi', 180], ['ayam_yangnyeom', 110]]],
  ['Rice Bowl Ayam Gochujang', [['nasi', 180], ['ayam_korea', 100], ['saus_gochujang', 30]]],
  ['Rice Bowl Bulgogi', [['nasi', 180], ['sapi_tumis', 90], ['saus_teriyaki', 25], ['sayur_tumis', 30]]],
  ['Tteokbokki', [['tteokbokki', 200], ['saus_gochujang', 50], [[230, 12, 25, 9], 30]], ['snack']],
  ['Tteokbokki Keju', [['tteokbokki', 200], ['saus_gochujang', 50], ['mozza', 30]], ['snack']],
  ['Ramyeon Korea', [['ramyeon', 250], ['telur_rebus', 50], ['kimchi', 20]]],
  ['Ramyeon Keju', [['ramyeon', 250], ['keju', 20], ['telur_rebus', 50]]],
  ['Kimbap (8 potong)', [['nasi', 160], [[200, 11, 6, 15], 40], ['sayur_tumis', 40], [[35, 5.8, 5.1, 0.3], 3], ['minyak', 3]]],
  ['Odeng / Eomuk (2 tusuk)', [[[180, 10, 18, 7.5], 80], ['kuah_kaldu', 100]], ['snack']],
  ['Corn Dog Mozzarella', [['mozza', 40], ['sosis', 20], [[290, 7, 40, 11], 70], ['minyak', 8], ['gula', 5]], ['snack']],
  ['Kimchi (porsi kecil)', [['kimchi', 50]]],
  ['Nasi Putih', [['nasi', 180]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Iced Lemon Tea', 'lemon_tea', ['snack']],
]);

B('Waroeng Steak & Shake', ['waroeng steak', 'ws', 'waroeng ss'], [
  ['Chicken Steak Original', [['ayam_katsu', 150], ['saus_lada', 60], ['kentang_goreng', 60], ['sayur_tumis', 50]]],
  ['Beef Steak Crispy', [[[280, 18, 14, 17], 150], ['saus_lada', 60], ['kentang_goreng', 60], ['sayur_tumis', 50]]],
  ['Chicken Steak Saus Keju', [['ayam_katsu', 150], ['saus_keju', 60], ['kentang_goreng', 60], ['sayur_tumis', 50]]],
  ['Fish Steak', [['ikan_fillet_tepung', 140], ['saus_lada', 60], ['kentang_goreng', 60], ['sayur_tumis', 50]]],
  ['Spaghetti Carbonara', [['spaghetti', 200], ['saus_carbonara', 100]]],
  ['Nasi Goreng Steak', [['nasi_goreng', 250], ['ayam_katsu', 80]]],
  ['Milk Shake Vanila', [['susu', 200], ['es_krim', 80], ['sirup', 20]], ['snack'], 'd'],
  ['Milk Shake Taro', [['susu', 200], ['es_krim', 80], ['sirup', 25]], ['snack'], 'd'],
  ['Es Jeruk', 'es_jeruk', ['snack']],
  ['Lemon Tea', 'lemon_tea', ['snack']],
]);

B('Bakmi Naga', ['bakmi naga', 'naga'], [
  ['Bakmi Ayam Naga', [['mi_telur', 180], ['mie_ayam_topping', 60], ['sayur_tumis', 30], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Bakmi Ayam Pangsit Naga', [['mi_telur', 180], ['mie_ayam_topping', 60], [[200, 10, 22, 8], 40], ['kuah_kaldu', 250], ['minyak', 8]]],
  ['Bakmi Ayam Bakso Naga', [['mi_telur', 180], ['mie_ayam_topping', 60], ['bakso', 50], ['kuah_kaldu', 250], ['minyak', 8]]],
  ['Bakmi Ayam Jamur Naga', [['mi_telur', 180], ['mie_ayam_topping', 50], [[60, 3, 6, 3], 40], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Bakmi Goreng Naga', [['mi_telur', 200], ['ayam_tumis', 50], ['sayur_tumis', 30], ['minyak', 14]]],
  ['Bakmi Ayam Char Siu Naga', [['mi_telur', 180], [[250, 22, 10, 13], 60], ['sayur_tumis', 30], ['minyak', 8]]],
  ['Nasi Goreng Naga', [['nasi_goreng', 300], ['ayam_tumis', 40], ['telur_ceplok', 50]]],
  ['Kwetiau Goreng Naga', [['kwetiau', 250], ['ayam_tumis', 50], ['sayur_tumis', 30], ['minyak', 14]]],
  ['Pangsit Goreng (5 pcs)', [['pangsit_goreng', 60]], ['snack']],
  ['Pangsit Rebus (5 pcs)', [[[200, 10, 22, 8], 75], ['kuah_kaldu', 150]], ['snack']],
  ['Bakso Goreng (5 pcs)', [['bakso', 75], ['minyak', 5]], ['snack']],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Mie Ayam Grobakan', ['grobakan', 'mie ayam grobakan'], [
  ['Mie Ayam Original', [['mi_telur', 180], ['mie_ayam_topping', 50], ['sayur_tumis', 25], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Mie Ayam Bakso', [['mi_telur', 180], ['mie_ayam_topping', 50], ['bakso', 50], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Mie Ayam Pangsit Goreng', [['mi_telur', 180], ['mie_ayam_topping', 50], ['pangsit_goreng', 20], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Mie Ayam Ceker', [['mi_telur', 180], ['mie_ayam_topping', 50], [[215, 19, 0.2, 15], 50], ['kuah_kaldu', 200], ['minyak', 8]]],
  ['Mie Ayam Jumbo', [['mi_telur', 270], ['mie_ayam_topping', 70], ['sayur_tumis', 30], ['kuah_kaldu', 250], ['minyak', 10]]],
  ['Mie Ayam Komplit (bakso + pangsit + ceker)', [['mi_telur', 180], ['mie_ayam_topping', 50], ['bakso', 40], ['pangsit_goreng', 15], [[215, 19, 0.2, 15], 40], ['kuah_kaldu', 250], ['minyak', 8]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
]);

B('Bakso Boedjangan', ['boedjangan', 'bakso boedjangan', 'bakso bujangan'], [
  ['Bakso Urat Boedjangan', [['bakso', 150], ['kuah_bakso', 300], ['bihun', 40], ['bawang_goreng', 3]]],
  ['Bakso Keju', [['bakso', 140], ['keju', 20], ['kuah_bakso', 300]]],
  ['Bakso Lava (sambal)', [['bakso', 160], ['sambal', 25], ['kuah_bakso', 300]]],
  ['Mie Bakso Boedjangan', [['mi_telur', 120], ['bakso', 100], ['kuah_bakso', 300]]],
  ['Baso Aci', [[[220, 3, 40, 5], 150], ['kuah_bakso', 250], ['sambal', 15]]],
  ['Cuanki', [['bakso', 60], ['siomay', 40], ['tahu_goreng', 30], ['kuah_bakso', 300]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Bandar Djakarta', ['bandar djakarta', 'bandar jakarta', 'seafood'], [
  ['Kepiting Saus Padang (1 ekor ±400 g)', [[[97, 19, 0, 1.5], 150], ['saus_padang', 80]]],
  ['Kepiting Lada Hitam (1 ekor ±400 g)', [[[97, 19, 0, 1.5], 150], ['saus_lada', 80]]],
  ['Udang Bakar Madu (250 g)', [['udang_tumis', 200], [[90, 1, 15, 3], 40], [[304, 0.3, 82, 0], 10]]],
  ['Udang Goreng Tepung (250 g)', [['udang_goreng_tepung', 250]]],
  ['Udang Saus Telur Asin (250 g)', [['udang_goreng_tepung', 220], ['saus_salted_egg', 50]]],
  ['Cumi Goreng Tepung (250 g)', [['cumi_goreng_tepung', 250]]],
  ['Cumi Bakar (250 g)', [[[120, 18, 6, 2.5], 230], [[90, 1, 15, 3], 30]]],
  ['Ikan Kakap Bakar (500 g utuh)', [['ikan_bakar', 300], [[90, 1, 15, 3], 40]]],
  ['Ikan Gurame Asam Manis (1 ekor)', [['gurame_goreng', 300], ['saus_asam_manis', 120]]],
  ['Kerang Hijau Saus Padang', [[[86, 12, 3.7, 2.2], 150], ['saus_padang', 60]]],
  ['Kerang Dara Rebus', [[[86, 12, 3.7, 2.2], 150], ['sambal', 20]]],
  ['Cah Kangkung Seafood', [['sayur_tumis', 150], ['udang_tumis', 20], ['minyak', 5]]],
  ['Nasi Putih (1 bakul kecil)', [['nasi', 300]]],
  ['Es Kelapa Muda', [[[19, 0.7, 3.7, 0.2], 300], [[200, 3.5, 6, 18], 60], ['sirup', 20]], ['snack'], 'd'],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
]);

B('Ayam Bakar Mas Mono', ['mas mono', 'ayam bakar mas mono'], [
  ['Ayam Bakar Mas Mono (paha) + Nasi', [['nasi', 200], ['ayam_bakar', 90], [[90, 1, 15, 3], 15], ['sambal', 20], ['lalapan', 30]]],
  ['Ayam Bakar Mas Mono (dada) + Nasi', [['nasi', 200], ['ayam_bakar', 110], [[90, 1, 15, 3], 15], ['sambal', 20], ['lalapan', 30]]],
  ['Ayam Goreng Mas Mono (paha) + Nasi', [['nasi', 200], ['ayam_goreng', 90], ['sambal', 20], ['lalapan', 30]]],
  ['Ayam Bakar Mas Mono (paha) tanpa nasi', [['ayam_bakar', 90], [[90, 1, 15, 3], 15], ['sambal', 20]]],
  ['Tahu Tempe Bakar', [['tahu_goreng', 40], ['tempe_goreng', 35], [[90, 1, 15, 3], 10]]],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
  ['Es Jeruk', 'es_jeruk', ['snack']],
]);

B('Remboelan', ['remboelan', 'rembulan'], [
  ['Nasi Bakar Ayam Suwir', [['nasi', 220], ['ayam_suwir', 50], [[142, 8, 26, 1.7], 10], ['minyak', 5]]],
  ['Nasi Bakar Cumi', [['nasi', 220], [[120, 18, 6, 2.5], 50], ['minyak', 5]]],
  ['Nasi Bakar Teri', [['nasi', 220], [[300, 50, 0, 10], 20], ['minyak', 5]]],
  ['Nasi Timbel Komplit', [['nasi', 220], ['ayam_goreng', 80], ['tahu_goreng', 30], ['tempe_goreng', 25], ['sambal', 20], ['lalapan', 40], [[300, 42, 0, 14.5], 10]]],
  ['Iga Bakar Remboelan', [['iga_bakar', 150], ['sambal', 20]]],
  ['Sop Iga Remboelan', [[[260, 22, 0, 19], 120], ['kuah_sop_buntut', 300], [[87, 1.9, 20, 0.1], 40]]],
  ['Karedok', [[[60, 2.5, 8, 2], 150], ['bumbu_kacang', 40]]],
  ['Es Cendol', [[[100, 0.3, 24, 0.3], 80], [[200, 3.5, 6, 18], 60], ['gula_aren', 30]], ['snack'], 'd'],
  ['Es Teh Manis', 'es_teh_manis', ['snack']],
]);

export function items() {
  const out = [];
  for (const br of BRANDS) {
    for (const [n, spec, slot, flag] of br.menus) {
      const isDrinkKey = typeof spec === 'string';
      const parts = isDrinkKey ? DR[spec] : spec;
      const t = tot(parts);
      const drink = isDrinkKey || flag === 'd';
      out.push(mk({
        n, m: br.m, cat: br.m, v: 'merchant', s: slot ?? ['utama'], d: drink ? 1 : 0, conf: 'AI',
        kcal: t.kcal, p: t.p, c: t.c, f: t.f, sg: t.g,
        sl: drink ? `1 gelas (±${t.g} ml)` : `1 porsi (±${t.g} g)`,
        a: [...br.a], ref: `ai_decomposed: ${refOf(parts)}`,
      }));
    }
  }
  return out;
}
