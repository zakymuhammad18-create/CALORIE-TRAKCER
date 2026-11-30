/**
 * F5 — Mi instan kemasan per bungkus/cup + sajian umum (tambah telur, sawi, dobel).
 * Nilai = estimasi label kategori (conf 'AI'): mi goreng ±460 kkal/100 g, mi kuah ±440 kkal/100 g
 * (termasuk bumbu & minyak bumbu), mi non-goreng (oven/air-dried) ±380 kkal/100 g.
 * Varian & berat bersih mengikuti kemasan yang beredar di Indonesia.
 */
import { pack } from './f5-util.mjs';

const GORENG = [9.4, 63, 18.8];
const KUAH = [9.3, 62, 17];
const SEHAT = [11, 66, 11]; // mi non-goreng (Lemonilo, Mie Sedaap Baked, Gaga 100 sehat)
const KOREA = [8.5, 62, 15.5]; // ramyeon tebal ala Korea

const TELUR = [12.6, 0.7, 9.5];
const r1 = (x) => Math.round(x * 10) / 10;

// [merek, nama, profil, gram, alias tambahan]
const P = [
  // Indomie goreng
  ['Indomie', 'Indomie Mi Goreng Cabe Ijo', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Iga Penyet', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Sambal Matah', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Rasa Sate', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Dendeng Balado', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Rica-Rica', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Hot & Spicy', GORENG, 80],
  // Indomie kuah
  ['Indomie', 'Indomie Kuah Soto Spesial', KUAH, 75],
  ['Indomie', 'Indomie Kuah Ayam Spesial', KUAH, 70],
  ['Indomie', 'Indomie Kuah Baso Sapi', KUAH, 70],
  ['Indomie', 'Indomie Kuah Kaldu Udang', KUAH, 70],
  ['Indomie', 'Indomie Kuah Soto Banjar Limau Kuit', KUAH, 75],
  ['Indomie', 'Indomie Kuah Soto Padang', KUAH, 75],
  ['Indomie', 'Indomie Kuah Coto Makassar', KUAH, 75],
  ['Indomie', 'Indomie Kuah Soto Lamongan', KUAH, 80],
  ['Indomie', 'Indomie Kuah Mi Kocok Bandung', KUAH, 75],
  // Mie Sedaap
  ['Mie Sedaap', 'Mie Sedaap Kuah Baso Spesial', KUAH, 70],
  ['Mie Sedaap', 'Mie Sedaap Selection Korean Spicy Soup', KOREA, 86],
  ['Mie Sedaap', 'Mie Sedaap Selection Singapore Spicy Laksa', KOREA, 86],
  ['Mie Sedaap', 'Mie Sedaap Cup Kuah Soto', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Cup Kari Spesial', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Cup Baso Spesial', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Cup Ayam Bawang', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Cup Korean Spicy Chicken', GORENG, 81],
  // Sarimi / Supermi / Mi lainnya Indofood
  ['Sarimi', 'Sarimi Isi 2 Goreng Ayam Kecap', GORENG, 115],
  ['Sarimi', 'Sarimi Isi 2 Kuah Ayam Bawang', KUAH, 112],
  ['Sarimi', 'Sarimi Isi 2 Kuah Baso Sapi', KUAH, 112],
  ['Sarimi', 'Sarimi Gelas Ayam Bawang', KUAH, 28],
  ['Sarimi', 'Sarimi Gelas Baso Sapi', KUAH, 28],
  ['Sarimi', 'Sarimi Gelas Soto Ayam', KUAH, 28],
  ['Supermi', 'Supermi Ayam Bawang', KUAH, 68],
  ['Supermi', 'Supermi Kari Ayam', KUAH, 72],
  ['Pop Mie', 'Pop Mie Soto Ayam Mini', KUAH, 39],
  ['Pop Mie', 'Pop Mie Ayam Bawang', KUAH, 75],
  // Lemonilo / Gaga / lainnya
  ['Lemonilo', 'Lemonilo Mie Instan Goreng Pedas Korea', SEHAT, 75],
  ['Gaga', 'Gaga 100 Ekstra Pedas Goreng', GORENG, 75],
  ['Gaga', 'Gaga 100 Ekstra Pedas Kuah', KUAH, 75],
  ['Gaga', 'Gaga Mie Goreng Jalapeno', GORENG, 85],
  ['Mie Gelas', 'Mie Gelas Rasa Ayam Bawang', KUAH, 28],
  ['Mie Gelas', 'Mie Gelas Rasa Baso', KUAH, 28],
  ['Mie Gelas', 'Mie Gelas Rasa Soto', KUAH, 28],
  ['Mie Sukses', 'Mie Sukses Isi 2 Goreng Ayam Kecap', GORENG, 120],
  ['Mie Sukses', 'Mie Sukses Isi 2 Kuah Ayam Bawang', KUAH, 115],
  ['ABC', 'Mi ABC Selera Pedas Goreng Ayam Geprek', GORENG, 75],
  ['Nissin', 'Nissin Cup Noodles Seafood', KUAH, 74],
  ['Nissin', 'Nissin Cup Noodles Kari', KUAH, 74],
  ['Nissin', 'Nissin Cup Noodles Chicken', KUAH, 74],
  ['Nongshim', 'Shin Ramyun Black', KOREA, 130],
  ['Paldo', 'Paldo Jjajangmen', GORENG, 200],
  ['Ottogi', 'Ottogi Jin Ramen Mild', KOREA, 120],
  ['Ottogi', 'Ottogi Jin Ramen Spicy', KOREA, 120],
  ['Ottogi', 'Ottogi Cheese Ramen', KOREA, 111],
  ['Ottogi', 'Ottogi Jjin Jjambbong', KOREA, 130],
  ['Super Bihun', 'Super Bihun Goreng Spesial', [5, 78, 10], 55],
  ['Super Bihun', 'Super Bihun Kuah Ayam Bawang', [5, 80, 8], 50],
  ['Bihunku', 'Bihunku Rasa Soto Ayam', [5, 80, 8], 55],
  ['Bihunku', 'Bihunku Goreng Spesial', [5, 78, 10], 55],
];

