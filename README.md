# takaran. — pelacak kalori diet & bulking

Web app untuk menghitung kebutuhan kalori harian, mencatat makanan & minuman Indonesia
(kaki lima, warteg, padang, restoran, merchant mall, produk kemasan), memantau sisa kalori
dan makro, mencatat hidrasi, dan mendapat rekomendasi menu per waktu makan yang berganti tiap jam.
Penerus [NOURISH](https://github.com/zakymuhammad18-create/NOURISH) dengan mekanisme yang diperbaiki.

## Fitur

- **Profil → BMR/TDEE → target.** Mifflin-St Jeor × faktor aktivitas. Diet: Ringan / Sedang / Agresif / **Ekstrem**
  (0,25–1 kg/minggu). Bulking: Lean / Standar / Agresif. Mode ekstrem boleh dipilih dengan peringatan;
  target tidak pernah di bawah 1.500 kkal (pria) / 1.200 kkal (wanita). Remaja dibatasi ke mode ringan.
- **Target makro** dari berat badan (protein 1,4–2,2 g/kg), lemak 25% energi, sisanya karbo. Target air otomatis.
- **Catat makanan** per porsi gerai, per gram/ml, atau satuan rumah tangga (centong, butir, potong, gelas),
  plus tambahan yang sering lupa dicatat (minyak, gula, kecap, SKM, santan, nasi tambahan, kerupuk).
- **Ledger harian** per waktu makan, ubah/hapus dengan urungkan, grafik 7 hari dan total defisit/surplus mingguan.
- **Hidrasi** dalam ml, terpisah dari minuman berkalori.
- **Rekomendasi**: sisa kalori dibagi ke waktu makan yang belum lewat; porsi diskalakan agar pas;
  skor memperhitungkan tujuan (protein padat saat diet), profil pekerjaan (kantoran, lapangan, pelajar, guru, bos),
  kualitas data, dan menu yang baru dimakan. Mode “Masak” menyusun piring dari makanan inti. Berganti tiap jam.
- **Database: 46.400+ makanan & minuman, semuanya punya kalori, protein, karbo, dan lemak.**
  Katalog NOURISH, 1.100+ menu Indonesia tambahan (chain kopi & restoran, kaki lima, minuman, minimarket),
  12.400+ variasi menu sehari-hari yang dihitung per komponen (lauk × cara masak × nasi, sayur, mi, nasi goreng,
  piring warteg, kopi/teh/boba per tingkat gula, jus, roti, sereal), 5.900+ bahan USDA, 7.100+ bahan BLS Jerman,
  dan 540 bahan IFCT India. Jika tidak ketemu, aplikasi otomatis mencari di Open Food Facts dan menawarkan hitung
  dengan AI; pencatatan baru tidak menerbitkan makanan ke komunitas.
  Setiap item diberi label tingkat keyakinan (Data resmi / Dihitung dari resep / Estimasi / Estimasi AI). Pencarian
  memahami sebutan sehari-hari (“mekdi”, “nasgor”, “telor”). Produk yang belum ada bisa dicari online di
  Open Food Facts atau di-scan barcodenya, atau dibuat sendiri.
- **AI foto & teks (Google Gemini, gratis)**: foto piring atau tulis menunya ("nasi padang rendang + es teh").
  AI memecah per komponen dengan perkiraan gram, kalori, dan makro. Tiap komponen bisa dicocokkan dengan
  database (gram dari AI × gizi per 100 g yang lebih akurat), diubah porsinya, atau dicatat sekaligus.
- **Semua item punya kalori & makro.** Item yang di NOURISH kosong diisi "Estimasi AI" (label terpisah, tidak
  masuk rekomendasi); makro yang hilang dilengkapi dari sisa energi.
- **Akun**: Supabase Auth (email + kata sandi), data per akun dengan Row Level Security.
  Tanpa konfigurasi Supabase, aplikasi berjalan dalam **mode lokal** (data di peramban).
- **Label dan estimasi.** Angka label tidak dinaikkan. Buffer lama dimatikan untuk estimasi sampai
  ada kalibrasi. Makro yang kosong tidak dianggap nol oleh kalkulator. Periksa hasil foto label
  per sajian, lalu sesuaikan jumlah yang dikonsumsi. Untuk label tanpa gram/ml gunakan input manual per porsi.
- **Catat tanpa masuk.** Jurnal makanan dan air terpisah di browser pribadi. Buka kembali dari
  browser yang sama. Tidak tersinkron, tidak masuk antrean migrasi, dan bisa dibaca oleh pemakai
  browser tersebut. Menghapus data situs juga menghapus jurnal. Katalog awal perlu koneksi.
  AI, barcode dan pencarian online tidak tersedia pada jurnal ini.
- **Target bisa diedit.** Target kalori dan target air harian bisa diisi sendiri (Profil, Beranda ✏️, Hidrasi),
  atau dikembalikan ke otomatis. Makro menyesuaikan target kalori.
- **Puasa (Intermittent Fasting).** Pola 12:12 sampai OMAD 23:1, puasa 36/48/72 jam, atau atur sendiri
  (lama puasa dalam jam, jendela makan dalam menit, termasuk di bawah 1 jam). Timer puasa, sisa jendela makan,
  fase tubuh perkiraan, riwayat & beruntun, dan peringatan keamanan untuk puasa panjang.

## Menjalankan

```bash
npm ci
cp .env.example .env.local   # isi VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY (opsional)
npm run dev
```

Uji & build: `npm test`, `npm run typecheck`, `npm run build`.

## Supabase (akun & sinkron antar perangkat)

Tanpa Supabase, situs tetap jalan dalam **mode lokal** (data hanya di peramban tiap orang). Untuk akun:

1. Buat proyek baru di supabase.com (free tier, Rp0).
2. SQL Editor → New query → tempel isi `supabase/schema.sql` → Run. Ulangi untuk `supabase/002_community_foods.sql`.
3. Authentication → Sign In / Providers → Email aktif.
   Authentication → URL Configuration: **Site URL** `https://calorie-trakcer.netlify.app`, dan tambahkan
   `https://calorie-trakcer.netlify.app/**` di Redirect URLs.
4. Project Settings → API Keys: salin **Project URL** dan **publishable key** (atau `anon` `public` di proyek lama).
   Jangan pernah memakai `service_role` / secret key.

## Deploy ke Netlify

Import repo ini di Netlify. Build command dan folder `dist` sudah diatur di `netlify.toml`.
Project configuration → Environment variables → tambahkan:

| Key | Nilai |
|---|---|
| `VITE_SUPABASE_URL` | Project URL Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | publishable key (atau isi `VITE_SUPABASE_ANON_KEY` dengan anon key) |
| `GEMINI_API_KEY` | kunci Gemini (scope Functions, rahasia) |

Lalu Deploys → Trigger deploy → **Clear cache and deploy site**. Variabel `VITE_` dibaca saat build, jadi wajib deploy ulang.

### Mengaktifkan AI foto & teks

1. Buka [Google AI Studio](https://aistudio.google.com/apikey) → **Create API key** (gratis, tanpa kartu).
2. Netlify → Site configuration → Environment variables → tambah `GEMINI_API_KEY` (scope: Functions). Opsional:
   `GEMINI_MODEL` (bawaan `gemini-2.5-flash`).
3. Deploy ulang. Kunci hanya dipakai di `netlify/functions/ai-estimate.mjs` dan tidak pernah sampai ke browser.
   Bila Supabase aktif, hanya pengguna yang login yang bisa memakai fungsi ini.

Catatan: free tier Gemini punya batas permintaan per menit/hari, dan Google dapat memakai data free tier untuk
meningkatkan layanannya. Jangan unggah foto berisi data pribadi. Fitur AI tidak berjalan di `npm run dev`
(pakai `netlify dev` bila ingin mencoba lokal).

## Database makanan

`public/foods.json` dibangun oleh `scripts/build-foods.mjs` dari ekspor katalog NOURISH
(`scripts/export-from-nourish.mjs`, dijalankan di dalam repo NOURISH) dan `scripts/core-foods.mjs`.

| Label | Arti |
|---|---|
| Data resmi | Informasi gizi resmi merchant, label kemasan (Open Food Facts), atau USDA |
| Dihitung dari resep | Dihitung dari komposisi bahan |
| Estimasi referensi | Estimasi dari referensi yang belum diverifikasi vendor |
| Estimasi menu serupa | Disalin dari menu bernama sama di gerai yang sama |
| Estimasi AI | Item yang gizinya kosong di NOURISH, diisi estimasi AI per porsi khas Indonesia (`data/ai-estimates-*.tsv`). Bisa dicatat, tidak dipakai untuk rekomendasi |
| Diisi sendiri | Dimasukkan pengguna |

Variasi menu sehari-hari (`scripts/composed-foods.mjs`) dihitung per komponen: gizi lauk matang per 100 g × berat
porsi, ditambah minyak/tepung/saus sesuai cara masak, ditambah karbohidrat (mis. nasi 150 g). Label: Estimasi AI.

Sumber tambahan:
- Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, CC BY 4.0. Not published by the
  Max Rubner-Institut. Kalori dihitung dengan faktor UE (karbo 4, protein 4, lemak 9, serat 2, alkohol 7). Berkas `data/bls-foods.csv`.
- Indian Food Composition Tables 2017 (IFCT, National Institute of Nutrition), via paket npm berlisensi MIT. Berkas `data/ifct2017-foods.csv`.

Sumber: USDA FoodData Central SR Legacy (domain publik; berkas `data/usda-sr-legacy.csv` diambil dari paket tempo-food-db — "Food nutrition data from TempoLife (tempolife.app), CC-BY-4.0"), USDA FoodData Central (CC0), Open Food Facts (ODbL — atribusi wajib), informasi gizi publik merchant,
dan perhitungan resep NOURISH. Status redistribusi data merchant mengikuti catatan `LICENSING-REVIEW.md` di NOURISH;
jaga repo tetap privat sampai ditinjau.

Semua angka kalori adalah estimasi. Aplikasi ini bukan pengganti saran dokter atau ahli gizi.
