/**
 * F4 — Warung & kaki lima lanjutan: warmindo (mi instan masak warung), ayam goreng/bakar warung,
 * iga/sop/buntut, nasi bakar, nasi goreng daerah, gorengan per ukuran, burjo, nasi tutug oncom,
 * baso aci & cuanki. Dekomposisi komponen (lihat f4-base.mjs).
 * Mi instan: 1 bungkus matang ±160 g (mi 75–85 g kering + bumbu & minyak bumbu), double = 2 bungkus.
 */
import { gen, dedupe, K } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'kakilima', cat: 'Warung', ...o }));

// ---------- warmindo ----------
const rasa = [['goreng', [['mi_instan_matang', 160], ['minyak', 4], ['kecap_manis', 6]]], ['goreng pedas', [['mi_instan_matang', 160], ['minyak', 4], ['sambal_cabai_minyak', 8]]], ['rebus ayam bawang', [['mi_instan_matang', 160], ['kuah_bening', 300]]], ['rebus soto', [['mi_instan_matang', 160], ['kuah_bening', 300]]], ['rebus kari ayam', [['mi_instan_matang', 160], ['kuah_bening', 280], ['santan_kental', 5]]], ['nyemek (dok-dok)', [['mi_instan_matang', 160], ['kuah_bening', 120], ['kecap_manis', 6], ['sayur_daun', 20]]]];
const dbl = [['', []], ['double', (p) => p.filter(([i]) => i === 'mi_instan_matang').map(([i, g]) => [i, g])]];
const wtop = [['', []], ['+ telur ceplok', [['telur_ceplok', 55]]], ['+ telur rebus', [['telur', 55]]], ['+ telur dadar', [['telur_dadar', 55]]], ['+ telur + kornet', [['telur_dadar', 55], ['kornet_sapi', 30]]], ['+ telur + sosis', [['telur_dadar', 55], ['sosis_ayam', 30]]], ['+ telur + keju', [['telur_dadar', 55], ['keju_olahan', 15]]], ['+ telur + sawi + cabai', [['telur', 55], ['sayur_daun', 30]]]];
R({ n: 'Warmindo: Indomie', a: ['warmindo', 'burjo', 'indomie warung', 'mie instan', 'mi instan'], unit: 'porsi', base: [], dims: [rasa, dbl, wtop, [['', []], ['+ nasi', [['nasi', 150]]]]], note: 'mi instan dimasak warung' });
const wnasi = [['telur dadar', [['telur_dadar', 70]]], ['telur ceplok', [['telur_ceplok', 55]]], ['orak-arik', [['telur_dadar', 70], ['sayur_mentah', 20]]], ['kornet telur', [['kornet_sapi', 40], ['telur_dadar', 55]]], ['sarden', [[[190, 18, 4, 11], 80]]], ['ayam geprek', [['ayam_goreng_tepung', 110], ['sambal_bawang', 20]]], ['ayam penyet', [['ayam_goreng', 100], ['sambal_terasi', 20]]], ['sosis telur', [['sosis_ayam', 40], ['telur_dadar', 55]]], ['tempe orek', [['tempe_bacem', 60]]], ['ayam katsu', [['ayam_goreng_tepung', 110], ['saus_tomat', 15]]]];
R({ n: 'Warmindo: nasi', a: ['warmindo', 'burjo', 'nasi telur'], base: [['nasi', 180], ['saus_sambal', 8]], dims: [wnasi] });
R({ n: 'Warmindo: magelangan', a: ['warmindo', 'magelangan'], unit: 'piring', base: [['nasi_goreng_polos', 160], ['mi_instan_matang', 80], ['sayur_daun', 20]], dims: [[['', []], ['+ telur', [['telur_dadar', 55]]], ['+ telur + kornet', [['telur_dadar', 55], ['kornet_sapi', 30]]]]] });

