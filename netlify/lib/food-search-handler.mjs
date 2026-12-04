/**
 * Handler pencarian menu di web (dipakai netlify/functions/food-search.mjs).
 * Dipisah dari file function supaya bisa dites dengan fetch tiruan (src/lib/food-search.test.ts).
 *
 * Alur:
 *  1. Gemini + Google Search grounding → cari angka gizi resmi (situs brand, label, basis data).
 *     Grounding tidak bisa digabung dengan responseSchema, jadi JSON diminta lewat prompt dan
 *     dibaca dengan parser toleran.
 *  2. Bila langkah 1 gagal (error, 429 kuota grounding, JSON tak terbaca, atau tak ada item valid),
 *     panggil Gemini TANPA tools dengan responseSchema → estimasi dekomposisi bahan.
 */
import { authorized, json } from './http.mjs';
import {
  FALLBACK_SCHEMA,
  MAX_QUERY,
  buildFallbackPrompt,
  buildGroundedPrompt,
  cleanQuery,
  extractText,
  groundingSources,
  parseModelJson,
  sanitizeItems,
} from './food-search-core.mjs';

/** Batas total kerja server; klien menunggu ±30 detik, Netlify memutus fungsi sinkron di 60 detik. */
const DEADLINE_MS = 27_000;
const GROUNDED_MS = 17_000;
const FALLBACK_MAX_MS = 12_000;
const MAX_TEXT = 60_000;

const ERR = {
  method: 'Gunakan POST.',
  noKey: 'Pencarian web belum aktif: GEMINI_API_KEY belum diisi di Netlify.',
  auth: 'Silakan masuk dulu untuk mencari menu di internet.',
  body: 'Format permintaan tidak valid.',
  short: 'Ketik minimal 2 huruf untuk mencari.',
  long: `Kata kunci terlalu panjang (maks ${MAX_QUERY} huruf).`,
  quota: 'Kuota AI gratis sedang habis. Coba lagi beberapa menit lagi.',
  slow: 'Pencarian web terlalu lama. Coba lagi sebentar lagi.',
  down: 'Layanan pencarian AI sedang bermasalah. Coba lagi.',
};

function thinking(model, budget) {
  // Batasi "thinking" supaya cepat; hanya untuk Gemini 2.5 Flash (model lain bisa menolak budget ini).
  return /2\.5-flash/.test(model) ? { thinkingConfig: { thinkingBudget: budget } } : {};
}

async function callGemini(fetchImpl, model, apiKey, payload, ms) {
  try {
    const r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(ms),
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => '');
      return { ok: false, status: r.status, detail: detail.slice(0, 300) };
    }
    return { ok: true, status: r.status, data: await r.json() };
  } catch (e) {
    const timeout = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
    return { ok: false, status: timeout ? 504 : 0, detail: String(e).slice(0, 200) };
  }
}

/**
 * @param {Request} req
 * @param {Record<string, string | undefined>} env
 * @param {{ fetch?: typeof fetch, authorize?: (req: Request) => Promise<boolean>, log?: (...a: unknown[]) => void }} deps
 */
export async function handleFoodSearch(req, env = process.env, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const authorize = deps.authorize ?? ((r) => authorized(r, env));
  const log = deps.log ?? ((...a) => console.error(...a));
  const model = env.GEMINI_MODEL || 'gemini-4-hydrogen';

  if (req.method !== 'POST') return json(405, { error: ERR.method });
  if (env.AI_GEMINI_ZERO_COST_VERIFIED !== 'true') return json(503, { error: 'Fitur AI menunggu verifikasi kuota gratis oleh pengelola. Gunakan database makanan sementara.' });
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return json(503, { error: ERR.noKey });
  if (!(await authorize(req))) return json(401, { error: ERR.auth });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: ERR.body });
  }
  const raw = typeof body?.q === 'string' ? body.q : '';
  const q = cleanQuery(raw);
  if (!q) return json(400, { error: raw.trim().length > MAX_QUERY ? ERR.long : ERR.short });

  const started = Date.now();

  // 1) Grounded: Google Search.
  const g = env.GEMINI_SEARCH_ENABLED === 'true' && env.AI_GEMINI_SEARCH_ZERO_COST_VERIFIED === 'true' ? await callGemini(
    fetchImpl,
    model,
    apiKey,
    {
      contents: [{ role: 'user', parts: [{ text: buildGroundedPrompt(q) }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.1, ...thinking(model, 1024) },
    },
    GROUNDED_MS,
  ) : { ok: false, status: 0, detail: 'grounding disabled' };
  if (g.ok) {
    const cand = g.data?.candidates?.[0];
    const meta = cand?.groundingMetadata;
    const sources = groundingSources(meta);
    const parsed = parseModelJson(extractText(g.data).slice(0, MAX_TEXT));
    if (parsed) {
      const items = sanitizeItems(parsed.items, { grounded: true, sources });
      if (items.length || parsed.not_food === true) {
        const entry = meta?.searchEntryPoint?.renderedContent;
        return json(200, {
          items,
          query: q,
          grounded: true,
          sources: items.length ? sources : [],
          search_entry: items.length && typeof entry === 'string' ? entry.slice(0, 20_000) : null,
          ...(items.length ? {} : { not_food: true }),
        });
      }
      log('food-search: grounded tanpa item valid', cand?.finishReason ?? '');
    } else {
      log('food-search: JSON grounded tak terbaca', cand?.finishReason ?? '');
    }
  } else {
    if (env.GEMINI_SEARCH_ENABLED === 'true') log('food-search: grounded gagal', g.status);
  }

  // 2) Cadangan: estimasi dekomposisi tanpa internet (responseSchema).
  const remaining = DEADLINE_MS - (Date.now() - started);
  let fb = { ok: false, status: 504, detail: 'waktu habis sebelum panggilan cadangan' };
  if (remaining >= 4000) {
    fb = await callGemini(
      fetchImpl,
      model,
      apiKey,
      {
        contents: [{ role: 'user', parts: [{ text: buildFallbackPrompt(q) }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: FALLBACK_SCHEMA,
          ...thinking(model, 512),
        },
      },
      Math.min(FALLBACK_MAX_MS, remaining - 500),
    );
    if (fb.ok) {
      const parsed = parseModelJson(extractText(fb.data).slice(0, MAX_TEXT));
      if (parsed) {
        const items = sanitizeItems(parsed.items, { grounded: false });
        return json(200, {
          items,
          query: q,
          grounded: false,
          sources: [],
          search_entry: null,
          ...(!items.length && parsed.not_food === true ? { not_food: true } : {}),
        });
      }
      log('food-search: JSON cadangan tak terbaca');
      return json(502, { error: 'Jawaban AI tidak bisa dibaca. Coba lagi.' });
    }
    log('food-search: cadangan gagal', fb.status);
  }

  if (fb.status === 429 || (g.status === 429 && fb.status !== 504)) return json(429, { error: ERR.quota });
  if (fb.status === 504 || g.status === 504) return json(502, { error: ERR.slow });
  return json(502, { error: ERR.down });
}
