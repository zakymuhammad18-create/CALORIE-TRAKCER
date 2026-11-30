# Riset pilot: Nasi Padang Ayam Gulai, Fried Chicken Master, Pipiltin Cocoa

Disusun oleh ahli-gizi-riset, 2026-11-30. Draf riset ini belum masuk ke `data/`.
Acuan gizi bahan yang dipakai di seluruh dokumen (per 100 g):
- Nasi putih (TKPI): 180 kkal, P 3,0, K 39,8, L 0,3
- Santan perasan dengan air (TKPI): ±122 kkal, P 2,0, K 7,6, L 10,0
- Nangka muda (TKPI): 51 kkal, P 2,0, K 11,3, L 0,4
- Daun singkong (TKPI): ±50 kkal, P 6,8, K 7,9, L 1,2
- Ayam, data USDA SR Legacy:
  - dada tanpa kulit direbus/stew: 151 kkal, P 29, L 3
  - paha + kulit stew: 232 kkal, P 23,3, L 14,7
  - dada + kulit mentah: 172 kkal, P 20,9, L 9,3
  - paha + kulit mentah: 221 kkal, P 16,5, L 16,6
  - sayap mentah: 191 kkal, P 17,5, L 12,8
  - ayam utuh (daging + kulit) mentah: 215 kkal, P 18,6, L 15,1
  - dada tanpa kulit mentah: 120 kkal, P 22,5, L 2,6
- Lain-lain (USDA):
  - minyak: 884 kkal, L 100
  - tepung tapioka/pati: ±350 kkal, K 87
  - susu full cream: 61 kkal, P 3,2, K 4,8, L 3,3
  - dark chocolate 70–85%: 598 kkal, P 7,8, K 45,9, L 42,6
  - dark chocolate 60–69%: 579 kkal, P 6,1, K 52,4, L 38,3

---

## A. Audit "Nasi Padang Ayam Gulai" (id `npcYsmrLA`)

Data sekarang: 171 kkal/100 g × 455 g = **778 kkal per porsi (P 29, K 62, L 46)**. Pengecekan Atwater: 4·29 + 4·62 + 9·46 = 778, jadi konsisten secara internal.
Entri ini tidak punya `ref`, sehingga **tidak bisa dipastikan** apakah sambal, gulai nangka, dan daun singkong sudah ikut dihitung.

### Komponen 1 bungkus RM Padang (skenario tipikal)

| Komponen | Gram | kkal | P | K | L | Atwater | Sumber / asumsi |
|---|---|---|---|---|---|---|---|
| Nasi putih (bungkus) | 230 | 414 | 6,9 | 91,5 | 0,7 | 400 (−3%) | TKPI; nasi bungkus biasanya lebih banyak dari porsi piring (180–300 g) |
| Ayam gulai, 1 potong paha + kulit (bagian yang dimakan) | 90 | 209 | 20,9 | 0 | 13,2 | 202 (−3%) | USDA paha + kulit stew; berat dengan tulang ±120 g |
| Kuah gulai siraman + bumbu yang menempel | 60 | 78 | 1,2 | 4,8 | 6,3 | 81 (+4%) | Santan TKPI + minyak tumis bumbu, ±130 kkal/100 g |
| Gulai nangka (cubadak) | 60 | 57 | 1,0 | 5,4 | 3,6 | 58 (+2%) | Nangka muda TKPI + santan, ±95 kkal/100 g |
| Daun singkong rebus | 35 | 20 | 1,9 | 2,6 | 0,4 | 22 (+10%, karena serat) | TKPI |
| Sambal hijau (lado mudo) termasuk minyak | 20 | 33 | 0,3 | 1,4 | 3,0 | 34 | Kandungan minyak ±15%: minyak 3 g + cabai/bawang/tomat hijau 17 g |
| Sambal merah (balado) termasuk minyak | 10 | 19 | 0,2 | 0,9 | 1,7 | 20 | Kandungan minyak ±17% |
| **Total tipikal** | **505** | **830** | **32,4** | **106,6** | **28,9** | 816 (−2%) | |

