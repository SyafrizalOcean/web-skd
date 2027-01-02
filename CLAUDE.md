# CLAUDE.md — HidayatBelajar SKD

Web latihan SKD CPNS (gratis + premium) milik Syafrizal Hidayat, S.Si (HidayatBelajar).
Produksi: https://hidayatbelajar.online/ (GitHub Pages dari branch `main`, domain via `CNAME`).
Rangkuman bisnis, riwayat keputusan, dan buku PDF ada di Project claude.ai "Digital Marketing",
dokumen "Rangkuman Proyek HidayatBelajar SKD". File ini fokus ke kode.

## Aturan kerja (WAJIB)
- **Commit/push hanya jika pemilik memintanya** (biasanya mengetik "push" setelah mengecek).
- Anon key Supabase di `assets/config.js` boleh dipakai. **Jangan pernah meminta atau menerima
  service_role key, secret key, API key Gemini, atau Merchant Key lynk.id.**
- **Repo ini publik. Soal premium (Try Out, paket 3–10) TIDAK boleh masuk repo.** Soal premium hanya
  di Supabase; perubahan dikirim ke pemilik sebagai file `.sql` (insert/update `on conflict`) yang ia
  jalankan sendiri di SQL Editor.
- Setiap selesai sesi kerja, perbarui bagian "Status & riwayat" di bawah.

## Teknologi
- SPA vanilla JS, **tanpa framework dan tanpa build**. Semua view ada di `index.html`; rute memakai hash.
- Backend: Supabase project `qzqgqizchxtzsihdtkii` (Auth, Postgres + RLS, fungsi `security definer`,
  Edge Functions Deno). Supabase JS v2 dimuat dari CDN jsdelivr.
- Urutan `<script>` di index.html: config → fig → data-skd → data-skd2 → gen → data-materi → data-materi-dalam →
  data-psikotes → core → exam → analisis → psikotes → admin → materi → materi-pdf → guide. Variabel global
  dipakai lintas file, jadi urutan ini penting.

