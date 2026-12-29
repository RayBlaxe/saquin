# Promo kit peluncuran SaquIn

Rp 15.000 sekali bayar, akses selamanya (normal Rp 25.000). Promo peluncuran, slot terbatas. Link: **saquin.rapikan.id**

## Isi

| Path | Isi |
|---|---|
| `slides/01-hook.png` … `07-cta.png` | Carousel Threads/Instagram, 1080×1350 |
| `copy/threads.md` | Caption carousel, versi pendek, thread 4 post, ide reply |
| `copy/x.md` | Post peluncuran + thread 6 tweet, lengkap dengan gambar per tweet |
| `copy/tiktok.md` | Skrip A (split bill) dan B (tanpa langganan) + daftar rekaman layar |
| `video-v3/saquin-promo-v3-9x16.mp4` | **Promo utama (v3)** — alur kamera satu arah "ikuti jejaknya", VO natural + SFX halus, 1080×1920, 32 detik (versi tanpa audio: `saquin-promo-v3-9x16-silent.mp4`) |
| `video-v3/SCRIPT.md` + `review.md` | Skrip per adegan + catatan gerak & hasil QA frame-per-frame |
| `video-v2/saquin-promo-v2-9x16-vo.mp4` | Versi sebelumnya (v2) dengan VO natural, 1080×1920, 32 detik (versi tanpa VO: `saquin-promo-v2-9x16.mp4`) |
| `video-v2/SCRIPT.md` | Skrip v2 dengan wordplay/diksi, hook, adegan, VO, caption & hashtag |
| `profile/` | Kit profil sosmed: avatar, banner X/Threads/YouTube, highlight cover, mockup preview, `bios.md`, `posts.md` |
| `content/` | Kalender 14 hari, sample post per platform, hashtag bertingkat, 20 ide tambahan |
| `assets/logo.svg` | Logo dengan lime `#CCFF00` |
| `assets/screenshots/` | Potongan HP dan multi-device dari UI asli |
| `scripts/` | Generator dan pengecekan |
| `video/poster.jpg` | Sampul (frame pertama) |
| `video/storyboard.jpg` | Satu frame per adegan, buat cek cepat |

## Bikin ulang

Jalankan dari root repo (butuh `sharp` dari repo dan `ffmpeg`/`ffprobe` di `/opt/homebrew/bin`, bisa diganti lewat env `FFMPEG` / `FFPROBE`):

```bash
node marketing/scripts/make-slides.js   # slides/ + assets/screenshots/
node marketing/scripts/make-video.js    # video/ (mp4 + poster)
node marketing/scripts/verify.js        # cek ukuran, durasi, panjang post + storyboard
node marketing/video-v3/scripts/make-video-v3.js  # render ulang promo v3 (lihat video-v3/README.md)
```

- Teks slide ada di `make-slides.js`, teks video di `make-video.js`. Kalau ada teks kepanjangan, build berhenti dengan pesan `overflows`.
- Font: Inter kalau terpasang, kalau nggak Helvetica Neue/Arial. Emoji di slide 2 pakai font emoji macOS.
- `make-video.js` bisa memunculkan `Truncating packet …` dari ffmpeg. `verify.js` mengecek jumlah frame dan mencocokkan frame pertama dengan poster.

## Jadwal posting 7 hari

| Hari | Posting |
|---|---|
| 1 | X: post peluncuran (`01-hook.png`). Threads/IG: carousel 7 slide + caption utama |
| 2 | TikTok/Reels: Skrip A (rekam dulu). Balas komentar pakai ide reply |
| 3 | X: thread 6 tweet |
| 4 | Threads: thread teks 4 post |
| 5 | TikTok/Reels: draft MP4 + audio trending, caption Skrip B |
| 6 | Threads/IG: versi pendek satu gambar. IG Story: `07-cta.png` |
| 7 | TikTok/Reels: Skrip B versi rekaman. X: quote post peluncuran, ingatkan promonya |

Sebelum posting, pastikan harga promo masih berlaku dan halaman daftar + QRIS jalan.

## Kalau ada yang nanya

- Bayar tiap bulan? Nggak, sekali bayar.
- Bayarnya gimana? Daftar, lalu scan QRIS.
- Data dikirim ke mana? AI Advisor dan scan struk mengirim teks/struk yang kamu minta ke Google Gemini untuk diproses.
- Jangan janjikan AI "tanpa batas": aplikasi punya kuota pemakaian AI.

## Buat provider video AI

Kirim:

1. Skrip dari `copy/tiktok.md` (pilih A atau B).
2. `assets/screenshots/phone-home.png`, `phone-splitbill.png`, `phone-advisor.png`, `devices.png`.
3. `assets/logo.svg`.
4. `video/saquin-promo-9x16.mp4` dan `video/storyboard.jpg` sebagai referensi gaya dan tempo.

Arahan yang disertakan:

```text
Video vertikal 9:16, 1080×1920, 30-40 detik, bahasa Indonesia santai.
Warna: background teal gelap #0C2126 ke #0F3D3E, aksen lime #CCFF00, teks putih, teks kedua #B6CBCB.
Tampilan aplikasi HARUS memakai gambar yang dilampirkan apa adanya. Jangan membuat, menggambar ulang, atau mengubah UI, angka, dan teks di dalamnya.
Teks penting di area tengah, hindari 420 px paling bawah dan tepi kanan.
Harga: "Rp 15.000 sekali bayar, akses selamanya" (normal Rp 25.000), "Promo peluncuran · slot terbatas".
Jangan tambah testimoni, jumlah pengguna, klaim keuntungan investasi, atau klaim keamanan setara bank.
```

## Catatan soal screenshot

Semua tampilan aplikasi diambil dari `public/mockups/` (UI asli yang juga dipakai di landing page). Screenshot mentah di luar repo belum disalin, jadi layar **Dompet** dan **Insights** belum ada di kit ini. Kalau mau dipakai, salin sendiri:

```bash
cp ~/.hermes/cache/scratch/shots/{wallets,insights}-mobile.png marketing/assets/screenshots/
```

Script belum membacanya otomatis; perlu ditambahkan ke slide 6.

## Disclaimer

Klaim di kit ini dibatasi pada fakta produk (harga dan fitur yang tersedia); nominal di tampilan aplikasi hanya contoh, bukan testimoni atau hasil pengguna.