### Skenario rendah, tipikal, dan tinggi

| Skenario | Isi | kkal | P | K | L |
|---|---|---|---|---|---|
| Rendah | Nasi 180 g, dada tanpa kulit 80 g, kuah 30 g, nangka 40 g, daun singkong 30 g, sambal hijau 15 g | **564** | 31,7 | 81 | 11 |
| Tipikal | Seperti tabel di atas | **830** | 32 | 107 | 29 |
| Tinggi | Nasi 300 g, paha atas besar 120 g, kuah 100 g, nangka 80 g, daun singkong 50 g, sambal hijau 30 g, sambal merah 20 g | **1141** | 44 | 142 | 42 |
| Tinggi + extra | Skenario tinggi + kerupuk merah 10 g (50 kkal; P 0,2, K 7, L 2,4) + perkedel 50 g (95 kkal; P 2, K 11, L 4,8) | **1286** | 46 | 160 | 50 |

Pembanding dari literatur populer:
- Dokter gizi RS Borromeus di CNN Indonesia: 550–770 kkal, versi ayam sekitar 550 kkal.
- Halodoc (mengutip FatSecret): nasi rendang lengkap 664 kkal, ayam pop dengan perkedel 838 kkal.

Belum ditemukan studi ilmiah yang menimbang komponen nasi Padang satu per satu, sehingga tabel di atas adalah dekomposisi dari data TKPI dan USDA.

### Vonis untuk 778 kkal

- **Total kalorinya masuk akal.** 778 kkal berada di dalam rentang 564–1141 kkal dan hanya sekitar 6% di bawah skenario tipikal (830 kkal).
- **Pembagian makronya salah.** Karbo 62 g terlalu rendah, karena nasi bungkus 230 g saja sudah berisi ±92 g karbo. Lemak 46 g terlalu tinggi; skenario tipikal hanya ±29 g.
- **Usulan nilai baru**, tanpa mengubah id: per porsi 505 g = 830 kkal, P 32, K 107, L 29. Dalam basis per 100 g: **164 kkal, P 6,4, K 21,1, L 5,7**, dengan `sg` 505.
- Label porsi yang disarankan: "1 bungkus (nasi ±230 g + ayam + kuah + nangka + daun singkong + sambal)".
- Rekomendasi tambahan: sediakan komponen Padang sebagai item add-on terpisah (sambal hijau 20 g, gulai nangka 60 g, kuah 60 g, perkedel, kerupuk). Dengan begitu pengguna bisa menambah atau mengurangi bagian piringnya sendiri.

---

## B. Fried Chicken Master (FCM)

Brand: Fried Chicken Master | kategori app: Fried Chicken Master | venue: merchant | alias: FCM, ayam jimbo, ayam taiwan, jimbo

Sumber menu:
- Situs resmi: friedchickenmaster.id/menu/ (kategori Master Meals, Little Masters, Paket Jimbo, Makanan Ringan, Satuan, Minuman)
- IDN Times, daftar menu dan harga per 14 Jan 2026: https://www.idntimes.com/food/dining-guide/daftar-menu-fried-chicken-master-00-mk1yf-59k81m
- detikFood: https://food.detik.com/resto-dan-kafe/d-5075325/fried-chicken-master-kriuk-crispy-ayam-goreng-berbumbu-mangga-dan-mala
- Ultimagz (Dada Love Cut ±20×15 cm): https://ultimagz.com/review/fried-chicken-master-sajikan-ayam-goreng-sebesar-wajah-manusia/

FCM adalah brand Taiwan (Super Qin Group). **Tidak ada label gizi resmi**, jadi semua nilai adalah `ai_decomposed` (di kode: `conf: 'AI'`).

Pembanding: satu cutlet ayam Taiwan (雞排) besar sekitar 630 kkal (health.udn.com).

Asumsi Jimbo dasar (cutlet dada tanpa tulang, dipipihkan):

