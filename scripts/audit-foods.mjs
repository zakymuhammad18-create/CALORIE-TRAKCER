/**
 * Audit matematika gizi (baca-saja).
 *   node scripts/audit-foods.mjs            -> audit item baru (id "g…" dan id-extra) + ringkasan seluruh DB
 *   node scripts/audit-foods.mjs --all      -> tulis research/audit-all.csv untuk seluruh DB
 *   node scripts/audit-foods.mjs --strict   -> exit 1 bila ada item baru yang GAGAL
 * Aturan: Atwater 4P+4K+9L vs kcal (<=10% lulus, 10-20% peringatan, >20% gagal; abaikan < 20 kkal),
 * batas fisik per 100 g, makro 0 yang mencurigakan, duplikat nama+merek.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const args = new Set(process.argv.slice(2));
const { items } = JSON.parse(readFileSync('public/foods.json', 'utf8'));
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const isNew = (x) => x.id.startsWith('g') && x.src === 'extra';

function check(x) {
  const issues = [];
  let level = 0; // 0 ok, 1 warn, 2 fail
  const bump = (l, msg) => { level = Math.max(level, l); issues.push(msg); };
  if (![x.kcal, x.p, x.c, x.f].every((v) => Number.isFinite(v) && v >= 0)) bump(2, 'nilai kosong/negatif');
  else {
    const atw = 4 * x.p + 4 * x.c + 9 * x.f;
    if (x.kcal >= 20) {
      const dev = Math.abs(atw - x.kcal) / x.kcal;
      // Data resmi USDA/BLS/IFCT: selisih dijelaskan serat, alkohol, poliol, atau faktor energi spesifik.
      const official = (x.conf === 'A' && (x.src === 'usda' || !x.m))
        || /alkohol|alcohol|beer|\bbir\b|wine|tuak|arak|serat|bran|fiber|merica|lada|ketumbar|kayu manis|pala\b/i.test(x.n)
        || (x.b !== 'porsi' && x.kcal < 60); // sayur/buah rendah energi: serat membuat 4-4-9 melenceng
      if (dev > 0.2) bump(official ? 1 : 2, `atwater ${Math.round(dev * 100)}% (${x.kcal} vs ${Math.round(atw)})${official ? ' — data resmi (serat/alkohol)' : ''}`);
      else if (dev > 0.1) bump(1, `atwater ${Math.round(dev * 100)}%`);
    }
    if (x.b !== 'porsi') {
      if (x.kcal > 905) bump(2, 'kcal/100 > 905');
      if (x.p + x.c + x.f > 101) bump(2, 'makro/100 g > 100 g');
    } else {
      if (x.kcal > 2500) bump(/(bucket|whole|pamer|party|family|paket|combo|loyang|box|sharing|platter|tower|monster|nampan|for two|for home|feast|barrel|kotak|kaleng|isi \\d+|\\d+ ?kg)/i.test(x.n) ? 1 : 2, 'kcal/porsi > 2500');
      if (x.d && x.kcal > 900) bump(1, 'minuman > 900 kkal');
    }
    const name = norm(x.n);
    const officialRaw = x.conf === 'A' && (x.src === 'usda' || !x.m);
    if (officialRaw || /minyak|lemak|oil|tallow|sirup|syrup|gula|sugar|pemanis/.test(name)) return { level, issues };
    if (x.kcal > 80 && x.p === 0 && /(ayam|chicken|daging|beef|ikan|telur|susu|milk|latte|keju|cheese|tahu|tempe|sapi|udang)/.test(name)) bump(2, 'protein 0 pada makanan berprotein');
    if (x.kcal > 80 && x.f === 0 && /(goreng|fried|santan|gulai|keju|cheese|cokelat|chocolate|croissant|donat|martabak|butter|mentega)/.test(name)) bump(2, 'lemak 0 pada makanan berlemak');
  }
  return { level, issues };
}

const dupKey = new Map();
for (const x of items) {
  const k = `${norm(x.n)}|${norm(x.m ?? '')}|${x.b}`;
  dupKey.set(k, (dupKey.get(k) ?? 0) + 1);
}

const rows = [];
const tally = { new: [0, 0, 0], all: [0, 0, 0] };
for (const x of items) {
  const r = check(x);
  if ((dupKey.get(`${norm(x.n)}|${norm(x.m ?? '')}|${x.b}`) ?? 0) > 1 && isNew(x)) { r.level = Math.max(r.level, 1); r.issues.push('duplikat nama+merek'); }
  tally.all[r.level] += 1;
  if (isNew(x)) tally.new[r.level] += 1;
  if (r.level && (args.has('--all') || isNew(x))) rows.push([r.level === 2 ? 'GAGAL' : 'peringatan', x.id, x.n, x.m ?? '', x.b, x.kcal, x.p, x.c, x.f, x.conf, r.issues.join('; ')]);
}
mkdirSync('research', { recursive: true });
const file = args.has('--all') ? 'research/audit-all.csv' : 'research/audit-new.csv';
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
writeFileSync(file, ['status,id,nama,merek,basis,kcal,p,c,f,conf,masalah', ...rows.map((r) => r.map(esc).join(','))].join('\n'));
console.log(JSON.stringify({ total: items.length, baru: { lulus: tally.new[0], peringatan: tally.new[1], gagal: tally.new[2] }, semua: { lulus: tally.all[0], peringatan: tally.all[1], gagal: tally.all[2] }, file }, null, 1));
if (args.has('--strict') && tally.new[2] > 0) process.exit(1);
