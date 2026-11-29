import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, server: { middlewareMode: true, ws:false, hmr:false, watch:null }, appType:'custom', logLevel:'error' });
try {
  const { buildCatalog } = await server.ssrLoadModule('/src/ui/app/bootstrap.ts');
  const catalog = buildCatalog();
  const recIds = new Set(catalog.recommendable.map(i=>i.id));
  const rows = catalog.items.map(i => ({
    id: i.id, name: i.name, aliases: i.aliases, kind: i.kind, unit: i.unit, category: i.category, cuisine: i.cuisine,
    servingGrams: i.servingGrams, channel: i.channel, per100g: i.record.per100g, merchant: i.sharedNutrition?.displayBrand ?? i.restaurant?.info?.name ?? i.product?.brand ?? null,
    portion: i.restaurant?.item?.portion_label ?? null, rest: i.restaurant ? { kcal:i.restaurant.item.kcal, p:i.restaurant.item.protein_g, c:i.restaurant.item.carb_g, f:i.restaurant.item.fat_g, g:i.restaurant.item.serving_g, ev:i.restaurant.item.evidence } : null,
    prod: i.product ? { ss:i.product.serving_size, su:i.product.serving_unit, ps:i.product.package_size, pu:i.product.package_unit } : null,
    conf: i.sharedNutrition?.confidenceLabel ?? null, src: i.record.provenance?.source ?? i.sharedNutrition?.source ?? null,
    rec: recIds.has(i.id), allergens: i.record.allergens ?? null,
  }));
  writeFileSync(process.argv[2], JSON.stringify(rows));
  console.log(rows.length, 'rec', recIds.size);
} finally { await server.close(); }
