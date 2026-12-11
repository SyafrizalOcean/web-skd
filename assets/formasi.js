/* Formasi CPNS (fitur gratis): data dari portal SSCASN BKN, disalin otomatis oleh
   GitHub Actions (scripts/formasi-sync.mjs) ke data/formasi/*.json. Halaman ini hanya membaca file statis itu. */
window.FORMASI = (() => {
const { $, esc, toast } = APP;
const BASE = 'data/formasi/';
const SSCASN = 'https://sscasn.bkn.go.id/daftar-formasi';
const PER = 30;
let IDX = null, ev = null, D = null, st = null, shown = PER, loadingEv = null;

const num = n => Number(n || 0).toLocaleString('id-ID');
const rp = n => { n = +n; return n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : num(n); };
const gaji = (a, b) => !a && !b ? '' : a && b && a !== b ? `Rp${rp(a)}–${rp(b)}` : `Rp${rp(a || b)}`;
const usia = (a, b) => a == null && b == null ? '' : a != null && b != null ? `${a}–${b} tahun` : `${a ?? b} tahun`;
const tgl = s => s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
const titleCase = s => s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, p, c) => p + c.toUpperCase());

/* ---------- pencocokan pendidikan (mengikuti aturan halaman SSCASN, plus singkatan umum) ---------- */
const norm = s => String(s || '').toUpperCase().replace(/\s+/g, ' ').trim()
  .replace(/^(S|D)\s*-?\s*(\d)\b/, (m, a, b) => a === 'S' ? 'S-' + b : 'D-' + ['', 'I', 'II', 'III', 'IV'][+b])
  .replace(/^SARJANA\b/, 'S-1').replace(/^DIPLOMA (IV|III|II|I)\b/, 'D-$1');
function splitPend(s) { // pisah dengan | atau / di luar tanda kurung
  const out = []; let d = 0, cur = '';
  for (const ch of String(s || '')) { if (ch === '(') d++; else if (ch === ')') d = Math.max(0, d - 1); if ((ch === '|' || ch === '/') && !d) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map(x => x.trim()).filter(Boolean);
}
const jj = s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1).trim()]; };
function pendMatch(item, q) { // item & q sudah dinormalisasi
  if (item === q) return true;
  const [a, x] = jj(item), [b, y] = jj(q);
  if (a === b && (x === 'SEMUA JURUSAN' || y === 'SEMUA JURUSAN')) return true;
  return q.length >= 3 && item.includes(q);
}

