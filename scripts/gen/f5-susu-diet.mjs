/**
 * F5 — Susu bubuk, minuman sereal (Energen dkk.), oat & sereal sarapan, bar sereal,
 * produk diet/diabetes (Tropicana Slim, Diabetasol, Entrasol, WRP) dan suplemen protein lokal.
 * Nilai per sajian label (takaran sendok/sachet) = estimasi label kategori (conf 'AI').
 * Sereal & oat juga diberi varian "+ susu full cream" (susu 61 kkal/100 ml).
 */
import { pack } from './f5-util.mjs';

const PR = {
  milkPowderFull: [25, 39, 26],
  growMilk: [16, 60, 17],
  hiCalSkim: [30, 52, 5],
  teenMilk: [18, 62, 7],
  momMilk: [17, 63, 7],
  malted: [9, 74, 8],
  cerealDrink: [9, 70, 7.5],
  oat: [13, 67, 7],
  oat3in1: [8, 72, 9],
  cereal: [7, 80, 4],
  cerealWholegrain: [9, 75, 4.5],
  oatBar: [7, 64, 20],
  soyBar: [14, 45, 24],
  fitbar: [5, 72, 13],
  sweetener: [0, 95, 0],
  diabetMilk: [18, 58, 12],
  slimSkim: [33, 52, 1],
  syrupLow: [0, 8, 0],
  entrasol: [20, 58, 10],
  dietShake: [30, 50, 6],
  gainMass: [20, 68, 4],
  whey: [72, 10, 5],
  lowFatMilkRTD: [3.2, 7, 1],
  proteinRTD: [5, 6, 1.2],
};
const SUSU = [3.2, 4.8, 3.3]; // per 100 ml

