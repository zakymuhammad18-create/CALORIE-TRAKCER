/**
 * F5 — Kemasan tambahan: biskuit/wafer/cokelat impor populer, yogurt, keju, olesan & selai,
 * kental manis, santan, kecap/saus/minyak per sdm, makanan kaleng, roti kemasan (non Sari Roti).
 * Nilai = estimasi label kategori (conf 'AI'), profil P/K/L per 100 g/ml × berat sajian/kemasan.
 */
import { pack } from './f5-util.mjs';

const PR = {
  chocoPie: [4.5, 62, 20],
  biscuitCream: [6, 66, 22],
  stickCookie: [7, 64, 24],
  marie: [8, 75, 13],
  cracker: [8.5, 66, 20],
  wafer: [5, 63, 27],
  bueno: [8.6, 50, 37],
  kinderChoc: [8.7, 53, 35],
  yogurtCup: [3.5, 14, 2.5],
  greek: [8, 10, 3.5],
  yogurtPlain: [3.5, 5, 3.3],
  cheeseProc: [17, 7, 26],
  mozza: [20, 4, 20],
  margarin: [0.2, 0.5, 80],
  butter: [0.9, 0.1, 81],
  jam: [0.3, 65, 0.1],
  srikaya: [3, 55, 10],
  meses: [4, 70, 21],
  peanutButter: [24, 20, 50],
  chocoSpread: [5, 58, 31],
  skm: [7.9, 54.4, 8.7],
  skmChoco: [7, 57, 8],
  santan: [2.3, 5.5, 24],
  kecapManis: [3, 62, 0.1],
  kecapAsin: [6, 6, 0.1],
  sambal: [1, 23, 0.5],
  sausTomat: [1.2, 25, 0.1],
  mayo: [1, 8, 65],
  minyak: [0, 0, 100],
  tiram: [1.5, 20, 0.2],
  kaldu: [10, 40, 3],
  kornet: [16, 4, 15],
  sarden: [17, 4, 9],
  tunaOil: [25, 0, 8],
  tunaBrine: [25, 0, 1],
  rotiIsi: [7, 50, 14],
};