/* ---------- data ---------- */
async function getJSON(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
async function loadIndex() { if (!IDX) IDX = await getJSON(BASE + 'index.json'); return IDX; }
async function loadEvent(e) {
  if (D && D.id === e.id) return D;
  const j = await getJSON(BASE + e.file + '?h=' + e.hash);
  const dc = j.dict;
  const pendItems = dc.pend.map(s => splitPend(s).map(norm));
  const all = new Set(); dc.pend.forEach(s => splitPend(s).forEach(x => all.add(titleCase(x.replace(/\s+/g, ' ')))));
  D = { id: e.id, dc, rows: j.rows, pendItems, pendList: [...all].sort(), updated: j.updated };
  return D;
}

/* ---------- tampilan ---------- */
function open() {
  const el = $('fmBody');
  if (!el.dataset.ready) { el.innerHTML = '<p class="mute"><span class="spin"></span> Memuat data formasi…</p>'; }
  loadIndex().then(idx => {
    if (!idx.events || !idx.events.length) throw new Error('kosong');
    if (!el.dataset.ready) { el.dataset.ready = '1'; ev = idx.events[0]; st = { q: '', pend: '', lok: '', ins: '', jf: '', sort: 'keb' }; paintShell(); selectEvent(ev.id); }
  }).catch(() => {
    el.innerHTML = `<div class="card fm-empty"><h2>Data formasi sedang disiapkan</h2><p class="mute">Data diambil otomatis dari portal SSCASN BKN dan akan muncul di sini setelah sinkronisasi pertama selesai. Sementara itu, Anda bisa melihat formasi langsung di portal resmi.</p><a class="btn pri" href="${SSCASN}" target="_blank" rel="noopener">Buka Daftar Formasi SSCASN</a></div>`;
  });
}

function deadline() {
  const end = (window.APP_CONFIG || {}).CASN_DAFTAR_END; if (!end) return '';
  const d = Math.ceil((new Date(end + 'T23:59:00+07:00') - Date.now()) / 864e5);
  if (d < 0) return `<p class="fm-dl past">Pendaftaran seleksi sudah ditutup (${new Date(end).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}). Data di bawah tetap berguna untuk memahami peta formasi.</p>`;
  return `<p class="fm-dl"><b>${d === 0 ? 'Hari ini' : d + ' hari lagi'}</b> pendaftaran ditutup, ${new Date(end).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}. Daftar hanya lewat <a href="https://daftar-sscasn.bkn.go.id/login" target="_blank" rel="noopener">portal resmi SSCASN</a>, gratis tanpa biaya.</p>`;
}

function paintShell() {
  const el = $('fmBody');
  el.innerHTML = `<section class="fm-hero"><div><h1>Formasi CPNS</h1><p class="mute">Daftar formasi yang dibuka, diambil dari portal SSCASN BKN dan diperbarui otomatis. Pembaruan terakhir: <b id="fmUpd"></b>.</p></div><a class="btn" href="${SSCASN}" target="_blank" rel="noopener">Sumber: SSCASN BKN ↗</a></section>
    ${deadline()}
    ${IDX.events.length > 1 ? `<div class="fm-tabs" id="fmEv">${IDX.events.map(e => `<button type="button" class="btn sm" data-ev="${esc(e.id)}">${esc(e.nama)}</button>`).join('')}</div>` : ''}
    <div class="stats" id="fmStats"></div>
    <div class="fm-grid2"><section class="card fm-ins"><h2>Kebutuhan per instansi</h2><div id="fmIns"></div></section>
      <section class="card fm-jf"><h2>Jenis formasi</h2><div id="fmJf"></div><div class="fm-tip"><b>Tips memilih formasi</b><ul><li>Cocokkan dulu <b>kualifikasi pendidikan</b> persis seperti di ijazah.</li><li>Kebutuhan banyak belum tentu mudah: jumlah pelamar biasanya juga banyak.</li><li>Ambang batas SKD sama untuk formasi umum (TWK 65, TIU 80, TKP 166), jadi persiapan SKD tetap kunci. <a href="#latihan">Latihan sekarang</a></li></ul></div></section></div>
    <section class="card fm-filter"><h2>Cari formasi yang cocok</h2>
      <div class="fm-f">
        <label class="f">Pendidikan Anda<input class="i" id="fmPend" list="fmPendL" placeholder="mis. S-1 Akuntansi, D-III Keperawatan, SMA" autocomplete="off"><datalist id="fmPendL"></datalist></label>
        <label class="f">Nama jabatan<input class="i" id="fmQ" type="search" placeholder="mis. Analis, Penata Kelola, Guru"></label>
        <label class="f">Lokasi penempatan<input class="i" id="fmLok" type="search" placeholder="mis. Jawa Barat, Makassar"></label>
        <label class="f">Instansi<select class="i" id="fmIn"></select></label>
        <label class="f">Jenis formasi<select class="i" id="fmJ"></select></label>
        <label class="f">Urutkan<select class="i" id="fmSort"><option value="keb">Kebutuhan terbanyak</option><option value="gaji">Estimasi gaji tertinggi</option><option value="jab">Nama jabatan A–Z</option></select></label>
      </div>
      <div class="row" style="margin-top:10px;gap:8px"><button type="button" class="btn sm" id="fmReset">Reset filter</button><span class="small mute" id="fmCount"></span></div>
    </section>
    <div id="fmList"></div>`;
  const ef = $('fmEv'); if (ef) ef.onclick = e => { const b = e.target.closest('[data-ev]'); if (b) selectEvent(b.dataset.ev); };
  let t = null; const deb = () => { clearTimeout(t); t = setTimeout(apply, 220); };
  $('fmPend').oninput = deb; $('fmQ').oninput = deb; $('fmLok').oninput = deb;
  $('fmIn').onchange = apply; $('fmJ').onchange = apply; $('fmSort').onchange = apply;
  $('fmReset').onclick = () => { ['fmPend', 'fmQ', 'fmLok'].forEach(i => $(i).value = ''); $('fmIn').value = ''; $('fmJ').value = ''; $('fmSort').value = 'keb'; apply(); };
  $('fmIns').onclick = e => { const b = e.target.closest('[data-ins]'); if (!b) return; if (b.dataset.ins === '*') { $('fmIns').classList.toggle('all'); b.textContent = $('fmIns').classList.contains('all') ? 'Ringkas' : 'Lihat semua instansi'; return; } $('fmIn').value = b.dataset.ins; apply(); $('fmList').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('fmJf').onclick = e => { const b = e.target.closest('[data-jf]'); if (!b) return; $('fmJ').value = b.dataset.jf; apply(); $('fmList').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('fmList').onclick = e => {
    const m = e.target.closest('[data-more]'); if (m) { shown += PER; paintList(); return; }
    const c = e.target.closest('[data-det]'); if (c) { const card = c.closest('.fm-card'); const open = card.classList.toggle('open'); c.textContent = open ? 'Tutup detail' : 'Lihat detail'; if (open && !card.querySelector('.fm-det')) card.insertAdjacentHTML('beforeend', detailHTML(+card.dataset.r)); }
  };
}

async function selectEvent(id) {
  ev = IDX.events.find(e => e.id === id) || IDX.events[0];
  document.querySelectorAll('#fmEv [data-ev]').forEach(b => b.classList.toggle('pri', b.dataset.ev === ev.id));
  $('fmUpd').textContent = tgl(ev.updated || IDX.updated);
  $('fmStats').innerHTML = `<div class="stat"><b>${num(ev.kebutuhan)}</b><span>total kebutuhan (orang)</span></div><div class="stat"><b>${num(ev.formasi)}</b><span>formasi (jabatan × lokasi)</span></div><div class="stat"><b>${num(ev.instansi.length)}</b><span>instansi</span></div><div class="stat"><b>${num(ev.jabatan)}</b><span>nama jabatan</span></div>`;
  const mx = Math.max(...ev.instansi.map(x => x.kebutuhan), 1);
  $('fmIns').innerHTML = ev.instansi.map((x, i) => `<button type="button" class="fm-bar${i >= 8 ? ' more' : ''}" data-ins="${esc(x.nama)}"><span class="nm">${esc(x.nama)}</span><span class="tr"><i style="width:${Math.max(2, x.kebutuhan / mx * 100)}%"></i></span><span class="v">${num(x.kebutuhan)}</span></button>`).join('') + (ev.instansi.length > 8 ? `<button type="button" class="btn sm" data-ins="*" style="margin-top:8px">Lihat semua instansi</button>` : '');
  $('fmIns').classList.remove('all');
  const jf = Object.entries(ev.jenis_formasi || {}).sort((a, b) => b[1] - a[1]);
  $('fmJf').innerHTML = jf.map(([k, v]) => `<button type="button" class="fm-chip" data-jf="${esc(k)}"><b>${num(v)}</b> ${esc(titleCase(k))}</button>`).join('');
  $('fmIn').innerHTML = '<option value="">Semua instansi</option>' + [...ev.instansi].sort((a, b) => a.nama.localeCompare(b.nama)).map(x => `<option value="${esc(x.nama)}">${esc(x.nama)} (${num(x.kebutuhan)})</option>`).join('');
  $('fmJ').innerHTML = '<option value="">Semua jenis</option>' + jf.map(([k]) => `<option value="${esc(k)}">${esc(titleCase(k))}</option>`).join('');
  $('fmList').innerHTML = '<p class="mute"><span class="spin"></span> Memuat daftar formasi…</p>'; $('fmCount').textContent = '';
  loadingEv = ev.id;
  try { await loadEvent(ev); } catch (e) { if (loadingEv === ev.id) $('fmList').innerHTML = `<p class="msg err">Gagal memuat daftar formasi. Coba muat ulang halaman. <a href="${SSCASN}" target="_blank" rel="noopener">Buka SSCASN</a></p>`; return; }
  if (loadingEv !== ev.id) return;
  $('fmPendL').innerHTML = D.pendList.map(p => `<option value="${esc(p)}">`).join('');
  apply();
}

function apply() {
  if (!D) return;
  const dc = D.dc, q = $('fmQ').value.trim().toUpperCase(), pq = norm($('fmPend').value), lq = $('fmLok').value.trim().toUpperCase();
  const ins = $('fmIn').value, jf = $('fmJ').value, sort = $('fmSort').value;
  const insI = ins ? dc.ins.indexOf(ins) : -1, jfI = jf ? dc.jf.indexOf(jf) : -1;
  // cocokkan sekali per entri kamus, lalu saring baris dengan indeks
  const okJab = q ? dc.jab.map(s => s.toUpperCase().includes(q)) : null;
  const okPend = pq ? D.pendItems.map(items => items.some(it => pendMatch(it, pq))) : null;
  const okLok = lq ? dc.lok.map(s => s.toUpperCase().includes(lq)) : null;
  const okIns = lq ? dc.ins.map(s => s.toUpperCase().includes(lq)) : null;
  let rows = [];
  for (let i = 0; i < D.rows.length; i++) {
    const r = D.rows[i];
    if (insI > -1 && r[0] !== insI) continue; if (jfI > -1 && r[4] !== jfI) continue;
    if (okJab && !okJab[r[1]]) continue; if (okPend && !okPend[r[3]]) continue; if (okLok && !okLok[r[2]] && !okIns[r[0]]) continue;
    rows.push(i);
  }
  const R = D.rows;
  if (sort === 'keb') rows.sort((a, b) => R[b][5] - R[a][5]);
  else if (sort === 'gaji') rows.sort((a, b) => (R[b][9] || R[b][8] || 0) - (R[a][9] || R[a][8] || 0));
  else rows.sort((a, b) => dc.jab[R[a][1]].localeCompare(dc.jab[R[b][1]]));
  D.res = rows; shown = PER;
  const keb = rows.reduce((s, i) => s + R[i][5], 0);
  $('fmCount').textContent = `${num(rows.length)} formasi · ${num(keb)} kebutuhan`;
  paintList();
}

function cardHTML(i) {
  const r = D.rows[i], dc = D.dc, pend = splitPend(dc.pend[r[3]]);
  return `<article class="fm-card" data-r="${i}"><div class="fm-top"><div><h3>${esc(dc.jab[r[1]])}</h3><p class="fm-in">${esc(dc.ins[r[0]])}</p></div><div class="fm-keb"><b>${num(r[5])}</b><span>kebutuhan</span></div></div>
    <p class="fm-lok">📍 ${esc(dc.lok[r[2]])}</p>
    <div class="fm-tags"><span class="tag">${esc(titleCase(dc.jf[r[4]]))}</span>${r[8] || r[9] ? `<span class="tag fm-g">${esc(gaji(r[8], r[9]))}/bulan</span>` : ''}${usia(r[6], r[7]) ? `<span class="tag fm-u">Usia ${esc(usia(r[6], r[7]))}</span>` : ''}</div>
    <p class="fm-pend"><b>Pendidikan:</b> ${esc(pend.slice(0, 3).join(' · '))}${pend.length > 3 ? ` <span class="mute">+${pend.length - 3} lainnya</span>` : ''}</p>
    <button type="button" class="btn sm" data-det>Lihat detail</button></article>`;
}
function detailHTML(i) {
  const r = D.rows[i], dc = D.dc, pend = splitPend(dc.pend[r[3]]);
  const sy = (dc.set[r[11]] || []).map(k => dc.syarat[k]);
  if (r[12]) sy.push(['Surat Tanda Registrasi (STR) Tenaga Kesehatan', 1, '']);
  if (/DISABILITAS/.test(dc.jf[r[4]])) sy.push(['Surat keterangan disabilitas dari dokter fasilitas kesehatan pemerintah dan link video disabilitas', 1, 'PENYANDANG DISABILITAS']);
  return `<div class="fm-det">
    <h4>Kualifikasi pendidikan (${pend.length})</h4><div class="fm-pl">${pend.map(p => `<span>${esc(p)}</span>`).join('')}</div>
    ${r[10] > -1 ? `<h4>Deskripsi pekerjaan</h4><p class="fm-job">${esc(dc.job[r[10]])}</p>` : ''}
    ${sy.length ? `<h4>Persyaratan administrasi (${sy.length} dokumen)</h4><ol class="fm-sy">${sy.map(([n, m, j]) => `<li>${esc(n).replace(/\n/g, '<br>')}${j ? ` <span class="tag">Wajib bagi formasi ${esc(titleCase(j))}</span>` : m ? ' <span class="tag">Wajib</span>' : ''}</li>`).join('')}</ol>` : ''}
    <p class="small mute">Selalu cek ulang syarat lengkap di pengumuman resmi instansi dan di <a href="${SSCASN}" target="_blank" rel="noopener">SSCASN</a> sebelum mendaftar.</p></div>`;
}
function paintList() {
  const res = D.res || [];
  if (!res.length) { $('fmList').innerHTML = '<div class="card fm-none"><p><b>Tidak ada formasi yang cocok.</b></p><p class="mute small">Coba tulis pendidikan seperti di ijazah, misalnya "S-1 Manajemen" atau "D-III Akuntansi", atau kosongkan salah satu filter.</p></div>'; return; }
  $('fmList').innerHTML = res.slice(0, shown).map(cardHTML).join('') + (shown < res.length ? `<div style="text-align:center;margin:14px 0"><button type="button" class="btn" data-more>Tampilkan ${Math.min(PER, res.length - shown)} formasi lagi</button><p class="small mute" style="margin-top:6px">${num(shown)} dari ${num(res.length)} ditampilkan</p></div>` : '');
}

return { open };
})();
