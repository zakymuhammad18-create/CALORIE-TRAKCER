/**
 * F3 — Kue subuh, jajan pasar & gorengan (per buah dengan berat realistis).
 *
 * Metode: resep per buah dari bahan mentah (tepung, santan, gula, telur) + air yang tertahan setelah
 * dikukus/dipanggang (komponen 'air' = 0 kkal, hanya menambah berat), isian & topping, serta minyak
 * terserap untuk gorengan (±12–18% berat jadi; tepung celup menyerap lebih banyak dari adonan padat).
 * Ukuran: mini ≈ 0,5×, jumbo ≈ 1,6× resep reguler. Semua conf 'AI' (komposisi ditaksir dari resep umum).
 */
import { piece, scale, dedupe } from './f3-common.mjs';

const ONCOM = [187, 13, 22.6, 6]; // oncom merah (TKPI, dibulatkan)
const KETAN = [97, 2, 21, 0.2]; // ketan putih kukus (USDA glutinous rice cooked)

const MINI = [['mini', 0.5]];
const MJ = [['mini', 0.5], ['', 1], ['jumbo', 1.6]];

/**
 * K: definisi kue.
 * vars: [[sufiks, tambahanParts]] atau [[sufiks, partsPengganti, true]]
 * sizes: [[label, faktor]] (label '' = reguler)
 * pack: [jumlah, labelKemasan] menambah item "1 porsi isi N" untuk varian reguler pertama
 */
