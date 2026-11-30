# Analisis Pasar Database Makanan takaran. (Nov 2026)

**Kondisi sekarang:** 33.422 item. Isinya warteg 11.444 (kebanyakan variasi hasil hitungan), masak 13.976 (bahan mentah USDA/BLS/IFCT), merchant 4.658 (419 merek), kakilima 1.619, kemasan 1.105, padang 93.
Detail lengkap ada di `data/market-map.tsv` (per baris: brand/menu, wilayah, prioritas, perkiraan jumlah item, status di DB).

## Kekurangan utama
1. **Padang paling tipis.** 93 item, tapi lauk uniknya cuma ±25. Sisanya duplikat per merek (Sederhana, Pagi Sore). Banyak yang belum ada: tunjang, kikil, babat, paru, rendang ayam/telur, gulai kepala ikan, pakis, terong balado, jangek. Paket "nasi padang" juga belum dihitung per komponen (nasi + lauk + nangka + daun singkong + sambal + kuah).
2. **Ayam goreng lokal banyak yang belum ada.** Fried Chicken Master, Rocket Chicken (±1.450 gerai), Olive, Quick Chicken, Ayam Gepuk Pak Gembus masih kosong. Hisana baru 2 item.
3. **Kopi dan minuman kekinian belum punya varian.** Ukuran, hot/iced, dan level gula belum ada. Kopi Kenangan cuma ±40 item, Janji Jiwa ±15, Mixue 23, Es Teh Indonesia dan Haus! masing-masing ±10. Tomoro, Kopi Soe, Kopi Nako, Teguk, dan Koi belum ada sama sekali.
4. **Bakery masih minim.** Holland Bakery ±12–17, Monami 10, Tous Les Jours 4, Roti'O 1. BreadTalk, Majestyk, Roti Boy, dan Krispy Kreme belum ada.
5. **Masakan daerah di luar Jawa hampir kosong.** Ini termasuk Kalimantan, NTB/NTT, Sulawesi Tengah/Tenggara, Maluku, dan Papua.
6. **Beberapa merek tercatat dobel dengan ejaan beda.** Contohnya "Chatime" dengan "Chatime Indonesia", dan "Dunkin' " dengan "Dunkin’". Data lamanya jangan dihapus. Cukup tambahkan alias supaya hasil pencarian tidak pecah.

## Urutan fase (perkiraan item baru)
| Fase | Fokus | Item |
|---|---|---|
| F1 | Padang (lauk, sayur, paket komposisi) + add-on warteg/universal + ayam goreng lokal + resto keluarga | 2.570 |
| F2 | Kopi & minuman kekinian (ukuran/gula/susu) + cokelat (Pipiltin, Dapur Cokelat) | 2.920 |
| F3 | Bakery chain, oleh-oleh, kue subuh/jajan pasar, martabak | 2.035 |
| F4 | Masakan daerah Sabang–Merauke (19 wilayah) + peranakan + kaki lima nasional | 5.210 |
| F5 | Minimarket siap saji (Indomaret, Alfamart, Lawson, FamilyMart) + kemasan berlabel | 3.660 |
| **Total** | | **16.395** → ±49.800 item |

Fase F1 dikerjakan duluan karena paling sering dimakan dan paling besar pengaruhnya ke akurasi diet (porsi nasi, kuah santan, minyak). Untuk F5, pakai label resmi BPOM atau Open Food Facts (`conf A`). Paket komposisi (Padang, warteg, kaki lima) sebaiknya dihasilkan lewat `composed-foods.mjs` (`conf B`), jangan diketik manual satu per satu.

## 10 merek prioritas tertinggi
1. Fried Chicken Master (belum ada, dicari pemilik)
2. Rocket Chicken (belum ada, ±1.450 gerai)
3. Pipiltin Cocoa (baru 9 item, dicari pemilik)
4. Holland Bakery (sebagian)
5. Kopi Kenangan (sebagian, varian belum ada)
6. Mixue (sebagian, ±2.000 gerai)
7. Tomoro Coffee (belum ada)
8. Es Teh Indonesia (sebagian)
9. Monami Bakery / BreadTalk (sebagian / belum ada)
10. RM Padang (Sederhana, Garuda, Simpang Raya) + Mie Gacoan & Richeese Factory (lengkapi)

Catatan: jumlah item per merek adalah perkiraan dari menu publik (aplikasi delivery dan situs resmi), lalu dikali varian ukuran. Angka ini perlu dicek ulang saat riset menu per merek.
