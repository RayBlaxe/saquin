# SaquIn — Panduan SEO, GEO, dan AIO

Tujuannya: SaquIn bisa ditemukan di Google, Bing, dan asisten AI (ChatGPT, Claude, Gemini, Perplexity).

- **SEO**: muncul di hasil pencarian Google dan Bing.
- **GEO / AIO**: disebut dan dikutip dalam jawaban AI.

Bagian 1–3 untuk teknis. **Ray bisa langsung ke bagian 4.**

## 1. Hasil audit

| Hal | Sebelumnya | Sekarang |
|---|---|---|
| Akses crawler | `proxy.ts` mengalihkan semua URL non-tamu ke `/login`, jadi `robots.txt`, `sitemap.xml`, dan `llms.txt` tidak akan terbaca | Keempat file crawler dikecualikan dari proxy |
| `robots.txt` | Tidak ada | `app/robots.ts` |
| `sitemap.xml` | Tidak ada | `app/sitemap.ts`: `/welcome` dan `/kontak` |
| `llms.txt`, `llms-full.txt` | Tidak ada | Ada di `public/` |
| Data terstruktur (JSON-LD) | Tidak ada | Organization dan WebSite di semua halaman; SoftwareApplication, FAQPage, dan BreadcrumbList di `/welcome` |
| Title dan description `/welcome` | Hanya tagline | Menyebut "aplikasi catatan keuangan", harga, dan "tanpa langganan" |
| Preview link (Open Graph) | Hanya `/welcome` | Semua halaman punya gambar bawaan; teks preview `/welcome` tetap |
| Canonical | `/welcome` | Tetap |
| Verifikasi Google dan Bing | Tidak ada | Lewat environment variable |
| Isi halaman tanpa JavaScript | Sudah ada di HTML | Tetap; paragraf hero kini menyebut "aplikasi catatan keuangan" |

### Keputusan yang perlu diketahui

- **`/` tidak diblokir di robots.txt.** Pengunjung yang belum login dialihkan dari `/` ke `/welcome`. Kalau `/` diblokir, crawler tidak bisa mengikuti link ke `saquin.rapikan.id`.
- **Tanggal di sitemap diisi manual** (`LANDING_UPDATED` di `app/sitemap.ts`). Ubah hanya kalau isi landing page benar-benar berubah.
- **Tidak ada rating atau ulasan di data terstruktur**, karena belum ada ulasan nyata. Akibatnya, Rich Results Test akan menandai SoftwareApplication belum lengkap (`aggregateRating` atau `review`), dan bintang tidak muncul di Google. Jangan diisi angka karangan.
- **FAQPage kemungkinan tidak tampil sebagai kotak FAQ di Google.** Sejak 2023 Google membatasinya untuk situs pemerintah dan kesehatan. Datanya tetap membantu mesin memahami halaman.
- **`llms.txt` adalah pelengkap.** Belum ada jaminan asisten AI besar membacanya. Halaman yang terindeks dan disebut situs lain jauh lebih berpengaruh.

## 2. Yang harus diubah bersamaan

| Kalau ini berubah | Perbarui juga |
|---|---|
| Harga di `lib/billing.ts` | `public/llms.txt`, `public/llms-full.txt`, dan gambar share (`node scripts/compose-og.js`). Title, description, dan JSON-LD ikut otomatis |
| FAQ di `components/landing/FaqSection.tsx` | `lib/faq.ts` dan `public/llms-full.txt`. Lebih baik lagi, `FaqSection` memakai `FAQ_ITEMS` dari `lib/faq.ts` |
| Fitur | `public/llms.txt`, `public/llms-full.txt`, dan `featureList` di `lib/seo.ts` |
| Isi landing page | `LANDING_UPDATED` di `app/sitemap.ts` |
| Halaman privat baru | `PRIVATE_PATHS` di `app/robots.ts` |
| Halaman publik baru | `app/sitemap.ts` dan `isGuestRoute` di `proxy.ts` |

## 3. Verifikasi teknis

```bash
./node_modules/.bin/tsc -p tsconfig.json --noEmit
bun run build
PORT=3011 bun run start

# Di terminal lain. Semuanya harus 200, bukan 307 ke /login:
curl -sI localhost:3011/robots.txt
curl -sI localhost:3011/sitemap.xml
curl -sI localhost:3011/llms.txt
curl -s localhost:3011/welcome | grep -o '<title>[^<]*'
curl -s localhost:3011/welcome | grep -o 'application/ld+json' | wc -l
```

