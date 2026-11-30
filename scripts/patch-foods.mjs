/**
 * Menambah / memperbarui item di public/foods.json TANPA rebuild penuh
 * (dipakai selama data/nourish-v26-export.json tidak tersedia).
 *
 *   node scripts/patch-foods.mjs
 *
 * Aturan aman:
 *  - item lama tidak pernah dihapus dan id-nya tidak pernah diubah;
 *  - item dari data/id-extra-*.txt (id "x…") dan scripts/gen (id "g…") diganti nilainya bila id sama;
 *  - item baru yang nama+merek-nya sudah ada di database dilewati (anti duplikat);
 *  - koreksi data/corrections.tsv diterapkan per id.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { loadExtraFoods } from './extra-foods.mjs';
import { loadCorrections, loadGeneratedFoods } from './sources-extra.mjs';

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const db = JSON.parse(readFileSync('public/foods.json', 'utf8'));
const items = db.items;
const before = items.length;
const byId = new Map(items.map((x, i) => [x.id, i]));
const keyOf = (x) => `${norm(x.n)}|${norm(x.m ?? '')}`; // sama dengan build-foods.mjs
const keys = new Set(items.map(keyOf));

function compact(x) {
  const y = { ...x };
  delete y._file;
  if (y.m === null || y.m === undefined) delete y.m;
  if (Array.isArray(y.a) && y.a.length === 0) delete y.a;
  if (Array.isArray(y.s) && y.s.length === 0) delete y.s;
  if (!y.rec) delete y.rec;
  if (!y.d) delete y.d;
  return y;
}

let added = 0, updated = 0, skippedDup = 0;
const perSource = {};
const fresh = [...loadExtraFoods(), ...(await loadGeneratedFoods())];
const seenNew = new Set();
for (const x of fresh) {
  if (seenNew.has(x.id)) continue; // id ganda di sumber: ambil yang pertama
  seenNew.add(x.id);
  const src = x._file ?? 'id-extra';
  if (byId.has(x.id)) {
    items[byId.get(x.id)] = compact(x);
    updated += 1;
    continue;
  }
  const k = keyOf(x);
  if (keys.has(k)) { skippedDup += 1; continue; }
  keys.add(k);
  byId.set(x.id, items.length);
  items.push(compact(x));
  added += 1;
  perSource[src] = (perSource[src] ?? 0) + 1;
}

let corrected = 0;
for (const [id, patch] of loadCorrections()) {
  if (!byId.has(id)) { console.warn(`Koreksi: id ${id} tidak ditemukan`); continue; }
  const i = byId.get(id);
  items[i] = compact({ ...items[i], ...patch });
  corrected += 1;
}

const bad = items.filter((x) => x.kcal === null || x.kcal === undefined || [x.p, x.c, x.f].some((v) => v === null || v === undefined));
if (bad.length) throw new Error(`${bad.length} item tanpa gizi lengkap, mis. ${bad[0].id}`);

const byVenue = items.reduce((a, x) => ((a[x.v] = (a[x.v] ?? 0) + 1), a), {});
db.stats = { ...db.stats, total: items.length, withNutrition: items.length, patched: { added, updated, corrected, skippedDup, perSource }, byVenue };
db.builtFrom = db.builtFrom.replace(/ \+ patch.*$/, '') + ' + patch (id-extra, scripts/gen, corrections)';
writeFileSync('public/foods.json', JSON.stringify(db));
console.log(JSON.stringify({ before, after: items.length, added, updated, corrected, skippedDup, perSource }, null, 1));
