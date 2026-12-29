# SaquIn — Product & Engineering Spec (v1)

SaquIn (rebrand dari RayFin) adalah aplikasi keuangan pribadi berbayar: catat transaksi, anggaran, dompet, aset, AI Advisor, scan struk, dan **Split Bill**. Repo ini adalah produk baru (bukan fork history RayFin) dengan Supabase project baru dan Vercel project baru.

## 1. Keputusan Produk (final — jangan diubah)

- **Nama**: SaquIn. Tagline: "Saku pintar, catatan rapi."
- **Harga**: paket **Starter** — **Rp 15.000 sekali bayar, akses selamanya** (harga normal Rp 25.000, coret). Promo peluncuran (early bird).
- **Model akses**: **Paywall penuh**. Setelah login, user yang belum membayar hanya boleh mengakses halaman `/billing` (menampilkan paket, daftar fitur, tombol QRIS, status pembayaran, logout). Semua halaman app lain redirect ke `/billing`. Semua API fitur menolak (403) untuk user yang belum entitled.
- **Pembayaran**: **QRIS dinamis** via **Fintar** (dulu Kasera Pay; tripay tutup pendaftaran). Base URL `https://api.fintar.id`.
  - API key: `FINTAR_API_KEY` (`ft_test_...` sandbox / `ft_live_...` live), hanya server-side.
  - Webhook secret: `FINTAR_WEBHOOK_SECRET` (signing secret mode yang sama).
  - `FINTAR_BASE_URL` default `https://api.fintar.id`.
- **Domain**: `https://saquin.rapikan.id`.
- **Split Bill**: foto struk → AI ekstrak item → assign tiap item ke orang → tagihan per orang → kirim via WhatsApp deep link (`wa.me`) dan email (Resend kalau `RESEND_API_KEY` ada; fallback `mailto:`), plus catat porsi sendiri ke transaksi.
- **Bank & e-wallet**: daftar lengkap bank Indonesia + e-wallet + paylater (lihat §6).
- **Target skala**: 10–20 user awal. Sederhana, aman, andal — tanpa over-engineering.

## 2. Arsitektur & Invariants

- Next.js 16 App Router, React 19, Tailwind v4, shadcn/ui, Bun, Supabase (Postgres + RLS), Vercel. Baca `AGENTS.md` + `CLAUDE.md` dulu.
- Semua tabel `public` ber-RLS `auth.uid() = user_id` (kecuali `profiles` SELECT authenticated, `entitlements`/`payment_orders` SELECT own, `payment_events` tanpa policy = service role only).
- `payment_orders`, `entitlements`, `payment_events`, dan `payment_events`: **hanya service role yang boleh menulis** (tidak ada INSERT/UPDATE policy untuk authenticated).
- Setiap API route mengautentikasi dirinya sendiri (`getSupabaseServer()` + `auth.getUser()` → 401). Route fitur juga wajib cek entitlement (`lib/entitlements.ts`) → 403 `{ error: 'Akses belum aktif. Selesaikan pembayaran dulu.' }`.
- Balance akun hanya berubah lewat trigger `trg_sync_account_balance`; jangan pernah update `current_balance` manual. Transaksi dicatat via `insertClientTransaction` (client) supaya trigger jalan.
- Jangan ubah kontrak API/DB yang sudah ada kecuali diminta. Jangan install dependency tanpa alasan kuat (boleh: `qrcode` + `@types/qrcode` untuk render QR dari `qr_string`).
- Rupiah selalu `formatRupiah` dari `lib/formatters.ts`. Warna pakai token semantik (`bg-card`, `text-muted-foreground`, `text-expense`, dst). Mobile-first 390px, desktop 1440px, dark & light.
- Bahasa UI: Indonesia santai-akrab, jelas, tanpa jargon teknis.
- **Jangan** `git commit`, `git push`, atau menyentuh `.env.local`. Jangan menghapus file di luar scope.

## 3. Skema DB

Migration di `supabase/migrations/`, dijalankan berurutan:
1. `20261229000000_saquin_base_schema.sql` — base schema.
2. `20261229000100_billing_and_split_bill.sql` — billing dan split bill.
3. `20261229000200_entitlement_rls.sql` — semua policy data mensyaratkan `public.is_entitled()`.
4. `20261229000300_ai_quota_profile_rls.sql` — `profiles` SELECT own, INSERT `accounts` ikut mensyaratkan entitlement, tabel `ai_usage` + fungsi `consume_ai_quota` (service role only). Terapkan bersamaan dengan deploy kode registrasi yang membuat akun default di server.