| Bahan | Takaran | Gizi |
|---|---|---|
| Dada mentah | 200 g | 240 kkal, P 45, L 5,2 |
| Pati/tepung pelapis | 30 g | 105 kkal, K 26 |
| Minyak terserap (±10% dari berat matang ±215 g) | 22 g | 198 kkal |
| Bumbu tabur | — | ±8 kkal |
| **Total** | | **±545 kkal** |

| Menu | Varian | Basis | Label porsi | Gram/ml | kcal | P | K | L | Sumber | Keyakinan | Asumsi singkat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Jimbo Original | Salt & pepper | porsi | 1 pcs Jimbo (±215 g) | 215 | 545 | 45 | 28 | 27 | ai_decomposed | medium | Lihat dasar di atas |
| Jimbo Mala | | porsi | 1 pcs (±225 g) | 225 | 625 | 46 | 29 | 35 | ai_decomposed | low | + bumbu/minyak mala 8 g, timun, bawang putih |
| Jimbo Thai | Bumbu mangga | porsi | 1 pcs (±240 g) | 240 | 585 | 45 | 38 | 27 | ai_decomposed | low | + bumbu/saus mangga 20 g (K 10), tomat ceri, jeruk nipis |
| Jimbo Sambal Pedas | | porsi | 1 pcs (±240 g) | 240 | 600 | 46 | 31 | 31 | ai_decomposed | low | + sambal 25 g (minyak 4 g, gula 3 g) |
| Jimbo Sambal Terasi | | porsi | 1 pcs (±240 g) | 240 | 595 | 46 | 30 | 31 | ai_decomposed | low | + sambal terasi 25 g |
| Jimbo Pesto | | porsi | 1 pcs (±235 g) | 235 | 635 | 46 | 29 | 36 | ai_decomposed | low | + pesto 20 g (L 9) |
| Jimbo Cheesy Cheese | | porsi | 1 pcs (±255 g) | 255 | 645 | 48 | 32 | 35 | ai_decomposed | low | + saus keju 40 g (100 kkal) |
| Jimbo Mala Cheese | | porsi | 1 pcs (±265 g) | 265 | 725 | 49 | 33 | 43 | ai_decomposed | low | Mala + saus keju 40 g |
| Dada Love Cut | Salty pepper / spicy | porsi | 1 potong besar (±200 g dimakan) | 200 | 577 | 38 | 26 | 35 | ai_decomposed | medium | Dada + kulit mentah 180 g, pati 30 g, minyak 18 g |
| Dada Love Cut Cheesy Cheese | | porsi | 1 potong + saus keju | 240 | 677 | 41 | 30 | 43 | ai_decomposed | low | + saus keju 40 g |
| Paha Juicy | Boneless | porsi | 1 pcs (±165 g) | 165 | 576 | 30 | 17 | 42 | ai_decomposed | medium | Paha + kulit mentah 180 g, pati 20 g, minyak 12 g |
| Paha Juicy Cheesy Cheese | | porsi | 1 pcs + saus keju | 205 | 676 | 33 | 21 | 50 | ai_decomposed | low | + saus keju 40 g |
| Sayap | | porsi | 1 pcs (±60 g dimakan) | 60 | 162 | 9 | 5 | 11 | ai_decomposed | medium | Sayap mentah 50 g (yang dimakan), pati 6 g, minyak 5 g |
| Sayap Sepasang | | porsi | 2 pcs | 120 | 324 | 18 | 10 | 23 | ai_decomposed | medium | 2 × sayap |
| Drummete | | porsi | 1 pcs (±37 g dimakan) | 37 | 98 | 5 | 4 | 7 | ai_decomposed | medium | Daging 30 g, pati 4 g, minyak 3 g |
| Ayam Setengah | 8 potong | porsi | 1/2 ekor (8 pcs) | 320 | 1139 | 65 | 25 | 85 | ai_decomposed | medium | Setengah dari Ayam Satu |
| Ayam Satu | 16 potong | porsi | 1 ekor (16 pcs) | 640 | 2277 | 130 | 49 | 170 | ai_decomposed | medium | Broiler ±1 kg, bagian yang dimakan 700 g mentah, pati 56 g, minyak 64 g |
| Nasi | | porsi | 1 porsi (±150 g) | 150 | 270 | 4,5 | 60 | 0,5 | ai_decomposed (TKPI) | high | Nasi putih 150 g |
| Master Meals (Jimbo/Dada/Paha + nasi + air mineral) | Per varian | porsi | 1 paket | — | Item ayam + 270 | +4,5 | +60 | +0,5 | ai_decomposed | sesuai item | Air mineral 0 kkal. Contoh: Master Jimbo Original = 815 kkal; P 49,5; K 88; L 27,5 |
| Master Sayap | 2 sayap + nasi + minum | porsi | 1 paket | 270 | 594 | 22,5 | 70 | 23,5 | ai_decomposed | medium | 2 sayap + nasi 150 g |
| Little Master 1 | Jimbo kecil + nasi + minum | porsi | 1 paket | 210 | 450 | 25 | 50 | 14 | ai_decomposed | low | Asumsi setengah Jimbo + nasi 100 g |
| Jimbowl Original | | porsi | 1 bowl | 280 | 600 | 31 | 77 | 17 | ai_decomposed | low | Asumsi 60% Jimbo (±130 g) + nasi 150 g; harga lebih murah dari Jimbo à la carte |
| Jimbowl Mala / Thai / Sambal Pedas / Pesto / Cheesy Cheese | | porsi | 1 bowl | 290–300 | 650 / 625 / 635 / 655 / 660 | 31 | 78–82 | 20–24 | ai_decomposed | low | Jimbowl Original + 60% dari selisih saus pada varian Jimbo |
| French Fries (Master French Fries) | Reguler | porsi | 1 porsi (±100 g) | 100 | 312 | 3,4 | 41 | 15 | ai_decomposed (USDA fast-food fries) | medium | — |
| Cheesy Cheese Fries | | porsi | 1 porsi (±140 g) | 140 | 412 | 6,4 | 45 | 23 | ai_decomposed | low | + saus keju 40 g |
| Master Happy Fries | | porsi | 1 porsi (±105 g) | 105 | 330 | 3,6 | 45 | 15 | ai_decomposed | low | Fries + bumbu tabur 5 g; isi persisnya tidak terverifikasi |
| Master Fish Cake | | porsi | 1 porsi (±100 g) | 100 | 200 | 10 | 18 | 10 | ai_decomposed | low | Fish cake goreng ala Taiwan |
| Sambal saus (pendamping) | Manis-asam | porsi | 1 cup (±20 g) | 20 | 25 | 0,2 | 6 | 0 | ai_decomposed | medium | Saus cabai manis tanpa minyak, jadi lemak memang ≈0 |
| Acar timun (pendamping) | | porsi | 1 porsi (±30 g) | 30 | 15 | 0,2 | 3,5 | 0 | ai_decomposed | medium | Timun + cuka + gula; lemak memang ≈0 |
| Big Cola 215 ml | | ml | 1 botol (215 ml) | 215 | 40 | 0 | 10 | 0 | ai_decomposed | medium | Nilai per 100 ml; soda bergula, protein dan lemak memang 0 |
| Big Cola 375 ml | | ml | 1 botol (375 ml) | 375 | 40 | 0 | 10 | 0 | ai_decomposed | medium | Idem |
| Cielo / Air Mineral | | ml | 1 botol (±600 ml) | 600 | 0 | 0 | 0 | 0 | official (air) | high | Air mineral, nol secara ilmiah |
| Kumquat Lemon | | porsi | 1 cup (±400 ml) | 400 | 135 | 0,2 | 34 | 0 | ai_decomposed | low | Gula ±32 g |
| Milo (kotak RTD) | | porsi | 1 kotak (180 ml) | 180 | 120 | 3 | 20 | 3 | ai_decomposed | medium | Mengacu label Milo RTD 180 ml |
| Gowes / Gowes Plus | | porsi | 1 paket | ? | ? | ? | ? | ? | — | — | Isi paket tidak ditemukan di sumber publik |
| Gyozilla / Gyozilla Cheesy Cheese | | porsi | 1 porsi | ? | ? | ? | ? | ? | — | — | Isi tidak diketahui (gyoza besar?); butuh foto atau deskripsi |
| Crisper / Cheesy Cheese Crisper | | porsi | 1 porsi | ? | ? | ? | ? | ? | — | — | Isi tidak diketahui (kulit ayam crispy?) |
| Party Platter | | porsi | 1 platter | ? | ? | ? | ? | ? | — | — | Isi tidak diketahui |
| Teh (kemasan) | | ml | 1 botol | ? | ? | ? | ? | ? | — | — | Merek teh tidak diketahui |

