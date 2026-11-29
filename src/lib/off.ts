/**
 * Open Food Facts (ODbL) — pencarian online & barcode untuk produk kemasan
 * yang belum ada di database. Gratis, tanpa kunci API, mendukung CORS.
 * Hanya produk dengan energi + 3 makro per 100 g/ml yang diterima.
 */
import type { Food } from './foods';

interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_id?: string;
  brands?: string;
  quantity?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: Record<string, number | string | undefined>;
}

const n = (v: unknown): number | null => {
  const x = typeof v === 'string' ? Number(v) : v;
  return typeof x === 'number' && Number.isFinite(x) ? x : null;
};

export function offToFood(p: OffProduct): Food | null {
  const name = (p.product_name_id || p.product_name || '').trim();
  const nu = p.nutriments ?? {};
  let kcal = n(nu['energy-kcal_100g']);
  if (kcal === null && n(nu['energy_100g']) !== null) kcal = n(nu['energy_100g'])! / 4.184;
  const prot = n(nu['proteins_100g']);
  const carb = n(nu['carbohydrates_100g']);
  const fat = n(nu['fat_100g']);
  if (!name || !p.code || kcal === null || prot === null || carb === null || fat === null) return null;
  if (kcal > 950 || prot + carb + fat > 105) return null; // data rusak
  const isMl = /\bml\b|\bl\b|liter/i.test(`${p.quantity ?? ''} ${p.serving_size ?? ''}`);
  const sq = n(p.serving_quantity);
  const brand = p.brands?.split(',')[0]?.trim() || null;
  return {
    id: `off-${p.code}`,
    n: name,
    m: brand,
    cat: 'Produk kemasan (Open Food Facts)',
    b: isMl ? 'ml' : 'g',
    kcal: Math.round(kcal * 10) / 10,
    p: Math.round(prot * 10) / 10,
    c: Math.round(carb * 10) / 10,
    f: Math.round(fat * 10) / 10,
    conf: 'A',
    v: 'kemasan',
    s: ['snack'],
    d: isMl ? 1 : 0,
    a: [p.code],
    rec: 0,
    sg: sq && sq > 0 && sq < 2000 ? sq : 100,
    sl: sq && sq > 0 ? `1 sajian (${p.serving_size ?? `${sq} ${isMl ? 'ml' : 'g'}`})` : `100 ${isMl ? 'ml' : 'g'}`,
    ref: 'Open Food Facts (label kemasan)',
  };
}

const FIELDS = 'code,product_name,product_name_id,brands,quantity,serving_size,serving_quantity,nutriments';

export async function searchOff(query: string, signal?: AbortSignal): Promise<Food[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&json=1&page_size=30&fields=${FIELDS}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`Open Food Facts tidak merespons (${r.status})`);
  const d = (await r.json()) as { products?: OffProduct[] };
  return (d.products ?? []).map(offToFood).filter((x): x is Food => x !== null);
}

export async function lookupBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  const clean = code.replace(/\D/g, '');
  if (clean.length < 8) return null;
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${FIELDS}`, { signal });
  if (!r.ok) return null;
  const d = (await r.json()) as { status?: number; product?: OffProduct };
  if (d.status !== 1 || !d.product) return null;
  return offToFood({ ...d.product, code: d.product.code ?? clean });
}
