# SaquIn — Panduan Operasional (Fintar, Resend, Admin)

Semua rahasia **hanya** diisi di Vercel Environment Variables (dan `.env.local` untuk lokal). Jangan pernah commit.

## 1. Fintar (QRIS dinamis)

Tripay menutup pendaftaran baru; SaquIn memakai **Fintar** (dulu Kasera Pay).

1. Daftar di <https://app.fintar.id/signup> sebagai **perorangan** (KYC: KTP + selfie + rekening bank atas nama sendiri).
2. Di dashboard **Developer → API Keys**:
   - `ft_test_...` untuk sandbox (langsung aktif setelah daftar).
   - `ft_live_...` untuk produksi (aktif setelah verifikasi KYC).
3. Di **Developer → Webhook** (lakukan di mode yang sama dengan API key):
   - URL: `https://saquin.rapikan.id/api/payments/webhook`
   - Event: `payment.paid`, `payment.expired`, `payment.failed`
   - Salin **signing secret** untuk mode tersebut.
4. Set ke Vercel (contoh produksi):
   ```bash
   vercel env add FINTAR_API_KEY production --type secret --value ft_live_...
   vercel env add FINTAR_WEBHOOK_SECRET production --type secret --value whsec_...
   vercel env add FINTAR_BASE_URL production --type config --value https://api.fintar.id
   vercel --prod
   ```
   Ulangi untuk `preview`/`development` bila perlu. Untuk lokal, isi `.env.local`.
5. **Uji sandbox dulu** (`ft_test_` + secret test): daftar akun di `/register` → di `/billing` klik **Bayar dengan QRIS** → selesaikan/simulasikan pembayaran di mode test Fintar → status berubah **Aktif** otomatis. Webhook juga bisa diuji dengan buka `/billing` lalu **Cek status**.
6. Ganti ke **live** hanya setelah sandbox lolos. Uji 1 transaksi nyata Rp 15.000 (biaya Fintar ± Rp 355 → net ± Rp 14.645), lalu refund manual bila perlu.

Catatan:
- Harga dihitung server (`PLAN.price` = 15000). Jangan pernah percaya nominal dari client.
- Order pending yang masih berlaku dipakai ulang, jadi klik ganda tidak membuat QR baru.
- Kalau user membayar tapi halaman ditutup, webhook tetap mengaktifkan akses. Jika webhook terlewat, tombol **Cek status** (`GET /api/payments/[id]?refresh=1`) merekonsiliasi ke Fintar.

## 2. Resend (email tagihan Split Bill) — opsional

Tanpa `RESEND_API_KEY`, tombol **Kirim Email** otomatis membuka aplikasi email user (`mailto:`).

1. Daftar di <https://resend.com>, verifikasi domain pengirim (mis. `saquin.id`).
2. Buat API key, lalu set:
   ```bash
   vercel env add RESEND_API_KEY production --type secret --value re_...
   vercel env add RESEND_FROM production --type config --value "SaquIn <tagihan@domainkamu>"
   ```
3. Sebelum domain terverifikasi, `onboarding@resend.dev` hanya bisa mengirim ke email pemilik akun Resend.

## 3. Admin / akses gratis (pemilik)

Daftar akun biasa lewat `/register` (username mis. `raihan`), lalu beri akses lifetime dari SQL editor Supabase:

```sql
insert into public.entitlements (user_id, plan, purchase_type, source, note)
select id, 'starter', 'lifetime', 'admin', 'owner'
from auth.users where email = 'raihan@saquin.local'
on conflict (user_id) do nothing;
```

## 4. Checklist go-live

- [ ] `ALLOW_REGISTRATION=true` di Vercel (default kode: tertutup).
- [ ] Signup publik Supabase Auth dimatikan (sudah: Dashboard → Authentication → Sign In / Providers → "Allow new users to sign up" = OFF). Pendaftaran hanya lewat `/api/auth/register` yang memakai service role.
- [ ] Realtime aktif untuk tabel `transactions` dan `accounts` (Dashboard → Database → Publications → `supabase_realtime`).
- [ ] Semua migrasi `supabase/migrations/2026-12-29*` sudah diterapkan.
- [ ] `FINTAR_API_KEY` + `FINTAR_WEBHOOK_SECRET` dari mode yang sama (live), webhook URL terdaftar.
- [ ] Satu transaksi live berhasil dan akses aktif tanpa membuka halaman lagi.
- [ ] Plan Vercel yang dipakai mengizinkan penggunaan komersial (Hobby tidak).
- [ ] Backup database: Supabase Dashboard → Database → Backups, atau `pg_dump` berkala.
- [ ] Lupa password: minta user menghubungi admin; verifikasi lewat `customer_email` di `payment_orders`, lalu reset lewat Supabase Dashboard (Auth → Users) atau SQL `update auth.users`.

## 5. Hal yang diketahui (bukan bug baru)

- Porsi Split Bill yang dicatat ke transaksi hanya **porsi milikmu**; uang yang kamu talangi tidak otomatis jadi piutang. Saat teman membayar, catat sebagai pemasukan manual bila perlu.
- Mengganti nama dompet di halaman Dompet belum ikut mengganti nama dompet di transaksi lama (perilaku bawaan RayFin).
