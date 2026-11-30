# Ide tampilan baru takaran. (3 arah)

Ini cuma mockup statis buat dipilih, **belum ada kode aplikasi yang diubah**. Buka file `.html` di browser HP/laptop, atau lihat PNG-nya.
Data contoh sama semua: target diet 2.010 kkal, sudah makan 1.190 (nasi uduk 412 + nasi padang ayam gulai 778), sisa 820, air 1,2/2,5 L, puasa 16:8 jalan 13j 42m.
Angka per komponen di kartu "Isi piringmu" itu **ilustrasi** (jumlahnya sengaja dibuat pas 778), bukan hasil riset gizi.

| File | Isi |
|---|---|
| `current-home.png`, `current-home-full.png`, `current-auth.png`, `current-onboarding.png` | Tampilan sekarang (mode lokal, data contoh) |
| `arah-A.html` / `.png` / `-full.png` | Ring & aktivitas |
| `arah-B.html` / `.png` / `-full.png` | Kartu hangat |
| `arah-C.html` / `.png` / `-full.png` | Data padat |

Semua mockup sudah dicek di lebar 360 dan 390 px: tidak ada scroll ke samping, tombol utama minimal 44 px.

## Catatan dari tampilan sekarang
- Beranda panjang: info terpenting (sisa kalori) baru kelihatan setelah header besar + tombol.
- Menu bawah isi 7 ikon, kecil dan sempit di HP.
- Ring kalori besar tapi angkanya diulang lagi di 4 baris di bawahnya.
- Gaya "kaca ungu" sudah cantik, tapi semua kartu kelihatan sama, jadi susah tahu mana yang penting.

## A. Ring & aktivitas (ala Apple Fitness / MyFitnessPal)
- **Rasanya:** sporty, "tutup ring-nya hari ini". Tetap tema gelap ungu yang sekarang.
- **Cocok buat:** yang suka target harian dan rasa menang tiap hari. Kamu yang lagi diet aktif.
- **Plus:** paling dekat dengan tampilan sekarang, jadi risiko kecil. Ring berlapis (kalori + protein + karbo) sekali lihat langsung paham. Strip 7 hari kasih motivasi konsisten. Menu bawah dipangkas jadi 5 + tombol "+" besar di tengah.
- **Minus:** ring berlapis butuh legenda; lemak tidak ikut ring (cuma angka).
- **Usaha:** kecil–sedang (±1–2 hari). Kebanyakan di `styles.css` + `Home.tsx` + komponen `Ring`. Navigasi 7 → 5 menu perlu keputusan kamu (Rekomendasi & Hidrasi pindah ke dalam Beranda/Catat).

## B. Kartu hangat (ala Yazio / Lifesum)
- **Rasanya:** ramah, lembut, kayak aplikasi resep. Tema **terang krem + coral**, banyak emoji makanan.
- **Cocok buat:** dipakai bareng keluarga/istri, orang yang nggak suka angka. Paling "nggak menakutkan".
- **Plus:** tiap waktu makan jadi kartu dengan tombol "+" besar, jadi gampang mencatat. Gelas air bisa dihitung. Piring bergambar bikin dekomposisi nasi padang terasa natural.
- **Minus:** **ganti tema total** (gelap → terang), padahal aturan proyek sekarang tema gelap ungu. Kalau dipilih, perlu bikin versi gelapnya juga. Teks putih kecil di kartu coral kontrasnya pas-pasan, jadi warnanya harus digelapkan sedikit saat implementasi. Paling sedikit angka detail.
- **Usaha:** sedang–besar (±3–4 hari): palet baru, ikon/emoji per slot, dark mode kedua.

## C. Data padat (ala MacroFactor / Cronometer)
- **Rasanya:** dashboard serius, angka rapi pakai font mono, ada grafik tren berat 30 hari.
- **Cocok buat:** yang suka analisis: rata-rata 7 hari, tren berat, % makro, cek Atwater.
- **Plus:** paling jujur & informatif (sisa per makro, serat, TDEE, defisit). Log berbentuk tabel P/K/L per menu. Cocok buat evaluasi diet jangka panjang.
- **Minus:** padat, jadi bisa bikin capek/minder buat pengguna awam. Butuh data berat badan rutin biar grafiknya berguna. Tombol & teks lebih kecil.
- **Usaha:** sedang (±2–3 hari): grafik tren (SVG sederhana, tanpa library baru), tabel log, menu bawah 6 item.

## Rekomendasi
**Ambil A sebagai dasar, lalu pinjam 2 hal dari yang lain:**
1. kartu waktu makan dengan tombol "+" besar + saran kalori per slot dari **B**,
2. kartu tren berat 7/30 hari dari **C** (taruh di bawah, bukan di atas).

Alasannya: tema gelap ungu tetap (nggak perlu ganti identitas), risiko paling kecil, dan "Isi piringmu" gaya A (warna per komponen + tombol −/+ gram + badge sumber data) paling jelas buat nasi padang dkk.

Badge sumber data (Dihitung dari resep / Estimasi AI / dst.) tetap tampil di semua arah, sesuai aturan.

## Yang perlu kamu putuskan
1. Pilih arah: A, B, C, atau campuran (saran: A + sedikit B & C).
2. Boleh nggak menu bawah dipangkas dari 7 jadi 5 (Beranda, Ledger, +, Puasa, Profil)?
3. Kalau pilih B: oke nggak ganti ke tema terang?

Setelah kamu setuju, baru dikerjakan di branch fitur. Belum ada yang di-push atau di-deploy.
