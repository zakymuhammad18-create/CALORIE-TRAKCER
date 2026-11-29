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
 */

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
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

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function authorized(req) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://ivzqasncpbtyylvesweu.supabase.co';
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_K67DNu9y1WMkZKxxXqaXew_k2a2qV2X';
  if (!url || !key) return true; // mode lokal tanpa akun
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return false;
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${token}` } });
  return r.ok;
}

const num = (x) => (Number.isFinite(+x) && +x >= 0 ? Math.round(+x * 10) / 10 : 0);

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Gunakan POST.' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(503, { error: 'Fitur AI belum diaktifkan: GEMINI_API_KEY belum diisi di Netlify.' });
  if (!(await authorized(req))) return json(401, { error: 'Silakan masuk dulu untuk memakai fitur AI.' });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Format permintaan tidak valid.' });
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT) : '';
  const image = body.image && typeof body.image.data === 'string' ? body.image : null;
  if (!text && !image) return json(400, { error: 'Tulis makanan atau unggah foto.' });
  if (image && (image.data.length > MAX_IMAGE_B64 || !/^image\/(jpeg|png|webp|heic|heif)$/.test(image.mime))) {
    return json(413, { error: 'Foto terlalu besar atau formatnya tidak didukung.' });
  }

  const parts = [{ text: PROMPT }];
  if (image) parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  parts.push({ text: text ? `Keterangan pengguna: ${text}` : 'Perkirakan isi foto ini.' });

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  if (r.status === 429) return json(429, { error: 'Kuota AI gratis sedang habis. Coba lagi beberapa menit lagi.' });
  if (!r.ok) {
    console.error('Gemini error', r.status, (await r.text()).slice(0, 500));
    return json(502, { error: 'Layanan AI sedang bermasalah. Coba lagi.' });
  }
  const data = await r.json();
  const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json(502, { error: 'Jawaban AI tidak bisa dibaca. Coba lagi.' });
  }
  const items = (Array.isArray(parsed.items) ? parsed.items : []).slice(0, 15).map((it) => ({
    name: String(it.name ?? 'Makanan').slice(0, 80),
    query: String(it.query ?? it.name ?? '').slice(0, 60),
    grams: Math.max(1, num(it.grams)),
    unit: it.unit === 'ml' ? 'ml' : 'g',
    kcal: num(it.kcal),
    p: num(it.p),
    c: num(it.c),
    f: num(it.f),
    confidence: ['tinggi', 'sedang', 'rendah'].includes(it.confidence) ? it.confidence : 'sedang',
    note: it.note ? String(it.note).slice(0, 160) : undefined,
  }));
  return json(200, { items, summary: String(parsed.summary ?? '').slice(0, 300) });
};
