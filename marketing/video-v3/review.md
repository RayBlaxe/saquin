# Review v3

Diperiksa sendiri dengan `review-checklist.md` dari skill `video-motion-craft`. Skill itu menyarankan pemeriksa yang tidak ikut membuat, jadi sebaiknya Arief tetap menonton sebelum tayang.

**Belum diperiksa: suara belum didengarkan telinga manusia.** Yang dicek baru angkanya (loudness, puncak, jarak VO ke SFX, posisi VO).

## Frame yang dilihat

- **Pass 1, still sebelum render:** 45 still dari semua adegan, lalu 25 still ulang setelah perbaikan.
- **Pass 2, dari mp4 render pertama:** f0, 40, 56, 66, 78, 87, 95, 113, 136, 152, 170, 180, 190, 204, 215, 232, 250, 264, 290, 312, 322, 334, 350, 362, 378, 412, 436, 452, 474, 484, 505, 528, 541, 560, 574, 590, 604, 615, 640, 652, 658, 664, 672, 684, 694, 712, 730, 744, 752, 774, 786, 800, 828, 843, 856, 872, 900, 924, 940, 958.
- **Pass 3, dari mp4 render kedua:** 44 frame dari f12 sampai f959, plus f184 dan f532 ukuran penuh.
- **Akhir, dari mp4 yang dikirim:** f0, 66, 152, 215, 284, 322, 468, 478, 530, 574, 640, 676, 738, 806, 870, 958.

## Pass 1: yang salah di still

| Waktu | Masalah | Perbaikan |
|---|---|---|
| 2.1 | H dan B bertumpuk | H lepas lebih awal (1.80), B masuk setelah tempatnya kosong |
| 7.13 | Struk lecek dan mulus tercampur dalam satu frame | Pergantian ditaruh di antara dua frame |
| 7.1 | JEPRET menyentuh bingkai bidik | Bingkai diperkecil |
| 14.7 | Teks chat mepet tepi panel, coretan kena kata BUKAN | Skala 1.62 jadi 1.54, coretan dipendekkan |
| 17.0 | Blur bar berundak | Blur ikut menghitung perubahan lebar |
| 18.8-19.7 | "Makanan & minuman" ditabrak label batas | Ukuran teks dan label disesuaikan |
| 21.8 | Saku menutupi logo yang belum berangkat | Logo melompat di depan saku, baru turun di belakangnya |
| 22.2 | Koin terlihat dua | Koin nongol setelah yang masuk hilang |
| 24.6 | Kamera pergi saat bakso masih di udara | Lompatan dimajukan ke 24.08 |
| 25.8-27.2 | Ikon adegan berikutnya mengintip di bawah | Baru muncul saat kamera jalan |

## Pass 2: yang baru ketahuan di mp4

| Frame | Masalah | Perbaikan |
|---|---|---|
| f40, f652 | Judul lama belum pergi, judul baru sudah masuk | Semua judul keluar dulu, baru yang baru masuk |
| f264 | Label "Total" tertinggal saat struknya ikut kamera | Label menempel di struk sampai "Split bill" |
| f474 | Koin menabrak tanda % | Jejak digeser ke kanan, angka diperkecil |
| f800 | Diamnya harga terganggu tombol URL yang telat | URL masuk tepat setelah harga, lalu semuanya diam |
| semua | Huruf L dan A menempel (HILANG, LAPOR) | Jarak pasangan huruf dibuka manual |
| 5.83, 1.73 | Koin mulai menggelinding dari posisi miring | Selalu mulai tegak |
| file | 17 MB, puncak suara -1,2 dB | 9,7 MB, puncak -1,6 dB |

Pass 3 menyisakan dua hal kecil (Koin masih menyentuh %, titik jejak terlihat di celah 50/30). Keduanya beres di versi akhir (f478, f530).

## Checklist

**D, gerak:** D1 ✓ · D2 ✓ kecuali kilatan jepret dan cahaya di belakang harga · D3 ✓ · D4 ✓ (0,20 lawan 0,40 detik) · D5 ✓ enam jeda, mulai detik 3.3, 12.7, 25.8, 26.6, 30.8, 31.5 · D6 ✗ sebagian: gelombang logo diam sekitar 0,5 detik, tapi PAMIT hanya punya 0,6 detik sebelum video habis · D7 ✓ · D8 ✗ pembuka 2,6 detik, mengikuti VO · D9 ✓ tiga hantaman (f215, f574, f787) · D10 ✓ · D11 ✓ kamera merayap pelan, blur rana 180°

**V, visual:** V1 ✓ · V2 ✓ lewat rayapan kamera, kecuali harga dan penutup yang sengaja diam · V3 ✗ sebagian: lime judul dan lime di mockup bisa muncul bersamaan (f530) · V4 ✓ · V5 ✓ · V6 ✓ isi penting di y 180-1470, kecuali bagian bawah HP di adegan 2 · V7 ✓ judul 110 px ke atas, teks bantu 35 px ke atas, kecuali label fitur 32 px · V8 ✗ sebagian: isi dashboard di HP (f152) kecil, fungsinya suasana · V9 ✓ URL 74 px · V10 ✗ sebagian: mockup sumber hanya 960 px, jadi kartu diperbesar 1,54-1,66 kali. Masih tajam di f532, tapi bukan 2x · V11 ✓ satu guncangan, pada "jebol" · V12 ✓ tidak ada · V13 ✓ · V14 ✓ · V15 ✓ · V16 ✓

**C, isi:** C1 ✓ · C2 ✓ harga dan URL sengaja diulang di penutup · C3 ✓ · C4 ✓ · C5 ✓ · C6 ✓ · C7 ✗ disengaja, alasannya di README

**S, suara:** S1 tidak bisa dinilai tanpa didengar · S2 ✓ · S3 ✓ · S4 ✓ · S5 ✓ · S6 tidak bisa dinilai tanpa didengar · S7 ✓ · S8 ✓ · S9 ✓ -1,6 dB · S10 belum ada musik; tersedia versi tanpa audio dengan gambar identik

**T, teknis:** T1 ✓ tanpa jam atau acak · T2 ✓ 960 frame, 32,0 detik · T3 ✓ · T4 ✓ crf 18 dengan batas 3,3 Mbps · T5 ✓ data contoh dari mockup · T6 ✓

## Sisa kompromi

1. VO sangat rapat, jadi BATAS AMAN dan BAKSO hanya diam sekitar 0,3 detik sebelum kamera jalan. Memperpanjangnya berarti menggeser VO.
2. Kilatan jepret hampir putih penuh selama sekitar 0,1 detik, sekali saja.
3. `captions.srt` dibiarkan sama dengan v2, meleset sampai 0,35 detik dari suara.
