/**
 * F4 — Masakan daerah Indonesia tengah & timur: Bali, NTB, NTT, Kalimantan, Sulawesi, Maluku, Papua.
 * AI Food Decomposition per komponen (lihat f4-base.mjs). Menu yang komposisinya jarang terdokumentasi
 * ditandai conf AI (dapat buffer di aplikasi). Babi selalu ditandai "(babi)" + alias non-halal.
 */
import { gen, dedupe, K } from './f4-base.mjs';

const T = [];
const R = (o) => T.push(...gen({ v: 'umum', cat: 'Masakan daerah', ...o }));

// ================= BALI =================
{
  const a = ['bali'];
  R({ n: 'Ayam betutu', a: [...a, 'betutu', 'ayam betutu gilimanuk'], base: [['bumbu_betutu', 40]], dims: [[['(1 potong paha)', [['ayam_betutu', 110]]], ['(1 potong dada)', [['ayam_betutu', 120]]], ['(1/4 ekor kampung)', [['ayam_betutu', 160]]], ['suwir', [['ayam_betutu', 80]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi + plecing + kacang', [['nasi', 150], ['kangkung', 60], ['sambal_tomat', 15], ['kacang_goreng', 10]]]]] });
  R({ n: 'Bebek betutu', a: [...a, 'betutu bebek'], base: [['bebek_bakar', 140], ['bumbu_betutu', 40]], dims: [K.nasi] });
  const campur = [['ayam', [['ayam_betutu', 50], ['ayam_suwir', 30], ['telur', 27]]], ['ayam (sate lilit + lawar)', [['ayam_suwir', 40], [[210, 18, 6, 12.5], 40], ['lawar', 40]]], ['ikan', [['ikan_goreng', 50], [[210, 18, 6, 12.5], 40], ['telur', 27]]], ['(babi)', [['babi_guling', 60], ['babi_samcan', 20], ['lawar', 40]]]];
  R({ n: 'Nasi campur Bali', a: [...a, 'nasi campur bali'], base: [['nasi', 160], ['sambal_matah', 15], ['kacang_goreng', 10], ['sayur_daun', 30], ['kerupuk', 5]], dims: [campur] });
  R({ n: 'Sate lilit', a: [...a, 'sate lilit'], s: ['utama', 'snack'], base: [], dims: [[['ikan (1 tusuk)', [[[210, 18, 6, 12.5], 30]]], ['ayam (1 tusuk)', [[[220, 19, 5, 13.5], 30]]], ['(babi) (1 tusuk)', [[[280, 16, 4, 22], 30]]], ['ikan (5 tusuk)', [[[210, 18, 6, 12.5], 150]]], ['ayam (5 tusuk)', [[[220, 19, 5, 13.5], 150]]]], [['', []], ['+ nasi', [['nasi', 150]]]]], note: 'daging cincang + kelapa parut + bumbu genep' });
  R({ n: 'Lawar', a: [...a, 'lawar'], base: [], dims: [[['ayam', [['lawar', 100]]], ['(babi)', [[[200, 11, 6, 15], 100]]], ['nangka', [['nangka_muda', 60], ['kelapa_parut', 20], ['ayam_suwir', 15]]], ['kacang panjang', [['kacang_panjang', 60], ['kelapa_parut', 20], ['ayam_suwir', 15]]]], K.nasi] });
  R({ n: 'Babi guling (babi)', a: [...a, 'babi guling', 'non-halal', 'babi'], base: [['nasi', 160], ['lawar', 40], ['sambal_matah', 10], ['kuah_bening', 100]], dims: [[['biasa', [['babi_guling', 70], ['babi_samcan', 20]]], ['spesial (+ kulit, urutan, sate)', [['babi_guling', 80], ['babi_samcan', 40], [[350, 15, 5, 30], 30], [[280, 16, 4, 22], 30]]]]] });
  const jinggo = [['ayam suwir', [['ayam_suwir', 20], ['sambal_cabai_minyak', 8]]], ['tongkol', [['ikan_tongkol', 20], ['sambal_cabai_minyak', 8]]], ['telur', [['telur_dadar', 20], ['sambal_cabai_minyak', 8]]], ['sapi suwir', [['sapi_goreng_suwir', 20], ['sambal_cabai_minyak', 8]]], ['komplit', [['ayam_suwir', 15], ['telur_dadar', 15], ['serundeng', 5], ['mi_goreng_polos', 15], ['sambal_cabai_minyak', 8]]]];
  R({ n: 'Nasi jinggo', a: [...a, 'jinggo', 'nasi jenggo'], base: [['nasi', 110], ['serundeng', 5], ['mi_goreng_polos', 15]], dims: [jinggo.map(([l, p]) => [l, p])] });
  R({ n: 'Tipat cantok', a: [...a, 'tipat cantok'], base: [['ketupat', 150], ['sayur_daun', 50], ['tauge', 30], ['timun', 15], ['bumbu_kacang_encer', 60], ['kerupuk', 5]], dims: [[['', []], ['+ telur', [['telur', 55]]], ['+ tahu', [['tahu_goreng', 40]]]]] });
  R({ n: 'Tipat blayag', a: [...a, 'blayag'], base: [['ketupat', 150], ['ayam_suwir', 30], ['kuah_kuning', 100], ['kacang_kedelai_goreng', 8]], dims: [K.none], ai: 1 });
  R({ n: 'Rujak kuah pindang', a: [...a, 'rujak bali', 'rujak kuah pindang'], s: ['snack'], base: [['mangga', 60], [[45, 0.4, 11, 0.1], 60], ['timun', 30], ['kuah_pindang', 120], ['gula_aren', 10], ['cabai_rawit', 5]], dims: [K.none] });
  R({ n: 'Sambal matah + ayam sisit', a: [...a, 'ayam sisit'], base: [['ayam_suwir', 90], ['sambal_matah', 25]], dims: [K.nasi] });
  R({ n: 'Ikan bakar Jimbaran', a: [...a, 'jimbaran', 'seafood jimbaran'], base: [['sambal_matah', 20], ['kangkung', 50], ['sambal_tomat', 15]], dims: [[['kakap', [['ikan_bakar', 200]]], ['baronang', [['ikan_bakar', 180]]], ['udang', [['udang_goreng', 150]]], ['cumi', [['cumi_goreng', 150]]]], K.nasi] });
  R({ n: 'Pie susu Bali', a: [...a, 'pie susu', 'oleh-oleh bali'], s: ['snack'], cat: 'Kue daerah', base: [['tepung_terigu', 10], ['mentega', 4], ['skm', 8], ['telur', 3]], dims: [[['(1 pcs)', []], ['(5 pcs)', (p) => p.map(([i, g]) => [i, g * 4])]]] });
  R({ n: 'Jaje laklak', a: [...a, 'laklak', 'jaje bali'], s: ['snack'], cat: 'Kue daerah', base: [['tepung_beras', 12], ['kelapa_parut', 8], ['gula_aren', 8]], dims: [[['(3 pcs + kelapa & gula)', (p) => p.map(([i, g]) => [i, g * 2])]]] });
  R({ n: 'Bubur mengguh', a: [...a, 'bubur bali'], s: ['sarapan'], base: [['bubur_nasi', 250], ['ayam_suwir', 40], ['kuah_kuning', 80], ['urap', 40], ['kacang_kedelai_goreng', 8]], dims: [K.none], ai: 1 });
}

// ================= NTB =================
{
  const a = ['lombok', 'ntb'];
  R({ n: 'Ayam taliwang', a: [...a, 'taliwang'], base: [['bumbu_taliwang', 30]], dims: [[['bakar (1 potong)', [['ayam_bakar', 120]]], ['goreng (1 potong)', [['ayam_goreng', 120]]], ['bakar (1 ekor kecil)', [['ayam_bakar', 350], ['bumbu_taliwang', 40]]], ['goreng (1 ekor kecil)', [['ayam_goreng', 350], ['bumbu_taliwang', 40]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ nasi + plecing kangkung', [['nasi', 150], ['kangkung', 80], ['sambal_tomat', 25]]]]] });
  R({ n: 'Plecing kangkung', a: [...a, 'plecing'], base: [['kangkung', 120], ['sambal_tomat', 30], ['tauge', 20]], dims: [[['', []], ['+ kacang goreng', [['kacang_goreng', 10]]], ['+ nasi', [['nasi', 150]]]]] });
  R({ n: 'Sate rembiga', a: [...a, 'rembiga'], base: [], dims: [[['(5 tusuk)', [['sapi_sate', 80], ['gula_aren', 4], ['sambal_cabai_minyak', 8]]], ['(10 tusuk)', [['sapi_sate', 160], ['gula_aren', 8], ['sambal_cabai_minyak', 15]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]]]] });
  R({ n: 'Sate bulayak', a: [...a, 'bulayak'], base: [['kuah_sate_padang', 60]], dims: [[['sapi (10 tusuk)', [['sapi_sate', 100]]], ['ayam (10 tusuk)', [['ayam_sate', 100]]], ['jeroan (10 tusuk)', [['jeroan', 100]]]], [['+ bulayak (lontong)', [['lontong', 150]]], ['', []]]] });
  R({ n: 'Beberuk terong', a: [...a, 'beberuk'], base: [['terong', 80], ['sambal_tomat', 30], ['kacang_panjang', 30]], dims: [K.nasi] });
  R({ n: 'Nasi balap puyung', a: [...a, 'nasi puyung', 'balap puyung'], base: [['nasi', 150], ['ayam_suwir', 40], ['sambal_cabai_minyak', 20], ['kacang_kedelai_goreng', 15], ['serundeng', 5]], dims: [[['', []], ['+ telur', [['telur_balado', 60]]], ['+ paru goreng', [['paru_goreng', 30]]]]] });
  R({ n: 'Singang ikan Sumbawa', a: ['sumbawa', 'singang'], base: [['ikan_kuah', 120], ['kuah_pindang', 200]], dims: [K.nasi] });
  R({ n: 'Ares Lombok', a: [...a, 'ares'], base: [['sapi_rebus', 30], [[30, 1.5, 6, 0.3], 80], ['kuah_soto_santan', 100]], dims: [K.nasi], ai: 1, note: 'batang pisang muda + santan + daging' });
  R({ n: 'Ayam rarang', a: [...a, 'rarang'], base: [['ayam_kampung', 120], ['bumbu_taliwang', 30], ['minyak', 6]], dims: [K.nasi], ai: 1 });
}

// ================= NTT =================
{
  const a = ['ntt', 'kupang'];
  R({ n: "Se'i sapi", a: [...a, 'sei sapi', 'daging asap'], base: [['sambal_lu_a', 0]].filter(() => false), dims: [[['(100 g)', [['sapi_goreng_suwir', 0], [[200, 30, 1, 8.5], 100]]], ['(150 g)', [[[200, 30, 1, 8.5], 150]]]], [['', []], ['+ nasi + sambal luat + daun singkong', [['nasi', 150], ['sambal_cabai_minyak', 15], ['daun_singkong', 60]]], ['+ nasi', [['nasi', 150]]]]] });
  R({ n: "Se'i babi (babi)", a: [...a, 'sei babi', 'non-halal', 'babi'], base: [], dims: [[['(100 g)', [['babi_sei', 100]]], ['(150 g)', [['babi_sei', 150]]]], [['', []], ['+ nasi + sambal luat + daun singkong', [['nasi', 150], ['sambal_cabai_minyak', 15], ['daun_singkong', 60]]], ['+ nasi', [['nasi', 150]]]]] });
  R({ n: "Se'i ayam", a: [...a, 'sei ayam'], base: [[[190, 30, 1, 7.5], 100]], dims: [[['', []], ['+ nasi + sambal luat', [['nasi', 150], ['sambal_cabai_minyak', 15]]]]] });
  R({ n: 'Jagung bose', a: [...a, 'jagung bose'], base: [['jagung_bose', 250]], dims: [[['', []], ['+ ikan kuah asam', [['ikan_kuah', 80], ['kuah_pindang', 100]]], ['+ sambal luat', [['sambal_cabai_minyak', 15]]]]] });
  R({ n: 'Ikan kuah asam NTT', a: [...a, 'kuah asam'], base: [['ikan_kuah', 130], ['kuah_pindang', 200]], dims: [K.nasi] });
  R({ n: 'Catemak jagung', a: [...a, 'catemak'], base: [['jagung_rebus', 100], ['labu_siam', 50], ['kacang_merah_rebus', 40], ['sayur_daun', 40], ['kuah_bening', 150]], dims: [K.none], ai: 1 });
  R({ n: 'Kolo (nasi bambu)', a: ['flores', 'manggarai', 'kolo'], base: [['nasi', 180], ['santan_encer', 15]], dims: [[['', []], ['+ ayam', [['ayam_kampung', 80]]]]], ai: 1 });
  R({ n: 'Rumpu rampe', a: [...a, 'rumpu rampe'], base: [['daun_pepaya', 50], ['sayur_daun', 50], ['minyak', 6]], dims: [K.nasi], ai: 1 });
}

// ================= KALIMANTAN =================
{
  const a = ['banjar', 'kalimantan'];
  R({ n: 'Soto Banjar', a: [...a, 'soto banjar'], unit: 'mangkuk', base: [['kuah_soto_bening', 280], ['telur', 27], ['bihun_rebus', 30], ['perkedel', 40], ['bawang_goreng_t', 3]], dims: [[['ayam', [['ayam_suwir', 50]]], ['ayam kampung', [['ayam_kampung', 60]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ lontong', [['lontong', 150]]], ['+ ketupat', [['ketupat', 150]]]], [['', []], ['+ sate ayam (3 tusuk)', [['ayam_sate', 30]]]]] });
  R({ n: 'Nasi kuning Banjar', a: [...a, 'nasi kuning banjar'], s: ['sarapan', 'utama'], base: [['nasi_kuning', 180], ['sambal_cabai_minyak', 10]], dims: [[['masak habang ayam', [['ayam_bakar', 90], ['kuah_gulai', 20]]], ['masak habang telur', [['telur_balado', 60]]], ['ikan haruan', [['ikan_gabus', 70], ['kuah_gulai', 40]]], ['ikan gabus + telur', [['ikan_gabus', 60], ['telur_balado', 55], ['kuah_gulai', 30]]]]] });
  R({ n: 'Ketupat Kandangan', a: [...a, 'kandangan'], base: [['ketupat', 150], ['kuah_gulai', 180]], dims: [[['ikan haruan bakar', [['ikan_gabus', 90]]], ['ikan haruan + telur', [['ikan_gabus', 70], ['telur', 55]]], ['ayam', [['ayam_kampung', 80]]]]] });
  R({ n: 'Lontong orari', a: [...a, 'orari'], s: ['sarapan'], base: [['lontong', 150], ['sayur_nangka', 100], ['kuah_gulai', 60]], dims: [[['ikan haruan', [['ikan_gabus', 70]]], ['telur', [['telur_balado', 60]]], ['ayam', [['ayam_gulai', 80]]]]] });
  R({ n: 'Nasi itik gambut', a: [...a, 'itik gambut'], base: [['nasi', 150], ['bebek_bakar', 110], ['kuah_gulai', 40], ['sambal_cabai_minyak', 10]], dims: [K.none] });
  R({ n: 'Mie bancir', a: [...a, 'bancir'], unit: 'piring', base: [['mi_kuning_basah', 170], ['kuah_kaldu_sapi', 100], ['ayam_suwir', 40], ['telur', 27], ['minyak', 8]], dims: [K.none] });
  R({ n: 'Gangan asam Banjar', a: [...a, 'gangan'], base: [['ikan_patin', 120], ['kuah_pindang', 200], ['labu_siam', 30]], dims: [K.nasi] });
  R({ n: 'Iwak pakasam', a: [...a, 'pakasam'], base: [[[200, 22, 8, 9], 60], ['minyak', 5]], dims: [K.nasi], ai: 1 });
  R({ n: 'Bubur pedas Sambas', a: ['sambas', 'kalbar', 'bubur pedas'], s: ['sarapan', 'utama'], unit: 'mangkuk', base: [['bubur_nasi', 220], ['sayur_daun', 50], ['kacang_panjang', 20], ['kelapa_parut', 15], ['ikan_asin', 8], ['kacang_goreng', 10]], dims: [[['', []], ['+ daging', [['sapi_rebus', 30]]]]] });
  R({ n: 'Chai kue', a: ['pontianak', 'kalbar', 'choi pan', 'chai kwe'], s: ['snack'], base: [['tepung_tapioka', 10], ['tepung_beras', 6], ['bengkuang_bahan', 0]].filter((x) => x[1]), dims: [[['bengkuang (1 pcs)', [[[38, 0.7, 9, 0.1], 25], ['minyak', 2]]], ['kucai (1 pcs)', [['sayur_daun', 20], ['minyak', 2]]], ['talas (1 pcs)', [['talas_rebus', 20], ['minyak', 2]]], ['bengkuang (5 pcs + sambal)', [['tepung_tapioka', 40], ['tepung_beras', 24], [[38, 0.7, 9, 0.1], 125], ['minyak', 10], ['saus_sambal', 15]]]]] });
  R({ n: 'Juhu umbut rotan', a: ['dayak', 'kalteng', 'juhu'], base: [['rebung', 100], ['ikan_kuah', 60], ['kuah_soto_santan', 120]], dims: [K.nasi], ai: 1 });
  R({ n: 'Ayam cincane', a: ['samarinda', 'kaltim', 'cincane'], base: [['ayam_bakar', 120], ['kuah_gulai', 30]], dims: [K.nasi] });
  R({ n: 'Nasi kuning Samarinda', a: ['samarinda', 'kaltim'], s: ['sarapan'], base: [['nasi_kuning', 180], ['sambal_cabai_minyak', 10]], dims: [[['ikan haruan', [['ikan_gabus', 70], ['kuah_gulai', 30]]], ['ayam masak habang', [['ayam_bakar', 90]]], ['telur', [['telur_balado', 60]]]]] });
  R({ n: 'Bingka kentang', a: [...a, 'bingka', 'kue banjar'], s: ['snack'], cat: 'Kue daerah', base: [['kentang_rebus', 30], ['telur', 15], ['santan_kental', 15], ['gula', 12], ['tepung_terigu', 6]], dims: [[['(1 potong)', []]]] });
  R({ n: 'Amparan tatak pisang', a: [...a, 'amparan tatak'], s: ['snack'], cat: 'Kue daerah', base: [['tepung_beras', 18], ['pisang', 25], ['santan_kental', 20], ['gula', 10]], dims: [[['(1 potong)', []]]] });
  R({ n: 'Sate Banjar', a: [...a, 'sate banjar'], base: [['bumbu_kacang_encer', 30], ['kecap_manis', 8]], dims: [[['ayam (10 tusuk)', [['ayam_sate', 100]]], ['sapi (10 tusuk)', [['sapi_sate', 100]]]], [['', []], ['+ lontong', [['lontong', 150]]]]] });
  R({ n: 'Pengkang Pontianak', a: ['pontianak', 'kalbar', 'pengkang'], s: ['sarapan', 'snack'], base: [['ketan', 120], [[290, 60, 2, 3], 8], ['minyak', 3]], dims: [[['', []], ['+ sambal kepah', [['kerang', 30], ['sambal_cabai_minyak', 10]]]]], ai: 1 });
}

// ================= SULAWESI =================
{
  const mks = ['makassar', 'sulsel'];
  R({ n: 'Coto Makassar', a: [...mks, 'coto'], unit: 'mangkuk', base: [['kuah_coto', 250], ['bawang_goreng_t', 3]], dims: [[['daging', [['sapi_rebus', 70]]], ['jeroan', [['jeroan', 70]]], ['campur', [['sapi_rebus', 40], ['jeroan', 35]]], ['babat', [['babat', 70]]], ['hati', [['ati_ampela', 70]]], ['lidah', [[[224, 15, 3.7, 16], 70]]]], [['', []], ['+ ketupat (1 buah)', [['ketupat', 120]]], ['+ ketupat (2 buah)', [['ketupat', 240]]], ['+ buras (2 buah)', [[[150, 2.5, 30, 2.2], 160]]]]] });
  R({ n: 'Konro', a: [...mks, 'sop konro', 'konro bakar'], base: [], dims: [[['kuah', [['iga_sapi', 150], ['kuah_konro', 250]]], ['bakar', [['iga_sapi', 150], ['kecap_manis', 15], ['bumbu_kacang_encer', 30], ['kuah_konro', 150]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ ketupat', [['ketupat', 120]]], ['+ buras', [[[150, 2.5, 30, 2.2], 160]]]]] });
  R({ n: 'Pallubasa', a: [...mks, 'pallubasa'], unit: 'mangkuk', base: [['kuah_pallubasa', 250]], dims: [[['daging', [['sapi_rebus', 70]]], ['campur', [['sapi_rebus', 35], ['jeroan', 35]]]], [['', []], ['+ alas (kuning telur)', [['telur', 18]]]], [['', []], ['+ nasi', [['nasi', 150]]]]] });
  R({ n: 'Sop saudara', a: [...mks, 'pangkep', 'sop saudara'], unit: 'mangkuk', base: [['sapi_rebus', 50], ['paru_goreng', 30], ['bihun_rebus', 40], ['perkedel', 40], ['kuah_konro', 250]], dims: [[['', []], ['+ ikan bandeng bakar', [['bandeng', 80]]]], K.nasi] });
  R({ n: 'Mie titi', a: [...mks, 'mie titi', 'mi kering'], unit: 'piring', base: [['mi_goreng_polos', 0], [[480, 9, 60, 23], 70], ['kuah_kaldu_sapi', 200], ['tepung_tapioka', 12], ['ayam_suwir', 30], ['udang', 25], ['sayur_daun', 30]], dims: [[['', []], ['+ telur puyuh', [['telur_puyuh', 33]]]], [['', []], ['(porsi jumbo)', (p) => p.map(([i, g]) => [i, Math.round(g * 0.5)])]]], note: 'mi kering goreng + kuah kental' });
  R({ n: 'Pisang epe', a: [...mks, 'pisang epe'], s: ['snack'], cat: 'Jajanan daerah', base: [['pisang', 120]], dims: [[['gula merah', [['gula_aren', 30]]], ['cokelat', [['meses', 15], ['skm', 20]]], ['keju', [['keju_olahan', 20], ['skm', 20]]], ['cokelat keju', [['meses', 10], ['keju_olahan', 15], ['skm', 20]]], ['durian', [[[147, 1.5, 27, 5.3], 30], ['gula_aren', 15]]], ['nangka', [['nangka', 30], ['gula_aren', 20]]]]] });
  R({ n: 'Es pisang ijo', a: [...mks, 'pisang ijo'], d: 1, s: ['snack'], cat: 'Minuman tradisional', base: [['pisang', 80], ['tepung_beras', 15], ['tepung_terigu', 10], ['santan_kental', 30], ['sirup_merah', 20], ['skm', 15], ['es_batu', 100]], dims: [[['', []], ['(tanpa SKM)', [['skm', -15]]]]] });
  R({ n: 'Es palu butung', a: [...mks, 'palu butung'], d: 1, s: ['snack'], cat: 'Minuman tradisional', base: [['pisang', 80], ['tepung_beras', 10], ['santan_kental', 40], ['gula', 10], ['sirup_merah', 15], ['skm', 15], ['es_batu', 100]], dims: [K.none] });
  R({ n: 'Jalangkote', a: [...mks, 'jalangkote', 'pastel makassar'], s: ['snack'], base: [['tepung_terigu', 25], ['minyak', 8], ['kentang_rebus', 12], ['bihun_rebus', 8], ['telur', 6], ['wortel', 5]], dims: [[['(1 pcs)', []], ['+ sambal cuka (1 pcs)', [['saus_sambal', 10]]]]] });
  R({ n: 'Barongko', a: [...mks, 'barongko'], s: ['snack'], cat: 'Kue daerah', base: [['pisang', 60], ['telur', 12], ['santan_kental', 15], ['gula', 10]], dims: [[['(1 bungkus)', []]]] });
  R({ n: 'Kapurung', a: ['palopo', 'luwu', 'kapurung'], unit: 'mangkuk', base: [['papeda', 200], ['sayur_daun', 60], ['jagung_rebus', 20], ['kuah_kuning', 150]], dims: [[['ikan', [['ikan_kuah', 70]]], ['ayam', [['ayam_suwir', 60]]], ['udang', [['udang', 60]]]]], ai: 1 });
  R({ n: 'Nasu palekko', a: ['bugis', 'sidrap', 'palekko'], base: [['bebek_bakar', 110], ['bumbu_rica', 40]], dims: [K.nasi] });
  R({ n: 'Sop konro Makassar + nasi', a: [...mks], base: [['iga_sapi', 150], ['kuah_konro', 300], ['nasi', 150]], dims: [[['(porsi jumbo iga)', [['iga_sapi', 100]]]]] });
  R({ n: 'Nasi kuning Makassar', a: [...mks], s: ['sarapan'], base: [['nasi_kuning', 180], ['sambal_cabai_minyak', 10], ['serundeng', 8]], dims: [[['ayam', [['ayam_goreng', 80]]], ['telur', [['telur_balado', 60]]], ['ikan', [['ikan_goreng', 70]]], ['komplit', [['ayam_goreng', 60], ['telur_balado', 55], ['abon', 8]]]]] });
  R({ n: 'Ikan bakar Makassar (parape)', a: [...mks, 'ikan bakar parape'], base: [['ikan_bakar', 180], ['dabu_dabu', 30]], dims: [[['', []], ['+ nasi', [['nasi', 150]]]]] });
  R({ n: 'Sop ubi Makassar', a: [...mks, 'sop ubi'], unit: 'mangkuk', base: [['sapi_rebus', 50], ['singkong_rebus', 70], ['bihun_rebus', 30], ['kuah_konro', 250], ['telur', 27]], dims: [K.nasi] });

  const mdo = ['manado', 'sulut', 'minahasa'];
  R({ n: 'Tinutuan', a: [...mdo, 'bubur manado', 'tinutuan'], s: ['sarapan', 'utama'], unit: 'mangkuk', base: [['bubur_nasi', 200], [[50, 1, 12, 0.1], 60], ['jagung_rebus', 30], ['singkong_rebus', 20], ['sayur_daun', 50]], dims: [[['', []], ['+ ikan asin', [['ikan_asin', 15], ['minyak', 3]]], ['+ perkedel nike', [[[230, 12, 15, 13], 50]]], ['+ cakalang fufu', [['cakalang_fufu', 40], ['minyak', 4]]], ['+ dabu-dabu + ikan asin', [['dabu_dabu', 20], ['ikan_asin', 15], ['minyak', 3]]], ['+ nike + ikan asin', [[[230, 12, 15, 13], 40], ['ikan_asin', 15], ['minyak', 3]]]]], note: 'bubur nasi + labu kuning + jagung + singkong + sayur' });
  R({ n: 'Midal (tinutuan + mi)', a: [...mdo, 'midal'], unit: 'mangkuk', base: [['bubur_nasi', 150], [[50, 1, 12, 0.1], 50], ['sayur_daun', 40], ['mi_kuning_basah', 80]], dims: [K.none] });
  R({ n: 'Ayam rica-rica', a: [...mdo, 'rica rica', 'ayam rica'], base: [['bumbu_rica', 30]], dims: [[['(1 potong paha)', [['ayam_rica', 110]]], ['(1 potong dada)', [['ayam_rica', 120]]], ['(porsi 3 potong kecil)', [['ayam_rica', 150]]]], K.nasi] });
  R({ n: 'Ikan woku', a: [...mdo, 'woku', 'woku belanga'], base: [['bumbu_woku', 80]], dims: [[['cakalang', [['ikan_tongkol', 130]]], ['kakap', [['ikan_kuah', 130]]], ['ayam', [['ayam_kampung', 120]]], ['nila', [['ikan_kuah', 130]]]], K.nasi] });
  R({ n: 'Cakalang fufu rica', a: [...mdo, 'cakalang fufu'], base: [['cakalang_fufu', 80], ['bumbu_rica', 25]], dims: [K.nasi] });
  R({ n: 'Mie cakalang', a: [...mdo, 'mi cakalang'], unit: 'mangkuk', base: [['mi_kuning_basah', 150], ['cakalang_fufu', 40], ['kuah_kaldu_sapi', 250], ['sayur_daun', 30], ['minyak', 5]], dims: [K.none] });
  R({ n: 'Perkedel nike', a: [...mdo, 'gorontalo', 'nike'], s: ['snack', 'utama'], base: [], dims: [[['(1 pcs)', [[[230, 12, 15, 13], 30]]], ['(3 pcs)', [[[230, 12, 15, 13], 90]]]]] });
  R({ n: 'Panada', a: [...mdo, 'panada'], s: ['snack'], base: [['tepung_terigu', 30], ['minyak', 8], ['ikan_tongkol', 15], ['bumbu_rica', 5]], dims: [[['cakalang (1 pcs)', []]]] });
  R({ n: 'Klappertaart', a: [...mdo, 'klapertart'], s: ['snack'], cat: 'Kue daerah', base: [['susu_full', 50], ['daging_kelapa_muda', 30], ['tepung_terigu', 8], ['telur', 12], ['gula', 15], ['mentega', 5], ['kacang_tanah', 0]], dims: [[['(1 cup ±100 g)', []], ['(1 cup + kismis & kenari)', [[[300, 3, 79, 0.5], 5], [[650, 15, 14, 64], 5]]]]] });
  R({ n: 'Nasi jaha', a: [...mdo, 'nasi jaha'], s: ['snack', 'sarapan'], base: [['ketan', 120], ['santan_kental', 15]], dims: [[['(1 potong)', []]]] });
  R({ n: 'Ayam tuturuga', a: [...mdo, 'tuturuga'], base: [['ayam_kampung', 110], ['kuah_kari', 60]], dims: [K.nasi] });
  R({ n: 'Ikan bakar dabu-dabu', a: [...mdo, 'ikan bakar manado'], base: [['ikan_bakar', 180], ['dabu_dabu', 40]], dims: [K.nasi] });

  const sul = ['palu', 'sulteng', 'gorontalo', 'kendari', 'sultra'];
  R({ n: 'Kaledo', a: [...sul, 'kaledo', 'kaki lembu donggala'], unit: 'mangkuk', base: [['kikil', 60], ['tetelan', 40], [[786, 7, 0, 84], 10], ['kuah_pindang', 250]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ singkong rebus', [['singkong_rebus', 120]]]]] });
  R({ n: 'Binte biluhuta', a: [...sul, 'binte', 'sup jagung gorontalo'], unit: 'mangkuk', base: [['jagung_rebus', 100], ['udang', 30], ['ikan_tongkol', 20], ['kelapa_parut', 15], ['kuah_bening', 200]], dims: [K.none] });
  R({ n: 'Ilabulo', a: [...sul, 'ilabulo'], s: ['snack', 'utama'], base: [['tepung_tapioka', 25], ['ati_ampela', 25], ['telur', 10], ['santan_kental', 10]], dims: [[['(1 bungkus)', []], ['(3 bungkus)', (p) => p.map(([i, g]) => [i, g * 2])]]], ai: 1 });
  R({ n: 'Sinonggi', a: [...sul, 'sinonggi', 'papeda kendari'], base: [['papeda', 250], ['sayur_daun', 60]], dims: [[['+ ikan kuah kuning', [['ikan_kuah', 100], ['kuah_kuning', 150]]], ['+ ikan bakar', [['ikan_bakar', 100]]]]] });
  R({ n: 'Kasoami', a: [...sul, 'buton', 'kasoami'], base: [['singkong_rebus', 150]], dims: [[['', []], ['+ ikan bakar', [['ikan_bakar', 100]]], ['+ ikan asin', [['ikan_asin', 20]]]]], ai: 1 });
  R({ n: 'Uta kelo', a: [...sul, 'uta kelo'], base: [['daun_singkong', 0], ['sayur_daun', 100], ['santan_kental', 25], ['ikan_asin', 10]], dims: [K.nasi], ai: 1 });
  R({ n: 'Sate tuna Gorontalo (5 tusuk)', a: [...sul, 'sate tuna'], base: [['ikan_tongkol', 120], ['bumbu_kacang_encer', 30]], dims: [K.nasi] });
  R({ n: 'Ayam iloni', a: [...sul, 'iloni'], base: [['ayam_bakar', 120], ['santan_kental', 20]], dims: [K.nasi], ai: 1 });
}

// ================= MALUKU & MALUT =================
{
  const a = ['maluku', 'ambon', 'ternate'];
  R({ n: 'Papeda', a: [...a, 'papeda', 'papua'], base: [], dims: [[['(1 mangkuk ±250 g)', [['papeda', 250]]], ['(1 piring besar ±400 g)', [['papeda', 400]]], ['(100 g)', [['papeda', 100]]]]] });
  R({ n: 'Papeda + ikan kuah kuning', a: [...a, 'papua', 'ikan kuah kuning'], base: [['papeda', 250], ['kuah_kuning', 200]], dims: [[['tongkol', [['ikan_tongkol', 110]]], ['kakap', [['ikan_kuah', 120]]], ['kerapu', [['ikan_kuah', 120]]], ['mubara', [['ikan_kuah', 120]]], ['cakalang', [['ikan_tongkol', 110]]]], [['', []], ['+ colo-colo', [['dabu_dabu', 20]]], ['+ sayur ganemo', [['daun_pepaya', 0], ['sayur_daun', 60], ['minyak', 4]]]]] });
  R({ n: 'Ikan kuah kuning', a: [...a, 'kuah kuning'], base: [['ikan_kuah', 120], ['kuah_kuning', 200]], dims: [K.nasi] });
  R({ n: 'Ikan asar', a: [...a, 'ikan asar', 'ikan asap ambon'], base: [['dabu_dabu', 20]], dims: [[['(1 potong ±80 g)', [['ikan_asar', 80]]], ['(1 ekor kecil ±150 g)', [['ikan_asar', 150]]]], [['', []], ['+ nasi', [['nasi', 150]]], ['+ papeda', [['papeda', 250]]]]] });
  R({ n: 'Nasi lapola', a: [...a, 'lapola'], base: [['nasi', 160], ['kacang_merah_rebus', 40], ['kelapa_parut', 10]], dims: [[['', []], ['+ ikan asar', [['ikan_asar', 70]]], ['+ ikan kuah kuning', [['ikan_kuah', 90], ['kuah_kuning', 100]]]]] });
  R({ n: 'Kohu-kohu', a: [...a, 'kohu kohu'], base: [['ikan_asar', 40], ['tauge', 40], ['sayur_mentah', 40], ['kelapa_parut', 25]], dims: [K.nasi], ai: 1 });
  R({ n: 'Gohu ikan tuna', a: [...a, 'gohu'], base: [['ikan_kuah', 100], ['minyak', 6], ['kacang_goreng', 8]], dims: [K.nasi], ai: 1, note: 'ikan mentah diasamkan jeruk + minyak kelapa panas' });
  R({ n: 'Sagu lempeng', a: [...a, 'papua', 'sagu lempeng'], s: ['sarapan', 'snack'], base: [], dims: [[['(1 keping ±30 g)', [['sagu_lempeng', 30]]], ['(2 keping)', [['sagu_lempeng', 60]]], ['+ teh manis (2 keping)', [['sagu_lempeng', 60], ['gula', 15]]]]] });
  R({ n: 'Ikan bakar colo-colo', a: [...a, 'colo colo'], base: [['ikan_bakar', 180], ['dabu_dabu', 40]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ papeda', [['papeda', 250]]]]] });
  R({ n: 'Ikan cakalang rica Ternate', a: [...a, 'malut', 'cakalang rica'], base: [['ikan_tongkol', 110], ['bumbu_rica', 30]], dims: [K.nasi] });
  R({ n: 'Gatang kenari', a: [...a, 'gatang', 'kenari'], s: ['snack'], cat: 'Camilan daerah', base: [[[650, 15, 14, 64], 20], ['gula', 10]], dims: [[['(30 g)', []]]], ai: 1 });
}

// ================= PAPUA =================
{
  const a = ['papua', 'jayapura', 'manokwari'];
  R({ n: 'Udang selingkuh', a: [...a, 'udang selingkuh', 'udang wamena'], base: [['udang', 150], ['mentega', 10]], dims: [[['bakar', []], ['saus padang', [['saus_padang', 40]]], ['goreng mentega', [['mentega', 8]]]], K.nasi], ai: 1 });
  R({ n: 'Ikan bakar Manokwari', a: [...a, 'ikan bakar manokwari'], base: [['ikan_bakar', 180], ['dabu_dabu', 30]], dims: [[['', []], ['+ nasi', [['nasi', 150]]], ['+ papeda', [['papeda', 250]]]]] });
  R({ n: 'Keladi tumbuk', a: [...a, 'keladi tumbuk', 'talas'], base: [['talas_rebus', 150], ['santan_kental', 15]], dims: [[['', []], ['+ ikan kuah kuning', [['ikan_kuah', 90], ['kuah_kuning', 100]]]]], ai: 1 });
  R({ n: 'Keladi bakar', a: [...a, 'talas bakar'], s: ['snack', 'sarapan'], base: [['talas_rebus', 150]], dims: [K.none] });
  R({ n: 'Ubi bakar Papua', a: [...a, 'petatas', 'ubi jalar bakar'], s: ['snack', 'sarapan'], base: [['ubi_rebus', 150]], dims: [K.none] });
  R({ n: 'Sagu bakar', a: [...a, 'sagu bakar'], s: ['snack', 'sarapan'], base: [['sagu_lempeng', 50]], dims: [[['', []], ['+ kelapa', [['kelapa_parut', 15]]]]], ai: 1 });
  R({ n: 'Sagu sep', a: [...a, 'sagu sep'], s: ['snack', 'utama'], base: [['sagu_lempeng', 60], ['kelapa_parut', 20]], dims: [[['', []], ['+ daging', [['sapi_rebus', 40]]], ['+ ikan', [['ikan_kuah', 40]]]]], ai: 1 });
  R({ n: 'Sate ulat sagu', a: [...a, 'ulat sagu'], s: ['snack'], base: [], dims: [[['(1 tusuk ±5 ulat)', [[[180, 7, 4, 15], 25]]], ['(5 tusuk)', [[[180, 7, 4, 15], 125]]]]], ai: 1 });
  R({ n: 'Ikan kuah kuning Papua + papeda', a: [...a], base: [['papeda', 300], ['ikan_kuah', 130], ['kuah_kuning', 220]], dims: [K.none] });
  R({ n: 'Sayur lilin + ikan', a: [...a, 'sayur lilin', 'tebu telur'], base: [['sayur_daun', 80], ['santan_encer', 50], ['ikan_kuah', 60]], dims: [K.nasi], ai: 1 });
}

export function items() {
  return dedupe(T.map((x) => ({ ...x, a: [...new Set([...(x.a ?? []), ...(/(babi)/.test(x.n) ? ['non-halal'] : [])])] })));
}