Draf siap pakai untuk `data/id-extra-*.txt`:
- Baris bertanda `?` **jangan dimasukkan**, karena parser akan menolak nilai non-angka.
- Semua item dari jalur ini otomatis mendapat `conf: 'AI'` beserta buffer.

```
# Fried Chicken Master — ai_decomposed, riset 2026-11-30 (research/pilot-padang-fcm-pipiltin.md)
@ m=Fried Chicken Master; cat=Fried Chicken Master; v=merchant; b=porsi; s=utama; d=0; a=FCM,ayam jimbo,ayam taiwan
Jimbo Original | 545 | 45 | 28 | 27 | 1 pcs Jimbo (±215 g)
Jimbo Mala | 625 | 46 | 29 | 35 | 1 pcs Jimbo (±225 g)
Jimbo Thai | 585 | 45 | 38 | 27 | 1 pcs Jimbo (±240 g)
Jimbo Sambal Pedas | 600 | 46 | 31 | 31 | 1 pcs Jimbo (±240 g)
Jimbo Sambal Terasi | 595 | 46 | 30 | 31 | 1 pcs Jimbo (±240 g)
Jimbo Pesto | 635 | 46 | 29 | 36 | 1 pcs Jimbo (±235 g)
Jimbo Cheesy Cheese | 645 | 48 | 32 | 35 | 1 pcs Jimbo (±255 g)
Jimbo Mala Cheese | 725 | 49 | 33 | 43 | 1 pcs Jimbo (±265 g)
Dada Love Cut | 577 | 38 | 26 | 35 | 1 potong besar (±200 g)
Dada Love Cut Cheesy Cheese | 677 | 41 | 30 | 43 | 1 potong + saus keju
Paha Juicy | 576 | 30 | 17 | 42 | 1 pcs boneless (±165 g)
Paha Juicy Cheesy Cheese | 676 | 33 | 21 | 50 | 1 pcs + saus keju
Sayap | 162 | 9 | 5 | 11 | 1 pcs
Sayap Sepasang | 324 | 18 | 10 | 23 | 2 pcs
Drummete | 98 | 5 | 4 | 7 | 1 pcs
Ayam Setengah (8 potong) | 1139 | 65 | 25 | 85 | 1/2 ekor (8 pcs)
Ayam Satu (16 potong) | 2277 | 130 | 49 | 170 | 1 ekor (16 pcs)
Master Jimbo Original (+ nasi + air) | 815 | 49.5 | 88 | 27.5 | 1 paket
Master Sayap (2 sayap + nasi + air) | 594 | 22.5 | 70 | 23.5 | 1 paket
Little Master 1 (Jimbo + nasi + minum) | 450 | 25 | 50 | 14 | 1 paket
Jimbowl Original | 600 | 31 | 77 | 17 | 1 bowl
Nasi Putih | 270 | 4.5 | 60 | 0.5 | 1 porsi (±150 g)
@ s=snack
Master French Fries | 312 | 3.4 | 41 | 15 | 1 porsi (±100 g)
Cheesy Cheese Fries | 412 | 6.4 | 45 | 23 | 1 porsi (±140 g)
Master Happy Fries | 330 | 3.6 | 45 | 15 | 1 porsi (±105 g)
Master Fish Cake | 200 | 10 | 18 | 10 | 1 porsi (±100 g)
Sambal Saus | 25 | 0.2 | 6 | 0 | 1 cup (±20 g)
@ d=1; s=minum
Kumquat Lemon | 135 | 0.2 | 34 | 0 | 1 cup (±400 ml)
Milo | 120 | 3 | 20 | 3 | 1 kotak (180 ml)
```

