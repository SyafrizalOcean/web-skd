# HidayatBelajar SKD — Latihan SKD CPNS & Psikotes

Web latihan Seleksi Kompetensi Dasar (SKD) CPNS dan psikotes, dengan akun pengguna, panel admin, dan analisis hasil oleh AI (Google Gemini).

**Alamat web:** https://syafrizalocean.github.io/web-skd/

## Fitur

**SKD CPNS**
- 110 soal: 30 TWK, 35 TIU (termasuk soal figural), 45 TKP, disusun mengikuti kisi-kisi SKD dan level HOTS
- Simulasi lengkap 100 menit atau latihan per subtes (waktu proporsional)
- Tampilan ala CAT: timer, ragu-ragu, lembar jawaban LJK, urutan soal dan pilihan diacak
- Penilaian CAT (TWK/TIU 5 poin, TKP 1–5) dan ambang batas formasi umum 65 / 80 / 166
- Mode belajar: tanpa timer, pembahasan langsung muncul
- Pembahasan setiap soal dengan filter soal salah atau ragu-ragu

**Psikotes**
- Kemampuan kognitif: verbal, numerik, logika, spasial (30 soal, 25 menit)
- Kraepelin: 20 atau 50 lajur, 15 detik per lajur, grafik kerja, skor kecepatan, ketelitian, keajegan, ketahanan
- Kepribadian gaya DISC: 24 kelompok pernyataan, profil D/I/S/C
- Menggambar: Wartegg 8 kotak, menggambar orang, menggambar pohon (kanvas sentuh, bisa di HP)

**Akun & admin**
- Daftar dengan email dan kata sandi, verifikasi email sekali saat pendaftaran
- Lupa kata sandi lewat email
- Riwayat latihan dan analisis AI per pengguna
- Panel admin: ringkasan statistik, kelola pengguna (jadikan admin, blokir), lihat dan hapus hasil tes, edit/tambah/nonaktifkan soal

**Analisis AI**
- Setiap selesai tes, Gemini memberi analisis kekuatan, kelemahan, dan rencana belajar
- Untuk tes menggambar, gambar dikirim ke Gemini untuk diinterpretasi (sebagai latihan, bukan diagnosis)
- Kunci API Gemini disimpan aman di server Supabase, tidak pernah terlihat di browser

> Soal disusun untuk latihan dan **bukan soal resmi BKN**, yang bersifat rahasia. Hasil psikotes adalah latihan, bukan penilaian psikolog.

Tanpa Supabase, web tetap bisa dipakai dalam **mode demo**: semua tes berjalan dan riwayat disimpan di browser, tetapi login, admin, dan AI belum aktif.

---

## Cara setup (sekali saja, ±20 menit)

### 1. Buat tabel database
1. Buka project Supabase Anda di https://supabase.com/dashboard
2. Menu **SQL Editor** → **New query**
3. Salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), tempel, lalu klik **Run**

### 2. Atur login dan verifikasi email
Menu **Authentication**:
1. **Sign In / Providers → Email**: pastikan *Enable Email provider* dan **Confirm email** aktif
2. **URL Configuration**:
   - **Site URL**: `https://syafrizalocean.github.io/web-skd/`
   - **Redirect URLs**: tambahkan `https://syafrizalocean.github.io/web-skd/**`
3. (Disarankan) **Emails → SMTP Settings**: hubungkan SMTP sendiri (misalnya Gmail, Brevo, atau Resend). Email bawaan Supabase dibatasi hanya beberapa email per jam, jadi tidak cukup bila banyak orang mendaftar.
4. (Opsional) **Emails → Templates → Confirm signup**: ubah teks email ke bahasa Indonesia

