/**
 * Estimasi gizi dari foto atau teks memakai Google Gemini (free tier).
 *
 * POST /.netlify/functions/ai-estimate
 *   body: { text?: string, image?: { mime: string, data: base64 } }
 *   resp: { items: [{ name, query, grams, kcal, p, c, f, confidence, note }], summary }
 *
 * Kunci API hanya ada di server: env GEMINI_API_KEY (Netlify → Site configuration
 * → Environment variables). Tidak pernah dikirim ke browser.
 * Jika Supabase dikonfigurasi, hanya pengguna yang login yang boleh memakai fungsi
 * ini (supaya kuota gratis tidak dipakai orang lain).
 *
 * Validasi: komponen dengan angka tidak valid DIBUANG (bukan diisi 0 palsu); energi yang
 * menyimpang >20% dari Atwater 4P+4K+9L ditandai keyakinan "rendah".
 */
import { authorized, json } from '../lib/http.mjs';
import { extractText, sanitizeAiComponents } from '../lib/food-search-core.mjs';

// Guarded route candidate; no automatic provider or billing fallback.
export function resolveGeminiTransport(env) {
  const fail = (error, code) => ({ ok: false, error, code });
  const route = env.AI_GEMINI_TRANSPORT || 'direct';
  if (route === 'direct') {
    if (env.AI_GEMINI_ZERO_COST_VERIFIED !== 'true') return fail('Fitur AI menunggu verifikasi kuota gratis oleh pengelola. Catat manual sementara.', 'DIRECT_FREE_TIER_UNVERIFIED');
    if (!env.GEMINI_API_KEY) return fail('Fitur AI belum diaktifkan: GEMINI_API_KEY belum diisi di Netlify.', 'DIRECT_KEY_MISSING');
    const model = env.GEMINI_MODEL || 'gemini-4-hydrogen';
    if (!/^gemini-[a-z0-9][a-z0-9.-]{0,95}$/.test(model)) return fail('Model Gemini tidak valid.', 'MODEL_INVALID');
    return { ok: true, route, model, apiKey: env.GEMINI_API_KEY, url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent` };
  }
  if (route !== 'netlify-managed') return fail('Konfigurasi jalur AI belum valid.', 'ROUTE_INVALID');
  // Explicit candidate, never an automatic fallback. The operator must verify
  // Free-plan hard cap, available hosting credits and app budget before enablement.
  if (env.AI_NETLIFY_CREDIT_BUDGET_VERIFIED !== 'true') return fail('Fitur AI menunggu verifikasi anggaran kredit Netlify. Catat manual sementara.', 'NETLIFY_BUDGET_UNVERIFIED');
  // Never reuse the personal Gemini key for the managed route.
  const apiKey = env.NETLIFY_AI_GATEWAY_KEY;
  const base = env.NETLIFY_AI_GATEWAY_URL || env.NETLIFY_AI_GATEWAY_BASE_URL;
  if (!apiKey || !base) return fail('Jalur Gemini terkelola Netlify belum tersedia.', 'NETLIFY_RUNTIME_MISSING');
  const match = /^https:\/\/([a-z0-9.-]+)(?::443)?(?:\/[a-z0-9._~/-]*)?$/i.exec(base);
  // Conservative allowlist; if the runtime uses another hostname, fail closed.
  if (!match || !/(^|\.)netlify\.com$/i.test(match[1])) return fail('Endpoint Gemini terkelola belum terverifikasi.', 'NETLIFY_ENDPOINT_UNVERIFIED');
  const model = env.AI_NETLIFY_GEMINI_MODEL;
  if (!model || !/^gemini-[a-z0-9][a-z0-9.-]{0,95}$/.test(model)) return fail('Model Gemini terkelola belum dikonfigurasi.', 'NETLIFY_MODEL_UNVERIFIED');
  return { ok: true, route, model, apiKey, url: `${base.replace(/\/+$/, '')}/v1beta/models/${model}:generateContent` };
}
const MAX_IMAGE_B64 = 6_000_000; // ±4,5 MB gambar
const MAX_TEXT = 600;

const PROMPT = `Kamu ahli gizi Indonesia. Uraikan makanan/minuman yang dimakan menjadi komponen terpisah
(mis. nasi putih, ayam goreng paha, sambal, es teh manis), lalu perkirakan berat/volume tiap komponen
dan gizinya UNTUK JUMLAH TERSEBUT (bukan per 100 g).
Aturan:
- Pakai porsi khas Indonesia (warteg, kaki lima, Padang, restoran cepat saji lokal) kecuali disebut lain.
- Hitung minyak goreng yang terserap, santan, gula pada minuman, dan saus/sambal bila terlihat/disebut.
- Jika pengguna menyebut jumlah ("2 centong", "setengah porsi", "gelas besar"), ikuti.
- kcal harus konsisten dengan 4*protein + 4*karbo + 9*lemak (selisih wajar karena serat/alkohol).
- "query" = nama generik singkat berbahasa Indonesia untuk dicari di database (mis. "ayam goreng paha").
- confidence: "tinggi" bila jelas, "sedang" bila porsi ditebak, "rendah" bila foto kurang jelas.
- Jika input bukan makanan, kembalikan items kosong dan jelaskan di summary.
Jawab dalam bahasa Indonesia.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          query: { type: 'STRING' },
          grams: { type: 'NUMBER' },
          unit: { type: 'STRING', enum: ['g', 'ml'] },
          kcal: { type: 'NUMBER' },
          p: { type: 'NUMBER' },
          c: { type: 'NUMBER' },
          f: { type: 'NUMBER' },
          confidence: { type: 'STRING', enum: ['tinggi', 'sedang', 'rendah'] },
          note: { type: 'STRING' },
        },
        required: ['name', 'query', 'grams', 'unit', 'kcal', 'p', 'c', 'f', 'confidence'],
      },
    },
    summary: { type: 'STRING' },
  },
  required: ['items', 'summary'],
};

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Gunakan POST.' });
  const transport = resolveGeminiTransport(process.env);
  if (!transport.ok) return json(503, { error: transport.error, code: transport.code });
  const { apiKey } = transport;
  if (!(await authorized(req))) return json(401, { error: 'Silakan masuk dulu untuk memakai fitur AI.' });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Format permintaan tidak valid.' });
  }
  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, MAX_TEXT) : '';
  const image = body?.image && typeof body.image.data === 'string' ? body.image : null;
  if (!text && !image) return json(400, { error: 'Tulis makanan atau unggah foto.' });
  if (image && (image.data.length > MAX_IMAGE_B64 || !/^image\/(jpeg|png|webp|heic|heif)$/.test(image.mime))) {
    return json(413, { error: 'Foto terlalu besar atau formatnya tidak didukung.' });
  }

  const parts = [{ text: PROMPT }];
  if (image) parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  parts.push({ text: text ? `Keterangan pengguna: ${text}` : 'Perkirakan isi foto ini.' });

  let r;
  try {
    r = await fetch(transport.url, {
    method: 'POST',
    signal: AbortSignal.timeout(25_000),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(transport.route === 'netlify-managed' ? { maxOutputTokens: 2048 } : {}) },
    }),
    });
  } catch {
    return json(502, { error: 'Koneksi ke Gemini gagal atau waktu habis. Coba lagi.' });
  }
  if (r.status === 402) return json(503, { error: 'Layanan AI memerlukan pembayaran atau kredit tidak tersedia. Tidak ada fallback berbayar.', code: 'AI_PAYMENT_REQUIRED' });
  if (r.status === 401 || r.status === 403) return json(503, { error: 'Akses model atau kredensial AI belum valid.', code: 'AI_ACCESS_DENIED' });
  if (r.status === 404) return json(503, { error: 'Model Gemini belum tersedia untuk project API ini.' });
  if (r.status === 429) return json(429, { error: 'Batas permintaan atau kuota AI tercapai. Coba lagi setelah batas direset.', code: 'AI_RATE_LIMIT' });
  if (!r.ok) {
    console.error('Gemini error', r.status);
    return json(502, { error: 'Layanan AI sedang bermasalah. Coba lagi.' });
  }
  let parsed;
  try {
    parsed = JSON.parse(extractText(await r.json()));
  } catch {
    return json(502, { error: 'Jawaban AI tidak bisa dibaca. Coba lagi.' });
  }
  // Tidak ada 0 palsu: angka hilang/rusak = komponen dibuang (tidak ditampilkan & tidak dibagikan).
  if (!Array.isArray(parsed?.items)) return json(502, { error: 'Format hasil Gemini tidak valid.' });
  const items = sanitizeAiComponents(parsed.items);
  if (items.length !== parsed.items.length) return json(502, { error: 'Sebagian hasil nutrisi tidak valid. Coba ulangi estimasi.' });
  return json(200, { items, summary: String(parsed?.summary ?? '').slice(0, 300) });
};