Catatan: varian Master Meals selain Original dihitung dari nilai item ayam + 270 kkal (P +4,5, K +60, L +0,5).

---

## C. Pipiltin Cocoa

Brand: Pipiltin Cocoa | kategori app: Pipiltin Cocoa | venue: merchant | alias: pipiltin, cokelat pipiltin

Sumber:
- Tokopedia, ukuran bar: Kampung Merasa/Kalimantan 74% 35 g; Aceh 73% dan Ransiki 72% 80 g; Hot Chocolate House Blend 180 g
- productlist.id (BPOM MD 022833000400415, Minuman Cokelat 60% Bali 180 g)
- tuwaga.id (hot chocolate Rp35–50 rb)
- Lemon8: soft serve cup/cone Rp25–35 rb dengan saus cokelat + brownie/honeycomb
- MLDspot: Iced Chocolate Salted Caramel Rp36 rb, Tabanan Chocolate, Egg No
- Little Steps Asia: Egg No = panna cotta white chocolate + chocolate soil + mangga/markisa

Situs resmi (pipiltincocoa.com) berbasis JS dan tidak terbaca, jadi **daftar minuman per % kakao di gerai belum terverifikasi lengkap**.

### Evaluasi 9 bar yang sudah ada di DB

| Bar di DB | Nilai sekarang | Penilaian |
|---|---|---|
| Kalimantan 74%, 35 g | 209 kkal; P 2,7, K 16,1, L 14,9 (= 597 kkal/100 g) | **Benar.** Sama dengan USDA dark 70–85% |
| Kalimantan 74%, 80 g | 478 kkal | **Benar** |
| Aceh 73%, Bali 70%, Ransiki 72% | 179 kkal, label "1 porsi" (setara ±30 g) | Nilai per gram benar, tapi **label porsinya menyesatkan**. Bar asli berukuran 80 g = **478 kkal; P 6,2, K 36,7, L 34,1**. Usulan: label "1 kotak (±30 g)" atau ganti basis ke per 100 g dengan `sg` 80 |
| Bali 60%, East Java 65%, Flores 65% | 174 kkal (setara 580/100 g; P 6, K 52, L 38) | Rasio benar (USDA 60–69%); label porsi sama bermasalahnya. Bar 80 g = 464 kkal; P 4,9, K 41,9, L 30,6 |
| Aceh 84% | 179 kkal, makro **sama persis dengan 73%** | **Kurang tepat.** Cokelat 84–85% punya karbo lebih rendah dan lemak/protein lebih tinggi. Per 100 g ±600 kkal; P 10, K 30, L 48 (Atwater 592; serat tinggi). Per 30 g: 180 kkal; P 3, K 9, L 14,4 |
| Semua bar | `s: ["utama"]` | Sebaiknya `snack` |

