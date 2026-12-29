# SaquIn — Panduan SumoPod Managed Payment

SumoPod adalah provider pembayaran **kedua**. Fintar tetap yang utama (lihat `docs/FINTAR_SETUP.md`); SumoPod dipakai otomatis kalau Fintar gagal membuat pembayaran.

Semua rahasia **hanya** diisi di Vercel Environment Variables (dan `.env.local` untuk lokal). Jangan pernah commit.

## 1. Environment variables

| Nama | Wajib | Isi |
| --- | --- | --- |
| `PAYMENT_PROVIDER` | Tidak | Provider utama: `fintar` (default) atau `sumopod`. |
| `SUMOPOD_API_KEY` | Ya | API key SumoPod. Selama kosong, SumoPod tidak dipakai. |
| `SUMOPOD_BASE_URL` | Tidak | Live (default): `https://api-pay.sumopod.com`. Sandbox: `https://api-pay-sandbox.sumopod.com`. |
| `SUMOPOD_WEBHOOK_SECRET` | Ya* | Signing secret webhook, `whsec_...`. |
| `SUMOPOD_WEBHOOK_TOKEN` | Ya* | Token webhook, `whtok_...`. |
| `NEXT_PUBLIC_SITE_URL` | Tidak | Domain tujuan kembali dari halaman pembayaran. Default `https://saquin.rapikan.id`. |

\* Cukup salah satu; pakai `SUMOPOD_WEBHOOK_SECRET` kalau bisa. Kalau secret terisi, tanda tangan wajib valid dan token diabaikan. Kalau dua-duanya kosong, webhook menolak semua request (503).

## 2. Langkah di dashboard SumoPod

1. **Settings → API Key**: buat API key, simpan sebagai `SUMOPOD_API_KEY`.
2. **Settings → Webhook**:
   - URL: `https://saquin.rapikan.id/api/payments/webhook/sumopod`
   - Salin signing secret (`whsec_...`) dan/atau token (`whtok_...`).
3. Set ke Vercel (contoh produksi):
   ```bash
   vercel env add SUMOPOD_API_KEY --environment production --type secret --value ...
   vercel env add SUMOPOD_WEBHOOK_SECRET --environment production --type secret --value whsec_...
   vercel env add SUMOPOD_BASE_URL --environment production --type config --value https://api-pay.sumopod.com
   vercel --prod
   ```
4. Kirim event `payment.test` dari dashboard. Jawabannya harus 200 `{ "received": true }`. 401 berarti secret/token salah, 503 berarti belum diisi.

API key, secret webhook, dan base URL harus dari mode yang sama (sandbox atau live).

## 3. Uji sandbox

1. Di lokal atau preview, isi key sandbox, `SUMOPOD_BASE_URL=https://api-pay-sandbox.sumopod.com`, dan `PAYMENT_PROVIDER=sumopod`. Webhook harus bisa menjangkau aplikasi, jadi untuk lokal butuh tunnel.
2. Di `/billing` klik **Bayar dengan QRIS** → muncul **Lanjutkan pembayaran di SumoPod** → **Buka halaman pembayaran** → selesaikan pembayaran.
3. Halaman `/billing` berubah jadi **Pembayaran berhasil!** setelah webhook masuk.

## 4. Cara kerja fallback

- Provider di `PAYMENT_PROVIDER` selalu dicoba dulu.
- Provider satunya hanya dicoba kalau API key-nya terisi **dan** provider utama gagal membuat pembayaran (error atau timeout).
- Kalau semua gagal, order ditutup `failed` dan user diminta mencoba lagi.
- Provider yang dipakai tercatat di `payment_orders.provider`. Order yang sudah dibuat tidak pindah provider.

Fallback hanya untuk **pembuatan** pembayaran. Kalau QR Fintar sudah tampil, user tetap membayar lewat Fintar.

## 5. Aktivasi bergantung pada webhook

SumoPod **tidak punya endpoint status**. Akses hanya aktif setelah event `payment.completed` diterima.

- `/billing` tetap mengecek order tiap 3 detik, tetapi yang dibaca hanya database. Begitu webhook masuk, halaman berubah sendiri.
- Tombol **Cek status** juga hanya membaca database, tidak bertanya ke SumoPod.
- Webhook yang terlambat tetap mengaktifkan akses, walaupun order sudah `expired`.
- User sudah bayar tapi belum aktif: cari kode order `SAQ-...` di dashboard SumoPod, pastikan lunas, lalu kirim ulang webhook-nya kalau dashboard menyediakannya. Kalau tidak, beri akses manual lewat SQL di `docs/FINTAR_SETUP.md` bagian 3.

## 6. Biaya dan settlement

- Biaya 0,7% + Rp 300 per transaksi. Untuk Rp 15.000: Rp 405 → net Rp 14.595.
- Settlement T+2.

## 7. Checklist go-live

- [ ] `SUMOPOD_API_KEY` dan `SUMOPOD_WEBHOOK_SECRET` dari mode live, `SUMOPOD_BASE_URL` live atau kosong.
- [ ] URL webhook terdaftar dan `payment.test` dijawab 200.
- [ ] Satu transaksi live berhasil dan akses aktif otomatis.
