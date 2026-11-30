/**
 * F5 — Frozen food kemasan (nugget, sosis, bakso, dimsum, kentang) & es krim per stik/cup.
 * Frozen: nilai per pcs/sajian SETELAH dimasak (goreng: + minyak terserap ±8–10% berat;
 * air fryer: tanpa minyak tambahan). Profil per 100 g dari label kategori/USDA, conf 'AI'.
 * Es krim: profil per 100 g kategori (stik berlapis cokelat, cone, es susu, es buah, mochi) × berat bersih.
 */
import { pack } from './f5-util.mjs';

const PR = {
  nugget: [12.5, 17, 13],
  karaage: [16, 12, 13],
  stick: [12, 18, 13],
  wing: [17, 8, 15],
  katsu: [14, 16, 13],
  sosisAyam: [11, 7, 15],
  sosisSapi: [11, 5, 22],
  bakso: [11, 10, 9],
  baksoIkan: [9, 12, 2],
  dimsum: [10, 18, 8],
  otak: [8, 22, 8],
  burger: [15, 6, 18],
  smoked: [17, 3, 8],
  fries: [3.4, 30, 8],
  // es krim
  magnum: [4, 30, 20],
  cone: [4, 36, 14],
  dairyStick: [3, 27, 9],
  milkIce: [3, 22, 4.5],
  waterIce: [0.1, 22, 0.2],
  mochi: [3, 38, 6.5],
  cup: [3.5, 24, 11],
  feast: [4, 30, 19],
};
const OIL = [0, 0, 100];
const r1 = (x) => Math.round(x * 10) / 10;
function fried(prof, oilPct) {
  // tambahkan minyak terserap oilPct% berat
  const k = 100 / (100 + oilPct);
  return [r1(prof[0] * k), r1(prof[1] * k), r1((prof[2] + oilPct) * k)];
}

// [merek, produk, profil, gram/pcs, pcs per sajian label, metode: 'goreng'|'rebus'|'panggang']
const F = [
  ['Fiesta', 'Fiesta Spicy Chicken Nugget', 'nugget', 17, 4, 'goreng'],
  ['Fiesta', 'Fiesta Chicken Karaage', 'karaage', 20, 4, 'goreng'],
  ['Fiesta', 'Fiesta Chicken Stick', 'stick', 15, 5, 'goreng'],
  ['Fiesta', 'Fiesta Chicken Strips', 'katsu', 25, 3, 'goreng'],
  ['Fiesta', 'Fiesta Chicken Nugget Bintang', 'nugget', 15, 5, 'goreng'],
  ['So Good', 'So Good Chicken Karaage', 'karaage', 20, 4, 'goreng'],
  ['So Good', 'So Good Spicy Wing', 'wing', 30, 3, 'goreng'],
  ['So Good', 'So Good Chicken Stick', 'stick', 15, 5, 'goreng'],
  ['So Good', 'So Good Chicken Katsu', 'katsu', 70, 1, 'goreng'],
  ['So Good', 'So Good Bakso Sapi', 'bakso', 10, 8, 'rebus'],
  ['So Good', 'So Good Sosis Sapi', 'sosisSapi', 25, 2, 'goreng'],
  ['Champ', 'Champ Sosis Sapi', 'sosisSapi', 20, 3, 'goreng'],
  ['Champ', 'Champ Chicken Nugget Stick', 'stick', 15, 5, 'goreng'],
  ['Champ', 'Champ Bakso Sapi', 'bakso', 10, 8, 'rebus'],
  ['Belfoods', 'Belfoods Favorite Chicken Nugget', 'nugget', 17, 4, 'goreng'],
  ['Belfoods', 'Belfoods Uenaak Chicken Nugget', 'nugget', 15, 5, 'goreng'],
  ['Belfoods', 'Belfoods Royal Spicy Wing', 'wing', 30, 3, 'goreng'],
  ['Belfoods', 'Belfoods Sosis Sapi Bakar', 'sosisSapi', 35, 2, 'panggang'],
  ['Kanzler', 'Kanzler Cocktail Sosis', 'sosisSapi', 10, 5, 'goreng'],
  ['Bernardi', 'Bernardi Burger Sapi', 'burger', 50, 1, 'panggang'],
  ['Bernardi', 'Bernardi Smoked Beef', 'smoked', 20, 2, 'panggang'],
  ['Bernardi', 'Bernardi Beef Bratwurst', 'sosisSapi', 50, 1, 'panggang'],
  ['Bernardi', 'Bernardi Chicken Frankfurter', 'sosisAyam', 40, 1, 'panggang'],
  ['Minaku', 'Minaku Siomay Ikan', 'dimsum', 20, 4, 'rebus'],
  ['Minaku', 'Minaku Bakso Ikan', 'baksoIkan', 10, 8, 'rebus'],
  ['Minaku', 'Minaku Otak-otak', 'otak', 20, 4, 'goreng'],
  ['Minaku', 'Minaku Dimsum Ayam', 'dimsum', 20, 4, 'rebus'],
  ['Sunny Gold', 'Sunny Gold Chicken Nugget', 'nugget', 17, 4, 'goreng'],
  ['Sunny Gold', 'Sunny Gold Chicken Karaage', 'karaage', 20, 4, 'goreng'],
  ['Shifudo', 'Shifudo Siomay Ayam', 'dimsum', 25, 4, 'rebus'],
  ['Shifudo', 'Shifudo Hakau Udang', 'dimsum', 20, 4, 'rebus'],
  ['Shifudo', 'Shifudo Lumpia Kulit Tahu', 'otak', 25, 3, 'goreng'],
  ['Kimbo', 'Kimbo Sosis Ayam', 'sosisAyam', 20, 3, 'goreng'],
  ['Kimbo', 'Kimbo Sosis Sapi', 'sosisSapi', 20, 3, 'goreng'],
  ['Kimbo', 'Kimbo Bakso Sapi', 'bakso', 10, 8, 'rebus'],
  ['Golden Farm', 'Golden Farm French Fries Shoestring', 'fries', 100, 1, 'goreng'],
  ['Golden Farm', 'Golden Farm French Fries Crinkle', 'fries', 100, 1, 'goreng'],
];

