/* Panduan SKD, Roadmap belajar (progres otomatis), dan isi dasbor beranda */
window.GUIDE = (() => {
const { $, esc, S, API, local, fmtDate } = APP;
const uid = () => (S.user ? S.user.id : 'tamu');
const readSet = () => new Set(local.get('materiRead:' + uid(), []));
const flags = () => local.get('roadFlags:' + uid(), {});
const setFlag = (k, v) => { const f = flags(); f[k] = v; local.set('roadFlags:' + uid(), f); };
let ATT = null;
async function attempts() { try { ATT = await API.myAttempts(); } catch (e) { ATT = ATT || []; } return ATT; }

/* ---------- ROADMAP ---------- */
const cnt = (sec, r) => window.MATERI[sec].topik.filter(t => r.has(sec + '-' + t.id)).length;
const NT = (sec) => window.MATERI[sec].topik.length;
const NALL = () => NT('TWK') + NT('TIU') + NT('TKP');
/* hitung mundur ke SKD (tanggal di config.js) */
function countdown() {
  const C = window.APP_CONFIG || {}; if (!C.SKD_START) return '';
  const day = 864e5, now = new Date(); now.setHours(0, 0, 0, 0);
  const a = new Date(C.SKD_START + 'T00:00:00'), b = new Date((C.SKD_END || C.SKD_START) + 'T00:00:00');
  const fmt = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const rng = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()}–${fmt(b)}` : `${fmt(a)} – ${fmt(b)}`;
  const left = Math.round((a - now) / day);
  if (left > 0) return { left, weeks: Math.ceil(left / 7), text: `SKD CPNS dimulai ${rng}: <b>${left} hari lagi</b> (±${Math.ceil(left / 7)} minggu). Jadwal tes tiap peserta diumumkan BKN.` };
  if (now <= b) return { left: 0, weeks: 0, text: `SKD CPNS sedang berlangsung (${rng}). Tetap kerjakan simulasi ringan dan jaga kondisi.` };
  return { left: -1, weeks: 0, text: `SKD CPNS periode ${rng} sudah selesai. Pantau pengumuman hasil di sscasn.bkn.go.id.` };
}
const STEPS = [
  { fase: 'Fase 1 · Kenali tes', w: 'Minggu 1', id: 'kenal', t: 'Pahami apa itu SKD', d: 'Baca panduan: isi tes, cara penilaian, ambang batas, dan tips mengerjakan.', href: 'panduan', go: 'Baca panduan', p: (c) => c.f.guide ? [1, 1] : [0, 1] },
  { fase: 'Fase 1 · Kenali tes', w: 'Minggu 1', id: 'awal', t: 'Ukur kemampuan awal', d: 'Kerjakan satu simulasi lengkap Paket 1 apa adanya untuk mengetahui posisi Anda sekarang.', href: 'latihan', go: 'Mulai simulasi', p: (c) => [Math.min(1, c.all.length), 1] },
  { fase: 'Fase 2 · Kuasai dasar', w: 'Minggu 1–3', id: 'twk', t: 'Pelajari materi TWK', d: `Selesaikan ${NT('TWK')} topik: Pancasila, UUD 1945, NKRI, sejarah, sampai bahasa negara.`, href: 'materi-TWK', go: 'Buka materi TWK', p: (c) => [cnt('TWK', c.r), NT('TWK')] },
  { fase: 'Fase 2 · Kuasai dasar', w: 'Minggu 1–3', id: 'tiu', t: 'Pelajari materi TIU', d: `Selesaikan ${NT('TIU')} topik, termasuk dua materi baru SKD 2026/2027: penalaran induktif dan penalaran matriks.`, href: 'materi-TIU', go: 'Buka materi TIU', p: (c) => [cnt('TIU', c.r), NT('TIU')] },
  { fase: 'Fase 2 · Kuasai dasar', w: 'Minggu 1–3', id: 'tkp', t: 'Pahami pola jawaban TKP', d: `Selesaikan ${NT('TKP')} topik, mulai dari cara menjawab TKP dan enam aspek yang dinilai.`, href: 'materi-TKP', go: 'Buka materi TKP', p: (c) => [cnt('TKP', c.r), NT('TKP')] },
  { fase: 'Fase 3 · Latihan terarah', w: 'Minggu 3–4', id: 'topik', t: 'Latihan per topik', d: 'Kerjakan minimal 10 latihan topik. Wajibkan latihan penalaran induktif dan penalaran matriks, lalu utamakan topik yang nilainya masih di bawah 60%.', href: 'materi', go: 'Pilih topik', p: (c) => [Math.min(10, c.att.filter(a => a.kind === 'TOPIK').length), 10] },
  { fase: 'Fase 3 · Latihan terarah', w: 'Minggu 3–4', id: 'subtes', t: 'Latihan per subtes', d: 'Kerjakan TWK, TIU, dan TKP masing-masing minimal sekali dengan timer.', href: 'latihan', go: 'Latihan subtes', p: (c) => [['SKD-TWK', 'SKD-TIU', 'SKD-TKP'].filter(k => c.att.some(a => a.kind === k)).length, 3] },
  { fase: 'Fase 4 · Simulasi', w: 'Minggu 5–6', id: 'simulasi', t: 'Simulasi rutin', d: 'Selesaikan 4 simulasi lengkap (misalnya Paket 1, 2, 3, dan Acak). Baca pembahasan setiap selesai.', href: 'latihan', go: 'Simulasi', p: (c) => [Math.min(4, c.all.length), 4] },
  { fase: 'Fase 4 · Simulasi', w: 'Minggu 5–6', id: 'lolos', t: 'Lolos ambang batas', d: 'Capai nilai TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166 dalam satu simulasi lengkap. Targetkan total di atas 400 agar aman di peringkat.', href: 'latihan', go: 'Coba lagi', p: (c) => [c.all.some(a => a.passed) ? 1 : 0, 1] },
  { fase: 'Fase 5 · Menjelang hari H', w: 'Minggu 7', id: 'hariH', t: 'Siapkan hari H', d: 'Cek jadwal dan lokasi tes Anda di SSCASN, pelajari tips hari H, kerjakan satu simulasi Paket Acak H-3, lalu istirahat cukup sehari sebelum tes.', href: 'panduan', go: 'Lihat tips hari H', manual: 1, p: (c) => c.f.hariH ? [1, 1] : [0, 1] }
];
function ctx() { const att = ATT || []; return { r: readSet(), f: flags(), att, all: att.filter(a => a.kind === 'SKD-ALL') }; }
function progress() { const c = ctx(); return STEPS.map(s => { const [n, m] = s.p(c); return { ...s, n, m, done: n >= m }; }); }

async function road() {
  await attempts();
  const P = progress(), done = P.filter(s => s.done).length, pct = Math.round(done / P.length * 100);
  let fase = '';
  const cd = countdown();
  $('roadBody').innerHTML = `<section class="hero"><div><h1>Roadmap <b>belajar</b></h1><p>Rencana 7 minggu dari mengenal tes sampai siap ujian. Progres terisi otomatis dari materi yang Anda pelajari dan tes yang Anda kerjakan.</p>${cd ? `<p class="cdown">${cd.text}${cd.left > 0 && cd.weeks < 7 ? ' Waktu Anda kurang dari 7 minggu, jadi padatkan: kerjakan Fase 2 dan 3 bersamaan, dan mulai simulasi lengkap sejak minggu pertama.' : ''}</p>` : ''}</div>
    <div class="facts"><div><b>${pct}%</b>selesai</div><div><b>${done}/${P.length}</b>langkah</div></div></section>
    <ol class="road">${P.map((s, i) => { const h = s.fase !== fase ? `<li class="fase"><span>${esc(s.fase)}</span><small>${esc(s.w)}</small></li>` : ''; fase = s.fase; return h + `<li class="step${s.done ? ' done' : ''}">
      <span class="dot">${s.done ? '✓' : i + 1}</span>
      <div class="body"><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p>
        <div class="pbar"><i style="width:${s.n / s.m * 100}%"></i></div><small class="mute">${s.n} dari ${s.m}</small></div>
      <div class="act"><a class="btn sm${s.done ? '' : ' pri'}" href="#${s.href}">${esc(s.go)}</a>${s.manual ? `<button type="button" class="btn sm" data-flag="${s.id}">${s.done ? 'Batalkan' : 'Tandai selesai'}</button>` : ''}</div></li>`; }).join('')}</ol>`;
  $('roadBody').querySelectorAll('[data-flag]').forEach(b => b.onclick = () => { setFlag(b.dataset.flag, !flags()[b.dataset.flag]); road(); });
}

/* ---------- DASBOR ---------- */
async function home() {
  await attempts();
  const P = progress(), next = P.find(s => !s.done), done = P.filter(s => s.done).length, r = readSet(), att = ATT || [];
  const all = att.filter(a => a.kind === 'SKD-ALL'), best = all.reduce((m, a) => Math.max(m, +a.score || 0), 0);
  $('nextStep').innerHTML = next ? `<div class="nx"><small class="mute">Langkah berikutnya · ${esc(next.w)}</small><h2>${esc(next.t)}</h2><p class="mute">${esc(next.d)}</p></div>
    <div class="nxr"><div class="ring" style="--p:${done / P.length * 100}"><b>${done}/${P.length}</b></div><a class="btn pri" href="#${next.href}">${esc(next.go)}</a><a class="small" href="#roadmap">Lihat roadmap</a></div>`
    : `<div class="nx"><h2>Semua langkah roadmap selesai</h2><p class="mute">Pertahankan dengan simulasi Paket Acak secara rutin.</p></div><div class="nxr"><a class="btn pri" href="#latihan">Simulasi lagi</a></div>`;
  const last = att[0];
  $('homeStats').innerHTML = `<div class="stats">
    <div class="stat"><b>${r.size}<small>/${NALL()}</small></b><span>topik dipelajari</span></div>
    <div class="stat"><b>${att.length}</b><span>tes dikerjakan</span></div>
    <div class="stat"><b>${best || '–'}${best ? '<small>/550</small>' : ''}</b><span>nilai SKD terbaik</span></div>
    <div class="stat"><b>${all.filter(a => a.passed).length}</b><span>simulasi lolos ambang batas</span></div></div>
    ${last ? `<p class="small mute" style="margin-top:10px">Terakhir: ${esc(last.title || last.kind)} · ${esc(fmtDate(last.created_at))}</p>` : ''}`;
  $('homeNote').innerHTML = ANALISIS.noteHTML();
  $('homeBook').innerHTML = ANALISIS.bookHTML([]);
  homeRec(att);
}

/* rekomendasi: 3 materi terlemah dari tes SKD terakhir yang punya data per materi */
const REC_KINDS = ['TO', 'SKD-ALL', 'SKD-TWK', 'SKD-TIU', 'SKD-TKP'];
async function homeRec(att) {
  const box = $('homeRec'); box.classList.add('hide');
  const last = (att || []).find(a => REC_KINDS.includes(a.kind)); if (!last) return;
  let d = null; try { d = await API.attemptDetail(last.id); } catch (e) { return; }
  if (!d || !d.materi) return;
  const rs = ANALISIS.rows(d.materi), sk = r => r.sec === 'TKP' ? r.pt / r.n / 5 : r.ok / r.n;
  const w = rs.filter(r => ANALISIS.status(r.sec, r) !== 'kuat').sort((a, b) => sk(a) - sk(b) || b.n - a.n).slice(0, 3);
  if (!w.length) return;
  const tp = r => (window.MATERI[r.sec].topik || []).find(t => t.id !== 'dasar' && t.tags.includes(r.t));
  box.innerHTML = `<h2>Fokus belajar Anda</h2><p class="mute" style="margin-bottom:12px">Dari ${esc(d.title || 'tes terakhir')} (${esc(fmtDate(d.created_at))}). <a href="#analisis-${esc(d.id)}">Lihat analisis lengkap</a></p>
    <div class="cards">${w.map(r => { const t = tp(r); return `<div class="mode"><span class="tag">${r.sec}</span><h3>${esc(r.sec === 'TKP' && r.t === 'TIK' ? 'Adaptasi terhadap TIK' : r.t)}</h3><p>${r.sec === 'TKP' ? 'Rata-rata ' + (r.pt / r.n).toFixed(1).replace('.', ',') + ' poin dari 5' : r.ok + ' dari ' + r.n + ' soal benar'}</p>
      ${t ? `<div class="row" style="margin-top:auto;gap:8px"><a class="btn sm" href="#materi-${r.sec}-${t.id}">Materi</a><button type="button" class="btn sm pri" data-rec="${r.sec}|${t.id}">Latihan 10 soal</button></div>` : ''}</div>`; }).join('')}</div>`;
  box.classList.remove('hide');
  box.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => { const [sec, id] = b.dataset.rec.split('|'), t = window.MATERI[sec].topik.find(x => x.id === id); if (t) EXAM.startTopic(sec, t.tags, t.judul); });
}

/* ---------- PANDUAN SKD ---------- */
function guide() {
  setFlag('guide', true);
  const cd = countdown();
  $('guideBody').innerHTML = `<section class="hero"><div><h1>Panduan <b>SKD</b></h1><p>Semua yang perlu Anda ketahui sebelum mulai belajar: apa itu SKD, isinya, bagaimana dinilai, dan cara mengerjakannya dengan cerdas.</p></div></section>
  <nav class="toc" aria-label="Isi panduan"><a href="#g-baru">Yang baru 2026/2027</a><a href="#g-apa">Apa itu SKD</a><a href="#g-isi">Isi tes</a><a href="#g-nilai">Penilaian</a><a href="#g-alur">Setelah SKD</a><a href="#g-guna">Kegunaan</a><a href="#g-tips">Tips &amp; trik</a><a href="#g-hari">Hari H</a></nav>
  <article class="prose card">
    <h2 id="g-baru">Yang baru di SKD CPNS 2026/2027</h2>
    ${cd ? `<p class="cdown">${cd.text}</p>` : ''}
    <p>Seleksi yang sering disebut "CPNS 2027" adalah seleksi CPNS <b>Tahun Anggaran 2026</b>: pendaftaran dibuka akhir 2026 dan ujiannya berlangsung pada 2027. Aturannya ada di <b>KepmenPANRB Nomor 674 Tahun 2026</b>.</p>
    <table><thead><tr><th>Bagian</th><th>Sebelumnya</th><th>SKD 2026/2027</th></tr></thead><tbody>
      <tr><td>TIU verbal</td><td>Analogi, silogisme, analitis</td><td><b>Penalaran induktif</b>, silogisme, analitis</td></tr>
      <tr><td>TIU figural</td><td>Analogi, ketidaksamaan, serial</td><td>Serial, analogi, <b>penalaran matriks</b></td></tr>
      <tr><td>TKP</td><td>Teknologi informasi dan komunikasi</td><td><b>Adaptasi terhadap perkembangan</b> teknologi informasi dan komunikasi</td></tr>
      <tr><td>Jumlah soal, waktu, ambang batas</td><td colspan="2">Tetap: 110 soal, 100 menit, ambang batas formasi umum TWK 65, TIU 80, TKP 166</td></tr>
    </tbody></table>
    <p>Materi dan soal latihan di web ini diperbarui mengikuti kisi-kisi terbaru. Pelajari dua materi baru di <a href="#materi-TIU-induktif">Penalaran Induktif</a> dan <a href="#materi-TIU-matriks">Penalaran Matriks</a>.</p>

    <h2 id="g-apa">Apa itu SKD?</h2>
    <p><b>Seleksi Kompetensi Dasar (SKD)</b> adalah tahap ujian tertulis dalam seleksi CPNS yang diselenggarakan Badan Kepegawaian Negara (BKN) dengan sistem <b>CAT (Computer Assisted Test)</b>. Peserta mengerjakan soal di komputer, dan nilainya langsung keluar begitu tes selesai, sehingga hasilnya transparan dan tidak bisa direkayasa.</p>
    <p>SKD menilai apakah kompetensi dasar seorang pelamar sudah sesuai dengan standar yang dibutuhkan untuk menjadi Aparatur Sipil Negara: wawasan kebangsaan, kemampuan berpikir, dan karakter kerja.</p>

    <h2 id="g-isi">Isi tes</h2>
    <p>SKD terdiri dari <b>110 soal</b> yang dikerjakan dalam <b>100 menit</b>, atau rata-rata sekitar 54 detik per soal. Pelamar tunanetra pada formasi disabilitas mendapat waktu 130 menit.</p>
    <table><thead><tr><th>Subtes</th><th>Soal</th><th>Yang diukur</th></tr></thead><tbody>
      <tr><td><b>TWK</b><br><small>Tes Wawasan Kebangsaan</small></td><td>30</td><td>Nasionalisme, integritas, bela negara, pilar negara (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika), dan bahasa negara.</td></tr>
      <tr><td><b>TIU</b><br><small>Tes Intelegensia Umum</small></td><td>35</td><td>Kemampuan verbal (silogisme, <b>penalaran induktif</b>, analitis), numerik (berhitung, deret angka, perbandingan kuantitatif, soal cerita), dan figural (serial, analogi, <b>penalaran matriks</b>).</td></tr>
      <tr><td><b>TKP</b><br><small>Tes Karakteristik Pribadi</small></td><td>45</td><td>Pelayanan publik, jejaring kerja, sosial budaya, adaptasi terhadap perkembangan teknologi informasi dan komunikasi (TIK), profesionalisme, dan anti radikalisme.</td></tr>
    </tbody></table>

    <h2 id="g-nilai">Cara penilaian dan ambang batas</h2>
    <table><thead><tr><th>Subtes</th><th>Nilai per soal</th><th>Maksimal</th><th>Ambang batas*</th></tr></thead><tbody>
      <tr><td>TWK</td><td>Benar 5, salah atau kosong 0</td><td>150</td><td><b>65</b> (minimal 13 benar)</td></tr>
      <tr><td>TIU</td><td>Benar 5, salah atau kosong 0</td><td>175</td><td><b>80</b> (minimal 16 benar)</td></tr>
      <tr><td>TKP</td><td>Setiap pilihan bernilai 1–5</td><td>225</td><td><b>166</b> (rata-rata ±3,7)</td></tr>
      <tr><td><b>Total</b></td><td></td><td><b>550</b></td><td></td></tr>
    </tbody></table>
    <p class="small mute">*Ambang batas formasi umum menurut KepmenPANRB Nomor 674 Tahun 2026.</p>
    <p>Untuk formasi umum, ketiga ambang batas harus terpenuhi <b>sekaligus</b>. Nilai total tinggi tidak bisa menutup subtes yang di bawah ambang batas.</p>
    <h3>Ambang batas formasi khusus</h3>
    <table><thead><tr><th>Jenis kebutuhan</th><th>Ambang batas</th></tr></thead><tbody>
      <tr><td>Formasi umum</td><td>TWK ≥ 65, TIU ≥ 80, TKP ≥ 166</td></tr>
      <tr><td>Lulusan cumlaude dan diaspora</td><td>Total SKD ≥ 311 dan TIU ≥ 85</td></tr>
      <tr><td>Penyandang disabilitas, putra/putri Papua</td><td>Total SKD ≥ 286 dan TIU ≥ 60</td></tr>
      <tr><td>Olahragawan berprestasi</td><td>Nilai terendah di antara pelamar kategori tersebut</td></tr>
    </tbody></table>
    <h3>Memakai nilai SKD 2024</h3>
    <p>Pelamar boleh memakai nilai SKD 2024 tanpa ujian ulang jika: (1) mendaftar dengan NIK yang sama seperti tahun 2024, (2) melamar pada jenjang pendidikan yang sama, (3) nilainya memenuhi ambang batas 2026 untuk jenis kebutuhan yang dilamar, dan (4) lolos seleksi administrasi 2026. Pelamar yang memilih nilai 2024 <b>tidak boleh</b> ikut SKD 2026.</p>

    <h2 id="g-alur">Setelah SKD</h2>
    <ol><li><b>Pendaftaran</b> di portal SSCASN dan seleksi administrasi.</li><li><b>SKD</b> dengan sistem CAT.</li><li><b>Pemeringkatan.</b> Peserta yang memenuhi ambang batas diurutkan berdasarkan nilai SKD. Yang berhak ikut SKB paling banyak <b>3 kali jumlah kebutuhan jabatan</b>, jadi lolos ambang batas saja belum tentu lanjut.</li><li><b>SKB</b> (Seleksi Kompetensi Bidang) sesuai jabatan yang dilamar: 100 soal (atau 80 soal jika didominasi hitungan) dalam 90 menit, jawaban benar bernilai 5.</li><li><b>Nilai akhir</b> adalah gabungan SKD dan SKB. Pada seleksi terakhir bobotnya SKD 40% dan SKB 60%.</li></ol>

    <h2 id="g-guna">Kegunaan SKD</h2>
    <ul><li><b>Gerbang utama CPNS:</b> tanpa lolos SKD, peserta tidak bisa ikut SKB.</li><li><b>Penentu peringkat:</b> nilai SKD menentukan siapa yang masuk kuota SKB dan ikut menentukan nilai akhir.</li><li><b>Dipakai juga di sekolah kedinasan</b> (seperti IPDN, STAN, STIS) dengan ambang batas tersendiri.</li><li><b>Bekal kerja:</b> materi TWK dan TKP adalah nilai dan sikap yang dipakai sehari-hari sebagai ASN.</li></ul>

    <h2 id="g-tips">Tips &amp; trik mengerjakan</h2>
    <h3>Strategi umum</h3>
    <ul><li><b>Jawab semua soal.</b> Tidak ada nilai minus, jadi soal kosong hanya membuang peluang.</li><li><b>Atur waktu.</b> Batasi sekitar 1 menit per soal. Jika buntu, tandai <b>ragu-ragu</b> dan lanjut.</li><li><b>Kerjakan yang mudah dulu.</b> Anda bebas berpindah nomor. Banyak peserta memulai dari TKP atau TWK yang lebih cepat, lalu memakai sisa waktu untuk TIU.</li><li><b>Amankan ambang batas tiap subtes</b>, bukan hanya total nilai.</li><li><b>Sisakan 5–10 menit</b> untuk memeriksa soal bertanda ragu-ragu dan memastikan tidak ada yang kosong.</li></ul>
    <h3>TWK</h3>
    <ul><li>Hafalkan pasal-pasal kunci, tanggal sejarah, dan lambang sila. Lihat materi TWK.</li><li>Untuk soal kasus, pilih sikap yang sesuai Pancasila dan aturan, bukan yang paling menguntungkan diri sendiri.</li></ul>
    <h3>TIU</h3>
    <ul><li>Jangan terpaku pada satu soal hitungan. Perkirakan jawaban, lalu eliminasi pilihan.</li><li>Gunakan kertas coretan untuk tabel logika analitis dan pola deret.</li><li><b>Penalaran induktif:</b> pilih kesimpulan yang paling mungkin benar dan cakupannya sesuai data. Coret pilihan yang terlalu pasti ("pasti", "selalu", "di mana pun").</li><li><b>Penalaran matriks:</b> uraikan gambar per atribut (bentuk, jumlah, isi, arah), cek aturannya per baris dan per kolom, lalu cocokkan jawaban dari dua arah.</li><li>Kuasai trik persen, pecahan, dan kuadrat agar berhitung lebih cepat.</li></ul>
    <h3>TKP</h3>
    <ul><li>Jawab sebagai ASN ideal: proaktif, solutif, sesuai aturan, dan mengutamakan kepentingan publik.</li><li>Hindari pilihan yang menolak, membiarkan, emosional, atau melempar tanggung jawab.</li><li>Targetkan rata-rata 4 poin per soal untuk hasil yang aman.</li></ul>

    <h2 id="g-hari">Persiapan hari H</h2>
    <ul><li>Cek lokasi tes dan perkiraan waktu tempuh sehari sebelumnya.</li><li>Siapkan dokumen yang diminta panitia, seperti kartu peserta dan KTP asli.</li><li>Tidur cukup, sarapan, dan hindari belajar berat di malam sebelum tes.</li><li>Datang lebih awal agar tidak terburu-buru.</li><li>Saat tes, baca setiap soal sampai selesai. Kata "kecuali", "tidak", dan "paling tepat" sering menentukan jawaban.</li></ul>
    <p class="small mute">Jadwal SKD CPNS TA 2026: 2–21 Februari 2027; hasil akhir diumumkan 15–20 April 2027. Jadwal dapat diperbarui, jadi selalu pantau bkn.go.id, menpan.go.id, dan sscasn.bkn.go.id.</p>
  </article>
  <section class="mact card"><div><h3>Siap mulai?</h3><p class="mute">Ikuti roadmap belajar 7 minggu yang progresnya terisi otomatis.</p></div><div class="row"><a class="btn pri" href="#roadmap">Buka roadmap</a><a class="btn" href="#materi">Mulai dari materi</a></div></section>`;
  $('guideBody').querySelector('.toc').onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
}
return { guide, road, home, countdown };
})();
