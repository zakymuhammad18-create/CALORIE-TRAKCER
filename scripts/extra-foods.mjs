/**
 * Menu Indonesia tambahan (data/id-extra-*.txt): kaki lima, warteg/Padang, makanan daerah,
 * chain restoran & kopi kekinian, produk minimarket. Nilai adalah estimasi AI per porsi
 * khas Indonesia (atau per 100 g/ml untuk basis g/ml) dan diberi label "Estimasi AI".
 *
 * Format:
 *   @ m=Mie Gacoan; cat=Mie; v=merchant; b=porsi; s=utama; d=0
 *   Nama menu | kcal | protein | karbo | lemak [| label porsi [| gram porsi]]
 * Baris "@" mengatur nilai bawaan untuk baris di bawahnya. "m=" kosong = tanpa merek.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const shortId = (s) => 'x' + createHash('sha1').update(s).digest('base64url').slice(0, 8);

export function loadExtraFoods(dir = 'data') {
  const items = [];
  const errors = [];
  for (const file of readdirSync(dir).filter((f) => /^id-extra-\d+\.txt$/.test(f)).sort()) {
    let ctx = { m: '', cat: 'Kuliner Indonesia', v: 'umum', b: 'porsi', s: 'utama', d: '0' };
    readFileSync(`${dir}/${file}`, 'utf8').split('\n').forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      if (line.startsWith('@')) {
        const next = { ...ctx };
        for (const kv of line.slice(1).split(';')) {
          const [k, ...rest] = kv.split('=');
          if (k && k.trim()) next[k.trim()] = rest.join('=').trim();
        }
        ctx = next;
        return;
      }
      const [n, kcal, p, c, f, sl, sg] = line.split('|').map((x) => x.trim());
      const nums = [kcal, p, c, f].map(Number);
      if (!n || nums.some((x) => !Number.isFinite(x) || x < 0)) {
        errors.push(`${file}:${i + 1} ${line}`);
        return;
      }
      const basis = ctx.b;
      const drink = ctx.d === '1';
      const item = {
        id: shortId(`${ctx.m}|${n}|${basis}`),
        n,
        m: ctx.m || null,
        cat: ctx.cat,
        b: basis,
        kcal: nums[0], p: nums[1], c: nums[2], f: nums[3],
        // conf=A (label resmi) / B (dihitung dari resep jelas) / AI (bawaan, dapat buffer)
        conf: ['A', 'B', 'AI'].includes(ctx.conf) ? ctx.conf : 'AI',
        v: ctx.v,
        s: ctx.s ? ctx.s.split(',').map((x) => x.trim()).filter(Boolean) : [],
        d: drink ? 1 : 0,
        a: ctx.a ? ctx.a.split(',').map((x) => x.trim()) : [],
        rec: 0,
        src: 'extra',
      };
      if (ctx.ref) item.ref = ctx.ref;
      if (basis === 'porsi') item.sl = sl || '1 porsi';
      else {
        item.sg = Number(sg) || (drink ? 250 : 100);
        item.sl = sl || `1 porsi (${item.sg} ${basis})`;
      }
      items.push(item);
    });
  }
  if (errors.length) throw new Error('Baris id-extra tidak valid:\n' + errors.join('\n'));
  return items;
}
