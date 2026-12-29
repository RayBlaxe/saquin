# SaquIn promo v3 (Shorts / Reels / TikTok)

VO, joke, dan durasinya sama dengan v2. Gerakannya dirancang ulang dari nol supaya tenang dan nyambung.

| File | Isi |
|---|---|
| `saquin-promo-v3-9x16.mp4` | 1080×1920, 32,0 detik, 30 fps, H.264 + AAC, VO + SFX halus |
| `saquin-promo-v3-9x16-silent.mp4` | Gambar yang sama persis, tanpa audio, untuk ditempel musik di aplikasi |
| `cover.jpg`, `storyboard.jpg` | Sampul dan 12 frame kunci |
| `SCRIPT.md` | Tabel adegan, catatan gerak, waktu |
| `review.md` | Hasil pemeriksaan pakai checklist skill `video-motion-craft` |
| `captions.srt`, `vo-lines.txt`, `vo/` | Disalin dari v2, tidak diubah |
| `scripts/` | Generator |

## Kenapa v2 terasa kacau, dan apa yang berubah

| | v2 | v3 |
|---|---|---|
| Ganti adegan | 5 jenis: whip kiri, atas, bawah, lingkaran, zoom | 1 jenis: kamera turun mengikuti jejak Koin |
| Pegangan mata saat pindah | tidak ada | Koin, struk, warna lime, atau tombol URL |
| Guncangan layar | 21 | 1 (saat "jebol") |
| Hantaman layar penuh | hampir tiap adegan | 3: jepret, jebol, harga |
| Teks masuk | slam, pop, dan terbang dari 4 arah | satu cara: naik dari balik garis, tepat di suku kata |
| Posisi judul | pindah-pindah | dua baris tetap |
| Waktu animasi | perkiraan suku kata | diukur dari gelombang suara VO, selisihnya di v2 sampai 0,35 detik |

Diukur dari file mp4-nya (`scripts/qa.js`, perubahan antar-frame):

| | v2 | v3 |
|---|---|---|
| Lonjakan gerak besar | 46 kali | 18 kali |
| Frame tenang | 25% | 39% |
| Jeda diam minimal 1/3 detik | 0 | 6, terpanjang setelah harga muncul |

## Render ulang

Dari root repo. Butuh `sharp` dari repo dan ffmpeg di `/opt/homebrew/bin` (atau set `FFMPEG`). Render penuh sekitar 2 menit di Mac 8 core.

```bash
node marketing/video-v3/scripts/make-video-v3.js               # semua file
node marketing/video-v3/scripts/make-video-v3.js --at=7.2,19.1 # intip detik tertentu (folder temp)
node marketing/video-v3/scripts/make-video-v3.js --audio       # mix ulang suara saja
node marketing/video-v3/scripts/make-video-v3.js --stills      # cover + storyboard saja
node marketing/video-v3/scripts/qa.js                          # cek spesifikasi, loudness, gerak vs v2
```

- `theme.js`: warna, ukuran teks, kurva gerak, durasi.
- `timeline.js`: semua waktu. Waktu tiap kata ada di `SAY`, perpindahan kamera di `TRAVEL`.
- `world.js`: kamera, jejak, Koin menggelinding, latar.
- `scenes.js`: isi tiap perhentian.
- `art.js`, `engine.js`, `sound.js`: gambar, penggerak, dan suara.

Kalau VO diganti, ukur ulang waktu kata lalu ubah `SAY`. Fontnya Avenir Next Heavy (bawaan macOS), jadi render di Mac.

## Suara

VO + SFX, `loudnorm I=-14 TP=-1.9` (disetel sedikit di bawah -1,5 supaya hasil AAC tetap aman). SFX 12 dB di bawah VO secara keseluruhan; pada hantaman singkat seperti "jebol" jaraknya sekitar 5 dB. Belum ada musik. Kalau mau, tambahkan di aplikasinya, 10 sampai 20% di bawah VO.

`captions.srt` sama dengan v2, jadi beberapa baris muncul sampai 0,35 detik lebih lambat atau lebih cepat daripada suaranya.

## Aturan skill yang sengaja dilanggar

- **Finale sebagai foto bersama semua fitur (Q8).** Penutup v3 justru paling tenang: Koin pulang dan pamit. Foto bersama akan mengembalikan keramaian yang dikeluhkan.
- **Pembuka minimal 3 detik (R3).** VO baris pertama selesai di 2,55, jadi pembukanya 2,6 detik.
- **Jeda 1 detik setelah info penting (R1).** Hanya harga yang dapat. VO terlalu rapat untuk adegan lain.
- **Satu aksen per frame (T2).** Judul lime dan angka di tampilan aplikasi kadang muncul bersamaan, karena warna di mockup tidak boleh diubah.