// [merek, lini, profil, varian[], ukuran[], satuan, kategori, label ukuran?]
const L = [
  ['Lotte', 'Lotte Choco Pie', 'chocoPie', ['Original', 'Banana'], [28, 168], 'bungkus', 'Camilan kemasan'],
  ['Orion', 'Orion Choco Pie', 'chocoPie', ['Original'], [30, 180], 'bungkus', 'Camilan kemasan'],
  ['Meiji', 'Hello Panda', 'biscuitCream', ['Cokelat', 'Stroberi', 'Susu'], [22, 50], 'bungkus', 'Camilan kemasan'],
  ['Meiji', 'Yan Yan', 'biscuitCream', ['Cokelat', 'Stroberi'], [44], 'cup', 'Camilan kemasan'],
  ['Lotte', "Koala's March", 'biscuitCream', ['Cokelat', 'Stroberi'], [37], 'kotak', 'Camilan kemasan'],
  ['Lotte', 'Pepero', 'stickCookie', ['Original', 'Almond', 'White Cookie'], [32, 47], 'kotak', 'Camilan kemasan'],
  ['Regal', 'Regal Marie', 'marie', ['Original'], [115, 230], 'bungkus', 'Camilan kemasan'],
  ['Mayora', 'Tini Wini Biti', 'cracker', ['Original', 'Keju'], [20, 100], 'bungkus', 'Camilan kemasan'],
  ['Mayora', 'Goriorio', 'biscuitCream', ['Original'], [37, 137], 'bungkus', 'Camilan kemasan'],
  ['Nissin', 'Nissin Wafers', 'wafer', ['Cokelat', 'Vanila', 'Stroberi', 'Keju'], [20, 100], 'bungkus', 'Camilan kemasan'],
  ['Ritz', 'Ritz Crackers', 'cracker', ['Original', 'Cheese Sandwich'], [28, 100], 'bungkus', 'Camilan kemasan'],
  ['Kinder', 'Kinder Bueno', 'bueno', ['Original', 'White'], [43], 'bungkus', 'Camilan kemasan'],
  ['Kinder', 'Kinder Chocolate', 'kinderChoc', ['Original'], [12.5, 50], 'batang', 'Camilan kemasan'],
  ['Cimory', 'Cimory Yogurt Cup', 'yogurtCup', ['Plain Sweet', 'Strawberry', 'Blueberry', 'Lychee'], [120], 'cup', 'Susu & olahan'],
  ['Heavenly Blush', 'Heavenly Blush Greek Yogurt', 'greek', ['Strawberry', 'Blueberry', 'Peach'], [100], 'cup', 'Susu & olahan'],
  ['Biokul', 'Biokul Set Yogurt', 'yogurtCup', ['Plain', 'Strawberry', 'Blueberry'], [80], 'cup', 'Susu & olahan'],
  ['Biokul', 'Biokul Plain Yogurt Tanpa Gula', 'yogurtPlain', ['Original'], [125], 'cup', 'Susu & olahan'],
  ['Kraft', 'Kraft Cheddar', 'cheeseProc', ['Original'], [20, 35], 'potong', 'Susu & olahan'],
  ['Kraft', 'Kraft Singles', 'cheeseProc', ['Original'], [17], 'lembar', 'Susu & olahan'],
  ['Prochiz', 'Prochiz Gold Cheddar', 'cheeseProc', ['Original'], [20], 'potong', 'Susu & olahan'],
  ['Prochiz', 'Prochiz Mozzarella', 'mozza', ['Original'], [30], 'parut', 'Susu & olahan'],
  ['Meg', 'Meg Cheese Cheddar', 'cheeseProc', ['Original'], [20], 'potong', 'Susu & olahan'],
  ['Blue Band', 'Blue Band Margarin Serbaguna', 'margarin', ['Original'], [10], 'sdm', 'Bahan & bumbu dapur'],
  ['Filma', 'Filma Margarin', 'margarin', ['Original'], [10], 'sdm', 'Bahan & bumbu dapur'],
  ['Palmia', 'Palmia Margarin', 'margarin', ['Original'], [10], 'sdm', 'Bahan & bumbu dapur'],
  ['Anchor', 'Anchor Butter Salted', 'butter', ['Original'], [10], 'sdm', 'Bahan & bumbu dapur'],
  ['Wijsman', 'Wijsman Butter', 'butter', ['Original'], [10], 'sdm', 'Bahan & bumbu dapur'],
  ['Morin', 'Morin Selai', 'jam', ['Stroberi', 'Nanas', 'Blueberry'], [20], 'sdm', 'Olesan & selai'],
  ['Morin', 'Morin Srikaya', 'srikaya', ['Pandan'], [20], 'sdm', 'Olesan & selai'],
  ['Ceres', 'Ceres Meses Classic', 'meses', ['Original'], [10], 'sdm', 'Olesan & selai'],
  ['Ceres', 'Ceres Hagelslag', 'meses', ['Original'], [10], 'sdm', 'Olesan & selai'],
  ['Skippy', 'Skippy Selai Kacang', 'peanutButter', ['Creamy', 'Chunky'], [16], 'sdm', 'Olesan & selai'],
  ['Bonne Maman', 'Bonne Maman Selai', 'jam', ['Stroberi'], [20], 'sdm', 'Olesan & selai'],
  ['Ovomaltine', 'Ovomaltine Crunchy Cream', 'chocoSpread', ['Original'], [15], 'sdm', 'Olesan & selai'],
  ['Frisian Flag', 'Frisian Flag Kental Manis Sachet', 'skm', ['Putih'], [40], 'sachet', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag Kental Manis Sachet', 'skmChoco', ['Cokelat'], [40], 'sachet', 'Susu & olahan'],
  ['Indomilk', 'Indomilk Kental Manis', 'skm', ['Putih'], [40, 30], 'sachet', 'Susu & olahan'],
  ['Indomilk', 'Indomilk Kental Manis', 'skmChoco', ['Cokelat'], [40, 30], 'sachet', 'Susu & olahan'],
  ['Carnation', 'Carnation Kental Manis', 'skm', ['Putih'], [30], 'sdm', 'Susu & olahan'],
  ['Omela', 'Omela Kental Manis', 'skm', ['Putih', 'Cokelat'], [40], 'sachet', 'Susu & olahan'],
  ['Kara', 'Kara Santan Kelapa', 'santan', ['Original'], [65, 200, 15], 'kemasan', 'Bahan & bumbu dapur'],
  ['Sasa', 'Sasa Santan Cair', 'santan', ['Original'], [65], 'kemasan', 'Bahan & bumbu dapur'],
  ['Bango', 'Bango Kecap Manis', 'kecapManis', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['ABC', 'ABC Kecap Manis', 'kecapManis', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Sedaap', 'Sedaap Kecap Manis', 'kecapManis', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Indofood', 'Indofood Kecap Manis', 'kecapManis', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['ABC', 'ABC Kecap Asin', 'kecapAsin', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['ABC', 'ABC Sambal Asli', 'sambal', ['Original'], [15, 9], 'sdm', 'Bahan & bumbu dapur'],
  ['Indofood', 'Indofood Sambal Pedas', 'sambal', ['Original'], [15, 9], 'sdm', 'Bahan & bumbu dapur'],
  ['Del Monte', 'Del Monte Saus Sambal', 'sambal', ['Original', 'Extra Hot'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Sasa', 'Sasa Saus Sambal', 'sambal', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['ABC', 'ABC Saus Tomat', 'sausTomat', ['Original'], [15, 9], 'sdm', 'Bahan & bumbu dapur'],
  ['Del Monte', 'Del Monte Saus Tomat', 'sausTomat', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Mayumi', 'Mayumi Mayonnaise', 'mayo', ['Original', 'Pedas'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Maestro', 'Maestro Mayonnaise', 'mayo', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Saori', 'Saori Saus Tiram', 'tiram', ['Original'], [15], 'sdm', 'Bahan & bumbu dapur'],
  ['Royco', 'Royco Kaldu Bubuk', 'kaldu', ['Ayam', 'Sapi'], [5], 'sdt', 'Bahan & bumbu dapur'],
  ['Masako', 'Masako Kaldu Bubuk', 'kaldu', ['Ayam', 'Sapi'], [5], 'sdt', 'Bahan & bumbu dapur'],
  ['Bimoli', 'Bimoli Minyak Goreng', 'minyak', ['Klasik'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Filma', 'Filma Minyak Goreng', 'minyak', ['Original'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Sania', 'Sania Minyak Goreng', 'minyak', ['Original'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Tropical', 'Tropical Minyak Goreng', 'minyak', ['Original'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Fortune', 'Fortune Minyak Goreng', 'minyak', ['Original'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Sunco', 'Sunco Minyak Goreng', 'minyak', ['Original'], [13.5], 'sdm', 'Bahan & bumbu dapur'],
  ['Pronas', 'Pronas Kornet Sapi', 'kornet', ['Original'], [30, 198], 'porsi', 'Makanan kaleng'],
  ['Cip', 'Cip Kornet Sapi', 'kornet', ['Original'], [30, 198], 'porsi', 'Makanan kaleng'],
  ['Bernardi', 'Bernardi Kornet Sapi', 'kornet', ['Original'], [30, 198], 'porsi', 'Makanan kaleng'],
  ['ABC', 'ABC Sarden', 'sarden', ['Saus Tomat', 'Saus Cabai'], [77, 155], 'porsi', 'Makanan kaleng'],
  ['Botan', 'Botan Sardines Saus Tomat', 'sarden', ['Original'], [77, 155], 'porsi', 'Makanan kaleng'],
  ['Maya', 'Maya Sardines', 'sarden', ['Saus Tomat', 'Saus Cabai'], [77, 155], 'porsi', 'Makanan kaleng'],
  ['Ayam Brand', 'Ayam Brand Tuna Dalam Minyak', 'tunaOil', ['Original'], [75, 150], 'porsi', 'Makanan kaleng'],
  ['Ayam Brand', 'Ayam Brand Tuna Dalam Air', 'tunaBrine', ['Original'], [75, 150], 'porsi', 'Makanan kaleng'],
  ['Ayam Brand', 'Ayam Brand Tuna Sambal', 'tunaOil', ['Original'], [75], 'porsi', 'Makanan kaleng'],
  ['Aoka', 'Aoka Roti Panggang', 'rotiIsi', ['Durian', 'Pandan', 'Srikaya', 'Blueberry', 'Stroberi', 'Tiramisu'], [65], 'pcs', 'Roti kemasan'],
];

const unitLabel = (u, g, d) => {
  if (u === 'porsi' && g <= 40) return `2 sdm (±${g} g)`;
  if (u === 'sdm' && g < 10) return `1 sachet (±${g} g)`;
  if (u === 'porsi') return g <= 80 ? `½ kaleng (±${g} g)` : `1 kaleng (±${g} g)`;
  if (u === 'sdm' || u === 'sdt') return `1 ${u} (±${g} ${d ? 'ml' : 'g'})`;
  if (u === 'kemasan' && g <= 15) return `1 sdm (±${g} ml)`;
  return `1 ${u} (${g} ${d ? 'ml' : 'g'})`;
};
const LIQ = new Set(['santan', 'kecapManis', 'kecapAsin', 'minyak']);

export function items() {
  const out = [];
  for (const [m, line, pk, vars, sizes, unit, cat] of L) {
    for (const v of vars) {
      for (const g of sizes) {
        const base = v === 'Original' ? line : `${line} ${v}`;
        const isLiq = LIQ.has(pk) && pk !== 'minyak';
        const tag = unit === 'sdm' && g < 10 ? '(1 sachet)'
          : unit === 'porsi' && g <= 40 ? '(2 sdm)'
          : unit === 'sdm' || unit === 'sdt' || (unit === 'kemasan' && g <= 15)
          ? `(${unit === 'sdt' ? '1 sdt' : '1 sdm'})`
          : unit === 'porsi' ? (g <= 80 ? '(½ kaleng)' : '(1 kaleng)')
          : `(${g} ${isLiq ? 'ml' : 'g'})`;
        const dupSize = false ? ` ${g} ${isLiq ? 'ml' : 'g'}` : '';
        out.push(pack({
          m, cat, n: `${base} ${tag}${dupSize ? ` ±${dupSize.trim()}` : ''}`,
          s: cat === 'Camilan kemasan' ? ['snack'] : cat === 'Roti kemasan' ? ['sarapan', 'snack'] : cat === 'Susu & olahan' ? ['sarapan', 'snack'] : ['utama'],
          sl: unitLabel(unit, g, isLiq), a: [m.toLowerCase()],
        }, PR[pk], g));
      }
    }
  }
  return out;
}
