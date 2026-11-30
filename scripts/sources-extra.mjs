/**
 * Sumber tambahan yang dipakai bersama oleh build-foods.mjs (rebuild penuh) dan
 * patch-foods.mjs (menambah ke public/foods.json yang ada tanpa file ekspor NOURISH):
 *  - generator di scripts/gen/*.mjs (selain lib.mjs), masing-masing `export function items()`
 *  - koreksi nilai item lama di data/corrections.tsv (id tetap, hanya nilai yang diganti)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export async function loadGeneratedFoods(dir = 'scripts/gen') {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.mjs') && f !== 'lib.mjs').sort()) {
    const mod = await import(pathToFileURL(resolve(dir, file)).href);
    if (typeof mod.items !== 'function') throw new Error(`${file} tidak mengekspor items()`);
    const list = mod.items();
    for (const x of list) x._file = file;
    out.push(...list);
  }
  return out;
}

const NUM = new Set(['kcal', 'p', 'c', 'f', 'sg', 'pk', 'rec', 'd']);
/** data/corrections.tsv: `id \t kunci=nilai; kunci=nilai` (s=snack,utama untuk slot). */
export function loadCorrections(file = 'data/corrections.tsv') {
  const map = new Map();
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [id, rest = ''] = line.split('\t');
    const patch = {};
    for (const kv of rest.split(';')) {
      const i = kv.indexOf('=');
      if (i < 0) continue;
      const k = kv.slice(0, i).trim();
      const v = kv.slice(i + 1).trim();
      if (NUM.has(k)) {
        if (!Number.isFinite(+v)) throw new Error(`Koreksi tidak valid ${id}: ${k}=${v}`);
        patch[k] = +v;
      } else if (k === 's' || k === 'a') patch[k] = v.split(',').map((x) => x.trim()).filter(Boolean);
      else patch[k] = v;
    }
    map.set(id.trim(), patch);
  }
  return map;
}
