/**
 * Dataset komposisi pangan terbuka tambahan:
 *  - BLS 4.0 (Bundeslebensmittelschlüssel, Max Rubner-Institut), CC BY 4.0, diambil dari paket
 *    npm @thereforejs/foods ("Not published by the Max Rubner-Institut"); kkal dihitung dengan
 *    faktor energi Uni Eropa (karbo 4, protein 4, lemak 9, serat 2, alkohol 7, poliol 2,4, asam organik 3).
 *  - IFCT 2017 (Indian Food Composition Tables, NIN), dari paket npm @ifct2017/compositions (MIT).
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { translateEn } from './usda-foods.mjs';

function parseCsv(text) {
  const rows = [];
  let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

const DRINK = /\b(juice|nectar|lemonade|beer|wine|liqueur|spirits?|coffee|tea|infusion|soft drink|cola|milk drink|smoothie|shake|mineral water|water)\b/i;

function mk(prefix, ref, nameEn, cat, kcal, p, c, f, extraAlias = []) {
  const drink = DRINK.test(nameEn) && !/powder|granules|dry|instant powder|leaves/i.test(nameEn);
  return {
    id: prefix + createHash('sha1').update(`${prefix}:${ref}`).digest('base64url').slice(0, 8),
    n: translateEn(nameEn), m: null, cat, b: drink ? 'ml' : 'g',
    kcal: Math.round(kcal * 10) / 10, p, c, f, conf: 'A', v: 'masak', s: [], d: drink ? 1 : 0,
    a: [nameEn, ...extraAlias].filter(Boolean).slice(0, 3), rec: 0,
    sg: drink ? 250 : 100, sl: drink ? '1 gelas (250 ml)' : '100 g', src: 'usda',
  };
}

export function loadBlsFoods(path = 'data/bls-foods.csv') {
  const [, ...rows] = parseCsv(readFileSync(path, 'utf8'));
  return rows.filter((r) => r.length >= 7 && r[3] !== '').map(([code, en, de, kcal, p, c, f]) =>
    mk('g', code, en.trim(), 'BLS Jerman · bahan & makanan', +kcal, +p, +c, +f, [de]));
}

export function loadIfctFoods(path = 'data/ifct2017-foods.csv') {
  const [, ...rows] = parseCsv(readFileSync(path, 'utf8'));
  return rows.filter((r) => r.length >= 7).map(([code, name, group, kcal, p, c, f]) =>
    mk('n', code, name.trim(), `IFCT India · ${group}`, +kcal, +p, +c, +f));
}
