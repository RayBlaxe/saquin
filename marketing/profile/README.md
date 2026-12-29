# Kit profil sosial SaquIn

## Isi

| Path | Ukuran | Dipakai untuk |
|---|---|---|
| `avatar-1024.png`, `avatar-512.png`, `avatar-256.png` | persegi | Foto profil semua platform |
| `x-banner.png` | 1500×500 | Header X (kiri bawah sengaja kosong untuk avatar) |
| `threads-banner.png` | 1500×500 | Banner atau gambar post pin di Threads |
| `youtube-banner.png` | 2048×1152 | Banner YouTube; teks ada di area aman 1235×338 |
| `highlights/01-fitur.png` … `05-tanya.png` | 1080×1080 | Sampul highlight Instagram |
| `preview-x.png`, `preview-threads.png` | 1200×700 | Gambaran tampilan profil |
| `preview-youtube.png`, `preview-ig.png` | 1200×800 | Gambaran tampilan profil |
| `bios.md` | | Nama, username, bio, CTA, checklist |
| `posts.md` | | 6 post siap pakai |

Pratinjau hanya tiruan tata letak, bukan tangkapan layar platform asli.

Konten lanjutan ada di `../content/`: `calendar-14-hari.md`, `sample-posts.md`, `hashtags.md`, `ideas-more.md`.

## Bikin ulang

Dari root repo:

```bash
node marketing/profile/scripts/make-profile-kit.js   # semua PNG
node marketing/profile/scripts/verify.js             # ukuran PNG, batas karakter, kontak
```

Generator memakai `marketing/scripts/lib.js` (tidak mengubahnya) dan `public/mockups/`. Bio di pratinjau dibaca dari `bios.md`, jadi ubah bio di sana lalu jalankan ulang. Harga, tagline, dan contoh username `@saquinapp` ada di bagian atas `make-profile-kit.js`.

## Sebelum dipublikasikan

- Cek ketersediaan username secara manual.
- Kontak hanya `saquin@rapikan.id`. Jangan cantumkan nomor telepon.
- Halaman `/kontak`, FAQ landing page, dan kartu bantuan di aplikasi masih menampilkan nomor WhatsApp dan Gmail pribadi. Ganti dulu kalau pengunjung dari sosial media tidak seharusnya melihatnya.
- Kalau promo berakhir, ubah harga di copy dan gambar.
