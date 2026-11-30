/**
 * F5 — Camilan kemasan Indonesia (keripik, ekstrudat, kacang, wafer, cokelat, biskuit, permen).
 * Nilai = estimasi label kategori (conf 'AI'): profil P/K/L per 100 g khas kategori produk
 * (rujukan: label BPOM produk sejenis & USDA SR), dikali berat bersih kemasan.
 * Varian rasa & ukuran mengikuti kemasan yang umum di minimarket.
 */
import { pack } from './f5-util.mjs';

const PR = {
  potato: [6.5, 52, 33],
  potatoLite: [6, 57, 29],
  fabricated: [5, 60, 28],
  cassava: [1.5, 63, 28],
  tempe: [15, 40, 30],
  cornPuff: [6, 63, 25],
  taroNet: [7, 64, 23],
  cornChip: [6.5, 62, 26],
  kacangKulit: [25, 20, 45],
  kacangAtom: [17, 42, 32],
  kacangPolong: [20, 50, 20],
  pilus: [6, 60, 27],
  wafer: [5, 63, 27],
  waferRoll: [5, 68, 23],
  chocMilk: [7.5, 55, 32],
  chocNut: [9, 48, 37],
  chocDark: [7, 50, 35],
  coatedBar: [6, 62, 26],
  sandwich: [5, 70, 21],
  marie: [8, 75, 13],
  cracker: [9, 68, 17],
  cookies: [5.5, 64, 24],
  softBisc: [7, 70, 19],
  pie: [5, 60, 25],
  softCake: [4.5, 60, 20],
  candy: [0, 97, 1],
  milkCandy: [3, 85, 8],
  gummy: [6, 77, 0.2],
  stick: [7, 66, 22],
  makaroni: [8, 60, 25],
  basreng: [10, 45, 30],
  bananaChip: [2.3, 58, 33],
  popcornCaramel: [4, 78, 14],
  seaweed: [30, 20, 35],
  jelly: [0, 16, 0],
};

