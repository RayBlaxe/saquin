# SaquIn

> Saku pintar, catatan rapi.

SaquIn adalah aplikasi keuangan pribadi (PWA, mobile-first) untuk mencatat transaksi, mengatur anggaran, memantau dompet dan aset, serta bertanya ke AI Advisor. Bahasa antarmukanya Indonesia.

## Fitur

- **Dashboard**: sisa aman belanja hari ini, pembagian 50/30/20, kalender pengeluaran, skor kesehatan finansial.
- **Transaksi**: pemasukan, pengeluaran, dan transfer antar dompet, dengan filter serta export CSV, Excel, dan PDF.
- **Anggaran, tagihan, dan goals**: batas per kategori, tagihan berulang, target tabungan.
- **Dompet dan aset**: bank, e-wallet, PayLater, kartu kredit, tunai, investasi, dan utang pribadi dalam satu angka kekayaan bersih.
- **AI Advisor**: catat transaksi lewat chat dan konsultasi keuangan (Gemini).
- **Scan struk**: foto struk jadi draft transaksi.
- **Laporan dan insights**: tren arus kas, kategori, kebiasaan.

## Stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui (Radix), Framer Motion, Recharts, lucide |
| Data & auth | Supabase (Postgres + RLS + Realtime) |
| AI | Google Gemini (`@google/genai`) |
| PWA | `@ducanh2912/next-pwa` |
| Package manager | Bun |
| Hosting | Vercel |

## Setup

### 1. Install

```bash
bun install
cp .env.local.example .env.local
```

Isi `.env.local`. Penjelasan tiap variabel ada di dalam file contohnya. Yang wajib untuk menjalankan aplikasi: tiga variabel Supabase dan `GEMINI_API_KEY`.

Hanya variabel berawalan `NEXT_PUBLIC_` yang ikut ke browser. Jangan pernah memberi awalan itu ke secret.

### 2. Database

Di Supabase SQL Editor pada project baru, jalankan berurutan:

1. `supabase/migrations/20261229000000_saquin_base_schema.sql`
2. `supabase/migrations/20261229000100_billing_and_split_bill.sql`
3. `supabase/migrations/20261229000200_entitlement_rls.sql`: data hanya bisa diakses user yang sudah membayar
4. `supabase/migrations/20261229000300_ai_quota_profile_rls.sql`: kuota AI harian dan profil privat

File migrasi yang bertanggal lebih lama sudah digabung ke base schema, jadi tidak perlu dijalankan di project baru.

Lalu aktifkan Realtime supaya dashboard ikut diperbarui otomatis:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE accounts;
```

### 3. Jalankan

```bash
bun dev            # http://localhost:3000
bun run build && bun start
```

Service worker PWA hanya aktif di build production.

### 4. Ikon

Semua ikon aplikasi diturunkan dari `public/icons/icon.svg`:

```bash
bun run gen-icons
```

Logo bank dan e-wallet ada di `public/logos/`. Daftar nama file yang dikenali ada di [docs/LOGOS_NEEDED.md](docs/LOGOS_NEEDED.md).

## Registrasi dan keamanan

- Login memakai username; di belakang layar Supabase Auth menerima email internal `username@saquin.local`.
- `POST /api/auth/register` **tertutup secara default**. Buka dengan `ALLOW_REGISTRATION=true`, atau batasi dengan `INVITE_CODE`.
- Semua tabel memakai Row Level Security. Setiap API route memeriksa sesinya sendiri.
- Saldo dompet hanya diubah oleh trigger database `trg_sync_account_balance`. Kode aplikasi mencatat transaksi, tidak menulis saldo.

## Struktur singkat

```
app/          halaman dan API routes (advisor, scan-receipt, auth, user)
components/   UI per fitur, plus layout, shared, dan ui
hooks/        pengambilan data di sisi client
lib/          query, perhitungan keuangan, tema bank, client Supabase
public/       manifest, halaman offline, ikon, logo
supabase/     konfigurasi dan migrasi
docs/         spec produk dan daftar logo
proxy.ts      penjaga sesi
```

## Billing dan Split Bill

Skema database untuk keduanya sudah ada di migrasi kedua. Alur aplikasinya dikerjakan terpisah, detailnya di [docs/SAQUIN_SPEC.md](docs/SAQUIN_SPEC.md):

- **Billing**: paket Starter, Rp 15.000 sekali bayar untuk akses selamanya, dibayar lewat QRIS (Fintar). Butuh `FINTAR_API_KEY` dan `FINTAR_WEBHOOK_SECRET`.
- **Split Bill**: foto struk, bagi item per orang, kirim tagihan lewat WhatsApp atau email. `RESEND_API_KEY` opsional.
