# CLAUDE.md — takaran. (Calorie Tracker)

Aturan utama untuk Claude Code di repo ini. Baca sampai habis sebelum mengubah apa pun.
Pemilik proyek menulis dalam bahasa Indonesia: **jawab dan jelaskan hasil kerja dalam bahasa Indonesia yang santai, jelas, dan mudah dipahami.**

---

## 1. Ringkasan arsitektur

Web app pelacak kalori untuk diet / maintain / bulking.
Stack: **React 18 + TypeScript + Vite**, CSS biasa (`src/ui/styles.css`), **Supabase** (Auth + RLS + tabel `community_foods`),
**Netlify** (hosting statis + Netlify Functions). Situs produksi: `https://calorie-trakcer.netlify.app`
— **setiap merge ke `main` otomatis ter-deploy ke produksi.**

| Area | File utama |
|---|---|
| Profil → BMR/TDEE → target diet/maintain/bulking, makro, air | `src/lib/metabolic.ts` |
| Intermittent fasting (timer, fase, riwayat, streak) | `src/lib/fasting.ts`, `src/ui/Fasting.tsx` |
| Hidrasi | `src/ui/Water.tsx` |
| Catat makanan, satuan porsi, extras (minyak, gula, dll.) | `src/ui/LogFood.tsx`, `src/lib/foods.ts` |
| Rekomendasi menu per waktu makan | `src/lib/recommend.ts`, `src/ui/Recs.tsx` |
| AI Log (foto/teks → komponen + gram + makro) | `netlify/functions/ai-estimate.mjs` (Gemini, kunci di env server), `src/lib/ai.ts`, `src/ui/AiLog.tsx` |
| Open Food Facts (cari + barcode, dipanggil dari browser) | `src/lib/off.ts` |
| Penyimpanan data pengguna | `src/data/cloud-store.ts` (Supabase), `src/data/local-store.ts` (mode lokal), `src/data/migrate.ts` |
| Database makanan bersama | `src/data/community.ts` ↔ tabel Supabase `community_foods` (`supabase/002_community_foods.sql`) |

### Database makanan hybrid

1. **Statis, dibangun saat build** — `public/foods.json` (±8,5 MB, ±33.400 item), dimuat sekali oleh `loadFoods()` di `src/lib/foods.ts`.
2. **Dinamis, tumbuh sendiri** — `community_foods` di Supabase (makanan buatan pengguna, hasil OFF, hasil AI Log), dibaca `listCommunityFoods()` dan digabung di `App.tsx`.

### Pipeline build database (`data/` → `scripts/build-foods.mjs` → `public/foods.json`)

`npm run foods` (= `node scripts/build-foods.mjs [data/nourish-v26-export.json]`) menjalankan urutan:

1. Ekspor katalog NOURISH V26 (`data/nourish-v26-export.json`) → item ringkas + tag venue/slot/porsi bawaan.
   ⚠️ File ini **di-gitignore** dan dibuat dari repo NOURISH (`scripts/export-from-nourish.mjs`). Tanpa file ini build-foods gagal —
   jangan pernah menulis ulang `public/foods.json` dari nol; kalau file ekspor tidak ada, tambahkan data lewat jalur di bawah dan minta file ekspornya ke pemilik.
2. Item kosong → estimasi kemiripan nama dari gerai yang sama (`conf: 'E'`).
3. Sisa item kosong → `data/ai-estimates-*.tsv` (`id \t kcal \t p \t c \t f [\t sg \t label]`, `conf: 'AI'`). Build memberi peringatan bila Atwater menyimpang >20%.
4. Makro yang masih kosong dilengkapi dari sisa energi (flag `mx: 1`).
5. `scripts/core-foods.mjs` — makanan inti dengan satuan rumah tangga (`u: [{l, g}]`).
6. `scripts/extra-foods.mjs` membaca `data/id-extra-*.txt` — **jalur utama untuk menu brand/resto baru**:
   ```
   @ m=Nama Brand; cat=Nama Brand; v=merchant; b=porsi; s=snack; d=0; a=alias1,alias2
   Nama menu | kcal | protein | karbo | lemak [| label porsi [| gram porsi]]
   ```
7. `scripts/composed-foods.mjs` — variasi yang dihitung per komponen (lauk × cara masak × karbo).
8. USDA SR Legacy, BLS 4.0, IFCT 2017 (`scripts/usda-foods.mjs`, `scripts/open-datasets.mjs`).
9. Ringkas (buang field default) → tulis `public/foods.json` + statistik.

Tipe `Food` (lihat `src/lib/foods.ts`): `kcal/p/c/f` per 100 g/ml (`b: 'g'|'ml'`) atau per 1 porsi (`b: 'porsi'`);
`conf` = tingkat sumber; `src` = asal; `sg/sl` porsi acuan; `u` satuan rumah tangga; `a` alias pencarian.
Item `conf: 'AI'` otomatis diberi **buffer** di `nutrientsFor()` (+25% bila <300 kkal, +75..100 kkal bila ≥300).

Tambahan tanpa rebuild penuh (selama file ekspor NOURISH tidak ada):
- `scripts/gen/*.mjs` — generator dekomposisi komponen (pustaka bahan `scripts/gen/lib.mjs`), id stabil berawalan `g`.
- `data/corrections.tsv` — koreksi nilai item lama per id (id tidak berubah).
- `node scripts/check-gen.mjs <file>` — cek satu generator/file id-extra tanpa menulis apa pun.
- `node scripts/patch-foods.mjs` — tambahkan/perbarui semua sumber di atas ke `public/foods.json` (idempoten, item lama tak dihapus).
- `node scripts/audit-foods.mjs [--all] [--strict]` — audit Atwater, nol palsu, batas fisik, duplikat → `research/audit-*.csv`.
- `src/lib/plates.ts` — template "Isi piringmu" (nasi Padang, warteg, soto, bakso, dll.) untuk memecah satu piring per komponen.