// [merek, lini, profil, rasa[], ukuran g[], satuan]
const L = [
  ['Chitato', 'Chitato', 'potato', ['Sapi Panggang', 'Ayam Bumbu', 'Keju Supreme', 'Rasa Indomie Goreng', 'Sapi Bumbu Bakar', 'Beef Barbeque'], [15, 35, 68, 120], 'bungkus'],
  ['Chitato', 'Chitato Lite', 'potatoLite', ['Rumput Laut', 'Salmon Teriyaki', 'Ayam Bawang'], [18, 35, 68], 'bungkus'],
  ['Lays', "Lay's", 'potato', ['Classic', 'Rumput Laut', 'Honey Butter'], [35, 68, 120], 'bungkus'],
  ['Potabee', 'Potabee', 'potato', ['Grilled Seaweed', 'Beef BBQ'], [15, 35, 68], 'bungkus'],
  ['Japota', 'Japota', 'potato', ['Honey Butter', 'Sapi Panggang', 'Rumput Laut Jepang', 'Nipis Pedas'], [35, 120], 'bungkus'],
  ['Piattos', 'Piattos', 'fabricated', ['Sapi Panggang', 'Keju', 'Rumput Laut'], [35, 75], 'bungkus'],
  ['Pringles', 'Pringles', 'fabricated', ['Sour Cream & Onion', 'Cheesy Cheese', 'Hot & Spicy', 'Pizza'], [42, 107], 'tabung'],
  ['Qtela', 'Qtela Singkong', 'cassava', ['Original', 'Balado', 'Barbeque'], [25, 60, 180], 'bungkus'],
  ['Qtela', 'Qtela Tempe', 'tempe', ['Original', 'Cabai Rawit'], [25, 55, 165], 'bungkus'],
  ['Kusuka', 'Kusuka Keripik Singkong', 'cassava', ['Original', 'Balado', 'Barbeque'], [60, 180], 'bungkus'],
  ['Maicih', 'Maicih Keripik Singkong Pedas', 'cassava', ['Level 3', 'Level 10'], [100], 'bungkus'],
  ['Maicih', 'Maicih', 'basreng', ['Basreng Pedas Daun Jeruk', 'Gurilem Pedas'], [50, 100], 'bungkus'],
  ['Maicih', 'Maicih Makaroni', 'makaroni', ['Pedas Daun Jeruk', 'Balado'], [50, 100], 'bungkus'],
  ['Taro', 'Taro Net', 'taroNet', ['Seaweed', 'Potato BBQ', 'Spicy Chicken'], [9, 36, 65, 160], 'bungkus'],
  ['Cheetos', 'Cheetos', 'cornPuff', ['Jagung Bakar', 'Keju'], [15, 30], 'bungkus'],
  ['Chiki', 'Chiki Balls', 'cornPuff', ['Keju', 'Cokelat', 'Ayam'], [10, 16, 100], 'bungkus'],
  ['Chiki', 'Chiki Twist', 'cornPuff', ['Jagung Bakar'], [10, 15], 'bungkus'],
  ['Jetz', 'Jetz', 'cornPuff', ['Cokelat', 'Keju'], [16, 55], 'bungkus'],
  ['Twistko', 'Twistko', 'cornPuff', ['Jagung Bakar'], [10, 70], 'bungkus'],
  ['Kusuka', 'Kusuka Keripik Pisang', 'bananaChip', ['Manis', 'Cokelat'], [60, 180], 'bungkus'],
  ['Chuba', 'Chuba Corn Chips', 'cornChip', ['Barbeque', 'Balado', 'Jagung Bakar'], [50], 'bungkus'],
  ['Tao Kae Noi', 'Tao Kae Noi Rumput Laut', 'seaweed', ['Original', 'Hot & Spicy'], [4, 15, 32], 'bungkus'],
  ['Garuda', 'Garuda Kacang Kulit', 'kacangKulit', ['Original', 'Rasa Bawang'], [70, 140], 'bungkus'],
  ['Garuda', 'Garuda Kacang Atom', 'kacangAtom', ['Original', 'Pedas'], [50, 100], 'bungkus'],
  ['Garuda', 'Garuda Rosta Kacang Polong', 'kacangPolong', ['Rasa Barbeque'], [60, 120], 'bungkus'],
  ['Garuda', 'Garuda Pilus', 'pilus', ['Original', 'Pedas', 'Rumput Laut'], [24, 95], 'bungkus'],
  ['Garuda', 'Garuda Kacang Telur', 'kacangAtom', ['Original'], [100, 250], 'bungkus'],
  ['Dua Kelinci', 'Dua Kelinci Kacang Sukro', 'kacangAtom', ['Original', 'Pedas', 'Rumput Laut'], [45, 140], 'bungkus'],
  ['Dua Kelinci', 'Dua Kelinci Kacang Kulit', 'kacangKulit', ['Original', 'Rasa Bawang'], [70, 150], 'bungkus'],
  ['Dua Kelinci', 'Dua Kelinci Tic Tac', 'pilus', ['Original', 'Sapi Panggang', 'Balado'], [20, 80], 'bungkus'],
  ['Dua Kelinci', 'Dua Kelinci Kacang Atom', 'kacangAtom', ['Original', 'Pedas'], [100], 'bungkus'],
  ['Tango', 'Tango Wafer', 'wafer', ['Vanilla Milk', 'Chocolate', 'Strawberry', 'Cheese'], [47, 130, 176], 'bungkus'],
  ['Tango', 'Tango Long Wafer', 'wafer', ['Chocolate', 'Vanilla Milk', 'Cheese'], [10, 20], 'bungkus'],
  ['Tango', 'Tango Waffle', 'wafer', ['Crunchy Chocolate', 'Vanilla Milk'], [25], 'bungkus'],
  ['Nabati', 'Richeese Nabati', 'wafer', ['Keju', 'Cokelat', 'Vanila'], [50, 145], 'bungkus'],
  ['Nabati', 'Nabati Siip', 'wafer', ['Keju', 'Cokelat'], [8, 52], 'bungkus'],
  ['Nabati', 'Nabati Wafer Rolls', 'waferRoll', ['Keju', 'Cokelat'], [16, 42], 'bungkus'],
  ['Richeese', 'Richeese Ahh', 'cornPuff', ['Keju', 'Keju Pedas'], [12, 60], 'bungkus'],
  ['Richeese', 'Richoco Wafer', 'wafer', ['Cokelat'], [8, 50], 'bungkus'],
  ['Roma', 'Superstar', 'pie', ['Cokelat', 'Vanila'], [18], 'batang'],
  ['Roma', 'Roma Malkist Crackers', 'cracker', ['Gula', 'Keju', 'Abon', 'Cokelat'], [27, 105], 'bungkus'],
  ['Roma', 'Roma Slai Olai', 'softBisc', ['Stroberi', 'Nanas', 'Blueberry'], [24, 240], 'bungkus'],
  ['Roma', 'Roma Kelapa', 'softBisc', ['Original'], [27, 300], 'bungkus'],
  ['Roma', 'Roma Marie Susu', 'marie', ['Original'], [27, 230], 'bungkus'],
  ['Roma', 'Roma Sari Gandum', 'cracker', ['Susu & Cokelat', 'Kacang'], [39, 240], 'bungkus'],
  ['Roma', 'Roma Better', 'sandwich', ['Original', 'Caramel'], [9, 100], 'bungkus'],
  ['Oreo', 'Oreo', 'sandwich', ['Strawberry Creme', 'Chocolate Creme', 'Peanut Butter', 'Vanilla Mini'], [28, 119], 'bungkus'],
  ['Oreo', 'Oreo Thins', 'sandwich', ['Vanilla', 'Tiramisu'], [95], 'bungkus'],
  ['Oreo', 'Oreo Wafer Roll', 'waferRoll', ['Vanilla'], [54], 'bungkus'],
  ['Khong Guan', 'Khong Guan', 'cracker', ['Saltcheese', 'Crackers Original'], [100, 200], 'bungkus'],
  ['Khong Guan', 'Khong Guan Assorted Biscuits Merah', 'cookies', ['Kaleng'], [650, 1600], 'kaleng'],
  ['Monde', 'Monde Butter Cookies', 'cookies', ['Original'], [150, 454], 'kaleng'],
  ['Monde', 'Monde Boromon', 'cookies', ['Original'], [80], 'bungkus'],
  ['Monde', 'Monde Genji Pie', 'pie', ['Original'], [55], 'bungkus'],
  ['Nissin', 'Nissin Lemonia', 'cracker', ['Lemon', 'Stroberi'], [27, 150], 'bungkus'],
  ['Nissin', 'Nissin Butter Coconut', 'cookies', ['Original'], [30, 200], 'bungkus'],
  ['Biskuat', 'Biskuat', 'softBisc', ['Original Susu'], [10, 25, 65], 'bungkus'],
  ['Biskuat', 'Biskuat Bolu', 'softCake', ['Cokelat'], [16], 'bungkus'],
  ['Gery', 'Gery Chocolatos Wafer Roll', 'waferRoll', ['Cokelat', 'Matcha', 'Keju'], [16, 48], 'bungkus'],
  ['Gery', 'Gery Saluut Malkist', 'cracker', ['Cokelat', 'Kelapa', 'Keju'], [16, 100], 'bungkus'],
  ['Gery', 'Gery Snack Sereal', 'cookies', ['Cokelat', 'Susu'], [22], 'bungkus'],
  ['Hatari', 'Hatari Malkist', 'cracker', ['Gula', 'Cokelat', 'Kelapa'], [120, 250], 'bungkus'],
  ['Good Time', 'Good Time Cookies', 'cookies', ['Classic Chocochips', 'Double Choc', 'Rainbow Chocochip'], [16, 160], 'bungkus'],
  ['Selamat', 'Selamat Wafer', 'wafer', ['Cokelat', 'Vanila', 'Stroberi'], [13, 200], 'bungkus'],
  ['Nextar', 'Nextar Cookies', 'softCake', ['Brownies', 'Nanas', 'Stroberi'], [42], 'bungkus'],
  ['Fullo', 'Fullo Wafer Stick', 'waferRoll', ['Cokelat', 'Vanila'], [8, 72], 'bungkus'],
  ['Astor', 'Astor Wafer Stick', 'waferRoll', ['Double Chocolate', 'Cappuccino', 'Vanilla'], [16, 40], 'bungkus'],
  ['Delfi', 'Delfi Top', 'coatedBar', ['Chocolate', 'Strawberry'], [9, 18], 'batang'],
  ['Delfi', 'Delfi Cha Cha', 'chocMilk', ['Milk Chocolate', 'Peanut'], [25, 50], 'bungkus'],
  ['Delfi', 'Delfi Chocolate', 'chocMilk', ['Milk', 'Almond'], [30, 75], 'batang'],
  ['SilverQueen', 'SilverQueen', 'chocNut', ['Almond', 'Cashew', 'Fruit & Nut'], [25, 62, 95], 'batang'],
  ['SilverQueen', 'SilverQueen Chunky Bar', 'chocNut', ['Original'], [30, 95], 'batang'],
  ['SilverQueen', 'SilverQueen Very Berry', 'chocMilk', ['Original'], [62], 'batang'],
  ['Cadbury', 'Cadbury Dairy Milk', 'chocMilk', ['Original', 'Fruit & Nut', 'Roast Almond', 'Hazelnut'], [30, 90, 165], 'batang'],
  ['Kitkat', 'Kitkat', 'coatedBar', ['2 Finger', '4 Finger', 'Matcha 4 Finger'], null, 'batang'],
  ['Beng-Beng', 'Beng-Beng', 'coatedBar', ['Share It (mini)'], [9.5], 'batang'],
  ['Top', 'Top Wafer Bar', 'coatedBar', ['Cokelat', 'Stroberi', 'Triple Choco'], [9, 38], 'batang'],
  ['Chocolatos', 'Chocolatos Wafer Roll', 'waferRoll', ['Cokelat', 'Matcha'], [9], 'batang'],
  ['Glico', 'Pocky', 'stick', ['Chocolate', 'Strawberry', 'Matcha', 'Cookies & Cream'], [22, 45], 'kotak'],
  ['Glico', 'Glico Pretz', 'cracker', ['Original', 'Pizza'], [24], 'kotak'],
  ['Choki-Choki', 'Choki-Choki', 'chocMilk', ['Cokelat Pasta', 'Cashew'], [9, 120], 'bungkus'],
  ['Momogi', 'Momogi', 'cornPuff', ['Jagung Bakar', 'Cokelat', 'Keju'], [6, 60], 'bungkus'],
  ['Kopiko', 'Kopiko Permen Kopi', 'candy', ['Original', 'Cappuccino'], [24, 150], 'bungkus'],
  ['Relaxa', 'Relaxa Permen', 'candy', ['Mint', 'Blackcurrant'], [20, 135], 'bungkus'],
  ['Mentos', 'Mentos Roll', 'candy', ['Mint', 'Fruit'], [29], 'roll'],
  ['Yupi', 'Yupi Gummy', 'gummy', ['Strawberry Kiss', 'Burger', 'Bears', 'Gummy Worms'], [15, 120], 'bungkus'],
  ['Milkita', 'Milkita Permen Susu', 'milkCandy', ['Susu', 'Cokelat', 'Stroberi'], [30, 120], 'bungkus'],
  ['Alpenliebe', 'Alpenliebe', 'milkCandy', ['Caramel', 'Strawberry'], [30], 'bungkus'],
  ['Inaco', 'Inaco Nata de Coco Jelly', 'jelly', ['Leci', 'Mangga', 'Stroberi'], [120], 'cup'],
  ['Inaco', 'Inaco Mini Jelly', 'jelly', ['Aneka Buah'], [15], 'cup'],
  ['Okky', 'Okky Jelly Drink', 'jelly', ['Jeruk', 'Anggur', 'Stroberi', 'Leci'], [150], 'pouch'],
  ['Kokola', 'Kokola Egg Roll', 'waferRoll', ['Original', 'Cokelat'], [25, 200], 'bungkus'],
  ['Calbee', 'Calbee Jagabee', 'potato', ['Original', 'Barbeque'], [17, 40], 'bungkus'],
  ['Shoon Fatt', 'Lexus Sandwich Cream Crackers', 'cracker', ['Peanut Butter', 'Chocolate'], [190], 'bungkus'],
];
const KITKAT = { '2 Finger': 17, '4 Finger': 35, 'Matcha 4 Finger': 35 };