Billing:
- `payment_orders(id, user_id, provider, provider_ref, external_id UNIQUE, customer_email, amount int, status pending|paid|expired|failed, qr_string, checkout_url, expires_at, paid_at, provider_payload jsonb, created_at, updated_at)`
- `entitlements(user_id PK, plan default 'starter', purchase_type 'lifetime'|'monthly'|'trial'|'grant', source 'purchase'|'promo'|'admin'|'grant', order_id, granted_at, expires_at NULL→lifetime, note)`
- `payment_events(id text PK = event id Fintar, type, payload jsonb, provider, received_at)`

Split bill:
- `split_bills(id, user_id, title, merchant_name, receipt_date, subtotal, tax_amount, service_amount, discount_amount, other_fee, total, payer_participant_id FK, notes, status draft|active|settled, recorded_transaction_id FK transactions, created_at, updated_at)`
- `split_bill_participants(id, split_bill_id, user_id, name, contact, contact_type 'whatsapp'|'email'|NULL, is_owner bool, paid bool, paid_at, sort_order)`
- `split_bill_items(id, split_bill_id, user_id, name, quantity numeric, unit_price, total_price, sort_order)`
- `split_bill_item_shares(id, split_bill_id, item_id, participant_id, user_id, UNIQUE(item_id, participant_id))`

## 4. Billing / Paywall (Phase "billing")

### Konstanta
`lib/billing.ts`: `PLAN = { id: 'starter', name: 'Starter', price: 15000, priceNormal: 25000, period: 'lifetime', label: 'Sekali bayar · Akses selamanya' }`.

### `lib/entitlements.ts` (server-only)
- `getEntitlement(userId: string): Promise<EntitlementRow | null>` — pakai service-role client (atau user client; RLS select own). Aktif jika `expires_at == null || expires_at > now()`.
- `hasActiveEntitlement(userId): Promise<boolean>`
- `grantLifetimeEntitlement({ userId, orderId, source = 'purchase', note })` — upsert ke `entitlements` (jangan downgrade entitlement yang sudah ada; `onConflict: 'user_id'` dengan ignoreDuplicates bila sudah ada).
- `requireEntitlement(userId): Promise<NextResponse | null>` — null kalau OK, NextResponse 403 kalau tidak.

### `lib/payments/fintar.ts` (server-only)
- `isFintarConfigured()` → `!!FINTAR_API_KEY`.
- `createQrisOrder({ externalId, idempotencyKey, customerName, customerEmail, amount, description })`:
  `POST ${FINTAR_BASE_URL || 'https://api.fintar.id'}/v1/transactions`
  Header: `Authorization: Bearer ${FINTAR_API_KEY}`, `Idempotency-Key: <idempotencyKey>`, `Content-Type: application/json`.
  Body: `{ customer: { name, email }, order_items: [{ name: 'SaquIn Starter — Akses Selamanya', price: amount, quantity: 1 }], amount, description, external_id: externalId, payment_methods: ['qris'], expires_in_minutes: 60 }`.
  Parse JSON `data`: `id` (payreq_...), `payment.qr_string`, `checkout_url`, `expires_at`, `status`, `amount`. Error shape tidak standar → jika `!res.ok` lempar Error dengan message dari body (`message`/`error.message`/`error`) — jangan bocorkan API key.
- `getFintarOrder(providerRef)` → `GET /v1/transactions/${encodeURIComponent(providerRef)}` Bearer; kembalikan objek transaksi (dipakai rekonsiliasi manual). Tangani error dengan lembut.
- `verifyFintarWebhook(rawBody: string, signatureHeader: string | null, secret: string)`: header `Fintar-Signature-V1: t=<unix>,v1=<hex>[,v1=<hex>]`; HMAC-SHA256 `secret` atas `${t}.${rawBody}`, hex; toleransi timestamp 300 detik; bandingkan constant-time; terima jika salah satu `v1` cocok. Jangan pakai header legacy `Fintar-Signature`.