## Peta file
| File | Isi |
|---|---|
| `index.html` | Semua view (vAuth + halaman depan `#land`, vHome, vLatihan, vPsi, vGuide, vRoad, vExam, vResult, vKra, vDisc, vDraw, vMateri, vHist, vTO, vAcc, vAdmin, vAnal). Skrip kecil di `<head>` menerapkan tema sebelum CSS |
| `assets/config.js` | `APP_CONFIG`: SUPABASE_URL/ANON_KEY, SITE_URL, SHOP_URL, PRICE, DURATION, TO_COUNT, SKD_START/END, BOOK_URL, NOTE_URL |
| `assets/core.js` | State `S`, `API` (Supabase), `VIEWS`, `show()`, `PAGES` + `route()`, `THEME`, `paintLanding()`, `premBox`, `paintTO`, riwayat, `ANA_KINDS` |
| `assets/exam.js` | Mesin ujian: paket, Try Out (`toQs`, `startTO`), mode berpengawasan (`PROC`), `startSKD(sec, learn, shuf, paket, proctor)`, halaman hasil. `AI_KINDS = ['DRAW']` |
| `assets/analisis.js` | `ANALISIS`: analisis per materi, `openAttempt`, contoh fiktif (`SAMPLE`), posisi nilai (`rank`), kartu e-book |
| `assets/guide.js` | `GUIDE`: Panduan, Roadmap, beranda, `countdown()`, `homeRec` |
| `assets/admin.js` | Panel admin: Pengguna, Kode akses, Pembelian lynk.id |
| `assets/gen.js`, `fig.js` | Generator soal TIU ber-seed dan gambar SVG (`F.glyph`, `F.matrix`, …). **Dua versi:** `GROUPS` (v1, JANGAN diubah: dipakai Try Out & membuka ulang soal lama) dan `GROUPS2` (v2, tipe kisi-kisi 2026: pola tabel, matriks bilangan, pasangan setara, taksiran, bentuk setara, PK tiga data, kecukupan data, membaca tabel, campuran, papasan). `paketTIU` (v2, seed + 700.000), `paketTIU1` (lama), `paket1`, `acak` (seed ≥ 2e9) |
| `assets/data-skd.js`, `data-skd2.js` | Soal gratis Paket 1–2 + contoh `p: 0` |
| `assets/data-materi.js`, `materi.js` | 24 topik materi (TWK 9, TIU 8, TKP 7) |
| `assets/materi-pdf.js` | `MATPDF.topic(btn, sec, tid)` / `MATPDF.section(btn, sec)`: unduh materi per topik atau modul satu bagian (sampul + daftar isi). Halaman A4 disusun sebagai HTML (kelas `mp-*`, gaya di dalam file, selalu terang), dipecah per blok (tabel/daftar dipotong per baris, judul menempel ke blok berikutnya), difoto html2canvas (`onclone` memindah panggung ke layar) lalu jsPDF; pilihan contoh soal diacak tetap per id; tautan CTA bisa diklik |
| `assets/data-materi-dalam.js` | `MATERI_DALAM['TWK-uud']` dst.: bagian "Pendalaman materi (HOTS)" per topik, dirender `dalam()` di materi.js |
| `assets/data-psikotes.js`, `psikotes.js` | Psikotes: kognitif, Kraepelin, DISC, menggambar |
| `assets/style.css` | Tema navy-emas, `light-dark()`, `:root[data-theme=…]` |
| `supabase/schema.sql`, `premium.sql` | Skema dasar + premium (idempoten, aman dijalankan ulang) |
| `supabase/functions/ai-feedback` | Analisis AI tes menggambar (Gemini) |
| `supabase/functions/lynk-webhook` | Webhook pembayaran lynk.id (Verify JWT OFF) |
| `assets/formasi.js` | `FORMASI`: halaman Formasi CPNS (#formasi, vFormasi), membaca `data/formasi/*.json` |
| `scripts/formasi-sync.mjs` + `.github/workflows/formasi.yml` | Sinkron formasi dari API SSCASN (`api-rekrutmen.bkn.go.id/portal/api/event` dan `/spf/<event_id>`) tiap 6 jam via GitHub Actions; commit hanya jika data berubah |
| `README.md` | Panduan setup untuk pemilik |

## Jebakan yang sudah pernah terjadi
- **View baru wajib didaftarkan di `VIEWS` (core.js) dan, bila punya rute, di `PAGES`**. Kalau tidak, view tetap tersembunyi.
- Halaman login ditampilkan lewat `show('vAuth')` langsung, bukan `route()`. Isi yang bergantung pada halaman login harus dipicu dari `show()` (contoh: `paintLanding()`).
- Id elemen bisa kembar di dua view (mis. `#anTrend` di vResult dan vAnal). Selalu cari elemen di dalam kontainernya.
- Bank soal dimuat bertahap dengan `.range()` (batas 1.000 baris Supabase).
- Opsi soal diacak saat tampil, jadi **pembahasan tidak boleh menyebut huruf opsi**.
- **Jangan pakai nama kelas/id berawalan `ad-`, `ads`, `advert`, `banner`, `sponsor`.** Pemblokir iklan (uBlock/AdBlock) menyembunyikannya: dialog Detail admin dulu kosong di laptop pemilik karena `.ad-card`/`.ad-body` (kini `hd-…`).
- Soal gambar selalu di atas kartu putih (juga di tema gelap) agar istilah hitam/kosong/berarsir tetap benar.

## Basis data (ringkas)
- Tabel: `profiles`, `questions` (id, bank, k, t, q, o, a, s, e, paket, premium, active), `attempts` (kind + `detail` jsonb), `ai_logs`, `entitlements`, `vouchers`, `voucher_tries`, `lynk_orders`, `lynk_logs`.
- Paket: 1–2 di repo; 3–10 gratis di DB (`premium=false`); 101–110 = Try Out 1–10 (`premium=true`, hanya terbaca premium/admin lewat RLS).
- `attempts.detail` SKD/TO: `paket`, `subtes`, `per_materi` (format lama), `materi` {"TWK · Pancasila": {n, ok, pt}}, `pelanggaran`, `jawaban`.
- Ranking TO: kolom `profiles.rank_mode` ('inisial'|'nama'|'alias'|'anonim') + `rank_alias`; trigger `attempts_verify_to` menghitung ulang skor TO dari `jawaban` (item `gen-` = bonus TIU dibatasi 7×5); `to_leaderboard(p_limit)` = nilai terbaik per peserta lintas TO 1–10.
- Fungsi penting: `has_premium()`, `redeem_voucher`, `claim_lynk_orders()`, `admin_*`, `skd_percentile(p_kind, p_paket, p_score)`.
- Peserta hanya boleh update kolom `ai_feedback` di attempts miliknya.

## Aturan menulis soal
- `t` = topik; PG memakai `a` (indeks kunci); TKP memakai `s` (skor 1–5 per opsi, permutasi).
- Kunci jangan cenderung opsi terpanjang; opsi skor 5 TKP jangan paling panjang; skor 4 tetap sikap baik.
- Kunci silogisme/analitis/hitungan dicek dengan kode sebelum dikirim.
- Ikuti kisi-kisi SKD 2026/2027 (KepmenPANRB 674/2026): TIU verbal = silogisme, penalaran induktif, analitis; figural = serial, analogi gambar, penalaran matriks. Analogi/sinonim/antonim/klasifikasi verbal dan ketidaksamaan gambar **sudah dihapus**. 110 soal, 100 menit, ambang 65/80/166.

## Uji lokal
1. Salin repo ke folder lain, kosongkan `SUPABASE_URL` di config.js → **mode demo** (tanpa login, riwayat di localStorage).
2. `python3 -m http.server` lalu uji dengan Playwright.
3. Fitur yang butuh DB asli (posisi nilai, akses premium via RLS) dicek pemilik setelah push.

## Status & riwayat
- Terakhir diperbarui: 2 Jan 2027.
- **2 Jan 2027 — kartu Catatan Kilat** (`noteHTML` di analisis.js, `#landNote` dan `#homeNote`): gratis, bayar seikhlasnya, menuju `NOTE_URL` (lynk.id). Sampul `assets/brand/catatan-kilat-skd.jpg`.
- **26 Des 2026 — kartu e-book** (`bookHTML`): angka edisi HOTS (664 halaman, 2.150+ soal) dan sampul baru `assets/brand/buku-skd-hots.jpg` (nama file baru supaya tidak kena cache).
- **26 Des 2026 — detail admin jadi halaman penuh:** tombol Detail kini membuka rute `#admin-hasil-<id>` (`#admDet` di vAdmin, `openDetail`/`renderDetail` di admin.js), susunannya sama dengan riwayat peserta (`ANALISIS.adminView`: nilai per subtes, analisis, posisi nilai, perkembangan antar-TO) lalu jawaban per soal. Nama peserta selalu tampil. Dialog `#admDlg` dan `ANALISIS.adminHTML` dihapus. Kembali ke daftar mempertahankan pencarian dan posisi gulir.
- **16 Des 2026 — admin:** kartu ke-4 Ringkasan kini `simCard()` (nilai tertinggi simulasi SKD lengkap + bar terhadap total ambang 311 + "x dari n lolos"), bukan persentase lolos yang sering 0%. Detail "Latihan materi" (kind `TOPIK`) dulu hampir kosong karena tidak menyimpan jawaban: kini `finishTopic` menyimpan `detail.jawaban` + `detail.soal` (isi soal generator, karena diacak tanpa seed); admin membaca `det.soal`. TOPIK lama menampilkan catatan. **Unduh PDF materi:** tombol "Unduh PDF" di tiap topik dan "Unduh modul X lengkap (PDF)" di daftar topik (`assets/materi-pdf.js`). Ukuran: per topik ±0,8 MB, modul TWK 41 halaman ±9 MB. **pelamar.json** diperbarui ke rilis BKN 15 Des 2026 15.00 WIB (1.653.481 pelamar, 861.931 submit, 23 instansi; dicek silang metrotvnews + analitica.id). Data pelamar per jabatan/lokasi tidak ada di API maupun halaman detail SSCASN selama pendaftaran; cek lagi setelah pengumuman administrasi 5–8 Jan 2027. `openDetail` kini dibungkus try/catch dan token (klik cepat tidak saling menimpa). Lanjutan: Detail tidak tampil di laptop pemilik karena pemblokir iklan menyembunyikan kelas `ad-*`; semua kelas/id Detail diganti `hd-*`/`hdq`/`hdF`/`hdQ`.
- **11 Des 2026 (sesi 2) — TIU sesuai kisi-kisi 674/2026 + Formasi v2 (masukan tester Emir):**
  - TIU: 15 generator baru level HOTS (lihat `GROUPS2`), kunci dicek otomatis (3.000 sampel/tipe: opsi unik, satu kunci, taksiran = opsi terdekat, bentuk setara tepat satu). Paket 2–10 & Paket Acak & latihan topik memakai v2; Paket 1 mengganti 6 soal numerik lama (`P1_OUT` di exam.js) dengan `GEN.paket1`. Tabel di soal ditulis sebagai baris berawalan `|` dan dirender `APP.rich()` (core.js) — juga berlaku untuk soal DB yang di-escape. `.qtext` kini `<div>`.
  - Try Out: file `12 soal TIU kisi-kisi 2026 Try Out.sql` (di luar repo) menonaktifkan `toN-tiu-18,20,21,23,27,28` dan menambah `toN-tiu-29..34` (pola tabel, matriks bilangan, taksiran/setara, PK tiga data, kecukupan data, membaca tabel). Jumlah TIU TO tetap 28 tulisan + 7 gambar.
  - Materi Berhitung/Deret/Soal cerita ditambah bagian tipe baru.
  - Formasi: filter Pendidikan/Jabatan/Lokasi kini kotak pilihan dengan pencarian (`combo()`), saling menyesuaikan; Lokasi bisa pilih unit kerja atau "semua lokasi yang memuat …". Unduh PDF (jsPDF + autotable) dan JPG (html2canvas) dari CDN jsdelivr, dimuat saat diklik. Peta persaingan per instansi dari `data/formasi/pelamar.json` (manual, rilis BKN 8 Des 2026 09.30 WIB; nama instansi harus sama persis dengan data formasi; sinkron otomatis tidak menghapus file ini). Jadwal seleksi dari beranda SSCASN (`JADWAL` di formasi.js). Urutan "persaingan instansi paling longgar".
- **11 Des 2026 — Formasi CPNS (fitur gratis):** menu baru "Formasi CPNS" (label Baru) + kartu di halaman depan. Data SSCASN (±28.700 formasi, ±70 MB mentah, tanpa CORS sehingga tidak bisa diambil langsung dari browser) dipadatkan oleh `scripts/formasi-sync.mjs` menjadi kamus string + baris angka (`cols` di file), ringkasan di `data/formasi/index.json`. Filter: pendidikan (aturan cocok seperti SSCASN termasuk "SEMUA JURUSAN", singkatan S1/D3 dinormalisasi), jabatan, lokasi, instansi, jenis formasi, urutan. `CASN_DAFTAR_END` di config.js = batas pendaftaran (21 Des 2026). Uji lokal tanpa internet: `FORMASI_SRC=folder node scripts/formasi-sync.mjs out` (folder berisi event.json, spf-<id>.json).
- **11 Des 2026 — Detail hasil tes di admin:** tombol Detail (tab Hasil tes) membuka `#admDlg` (`openDetail` di admin.js): nilai per subtes, analisis per materi (`ANALISIS.adminHTML`, tanpa AI), lalu jawaban per soal (peta nomor berwarna, filter benar/salah/kosong/subtes, kunci + jawaban peserta + pembahasan). Soal generator TIU dibuat ulang dari seed di id (`genMap`: paket angka → `paketTIU(EXAM.SEED(p))`, TOn → seed 9000/9500+n·37, Paket Acak → seed di id). Paket Acak kini memakai seed angka (bukan `r`) supaya bisa dibuka ulang; tes lama dengan id `gen-…-r-…` tampil "isi tidak tersimpan". Daftar Hasil tes tidak lagi memuat kolom `detail` (diambil saat Detail diklik). Analisis AI tidak ditampilkan di Detail (keputusan pemilik).
- **10 Des 2026 — upgrade TO Premium (masukan tester Ajib):** 1.030 soal TO 1–10 ditulis ulang (HOTS; TWK lebih dalam; TIU sesuai kisi-kisi 2026/2027, kunci logika dicek kode; TKP skor 5 tidak pernah opsi terpanjang, posisi kunci seimbang). Dikirim sebagai `11 soal try out HOTS.sql` (di luar repo). Ranking TO: `10 ranking try out.sql` + UI di vTO (`#toRank`, `paintRank`) dan pengaturan nama di vAcc (`#f_rank`). Materi: tambah `data-materi-dalam.js` (pendalaman HOTS 24 topik), tip TKP soal "opsi panjang" diganti, tabel `.prose` dibungkus `.tw` agar bisa digeser di HP. Perbaikan: kolom pelanggaran di riwayat TO.
- SQL 10 dan 11 sudah dijalankan pemilik; kode di-push (6171be8). Lanjutan: peringkat juga tampil di halaman hasil TO (`#rRank` di vResult, `APP.paintRank(box, {compact, limit, score})`, dipanggil setelah `save()`). Akun admin tidak masuk peringkat (melihat pratinjau pesan). Pesan motivasi bervariasi per posisi: `rankMsg()` di core.js.
- `SITE_URL` sudah `https://hidayatbelajar.online/` (11 Des 2026); Supabase Auth → URL Configuration memuat domain baru.
- **Email Auth (11 Des 2026):** custom SMTP Brevo (`smtp-relay.brevo.com:587`, pengirim `HidayatBelajar <noreply@hidayatbelajar.online>`, domain terautentikasi DKIM + DMARC `p=none` di DNS Hostinger). Batas Supabase 100 email/jam; Brevo gratis 300/hari. Template HTML di `supabase/email/` (confirm-signup, reset-password) ditempel manual di Supabase → Emails → Templates. Penyebab error "Terlalu banyak percobaan" saat daftar sebelumnya: batas SMTP bawaan Supabase 2 email/jam; `errText` kini membedakan `email rate limit`.
- Ide berikutnya: peta persaingan per jabatan/lokasi (setelah SSCASN membuka angka pelamar per formasi, Jan 2027), statistik penjualan di admin, ekspor analisis PDF, pengingat belajar, testimoni, soal tulisan penalaran matriks, ranking per TO.
- Commit penting: b7e1244 halaman depan kosong diperbaiki · b1c8dc1 halaman depan + contoh analisis + posisi nilai · d1944d5 tema · ca9b8e4 analisis per materi · 9c4156f kisi-kisi 2026/2027 · 11eb00d webhook lynk.