// Snack lokal populer berbobot jelas (tanpa varian banyak)
const SINGLE = [
  ['Danisa', 'Danisa Butter Cookies (kaleng)', 'cookies', 454],
  ['Danisa', 'Danisa Butter Cookies (kaleng kecil)', 'cookies', 200],
  ['Astor', 'Astor Wafer Stick Toples', 'waferRoll', 330],
  ['Lays', "Lay's Stax Original", 'fabricated', 100],
];

// Sudah ada di database lama (nama+merek sama) → dilewati
const SKIP = new Set([
  'Chitato Sapi Panggang (35 g)', 'Chitato Sapi Panggang (68 g)', 'Chitato Ayam Bumbu (68 g)',
  "Lay's Classic (68 g)", "Lay's Rumput Laut (68 g)", 'Potabee Grilled Seaweed (68 g)',
  'Pringles Hot & Spicy (107 g)', 'Qtela Singkong Original (60 g)', 'Taro Net Seaweed (65 g)',
]);

const UNIT_LABEL = { bungkus: 'bungkus', tabung: 'tabung', batang: 'batang', kaleng: 'kaleng', kotak: 'kotak', roll: 'roll', cup: 'cup', pouch: 'pouch' };

export function items() {
  const out = [];
  for (const [m, line, pk, flavors, sizes, unit] of L) {
    for (const fl of flavors) {
      const ss = sizes ?? [KITKAT[fl]];
      for (const g of ss) {
        const nm = line === 'Kitkat' ? `Kitkat ${fl} (${g} g)` : `${line} ${fl} (${g} g)`;
        if (SKIP.has(nm)) continue;
        const big = g >= 150;
        out.push(pack({
          m, cat: 'Camilan kemasan', n: nm, s: ['snack'],
          sl: `1 ${UNIT_LABEL[unit]} (${g} g)${big ? ' — kemasan besar, sesuaikan gram' : ''}`,
          a: [m.toLowerCase(), line.toLowerCase(), 'snack', 'jajan'],
        }, PR[pk], g));
      }
    }
  }
  for (const [m, n, pk, g] of SINGLE) {
    out.push(pack({ m, cat: 'Camilan kemasan', n: `${n} (${g} g)`, s: ['snack'], sl: `1 kemasan (${g} g)`, a: [m.toLowerCase(), 'snack'] }, PR[pk], g));
  }
  return out;
}