### API routes
1. `POST /api/payments` — auth required.
   - Jika sudah entitled → `{ entitled: true }` (200).
   - Body opsional `{ email }` — validasi email sederhana; default: `profile.email` kalau bukan `@saquin.local`, selain itu wajib email dari body (422 `{ error: 'Email diperlukan untuk bukti pembayaran.' }`).
   - Reuse order `pending` milik user yang `expires_at > now()` dan `qr_string` ada → kembalikan order itu. Else buat row `payment_orders` (status pending, amount 15000, external_id `SAQ-<8 hex uppercase>`) dulu, lalu panggil Fintar dengan Idempotency-Key = `payment_orders.id`; update row dengan `provider_ref`, `qr_string`, `checkout_url`, `expires_at`, `provider_payload`. Jika Fintar gagal → update status `failed` dan kembalikan 502 `{ error: 'Gagal membuat pembayaran QRIS. Coba lagi sebentar lagi.' }`.
   - Response 200: `{ orderId, amount, qrString, checkoutUrl, expiresAt, status }`.
   - Kalau `!isFintarConfigured()` → 503 `{ error: 'Pembayaran QRIS belum dikonfigurasi.' }`.
2. `GET /api/payments/[id]` — auth; hanya order milik sendiri (404 jika bukan).
   - Kembalikan `{ id, status, amount, qrString, checkoutUrl, expiresAt, paidAt }`.
   - Jika `?refresh=1` dan status masih `pending` dan `provider_ref` ada: panggil Fintar; jika status `succeeded` → jalankan `markOrderPaid(order, payload)` (lihat di bawah); jika `expired`/`failed` → update status. Error jaringan diabaikan (kembalikan status lokal).
   - `markOrderPaid(order, { paidAt })`: update order `status='paid', paid_at`; upsert `entitlements` (`user_id, plan 'starter', purchase_type 'lifetime', source 'purchase', order_id`, `ignoreDuplicates: true` supaya tidak menimpa grant lain).
3. `POST /api/payments/webhook` — publik, tanpa auth user.
   - Baca raw body `await request.text()`. Verifikasi header `Fintar-Signature-V1` dengan `FINTAR_WEBHOOK_SECRET` (jika secret kosong → 503; signature salah → 401).
   - Parse JSON; `event.id` → insert `payment_events` (PK) dengan `onConflict: 'id', ignoreDuplicates: true`; jika sudah ada → 200 `{ received: true }` (dedupe).
   - `payment.paid`: cari order by `external_id` = `data.external_id` (fallback `provider_ref` = `data.payment_request_id`). Verifikasi `data.amount`/`data.status === 'succeeded'`. Tandai paid + grant entitlement. Idempotent.
   - `payment.expired` / `payment.failed`: update order status hanya jika masih `pending` (paid tidak boleh turun status).
   - Selalu balas 200 JSON `{ received: true }` untuk event valid.

### UI
- **`/billing`** (`app/billing/page.tsx` + komponen `components/billing/*`) — halaman paywall, mobile-first, harus terasa premium (hero teal `bg-hero` + aksen lime).
  - Header: logo SaquIn, nama user, tombol Keluar.
  - Jika belum entitled: kartu paket: nama "Starter", harga **Rp 15.000** besar + **Rp 25.000** dicoret, badge "Promo peluncuran · Hemat 40%", "Sekali bayar, akses selamanya". Daftar fitur: Catat pemasukan & pengeluaran, Anggaran & metode 50/30/20, Semua dompet, bank & e-wallet, Aset & kekayaan bersih, AI Advisor, Scan struk jadi transaksi, **Split Bill + kirim tagihan via WhatsApp/email**, Laporan & export. CTA utama: "Bayar dengan QRIS".
  - Alur bayar: klik CTA → input email (kalau belum ada) → POST /api/payments → tampil QR (render `qr_string` dengan `qrcode` ke data URL PNG; ukuran ~220px, kartu putih), hitung mundur `expires_at`, instruksi "Scan pakai aplikasi bank atau e-wallet apa pun (GoPay, OVO, DANA, ShopeePay, m-banking)". Tombol sekunder: "Buka halaman pembayaran" (checkoutUrl) & "Cek status". Polling `GET /api/payments/{id}` tiap 3 detik selama status pending; saat `paid` tampil state sukses "Pembayaran berhasil! Akses kamu sudah aktif" + tombol "Mulai pakai SaquIn" → `/`. Saat expired tampil state "QR kedaluwarsa" + tombol "Buat QR baru". Error jaringan saat buat order → pesan jelas, tombol coba lagi.
  - Jika sudah entitled: tampil kartu status **"Akses Aktif"** — "Starter · Akses selamanya", tanggal aktif, tombol "Buka SaquIn", dan daftar riwayat pembayaran (dari `payment_orders` milik user: tanggal, amount, status).
  - Sediakan tombol logout.
