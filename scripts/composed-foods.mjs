/**
 * Variasi makanan sehari-hari Indonesia yang DIHITUNG per komponen:
 *   gizi bahan matang polos (per 100 g, referensi USDA/TKPI) × berat porsi
 *   + minyak terserap / tepung / bumbu & saus sesuai cara masak
 *   (+ nasi / lontong bila disajikan bersama).
 * Hasilnya estimasi (label "Estimasi AI") dan tidak dipakai untuk rekomendasi otomatis.
 */
import { createHash } from 'node:crypto';

const id = (s) => 'k' + createHash('sha1').update(s).digest('base64url').slice(0, 8);
const r1 = (x) => Math.round(x * 10) / 10;
const kcalOf = (p, c, f) => 4 * p + 4 * c + 9 * f;

// [nama, protein, karbo, lemak per 100 g matang polos, berat porsi g, label porsi]
const PROTEIN = {
  ayam: [
    ['Ayam dada tanpa kulit', 31, 0, 3.6, 100, '1 potong dada'],
    ['Ayam dada', 29, 0, 7.8, 120, '1 potong dada'],
    ['Ayam paha atas', 25, 0, 15, 90, '1 potong paha atas'],
    ['Ayam paha bawah', 27, 0, 11, 80, '1 potong paha bawah'],
    ['Ayam sayap', 27, 0, 19, 50, '1 potong sayap'],
    ['Ayam kampung', 26, 0, 10, 80, '1 potong'],
    ['Ceker ayam', 19, 0, 15, 60, '3 buah'],
    ['Ati ayam', 24, 1, 6.5, 40, '1 buah'],
    ['Ampela ayam', 30, 0, 2.7, 40, '1 buah'],
    ['Usus ayam', 15, 0, 12, 50, '1 porsi'],
    ['Kulit ayam', 20, 0, 40, 30, '1 porsi'],
    ['Ayam fillet', 30, 0, 4, 100, '1 porsi'],
  ],
  bebek: [
    ['Bebek', 19, 0, 28, 120, '1 potong'],
    ['Bebek dada', 24, 0, 11, 110, '1 potong dada'],
  ],
  sapi: [
    ['Daging sapi has dalam', 28, 0, 10, 100, '1 porsi'],
    ['Daging sapi has luar', 27, 0, 13, 100, '1 porsi'],
    ['Daging sapi sandung lamur', 24, 0, 25, 100, '1 porsi'],
    ['Iga sapi', 22, 0, 30, 120, '1 porsi'],
    ['Buntut sapi', 25, 0, 23, 150, '1 porsi'],
    ['Daging sapi sengkel', 30, 0, 8, 100, '1 porsi'],
    ['Daging sapi giling', 26, 0, 15, 100, '1 porsi'],
    ['Babat sapi', 12, 0, 4, 80, '1 porsi'],
    ['Paru sapi', 17, 0, 3, 80, '1 porsi'],
    ['Hati sapi', 29, 4, 5, 80, '1 porsi'],
    ['Limpa sapi', 25, 0, 4, 80, '1 porsi'],
    ['Kikil sapi', 17, 0, 6, 80, '1 porsi'],
    ['Lidah sapi', 19, 0, 22, 80, '1 porsi'],
    ['Usus sapi', 13, 0, 13, 80, '1 porsi'],
    ['Otak sapi', 11, 1, 10, 60, '1 porsi'],
  ],
  kambing: [
    ['Daging kambing', 27, 0, 6, 100, '1 porsi'],
    ['Iga kambing', 24, 0, 22, 120, '1 porsi'],
    ['Daging domba', 25, 0, 17, 100, '1 porsi'],
  ],
  ikan: [
    ['Ikan lele', 18, 0, 6, 100, '1 ekor'],
    ['Ikan nila', 26, 0, 2.7, 120, '1 ekor sedang'],
    ['Ikan gurame', 19, 0, 3, 150, '1 porsi'],
    ['Ikan bandeng', 24, 0, 8, 120, '1 potong'],
    ['Ikan kembung', 23, 0, 12, 100, '1 ekor'],
    ['Ikan tongkol', 28, 0, 2.5, 100, '1 potong'],
    ['Ikan cakalang', 28, 0, 1.5, 100, '1 potong'],
    ['Ikan tuna', 29, 0, 1.3, 100, '1 potong'],
    ['Ikan salmon', 25, 0, 12, 100, '1 potong'],
    ['Ikan kakap', 26, 0, 1.7, 120, '1 potong'],
    ['Ikan kerapu', 25, 0, 1.3, 120, '1 potong'],
    ['Ikan bawal', 20, 0, 5, 120, '1 ekor'],
    ['Ikan patin', 19, 0, 6, 120, '1 potong'],
    ['Ikan mujair', 20, 0, 2, 100, '1 ekor'],
    ['Ikan tenggiri', 24, 0, 5, 100, '1 potong'],
    ['Ikan baronang', 21, 0, 4, 120, '1 ekor'],
    ['Ikan layur', 21, 0, 3, 100, '1 potong'],
    ['Ikan selar', 21, 0, 6, 100, '1 ekor'],
    ['Ikan dori', 17, 0, 1.5, 120, '1 fillet'],
    ['Ikan gabus', 22, 0, 1, 100, '1 potong'],
    ['Ikan mas', 22, 0, 6, 150, '1 porsi'],
    ['Ikan kakap merah', 26, 0, 1.7, 120, '1 potong'],
    ['Ikan teri basah', 20, 0, 4, 50, '1 porsi'],
    ['Ikan cue (pindang)', 25, 0, 3, 80, '1 ekor'],
    ['Ikan tilapia fillet', 26, 0, 2.7, 120, '1 fillet'],
    ['Ikan makarel', 24, 0, 14, 100, '1 potong'],
  ],
  seafood: [
    ['Udang', 24, 0, 1, 100, '1 porsi (±8 ekor)'],
    ['Cumi', 18, 3, 1.5, 100, '1 porsi'],
    ['Kepiting', 19, 0, 1.5, 100, '1 porsi daging'],
    ['Kerang hijau', 24, 7, 4.5, 100, '1 porsi daging'],
    ['Kerang dara', 18, 4, 1, 100, '1 porsi daging'],
    ['Sotong', 19, 3, 1.2, 100, '1 porsi'],
    ['Gurita', 30, 4, 2, 100, '1 porsi'],
    ['Lobster', 19, 1, 0.9, 100, '1 porsi daging'],
    ['Rajungan', 20, 0, 1, 100, '1 porsi daging'],
    ['Udang galah', 23, 0, 1.5, 120, '2 ekor'],
  ],
  telur: [
    ['Telur ayam', 12.6, 1, 10.6, 55, '1 butir'],
    ['Telur bebek', 13, 1.4, 14, 70, '1 butir'],
    ['Telur puyuh', 13, 0.4, 11, 50, '5 butir'],
    ['Telur ayam (2 butir)', 12.6, 1, 10.6, 110, '2 butir'],
  ],
  nabati: [
    ['Tahu putih', 8, 2, 4.8, 80, '2 potong'],
    ['Tempe', 20, 8, 11, 60, '2 potong'],
    ['Oncom', 13, 22, 6, 60, '1 porsi'],
    ['Tahu sutra', 5, 2, 2.7, 100, '1 porsi'],
    ['Jamur tiram', 3.3, 6, 0.4, 100, '1 porsi'],
    ['Jamur kancing', 3, 3, 0.3, 100, '1 porsi'],
  ],
};