### 3. Hubungkan web ke Supabase
1. Menu **Project Settings → API** (atau **Data API**): salin **Project URL** dan **anon public key**
2. Buka file [`assets/config.js`](assets/config.js) di GitHub (klik ikon pensil untuk edit), isi:
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_ANON_KEY: 'eyJhbGciOi...',
   ```
3. Klik **Commit changes**. Anon key memang aman ditaruh di web karena data dilindungi Row Level Security.
   **Jangan** pernah menaruh `service_role` key atau API key Gemini di file ini.

### 4. Pasang analisis AI (Gemini)
1. Buat API key gratis di https://aistudio.google.com/apikey
2. Di Supabase: **Edge Functions → Deploy a new function → Via Editor**
   - Nama fungsi: `ai-feedback`
   - Salin seluruh isi [`supabase/functions/ai-feedback/index.ts`](supabase/functions/ai-feedback/index.ts), tempel, lalu **Deploy**
3. **Edge Functions → Secrets** (atau Project Settings → Edge Functions), tambahkan:
   - `GEMINI_API_KEY` = API key dari langkah 1
   - (opsional) `GEMINI_MODEL` = nama model, default `gemini-flash-latest`
   - (opsional) `AI_DAILY_LIMIT` = batas analisis per pengguna per hari, default `30`

   Atau lewat Supabase CLI:
   ```bash
   supabase functions deploy ai-feedback
   supabase secrets set GEMINI_API_KEY=xxxx
   ```

### 5. Jadikan akun Anda admin
1. Buka web, **Daftar**, lalu klik tautan verifikasi di email Anda
2. Di Supabase **SQL Editor**, jalankan (ganti emailnya):
   ```sql
   update public.profiles set role = 'admin' where email = 'email-anda@contoh.com';
   ```
3. Masuk ulang di web. Menu **Admin** akan muncul. Admin lain bisa ditambahkan dari panel admin → Pengguna.

### 6. GitHub Pages
Settings → Pages → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.

---

### 7. Akses premium & kode voucher
1. Jalankan `supabase/premium.sql` di SQL Editor (sekali, aman diulang).
2. Jalankan file soal premium (`soal-premium.sql`, **tidak** ada di repo ini karena repo publik) di SQL Editor.
3. Di web: **Admin → Kode akses → Buat kode**. Setiap kode unik, sekali pakai, dan terkunci ke akun pertama yang menukarkannya.
4. Kirim satu kode untuk satu pembeli. Pembeli menukarkannya di **Akun saya → Akses premium**.

Paket latihan 1–10 dan Paket Acak gratis untuk pengguna yang login. Menu **Try Out SKD** berisi set soal eksklusif (paket 101 dst., premium) yang hanya bisa dibaca akun premium; jumlah set yang ditampilkan terkunci diatur lewat `TO_COUNT` di `assets/config.js`. Admin juga bisa memberi/mencabut akses manual di tab Pengguna.

### 8. Pembayaran otomatis lynk.id (webhook)
1. Jalankan ulang `supabase/premium.sql` (menambah tabel pesanan lynk).
2. Supabase → Edge Functions → buat fungsi `lynk-webhook`, tempel isi `supabase/functions/lynk-webhook/index.ts`, **matikan Verify JWT**, lalu deploy.
3. Salin URL fungsi (`https://<project>.supabase.co/functions/v1/lynk-webhook`) ke dashboard lynk.id (pengaturan integrasi/webhook), simpan, lalu salin **Merchant Key** yang muncul.
4. Supabase → Edge Functions → Secrets: tambahkan `LYNK_MERCHANT_KEY` = merchant key tadi.
5. Judul produk di lynk.id harus mengandung kata "Premium" (atau atur `LYNK_PRODUCT_KEYWORD`).
Pembeli yang memakai email sama dengan akun web langsung mendapat premium 1 tahun. Pantau di Admin → Pembelian lynk.id.

## Struktur file

```
index.html                 Halaman aplikasi (semua tampilan)
assets/style.css           Tampilan (responsif, mode terang/gelap)
assets/config.js           Pengaturan Supabase  ← isi di sini
assets/data-skd.js         Bank 110 soal SKD
assets/data-psikotes.js    Soal kognitif, butir DISC, stimulus Wartegg
assets/fig.js              Pembuat gambar soal figural
assets/core.js             Login, data, router, beranda, riwayat, akun
assets/exam.js             Mesin ujian, penilaian, halaman hasil, AI
assets/psikotes.js         Kraepelin, DISC, tes menggambar
assets/admin.js            Panel admin
supabase/schema.sql        Tabel, keamanan (RLS), fungsi admin
supabase/functions/ai-feedback/index.ts   Fungsi AI (Gemini)
```

## Catatan keamanan
- Kunci jawaban soal bawaan ada di file JavaScript yang bisa dibaca siapa pun. Ini wajar untuk web latihan, tetapi jangan dipakai untuk ujian resmi.
- Peran admin dan status blokir hanya bisa diubah lewat fungsi database yang memeriksa hak admin.
- Kuota AI dibatasi per pengguna per hari agar biaya dan kuota Gemini terkendali.