- **Login & Register** (`app/login/page.tsx`, `app/register/page.tsx`): tambah catatan kecil "Sekali bayar Rp 15.000 · akses selamanya" (harga coret 25.000) + kalimat bahwa setelah daftar user akan diarahkan ke halaman aktivasi. Jangan ubah form/flow auth selain teks.
- **Profile** (`app/profile/page.tsx`): tambahkan kartu kecil "Paket: Starter — Akses selamanya (Aktif)" dengan link ke `/billing`. (Opsional tapi diinginkan.)
- **Proxy gating** (`proxy.ts`): setelah `updateSession`:
  - user && belum entitled && path bukan `/billing` → redirect `/billing` (kecuali `/api/*` sudah dikecualikan matcher).
  - user && entitled && path `/billing` → dibolehkan (halaman menampilkan status aktif).
  - cek entitlement lewat query `entitlements` (select user_id, expires_at where user_id = user.id) memakai supabase client yang sama (buat helper di `lib/supabase/middleware.ts` agar mengembalikan `supabase` client juga, atau query via service role). Tangani error dengan aman: jika query gagal, jangan crash — anggap belum entitled hanya jika user jelas belum punya row; log error.
  - Penting: jangan redirect loop. `/billing` dikecualikan dari redirect.
- **Gating API**: tambahkan `requireEntitlement` di route fitur yang sudah ada: `app/api/advisor/route.ts`, `app/api/advisor/chat/route.ts`, `app/api/scan-receipt/route.ts`, `app/api/user/categories/route.ts`, `app/api/user/ai-rules/route.ts`. Kecualikan: auth, payments, user/delete-account (tetap boleh untuk unpaid).
- **Entitlement via env dev**: tidak ada bypass lelewat UI. Untuk admin (Ray) entitlement diberikan manual via SQL.

## 5. Split Bill (Phase "splitbill")

### Halaman & navigasi
- Nav: tambah item **Split Bill** (`/split-bill`, ikon `Receipt`/`Users`) di grup "Harian" setelah Dompet (`components/layout/navItems.ts`) → otomatis muncul di sidebar & More sheet mobile. Jangan ubah DOCK_HREFS.
- `app/split-bill/page.tsx`: daftar split bill user (kartu: judul/merchant, tanggal, total, jumlah orang, status lunas X/Y) + CTA "Split Bill Baru" → `/split-bill/new`. Empty state ramah + contoh.
- `app/split-bill/new/page.tsx`: wizard 3 langkah dalam satu halaman (mobile-first, stepper di atas):
  1. **Struk / item**: tombol "Foto Struk" (input file `accept="image/*" capture="environment"`, maks 5MB, upload ke `POST /api/split-bill/scan`) → hasil AI mengisi form. Atau "Isi Manual". Form: nama merchant/tempat, tanggal struk, daftar item (nama, qty, harga satuan, total baris — bisa edit/tambah/hapus), lalu Subtotal, Pajak, Service, Diskon, Lainnya, Total. Total otomatis = subtotal + pajak + service − diskon + lainnya, tapi user bisa override total (tampilkan badge "Selisih Rp X" kalau beda dengan total struk input, dengan tombol "Pakai total struk").
  2. **Orang**: owner otomatis "Kamu" (is_owner=true). Tambah peserta: nama + kontak opsional (satu field "No. WhatsApp atau email", auto-deteksi: ada `@` → email divalidasi; selain itu nomor → normalisasi ke 62xxx, tampilkan ikon WhatsApp/Email). Bisa hapus peserta.
  3. **Bagi item**: untuk tiap item, chip inisial peserta — tap untuk toggle assign (satu item bisa >1 orang = dibagi rata). Default semua item → "Kamu". Tombol cepat "Semua ke Kamu". Indikator "Belum dibagi" (harus 0 sebelum simpan; item tanpa peserta dianggap belum dibagi — tombol simpan disabled + pesan).
  4. **Ringkasan** (bisa di step yang sama): kartu per orang: total, rincian singkat; siapa yang menalangi (default Kamu; dropdown bisa ganti ke peserta lain). Info "Kamu menalangi Rp X" atau "Kamu berutang Rp X". Tombol "Simpan Split Bill" → `POST /api/split-bill` → redirect `/split-bill/[id]`.
