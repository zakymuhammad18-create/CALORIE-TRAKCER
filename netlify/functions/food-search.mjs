/**
 * Cari info gizi menu restoran/gerai/kaki lima yang belum ada di database, memakai
 * Google Gemini (free tier, kunci yang sama dengan AI Log) + Google Search grounding.
 *
 * POST /.netlify/functions/food-search
 *   body: { q: string }   (2..80 huruf)
 *   resp: {
 *     items: [{ name, brand, portion_label, portion_grams, unit, kcal, p, c, f,
 *               source: 'official'|'estimate', source_url, source_name, confidence, note, grounded }],
 *     query, grounded, sources: [{ uri, title, domain }], search_entry: string|null, not_food?
 *   }
 *   Gizi untuk SATU porsi sesuai portion_label. Maks 8 item.
 *
 * Kunci API hanya di server: env GEMINI_API_KEY (opsional GEMINI_MODEL). Jika Supabase
 * dikonfigurasi, wajib login. Logika ada di netlify/lib/food-search-handler.mjs.
 */
import { PROVIDER_HOLD } from '../lib/provider-hold.mjs';
import { json } from '../lib/http.mjs';
import { handleFoodSearch } from '../lib/food-search-handler.mjs';

export default async (req) => PROVIDER_HOLD ? json(503, { error: "Pencarian AI ditahan sampai verifikasi kuota dan privasi." }) : handleFoodSearch(req, process.env);
