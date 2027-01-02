/* Analisis hasil SKD per materi: status tiap materi, prioritas belajar, jarak ke ambang batas,
   dan perkembangan antar-Try Out. Tanpa AI: semua dihitung dari jawaban peserta.
   Lengkap untuk Try Out dan akun premium; ringkas (3 materi terlemah) untuk paket gratis. */
window.ANALISIS = (() => {
const { esc, API, S } = APP;
const SEC = ['TWK', 'TIU', 'TKP'];
const NAMA = { TWK: 'Tes Wawasan Kebangsaan', TIU: 'Tes Intelegensia Umum', TKP: 'Tes Karakteristik Pribadi' };

/* materi (halaman Materi) untuk sebuah tag soal */
function topikOf(sec, t) {
  const tp = (window.MATERI[sec]?.topik || []).filter(x => x.id !== 'dasar');
  return tp.find(x => x.tags.includes(t)) || null;
}
const label = (sec, t) => sec === 'TKP' && t === 'TIK' ? 'Adaptasi terhadap TIK' : t;

/* status: TWK/TIU dari persen benar; TKP dari rata-rata poin (ambang 166/45 ≈ 3,7) */
function status(sec, x) {
  if (sec === 'TKP') { const r = x.pt / x.n; return r >= 4.2 ? 'kuat' : r >= 3.7 ? 'cukup' : 'lemah'; }
  const p = x.ok / x.n; return p >= 0.8 ? 'kuat' : p >= 0.6 ? 'cukup' : 'lemah';
}
const STAT = { kuat: 'Kuat', cukup: 'Cukup', lemah: 'Perlu diperkuat' };
const skor = (sec, x) => sec === 'TKP' ? x.pt / x.n / 5 : x.ok / x.n; // 0..1, untuk pengurutan & tren

/* ubah data mentah {"TWK · Pancasila": {n, ok, pt}} menjadi daftar baris */
function rows(materi) {
  return Object.entries(materi || {}).map(([k, x]) => { const [sec, t] = k.split(' · '); return { sec, t, ...x }; })
    .filter(r => SEC.includes(r.sec) && r.n > 0);
}

/* poin yang bisa direbut jika materi ini dikuasai; dilipatgandakan bila subtesnya belum lolos ambang */
function gain(r, out) {
  const g = r.sec === 'TKP' ? (5 * r.n - r.pt) * 0.6 : (r.n - r.ok) * 5;
  return g * (out[r.sec] && !out[r.sec].pass ? 2 : 1);
}

function gapHTML(out) {
  const ks = SEC.filter(k => out[k]);
  const tot = ks.reduce((s, k) => s + out[k].v, 0);
  const li = ks.map(k => {
    const x = out[k], d = x.v - x.pg;
    let msg;
    if (d >= 0) msg = `<b class="ok">Lolos</b>, lebih ${d} poin dari ambang ${x.pg}.` + (d < 10 ? ' Masih tipis, jadi tetap perlu dijaga.' : '');
    else if (k === 'TKP') msg = `<b class="bad">Kurang ${-d} poin</b> dari ambang ${x.pg}. Setara menaikkan ±${-d} jawaban satu tingkat (misalnya dari skor 3 ke 4).`;
    else msg = `<b class="bad">Kurang ${-d} poin</b> dari ambang ${x.pg}, artinya butuh <b>${Math.ceil(-d / 5)} jawaban benar lagi</b>.`;
    return `<li><span class="tg">${k}</span><div>${x.v} dari ${x.max} · ${msg}</div></li>`;
  }).join('');
  const full = ks.length === 3 && ks.every(k => out[k].n === { TWK: 30, TIU: 35, TKP: 45 }[k]);
  const aman = full ? `<p class="small mute">Total ${tot}/550. Lolos ambang batas belum menjamin lanjut ke SKB karena peserta diperingkat. Targetkan total <b>${tot >= 400 ? 'tetap di atas 400' : 'di atas 400 (kurang ' + (400 - tot) + ' poin lagi)'}</b> agar lebih aman.</p>` : '';
  return `<div class="an-box"><h3>Jarak ke ambang batas</h3><ul class="an-gap">${li}</ul>${aman}</div>`;
}

function tableHTML(rs, out, noAct) {
  return SEC.filter(k => rs.some(r => r.sec === k)).map(k => {
    const list = rs.filter(r => r.sec === k).sort((a, b) => skor(k, a) - skor(k, b));
    return `<div class="an-sec"><h3>${k} <small class="mute">${NAMA[k]}</small></h3>${list.map(r => {
      const st = status(k, r), tp = topikOf(k, r.t), pct = Math.round(skor(k, r) * 100);
      const nilai = k === 'TKP' ? `rata-rata ${(r.pt / r.n).toFixed(1).replace('.', ',')} poin · ${r.ok}/${r.n} jawaban terbaik` : `${r.ok} dari ${r.n} benar`;
      return `<div class="an-row ${st}"><div class="an-nm"><b>${esc(label(k, r.t))}</b><small>${nilai}</small></div>
        <div class="an-bar"><i style="width:${pct}%"></i></div><span class="an-st">${STAT[st]}</span>
        <div class="an-act">${tp && !noAct ? `<a class="btn sm" href="#materi-${k}-${tp.id}">Materi</a><button type="button" class="btn sm" data-lat="${k}|${tp.id}">Latihan</button>` : ''}</div></div>`;
    }).join('')}</div>`;
  }).join('');
}

function prioHTML(rs, out, max) {
  const lemah = rs.filter(r => status(r.sec, r) !== 'kuat').sort((a, b) => gain(b, out) - gain(a, out)).slice(0, max);
  if (!lemah.length) return `<div class="an-box"><h3>Prioritas belajar</h3><p>Semua materi sudah berstatus <b>Kuat</b>. Pertahankan dengan Try Out berikutnya dan perhatikan kecepatan mengerjakan.</p></div>`;
  return `<div class="an-box"><h3>Prioritas belajar</h3><p class="small mute">Diurutkan dari materi yang paling banyak menambah nilai jika dikuasai, terutama di subtes yang belum lolos ambang batas.</p><ol class="an-prio">${lemah.map(r => {
    const tp = topikOf(r.sec, r.t);
    const why = r.sec === 'TKP' ? `rata-rata ${(r.pt / r.n).toFixed(1).replace('.', ',')} poin dari 5. Latih memilih sikap yang proaktif, solutif, dan sesuai aturan.` : `${r.n - r.ok} dari ${r.n} soal belum tepat (potensi +${(r.n - r.ok) * 5} poin).`;
    return `<li><b>${r.sec} · ${esc(label(r.sec, r.t))}</b>: ${why}${tp ? ` <a href="#materi-${r.sec}-${tp.id}">Pelajari materinya</a>.` : ''}</li>`;
  }).join('')}</ol></div>`;
}

/* ---------- perkembangan antar-Try Out ---------- */
function histRows(h) {
  if (h.materi) return rows(h.materi);
  // data lama hanya menyimpan "benar/jumlah"; TKP lama tidak bisa dibandingkan
  return Object.entries(h.per_materi || {}).map(([k, v]) => { const [sec, t] = k.split(' · '), [ok, n] = String(v).split('/').map(Number); return { sec, t, ok, n, pt: 0 }; })
    .filter(r => r.sec !== 'TKP' && r.n > 0);
}
async function trend(el, cur) {
  el.innerHTML = '<p class="small mute">Memuat perkembangan Try Out…</p>';
  let h = [];
  if (cur.sample) h = SAMPLE.hist;
  else try { h = await (cur.load || API.toHistory)(); } catch (e) { el.innerHTML = ''; return; }
  h = h.filter(x => x.materi || x.per_materi).sort((x, y) => new Date(x.created_at) - new Date(y.created_at));
  if (cur.sample) {
    // contoh: riwayat fiktif sudah lengkap
  } else if (cur.id) {
    // membuka analisis dari riwayat: pakai Try Out sampai tes itu saja
    const k = h.findIndex(x => String(x.id) === String(cur.id));
    h = k > -1 ? h.slice(0, k + 1) : h.filter(x => new Date(x.created_at) <= new Date(cur.created_at));
  } else {
    // hasil yang baru saja disimpan mungkin sudah ada di riwayat; jika belum, tambahkan
    const last = h[h.length - 1];
    if (!last || Math.abs(new Date(last.created_at) - Date.now()) > 120000 || last.score !== cur.score) h.push({ title: cur.title, score: cur.score, materi: cur.materi, created_at: new Date().toISOString() });
  }
  h = h.slice(-6);
  if (h.length < 2) { el.innerHTML = `<div class="an-box"><h3>Perkembangan antar-Try Out</h3><p class="mute">${cur.who ? 'Ini Try Out pertama peserta yang tercatat. Perkembangan muncul setelah ada Try Out berikutnya.' : 'Ini Try Out pertama Anda yang tercatat. Kerjakan Try Out lain untuk melihat materi mana yang naik dan turun.'}</p></div>`; return; }
  const cols = h.map((x, i) => ({ nm: (x.title || '').replace(/^Try Out\s*/i, 'TO ').replace(/\s*\(.*$/, '') || 'TO ' + (i + 1), rs: histRows(x), score: x.score }));
  const keys = [...new Set(cols.flatMap(c => c.rs.map(r => r.sec + ' · ' + r.t)))]
    .sort((a, b) => SEC.indexOf(a.split(' · ')[0]) - SEC.indexOf(b.split(' · ')[0]));
  const cell = (c, k) => { const r = c.rs.find(r => r.sec + ' · ' + r.t === k); return r && (r.sec !== 'TKP' || r.pt) ? Math.round(skor(r.sec, r) * 100) : null; };
  const body = keys.map(k => {
    const v = cols.map(c => cell(c, k)), a = v.filter(x => x != null), d = a.length >= 2 ? a[a.length - 1] - a[a.length - 2] : null;
    const [sec, t] = k.split(' · ');
    return `<tr><th>${sec} · ${esc(label(sec, t))}</th>${v.map(x => `<td>${x == null ? '–' : x + '%'}</td>`).join('')}<td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '' : d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '='}</td></tr>`;
  }).join('');
  // naik/turun hanya disebut untuk materi dengan minimal 3 soal di Try Out terakhir, agar tidak terpengaruh 1–2 soal saja
  const nNow = k => (cols[cols.length - 1].rs.find(r => r.sec + ' · ' + r.t === k) || {}).n || 0;
  const dl = k => { const a = cols.map(c => cell(c, k)).filter(x => x != null); return a.length >= 2 && nNow(k) >= 3 ? a[a.length - 1] - a[a.length - 2] : 0; };
  const naik = keys.filter(k => dl(k) >= 15), turun = keys.filter(k => dl(k) <= -15);
  const lbl = k => { const [s, t] = k.split(' · '); return esc(label(s, t)); };
  el.innerHTML = `<div class="an-box"><h3>Perkembangan antar-Try Out</h3>
    <p class="small mute">Persentase penguasaan per materi (TKP: rata-rata poin dibagi 5) pada ${cols.length} Try Out terakhir. Kolom terakhir membandingkan dengan Try Out sebelumnya.</p>
    ${naik.length || turun.length ? `<p>${naik.length ? `Naik signifikan: <b>${naik.map(lbl).join(', ')}</b>. ` : ''}${turun.length ? `Turun: <b>${turun.map(lbl).join(', ')}</b>, perlu diulang.` : ''}</p>` : ''}
    <div class="an-scroll"><table class="an-tr"><thead><tr><th>Materi</th>${cols.map(c => `<th>${esc(c.nm)}<br><small>${c.score}</small></th>`).join('')}<th>Δ</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
}

/* ---------- tampilan utama ---------- */
const statusNote = who => `<p class="mute">Status setiap materi dihitung dari jawaban ${who}: <b>Kuat</b> (≥ 80% benar; TKP rata-rata ≥ 4,2), <b>Cukup</b> (60–79%; TKP 3,7–4,1), dan <b>Perlu diperkuat</b> (di bawah itu).</p>`;
function render(el, { materi, out, isTO, title, score, id, created_at, kind, paket, sample }) {
  const rs = rows(materi);
  if (!rs.length) return;
  const full = isTO || !!S.premium || !!sample;
  let h = `<section class="an card"><div class="an-head"><h2>Analisis per materi</h2>${isTO ? '<span class="tag">Premium</span>' : ''}</div>`;
  h += statusNote('Anda');
  if (sample) h += '<p class="msg" style="margin:0">Ini <b>contoh</b> analisis dengan data peserta fiktif, untuk memperlihatkan isi analisis Try Out premium.</p>';
  else if (!id) h += '<p class="small mute">Analisis ini tersimpan dan bisa dibuka kembali kapan saja dari menu <a href="#riwayat">Riwayat</a>.</p>';
  h += gapHTML(out);
  if (!sample && (kind === 'TO' || kind === 'SKD-ALL') && paket && paket !== 'A') h += '<div class="an-box an-rank hide"></div>';
  if (full) {
    h += prioHTML(rs, out, 5) + tableHTML(rs, out) + (isTO || sample ? '<div id="anTrend"></div>' : '');
  } else {
    // satu materi terlemah dari setiap subtes (paket gratis)
    const w = SEC.map(k => rs.filter(r => r.sec === k).sort((a, b) => skor(k, a) - skor(k, b) || b.n - a.n)[0]).filter(Boolean);
    h += `<div class="an-box"><h3>Materi terlemah per subtes</h3><ol class="an-prio">${w.map(r => `<li><b>${r.sec} · ${esc(label(r.sec, r.t))}</b>: ${r.sec === 'TKP' ? 'rata-rata ' + (r.pt / r.n).toFixed(1).replace('.', ',') + ' poin' : r.ok + ' dari ' + r.n + ' benar'}</li>`).join('')}</ol></div>
      <div class="an-lock"><div><b>Buka analisis lengkap dengan Premium</b><p class="small mute">Status semua materi TWK, TIU, dan TKP, urutan prioritas belajar, perkembangan nilai antar-Try Out, plus ${APP_CONFIG.TO_COUNT || 10} Try Out eksklusif. ${esc(APP_CONFIG.PRICE || '')} untuk ${esc(APP_CONFIG.DURATION || '1 tahun')}.</p></div><div class="row" style="gap:8px"><a class="btn" href="#analisis-contoh">Lihat contoh</a><a class="btn pri" href="#tryout">Lihat Premium</a></div></div>`;
  }
  if (!sample) h += bookHTML(rs);
  el.insertAdjacentHTML('beforeend', h + '</section>');
  el.querySelectorAll('[data-lat]').forEach(b => b.onclick = () => {
    const [sec, id] = b.dataset.lat.split('|'), tp = window.MATERI[sec].topik.find(x => x.id === id);
    if (tp) EXAM.startTopic(sec, tp.tags, tp.judul);
  });
  if (sample) trend(el.querySelector('#anTrend'), { sample: true });
  else if (full && isTO) trend(el.querySelector('#anTrend'), { title, score, materi, id, created_at });
  const rk = el.querySelector('.an-rank'); if (rk) rank(rk, kind, paket, score);
}
/* ---------- posisi nilai dibanding peserta lain ---------- */
async function rank(box, kind, paket, score, who = 'Anda') {
  const r = await API.percentile(kind, paket, score);
  if (!r || !r.peserta) return;
  box.classList.remove('hide');
  if (r.peserta < 5) { box.innerHTML = `<h3>Posisi nilai ${who}</h3><p class="mute">Baru ${r.peserta} peserta yang mengerjakan tes ini. Posisi nilai ditampilkan setelah minimal 5 peserta.</p>`; return; }
  const pct = Math.round(r.di_bawah / r.peserta * 100);
  box.innerHTML = `<h3>Posisi nilai ${who}</h3><p>Nilai ${who} <b>lebih tinggi dari ${pct}% peserta</b> yang mengerjakan tes ini (${r.peserta} peserta, nilai terbaik masing-masing).</p>
    <div class="an-pos"><i style="left:${pct}%"></i></div><p class="small mute">Rata-rata peserta: ${r.rata_rata} · nilai tertinggi: ${r.tertinggi}. Dihitung dari nilai terbaik setiap peserta; tidak ada nama atau data pribadi yang ditampilkan.</p>`;
}

/* ---------- promosi buku: dikaitkan dengan materi terlemah ---------- */
function bookHTML(rs) {
  const url = (window.APP_CONFIG || {}).BOOK_URL; if (!url) return '';
  const w = rs.slice().sort((a, b) => skor(a.sec, a) - skor(b.sec, b) || b.n - a.n)[0];
  const why = w ? `Materi ${esc(label(w.sec, w.t))} dan topik lain dibahas lengkap dengan drilling soal di buku ini.` : '';
  return `<a class="an-book" href="${esc(url)}" target="_blank" rel="noopener"><img src="assets/brand/buku-skd-hots.jpg" alt="Sampul e-book Panduan Lolos SKD CPNS" width="96" height="96" loading="lazy"><div><small>E-book HidayatBelajar</small><b>Panduan Lolos SKD CPNS 2026/2027 Edisi HOTS</b><p class="small">${why} 664 halaman, 2.150+ soal dan pembahasan, 10 paket Try Out HOTS, bonus strategi belajar 30 hari.</p><span class="btn sm pri">Lihat e-book</span></div></a>`;
}

/* ---------- Catatan Kilat: gratis, bayar seikhlasnya ---------- */
function noteHTML() {
  const url = (window.APP_CONFIG || {}).NOTE_URL; if (!url) return '';
  return `<a class="an-book" href="${esc(url)}" target="_blank" rel="noopener"><img src="assets/brand/catatan-kilat-skd.jpg" alt="Sampul Catatan Kilat SKD CPNS" width="96" height="96" loading="lazy"><div><small>Bayar seikhlasnya</small><b>Gratis Catatan Kilat SKD CPNS 2026/2027</b><p class="small">Rangkuman materi penting TWK, TIU, dan TKP, rumus dan trik cepat, strategi waktu, serta checklist H-7 sampai hari H.</p><span class="btn sm pri">Ambil catatan gratis</span></div></a>`;
}

/* ---------- contoh analisis (data fiktif) untuk calon pembeli ---------- */
const SAMPLE = (() => {
  const m = (n, ok, pt = 0) => ({ n, ok, pt });
  const cur = {
    'TWK · Pancasila': m(5, 4), 'TWK · UUD 1945': m(6, 3), 'TWK · NKRI': m(3, 2), 'TWK · Bhinneka Tunggal Ika': m(2, 2), 'TWK · Sejarah': m(4, 2),
    'TWK · Nasionalisme': m(3, 3), 'TWK · Integritas': m(3, 2), 'TWK · Bela Negara': m(2, 1), 'TWK · Bahasa Negara': m(2, 1),
    'TIU · Penalaran induktif': m(5, 2), 'TIU · Silogisme': m(4, 3), 'TIU · Analitis': m(5, 2), 'TIU · Berhitung': m(3, 3), 'TIU · Deret': m(3, 2),
    'TIU · Perbandingan kuantitatif': m(3, 2), 'TIU · Soal cerita': m(5, 3), 'TIU · Figural': m(4, 2), 'TIU · Penalaran matriks': m(3, 1),
    'TKP · Pelayanan publik': m(8, 4, 34), 'TKP · Jejaring kerja': m(7, 3, 28), 'TKP · Sosial budaya': m(7, 4, 30), 'TKP · TIK': m(8, 2, 29),
    'TKP · Profesionalisme': m(8, 5, 35), 'TKP · Anti radikalisme': m(7, 5, 32)
  };
  const tw = 20, ti = 20, tk = 188; // benar TWK, benar TIU, poin TKP (konsisten dengan data per materi di atas)
  const out = { TWK: { v: tw * 5, max: 150, pg: 65, ok: tw, n: 30, pass: true }, TIU: { v: ti * 5, max: 175, pg: 80, ok: ti, n: 35, pass: true }, TKP: { v: tk, max: 225, pg: 166, ok: 23, n: 45, pass: true } };
  const shift = (d) => Object.fromEntries(Object.entries(cur).map(([k, x]) => [k, { n: x.n, ok: Math.max(0, Math.min(x.n, x.ok - (d[k] || 0))), pt: x.pt ? Math.max(x.n, x.pt - (d[k] || 0) * 3) : 0 }]));
  const hist = [
    { title: 'Try Out 1', score: 318, materi: shift({ 'TWK · UUD 1945': 2, 'TIU · Penalaran induktif': 1, 'TIU · Analitis': 2, 'TIU · Deret': 1, 'TKP · TIK': 1, 'TKP · Jejaring kerja': 1, 'TWK · Sejarah': 1 }) },
    { title: 'Try Out 2', score: 347, materi: shift({ 'TWK · UUD 1945': 1, 'TIU · Analitis': 1, 'TIU · Penalaran matriks': -1, 'TKP · TIK': 1 }) },
    { title: 'Try Out 3', score: tw * 5 + ti * 5 + tk, materi: cur }
  ].map((x, i) => ({ ...x, created_at: new Date(Date.UTC(2026, 11, 1 + i * 3)).toISOString() }));
  return { materi: cur, out, hist, score: tw * 5 + ti * 5 + tk };
})();
function sample(el) {
  el.innerHTML = '';
  render(el, { materi: SAMPLE.materi, out: SAMPLE.out, isTO: true, title: 'Contoh Try Out', score: SAMPLE.score, sample: true });
}

/* ---------- membuka kembali analisis dari riwayat ---------- */
const FULLN = { TWK: { n: 30, pg: 65 }, TIU: { n: 35, pg: 80 }, TKP: { n: 45, pg: 166 } };
function outFromDetail(subtes) {
  const out = {};
  for (const [k, x] of Object.entries(subtes || {})) {
    if (!SEC.includes(k)) continue;
    const pg = x.ambang_batas ?? (x.jumlah_soal === FULLN[k].n ? FULLN[k].pg : Math.ceil(FULLN[k].pg * x.maks / (FULLN[k].n * 5)));
    out[k] = { v: x.nilai, max: x.maks, pg, ok: x.benar_atau_terbaik, n: x.jumlah_soal, empty: x.kosong, pass: x.nilai >= pg };
  }
  return out;
}
/* data lama hanya menyimpan "benar/jumlah"; TKP lama tidak bisa dianalisis per aspek */
function materiFromDetail(a) {
  if (a.materi) return a.materi;
  const m = {};
  for (const [k, v] of Object.entries(a.per_materi || {})) {
    if (k.startsWith('TKP')) continue;
    const [ok, n] = String(v).split('/').map(Number); if (n) m[k] = { n, ok, pt: 0 };
  }
  return m;
}
/* baris nilai per subtes: dipakai riwayat sendiri dan detail admin */
const subsHTML = (out, ks) => `<section class="subs">${ks.map(k => { const x = out[k]; return `<div class="srow"><div class="nm">${k}<small>${k === 'TKP' ? x.ok + ' jawaban terbaik' : x.ok + ' dari ' + x.n + ' benar'}</small></div><div class="track"><div class="fill${x.pass ? ' pass' : ''}" style="width:${Math.max(0, Math.min(100, x.v / x.max * 100))}%"></div><div class="pg" style="left:${x.pg / x.max * 100}%"></div></div><div class="v">${x.v} / ${x.max}<small>ambang ${x.pg} · ${x.pass ? 'lolos' : 'belum'}</small></div></div>`; }).join('')}</section>`;
async function openAttempt(id) {
  const el = document.getElementById('analBody');
  const back = document.querySelector('#vAnal .row a');
  if (back) { back.href = id === 'contoh' ? '#tryout' : '#riwayat'; back.textContent = id === 'contoh' ? '← Kembali ke Try Out' : '← Kembali ke riwayat'; }
  if (id === 'contoh') {
    el.innerHTML = `<section class="verdict"><div><h1>Contoh analisis Try Out</h1><p>Data peserta fiktif · begini tampilan analisis setelah Anda menyelesaikan Try Out premium</p></div><div class="total">${SAMPLE.score}<small>dari 550 poin</small></div></section>`;
    const box = document.createElement('div'); el.appendChild(box); sample(box);
    if (!S.premium) el.insertAdjacentHTML('beforeend', `<div class="an-lock" style="margin-top:18px"><div><b>Dapatkan analisis ini untuk hasil Anda sendiri</b><p class="small mute">${APP_CONFIG.TO_COUNT || 10} Try Out eksklusif + analisis per materi. ${esc(APP_CONFIG.PRICE || '')} untuk ${esc(APP_CONFIG.DURATION || '1 tahun')}.</p></div><a class="btn pri" href="#tryout">Buka akses premium</a></div>`);
    return;
  }
  el.innerHTML = '<p class="mute"><span class="spin"></span> Memuat analisis…</p>';
  let a = null;
  try { a = await API.attemptDetail(id); } catch (e) { el.innerHTML = `<p class="msg err">${esc(e.message)}</p>`; return; }
  if (!a) { el.innerHTML = '<p class="msg err">Riwayat tes tidak ditemukan.</p>'; return; }
  const out = outFromDetail(a.subtes), materi = materiFromDetail(a), ks = SEC.filter(k => out[k]);
  const tgl = new Date(a.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const viol = Array.isArray(a.pelanggaran) ? a.pelanggaran.length : null;
  let h = `<section class="verdict"><div><h1>${esc(a.title || 'Hasil tes')}</h1><p>${esc(tgl)}${a.duration_sec ? ' · ' + Math.round(a.duration_sec / 60) + ' menit' : ''}${viol != null && a.kind === 'TO' ? ' · pelanggaran pengawasan: ' + viol : ''} · ${a.passed ? 'Lolos semua ambang batas' : 'Belum lolos ambang batas'}</p></div><div class="total">${esc(a.score)}<small>dari ${esc(a.max_score)} poin</small></div></section>`;
  h += subsHTML(out, ks);
  el.innerHTML = h;
  if (!ks.length || !Object.keys(materi).length) { el.insertAdjacentHTML('beforeend', '<div class="card" style="margin-top:18px"><p class="mute">Tes ini dikerjakan sebelum fitur analisis per materi tersedia, sehingga rincian per materinya tidak tercatat.</p></div>'); return; }
  if (!a.materi) el.insertAdjacentHTML('beforeend', '<p class="small mute" style="margin-top:10px">Tes ini dikerjakan sebelum pencatatan lengkap per materi, jadi analisis aspek TKP tidak tersedia.</p>');
  render(el, { materi, out, isTO: a.kind === 'TO', title: a.title, score: a.score, id: a.id, created_at: a.created_at, kind: a.kind, paket: a.paket });
}
/* detail hasil tes peserta untuk admin: susunannya sama dengan riwayat sendiri,
   tanpa tombol latihan dan kartu e-book. `hist` memuat riwayat Try Out peserta itu. */
function adminView(el, a, det, hist) {
  const out = outFromDetail(det.subtes), materi = materiFromDetail(det), ks = SEC.filter(k => out[k]);
  if (!ks.length) return;
  const rs = rows(materi), isTO = a.kind === 'TO', who = 'peserta';
  let h = subsHTML(out, ks);
  if (!rs.length) { el.insertAdjacentHTML('beforeend', h + '<div class="card" style="margin-top:18px"><p class="mute">Tes ini dikerjakan sebelum fitur analisis per materi tersedia, sehingga rincian per materinya tidak tercatat.</p></div>'); return; }
  h += `<section class="an card"><div class="an-head"><h2>Analisis per materi</h2>${isTO ? '<span class="tag">Premium</span>' : ''}</div>${statusNote(who)}${gapHTML(out)}`;
  const pos = (isTO || a.kind === 'SKD-ALL') && det.paket && det.paket !== 'A';
  if (pos) h += '<div class="an-box an-rank hide"></div>';
  h += prioHTML(rs, out, 5).replace(/ <a href="[^"]*">Pelajari materinya<\/a>\./g, '') + tableHTML(rs, out, true) + (isTO ? '<div class="an-trend"></div>' : '') + '</section>';
  el.insertAdjacentHTML('beforeend', h);
  if (isTO) trend(el.querySelector('.an-trend'), { id: a.id, created_at: a.created_at, load: hist, who });
  if (pos) rank(el.querySelector('.an-rank'), a.kind, det.paket, a.score, 'peserta ini');
}
return { render, rows, status, openAttempt, sample, bookHTML, noteHTML, adminView };
})();
