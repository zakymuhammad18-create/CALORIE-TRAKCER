/**
 * Cek generator / file id-extra TANPA menulis public/foods.json.
 *   node scripts/check-gen.mjs scripts/gen/f1-padang.mjs [data/id-extra-05.txt ...]
 * Melaporkan: jumlah item, item yang gagal audit (Atwater >20%, 0 palsu, batas fisik),
 * duplikat terhadap database yang ada (nama+merek) dan antar item baru.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve, basename } from 'node:path';
import { loadExtraFoods } from './extra-foods.mjs';

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const key = (x) => `${norm(x.n)}|${norm(x.m ?? '')}`;
const { items: old } = JSON.parse(readFileSync('public/foods.json', 'utf8'));
const oldKeys = new Set(old.filter((x) => !x.id.startsWith('g')).map(key));
let total = 0, fails = 0, dups = 0;
const ids = new Set();
for (const f of process.argv.slice(2)) {
  let list;
  if (f.endsWith('.txt')) {
    // muat hanya file ini
    const { mkdtempSync, copyFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const dir = mkdtempSync(`${tmpdir()}/chk-`);
    copyFileSync(f, `${dir}/${basename(f)}`);
    list = loadExtraFoods(dir);
  } else list = (await import(pathToFileURL(resolve(f)).href)).items();
  const seen = new Set();
  let fl = 0, dp = 0;
  for (const x of list) {
    const atw = 4 * x.p + 4 * x.c + 9 * x.f;
    const bad = ![x.kcal, x.p, x.c, x.f].every((v) => Number.isFinite(v) && v >= 0)
      || (x.kcal >= 20 && Math.abs(atw - x.kcal) / x.kcal > 0.2)
      || (x.b !== 'porsi' && (x.kcal > 900 || x.p + x.c + x.f > 101));
    if (bad) { fl += 1; if (fl <= 5) console.log(`  GAGAL ${x.n} (${x.m ?? '-'}): ${x.kcal} kkal vs atwater ${Math.round(atw)}`); }
    if (oldKeys.has(key(x)) || seen.has(key(x)) || ids.has(x.id)) { dp += 1; if (dp <= 3) console.log(`  duplikat: ${x.n} (${x.m ?? '-'})`); }
    seen.add(key(x)); ids.add(x.id);
  }
  console.log(`${f}: ${list.length} item, gagal ${fl}, duplikat ${dp}`);
  total += list.length; fails += fl; dups += dp;
}
console.log(`TOTAL ${total} item, gagal ${fails}, duplikat ${dups}`);
if (fails) process.exit(1);
