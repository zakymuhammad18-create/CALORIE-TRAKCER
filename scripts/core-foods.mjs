/**
 * Makanan inti harian dengan SATUAN RUMAH TANGGA.
 * Gizi per 100 g / 100 ml. Sumber utama USDA FoodData Central (SR Legacy, CC0);
 * yang ditandai conf 'B' adalah turunan terdokumentasi (catatan di `ref`).
 * Berat satuan adalah ukuran umum, bukan hasil timbang; pengguna selalu bisa
 * mengganti ke gram.
 */
const F = (id, n, cat, kcal, p, c, f, units, opt = {}) => ({
  id: `core-${id}`,
  n,
  m: null,
  cat,
  b: opt.ml ? 'ml' : 'g',
  kcal,
  p,
  c,
  f,
  conf: opt.conf ?? 'A',
  v: opt.v ?? 'masak',
  s: opt.s ?? ['utama'],
  d: opt.ml ? 1 : 0,
  a: opt.a ?? [],
  rec: opt.rec === false ? 0 : 1,
  sg: units[0].g,
  sl: units[0].l,
  u: units,
  ...(opt.ref ? { ref: opt.ref } : {}),
});

export const CORE_FOODS = [
  F('nasi-putih', 'Nasi putih', 'Makanan pokok', 130, 2.7, 28.2, 0.3,
    [{ l: '1 centong (±100 g)', g: 100 }, { l: '1 porsi warteg (±200 g)', g: 200 }, { l: '1 piring penuh (±250 g)', g: 250 }, { l: '½ centong (±50 g)', g: 50 }],
    { a: ['nasi', 'beras'], s: ['sarapan', 'utama'] }),
  F('nasi-merah', 'Nasi merah', 'Makanan pokok', 111, 2.6, 23, 0.9,
    [{ l: '1 centong (±100 g)', g: 100 }, { l: '1 piring (±200 g)', g: 200 }], { a: ['beras merah'], s: ['sarapan', 'utama'] }),
  F('kentang-rebus', 'Kentang rebus', 'Makanan pokok', 87, 1.9, 20.1, 0.1,
    [{ l: '1 buah sedang (±150 g)', g: 150 }, { l: '100 g', g: 100 }], { a: ['kentang'] }),
  F('ubi-rebus', 'Ubi jalar rebus', 'Makanan pokok', 76, 1.4, 17.7, 0.1,
    [{ l: '1 buah sedang (±130 g)', g: 130 }], { a: ['ubi', 'ubi kukus'], s: ['sarapan', 'snack'] }),
  F('jagung-rebus', 'Jagung manis rebus', 'Makanan pokok', 96, 3.4, 21, 1.5,
    [{ l: '1 tongkol (±100 g pipilan)', g: 100 }], { a: ['jagung'], s: ['snack'] }),
  F('oat', 'Oatmeal (kering)', 'Sarapan', 379, 13.2, 67.7, 6.5,
    [{ l: '4 sdm (±40 g)', g: 40 }, { l: '1 sachet (±30 g)', g: 30 }], { a: ['oat', 'quaker'], s: ['sarapan'] }),
  F('roti-tawar', 'Roti tawar putih', 'Sarapan', 266, 8.9, 49.4, 3.3,
    [{ l: '1 lembar (±30 g)', g: 30 }, { l: '2 lembar (±60 g)', g: 60 }], { a: ['roti', 'sari roti tawar'], s: ['sarapan', 'snack'], v: 'kemasan' }),
  F('roti-gandum', 'Roti gandum', 'Sarapan', 252, 12.4, 42.7, 3.5,
    [{ l: '1 lembar (±30 g)', g: 30 }, { l: '2 lembar (±60 g)', g: 60 }], { a: ['roti whole wheat'], s: ['sarapan', 'snack'], v: 'kemasan' }),

  F('telur-rebus', 'Telur ayam rebus', 'Lauk protein', 155, 12.6, 1.1, 10.6,
    [{ l: '1 butir (±50 g)', g: 50 }, { l: '2 butir (±100 g)', g: 100 }], { a: ['telur', 'telor rebus'], s: ['sarapan', 'snack', 'utama'] }),
  F('telur-ceplok', 'Telur ceplok / mata sapi (goreng)', 'Lauk protein', 196, 13.6, 0.8, 14.8,
    [{ l: '1 butir (±50 g)', g: 50 }], { a: ['telur goreng', 'telor ceplok', 'telur mata sapi'], s: ['sarapan', 'utama'] }),
  F('telur-dadar', 'Telur dadar', 'Lauk protein', 154, 10.6, 0.6, 11.7,
    [{ l: '1 butir (±60 g)', g: 60 }, { l: '2 butir (±120 g)', g: 120 }], { a: ['dadar', 'omelet'], s: ['sarapan', 'utama'] }),
  F('dada-ayam', 'Dada ayam tanpa kulit (rebus/panggang)', 'Lauk protein', 165, 31, 0, 3.6,
    [{ l: '1 potong (±100 g)', g: 100 }, { l: '½ potong (±50 g)', g: 50 }, { l: '150 g', g: 150 }], { a: ['dada ayam', 'chicken breast', 'ayam rebus'] }),
  F('paha-ayam-goreng', 'Ayam goreng paha (dengan kulit)', 'Lauk protein', 262, 26.8, 3.2, 14.9,
    [{ l: '1 potong paha atas (±100 g daging)', g: 100 }, { l: '1 potong paha bawah (±70 g daging)', g: 70 }], { a: ['ayam goreng', 'paha ayam'], v: 'umum' }),
  F('daging-sapi', 'Daging sapi tanpa lemak (masak)', 'Lauk protein', 217, 26.1, 0, 11.8,
    [{ l: '1 potong (±50 g)', g: 50 }, { l: '100 g', g: 100 }], { a: ['daging', 'beef'] }),
  F('ikan-lele-goreng', 'Lele goreng', 'Lauk protein', 229, 18.1, 8, 13.3,
    [{ l: '1 ekor sedang (±100 g dimakan)', g: 100 }], { a: ['lele', 'pecel lele'], v: 'kakilima', ref: 'USDA catfish breaded fried' }),
  F('ikan-nila', 'Ikan nila bakar/kukus', 'Lauk protein', 128, 26.2, 0, 2.7,
    [{ l: '1 ekor sedang (±150 g dimakan)', g: 150 }, { l: '1 potong (±80 g)', g: 80 }], { a: ['nila', 'tilapia'] }),
  F('tahu-putih', 'Tahu putih (kukus/rebus)', 'Lauk protein', 76, 8.1, 1.9, 4.8,
    [{ l: '1 potong (±50 g)', g: 50 }], { a: ['tahu'] }),
  F('tahu-goreng', 'Tahu goreng', 'Lauk protein', 175, 11, 3, 13,
    [{ l: '1 potong (±40 g)', g: 40 }], { a: ['tahu'], conf: 'B', v: 'umum', ref: 'Tahu putih + serapan minyak ±9 g/100 g (estimasi)' }),
  F('tempe', 'Tempe (kukus/bacem tanpa gula)', 'Lauk protein', 192, 20.3, 7.6, 10.8,
    [{ l: '1 potong (±25 g)', g: 25 }, { l: '2 potong (±50 g)', g: 50 }], { a: ['tempe kukus'] }),
  F('tempe-goreng', 'Tempe goreng', 'Lauk protein', 280, 20, 9, 19,
    [{ l: '1 potong (±25 g)', g: 25 }, { l: '2 potong (±50 g)', g: 50 }], { a: ['tempe'], conf: 'B', v: 'umum', ref: 'Tempe + serapan minyak ±9 g/100 g (estimasi)' }),
  F('whey', 'Whey protein (bubuk)', 'Suplemen', 400, 80, 10, 5,
    [{ l: '1 scoop (±30 g)', g: 30 }], { a: ['whey', 'protein shake', 'susu protein'], s: ['sarapan', 'snack'], conf: 'B', v: 'kemasan', ref: 'Rata-rata label whey concentrate' }),

  F('pisang', 'Pisang', 'Buah', 89, 1.1, 22.8, 0.3,
    [{ l: '1 buah sedang (±100 g dimakan)', g: 100 }, { l: '1 buah kecil (±70 g)', g: 70 }], { a: ['pisang ambon', 'pisang cavendish'], s: ['sarapan', 'snack'], v: 'umum' }),
  F('apel', 'Apel', 'Buah', 52, 0.3, 13.8, 0.2, [{ l: '1 buah sedang (±150 g)', g: 150 }], { s: ['snack'], v: 'umum' }),
  F('pepaya', 'Pepaya', 'Buah', 43, 0.5, 10.8, 0.3, [{ l: '1 potong (±150 g)', g: 150 }], { s: ['sarapan', 'snack'], v: 'umum' }),
  F('jeruk', 'Jeruk', 'Buah', 47, 0.9, 11.8, 0.1, [{ l: '1 buah (±130 g)', g: 130 }], { a: ['jeruk manis', 'jeruk medan'], s: ['snack'], v: 'umum' }),
  F('semangka', 'Semangka', 'Buah', 30, 0.6, 7.6, 0.2, [{ l: '1 potong (±200 g)', g: 200 }], { s: ['snack'], v: 'umum' }),
  F('alpukat', 'Alpukat', 'Buah', 160, 2, 8.5, 14.7, [{ l: '½ buah (±100 g)', g: 100 }], { a: ['avocado'], s: ['sarapan', 'snack'], v: 'umum' }),
  F('almond', 'Kacang almond', 'Camilan', 579, 21.2, 21.6, 49.9, [{ l: '1 genggam (±28 g)', g: 28 }], { s: ['snack'], v: 'kemasan' }),
  F('brokoli', 'Brokoli rebus', 'Sayur', 35, 2.4, 7.2, 0.4, [{ l: '1 mangkuk kecil (±80 g)', g: 80 }], { a: ['brokoli'] }),
  F('sayur-bening', 'Sayur bening bayam', 'Sayur', 23, 2.2, 3.4, 0.3,
    [{ l: '1 mangkuk (±150 g)', g: 150 }], { a: ['sayur bayam', 'bayam bening'], conf: 'B', v: 'warteg', ref: 'Bayam rebus + kuah (estimasi)' }),

  F('susu-uht', 'Susu UHT full cream', 'Minuman', 61, 3.2, 4.8, 3.3,
    [{ l: '1 kotak (200 ml)', g: 200 }, { l: '1 kotak (250 ml)', g: 250 }, { l: '1 gelas (250 ml)', g: 250 }], { ml: true, a: ['susu', 'ultra milk', 'susu sapi'], s: ['sarapan', 'snack'], v: 'kemasan' }),
  F('susu-lowfat', 'Susu UHT low fat', 'Minuman', 42, 3.4, 5, 1,
    [{ l: '1 kotak (200 ml)', g: 200 }, { l: '1 kotak (250 ml)', g: 250 }], { ml: true, a: ['susu rendah lemak'], s: ['sarapan', 'snack'], v: 'kemasan' }),
  F('kopi-hitam', 'Kopi hitam tanpa gula', 'Minuman', 2, 0.1, 0, 0,
    [{ l: '1 cangkir (200 ml)', g: 200 }], { ml: true, a: ['kopi', 'americano', 'kopi tubruk'], s: ['sarapan', 'snack'], v: 'umum' }),
  F('es-teh-manis', 'Es teh manis (warung)', 'Minuman', 32, 0, 8, 0,
    [{ l: '1 gelas (250 ml)', g: 250 }, { l: '1 gelas jumbo (500 ml)', g: 500 }], { ml: true, a: ['es teh', 'teh manis', 'esteh'], s: ['snack'], conf: 'B', v: 'kakilima', rec: false, ref: '±20 g gula per 250 ml (estimasi)' }),
  F('teh-tawar', 'Teh tawar', 'Minuman', 1, 0, 0.3, 0,
    [{ l: '1 gelas (250 ml)', g: 250 }], { ml: true, a: ['teh', 'es teh tawar'], s: ['sarapan', 'snack'], v: 'umum' }),
];

/**
 * TAMBAHAN yang sering lupa dicatat: minyak, gula, kecap, SKM, mayones.
 * Per 100 g. Dipakai di form catat ("+ minyak 1 sdm").
 */
export const EXTRAS = [];