// Cara masak: tambahan per porsi. w = fraksi berat porsi (minyak/tepung), sisanya gram tetap.
// [nama, oilFrac, flourFrac, extraP, extraC, extraF]
const M = {
  rebus: ['rebus', 0, 0, 0, 0, 0],
  kukus: ['kukus', 0, 0, 0, 0, 0],
  panggang: ['panggang', 0, 0, 0, 1, 2],
  bakar: ['bakar bumbu kecap', 0, 0, 0.5, 7, 3],
  bakarMadu: ['bakar madu', 0, 0, 0.5, 11, 3],
  goreng: ['goreng', 0.08, 0, 0, 0, 0],
  gorengTepung: ['goreng tepung', 0.12, 0.13, 1, 0, 0],
  crispy: ['crispy', 0.14, 0.16, 1, 0, 0],
  kremes: ['goreng kremes', 0.12, 0.08, 0.5, 3, 4],
  geprek: ['geprek', 0.12, 0.13, 1, 4, 8],
  penyet: ['penyet', 0.08, 0, 0.5, 3, 7],
  balado: ['balado', 0.08, 0, 0.5, 6, 6],
  kecap: ['kecap', 0, 0, 1, 10, 4],
  semur: ['semur', 0, 0, 1, 10, 4],
  opor: ['opor', 0, 0, 1, 5, 10],
  gulai: ['gulai', 0, 0, 1, 5, 11],
  kari: ['kari', 0, 0, 1, 7, 11],
  rendang: ['rendang', 0, 0, 1, 6, 12],
  rica: ['rica-rica', 0, 0, 0.5, 4, 7],
  woku: ['woku', 0, 0, 0.5, 3, 5],
  asamManis: ['asam manis', 0.1, 0.12, 0.5, 18, 2],
  teriyaki: ['teriyaki', 0, 0, 1, 10, 3],
  saosPadang: ['saus Padang', 0, 0, 0.5, 8, 6],
  mentega: ['saus mentega', 0, 0, 0.5, 6, 10],
  ladaHitam: ['lada hitam', 0, 0, 1, 6, 5],
  matah: ['sambal matah', 0.06, 0, 0.3, 2, 7],
  cabeIjo: ['cabe ijo', 0.06, 0, 0.3, 3, 7],
  bumbuKuning: ['bumbu kuning', 0, 0, 0.5, 3, 4],
  bumbuRujak: ['bumbu rujak', 0, 0, 0.5, 6, 6],
  pepes: ['pepes', 0, 0, 0.5, 2, 3],
  katsu: ['katsu', 0.12, 0.15, 2, 0, 0],
  serundeng: ['serundeng', 0.08, 0, 1, 5, 9],
  betutu: ['betutu', 0, 0, 0.5, 4, 6],
  taliwang: ['taliwang', 0.04, 0, 0.5, 4, 7],
  telurAsin: ['saus telur asin', 0.1, 0.1, 3, 4, 12],
  tumis: ['tumis', 0.06, 0, 0, 3, 0],
  sop: ['sop (kuah bening)', 0, 0, 1, 5, 2],
  pindang: ['pindang', 0, 0, 0.5, 4, 1],
  asap: ['asap', 0, 0, 0, 0, 1],
  pesmol: ['pesmol', 0.06, 0, 0.5, 4, 5],
  acar: ['acar kuning', 0.04, 0, 0.5, 6, 3],
  tim: ['tim', 0, 0, 0.5, 3, 2],
  saosTiram: ['saus tiram', 0, 0, 1, 7, 3],
  ceplok: ['ceplok (mata sapi)', 0.1, 0, 0, 0, 0],
  dadar: ['dadar', 0.12, 0, 0, 1, 0],
  orak: ['orak-arik', 0.1, 0, 0, 1, 0],
  bacem: ['bacem', 0.04, 0, 0, 9, 0],
  mendoan: ['mendoan', 0.12, 0.25, 1, 0, 0],
  sambalGoreng: ['sambal goreng', 0.06, 0, 0.5, 5, 6],
  gorengBawang: ['goreng bawang putih', 0.1, 0, 0, 2, 0],
  sate: ['sate (bumbu kacang)', 0, 0, 4, 8, 9],
  sateKecap: ['sate (bumbu kecap)', 0, 0, 1, 10, 3],
  bistik: ['bistik', 0, 0, 1, 8, 6],
  empal: ['empal goreng', 0.06, 0, 0.5, 6, 0],
  dendeng: ['dendeng balado', 0.1, 0, 0.5, 8, 6],
  tongseng: ['tongseng', 0, 0, 1, 8, 9],
  krengsengan: ['krengsengan', 0, 0, 1, 8, 4],
  bumbuBali: ['bumbu Bali', 0.06, 0, 0.5, 6, 6],
};