const DEFS = [
  { n: 'Kue lumpur', cat: 'Jajan Pasar', u: 'buah', base: [['kentang_rebus', 12], ['tepung_terigu', 6], ['santan_kental', 12], ['telur', 8], ['gula', 7], ['margarin', 3], ['air', 2]],
    vars: [['kentang', []], ['kismis', [['kismis', 2]]], ['kelapa muda', [['kelapa_parut', 4]]], ['keju', [['keju_cheddar', 4]]], ['pandan', []], ['cokelat', [['meses', 3]]], ['ubi ungu', [['ubi_rebus', 12], ['tepung_terigu', 6], ['santan_kental', 12], ['telur', 8], ['gula', 7], ['margarin', 3], ['air', 2]], true]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Lemper', cat: 'Jajan Pasar', u: 'buah', s: ['sarapan', 'snack'], base: [['ketan_santan', 50]],
    vars: [['ayam suwir', [['ayam_suwir', 12]]], ['ayam pedas', [['ayam_suwir', 12], ['sambal_cabai_minyak', 3]]], ['daging sapi', [['daging_sapi', 10], ['kecap_manis', 2]]], ['rendang', [['daging_sapi_rendang_mentah', 10], ['kuah_gulai', 4]]], ['ikan tongkol', [['ikan_putih', 12], ['minyak', 1]]], ['bakar ayam', [['ayam_suwir', 12], ['minyak', 1]]], ['abon sapi', [['abon', 8]]]], sizes: MJ },
  { n: 'Risoles', cat: 'Jajan Pasar', u: 'buah', s: ['snack', 'sarapan'], base: [['kulit_dadar', 18], ['tepung_roti', 6], ['minyak', 6]],
    vars: [['ragout ayam sayur', [['ragout', 30]]], ['ragout sapi', [['ragout', 22], ['daging_sapi', 8]]], ['mayo telur daging asap', [['telur', 10], ['daging_asap', 8], ['mayones', 8]]], ['mayo sosis keju', [['sosis_sapi', 12], ['mayones', 8], ['keju_olahan', 5]]], ['ayam jamur', [['ragout', 25], ['ayam_suwir', 5]]], ['ayam pedas', [['ayam_suwir', 18], ['sambal_cabai_minyak', 4], ['isi_sayur', 8]]], ['sayur kentang wortel', [['isi_sayur', 30]]], ['smoked beef keju', [['daging_asap', 12], ['keju_olahan', 8], ['mayones', 6]]], ['tuna mayo', [['tuna_mayo', 25]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Pastel', cat: 'Jajan Pasar', u: 'buah', s: ['snack', 'sarapan'], base: [['kulit_pastel', 30], ['minyak', 4], ['isi_sayur', 18]],
    vars: [['isi ayam', [['ayam_suwir', 10]]], ['isi daging sapi', [['daging_sapi', 10]]], ['isi telur puyuh', [['telur_puyuh', 10]]], ['isi tuna', [['ikan_putih', 10], ['minyak', 1]]], ['isi abon', [['abon', 6]]], ['isi ayam telur', [['ayam_suwir', 8], ['telur', 8]]]], sizes: [['mini', 0.5], ['', 1], ['jumbo', 1.6]] },
  { n: 'Lumpia goreng', cat: 'Jajan Pasar', u: 'buah', s: ['snack'], base: [['kulit_lumpia', 12], ['minyak', 7]],
    vars: [['rebung ayam', [['sayur_daun', 25], ['ayam_suwir', 8], ['telur', 5]]], ['rebung udang', [['sayur_daun', 25], ['udang', 8], ['telur', 5]]], ['sayur', [['isi_sayur', 35]]], ['ayam sayur', [['isi_sayur', 25], ['ayam_suwir', 10]]], ['udang', [['udang', 20], ['isi_sayur', 12]]], ['pisang cokelat', [['pisang', 30], ['meses', 5]]], ['pisang keju', [['pisang', 30], ['keju_olahan', 6], ['skm', 4]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Lumpia basah', cat: 'Jajan Pasar', u: 'buah', s: ['snack'], base: [['kulit_lumpia', 15], ['tauge', 25], ['wortel', 10], ['telur', 10], ['minyak', 3], ['gula_aren', 6], ['kecap_manis', 4], ['air', 10]],
    vars: [['Bandung', []], ['bengkuang telur', [['kol', 15]]], ['ayam', [['ayam_suwir', 12]]], ['udang', [['udang', 12]]]] },
  { n: 'Arem-arem', cat: 'Jajan Pasar', u: 'buah', s: ['sarapan', 'snack'], base: [['nasi_uduk', 90]],
    vars: [['isi sayur kentang wortel', [['isi_sayur', 20]]], ['isi ayam', [['ayam_suwir', 15], ['isi_sayur', 8]]], ['isi daging sapi', [['daging_sapi', 12], ['isi_sayur', 8]]], ['isi oncom', [[ONCOM, 15], ['minyak', 2]]], ['isi tempe kecap', [['tempe', 15], ['kecap_manis', 3], ['minyak', 2]]], ['isi teri', [['ikan_putih', 8], ['minyak', 2], ['sambal_cabai_minyak', 3]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Nagasari', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 10], ['tepung_tapioka', 2], ['santan_encer', 25], ['gula', 6], ['air', 10]],
    vars: [['pisang raja', [['pisang_raja', 15]]], ['nangka', [['nangka', 15]]], ['pandan pisang', [['pisang_raja', 15]]], ['ubi', [['ubi_rebus', 15]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue talam', cat: 'Jajan Pasar', u: 'potong', base: [['tepung_beras', 8], ['tepung_tapioka', 4], ['santan_kental', 12], ['air', 18]],
    vars: [['gula merah', [['gula_aren', 9]]], ['pandan', [['gula', 8]]], ['ubi', [['gula', 6], ['ubi_rebus', 15]]], ['singkong', [['gula', 6], ['singkong_rebus', 15]]], ['talas', [['gula', 6], ['talas', 15]]], ['ebi gurih', [['udang', 3], ['bawang_goreng', 1]]], ['kopi', [['gula_aren', 9]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue lapis', cat: 'Jajan Pasar', u: 'potong', base: [['tepung_beras', 6], ['tepung_tapioka', 6], ['santan_kental', 12], ['gula', 9], ['air', 17]],
    vars: [['pandan', []], ['merah putih', []], ['cokelat', [['meses', 2]]], ['sagu', [['tepung_tapioka', 3]]], ['pepe Betawi', []], ['ubi ungu', [['ubi_rebus', 10]]]], sizes: [['', 1], ['besar', 1.5]] },
  { n: 'Dadar gulung', cat: 'Jajan Pasar', u: 'buah', base: [['kulit_dadar', 25]],
    vars: [['unti kelapa gula merah', [['unti', 20]]], ['cokelat', [['meses', 8], ['kelapa_parut', 6]]], ['nangka', [['unti', 15], ['nangka', 8]]], ['pisang', [['pisang', 20], ['gula', 3]]], ['keju', [['keju_olahan', 8], ['skm', 6]]], ['srikaya', [['srikaya', 20]]], ['durian', [['durian', 15], ['gula', 3]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Klepon', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 7], ['air', 6], ['gula_aren', 3], ['kelapa_parut', 3]], pack: [5, 'porsi'],
    vars: [['pandan', []], ['ubi ungu', [['ubi_rebus', 4]]], ['labu kuning', [[[26, 1, 6.5, 0.1], 4]]], ['cokelat', [['meses', 1]]]] },
  { n: 'Onde-onde', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 12], ['gula', 3], ['wijen', 2], ['minyak', 5], ['air', 8]],
    vars: [['kacang hijau', [['pasta_khijau', 12]]], ['kacang merah', [['pasta_kmerah', 12]]], ['cokelat', [['coklat_isi', 10]]], ['ubi', [['ubi_rebus', 10], ['gula', 3]]], ['kacang hijau pandan', [['pasta_khijau', 12]]], ['keju', [['keju_olahan', 6], ['gula', 2]]]], sizes: MJ },
  { n: 'Getuk', cat: 'Jajan Pasar', u: 'potong', base: [['singkong_rebus', 50], ['kelapa_parut', 6], ['margarin', 1]],
    vars: [['gula pasir', [['gula', 8]]], ['gula merah', [['gula_aren', 9]]], ['ubi', [['ubi_rebus', 50], ['gula', 6], ['kelapa_parut', 6]], true], ['keju', [['gula', 6], ['keju_olahan', 6]]], ['cokelat', [['gula', 6], ['meses', 4]]]] },
  { n: 'Cenil', cat: 'Jajan Pasar', u: 'porsi', base: [['tepung_tapioka', 15], ['air', 15], ['gula', 2], ['kelapa_parut', 6]],
    vars: [['gula merah cair', [['gula_aren', 6]]], ['taburan gula pasir', [['gula', 4]]]] },
  { n: 'Lupis', cat: 'Jajan Pasar', u: 'porsi', base: [[KETAN, 60], ['kelapa_parut', 8]],
    vars: [['kinca gula merah', [['gula_aren', 12], ['air', 6]]], ['kinca gula merah durian', [['gula_aren', 12], ['durian', 6]]]], sizes: [['', 1], ['besar', 1.5]] },
  { n: 'Serabi', cat: 'Jajan Pasar', u: 'buah', s: ['sarapan', 'snack'], base: [['tepung_beras', 15], ['santan_kental', 15], ['gula', 3], ['air', 12]],
    vars: [['kinca durian', [['gula_aren', 10], ['santan_encer', 15], ['durian', 8]]], ['kuah kinca pandan', [['gula_aren', 10], ['santan_encer', 15]]], ['Solo cokelat', [['meses', 6]]], ['Solo nangka', [['nangka', 10]]], ['Solo pisang', [['pisang', 12]]], ['Solo keju', [['keju_olahan', 8]]], ['Solo pandan', []], ['Solo cokelat keju', [['meses', 4], ['keju_olahan', 6]]], ['telur', [['telur', 25]]], ['oncom pedas', [[ONCOM, 15], ['minyak', 2]]], ['sosis keju', [['sosis_ayam', 15], ['keju_olahan', 6]]]] },
  { n: 'Apem', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 15], ['tape_singkong', 8], ['santan_encer', 12], ['air', 10]],
    vars: [['putih', [['gula', 7]]], ['pandan', [['gula', 7]]], ['gula merah', [['gula_aren', 8]]], ['kukus kelapa', [['gula', 7], ['kelapa_parut', 4]]]] },
  { n: 'Kue cucur', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 15], ['tepung_terigu', 3], ['minyak', 7], ['air', 5]],
    vars: [['gula merah', [['gula_aren', 12]]], ['pandan', [['gula', 12]]], ['durian', [['gula_aren', 10], ['durian', 5]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Putu ayu', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 8], ['gula', 7], ['telur', 7], ['santan_kental', 6], ['kelapa_parut', 5], ['air', 2]],
    vars: [['cokelat', [['meses', 2]]], ['keju', [['keju_olahan', 3]]], ['ubi ungu', [['ubi_rebus', 5]]], ['gula merah', []]] },
  { n: 'Bika ambon', cat: 'Jajan Pasar', u: 'potong', base: [['tepung_tapioka', 12], ['gula', 12], ['telur', 12], ['santan_kental', 20], ['air', 4]],
    vars: [['original pandan', []], ['keju', [['keju_cheddar', 5]]], ['durian', [['durian', 8]]], ['cokelat', [['meses', 4]]], ['gula merah', []]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue mangkok', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 12], ['tepung_terigu', 5], ['gula', 9], ['tape_singkong', 5], ['air', 15]],
    vars: [['merah', [['kelapa_parut', 3]]], ['pandan', [['kelapa_parut', 3]]], ['gula merah', [['gula_aren', 2], ['kelapa_parut', 3]]], ['cokelat', [['meses', 2]]], ['ubi ungu', [['ubi_rebus', 8]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue pukis', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 12], ['telur', 8], ['gula', 7], ['santan_kental', 8], ['margarin', 1], ['air', 2]], pack: [6, 'bungkus'],
    vars: [['meses', [['meses', 3]]], ['keju', [['keju_olahan', 4]]], ['cokelat keju', [['meses', 2], ['keju_olahan', 3]]], ['kacang', [['kacang_tanah', 3]]], ['pandan', []], ['green tea', [['coating_putih', 2]]], ['setengah matang', [['vla', 6]]]] },
  { n: 'Bolu kukus', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 18], ['gula', 12], ['telur', 8], ['air', 6]],
    vars: [['pandan mekar', []], ['cokelat mekar', [['cokelat_bubuk', 1]]], ['gula merah', [['gula_aren', 2]]], ['pelangi', []], ['ketan hitam', [['tepung_ketan', 3]]], ['ubi ungu', [['ubi_rebus', 8]]], ['keju', [['keju_olahan', 4]]], ['pisang', [['pisang', 10]]], ['tape', [['tape_singkong', 8]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue ku', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 12], ['air', 8], ['minyak', 1]],
    vars: [['kacang hijau', [['pasta_khijau', 12]]], ['kacang merah', [['pasta_kmerah', 12]]], ['kelapa', [['unti', 12]]], ['ubi kacang hijau', [['ubi_rebus', 6], ['pasta_khijau', 10]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Wajik', cat: 'Jajan Pasar', u: 'potong', base: [['ketan_santan', 25], ['santan_kental', 3]],
    vars: [['gula merah', [['gula_aren', 12]]], ['pandan', [['gula', 12]]], ['nangka', [['gula_aren', 10], ['nangka', 5]]], ['kletik', [['gula_aren', 14]]]] },
  { n: 'Jongkong', cat: 'Jajan Pasar', u: 'porsi', base: [['tepung_beras', 8], ['tepung_tapioka', 4], ['santan_encer', 30], ['gula_aren', 10], ['air', 10]],
    vars: [['gula merah', []], ['pandan', []], ['durian', [['durian', 10]]]] },
  { n: 'Kue pancong', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 15], ['kelapa_parut', 15], ['santan_kental', 12], ['air', 4]], pack: [4, 'porsi'],
    vars: [['taburan gula', [['gula', 4]]], ['setengah matang', [['gula', 4], ['air', 4]]], ['keju', [['gula', 2], ['keju_olahan', 6]]], ['cokelat', [['gula', 2], ['meses', 5]]], ['lumer cokelat keju', [['meses', 4], ['keju_olahan', 5], ['skm', 4]]]] },
  { n: 'Kue rangi', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_tapioka', 15], ['kelapa_parut', 15], ['air', 4]], pack: [4, 'porsi'],
    vars: [['saus gula merah', [['gula_aren', 8]]], ['saus nangka', [['gula_aren', 7], ['nangka', 4]]], ['saus durian', [['gula_aren', 7], ['durian', 4]]]] },
  { n: 'Kue ape', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 10], ['gula', 5], ['telur', 3], ['santan_encer', 6], ['air', 4]],
    vars: [['pandan', []], ['cokelat', [['meses', 1]]], ['kelapa', [['kelapa_parut', 3]]]] },
  { n: 'Kue cubit', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 6], ['telur', 3], ['gula', 3], ['susu_full', 3], ['margarin', 0.5]], pack: [10, 'porsi'],
    vars: [['original', []], ['setengah matang', [['air', 2]]], ['meses', [['meses', 2]]], ['keju', [['keju_olahan', 2]]], ['green tea', [['coating_putih', 1.5]]], ['red velvet', [['cc_frosting', 2]]], ['ovomaltine', [['ovomaltine', 2]]]] },
  { n: 'Kue leker', cat: 'Jajan Pasar', u: 'buah', base: [['kulit_dadar', 20], ['margarin', 2]],
    vars: [['pisang cokelat', [['pisang', 15], ['meses', 5]]], ['pisang keju', [['pisang', 15], ['keju_olahan', 5], ['skm', 4]]], ['cokelat keju', [['meses', 5], ['keju_olahan', 5]]], ['meses', [['meses', 6]]], ['telur sosis (gurih)', [['telur', 15], ['sosis_ayam', 10]]], ['kornet keju', [['kornet', 12], ['keju_olahan', 5]]]] },
  { n: 'Combro', cat: 'Gorengan', u: 'buah', s: ['snack', 'sarapan'], base: [['singkong_rebus', 45], ['kelapa_parut', 4], [ONCOM, 10], ['minyak', 7], ['sambal_cabai_minyak', 2]],
    vars: [['oncom pedas', []], ['isi tempe', [['tempe', 5]]]], sizes: [['mini', 0.5]] },
  { n: 'Misro', cat: 'Gorengan', u: 'buah', base: [['singkong_rebus', 40], ['kelapa_parut', 4], ['gula_aren', 8], ['minyak', 7]], vars: [['gula merah', []]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Cireng', cat: 'Gorengan', u: 'buah', base: [['tepung_tapioka', 22], ['tepung_terigu', 3], ['air', 12], ['minyak', 8]],
    vars: [['isi ayam pedas', [['ayam_suwir', 8], ['sambal_cabai_minyak', 2]]], ['isi keju', [['keju_mozza', 6]]], ['isi sosis', [['sosis_ayam', 8]]], ['isi bakso', [['bakso_sapi', 8]]], ['isi oncom', [[ONCOM, 8]]], ['salju', [['bawang_goreng', 0.5]]], ['crispy bumbu balado', [['saus_sambal', 4]]], ['isi kornet', [['kornet', 8]]]] },
  { n: 'Bala-bala', cat: 'Gorengan', u: 'buah', base: [['tepung_terigu', 15], ['kol', 20], ['wortel', 8], ['tauge', 5], ['minyak', 9], ['air', 6]],
    vars: [['sayur', []], ['jagung', [['jagung_rebus', 10]]], ['udang rebon', [['udang', 4]]], ['pedas cabai rawit', [['saus_sambal', 2]]]], sizes: [['', 1], ['jumbo', 1.6]] },
  { n: 'Tahu isi', cat: 'Gorengan', u: 'buah', s: ['snack', 'utama'], base: [['tahu', 40], ['tepung_terigu', 6], ['minyak', 7], ['air', 3]],
    vars: [['ayam sayur', [['isi_sayur', 12], ['ayam_suwir', 5]]], ['daging', [['isi_sayur', 12], ['daging_sapi', 5]]], ['aci Tegal', [['tepung_tapioka', 8], ['air', 4]]], ['bakso', [['bakso_sapi', 12]]], ['pedas', [['isi_sayur', 15], ['sambal_cabai_minyak', 3]]], ['jamur', [['isi_sayur', 10], ['sayur_daun', 5]]]], sizes: [['', 1], ['jumbo', 1.5]] },
  { n: 'Tahu goreng', cat: 'Gorengan', u: 'buah', s: ['snack', 'utama'], base: [['tahu', 40], ['minyak', 4]],
    vars: [['tepung crispy', [['tepung_terigu', 8], ['minyak', 4]]], ['Sumedang', [['minyak', 1]]], ['bulat', [['tahu', -25], ['tepung_tapioka', 3]]], ['pong', [['minyak', 1]]], ['walik', [['tepung_tapioka', 6], ['minyak', 3], ['air', 4]]], ['bacem', [['gula_aren', 5], ['kecap_manis', 3]]]] },
  { n: 'Tempe goreng', cat: 'Gorengan', u: 'potong', s: ['snack', 'utama'], base: [['tempe', 35], ['minyak', 5]],
    vars: [['tepung', [['tepung_terigu', 8], ['minyak', 4], ['air', 4]]], ['kering kecap', [['gula_aren', 4], ['kecap_manis', 3], ['minyak', 2]]], ['bacem', [['gula_aren', 5], ['kecap_manis', 3]]], ['mendoan tebal', [['tepung_terigu', 12], ['minyak', 5], ['air', 6]]], ['mendoan setengah matang', [['tepung_terigu', 12], ['minyak', 3], ['air', 8]]]] },
  { n: 'Pisang goreng', cat: 'Gorengan', u: 'buah', base: [['pisang', 70], ['tepung_terigu', 12], ['minyak', 9], ['gula', 2], ['air', 5]],
    vars: [['keju meses', [['keju_olahan', 8], ['meses', 6], ['skm', 6]]], ['cokelat keju', [['coklat_isi', 8], ['keju_olahan', 8]]], ['gula aren', [['gula_aren', 8]]], ['tepung roti crispy', [['tepung_roti', 6], ['minyak', 3]]], ['srikaya', [['srikaya', 15]]], ['Pontianak (kipas) keju', [['keju_olahan', 8], ['skm', 6]]], ['tanduk', [['pisang', 30], ['minyak', 2]]], ['sambal roa (Manado)', [['sambal_cabai_minyak', 10]]]] },
  { n: 'Ubi goreng', cat: 'Gorengan', u: 'potong', base: [['ubi_rebus', 60], ['tepung_terigu', 6], ['minyak', 8], ['air', 3]],
    vars: [['ungu', []], ['Cilembu', [['gula', 2]]], ['tepung crispy', [['tepung_terigu', 4], ['minyak', 2]]]] },
  { n: 'Singkong goreng', cat: 'Gorengan', u: 'potong', base: [['singkong_rebus', 60], ['minyak', 7]],
    vars: [['merekah', []], ['keju', [['keju_olahan', 8]]], ['bumbu bawang', [['bawang_goreng', 1]]], ['balado', [['saus_sambal', 5], ['minyak', 2]]]] },
  { n: 'Sosis solo', cat: 'Jajan Pasar', u: 'buah', s: ['snack', 'sarapan'], base: [['kulit_dadar', 15]],
    vars: [['sapi goreng', [['daging_sapi', 15], ['minyak', 4]]], ['sapi basah', [['daging_sapi', 15]]], ['ayam pedas', [['ayam_suwir', 15], ['sambal_cabai_minyak', 3], ['minyak', 4]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kroket kentang', cat: 'Jajan Pasar', u: 'buah', s: ['snack'], base: [['kentang_rebus', 40], ['tepung_roti', 6], ['minyak', 6], ['telur', 3]],
    vars: [['ragout ayam', [['ragout', 15]]], ['daging sapi', [['daging_sapi', 8], ['isi_sayur', 6]]], ['sayur', [['isi_sayur', 15]]], ['smoked beef keju', [['daging_asap', 8], ['keju_mozza', 6]]]], sizes: [['mini', 0.5], ['', 1]] },
  { n: 'Kue bugis', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 15], ['air', 10], ['santan_kental', 5], ['unti', 10]],
    vars: [['pandan', []], ['kacang hijau', [['unti', -6], ['pasta_khijau', 8]]]] },
  { n: 'Semar mendem', cat: 'Jajan Pasar', u: 'buah', s: ['snack', 'sarapan'], base: [['ketan_santan', 40], ['kulit_dadar', 12]],
    vars: [['ayam', [['ayam_suwir', 10]]], ['abon', [['abon', 6]]], ['daging', [['daging_sapi', 10]]]] },
  { n: 'Bakpao', cat: 'Jajan Pasar', u: 'buah', s: ['snack', 'sarapan'], base: [['roti_manis', 45], ['air', 10]],
    vars: [['isi ayam', [['ayam_suwir', 20], ['kecap_manis', 3]]], ['isi kacang hijau', [['pasta_khijau', 25]]], ['kacang merah', [['pasta_kmerah', 25]]], ['cokelat', [['coklat_isi', 20]]], ['telur asin custard', [['custard', 22], ['telur', 5]]], ['daging sapi', [['daging_sapi', 18], ['kecap_manis', 3]]], ['srikaya', [['srikaya', 22]]], ['keju', [['krim_keju', 20]]]], sizes: [['mini', 0.5], ['', 1], ['jumbo', 1.6]] },
  { n: 'Cakwe', cat: 'Gorengan', u: 'potong', base: [['tepung_terigu', 25], ['minyak', 10], ['air', 10]],
    vars: [['polos', []], ['saus asam manis', [['saus_sambal', 15]]], ['isi udang', [['udang', 10]]]] },
  { n: 'Odading', cat: 'Gorengan', u: 'buah', base: [['donat', 60], ['wijen', 2]],
    vars: [['original', [['gula', 3]]], ['cokelat', [['meses', 6], ['margarin', 3]]], ['keju', [['keju_olahan', 8], ['margarin', 3]]], ['gula aren', [['gula_aren', 5]]]] },
  { n: 'Gemblong', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 15], ['kelapa_parut', 5], ['air', 8], ['minyak', 4], ['gula_aren', 7]], vars: [['gula merah', []], ['gula pasir', [['gula_aren', -7], ['gula', 7]]]] },
  { n: 'Ongol-ongol', cat: 'Jajan Pasar', u: 'potong', base: [['tepung_tapioka', 12], ['gula_aren', 8], ['air', 20], ['kelapa_parut', 6]], vars: [['gula merah', []], ['pandan', [['gula_aren', -8], ['gula', 8]]]] },
  { n: 'Kue awug', cat: 'Jajan Pasar', u: 'potong', base: [['tepung_beras', 20], ['gula_aren', 10], ['kelapa_parut', 8], ['air', 15]], vars: [['gula merah', []], ['pandan', []]] },
  { n: 'Kue mendut', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_ketan', 14], ['air', 10], ['unti', 12], ['santan_kental', 8]], vars: [['unti kelapa', []], ['pandan', []]] },
  { n: 'Kue clorot', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 10], ['gula_aren', 10], ['santan_encer', 20], ['air', 5]], vars: [['gula merah', []], ['pandan', [['gula_aren', -10], ['gula', 10]]]] },
  { n: 'Tape goreng (rondo royal)', cat: 'Gorengan', u: 'buah', base: [['tape_singkong', 40], ['tepung_terigu', 8], ['minyak', 7], ['air', 4]], vars: [['original', []], ['keju', [['keju_olahan', 6]]], ['cokelat', [['meses', 5]]]] },
  { n: 'Barongko', cat: 'Jajan Pasar', u: 'buah', base: [['pisang', 60], ['telur', 15], ['santan_kental', 15], ['gula', 8]], vars: [['pisang', []], ['pandan', []]] },
  { n: 'Lemang', cat: 'Jajan Pasar', u: 'potong', base: [['ketan_santan', 80]], vars: [['polos', []], ['tapai ketan', [['tape_singkong', 20]]], ['srikaya', [['srikaya', 20]]]] },
  { n: 'Bacang', cat: 'Jajan Pasar', u: 'buah', s: ['utama', 'snack'], base: [['ketan_santan', 110], ['minyak', 3]], vars: [['ayam', [['ayam_suwir', 25], ['kecap_manis', 4]]], ['daging sapi', [['daging_sapi', 25], ['kecap_manis', 4]]], ['kacang tanah', [['kacang_tanah', 12], ['ayam_suwir', 10]]]] },
  { n: 'Kue putu', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 12], ['air', 6], ['gula_aren', 5], ['kelapa_parut', 5]], pack: [5, 'porsi'], vars: [['bambu gula merah', []], ['piring', [['tepung_beras', 6], ['gula_aren', 3]]], ['pandan keju', [['keju_olahan', 3]]]] },
  { n: 'Kue tolpit', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 10], ['santan_kental', 10], ['gula_aren', 8], ['air', 8]], vars: [['gula merah', []]] },
  { n: 'Gandos', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_beras', 10], ['kelapa_parut', 10], ['santan_encer', 8], ['gula', 3]], vars: [['kelapa', []], ['keju', [['keju_olahan', 4]]]] },
  { n: 'Kue gandasturi', cat: 'Jajan Pasar', u: 'buah', base: [['pasta_khijau', 20], ['tepung_terigu', 6], ['minyak', 6], ['air', 4]], vars: [['kacang hijau', []]] },
  { n: 'Kue untir-untir', cat: 'Jajan Pasar', u: 'buah', base: [['tepung_terigu', 10], ['gula', 2], ['minyak', 4], ['telur', 2]], pack: [5, 'porsi'], vars: [['manis', []]] },
  { n: 'Kue moho', cat: 'Jajan Pasar', u: 'buah', base: [['roti_manis', 40], ['air', 5], ['wijen', 1]], vars: [['polos', []], ['gula merah', [['gula_aren', 4]]]] },
];

function build(def) {
  const out = [];
  const sizes = def.sizes ?? [['', 1]];
  const slots = def.s ?? ['snack'];
  const fried = def.cat === 'Gorengan';
  for (const [suf, add, replace] of def.vars) {
    const parts0 = (replace ? add : [...def.base, ...add]).filter(([, g]) => g !== 0);
    // gabungkan bahan yang sama (mendukung koreksi negatif mis. tahu bulat)
    const merged = new Map();
    for (const [k, g] of parts0) { const kk = typeof k === 'string' ? k : JSON.stringify(k); merged.set(kk, [k, (merged.get(kk)?.[1] ?? 0) + g]); }
    const parts = [...merged.values()].filter(([, g]) => g > 0);
    for (const [sz, f] of sizes) {
      const p = scale(parts, f);
      const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
      const name = `${def.n}${suf ? ' ' + suf : ''}${sz ? ` (${sz})` : ''}`;
      out.push(piece({ n: name, cat: def.cat, v: 'kakilima', s: slots, a: def.a ?? [def.n.toLowerCase(), 'jajan pasar', fried ? 'gorengan' : 'kue basah'], sl: `1 ${def.u} (±${g} g)` }, p));
      if (def.pack && f === 1) {
        const [cnt, lab] = def.pack;
        const pp = scale(parts, cnt);
        const gg = Math.round(pp.reduce((s, [, x]) => s + x, 0));
        out.push(piece({ n: `${def.n}${suf ? ' ' + suf : ''} (1 ${lab} isi ${cnt})`, cat: def.cat, v: 'kakilima', s: slots, a: [def.n.toLowerCase(), 'jajan pasar'], sl: `1 ${lab} isi ${cnt} (±${gg} g)` }, pp));
      }
    }
  }
  return out;
}

export function items() {
  return dedupe(DEFS.flatMap(build));
}