Perintah: `npm test` (Vitest), `npm run typecheck`, `npm run build`, `npm run foods`.

---

## 2. Prinsip nutrisi ilmiah (adaptasi praktis NOURISH)

1. **Kelengkapan menu brand/resto lokal & global adalah prioritas** (contoh: Pipiltin Cocoa, Fried Chicken Master, kopi lokal,
   makanan Indonesia), tapi tetap dengan akurasi ilmiah — lebih baik 30 menu yang benar daripada 100 menu asal tebak.
2. **AI Food Decomposition** dipakai jika label gizi resmi tidak tersedia. Setiap menu diurai menjadi:
   bahan utama (berat mentah → berat matang / cooking yield), tepung/kulit/batter, minyak terserap (sesuai metode goreng),
   gula & sirup, saus/topping, susu/krim, lalu dijumlahkan. Referensi gizi bahan: TKPI, USDA FoodData Central, label resmi.
3. **Dilarang mengisi data yang belum diketahui dengan angka `0` palsu.** Nilai tak diketahui = `null` / tidak dimasukkan,
   bukan `0`. Nilai `0` hanya boleh bila memang nol secara ilmiah (mis. lemak pada air mineral, karbo pada daging polos).
4. **Pisahkan metadata sumber dan tingkat keyakinan.** Pemetaan ke skema yang sudah ada (jangan membuat skema baru tanpa persetujuan):

   | Sumber (konsep) | Di kode sekarang | Keyakinan |
   |---|---|---|
   | `official` (label/situs resmi brand, kemasan, USDA) | `conf: 'A'` | `high` |
   | `ai_decomposed` dari resep/komponen yang jelas | `conf: 'B'` (dihitung dari resep) | `medium`–`high` |
   | `ai_decomposed` tebakan porsi/komposisi | `conf: 'AI'` (otomatis dapat buffer) | `medium`–`low` |
   | `community` (pengguna, OFF, AI Log) | `src: 'community'` + `source` `user`/`off`/`ai` | tergantung asal |

   Tingkat keyakinan & asumsi (berat porsi, metode masak) ditulis di komentar `#` pada file data dan/atau field `ref`.
5. **Satuan porsi lokal yang natural**: `gram`, `ml`, `pcs`, `potong`, `tusuk`, `bar`, `cup`, `porsi`. Isi label porsi
   (`sl`) yang jelas, mis. `1 cup (±350 ml)`, `1 potong dada (±120 g)`, `1 bar (40 g)`.
6. **Atwater 4-4-9**: `kcal ≈ 4·P + 4·K + 9·L`. Toleransi wajar ±10% (sampai ±20% untuk menu tinggi serat, gula alkohol, atau alkohol).
   Di luar itu wajib diperiksa ulang atau dijelaskan.
7. **Biaya runtime tambahan Rp0.** Riset & rekonstruksi database dilakukan saat build (`data/` + `scripts/`).
   Kalkulasi porsi di aplikasi deterministik (tanpa panggilan AI). Satu-satunya AI runtime adalah AI Log (Gemini free tier),
   dan hasilnya disimpan ke `community_foods` agar tidak perlu dihitung ulang.

---

## 3. Alur kerja agentic (pipeline otomatis)

Setiap permintaan **penambahan menu brand/makanan** atau **perbaikan fitur** dijalankan berantai:

```
mandor-nourish (rencana)
  → ahli-gizi-riset (riset menu & dekomposisi makro)
  → arsitek-database (input ke data/ & build/optimasi storage)
  → auditor-qa (audit Atwater 4-4-9, cek 0/duplikat, npm test, build)
```

- Untuk fitur AI Log / pertumbuhan database otomatis, sisipkan `insinyur-ai-runtime`; untuk UI/tracker, sisipkan `desainer-ux-tracker`
  (sebelum `auditor-qa`).
- **Sesi Claude utama adalah orkestratornya.** Subagent Claude Code tidak bisa memanggil subagent lain, jadi
  `mandor-nourish` mengembalikan rencana bernomor, lalu sesi utama memanggil agen berikutnya satu per satu
  dan meneruskan keluaran agen sebelumnya sebagai masukan.
- Kerjakan secara bertahap dan terukur: satu brand / satu fitur per putaran, hasil konkret (file berubah, test lulus),
  bukan laporan teoritis panjang.
- Bekerja di branch fitur, lalu buka Pull Request. Merge ke `main` = deploy produksi.

### Batas keras (wajib minta persetujuan eksplisit pemilik)

- **JANGAN** merge ke `main`, deploy, atau mengubah setelan Netlify tanpa persetujuan eksplisit.
- **JANGAN** menjalankan migrasi / SQL apa pun di Supabase live (proyek `takaran`), dan jangan pernah menyentuh proyek NOURISH.
  Perubahan skema ditulis sebagai file `supabase/00X_*.sql` baru di PR; pemilik yang menjalankannya.
- **JANGAN** overwrite data produksi (mis. menulis ulang `public/foods.json` dari nol, menghapus item, mengubah id item yang sudah ada —
  id dipakai oleh catatan makan pengguna).
- Jangan pernah menaruh `service_role` / secret key di kode atau repo. `GEMINI_API_KEY` hanya di env Netlify (Functions).

### Cara melaporkan hasil

Bahasa Indonesia santai. Mulai dari hasilnya (apa yang berubah, berapa menu ditambah, test lulus/tidak),
lalu asumsi penting dan hal yang butuh keputusan pemilik. Jangan menyembunyikan test yang gagal.