// [merek, produk, profil, gram]
const IC = [
  ['Walls', 'Magnum Classic', 'magnum', 80],
  ['Walls', 'Magnum Almond', 'magnum', 80],
  ['Walls', 'Magnum White', 'magnum', 80],
  ['Walls', 'Magnum Mini Classic', 'magnum', 45],
  ['Walls', 'Cornetto Classic Vanilla', 'cone', 65],
  ['Walls', 'Cornetto Chocolate', 'cone', 65],
  ['Walls', 'Cornetto Silverqueen', 'cone', 70],
  ['Walls', 'Cornetto Mini', 'cone', 35],
  ['Walls', 'Paddle Pop Rainbow Shots', 'waterIce', 50],
  ['Walls', 'Paddle Pop Choco Magma', 'dairyStick', 50],
  ['Walls', 'Paddle Pop Trico', 'milkIce', 45],
  ['Walls', 'Paddle Pop Banana Boat', 'dairyStick', 50],
  ['Walls', 'Feast Chocolate', 'feast', 65],
  ['Walls', 'Feast Vanilla', 'feast', 65],
  ['Walls', 'Viennetta Vanilla (1 potong)', 'feast', 50],
  ['Walls', 'Walls Selection Vanilla (1 scoop)', 'cup', 50],
  ['Walls', 'Walls Selection Cokelat (1 scoop)', 'cup', 50],
  ['Walls', 'Walls Selection Neapolitan (1 scoop)', 'cup', 50],
  ['Campina', 'Campina Hula Hula', 'dairyStick', 55],
  ['Campina', 'Campina Concerto Vanilla Cokelat', 'cone', 75],
  ['Campina', 'Campina Bazooka', 'milkIce', 55],
  ['Campina', 'Campina Ice Cream Cup Vanilla', 'cup', 60],
  ['Campina', 'Campina Ice Cream Cup Cokelat', 'cup', 60],
  ['Campina', 'Campina Ice Cream Cup Stroberi', 'cup', 60],
  ['Campina', 'Campina Ice Cream Tub Vanilla (1 scoop)', 'cup', 50],
  ['Campina', 'Campina Ice Cream Tub Neapolitan (1 scoop)', 'cup', 50],
  ['Aice', 'Aice Mochi Vanilla', 'mochi', 45],
  ['Aice', 'Aice Mochi Cokelat', 'mochi', 45],
  ['Aice', 'Aice Milk Stick', 'milkIce', 50],
  ['Aice', 'Aice Chocolate Crispy', 'magnum', 60],
  ['Aice', 'Aice Strawberry Crispy', 'magnum', 60],
  ['Aice', 'Aice Sweet Corn', 'milkIce', 60],
  ['Aice', 'Aice Mango Slush', 'waterIce', 65],
  ['Aice', 'Aice Semangka', 'waterIce', 60],
  ['Aice', 'Aice Sundae Cup Cokelat', 'cup', 100],
  ['Aice', 'Aice Cone Cokelat', 'cone', 65],
  ['Glico', 'Glico Wings Frostbite', 'dairyStick', 60],
];

export function items() {
  const out = [];
  for (const [m, n, pk, g, nps, met] of F) {
    const base = { m, cat: 'Frozen food', s: ['utama', 'snack'], a: [m.toLowerCase(), 'frozen food'] };
    const variants = met === 'goreng'
      ? [['digoreng', fried(PR[pk], 9)], ['air fryer', PR[pk]]]
      : [[met === 'rebus' ? 'direbus/kukus' : 'dipanggang', PR[pk]]];
    for (const [cara, prof] of variants) {
      const gg = met === 'goreng' && cara === 'digoreng' ? Math.round(g * 1.09) : g;
      if (nps > 1) out.push(pack({ ...base, n: `${n} (1 pcs, ${cara})`, sl: `1 pcs (±${gg} g)` }, prof, gg));
      out.push(pack({ ...base, n: `${n} (${nps > 1 ? nps + ' pcs' : '1 sajian'}, ${cara})`, sl: `${nps > 1 ? nps + ' pcs' : '1 sajian'} (±${gg * nps} g)` }, prof, gg * nps));
    }
  }
  for (const [m, n, pk, g] of IC) {
    const unit = /scoop/.test(n) ? '1 scoop' : /potong/.test(n) ? '1 potong' : /Cup|Sundae/.test(n) ? '1 cup' : /Cornetto|Cone|Concerto/.test(n) ? '1 cone' : '1 stik';
    out.push(pack({ m, cat: 'Es krim', n: `${n} (${g} g)`, s: ['snack'], sl: `${unit} (±${g} g)`, a: [m.toLowerCase(), 'es krim', 'ice cream'] }, PR[pk], g));
  }
  return out;
}