// Rasa paling sering dimasak dengan tambahan (cara makan umum)
const POP = [
  ['Indomie', 'Indomie Mi Goreng Original', GORENG, 85],
  ['Indomie', 'Indomie Mi Goreng Rendang', GORENG, 91],
  ['Indomie', 'Indomie Mi Goreng Aceh', GORENG, 90],
  ['Indomie', 'Indomie Mi Goreng Ayam Geprek', GORENG, 85],
  ['Indomie', 'Indomie Kuah Ayam Bawang', KUAH, 69],
  ['Indomie', 'Indomie Kuah Soto Mie', KUAH, 70],
  ['Indomie', 'Indomie Kuah Kari Ayam', KUAH, 72],
  ['Indomie', 'Indomie Kuah Seblak Hot Jeletot', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Goreng Original', GORENG, 90],
  ['Mie Sedaap', 'Mie Sedaap Kuah Soto', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Kuah Kari Spesial', KUAH, 75],
  ['Mie Sedaap', 'Mie Sedaap Goreng Korean Spicy Chicken', GORENG, 87],
  ['Sarimi', 'Sarimi Isi 2 Goreng Ayam Kremes', GORENG, 120],
  ['Supermi', 'Supermi Ayam Bawang', KUAH, 68],
  ['Lemonilo', 'Lemonilo Mie Goreng', SEHAT, 70],
];
const EXTRAS = [
  ['+ Telur Rebus', [[TELUR, 55]]],
  ['+ Telur Ceplok', [[TELUR, 55], [[0, 0, 100], 5]]],
  ['+ Telur & Sawi', [[TELUR, 55], [[2.5, 4, 0.3], 60]]],
  ['+ Telur, Sawi & Sosis', [[TELUR, 55], [[2.5, 4, 0.3], 50], [[12, 6, 16], 25]]],
  ['+ Kornet', [[[27, 0, 15], 30]]],
  ['Dobel (2 bungkus)', null],
  ['Dobel (2 bungkus) + Telur', [[TELUR, 55]]],
];

export function items() {
  const out = [];
  for (const [m, n, prof, g] of P) {
    const unit = /Gelas/.test(n) ? 'gelas' : /Cup|Pop Mie/.test(n) ? 'cup' : 'bungkus';
    out.push(pack({ m, cat: 'Mie instan', n: `${n} (${g} g)`, s: ['utama', 'snack'], sl: `1 ${unit} (${g} g)`, a: ['mi instan', 'mie instan', m.toLowerCase()] }, prof, g));
  }
  for (const [m, n, prof, g] of POP) {
    for (const [ex, parts] of EXTRAS) {
      const dbl = /Dobel/.test(ex);
      const gg = dbl ? g * 2 : g;
      let p = prof[0] * gg / 100, c = prof[1] * gg / 100, f = prof[2] * gg / 100, w = gg;
      for (const [v, gr] of parts ?? []) { p += v[0] * gr / 100; c += v[1] * gr / 100; f += v[2] * gr / 100; w += gr; }
      // ingat: pack menghitung dari profil per 100 g; kita bentuk profil gabungan per 100 g berat kering+tambahan
      const prof2 = [r1(p * 100 / w), r1(c * 100 / w), r1(f * 100 / w)];
      const x = pack({
        m, cat: 'Mie instan', v: 'masak', n: `${n} ${ex}`, s: ['utama'], a: ['mi instan', 'indomie telur', 'mie telor'],
        sl: dbl ? `2 bungkus dimasak${parts ? ' + telur' : ''}` : `1 bungkus dimasak ${ex.replace('+ ', '+ ').toLowerCase()}`,
        ref: `dekomposisi: mi ${gg} g (P${prof[0]} K${prof[1]} L${prof[2]}/100 g)${parts ? ' + ' + ex.replace(/^\+ /, '').replace(/Dobel \(2 bungkus\) \+ /, '').toLowerCase() : ''}; telur 55 g, ceplok +5 g minyak`,
      }, prof2, w);
      out.push(x);
    }
  }
  return out;
}