- `app/split-bill/[id]/page.tsx`: detail: header (merchant, tanggal, total), kartu per peserta: nama, kontak, total tagihan, rincian item (collapsible), badge status Lunas/Belum, tombol aksi:
  - **Kirim WhatsApp** → buka `https://wa.me/<62xxx>?text=<pesan ter-encode>` (hanya jika contact_type whatsapp & nomor valid).
  - **Kirim Email** → `POST /api/split-bill/[id]/send-email` `{ participantId }`; kalau `RESEND_API_KEY` kosong → route balas 503 `{ error: 'EMAIL_NOT_CONFIGURED' }`, UI fallback buka `mailto:<email>?subject=...&body=...`.
  - **Tandai Lunas / Batalkan Lunas** → update participant (paid, paid_at) + refresh.
  - Panel "Kirim ke semua": daftar peserta belum lunas berurutan, tiap baris tombol WhatsApp/Email + checkbox lokal "sudah dikirim" (state client, tidak disimpan) supaya user bisa blast satu-satu tanpa lupa. Tombol "Salin semua ringkasan".
  - **Catat ke SaquIn**: pilih dompet (`source_account` dari `useAccounts()`), kategori default `Makanan & Minuman`, tombol "Catat porsi kamu (Rp X) sebagai transaksi" → `insertClientTransaction({ flow_type:'EXPENSE', amount: porsi owner, category, source_account, transaction_date: receipt_date || today, description: 'Split bill: <merchant>', merchant_name, raw_prompt: '[Split Bill]' })`, lalu update `split_bills.recorded_transaction_id`; jika sudah tercatat → tampilkan "Sudah tercatat di transaksi" + link `/transactions`. Kalau owner berutang (bukan yang menalangi), catat jumlah utang owner (porsinya) — tetap porsi owner.
  - Tombol hapus split bill (ConfirmDialog) → back to list.

### Perhitungan (`lib/splitBill.ts`, pure & teruji)
- `computeSplit(bill, participants, items, shares)` → `{ perParticipant: [{ participantId, subtotal, adjustments, total, items: [{name, amount}] }], totalAssigned, difference }`.
- Item total = `total_price`; dibagi rata ke semua peserta yang di-assign (weight sama). Pembulatan: gunakan largest-remainder agar **jumlah total semua peserta === bill.total** persis (toleransi 0). Adjustment (pajak + service + lainnya − diskon) dialokasikan proporsional terhadap subtotal item tiap peserta; jika subtotal 0 → bagi rata. Peserta dengan total 0 tetap tampil.
- Semua angka rupiah bulat (integer).

