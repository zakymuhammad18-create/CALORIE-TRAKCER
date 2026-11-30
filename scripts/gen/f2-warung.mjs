/**
 * F2 — Minuman warung/kaki lima & minuman kekinian generik per gelas.
 * Takaran rumah tangga: 1 sdt gula pasir ≈ 5 g, 1 sdm gula ≈ 12 g, 1 sdm SKM ≈ 20 g, gelas belimbing/warung ±250 ml,
 * gelas plastik jumbo ±500 ml; minuman dingin: cairan = 70% volume gelas (sisanya es batu, 0 kkal).
 * Bahan per 100 g/ml dari ING/V (USDA SR Legacy, TKPI 2017). Keyakinan medium–rendah → conf AI.
 */
import { drinkItem, V, cupVariant, SUGAR } from './f2-_drinks.mjs';

const W = { v: 'kakilima', m: null, cat: 'Minuman Warung' };
const F = {
  cendol: [[60, 0.9, 13.5, 0.2], 'cendol tepung beras'],
  durian: [[147, 1.5, 27, 5.3], 'durian'],
  nangka: [[95, 1.7, 23, 0.6], 'nangka matang'],
  tape: [[173, 0.5, 42, 0.1], 'tape singkong'],
  tape_ketan: [[170, 3, 37, 0.5], 'tape ketan'],
  ketan_hitam: [[180, 4, 38, 1], 'ketan hitam masak'],
  kolang: [[27, 0.4, 6, 0.2], 'kolang-kaling'],
  sirup_merah: [[260, 0, 65, 0], 'sirup merah (cocopandan)'],
  roti: [[266, 8, 50, 3.3], 'roti tawar'],
  sumsum: [[85, 1.2, 14, 2.8], 'bubur sumsum'],
  kulit_pisang_ijo: [[170, 2.5, 37, 1], 'adonan tepung beras pisang ijo'],
  melon: [[34, 0.8, 8.2, 0.2], 'melon'],
  semangka: [[30, 0.6, 7.6, 0.2], 'semangka'],
  nanas: [[50, 0.5, 13, 0.1], 'nanas'],
  pepaya: [[43, 0.5, 11, 0.3], 'pepaya'],
  jambu: [[68, 2.6, 14.3, 1], 'jambu biji merah'],
  sirsak: [[66, 1, 16.8, 0.3], 'sirsak'],
  naga: [[57, 1.2, 13, 0.1], 'buah naga'],
  strawberry: [[32, 0.7, 7.7, 0.3], 'stroberi'],
  apel: [[52, 0.3, 13.8, 0.2], 'apel'],
  wortel: [[41, 0.9, 10, 0.2], 'wortel'],
  tomat: [[18, 0.9, 3.9, 0.2], 'tomat'],
  skm_coklat: [[330, 7, 58, 8], 'SKM cokelat'],
  ronde: [[230, 4.5, 42, 4.5], 'ronde ketan isi kacang'],
  kacang_sangrai: [[585, 24, 21.5, 49.7], 'kacang tanah sangrai'],
  pacar_cina: [[90, 0, 22, 0], 'pacar cina (sagu mutiara)'],
  telur_kuning: [[322, 15.9, 3.6, 26.5], 'kuning telur'],
  madu: [[304, 0.3, 82, 0], 'madu'],
  popice: [[400, 1, 90, 4], 'serbuk Pop Ice'],
  sachet3in1: [[440, 2.5, 74, 14.5], 'kopi sachet 3in1'],
  kopi_bubuk: [[2, 0.1, 0.3, 0], 'kopi tubruk seduh'],
  cincau_hijau: [[30, 0.5, 6.5, 0.2], 'cincau hijau'],
  mutiara: [[150, 0.1, 37, 0], 'mutiara/sagu'],
};
const P = (k) => F[k] ?? k;
const it = (o, parts) => drinkItem({ ...W, s: ['snack'], ...o }, parts.map(([k, a]) => [P(k), a]));