// ---------- ayam goreng / bakar warung ----------
const gaya = [['goreng kalasan', 'ayam_goreng', [['gula_aren', 4]]], ['goreng kremes', 'ayam_goreng', [[[500, 5, 40, 36], 20]]], ['goreng lengkuas', 'ayam_goreng', [[[350, 2, 20, 29], 15]]], ['goreng serundeng', 'ayam_goreng', [['serundeng', 15]]], ['bakar kecap', 'ayam_bakar', [['kecap_manis', 8]]], ['bakar madu', 'ayam_bakar', [['madu', 10]]], ['bakar bacem', 'ayam_bakar', [['gula_aren', 6]]], ['goreng bacem', 'ayam_goreng', [['gula_aren', 6]]]];
const bagian = [['paha atas', 110], ['paha bawah', 80], ['dada', 120], ['sayap', 60]];
for (const [g, v, extra] of gaya) {
  R({ n: `Ayam ${g}`, a: ['ayam goreng', 'ayam bakar', 'warung'], base: extra, dims: [bagian.map(([b, w]) => [`(${b})`, [[v, w]]]), [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi + lalapan & sambal', [['nasi', 150], ['sayur_mentah', 40], ['sambal_terasi', 20]]]]] });
}
R({ n: 'Ayam kampung goreng', a: ['ayam kampung', 'warung'], base: [], dims: [[['(1/4 ekor)', [['ayam_goreng', 150]]], ['(1/2 ekor)', [['ayam_goreng', 300]]], ['(1 ekor)', [['ayam_goreng', 600]]]], [['', []], ['+ nasi + lalapan & sambal', [['nasi', 150], ['sayur_mentah', 40], ['sambal_terasi', 20]]]]] });

// ---------- iga, buntut, sop ----------
const iga = [['bakar kecap', [['iga_sapi', 160], ['kecap_manis', 20]]], ['bakar madu', [['iga_sapi', 160], ['madu', 15]]], ['penyet', [['iga_sapi', 160], ['minyak', 8], ['sambal_terasi', 25]]], ['sop', [['iga_sapi', 160], ['kuah_kaldu_sapi', 300], ['wortel', 30], ['kentang_rebus', 40]]], ['bakar sambal matah', [['iga_sapi', 160], ['sambal_matah', 25]]], ['konro bakar', [['iga_sapi', 160], ['kecap_manis', 15], ['bumbu_kacang_encer', 30]]]];
R({ n: 'Iga sapi', a: ['iga', 'iga bakar', 'sop iga'], base: [], dims: [iga, K.nasi] });
R({ n: 'Sop buntut', a: ['buntut', 'sop buntut'], base: [], dims: [[['kuah', [['buntut', 150], ['kuah_kaldu_sapi', 300], ['wortel', 30], ['kentang_rebus', 40]]], ['goreng', [['buntut', 150], ['minyak', 10], ['kuah_kaldu_sapi', 250], ['wortel', 30], ['kentang_rebus', 40]]], ['bakar', [['buntut', 150], ['kecap_manis', 15], ['kuah_kaldu_sapi', 250], ['wortel', 30], ['kentang_rebus', 40]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi + emping', [['nasi', 150], ['emping', 15]]]]] });
R({ n: 'Sop daging sapi warung', a: ['sop daging'], base: [['sapi_rebus', 70], ['kuah_kaldu_sapi', 300], ['wortel', 30], ['kentang_rebus', 40]], dims: [K.nasi] });
R({ n: 'Sop ayam kampung warung', a: ['sop ayam'], base: [['ayam_kampung', 80], ['kuah_bening', 300], ['wortel', 30], ['kentang_rebus', 40], ['kol', 20]], dims: [K.nasi] });
R({ n: 'Sop kambing warung', a: ['sop kambing'], base: [['kambing_gulai', 80], ['kuah_kaldu_sapi', 300], ['tomat', 20]], dims: [[['bening', []], ['santan', [['santan_kental', 25]]]], K.nasi] });
R({ n: 'Sop kikil', a: ['sop kaki sapi', 'sop kikil'], base: [['kikil', 100], ['kuah_kaldu_sapi', 300], ['tomat', 20]], dims: [[['bening', []], ['susu/santan', [['santan_kental', 25]]]], K.nasi] });

// ---------- nasi bakar ----------
const nb = [['ayam suwir', [['ayam_suwir', 50]]], ['cumi', [['cumi_goreng', 50]]], ['teri', [['teri_goreng', 20]]], ['tongkol', [['ikan_tongkol', 50]]], ['jamur', [[[30, 3, 5, 0.3], 50]]], ['ati ampela', [['ati_ampela', 50]]], ['sapi', [['sapi_goreng_suwir', 45]]], ['ayam kemangi', [['ayam_suwir', 50], ['sayur_daun', 10]]], ['peda', [[[230, 35, 0, 10], 30]]]];
R({ n: 'Nasi bakar', a: ['nasi bakar'], base: [['nasi_uduk', 200], ['sambal_cabai_minyak', 10], ['minyak', 3]], dims: [nb, [['', []], ['+ tahu tempe', [['tahu_goreng', 30], ['tempe_goreng', 30]]]]] });

// ---------- nasi goreng daerah ----------
const ngd = [['Aceh', [['kuah_kari', 20], ['sapi_rebus', 40]]], ['Medan', [['udang', 25], ['ayam_suwir', 25]]], ['mawut Malang', [['mi_kuning_basah', 80], ['ayam_suwir', 25]]], ['jancuk (pedas) Surabaya', [['sambal_cabai_minyak', 20], ['ayam_suwir', 30]]], ['Padang (merah)', [['sambal_cabai_minyak', 15], ['sapi_rebus', 30]]], ['Solo (putih)', [['ayam_suwir', 40], ['kol', 20]]], ['Bandung (kencur)', [['ayam_suwir', 30], ['sayur_daun', 10]]], ['Betawi kambing', [['kambing_gulai', 60], ['minyak', 4]]], ['Pattaya', [['ayam_suwir', 30], ['telur_dadar', 40], ['saus_tomat', 15]]], ['petai Lampung', [['pete', 25], ['teri_goreng', 10]]], ['cakalang Manado', [['cakalang_fufu', 40]]]];
R({ n: 'Nasi goreng', a: ['nasi goreng', 'nasgor'], cat: 'Nasi goreng', unit: 'piring', base: [['nasi', 220], ['minyak', 12], ['kecap_manis', 8], ['kerupuk', 5], ['acar', 15]], dims: [ngd, [['', []], ['+ telur ceplok', [['telur_ceplok', 55]]]]] });

// ---------- gorengan per ukuran ----------
const gor = [['bakwan sayur', [[260, 5, 30, 13]], 1], ['tahu isi', [[230, 7, 20, 13.5]], 1], ['tempe mendoan', [[280, 13, 22, 16]], 1], ['pisang goreng', [[250, 2, 38, 10]], 1], ['ubi goreng', [[230, 1.5, 33, 10]], 1], ['singkong goreng', [[290, 1.5, 42, 13]], 1], ['risol sayur', [[250, 5, 30, 12]], 1], ['tahu goreng tepung', [[240, 9, 15, 16]], 1], ['tempe goreng tepung', [[310, 15, 20, 19]], 1], ['bala-bala', [[260, 5, 30, 13]], 1], ['gehu', [[230, 7, 20, 13.5]], 1], ['combro', [[260, 4, 33, 12.5]], 1], ['misro', [[300, 2, 45, 12.5]], 1], ['pisang molen', [[340, 4, 48, 15]], 1]];
const ukuran = [['kecil', 35], ['sedang', 55], ['besar', 80]];
for (const [nm, [v]] of gor) {
  R({ n: `Gorengan ${nm}`, a: ['gorengan', nm], s: ['snack'], cat: 'Gorengan', base: [], dims: [ukuran.map(([u, g]) => [`${u} (1 pcs ±${g} g)`, [[v, g]]]), [['', []], ['+ cabai rawit & saus', [['saus_sambal', 8]]]]] });
}

// ---------- burjo / bubur kacang hijau ----------
R({ n: 'Burjo bubur kacang hijau', a: ['burjo', 'bubur kacang hijau', 'kacang ijo'], s: ['sarapan', 'snack'], unit: 'mangkuk', base: [['kacang_hijau_rebus', 150], ['gula_aren', 20], ['santan_encer', 50]], dims: [[['', []], ['+ ketan hitam', [['ketan', 80]]], ['+ roti tawar', [['roti_tawar', 30]]], ['+ susu kental manis', [['skm', 20]]], ['+ ketan hitam + susu', [['ketan', 80], ['skm', 20]]], ['santan kental', [['santan_kental', 30]]]], [['', []], ['(gelas kecil)', (p) => p.map(([i, g]) => [i, -Math.round(g * 0.4)])]]] });

// ---------- nasi tutug oncom, baso aci, cuanki ----------
R({ n: 'Nasi tutug oncom', a: ['tutug oncom', 'nasi TO', 'tasik', 'sunda'], base: [['nasi', 180], ['oncom', 40], ['minyak', 6], ['sayur_mentah', 30], ['sambal_terasi', 15]], dims: [[['', []], ['+ ayam goreng', [['ayam_goreng', 90]]], ['+ ikan asin', [['ikan_asin', 15], ['minyak', 3]]], ['+ telur dadar', [['telur_dadar', 55]]], ['+ tahu tempe', [['tahu_goreng', 30], ['tempe_goreng', 30]]], ['+ empal', [['empal', 50]]], ['+ ayam goreng + tahu tempe', [['ayam_goreng', 90], ['tahu_goreng', 30], ['tempe_goreng', 30]]], ['+ jambal roti', [[[290, 50, 0, 9.5], 20], ['minyak', 4]]]]] });
R({ n: 'Baso aci', a: ['baso aci', 'boci', 'garut'], s: ['snack', 'utama'], unit: 'mangkuk', base: [['cilok', 100], ['kuah_seblak', 250], ['pangsit_goreng', 10]], dims: [[['original', []], ['+ tulang rangu', [[[200, 18, 0, 14], 40]]], ['+ ceker', [['ceker', 60]]], ['+ tahu', [['tahu_isi', 40]]], ['+ cuanki & batagor', [['tahu_isi', 30], ['siomay_ikan', 30]]], ['komplit (tulang rangu, ceker, tahu)', [[[200, 18, 0, 14], 30], ['ceker', 40], ['tahu_isi', 30]]]], [['', []], ['+ telur', [['telur', 55]]]]] });
R({ n: 'Cuanki', a: ['cuanki', 'baso cuanki'], s: ['snack', 'utama'], unit: 'mangkuk', base: [['kuah_bakso', 300], ['bawang_goreng_t', 2]], dims: [[['(isi 5: siomay, tahu, pangsit)', [['siomay_ikan', 50], ['tahu_isi', 40], ['pangsit_goreng', 15]]], ['(isi 8)', [['siomay_ikan', 80], ['tahu_isi', 60], ['pangsit_goreng', 25], ['bakso_ikan', 30]]], ['lidah (isi 5)', [['siomay_ikan', 40], ['tahu_isi', 30], ['pangsit_goreng', 30]]]], [['', []], ['+ mie', [['mi_kuning_basah', 60]]]]] });

export function items() {
  return dedupe(T);
}