### API
- `POST /api/split-bill/scan` — auth + entitlement. Multipart `image` (sama seperti scan-receipt: mime JPG/PNG/WEBP/HEIC, maks 5MB). Gemini (`gemini-3.5-flash-lite`, `responseMimeType: 'application/json'`) dengan prompt ekstraksi struk restoran: `{ merchant_name, receipt_date (YYYY-MM-DD|null), items: [{name, quantity, unit_price, total_price}], subtotal, tax, service, discount, other, total }`. Normalisasi angka (string "25.000" → 25000), item tanpa total → qty*unit_price, total kosong → jumlahkan. Response JSON sama. Error 422 pesan ramah "Gagal membaca struk…", 500 "Terjadi kendala…".
- `POST /api/split-bill` — auth + entitlement. Body `{ title, merchant_name, receipt_date, notes, subtotal, tax_amount, service_amount, discount_amount, other_fee, total, payer_participant_temp_id, participants: [{ temp_id, name, contact, contact_type, is_owner, sort_order }], items: [{ temp_id, name, quantity, unit_price, total_price, sort_order, participant_temp_ids: [] }] }`. Validasi: total > 0, minimal 1 peserta owner + 1 item, setiap item punya ≥1 assignee, peserta valid. Simpan dalam urutan aman (insert bill → participants → items → shares); jika gagal di tengah, rollback (delete bill, cascade). Return `{ id }`.
- `GET /api/split-bill/[id]` — auth; only own; return bill + participants + items + shares (atau lakukan fetch langsung di server component — pilih yang paling bersih; tetap pastikan otorisasi RLS).
- `PATCH /api/split-bill/[id]` — update participant paid status: body `{ participantId, paid }` (validasi participant milik bill user). Return participant.
- `DELETE /api/split-bill/[id]` — hapus bill milik sendiri.
- `POST /api/split-bill/[id]/send-email` — auth + entitlement. Body `{ participantId }`. Ambil participant + bill (pastikan milik user, contact_type email, email valid). Kirim via Resend `POST https://api.resend.com/emails` (header `Authorization: Bearer ${RESEND_API_KEY}`, body `{ from: RESEND_FROM, to: [email], subject, text }`). `RESEND_FROM` default `SaquIn <onboarding@resend.dev>` jika kosong. Return `{ sent: true }` atau error yang jelas. Rate limit sederhana: maks 1 kirim per participant per 10 detik (in-memory Map cukup).
- `PATCH /api/split-bill/[id]/record` — auth; body `{ source_account, category }`? (Bisa juga dicatat client-side via insertClientTransaction — pilih yang konsisten; kalau route, insert transaksi pakai service role + user_id + update recorded_transaction_id. Pastikan trigger saldo tetap jalan.) Idempotent: jika `recorded_transaction_id` sudah ada → 409.

### Pesan WhatsApp/Email (format sama)
```
Halo {nama} 👋
Ini rincian patungan {merchant} ({tanggal}):

{item 1} — Rp 25.000
{item 2} — Rp 18.000
Pajak & layanan — Rp 4.000 (dialokasikan)

Total tagihanmu: Rp 28.000
Total patungan: Rp 150.000 (4 orang)

Transfer ke {nama penalang} ya, makasih 🙏
Dicatat pakai SaquIn
```
Sertakan link `https://saquin.rapikan.id/split-bill`? Tidak perlu link privat (RLS). Cukup teks.

### Kontak & normalisasi (`lib/contacts.ts`)
- `normalizeWhatsApp(input)`: buang non-digit; `08xxx`→`628xxx`; `8xxx`→`628xxx`; `628xxx` tetap; `+62` → `62`. Valid jika 10–15 digit dan mulai `62`. `waLink(number, text)` → `https://wa.me/${digits}?text=${encodeURIComponent(text)}`.
- `detectContactType(input)`: ada `@` + valid email → email; selain itu whatsapp.

## 6. Bank & E-Wallet list (Phase "rebrand")

Refactor `lib/bankThemes.ts` agar scalable:
- Tambah field opsional `logo?: string` (nama file di `public/logos/`, default slug `key.toLowerCase().replace(/_/g,'-') + '.svg'`) dan `aliases?: string[]` pada `BankTheme`.
- Resolusi `getBankTheme(name)`: exact key match → longest matching alias (case-insensitive, normalized uppercase, alias `includes` input or input includes alias; pilih alias terpanjang agar spesifik menang atas generik) → heuristics existing (OCTO sebelum CIMB, SYARIAH INDONESIA, GO-PAY, SHOPEE, MEGA SYARIAH, HONEST, RDN/INVESTASI/BIBIT, CARD/KREDIT/VISA/MASTER, WALLET/PAY/OVO/DANA/GOPAY/LINKAJA, CASH/TUNAI, fallback BANK). Jaga `isDebtAccountName` tetap benar (kata CARD/KREDIT/PAYLATER/VISA/MASTER menang).
- `components/shared/BankLogo.tsx`: resolve logo dari `getBankTheme(name).logo` (coba `.svg` lalu fallback monogram/ikon). Pertahankan perilaku existing (honest.png, mega-syariah.png, stockbit.png, spaylater.png, voucher-map.png, cimb.svg untuk CIMB & OCTO, dll). Logo baru yang belum ada otomatis fallback monogram → aman.
- Update `ACCOUNT_LABELS`, `ACCOUNT_LOGOS`, `ACCOUNT_COLORS` di `lib/constants.ts`, `PRESET_OPTIONS` di `components/wallets/AddAccountModal.tsx` (kelompok Bank / E-Wallet / PayLater / Lainnya; modal harus tetap enak dipakai dengan daftar panjang — boleh searchable/scrollable), dan tipe `AccountName` di `types/index.ts` (boleh jadi `string` atau union diperluas).
- Tambahkan preset (key → label, type, warna, alias penting):