### Menu gerai (dekomposisi)

| Menu | Varian | Basis | Label porsi | Gram/ml | kcal | P | K | L | Sumber | Keyakinan | Asumsi singkat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hot Chocolate 60% (House Blend / Bali / Tabanan) | Hot, regular | porsi | 1 cup (±250 ml) | 250 | 308 | 8,8 | 26 | 18,8 | ai_decomposed | medium | Susu full cream 220 ml + cokelat 60% 30 g, tanpa gula tambahan |
| Hot Chocolate 70–74% (Aceh / Kalimantan / Ransiki) | Hot, regular | porsi | 1 cup (±250 ml) | 250 | 352 | 9,3 | 34 | 20,1 | ai_decomposed | medium | Susu 220 ml + cokelat 72% 30 g + gula/sirup 10 g |
| Iced Chocolate 60% | Iced, regular | porsi | 1 cup (±400 ml, dengan es) | 400 | 394 | 10,1 | 40 | 21,7 | ai_decomposed | medium | Susu 250 ml + cokelat 60% 35 g + sirup gula 15 ml |
| Iced Chocolate 70–74% | Iced, regular | porsi | 1 cup (±400 ml) | 400 | 420 | 10,8 | 41 | 23,5 | ai_decomposed | low | Susu 250 ml + cokelat 72% 35 g + sirup 15 ml |
| Iced Chocolate Salted Caramel | Iced | porsi | 1 cup (±400 ml) | 400 | 441 | 10,5 | 42 | 25,7 | ai_decomposed | medium | Base iced 60% tanpa sirup + saus salted caramel 20 g |
| Sweet Arenga (cokelat gula aren) | Iced | porsi | 1 cup (±400 ml) | 400 | 381 | 9,8 | 42 | 19,8 | ai_decomposed | low | Susu 250 ml + cokelat 60% 30 g + gula aren cair 20 g |
| Choco Drink Banana Bread | Iced | porsi | 1 cup (±400 ml) | 400 | 395 | 10 | 44 | 20 | ai_decomposed | low | Base 60% 30 g + sirup banana bread 15 ml; resep tidak terverifikasi |
| Opsi susu oat | Pengganti susu sapi | — | — | 250 | ±sama | −6 | +4 | ±0 | ai_decomposed | low | Oat milk ±59 kkal/100 ml; protein jauh lebih rendah |
| Soft Serve Chocolate | Cup + saus cokelat + brownie | porsi | 1 cup (±140 g) | 140 | 357 | 5,7 | 41 | 19,3 | ai_decomposed | low | Soft serve 110 g (USDA chocolate soft serve) + saus 15 g + brownie 15 g |
| Soft Serve Chocolate | Cone | porsi | 1 cone | 152 | 407 | 6,7 | 50 | 20,1 | ai_decomposed | low | Versi cup + cone 12 g |
| Egg No (plated dessert) | | porsi | 1 porsi (±125 g) | 125 | 356 | 4,5 | 35 | 22,5 | ai_decomposed | low | Panna cotta white chocolate 80 g + chocolate soil 25 g + buah 20 g |
| Chocolate Cake | 1 slice | porsi | 1 slice (±100 g) | 100 | 380 | 5 | 45 | 20 | ai_decomposed | low | Cake cokelat + ganache dark |
| Brownie | | porsi | 1 pcs (±60 g) | 60 | 260 | 3,5 | 30 | 14 | ai_decomposed | low | Fudgy brownie dark chocolate |
| Double Chocolate Cookie | | porsi | 1 pcs (±40 g) | 40 | 195 | 2,4 | 24 | 10 | ai_decomposed | low | — |
| Praline / Truffle | | porsi | 1 pcs (±12 g) | 12 | 65 | 0,8 | 5,5 | 4,5 | ai_decomposed | medium | Ganache dilapis cokelat |
| Cocoa Nibs | | g | 1 sdm (±10 g) | 10 | 600 | 13 | 35 | 50 | ai_decomposed (USDA-like) | medium | Per 100 g; serat ±26 g, sehingga Atwater +7% |
| Hot Chocolate House Blend (bubuk kemasan) | | g | 1 saji (±30 g) | 30 | ? | ? | ? | ? | — | — | Label BPOM belum terbaca. Sementara pakai baris Hot Chocolate 60% untuk minuman jadi |
| Stretchy Crepe, pizza, pasta, sandwich | | porsi | — | ? | ? | ? | ? | ? | — | — | Menu tidak terverifikasi masih tersedia (sumber 2015) |

Semua baris Pipiltin di atas lolos Atwater ±10% (dicek per baris saat menghitung).

> **Ralat (sesi utama, 30 Nov 2026):** baris nasi di tabel komponen memakai ±180 kkal/100 g. Nilai USDA/TKPI nasi putih matang adalah 130 kkal/100 g, jadi nasi 230 g = 299 kkal (bukan 414). Total tipikal yang benar ±704 kkal (P 32, K 78, L 29), bukan 830. Koreksi `npcYsmrLA` di data/corrections.tsv memakai angka yang sudah diralat.