const BY_CLASS = {
  ayam: ['rebus', 'kukus', 'panggang', 'bakar', 'bakarMadu', 'goreng', 'gorengTepung', 'crispy', 'kremes', 'geprek', 'penyet', 'balado', 'kecap', 'semur', 'opor', 'gulai', 'kari', 'rica', 'woku', 'asamManis', 'teriyaki', 'saosPadang', 'mentega', 'ladaHitam', 'matah', 'cabeIjo', 'bumbuKuning', 'bumbuRujak', 'pepes', 'katsu', 'serundeng', 'betutu', 'taliwang', 'telurAsin', 'sop', 'sate', 'sateKecap', 'bumbuBali', 'tim', 'saosTiram'],
  bebek: ['goreng', 'bakar', 'bakarMadu', 'penyet', 'rica', 'betutu', 'gulai', 'kremes', 'cabeIjo', 'matah', 'kecap', 'panggang'],
  sapi: ['rebus', 'panggang', 'bakar', 'goreng', 'balado', 'kecap', 'semur', 'gulai', 'kari', 'rendang', 'rica', 'saosPadang', 'ladaHitam', 'cabeIjo', 'sop', 'sate', 'sateKecap', 'bistik', 'empal', 'dendeng', 'tongseng', 'krengsengan', 'tumis', 'saosTiram', 'sambalGoreng', 'bumbuBali', 'teriyaki', 'katsu'],
  kambing: ['rebus', 'bakar', 'goreng', 'gulai', 'kari', 'tongseng', 'sop', 'sate', 'sateKecap', 'rica', 'kecap', 'semur', 'krengsengan'],
  ikan: ['goreng', 'gorengTepung', 'bakar', 'bakarMadu', 'panggang', 'kukus', 'pepes', 'balado', 'asamManis', 'saosPadang', 'woku', 'matah', 'rica', 'gulai', 'bumbuKuning', 'pesmol', 'acar', 'pindang', 'asap', 'tim', 'penyet', 'cabeIjo', 'bumbuRujak', 'mentega', 'telurAsin', 'sop', 'kecap', 'teriyaki'],
  seafood: ['goreng', 'gorengTepung', 'bakar', 'rebus', 'balado', 'asamManis', 'saosPadang', 'mentega', 'ladaHitam', 'telurAsin', 'saosTiram', 'tumis', 'rica', 'gulai', 'kecap', 'crispy', 'woku', 'cabeIjo', 'gorengBawang'],
  telur: ['rebus', 'ceplok', 'dadar', 'orak', 'balado', 'kecap', 'semur', 'opor', 'gulai', 'bumbuKuning', 'sambalGoreng', 'pindang', 'cabeIjo', 'matah', 'bumbuBali', 'asamManis'],
  nabati: ['goreng', 'gorengTepung', 'crispy', 'bacem', 'bakar', 'balado', 'kecap', 'semur', 'opor', 'gulai', 'bumbuKuning', 'sambalGoreng', 'tumis', 'pepes', 'mendoan', 'penyet', 'cabeIjo', 'kukus', 'rebus', 'saosTiram', 'asamManis', 'ladaHitam'],
};