**Bank (BANK)**: BTN (Bank Tabungan Negara), PERMATA, DANAMON, MAYBANK, OCBC, PANIN, BANK_MEGA (Bank Mega), BJB, JATENG, JATIM, KALTIMTARA, SULSELBAR, SUMUT, SUMSELBABEL, NAGARI, ACEH (Bank Aceh Syariah), DKI, BANTEN, NTB (Bank NTB Syariah), NTT, PAPUA, MALUKU, KALBAR, KALSEL, RIAU_KEPRI (Bank Riau Kepri Syariah), MUAMALAT, BTPN, JENIUS, SINARMAS, KB_BUKOPIN (KB Bank/Bukopin), MESTIKA, ALLO, BLU (blu by BCA Digital), UOB, SUPERBANK, BANK_SAQU (Bank Saqu), RAYA, NEO (Bank Neo Commerce), AMAR, VICTORIA, MNC, OKE, QNB, CITIBANK, HSBC, STANDARD_CHARTERED. Plus yang sudah ada (BCA, SEABANK, MANDIRI, BNI, BRI, JAGO, CIMB_NIAGA, BSI).
**E-wallet**: yang sudah ada (GOPAY, SHOPEEPAY, DANA, OVO, CIMB_OCTO_PAY) + LINKAJA, ISAKU, SAKUKU.
**PayLater**: SPAYLATER (ada), + GOPAY_LATER, KREDIVO, AKULAKU, ATOME.
Warna brand kira-kira yang masuk akal (boleh disesuaikan).
- Buat `docs/LOGOS_NEEDED.md`: tabel semua preset dengan nama file logo yang diharapkan (`public/logos/<slug>.svg`, atau `.png` untuk yang sudah ada) supaya Ray tinggal menaruh file.

## 7. Brand (Phase "rebrand")

- Ganti semua teks "RayFin" → "SaquIn" di UI, metadata, manifest, offline.html, AuthCard, Sidebar, NotificationModal, InstallPromptBanner, AdvisorChat, export PDF, komentar user-facing, README, CLAUDE.md/AGENTS.md, package.json name `saquin`, `.env.local.example`.
- Login/register: email internal pakai `${username}@saquin.local` (project baru, belum ada user lama). Profil fallback juga.
- localStorage keys `rayfin_*` → `saquin_*` (grep `lib/userSettings.ts` dkk) — tidak perlu migrasi karena produk baru.
- Logo/icon SaquIn: buat `public/icons/icon.svg` (rounded square deep teal `#0F3D3E` + glyph lime `#B4F461` — huruf "S" tegas atau dompet+koin minimalis, flat, modern), master `public/icons/app-icon.png` 512×512 (render dari SVG pakai sharp), lalu jalankan `bun run gen-icons` untuk menghasilkan icon-192/512, maskable, apple-touch, dan `app/icon.png`. Ganti ikon di manifest & metadata title menjadi "SaquIn — Saku pintar, catatan rapi". theme_color tetap emerald `#059669` atau `#0F3D3E` (pilih yang serasi; background_color `#090D16`).
- README.md ditulis ulang: deskripsi produk SaquIn, fitur, stack, cara setup (.env.local.example), struktur singkat, catatan billing/split bill. Tanpa data pribadi Ray, tanpa angka keuangan pribadi, tanpa referensi ke RayFin sebagai identitas.
- Bersihkan sisa data/referensi personal: tidak ada nama/email/no. pribadi, tidak ada path lokal pribadi di file yang di-commit.

Deliverable semua phase: `./node_modules/.bin/tsc -p tsconfig.json --noEmit` && `bun run build` lulus; laporan singkat file berubah + catatan terbuka.