Setelah deploy, ganti `localhost:3011` dengan `https://saquin.rapikan.id`, lalu cek:

- [Rich Results Test](https://search.google.com/test/rich-results)
- [Schema Markup Validator](https://validator.schema.org/)

## 4. Panduan untuk Ray

Kerjakan berurutan setelah perubahan ini online.

### Langkah 0: pastikan situs bisa dibaca

1. Buka <https://saquin.rapikan.id/robots.txt> di jendela penyamaran. Harus muncul teks, bukan halaman login.
2. Buka <https://saquin.rapikan.id/sitemap.xml>. Harus ada dua alamat.
3. Di Cloudflare, cari pengaturan pemblokiran bot AI (biasanya di **Security** atau **AI Crawl Control**) dan pastikan crawler AI **tidak diblokir**. Ini hanya berpengaruh kalau status proxy domainnya awan oranye. Kalau aktif, pengaturan ini mengalahkan `robots.txt`.
4. Di Vercel, buka **Firewall** dan pastikan aturan pemblokiran bot AI tidak aktif.

### Langkah 1: Google Search Console

1. Buka <https://search.google.com/search-console> dan masuk dengan akun Google.
2. Klik **Add property**, lalu pilih salah satu cara:
   - **Domain (disarankan).** Isi `saquin.rapikan.id`. Google memberi teks `google-site-verification=...`. Di Cloudflare, buka domain `rapikan.id` → **DNS** → **Add record**: Type `TXT`, Name `saquin`, Content teks tadi. Simpan, kembali ke Google, klik **Verify**. Kalau gagal, tunggu sebentar lalu coba lagi.
     - Kalau Cloudflare menolak karena `saquin` sudah berupa `CNAME`, pakai cara kedua. Jangan hapus `CNAME` itu, karena situs bisa mati.
   - **URL prefix.** Isi `https://saquin.rapikan.id`, pilih **HTML tag**, dan salin isi `content="..."`. Di Vercel → **Settings** → **Environment Variables**, tambah `GOOGLE_SITE_VERIFICATION` untuk Production, **deploy ulang**, lalu klik **Verify**. Jangan pilih metode **HTML file**, karena file itu akan dialihkan ke halaman login.
3. Buka menu **Sitemaps**, isi `https://saquin.rapikan.id/sitemap.xml`, klik **Submit**.
4. Di kolom pencarian atas, tempel `https://saquin.rapikan.id/welcome`, lalu klik **Request indexing**. Ulangi untuk `/kontak`.
5. Cek seminggu sekali:
   - **Pages**: `/welcome` harus berstatus *Indexed*. Status *Page with redirect* untuk `/` itu normal.
   - **Performance**: kata yang diketik orang sampai menemukan SaquIn. Pakai kata itu untuk ide konten.

### Langkah 2: Bing Webmaster Tools

Jangan dilewati. ChatGPT memakai penyedia pencarian pihak ketiga, termasuk Bing, selain crawler miliknya sendiri. Copilot juga memakai Bing.

1. Buka <https://www.bing.com/webmasters>.
2. Pilih **Import from Google Search Console**. Ini cara termudah, tanpa verifikasi ulang.
3. Buka **Sitemaps** dan pastikan `https://saquin.rapikan.id/sitemap.xml` ada. Kalau belum, tambahkan.
4. Buka **URL Submission** dan kirim `https://saquin.rapikan.id/welcome`.

Kalau tidak bisa import, pilih verifikasi **HTML Meta Tag**, isi `BING_SITE_VERIFICATION` di Vercel, lalu deploy ulang. IndexNow belum dipasang karena situs ini baru punya dua halaman publik.

### Langkah 3: supaya disebut asisten AI

Tidak ada formulir pendaftaran ke ChatGPT, Claude, Gemini, atau Perplexity. Mereka menemukan SaquIn lewat:

1. **Halaman yang bisa dibaca.** Sudah beres: isi `/welcome` ada langsung di HTML.
2. **Indeks pencarian.** Google untuk Gemini, Bing sebagai salah satu sumber ChatGPT, plus crawler masing-masing.
3. **Fakta yang jelas dan konsisten.** Sudah beres: harga, fitur, dan FAQ di halaman, data terstruktur, dan `llms.txt`.
4. **Disebut di situs lain.** Ini yang paling kurang sekarang dan paling butuh kerja Ray.

**Perkiraan realistis**, bukan janji:

| Target | Kisaran |
|---|---|
| `/welcome` masuk indeks Google dan Bing | Beberapa hari sampai beberapa minggu |
| Muncul saat orang mencari "SaquIn" | Tak lama setelah terindeks |
| AI bisa menjawab "Apa itu SaquIn?" dengan pencarian web | Beberapa hari sampai beberapa minggu setelah terindeks |
| Muncul untuk kata umum seperti "aplikasi catatan keuangan" | Berbulan-bulan, tergantung jumlah situs yang menyebut SaquIn |

### Langkah 4: checklist promosi

Selalu tulis nama **SaquIn** (S dan I kapital) dan sertakan link `https://saquin.rapikan.id/welcome`.

- [ ] Pasang link di bio Threads, X, Instagram, dan TikTok.
- [ ] Post perkenalan di Threads dan X: masalahnya apa, solusinya apa, harganya berapa.
- [ ] Posting rutin satu fitur per post, misalnya cara split bill dari foto struk.
- [ ] Daftarkan di Product Hunt dan ceritakan proses membuatnya di Indie Hackers.
- [ ] Daftarkan di direktori aplikasi seperti AlternativeTo.
- [ ] Tawarkan tulisan tamu atau ulasan ke blog keuangan dan teknologi Indonesia.
- [ ] Jawab pertanyaan nyata di Quora, Reddit, atau Kaskus. Sebutkan bahwa kamu pembuatnya.
- [ ] Minta pengguna yang puas menulis ulasan jujur di akun mereka sendiri.
- [ ] Tambah pertanyaan yang sering masuk lewat email ke FAQ.
- [ ] Kalau harga atau fitur berubah, ikuti tabel di bagian 2.

**Hindari** ulasan palsu, beli backlink, dan komentar spam. Google bisa menurunkan peringkat situs karena itu.

Akun resmi SaquIn yang sudah terpasang di footer, halaman kontak, dan `sameAs` (`ORGANIZATION_SCHEMA` di `lib/seo.ts`): Threads https://www.threads.com/@saquin.id dan Instagram https://www.instagram.com/saquin.id/. Kalau nanti ada X/TikTok/YouTube resmi, tambahkan juga ke `lib/social.ts` lalu deploy ulang.

### Langkah 5: kata kunci target

| Kata kunci | Peluang | Yang membantu |
|---|---|---|
| SaquIn | Tinggi | Terindeks dan nama selalu konsisten |
| aplikasi catatan keuangan sekali bayar | Sedang | Title dan bagian harga |
| aplikasi keuangan tanpa langganan | Sedang | Bagian harga dan FAQ |
| aplikasi catat keuangan QRIS | Sedang | Jelaskan bahwa QRIS dipakai untuk membayar SaquIn |
| split bill aplikasi Indonesia | Sedang | Halaman khusus split bill (belum ada) |
| AI advisor keuangan Indonesia | Sedang | Halaman khusus AI Advisor (belum ada) |
| alternatif aplikasi keuangan berlangganan | Sedang | Artikel perbandingan yang jujur (belum ada) |

Kolom peluang adalah perkiraan, bukan data volume pencarian. Langkah konten berikutnya yang paling berguna: satu halaman publik per topik yang masih "belum ada".

### Langkah 6: cek sebulan sekali

- [ ] Cari `site:saquin.rapikan.id` di Google dan Bing.
- [ ] Tanya ChatGPT, Claude, Gemini, dan Perplexity dengan pencarian web aktif: "Apa itu SaquIn?" dan "Rekomendasi aplikasi catatan keuangan sekali bayar tanpa langganan".
- [ ] Catat jawaban yang salah, terutama harga. Perbaiki sumbernya di halaman dan `llms.txt`.

## 5. Catatan sumber

Penjelasan soal Google, Bing, Cloudflare, dan asisten AI di dokumen ini ditulis dari pengetahuan umum tanpa dicek ulang ke dokumentasi terbaru mereka. Nama menu bisa sedikit berbeda.