const CARB = {
  nasi: ['nasi putih', 2.7, 28.2, 0.3, 150],
  nasiMerah: ['nasi merah', 2.6, 23, 0.9, 150],
  nasiUduk: ['nasi uduk', 3, 30, 6, 150],
  lontong: ['lontong', 2, 22, 0.2, 150],
};

function cook([name, p, c, f, g, label], mk) {
  const [mname, oil, flour, ep, ec, ef] = M[mk];
  let P = (p * g) / 100 + ep;
  let C = (c * g) / 100 + ec + flour * g * 0.76; // tepung terigu: 76% karbo, 10% protein
  let F = (f * g) / 100 + ef + oil * g;
  P += flour * g * 0.1;
  return { n: `${name} ${mname}`, p: P, c: C, f: F, label: `${label} (±${g} g)`, g };
}

function item(n, cat, v, slots, P, C, F, sl, extra = {}) {
  const kcal = kcalOf(P, C, F);
  return { id: id(`${cat}|${n}`), n, m: null, cat, b: 'porsi', kcal: Math.round(kcal), p: r1(P), c: r1(C), f: r1(F), conf: 'AI', v, s: slots, d: 0, a: [], rec: 0, sl, src: 'composed', ...extra };
}

export function composedFoods() {
  const out = [];
  // 1) Lauk × cara masak, sendiri dan dengan nasi/lontong
  for (const [cls, list] of Object.entries(PROTEIN)) {
    for (const prot of list) {
      for (const mk of BY_CLASS[cls]) {
        const x = cook(prot, mk);
        const cat = `Lauk ${cls === 'nabati' ? 'nabati' : cls} · dihitung per komponen`;
        out.push(item(x.n, cat, 'warteg', ['utama'], x.p, x.c, x.f, x.label));
        for (const [ck, [cn, cp, cc, cf, cg]] of Object.entries(CARB)) {
          if (ck !== 'nasi' && cls === 'nabati' && ck === 'nasiUduk') continue;
          out.push(item(`${cn.charAt(0).toUpperCase() + cn.slice(1)} + ${x.n.charAt(0).toLowerCase() + x.n.slice(1)}`, `Nasi + lauk · dihitung per komponen`, 'warteg', ['utama'],
            x.p + (cp * cg) / 100, x.c + (cc * cg) / 100, x.f + (cf * cg) / 100, `${cn} ${cg} g + ${x.label}`));
        }
      }
    }
  }
  // 2) Sayur × cara masak
  const VEG = [['Kangkung', 3, 3.1, 0.2], ['Bayam', 3, 3.8, 0.3], ['Sawi hijau', 2.2, 3, 0.2], ['Sawi putih', 1.5, 2.2, 0.2], ['Kol', 1.3, 5.8, 0.1], ['Brokoli', 2.8, 7, 0.4], ['Kembang kol', 1.9, 5, 0.3], ['Buncis', 1.8, 7, 0.2], ['Kacang panjang', 2.8, 8, 0.4], ['Wortel', 0.9, 9.6, 0.2], ['Labu siam', 0.8, 4.5, 0.1], ['Terong', 1, 6, 0.2], ['Tauge', 3, 6, 0.2], ['Pare', 1, 4.3, 0.2], ['Daun singkong', 6.8, 13, 1.2], ['Daun pepaya', 8, 12, 2], ['Pakcoy', 1.5, 2.2, 0.2], ['Caisim', 2.3, 4, 0.3], ['Oyong', 1.2, 4.4, 0.2], ['Jagung muda', 2.5, 6, 0.3], ['Jamur kuping', 1.5, 7, 0.2], ['Rebung', 2.6, 5, 0.3], ['Genjer', 1.7, 3.6, 0.2], ['Bunga pepaya', 2, 6, 0.3], ['Daun katuk', 6, 10, 1], ['Kacang polong', 5.4, 14, 0.4], ['Paprika', 1, 6, 0.3], ['Tomat', 0.9, 3.9, 0.2], ['Timun', 0.7, 3.6, 0.1], ['Selada', 1.4, 2.9, 0.2], ['Labu kuning', 1, 6.5, 0.1], ['Nangka muda', 2, 9, 0.3], ['Daun kelor', 9, 8, 1.4], ['Pete', 6, 14, 0.5], ['Jengkol', 6, 26, 0.3], ['Okra', 1.9, 7, 0.2], ['Asparagus', 2.2, 3.9, 0.1], ['Kentang', 2, 17, 0.1], ['Ubi jalar', 1.6, 20, 0.1], ['Kubis ungu', 1.4, 7.4, 0.2], ['Zukini', 1.2, 3.1, 0.3], ['Edamame', 11, 9, 5], ['Selada air', 2.3, 1.3, 0.1], ['Daun bawang', 1.8, 7, 0.2], ['Sayur campur (capcay)', 2, 6, 0.3]];
  const VM = [['tumis', 0.05, 0, 3, 0], ['cah bawang putih', 0.05, 0, 2, 0], ['oseng pedas', 0.06, 0, 3, 0], ['rebus', 0, 0, 0, 0], ['kukus', 0, 0, 0, 0], ['sayur bening', 0, 0, 2, 0], ['santan (lodeh)', 0, 0, 4, 8], ['balado', 0.07, 0, 5, 0], ['saus tiram', 0.04, 0, 6, 0], ['terasi', 0.05, 0, 3, 0.5], ['urap (kelapa parut)', 0, 0, 3, 6], ['pecel (bumbu kacang)', 0, 0, 9, 9], ['goreng tepung', 0.12, 0.15, 0, 0]];
  for (const [vn, vp, vc, vf] of VEG) {
    const g = 100;
    for (const [mn, oil, flour, ec, ef] of VM) {
      out.push(item(`${vn} ${mn}`, 'Sayur · dihitung per komponen', 'warteg', ['utama'], vp + flour * g * 0.1, vc + ec + flour * g * 0.76, vf + ef + oil * g, `1 porsi (±${g} g)`));
    }
  }
  // 3) Mie × gaya × topping
  const NOODLE = [['Mie kuning', 4.5, 25, 2, 180], ['Bihun', 0.3, 24, 0.1, 160], ['Kwetiau', 1.5, 24, 0.5, 180], ['Soun', 0.1, 22, 0.1, 150], ['Mi instan', 4.5, 25, 8, 160], ['Misoa', 3, 26, 0.5, 150], ['Udon', 2.6, 21, 0.4, 200], ['Ramen', 5, 27, 1.5, 180], ['Spageti', 5.8, 31, 0.9, 180], ['Mie telur', 4.5, 25, 2, 180], ['Makaroni', 5.8, 31, 0.9, 160], ['Mie shirataki', 0, 3, 0, 200]];
  const STYLE = [['goreng', 0.06, 10, 2], ['rebus/kuah', 0.02, 4, 1], ['siram', 0.03, 8, 3], ['nyemek', 0.04, 6, 2], ['yamin', 0.04, 8, 2]];
  const TOP = [['ayam', 12, 0, 3], ['sapi', 12, 0, 6], ['seafood', 12, 2, 1.5], ['telur', 7, 0.5, 6], ['sayur', 2, 4, 0], ['bakso', 8, 6, 5], ['polos', 0, 0, 0], ['ayam + bakso', 18, 5, 7]];
  for (const [nn, np, nc, nf, ng] of NOODLE) for (const [sn, oil, sc, sp] of STYLE) for (const [tn, tp, tc, tf] of TOP) {
    out.push(item(`${nn} ${sn} ${tn}`, 'Mie · dihitung per komponen', 'kakilima', ['utama'], (np * ng) / 100 + tp + sp, (nc * ng) / 100 + tc + sc, (nf * ng) / 100 + tf + oil * ng, `1 porsi (±${ng} g mie)`));
  }
  // 4) Nasi goreng × topping × ukuran
  const NG_TOP = [['polos', 0, 0, 0], ['telur', 7, 0.5, 6], ['ayam', 14, 0, 4], ['sapi', 14, 0, 7], ['seafood', 14, 2, 1.5], ['udang', 14, 0, 1], ['cumi', 11, 2, 1], ['teri', 9, 0, 3], ['sosis', 6, 2, 9], ['bakso', 8, 6, 5], ['kornet', 9, 1, 8], ['kambing', 14, 0, 9], ['babat', 8, 0, 3], ['pete', 3, 7, 0.3], ['rendang', 12, 3, 9], ['ati ampela', 12, 1, 4], ['jamur', 2, 4, 0.3], ['spesial (telur + ayam + sosis)', 27, 3, 19], ['kampung (ikan asin)', 10, 0, 3], ['tuna', 14, 0, 1], ['keju', 6, 1, 8]];
  const SIZE = [['', 1], [' porsi kecil', 0.7], [' porsi besar', 1.4], [' (tanpa minyak berlebih)', 1]];
  for (const [tn, tp, tc, tf] of NG_TOP) for (const [szn, k] of SIZE) {
    const lowOil = szn.includes('tanpa minyak');
    const base = { p: 7, c: 78, f: lowOil ? 6 : 16 }; // 250 g nasi goreng dasar
    out.push(item(`Nasi goreng ${tn}${szn}`, 'Nasi goreng · dihitung per komponen', 'kakilima', ['utama'], (base.p + tp) * k, (base.c + tc) * k, (base.f + tf) * k, `1 piring${szn ? szn : ''} (±${Math.round(250 * k)} g)`));
  }
  // 5) Kopi, teh, jus: tingkat gula × ukuran × susu
  const SUGAR = [['tanpa gula', 0], ['less sugar', 10], ['gula normal', 20], ['extra manis', 30]];
  const SIZES = [['regular', 1], ['large', 1.5]];
  const COFFEE = [['Kopi susu', 4, 5, 3.5], ['Kopi susu gula aren', 4, 5, 3.5], ['Caffe latte', 7, 9, 6], ['Cappuccino', 5, 7, 4], ['Americano', 0.3, 0, 0], ['Mocha', 6, 18, 7], ['Caramel latte', 7, 14, 6], ['Hazelnut latte', 7, 14, 6], ['Vanilla latte', 7, 14, 6], ['Kopi pandan', 4, 9, 3.5], ['Butterscotch latte', 7, 16, 8], ['Kopi alpukat', 4, 12, 12], ['Kopi kelapa', 2, 10, 9], ['Matcha latte', 7, 14, 6], ['Cokelat susu', 7, 20, 7], ['Red velvet latte', 7, 20, 6], ['Taro latte', 6, 20, 6], ['Thai tea', 3, 16, 7], ['Teh susu', 3, 10, 5], ['Teh tarik', 3, 12, 5], ['Es kopi hitam', 0.3, 0, 0], ['Kopi tiramisu', 6, 16, 7], ['Kopi rum (non-alkohol)', 4, 12, 4], ['Oat latte', 3, 14, 6], ['Soy latte', 6, 9, 4], ['Almond latte', 2, 6, 3.5]];
  for (const [cn, cp, cc, cf] of COFFEE) for (const [sn, sg] of SUGAR) for (const [zn, k] of SIZES) {
    const P = cp * k; const C = (cc + sg) * k; const F = cf * k;
    out.push({ ...item(`${cn} ${sn} (${zn})`, 'Kopi & teh · dihitung per komponen', 'kakilima', ['snack', 'sarapan'], P, C, F, `1 gelas ${zn} (±${Math.round(250 * k)} ml)`), d: 1 });
  }
  const TEA = [['Es teh', 0, 0, 0], ['Teh hijau', 0, 0, 0], ['Teh lemon', 0, 3, 0], ['Teh leci', 0, 8, 0], ['Teh melati', 0, 0, 0], ['Teh tawar hangat', 0, 0, 0], ['Lemon tea', 0, 3, 0], ['Peach tea', 0, 8, 0], ['Teh jahe', 0, 2, 0], ['Teh madu', 0, 12, 0]];
  for (const [tn, tp, tc, tf] of TEA) for (const [sn, sg] of SUGAR) for (const [zn, k] of SIZES) {
    out.push({ ...item(`${tn} ${sn} (${zn})`, 'Kopi & teh · dihitung per komponen', 'kakilima', ['snack'], tp, (tc + sg * 1.2) * k, tf, `1 gelas ${zn} (±${Math.round(300 * k)} ml)`), d: 1 });
  }
  const BOBA = ['Milk tea', 'Brown sugar milk', 'Taro milk tea', 'Matcha milk tea', 'Thai milk tea', 'Chocolate milk tea', 'Oolong milk tea', 'Earl grey milk tea', 'Jasmine milk tea', 'Strawberry milk', 'Mango milk tea', 'Hokkaido milk tea', 'Okinawa milk tea', 'Avocado milk', 'Cheese tea'];
  const TOPPING = [['tanpa topping', 0, 0, 0], ['boba', 0, 38, 0.3], ['jelly', 0, 15, 0], ['pudding', 2, 14, 3], ['cheese foam', 2, 6, 9], ['grass jelly', 0, 8, 0]];
  const SUGAR_PCT = [['0% gula', 0], ['50% gula', 0.5], ['100% gula', 1]];
  for (const bn of BOBA) for (const [tn, tp, tc, tf] of TOPPING) for (const [sn, sk] of SUGAR_PCT) {
    const P = 3 + tp; const C = 12 + 30 * sk + tc; const F = 7 + tf;
    out.push({ ...item(`${bn} ${tn} ${sn}`, 'Boba & milk tea · dihitung per komponen', 'merchant', ['snack'], P, C, F, '1 cup (±500 ml)'), d: 1 });
  }
  const FRUIT = [['alpukat', 2, 9, 15], ['mangga', 1, 30, 0.5], ['jambu biji', 2, 18, 0.7], ['jeruk', 1.5, 22, 0.3], ['semangka', 1, 18, 0.3], ['melon', 1, 16, 0.3], ['sirsak', 1.2, 20, 0.4], ['nanas', 0.7, 18, 0.2], ['stroberi', 1, 10, 0.4], ['wortel', 1, 12, 0.3], ['tomat', 1.5, 6, 0.3], ['apel', 0.4, 20, 0.3], ['pepaya', 0.7, 15, 0.3], ['buah naga', 1.5, 15, 0.5], ['terong belanda', 2, 12, 0.5], ['pisang', 1.5, 28, 0.4], ['markisa', 2, 18, 0.6], ['kiwi', 1.2, 14, 0.5], ['anggur', 0.8, 20, 0.2], ['bit', 2, 12, 0.2], ['seledri', 0.8, 4, 0.2], ['nangka', 1.5, 25, 0.5], ['lemon', 0.5, 6, 0.2], ['sawi + apel (jus hijau)', 1.5, 14, 0.3], ['kurma', 1, 36, 0.2]];
  const JUS = [['tanpa gula', 0, 0, 0], ['gula', 0, 15, 0], ['susu kental manis', 2, 18, 3.5], ['madu', 0, 17, 0], ['yoghurt', 4, 6, 2]];
  for (const [fn, fp, fc, ff] of FRUIT) for (const [jn, jp, jc, jf] of JUS) {
    out.push({ ...item(`Jus ${fn} ${jn}`, 'Jus · dihitung per komponen', 'kakilima', ['snack', 'sarapan'], fp + jp, fc + jc, ff + jf, '1 gelas (±300 ml)'), d: 1 });
  }
  // 6) Piring warteg: nasi + lauk + sayur populer
  const LAUK = [['ayam goreng', 25, 4, 17], ['ayam bakar', 26, 8, 12], ['ayam opor', 24, 6, 20], ['ayam balado', 25, 7, 18], ['telur balado', 7, 4, 8.5], ['telur dadar', 9, 1, 12], ['ikan tongkol balado', 22, 6, 10], ['ikan lele goreng', 18, 4, 15], ['ikan kembung goreng', 20, 2, 12.5], ['rendang', 20, 6, 17], ['semur daging', 18, 10, 12], ['empal', 20, 8, 12], ['tempe orek', 8, 12, 9], ['tahu bacem', 5, 7, 4.5], ['tempe goreng (2)', 10, 9, 14], ['perkedel', 3, 14, 8], ['cumi balado', 18, 8, 8.5], ['udang balado', 20, 6, 8.5], ['ati ampela', 16, 5, 10.5], ['dendeng balado', 20, 12, 14]];
  const SAYUR = [['sayur asem', 2, 14, 2.5], ['sayur lodeh', 4, 10, 11], ['tumis kangkung', 3, 6, 6], ['sayur sop', 3, 12, 3], ['capcay', 4, 7, 5], ['sayur nangka', 2, 10, 8], ['daun singkong', 4, 8, 9], ['tumis buncis', 3, 7, 6], ['terong balado', 1.5, 10, 10.5], ['bayam bening', 2.5, 6, 0.5], ['tumis tauge', 4, 5, 4], ['urap', 4, 10, 7.5]];
  for (const [ln, lp, lc, lf] of LAUK) for (const [sn, sp, sc, sf] of SAYUR) {
    out.push(item(`Nasi + ${ln} + ${sn}`, 'Piring warteg · dihitung per komponen', 'warteg', ['utama'], 4 + lp + sp, 42 + lc + sc, 0.5 + lf + sf, 'nasi 150 g + 1 lauk + 1 sayur'));
  }
  // 7) Roti tawar × isian, oatmeal/sereal × susu
  const FILL = [['selai cokelat', 1, 11, 6], ['selai kacang', 4, 3, 8], ['srikaya', 1, 12, 3], ['keju', 5, 1, 7], ['telur ceplok', 7, 0.5, 9], ['meses + mentega', 1, 9, 9], ['mentega + gula', 0, 12, 11], ['tuna mayo', 9, 1, 9], ['ham + keju', 10, 2, 9], ['selai stroberi', 0, 13, 0], ['pisang + madu', 1, 22, 0.3], ['alpukat', 1, 4, 8], ['susu kental manis', 2, 18, 3.5], ['abon sapi', 6, 7, 4], ['nutella + pisang', 2, 25, 6]];
  const BREAD = [['Roti tawar putih', 4.5, 26, 2], ['Roti gandum', 5, 23, 2], ['Roti tawar bakar', 4.5, 26, 6]];
  for (const [bn, bp, bc, bf] of BREAD) for (const [fn, fp, fc, ff] of FILL) for (const [k, l] of [[1, '2 lembar'], [2, '4 lembar']]) {
    out.push(item(`${bn} isi ${fn}${k === 2 ? ' (2 tangkup)' : ''}`, 'Roti · dihitung per komponen', 'masak', ['sarapan', 'snack'], (bp + fp) * k, (bc + fc) * k, (bf + ff) * k, l));
  }
  const CEREAL = [['Oatmeal', 5, 27, 2.8], ['Oat instan', 4, 25, 2.5], ['Corn flakes', 2.5, 27, 0.3], ['Granola', 4, 26, 6.5], ['Koko crunch', 2, 25, 1.2], ['Muesli', 4, 26, 3]];
  const MILK = [['susu full cream', 8, 12, 8], ['susu low fat', 8, 12, 2.5], ['susu almond', 1.5, 1.5, 3], ['susu kedelai', 7, 8, 4], ['susu oat', 2, 16, 5], ['air (tanpa susu)', 0, 0, 0], ['yoghurt plain', 7, 9, 6]];
  for (const [cn, cp, cc, cf] of CEREAL) for (const [mn, mp, mc, mf] of MILK) {
    out.push(item(`${cn} + ${mn}`, 'Sarapan · dihitung per komponen', 'masak', ['sarapan'], cp + mp, cc + mc, cf + mf, '40 g + 250 ml'));
  }
  return out;
}