// [merek, nama, profil, gram per sajian, label sajian, kategori, varian+susu?]
const P = [
  ['Dancow', 'Dancow Fortigro Full Cream', 'milkPowderFull', 27, '4 sdm (27 g)', 'Susu & olahan'],
  ['Dancow', 'Dancow Fortigro Cokelat', 'growMilk', 27, '4 sdm (27 g)', 'Susu & olahan'],
  ['Dancow', 'Dancow 1+ Madu', 'growMilk', 40, '3 sdtk takar (40 g)', 'Susu & olahan'],
  ['Dancow', 'Dancow 1+ Vanila', 'growMilk', 40, '3 sdtk takar (40 g)', 'Susu & olahan'],
  ['Dancow', 'Dancow 3+ Cokelat', 'growMilk', 40, '3 sdtk takar (40 g)', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag 123 Madu', 'growMilk', 40, '4 sdk takar (40 g)', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag 123 Vanila', 'growMilk', 40, '4 sdk takar (40 g)', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag 456 Madu', 'growMilk', 40, '4 sdk takar (40 g)', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag Bubuk Full Cream', 'milkPowderFull', 27, '4 sdm (27 g)', 'Susu & olahan'],
  ['Frisian Flag', 'Frisian Flag Bubuk Cokelat', 'growMilk', 27, '4 sdm (27 g)', 'Susu & olahan'],
  ['SGM', 'SGM Eksplor 1+ Madu', 'growMilk', 40, '4 sdk takar (40 g)', 'Susu & olahan'],
  ['SGM', 'SGM Eksplor 3+ Vanila', 'growMilk', 40, '4 sdk takar (40 g)', 'Susu & olahan'],
  ['Anlene', 'Anlene Gold Vanila', 'hiCalSkim', 30, '3 sdm (30 g)', 'Susu & olahan'],
  ['Anlene', 'Anlene Gold Cokelat', 'hiCalSkim', 30, '3 sdm (30 g)', 'Susu & olahan'],
  ['Anlene', 'Anlene Actifit Vanila', 'hiCalSkim', 30, '3 sdm (30 g)', 'Susu & olahan'],
  ['Anlene', 'Anlene Actifit Mocca', 'hiCalSkim', 30, '3 sdm (30 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo Teen Cokelat', 'teenMilk', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo Teen Vanila Caramel', 'teenMilk', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo School Cokelat', 'teenMilk', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo Active Cokelat', 'teenMilk', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo Gold Vanila', 'hiCalSkim', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Hilo', 'Hilo Gold Cokelat', 'hiCalSkim', 35, '3 sdm (35 g)', 'Susu & olahan'],
  ['Boneeto', 'Boneeto Cokelat', 'teenMilk', 32, '3 sdm (32 g)', 'Susu & olahan'],
  ['Boneeto', 'Boneeto Vanila', 'teenMilk', 32, '3 sdm (32 g)', 'Susu & olahan'],
  ['Prenagen', 'Prenagen Mommy Cokelat', 'momMilk', 40, '4 sdm (40 g)', 'Susu & olahan'],
  ['Prenagen', 'Prenagen Mommy Vanila', 'momMilk', 40, '4 sdm (40 g)', 'Susu & olahan'],
  ['Prenagen', 'Prenagen Mommy Mocca', 'momMilk', 40, '4 sdm (40 g)', 'Susu & olahan'],
  ['Milo', 'Milo Bubuk (3 sdm)', 'malted', 30, '3 sdm (30 g)', 'Minuman sachet', true],
  ['Ovaltine', 'Ovaltine Classic', 'malted', 30, '3 sdm (30 g)', 'Minuman sachet', true],
  ['Energen', 'Energen Vanila', 'cerealDrink', 30, '1 sachet (30 g)', 'Minuman sachet'],
  ['Nestle', 'Nestum 3in1 Original', 'cerealDrink', 28, '1 sachet (28 g)', 'Minuman sachet'],
  ['Quaker', 'Quaker Oat Quick Cooking', 'oat', 40, '4 sdm (40 g kering)', 'Roti & sereal', true],
  ['Quaker', 'Quaker Instant Oatmeal', 'oat', 40, '4 sdm (40 g kering)', 'Roti & sereal', true],
  ['Quaker', 'Quaker 3in1 Cokelat', 'oat3in1', 28, '1 sachet (28 g)', 'Roti & sereal'],
  ['Quaker', 'Quaker 3in1 Original', 'oat3in1', 28, '1 sachet (28 g)', 'Roti & sereal'],
  ['Quaker', 'Quaker 3in1 Vanila', 'oat3in1', 28, '1 sachet (28 g)', 'Roti & sereal'],
  ['Nestle', 'Koko Krunch', 'cereal', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Nestle', 'Honey Stars', 'cereal', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Nestle', 'Fitness Original', 'cerealWholegrain', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Nestle', 'Gold Corn Flakes', 'cereal', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Simba', 'Simba Choco Chips', 'cereal', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Simba', 'Simba Choco Chips Stroberi', 'cereal', 30, '1 mangkuk (30 g)', 'Roti & sereal', true],
  ['Naraya', 'Naraya Oat Choco Original', 'oatBar', 15, '1 pcs (15 g)', 'Camilan kemasan'],
  ['Naraya', 'Naraya Oat Choco Matcha', 'oatBar', 15, '1 pcs (15 g)', 'Camilan kemasan'],
  ['Soyjoy', 'Soyjoy Raisin Almond', 'soyBar', 30, '1 batang (30 g)', 'Camilan kemasan'],
  ['Soyjoy', 'Soyjoy Strawberry', 'soyBar', 30, '1 batang (30 g)', 'Camilan kemasan'],
  ['Soyjoy', 'Soyjoy Banana', 'soyBar', 30, '1 batang (30 g)', 'Camilan kemasan'],
  ['Fitbar', 'Fitbar Fruits', 'fitbar', 22, '1 batang (22 g)', 'Camilan kemasan'],
  ['Tropicana Slim', 'Tropicana Slim Sweetener Classic (1 sachet)', 'sweetener', 1, '1 sachet (1 g)', 'Produk diet'],
  ['Tropicana Slim', 'Tropicana Slim Sweetener Stevia (1 sachet)', 'sweetener', 1, '1 sachet (1 g)', 'Produk diet'],
  ['Tropicana Slim', 'Tropicana Slim Skim Milk Cokelat', 'slimSkim', 30, '4 sdm (30 g)', 'Produk diet'],
  ['Tropicana Slim', 'Tropicana Slim Skim Milk Vanila', 'slimSkim', 30, '4 sdm (30 g)', 'Produk diet'],
  ['Tropicana Slim', 'Tropicana Slim Sirup Cocopandan (1 takar 15 ml)', 'syrupLow', 15, '1 takar (15 ml)', 'Produk diet'],
  ['Tropicana Slim', 'Tropicana Slim Sirup Jeruk Peras (1 takar 15 ml)', 'syrupLow', 15, '1 takar (15 ml)', 'Produk diet'],
  ['Diabetasol', 'Diabetasol Vanila', 'diabetMilk', 45, '4 sdm (45 g)', 'Produk diet'],
  ['Diabetasol', 'Diabetasol Cokelat', 'diabetMilk', 45, '4 sdm (45 g)', 'Produk diet'],
  ['Diabetasol', 'Diabetasol Cappuccino', 'diabetMilk', 45, '4 sdm (45 g)', 'Produk diet'],
  ['Entrasol', 'Entrasol Gold Vanila', 'entrasol', 50, '5 sdm (50 g)', 'Produk diet'],
  ['Entrasol', 'Entrasol Gold Cokelat', 'entrasol', 50, '5 sdm (50 g)', 'Produk diet'],
  ['Entrasol', 'Entrasol Active Cokelat', 'entrasol', 50, '5 sdm (50 g)', 'Produk diet'],
  ['WRP', 'WRP Diet Shake Cokelat', 'dietShake', 50, '1 sajian (50 g)', 'Produk diet'],
  ['WRP', 'WRP Diet Shake Vanila', 'dietShake', 50, '1 sajian (50 g)', 'Produk diet'],
  ['WRP', 'WRP Body Shape Cokelat', 'dietShake', 50, '1 sajian (50 g)', 'Produk diet'],
  ['L-Men', 'L-Men Gain Mass Cokelat', 'gainMass', 50, '3 sdm (50 g)', 'Produk diet'],
  ['L-Men', 'L-Men Gain Mass Vanila', 'gainMass', 50, '3 sdm (50 g)', 'Produk diet'],
  ['L-Men', 'L-Men Platinum Choco Latte', 'whey', 30, '1 scoop (30 g)', 'Produk diet'],
  ['Evolene', 'Evolene Evowhey Protein Cokelat', 'whey', 33, '1 scoop (33 g)', 'Produk diet'],
  ['Evolene', 'Evolene Evomass Cokelat', 'gainMass', 100, '2 scoop (100 g)', 'Produk diet'],
];
// RTD diet: [merek, nama, profil, ml]
const RTD = [
  ['WRP', 'WRP Low Fat Milk Cokelat', 'lowFatMilkRTD', 200],
  ['WRP', 'WRP Low Fat Milk Stroberi', 'lowFatMilkRTD', 200],
  ['L-Men', 'L-Men Hi Protein 2Go Cokelat', 'proteinRTD', 250],
  ['Tropicana Slim', 'Tropicana Slim Susu Kedelai Tanpa Gula', [3, 2, 1.8], 200],
];

const r1 = (x) => Math.round(x * 10) / 10;

export function items() {
  const out = [];
  for (const [m, n, pk, g, sl, cat, withMilk] of P) {
    const d = /Minuman|Susu|diet/.test(cat) && !/Bar|Sweetener|Sirup/.test(n) ? 1 : 0;
    const base = { m, cat, s: ['sarapan', 'snack'], d, a: [m.toLowerCase()] };
    out.push(pack({ ...base, n: n.includes('(') ? n : `${n} (${g} g)`, sl: `${sl}${d && !/Sirup/.test(n) ? ' diseduh air' : ''}` }, PR[pk], g));
    if (withMilk) {
      for (const ml of [150, 200]) {
        const pr = PR[pk];
        const w = g + ml;
        const prof = [r1((pr[0] * g + SUSU[0] * ml) / w), r1((pr[1] * g + SUSU[1] * ml) / w), r1((pr[2] * g + SUSU[2] * ml) / w)];
        out.push(pack({
          ...base, d: 0, n: `${n.replace(/ \(.*\)$/, '')} + Susu Full Cream ${ml} ml`, sl: `${sl} + susu ${ml} ml`,
          ref: `dekomposisi: ${g} g produk (P${pr[0]} K${pr[1]} L${pr[2]}/100 g) + susu full cream ${ml} ml`,
        }, prof, w));
      }
    }
  }
  for (const [m, n, pk, ml] of RTD) {
    out.push(pack({ m, cat: 'Produk diet', n: `${n} (${ml} ml)`, d: 1, s: ['snack', 'sarapan'], sl: `1 botol/kotak (${ml} ml)`, a: [m.toLowerCase()] }, typeof pk === 'string' ? PR[pk] : pk, ml));
  }
  return out;
}