export function items() {
  const out = [];

  // 1. Teh: tawar / gula sdt × gelas / jumbo; panas
  const tehSizes = [
    { l: 'gelas', ml: 250, cold: 0.7, spoons: [0, 1, 2, 3, 4] },
    { l: 'gelas jumbo', ml: 500, cold: 0.7, spoons: [0, 2, 3, 4, 6] },
  ];
  for (const sz of tehSizes) for (const sp of sz.spoons) {
    const L = sz.ml * sz.cold;
    const name = sp ? `Es Teh Manis (${sz.l}, gula ${sp} sdt)` : `Es Teh Tawar (${sz.l})`;
    out.push(it({ n: name, s: ['sarapan', 'snack', 'utama'], a: ['es teh', 'teh es', 'esteh', 'es teh manis warung'], sl: `1 ${sz.l} (±${sz.ml} ml, dengan es)` }, [['teh', L - sp * 3], ['gula', sp * 5]]));
  }
  for (const sp of [0, 1, 2, 3]) {
    out.push(it({ n: sp ? `Teh Manis Panas (gelas, gula ${sp} sdt)` : 'Teh Tawar Panas (gelas)', s: ['sarapan', 'snack'], a: ['teh panas', 'teh anget', 'teh hangat'], sl: '1 gelas (±250 ml)' }, [['teh', 230 - sp * 3], ['gula', sp * 5]]));
  }
  for (const [lb, g] of [['gula batu sedikit', 10], ['gula batu normal', 20]]) {
    out.push(it({ n: `Teh Poci (1 poci 2 cangkir, ${lb})`, s: ['sarapan', 'snack'], a: ['teh poci', 'teh tubruk'], sl: '1 poci (±300 ml)' }, [['teh', 300], ['gula', g]]));
  }
  for (const [lb, skm] of [['SKM 1 sdm', 20], ['SKM 2 sdm', 40], ['SKM 3 sdm', 60]]) {
    out.push(it({ n: `Es Teh Susu (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['teh susu', 'es teh susu'], sl: '1 gelas (±300 ml, dengan es)' }, [['teh', 210 - skm * 0.8], ['skm', skm]]));
    out.push(it({ n: `Teh Susu Panas (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['teh susu panas'], sl: '1 gelas (±250 ml)' }, [['teh', 230 - skm * 0.8], ['skm', skm]]));
  }
  for (const [lb, skm, cr] of [['gelas', 35, 10], ['gelas jumbo', 60, 15]]) {
    out.push(it({ n: `Teh Tarik (${lb}, panas)`, s: ['sarapan', 'snack'], a: ['teh tarik', 'teh tarik mamak'], sl: `1 ${lb} (±${lb === 'gelas' ? 250 : 400} ml)` }, [['teh', lb === 'gelas' ? 200 : 330], ['skm', skm], ['creamer_bubuk', cr]]));
    out.push(it({ n: `Es Teh Tarik (${lb})`, s: ['sarapan', 'snack'], a: ['teh tarik', 'es teh tarik'], sl: `1 ${lb} (±${lb === 'gelas' ? 300 : 500} ml, dengan es)` }, [['teh', lb === 'gelas' ? 170 : 290], ['skm', skm], ['creamer_bubuk', cr]]));
  }
  for (const [lb, g] of [['gula 2 sdt', 10], ['gula 3 sdt', 15]]) {
    out.push(it({ n: `Es Lemon Tea Warung (gelas, ${lb})`, a: ['es lemon tea', 'lemon tea'], sl: '1 gelas (±300 ml, dengan es)' }, [['teh', 190], ['lemon', 15], ['gula', g]]));
    out.push(it({ n: `Teh Jahe Panas (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['teh jahe'], sl: '1 gelas (±250 ml)' }, [['teh', 150], ['jahe', 80], ['gula', g]]));
  }

  // 2. Es jeruk & jeruk panas
  for (const sz of [{ l: 'gelas', ml: 250, j: 90, sp: [0, 1, 2, 3] }, { l: 'gelas jumbo', ml: 500, j: 180, sp: [0, 2, 3, 4] }]) {
    for (const sp of sz.sp) {
      out.push(it({ n: `Es Jeruk Peras (${sz.l}, ${sp ? `gula ${sp} sdt` : 'tanpa gula'})`, a: ['es jeruk', 'es jeruk peras', 'jus jeruk peras'], sl: `1 ${sz.l} (±${sz.ml} ml, dengan es)` }, [['jeruk', sz.j], ['gula', sp * 5]]));
    }
  }
  for (const sp of [0, 1, 2]) out.push(it({ n: `Jeruk Panas (gelas, ${sp ? `gula ${sp} sdt` : 'tanpa gula'})`, s: ['sarapan', 'snack'], a: ['jeruk hangat', 'jeruk anget'], sl: '1 gelas (±250 ml)' }, [['jeruk', 80], ['gula', sp * 5]]));

  // 3. Kopi warung
  for (const sp of [0, 1, 2, 3]) {
    const g = sp ? `gula ${sp} sdt` : 'tanpa gula';
    out.push(it({ n: `Kopi Tubruk (gelas, ${g})`, s: ['sarapan', 'snack'], a: ['kopi hitam', 'kopi tubruk', 'kopi item'], sl: '1 gelas (±200 ml)', conf: 'B' }, [['kopi_bubuk', 200], ['gula', sp * 5]]));
    out.push(it({ n: `Es Kopi Hitam Warung (gelas, ${g})`, s: ['sarapan', 'snack'], a: ['es kopi hitam'], sl: '1 gelas (±300 ml, dengan es)' }, [['kopi_bubuk', 200], ['gula', sp * 5]]));
  }
  for (const [lb, skm] of [['SKM 1 sdm', 20], ['SKM 2 sdm', 40], ['SKM 3 sdm', 60]]) {
    out.push(it({ n: `Kopi Susu Warung (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['kopi susu', 'kopi susu panas', 'kopsus'], sl: '1 gelas (±200 ml)' }, [['kopi_bubuk', 180 - skm * 0.8], ['skm', skm]]));
    out.push(it({ n: `Es Kopi Susu Warung (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['es kopi susu', 'es kopsus'], sl: '1 gelas (±300 ml, dengan es)' }, [['kopi_bubuk', 200 - skm * 0.8], ['skm', skm]]));
  }
  for (const [lb, n] of [['1 sachet', 1], ['2 sachet', 2]]) {
    out.push(it({ n: `Kopi Sachet 3in1 Seduh (${lb})`, s: ['sarapan', 'snack'], a: ['kopi sachet', 'kopi instan', 'kopi 3in1', 'kopi saset'], sl: `${lb} (±${20 * n} g) + air` }, [['sachet3in1', 20 * n]]));
    out.push(it({ n: `Es Kopi Sachet 3in1 (${lb})`, s: ['sarapan', 'snack'], a: ['es kopi sachet', 'es kopi instan'], sl: `1 gelas, ${lb} (±${20 * n} g)` }, [['sachet3in1', 20 * n]]));
  }
  out.push(it({ n: 'Kopi Jahe (gelas, gula 2 sdt)', s: ['sarapan', 'snack'], a: ['kopi jahe'], sl: '1 gelas (±200 ml)' }, [['kopi_bubuk', 120], ['jahe', 80], ['gula', 10]]));
  out.push(it({ n: 'Kopi Joss (gelas, gula 2 sdt)', s: ['snack'], a: ['kopi joss', 'kopi arang'], sl: '1 gelas (±200 ml)' }, [['kopi_bubuk', 200], ['gula', 10]]));

  // Es kopi susu gula aren & thai tea gerobak/kekinian generik (ukuran × gula)
  const gen = { m: null, cat: 'Minuman Kekinian', a: ['minuman kekinian', 'gerobak'] };
  const sizes = [{ l: 'Regular', ml: 350, shots: 1 }, { l: 'Large', ml: 500, shots: 1 }];
  const gdrinks = [
    { n: 'Es Kopi Susu Gula Aren Gerobak', k: 'kopsus', sw: [['aren', 25]], ad: [['krimer', 15]], a: ['es kopi susu gula aren', 'kopi susu aren', 'eskosu'] },
    { n: 'Es Kopi Susu Gula Aren SKM Gerobak', k: 'kopsus', sw: [['aren', 15], ['skm', 15]], ad: [['krimer', 15]], a: ['kopi susu gerobak'] },
    { n: 'Thai Tea Gerobak', k: 'tea', ad: [['evap', 30], ['creamer_bubuk', 10]], sw: [['skm', 35]], a: ['thai tea', 'es thai tea', 'dum dum'] },
    { n: 'Thai Green Tea Gerobak', k: 'tea', ad: [['evap', 30], ['creamer_bubuk', 10]], sw: [['skm', 35]], a: ['green thai tea', 'thai green tea'] },
    { n: 'Es Cokelat Gerobak', k: 'nc', ad: [['choc_premix', 30]], sw: [['skm', 15]], a: ['es coklat', 'cokelat kekinian'] },
    { n: 'Es Taro Gerobak', k: 'nc', ad: [['taro', 30]], sw: [['skm', 10]], a: ['es taro'] },
    { n: 'Es Red Velvet Gerobak', k: 'nc', ad: [['redvelvet', 30]], sw: [['skm', 10]], a: ['red velvet'] },
    { n: 'Es Matcha Latte Gerobak', k: 'nc', ad: [['matcha_premix', 25]], sw: [['skm', 10]], a: ['es green tea', 'green tea latte'] },
    { n: 'Es Milo Gerobak', k: 'nc', ad: [['milo', 30]], sw: [['skm', 15]], a: ['es milo'] },
    { n: 'Es Teh Susu Gerobak', k: 'teamilk', mr: 0.3, sw: [['skm', 30]], a: ['teh susu kekinian'] },
  ];
  for (const d of gdrinks) for (const sz of sizes) for (const sg of [SUGAR.normal, SUGAR.less]) {
    const x = cupVariant(gen, { ...d, s: ['snack'] }, sz, 'Iced', sg, 'full');
    x.v = 'kakilima';
    out.push(x);
    if (d.k !== 'kopsus') { // + boba gerobak (60 g)
      const y = drinkItem({ ...W, cat: 'Minuman Kekinian', n: x.n.replace(' Gerobak (', ' Gerobak + Boba ('), a: [...x.a, 'boba'], sl: x.sl, s: ['snack'] },
        [[[[x.kcal, x.p, x.c, x.f], 'base'], 100], ['boba', sz.ml === 350 ? 60 : 75]]);
      y.ref = `${x.ref ?? ''} + boba ${sz.ml === 350 ? 60 : 75} g`.slice(0, 160);
      out.push(y);
    }
  }

  // 4. Es-es dessert per gelas/mangkok (normal & kurang manis)
  const ES = [
    ['Es Cendol', ['es cendol', 'cendol'], [['cendol', 80], ['santan', 100]], [['aren', 40]], [['Durian', ['durian', 40]], ['Nangka', ['nangka', 30]], ['Tape Ketan', ['tape_ketan', 40]]]],
    ['Es Dawet', ['es dawet', 'dawet ayu', 'dawet banjarnegara'], [['cendol', 90], ['santan', 100]], [['aren', 40]], [['Nangka', ['nangka', 30]], ['Tape Ketan', ['tape_ketan', 40]]]],
    ['Es Doger', ['es doger'], [['santan', 80], ['tape', 40], ['alpukat', 30], ['ketan_hitam', 30], ['kelapa_muda', 30], ['pacar_cina', 20]], [['sirup_merah', 25], ['skm', 25]], []],
    ['Es Campur', ['es campur'], [['cincau', 50], ['kolang', 30], ['nata', 30], ['nangka', 20], ['alpukat', 30], ['kelapa_muda', 30]], [['sirup_merah', 30], ['skm', 25]], [['Roti', ['roti', 20]]]],
    ['Es Buah', ['es buah', 'sop buah'], [['melon', 50], ['semangka', 50], ['nanas', 30], ['pepaya', 30], ['nata', 30], ['kelapa_muda', 20]], [['sirup_merah', 30], ['skm', 25]], [['Susu Kental + Keju', ['keju_cheddar', 10]]]],
    ['Es Teler', ['es teler'], [['alpukat', 60], ['nangka', 30], ['kelapa_muda', 50], ['santan', 40]], [['sirup_merah', 20], ['skm', 30]], []],
    ['Es Pisang Ijo', ['es pisang ijo', 'pisang ijo'], [['pisang', 90], ['kulit_pisang_ijo', 50], ['sumsum', 80]], [['sirup_merah', 25], ['skm', 15]], []],
    ['Es Oyen', ['es oyen'], [['kelapa_muda', 30], ['alpukat', 30], ['nangka', 20], ['cincau', 30], ['roti', 15], ['nata', 20]], [['sirup_merah', 25], ['skm', 25]], []],
    ['Es Selendang Mayang', ['selendang mayang'], [['sumsum', 100], ['santan', 80]], [['sirup_merah', 30], ['aren', 10]], []],
    ['Es Kacang Merah', ['es kacang merah', 'es brenebon'], [['kacang_merah_rebus', 70], ['santan', 40]], [['skm', 30], ['aren', 15]], []],
    ['Es Kopyor (kelapa kopyor)', ['es kopyor'], [['kelapa_muda', 80], ['air_kelapa', 80]], [['sirup_merah', 30], ['skm', 15]], []],
    ['Es Cincau Hijau', ['es cincau', 'cincau hijau'], [['cincau_hijau', 100], ['santan', 60]], [['aren', 35]], []],
    ['Es Cincau Hitam Susu', ['es cincau hitam', 'es cincau susu'], [['cincau', 100]], [['skm', 30], ['gula', 5]], []],
    ['Es Sarang Burung (agar-agar)', ['es sarang burung'], [['cincau', 60], ['nata', 30], ['kolang', 30]], [['sirup_merah', 35]], []],
    ['Es Goyobod', ['goyobod'], [['sumsum', 60], ['kelapa_muda', 30], ['alpukat', 20], ['santan', 40]], [['sirup_merah', 20], ['skm', 20], ['aren', 10]], []],
  ];
  for (const [nm, al, base, sweet, adds] of ES) {
    for (const [sl, f] of [['normal', 1], ['kurang manis', 0.5]]) {
      out.push(it({ n: `${nm} (1 gelas, ${sl})`, a: al, sl: '1 gelas/mangkok (±350 ml, dengan es)' }, [...base, ...sweet.map(([k, a]) => [k, a * f])]));
    }
    out.push(it({ n: `${nm} (gelas jumbo/bungkus, normal)`, a: al, sl: '1 gelas jumbo (±500 ml, dengan es)' }, [...base.map(([k, a]) => [k, a * 1.4]), ...sweet.map(([k, a]) => [k, a * 1.4])]));
    for (const [an, [k, a]] of adds) out.push(it({ n: `${nm} + ${an} (1 gelas, normal)`, a: al, sl: '1 gelas/mangkok (±350 ml, dengan es)' }, [...base, ...sweet, [k, a]]));
  }

  // Es kelapa muda
  for (const [lb, add] of [['tanpa gula', []], ['gula/sirup', [['sirup_merah', 25]]], ['sirup + SKM', [['sirup_merah', 20], ['skm', 20]]], ['gula aren', [['aren', 30]]], ['jeruk nipis + gula', [['lemon', 10], ['gula', 15]]]]) {
    out.push(it({ n: `Es Kelapa Muda (gelas, ${lb})`, a: ['es kelapa', 'es degan', 'kelapa muda'], sl: '1 gelas (±350 ml, dengan es)' }, [['air_kelapa', 180], ['kelapa_muda', 60], ...add]));
    out.push(it({ n: `Es Kelapa Muda (1 batok utuh, ${lb})`, a: ['kelapa batok', 'degan utuh', 'kelapa muda utuh'], sl: '1 batok kelapa (±400 ml air + daging)' }, [['air_kelapa', 300], ['kelapa_muda', 120], ...add.map(([k, a]) => [k, a * 1.3])]));
  }

  // 5. Minuman hangat tradisional
  const HOT = [
    ['Wedang Jahe', ['wedang jahe', 'jahe hangat'], [['jahe', 230]], [['gula_aren_padat', 20]], '1 gelas (±250 ml)'],
    ['Wedang Jahe Gula Batu', ['wedang jahe'], [['jahe', 230]], [['gula', 20]], '1 gelas (±250 ml)'],
    ['Wedang Uwuh', ['wedang uwuh'], [['jahe', 230]], [['gula', 25]], '1 gelas (±250 ml)'],
    ['Wedang Ronde', ['ronde', 'wedang ronde'], [['jahe', 200], ['ronde', 80], ['kacang_sangrai', 10], ['kolang', 20]], [['gula_aren_padat', 20]], '1 mangkok (4 butir ronde)'],
    ['Sekoteng', ['sekoteng'], [['jahe', 200], ['kacang_hijau_rebus', 30], ['kacang_sangrai', 10], ['mutiara', 25], ['roti', 15]], [['gula', 20]], '1 mangkok (±300 ml)'],
    ['Bandrek', ['bandrek'], [['jahe', 200], ['kelapa_muda', 15]], [['gula_aren_padat', 25]], '1 gelas (±250 ml)'],
    ['Bandrek Susu', ['bandrek susu'], [['jahe', 170], ['kelapa_muda', 15], ['skm', 25]], [['gula_aren_padat', 15]], '1 gelas (±250 ml)'],
    ['Bajigur', ['bajigur'], [['santan', 150], ['kopi_bubuk', 60], ['kolang', 20]], [['gula_aren_padat', 25]], '1 gelas (±250 ml)'],
    ['Susu Jahe (susu segar)', ['susu jahe', 'jahe susu'], [['susu_full', 180], ['jahe', 60]], [['gula', 10]], '1 gelas (±250 ml)'],
    ['Susu Jahe (SKM)', ['susu jahe', 'jahe susu'], [['jahe', 200], ['skm', 40]], [], '1 gelas (±250 ml)'],
    ['STMJ Telur Kampung (gelas)', ['stmj', 'susu telur madu jahe'], [['jahe', 120], ['skm', 40], ['telur_kuning', 18], ['madu', 15]], [], '1 gelas (±250 ml)'],
    ['Wedang Secang', ['secang', 'wedang secang'], [['jahe', 230]], [['gula', 20]], '1 gelas (±250 ml)'],
    ['Kolak Pisang (kuah santan)', ['kolak', 'kolak pisang'], [['pisang', 100], ['santan', 120]], [['gula_aren_padat', 30]], '1 mangkok (±250 g)'],
    ['Bubur Kacang Hijau', ['burjo', 'bubur kacang ijo', 'kacang hijau'], [['kacang_hijau_rebus', 150], ['santan', 50]], [['gula_aren_padat', 20]], '1 mangkok (±250 g)'],
    ['Bubur Ketan Hitam', ['ketan hitam', 'bubur ketan item'], [['ketan_hitam', 150], ['santan', 50]], [['gula_aren_padat', 20]], '1 mangkok (±250 g)'],
  ];
  for (const [nm, al, base, sweet, sl] of HOT) {
    const isFood = /Kolak|Bubur/.test(nm);
    for (const [lb, f] of sweet.length ? [['normal', 1], ['kurang manis', 0.5]] : [['', 1]]) {
      out.push(it({ n: lb ? `${nm} (${lb})` : nm, a: al, sl, d: isFood ? 0 : 1, s: isFood ? ['sarapan', 'snack'] : ['sarapan', 'snack'] }, [...base, ...sweet.map(([k, a]) => [k, a * f])]));
    }
  }

  // 6. Jus buah warung × pemanis × ukuran
  const JUS = [
    ['Jus Alpukat', 'alpukat', 120, ['jus alpokat', 'jus avocado']], ['Jus Mangga', 'mangga', 170, ['jus mango']], ['Jus Jambu', 'jambu', 160, ['jus jambu merah']],
    ['Jus Sirsak', 'sirsak', 160, ['jus sirsak']], ['Jus Melon', 'melon', 200, ['jus melon']], ['Jus Jeruk', 'jeruk', 200, ['jus jeruk']],
    ['Jus Semangka', 'semangka', 220, ['jus semangka']], ['Jus Buah Naga', 'naga', 180, ['jus dragon fruit']], ['Jus Tomat', 'tomat', 200, ['jus tomat']],
    ['Jus Wortel', 'wortel', 180, ['jus wortel']], ['Jus Stroberi', 'strawberry', 170, ['jus strawberry']], ['Jus Nanas', 'nanas', 180, ['jus nanas']],
    ['Jus Apel', 'apel', 170, ['jus apel']], ['Jus Pepaya', 'pepaya', 180, ['jus pepaya']],
  ];
  const SW = [
    ['tanpa gula', []], ['gula', [['gula', 15]]], ['SKM', [['skm', 25]]], ['gula + SKM', [['gula', 10], ['skm', 25]]],
  ];
  for (const [nm, k, g, al] of JUS) {
    const sws = k === 'alpukat' ? [...SW, ['SKM cokelat', [['skm_coklat', 30]]]] : SW;
    for (const [sz, f, ml] of [['gelas', 1, 300], ['gelas jumbo', 1.5, 450]]) for (const [lb, sw] of sws) {
      out.push(it({ n: `${nm} (${sz}, ${lb})`, a: [...al, 'jus', 'juice'], sl: `1 ${sz} (±${ml} ml)` }, [[k, g * f], ...sw.map(([kk, a]) => [kk, a * f])]));
    }
  }
  // Sop buah & es pop ice
  for (const [lb, f] of [['1 sachet', 1], ['2 sachet', 2]]) {
    out.push(it({ n: `Es Pop Ice Blender (${lb})`, a: ['pop ice', 'es pop ice'], sl: `1 gelas (±300 ml), ${lb}` }, [['popice', 25 * f]]));
    out.push(it({ n: `Es Pop Ice Blender + SKM (${lb})`, a: ['pop ice susu', 'es pop ice'], sl: `1 gelas (±300 ml), ${lb}` }, [['popice', 25 * f], ['skm', 20]]));
  }

  // 7. Cokelat generik
  for (const [sz, ml, f] of [['gelas', 250, 1], ['gelas jumbo', 450, 1.6]]) {
    out.push(it({ n: `Cokelat Panas (${sz}, susu)`, s: ['sarapan', 'snack'], a: ['coklat panas', 'hot chocolate', 'cokelat hangat'], sl: `1 ${sz} (±${ml} ml)` }, [['choc_premix', 25 * f], ['susu_full', 200 * f]]));
    out.push(it({ n: `Cokelat Panas (${sz}, air + SKM)`, s: ['sarapan', 'snack'], a: ['coklat panas', 'hot chocolate'], sl: `1 ${sz} (±${ml} ml)` }, [['choc_premix', 25 * f], ['skm', 20 * f]]));
    out.push(it({ n: `Es Cokelat (${sz}, susu)`, a: ['es coklat', 'iced chocolate'], sl: `1 ${sz} (±${ml + 50} ml, dengan es)` }, [['choc_premix', 25 * f], ['susu_full', 160 * f]]));
    out.push(it({ n: `Es Cokelat (${sz}, air + SKM)`, a: ['es coklat', 'iced chocolate'], sl: `1 ${sz} (±${ml + 50} ml, dengan es)` }, [['choc_premix', 25 * f], ['skm', 20 * f]]));
    out.push(it({ n: `Es Milo Warung (${sz}, SKM)`, a: ['es milo', 'milo es'], sl: `1 ${sz} (±${ml + 50} ml, dengan es)` }, [['milo', 25 * f], ['skm', 20 * f]]));
    out.push(it({ n: `Milo Panas (${sz}, susu)`, s: ['sarapan', 'snack'], a: ['milo panas', 'milo anget'], sl: `1 ${sz} (±${ml} ml)` }, [['milo', 25 * f], ['susu_full', 200 * f]]));
    out.push(it({ n: `Milo Dinosaur (${sz})`, a: ['milo dinosaurus', 'milo dino'], sl: `1 ${sz} (±${ml + 50} ml, dengan es)` }, [['milo', 40 * f], ['skm', 20 * f], ['susu_full', 120 * f]]));
  }
  for (const [lb, skm] of [['SKM 1 sdm', 20], ['SKM 2 sdm', 40]]) {
    out.push(it({ n: `Es Susu Putih (gelas, ${lb})`, a: ['es susu', 'susu es'], sl: '1 gelas (±300 ml, dengan es)' }, [['skm', skm]]));
    out.push(it({ n: `Susu Putih Panas (gelas, ${lb})`, s: ['sarapan', 'snack'], a: ['susu panas', 'susu anget'], sl: '1 gelas (±250 ml)' }, [['skm', skm]]));
    out.push(it({ n: `Es Susu Cokelat (gelas, ${lb.replace('SKM', 'SKM cokelat')})`, a: ['es susu coklat'], sl: '1 gelas (±300 ml, dengan es)' }, [['skm_coklat', skm]]));
  }
  return out;
}
