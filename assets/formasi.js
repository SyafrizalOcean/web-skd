/* Formasi CPNS (fitur gratis): data dari portal SSCASN BKN, disalin otomatis oleh
   GitHub Actions (scripts/formasi-sync.mjs) ke data/formasi/*.json. Halaman ini hanya membaca file statis itu.
   data/formasi/pelamar.json (manual, dari rilis BKN) dipakai untuk peta persaingan per instansi. */
window.FORMASI = (() => {
const { $, esc, toast } = APP;
const BASE = 'data/formasi/';
const SSCASN = 'https://sscasn.bkn.go.id/daftar-formasi';
const PER = 30;
/* jadwal resmi dari beranda SSCASN (Seleksi CASN Nasional 2026) */
const JADWAL = [
  ['Pendaftaran', '2026-11-27', '2026-12-21'], ['Pengumuman hasil seleksi administrasi', '2027-01-05', '2027-01-08'], ['Masa sanggah administrasi', '2027-01-09', '2027-01-11'],
  ['Pengumuman jadwal SKD', '2027-01-27', '2027-02-01'], ['Pelaksanaan SKD', '2027-02-02', '2027-02-21'], ['Pengumuman hasil SKD', '2027-03-01', '2027-03-07'],
  ['Pelaksanaan SKB (CAT)', '2027-03-30', '2027-04-06'], ['Pengumuman akhir (pasca sanggah)', '2027-04-29', '2027-05-02']
];
let IDX = null, PEL = null, ev = null, D = null, shown = PER, loadingEv = null;
const F = { pend: null, jab: null, lok: null, ins: '', jf: '', sort: 'keb' }; // lok: {kw} atau {unit}
const CB = {};

const num = n => Number(n || 0).toLocaleString('id-ID');
const rp = n => { n = +n; return n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : num(n); };
const rpFull = n => 'Rp' + num(n);
const gaji = (a, b) => !a && !b ? '' : a && b && a !== b ? `Rp${rp(a)}–${rp(b)}` : `Rp${rp(a || b)}`;
const gajiFull = (a, b) => !a && !b ? '–' : a && b && a !== b ? `${rpFull(a)} – ${rpFull(b)}` : rpFull(a || b);
const usia = (a, b) => a == null && b == null ? '' : a != null && b != null ? `${a}–${b} tahun` : `${a ?? b} tahun`;
const tgl = s => s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
const tglPendek = s => new Date(s + 'T00:00:00+07:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const titleCase = s => s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, p, c) => p + c.toUpperCase()).replace(/\b(Iv|Iii|Ii)\b/g, m => m.toUpperCase()).replace(/\bD-i\b/g, 'D-I');

/* ---------- pendidikan (aturan cocok seperti SSCASN, termasuk "SEMUA JURUSAN") ---------- */
const norm = s => String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();
function splitPend(s) { // pisah dengan | atau / di luar tanda kurung
  const out = []; let d = 0, cur = '';
  for (const ch of String(s || '')) { if (ch === '(') d++; else if (ch === ')') d = Math.max(0, d - 1); if ((ch === '|' || ch === '/') && !d) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map(x => x.trim()).filter(Boolean);
}
const jj = s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1).trim()]; };
function pendMatch(item, q) {
  if (item === q) return true;
  const [a, x] = jj(item), [b, y] = jj(q);
  return a === b && (x === 'SEMUA JURUSAN' || y === 'SEMUA JURUSAN');
}
const unitOf = lok => String(lok).split(' | ')[0];

/* ---------- data ---------- */
async function getJSON(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
async function loadIndex() { if (!IDX) { IDX = await getJSON(BASE + 'index.json'); PEL = await getJSON(BASE + 'pelamar.json').catch(() => null); } return IDX; }
async function loadEvent(e) {
  if (D && D.id === e.id) return D;
  const j = await getJSON(BASE + e.file + '?h=' + e.hash);
  const dc = j.dict;
  D = { id: e.id, dc, rows: j.rows, pendItems: dc.pend.map(s => splitPend(s).map(norm)), units: dc.lok.map(unitOf), updated: j.updated };
  return D;
}
const pelOf = nama => PEL && ev && PEL.event === ev.nama ? PEL.data.find(x => x.instansi === nama) : null;
const kebOf = nama => (ev.instansi.find(x => x.nama === nama) || {}).kebutuhan;

/* ---------- penyaringan ---------- */
function test(r, skip) {
  const dc = D.dc;
  if (skip !== 'ins' && F.ins && dc.ins[r[0]] !== F.ins) return false;
  if (skip !== 'jf' && F.jf && dc.jf[r[4]] !== F.jf) return false;
  if (skip !== 'jab' && F.jab && dc.jab[r[1]] !== F.jab) return false;
  if (skip !== 'pend' && F.pend && !D.pendItems[r[3]].some(it => pendMatch(it, F.pend))) return false;
  if (skip !== 'lok' && F.lok) { if (F.lok.unit != null ? D.units[r[2]] !== F.lok.unit : !(dc.lok[r[2]] + ' ' + dc.ins[r[0]]).toUpperCase().includes(F.lok.kw)) return false; }
  return true;
}
function rowsFor(skip) { const out = []; for (const r of D.rows) if (test(r, skip)) out.push(r); return out; }

/* ---------- kotak pilihan dengan pencarian (dropdown) ---------- */
function combo(box, { ph, options, onPick, free }) {
  box.innerHTML = `<div class="cb"><input class="i" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false"><button type="button" class="cb-x hide" aria-label="Hapus pilihan">×</button><button type="button" class="cb-arr" tabindex="-1" aria-hidden="true">▾</button><ul class="cb-l hide" role="listbox"></ul></div>`;
  const inp = box.querySelector('input'), ul = box.querySelector('ul'), x = box.querySelector('.cb-x');
  let cur = null, list = [], hi = -1, timer = null;
  const set = (o, silent) => { cur = o; inp.value = o ? o.label : ''; x.classList.toggle('hide', !o); box.classList.toggle('on', !!o); if (!silent) onPick(o ? o.v : null); };
  const paint = () => {
    const typing = !(cur && inp.value === cur.label), q = typing ? inp.value.trim().toUpperCase() : '', all = options();
    list = (q ? all.filter(o => o.label.toUpperCase().includes(q)) : all).slice(0, 120);
    if (free && q.length >= 3) { const n = free.count(q); if (n) list.unshift({ v: free.v(q), label: free.label(inp.value.trim()), n }); }
    hi = list.length ? 0 : -1;
    ul.innerHTML = list.length ? list.map((o, i) => `<li role="option" data-i="${i}" class="${i === hi ? 'hi' : ''}"><span>${esc(o.label)}</span>${o.n != null ? `<b>${num(o.n)}</b>` : ''}</li>`).join('') + (all.length > 120 && !q ? '<li class="cb-more">Ketik untuk mempersempit pilihan…</li>' : '') : '<li class="cb-none">Tidak ada pilihan yang cocok</li>';
    ul.classList.remove('hide');
  };
  const close = () => { ul.classList.add('hide'); if (!cur || inp.value !== cur.label) inp.value = cur ? cur.label : ''; };
  inp.onfocus = () => { inp.select(); paint(); };
  inp.oninput = () => { clearTimeout(timer); timer = setTimeout(paint, 120); };
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!list.length) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; ul.querySelectorAll('li[data-i]').forEach((li, i) => li.classList.toggle('hi', i === hi)); ul.querySelector('.hi')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); if (hi > -1 && list[hi]) { set(list[hi]); ul.classList.add('hide'); inp.blur(); } }
    else if (e.key === 'Escape') { close(); inp.blur(); }
  };
  inp.onblur = () => setTimeout(close, 160);
  ul.onmousedown = e => e.preventDefault();
  ul.onclick = e => { const li = e.target.closest('li[data-i]'); if (!li) return; set(list[+li.dataset.i]); ul.classList.add('hide'); inp.blur(); };
  x.onclick = () => { set(null); inp.focus(); };
  box.querySelector('.cb-arr').onclick = () => inp.focus();
  return { clear: () => set(null, true) };
}

/* ---------- tampilan ---------- */
function open() {
  const el = $('fmBody');
  if (!el.dataset.ready) el.innerHTML = '<p class="mute"><span class="spin"></span> Memuat data formasi…</p>';
  loadIndex().then(idx => {
    if (!idx.events || !idx.events.length) throw new Error('kosong');
    if (!el.dataset.ready) { el.dataset.ready = '1'; ev = idx.events[0]; paintShell(); selectEvent(ev.id); }
  }).catch(() => {
    el.innerHTML = `<div class="card fm-empty"><h2>Data formasi sedang disiapkan</h2><p class="mute">Data diambil otomatis dari portal SSCASN BKN dan akan muncul di sini setelah sinkronisasi pertama selesai. Sementara itu, Anda bisa melihat formasi langsung di portal resmi.</p><a class="btn pri" href="${SSCASN}" target="_blank" rel="noopener">Buka Daftar Formasi SSCASN</a></div>`;
  });
}

function jadwalHTML() {
  const now = Date.now();
  return `<details class="card fm-jadwal"><summary><b>Jadwal seleksi CASN Nasional 2026</b> <span class="small mute">(sumber: beranda SSCASN)</span></summary><ol>${JADWAL.map(([n, a, b]) => {
    const s = new Date(a + 'T00:00:00+07:00'), e = new Date(b + 'T23:59:00+07:00'), st = now > e ? 'lewat' : now >= s ? 'kini' : '';
    return `<li class="${st}"><span>${esc(n)}</span><span>${tglPendek(a)} – ${tglPendek(b)}${st === 'kini' ? ' <em>sedang berlangsung</em>' : ''}</span></li>`; }).join('')}</ol></details>`;
}
function deadline() {
  const end = (window.APP_CONFIG || {}).CASN_DAFTAR_END; if (!end) return '';
  const d = Math.ceil((new Date(end + 'T23:59:00+07:00') - Date.now()) / 864e5), t = new Date(end).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  if (d < 0) return `<p class="fm-dl past">Pendaftaran seleksi sudah ditutup (${t}). Data di bawah tetap berguna untuk memahami peta formasi.</p>`;
  return `<p class="fm-dl"><b>${d === 0 ? 'Hari ini' : d + ' hari lagi'}</b> pendaftaran ditutup, ${t}. Daftar hanya lewat <a href="https://daftar-sscasn.bkn.go.id/login" target="_blank" rel="noopener">portal resmi SSCASN</a>, gratis tanpa biaya.</p>`;
}

function paintShell() {
  const el = $('fmBody');
  el.innerHTML = `<section class="fm-hero"><div><h1>Formasi CPNS</h1><p class="mute">Daftar formasi yang dibuka, diambil dari portal SSCASN BKN dan diperbarui otomatis. Pembaruan terakhir: <b id="fmUpd"></b>.</p></div><a class="btn" href="${SSCASN}" target="_blank" rel="noopener">Sumber: SSCASN BKN ↗</a></section>
    ${deadline()}${jadwalHTML()}
    ${IDX.events.length > 1 ? `<div class="fm-tabs" id="fmEv">${IDX.events.map(e => `<button type="button" class="btn sm" data-ev="${esc(e.id)}">${esc(e.nama)}</button>`).join('')}</div>` : ''}
    <div class="stats" id="fmStats"></div>
    <section class="card fm-peta hide" id="fmPeta"></section>
    <div class="fm-grid2"><section class="card fm-ins"><h2>Kebutuhan per instansi</h2><div id="fmIns"></div></section>
      <section class="card fm-jf"><h2>Jenis formasi</h2><div id="fmJf"></div><div class="fm-tip"><b>Tips memilih formasi</b><ul><li>Pilih <b>pendidikan</b> persis seperti di ijazah; formasi "Semua Jurusan" pada jenjang yang sama ikut muncul.</li><li>Lihat <b>peta persaingan</b>: kebutuhan banyak belum tentu mudah jika pelamarnya juga banyak.</li><li>Ambang batas SKD formasi umum sama (TWK 65, TIU 80, TKP 166), jadi persiapan SKD tetap kunci. <a href="#latihan">Latihan sekarang</a></li></ul></div></section></div>
    <section class="card fm-filter"><h2>Cari formasi yang cocok</h2><p class="small mute" style="margin:-4px 0 10px">Ketik lalu pilih dari daftar. Pilihan menyesuaikan filter lain secara otomatis.</p>
      <div class="fm-f">
        <div class="f"><span>Pendidikan Anda</span><div id="cbPend"></div></div>
        <div class="f"><span>Nama jabatan</span><div id="cbJab"></div></div>
        <div class="f"><span>Lokasi penempatan</span><div id="cbLok"></div></div>
        <label class="f">Instansi<select class="i" id="fmIn"></select></label>
        <label class="f">Jenis formasi<select class="i" id="fmJ"></select></label>
        <label class="f">Urutkan<select class="i" id="fmSort"><option value="keb">Kebutuhan terbanyak</option><option value="ketat">Persaingan instansi paling longgar</option><option value="gaji">Estimasi gaji tertinggi</option><option value="jab">Nama jabatan A–Z</option></select></label>
      </div>
      <div class="row fm-act"><button type="button" class="btn sm" id="fmReset">Reset filter</button><span class="small mute" id="fmCount"></span><span class="sp"></span><button type="button" class="btn sm" id="fmPdf">⬇ Unduh PDF</button><button type="button" class="btn sm" id="fmJpg">⬇ Unduh JPG</button></div>
    </section>
    <div id="fmList"></div>`;
  const ef = $('fmEv'); if (ef) ef.onclick = e => { const b = e.target.closest('[data-ev]'); if (b) selectEvent(b.dataset.ev); };
  const cnt = (map, k) => map.set(k, (map.get(k) || 0) + 1);
  CB.pend = combo($('cbPend'), { ph: 'Ketik jurusan, mis. S-1 Akuntansi', onPick: v => { F.pend = v; apply(); },
    options: () => { const m = new Map(); for (const r of rowsFor('pend')) for (const it of D.pendItems[r[3]]) cnt(m, it); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ v: k, label: titleCase(k), n })); } });
  CB.jab = combo($('cbJab'), { ph: 'Ketik nama jabatan', onPick: v => { F.jab = v; apply(); },
    options: () => { const m = new Map(); for (const r of rowsFor('jab')) cnt(m, D.dc.jab[r[1]]); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ v: k, label: titleCase(k), n })); } });
  CB.lok = combo($('cbLok'), { ph: 'Ketik kota/kabupaten atau unit kerja', onPick: v => { F.lok = v; apply(); },
    options: () => { const m = new Map(); for (const r of rowsFor('lok')) cnt(m, D.units[r[2]]); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ v: { unit: k }, label: k, n })); },
    free: { count: q => rowsFor('lok').filter(r => (D.dc.lok[r[2]] + ' ' + D.dc.ins[r[0]]).toUpperCase().includes(q)).length, v: q => ({ kw: q }), label: t => `Semua lokasi yang memuat "${t}"` } });
  $('fmIn').onchange = () => { F.ins = $('fmIn').value; apply(); };
  $('fmJ').onchange = () => { F.jf = $('fmJ').value; apply(); };
  $('fmSort').onchange = () => { F.sort = $('fmSort').value; apply(); };
  $('fmReset').onclick = resetFilters;
  $('fmPdf').onclick = () => exportPDF();
  $('fmJpg').onclick = () => exportJPG();
  const pickIns = n => { F.ins = n; $('fmIn').value = n; apply(); $('fmList').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('fmIns').onclick = e => { const b = e.target.closest('[data-ins]'); if (!b) return; if (b.dataset.ins === '*') { $('fmIns').classList.toggle('all'); b.textContent = $('fmIns').classList.contains('all') ? 'Ringkas' : 'Lihat semua instansi'; return; } pickIns(b.dataset.ins); };
  $('fmPeta').onclick = e => { const b = e.target.closest('[data-ins]'); if (b) return pickIns(b.dataset.ins); const m = e.target.closest('[data-pmore]'); if (m) { $('fmPeta').classList.toggle('all'); m.textContent = $('fmPeta').classList.contains('all') ? 'Ringkas' : 'Lihat semua instansi'; } };
  $('fmJf').onclick = e => { const b = e.target.closest('[data-jf]'); if (!b) return; F.jf = b.dataset.jf; $('fmJ').value = F.jf; apply(); $('fmList').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('fmList').onclick = e => {
    const m = e.target.closest('[data-more]'); if (m) { shown += PER; paintList(); return; }
    const c = e.target.closest('[data-det]'); if (c) { const card = c.closest('.fm-card'); const open = card.classList.toggle('open'); c.textContent = open ? 'Tutup detail' : 'Lihat detail'; if (open && !card.querySelector('.fm-det')) card.insertAdjacentHTML('beforeend', detailHTML(+card.dataset.r)); }
  };
}
function resetFilters() { Object.assign(F, { pend: null, jab: null, lok: null, ins: '', jf: '' }); Object.values(CB).forEach(c => c.clear()); $('fmIn').value = ''; $('fmJ').value = ''; apply(); }

/* peta persaingan per instansi (data pelamar BKN) */
const lvl = r => r >= 20 ? ['sangat', 'Sangat ketat'] : r >= 8 ? ['ketat', 'Ketat'] : r >= 3 ? ['sedang', 'Sedang'] : ['longgar', 'Longgar'];
function petaHTML() {
  if (!PEL || PEL.event !== ev.nama) return '';
  const rows = ev.instansi.map(x => { const p = pelOf(x.nama); return p ? { ...x, ...p, r: p.pelamar / x.kebutuhan } : null; }).filter(Boolean).sort((a, b) => b.r - a.r);
  const mx = Math.max(...rows.map(x => x.r), 1);
  return `<h2>Peta persaingan per instansi</h2><p class="small mute">${esc(PEL.sumber)}. Total ${num(PEL.total.pelamar)} pelamar, ${num(PEL.total.submit)} sudah submit (${Math.round(PEL.total.submit / PEL.total.pelamar * 100)}%). Rasio = pelamar per 1 kursi kebutuhan; angka terus bertambah sampai pendaftaran ditutup. Jumlah pelamar per jabatan dan lokasi belum dibuka BKN selama pendaftaran; biasanya baru tampil di SSCASN setelah seleksi administrasi (jadwal 5–8 Jan 2027).</p>
    <div class="tbl"><table class="stack fm-pt"><thead><tr><th>Instansi</th><th class="n">Kebutuhan</th><th class="n">Pelamar</th><th class="n">Submit</th><th>Pelamar per kursi</th></tr></thead><tbody>${rows.map((x, i) => { const [c, t] = lvl(x.r); return `<tr class="${i >= 10 ? 'more' : ''}"><td><button type="button" class="fm-link" data-ins="${esc(x.nama)}">${esc(x.nama)}</button></td><td class="n">${num(x.kebutuhan)}</td><td class="n">${num(x.pelamar)}</td><td class="n">${num(x.submit)} <small class="mute">(${Math.round(x.submit / x.pelamar * 100)}%)</small></td><td><div class="fm-r"><span class="tr"><i class="${c}" style="width:${Math.max(3, x.r / mx * 100)}%"></i></span><b>${x.r.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</b><span class="lv ${c}">${t}</span></div></td></tr>`; }).join('')}</tbody></table></div>
    ${rows.length > 10 ? '<button type="button" class="btn sm" data-pmore style="margin-top:8px">Lihat semua instansi</button>' : ''}`;
}

async function selectEvent(id) {
  ev = IDX.events.find(e => e.id === id) || IDX.events[0];
  document.querySelectorAll('#fmEv [data-ev]').forEach(b => b.classList.toggle('pri', b.dataset.ev === ev.id));
  $('fmUpd').textContent = tgl(ev.updated || IDX.updated);
  const pelOn = !!(PEL && PEL.event === ev.nama);
  $('fmStats').innerHTML = `<div class="stat"><b>${num(ev.kebutuhan)}</b><span>total kebutuhan (orang)</span></div><div class="stat"><b>${num(ev.formasi)}</b><span>formasi (jabatan × lokasi)</span></div><div class="stat"><b>${num(ev.instansi.length)}</b><span>instansi</span></div>${pelOn ? `<div class="stat"><b>${num(PEL.total.pelamar)}</b><span>pelamar per ${new Date(PEL.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span></div>` : `<div class="stat"><b>${num(ev.jabatan)}</b><span>nama jabatan</span></div>`}`;
  $('fmPeta').innerHTML = petaHTML(); $('fmPeta').classList.toggle('hide', !pelOn); $('fmPeta').classList.remove('all');
  const mx = Math.max(...ev.instansi.map(x => x.kebutuhan), 1);
  $('fmIns').innerHTML = ev.instansi.map((x, i) => `<button type="button" class="fm-bar${i >= 8 ? ' more' : ''}" data-ins="${esc(x.nama)}"><span class="nm">${esc(x.nama)}</span><span class="tr"><i style="width:${Math.max(2, x.kebutuhan / mx * 100)}%"></i></span><span class="v">${num(x.kebutuhan)}</span></button>`).join('') + (ev.instansi.length > 8 ? `<button type="button" class="btn sm" data-ins="*" style="margin-top:8px">Lihat semua instansi</button>` : '');
  $('fmIns').classList.remove('all');
  const jf = Object.entries(ev.jenis_formasi || {}).sort((a, b) => b[1] - a[1]);
  $('fmJf').innerHTML = jf.map(([k, v]) => `<button type="button" class="fm-chip" data-jf="${esc(k)}"><b>${num(v)}</b> ${esc(titleCase(k))}</button>`).join('');
  $('fmIn').innerHTML = '<option value="">Semua instansi</option>' + [...ev.instansi].sort((a, b) => a.nama.localeCompare(b.nama)).map(x => `<option value="${esc(x.nama)}">${esc(x.nama)} (${num(x.kebutuhan)})</option>`).join('');
  $('fmJ').innerHTML = '<option value="">Semua jenis</option>' + jf.map(([k]) => `<option value="${esc(k)}">${esc(titleCase(k))}</option>`).join('');
  $('fmSort').querySelector('[value=ketat]').disabled = !pelOn; if (!pelOn && F.sort === 'ketat') { F.sort = 'keb'; $('fmSort').value = 'keb'; }
  $('fmList').innerHTML = '<p class="mute"><span class="spin"></span> Memuat daftar formasi…</p>'; $('fmCount').textContent = '';
  loadingEv = ev.id;
  try { await loadEvent(ev); } catch (e) { if (loadingEv === ev.id) $('fmList').innerHTML = `<p class="msg err">Gagal memuat daftar formasi. Coba muat ulang halaman. <a href="${SSCASN}" target="_blank" rel="noopener">Buka SSCASN</a></p>`; return; }
  if (loadingEv !== ev.id) return;
  resetFilters();
}

function apply() {
  if (!D || D.id !== ev.id) return;
  const dc = D.dc, R = D.rows, idx = [];
  for (let i = 0; i < R.length; i++) if (test(R[i])) idx.push(i);
  if (F.sort === 'keb') idx.sort((a, b) => R[b][5] - R[a][5]);
  else if (F.sort === 'ketat') { const c = new Map(); const rr = i => { const k = R[i][0]; if (!c.has(k)) { const p = pelOf(dc.ins[k]), kb = kebOf(dc.ins[k]); c.set(k, p && kb ? p.pelamar / kb : 1e9); } return c.get(k); }; idx.sort((a, b) => rr(a) - rr(b) || R[b][5] - R[a][5]); }
  else if (F.sort === 'gaji') idx.sort((a, b) => (R[b][9] || R[b][8] || 0) - (R[a][9] || R[a][8] || 0));
  else idx.sort((a, b) => dc.jab[R[a][1]].localeCompare(dc.jab[R[b][1]]));
  D.res = idx; shown = PER;
  const keb = idx.reduce((s, i) => s + R[i][5], 0);
  $('fmCount').textContent = `${num(idx.length)} formasi · ${num(keb)} kebutuhan`;
  paintList();
}

function cardHTML(i) {
  const r = D.rows[i], dc = D.dc, pend = splitPend(dc.pend[r[3]]), p = pelOf(dc.ins[r[0]]), k = kebOf(dc.ins[r[0]]);
  const rat = p && k ? p.pelamar / k : null;
  return `<article class="fm-card" data-r="${i}"><div class="fm-top"><div><h3>${esc(dc.jab[r[1]])}</h3><p class="fm-in">${esc(dc.ins[r[0]])}</p></div><div class="fm-keb"><b>${num(r[5])}</b><span>kebutuhan</span></div></div>
    <p class="fm-lok">📍 ${esc(dc.lok[r[2]])}</p>
    <div class="fm-tags"><span class="tag">${esc(titleCase(dc.jf[r[4]]))}</span>${r[8] || r[9] ? `<span class="tag fm-g">${esc(gaji(r[8], r[9]))}/bulan</span>` : ''}${usia(r[6], r[7]) ? `<span class="tag fm-u">Usia ${esc(usia(r[6], r[7]))}</span>` : ''}${rat != null ? `<span class="tag fm-c ${lvl(rat)[0]}" title="Rasio pelamar per kursi di seluruh instansi ini (data BKN)">Persaingan instansi: ${rat.toLocaleString('id-ID', { maximumFractionDigits: 1 })} pelamar/kursi</span>` : ''}</div>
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
    ${r[8] || r[9] ? `<h4>Estimasi penghasilan</h4><p class="fm-job">${esc(gajiFull(r[8], r[9]))} per bulan</p>` : ''}
    ${r[10] > -1 ? `<h4>Deskripsi pekerjaan</h4><p class="fm-job">${esc(dc.job[r[10]])}</p>` : ''}
    ${sy.length ? `<h4>Persyaratan administrasi (${sy.length} dokumen)</h4><ol class="fm-sy">${sy.map(([n, m, j]) => `<li>${esc(n).replace(/\n/g, '<br>')}${j ? ` <span class="tag">Wajib bagi formasi ${esc(titleCase(j))}</span>` : m ? ' <span class="tag">Wajib</span>' : ''}</li>`).join('')}</ol>` : ''}
    <p class="small mute">Selalu cek ulang syarat lengkap di pengumuman resmi instansi dan di <a href="${SSCASN}" target="_blank" rel="noopener">SSCASN</a> sebelum mendaftar.</p></div>`;
}
function paintList() {
  const res = D.res || [];
  if (!res.length) { $('fmList').innerHTML = '<div class="card fm-none"><p><b>Tidak ada formasi yang cocok.</b></p><p class="mute small">Coba hapus salah satu filter. Formasi untuk jenjang yang sama dengan "Semua Jurusan" sudah otomatis ikut dicari.</p></div>'; return; }
  $('fmList').innerHTML = res.slice(0, shown).map(cardHTML).join('') + (shown < res.length ? `<div style="text-align:center;margin:14px 0"><button type="button" class="btn" data-more>Tampilkan ${Math.min(PER, res.length - shown)} formasi lagi</button><p class="small mute" style="margin-top:6px">${num(shown)} dari ${num(res.length)} ditampilkan</p></div>` : '');
}

/* ---------- unduh PDF / JPG (tabel seperti lampiran pengumuman) ---------- */
const CDN = { pdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', at: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js', h2c: 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js' };
const loaded = {};
const load = src => loaded[src] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error('Gagal memuat pustaka unduhan. Periksa koneksi.')); }; document.head.appendChild(s); });
function filterText() {
  const f = [];
  if (F.pend) f.push('Pendidikan: ' + titleCase(F.pend)); if (F.jab) f.push('Jabatan: ' + titleCase(F.jab));
  if (F.lok) f.push('Lokasi: ' + (F.lok.unit != null ? F.lok.unit : 'memuat "' + F.lok.kw.toLowerCase() + '"')); if (F.ins) f.push('Instansi: ' + F.ins); if (F.jf) f.push('Jenis: ' + titleCase(F.jf));
  return f.length ? f.join(' · ') : 'semua formasi';
}
function tableRows(max) {
  const dc = D.dc;
  // daftar pendidikan bisa ratusan jurusan: tampilkan yang cocok dengan filter (atau 12 pertama) lalu "+N lainnya"
  const short = s => { const L = splitPend(s), hit = F.pend ? L.filter(x => pendMatch(norm(x), F.pend)) : [], show = hit.length ? hit : L.slice(0, 12), rest = L.length - show.length;
    return show.join('; ') + (rest > 0 ? ` (+${rest} jurusan lain)` : ''); };
  return D.res.slice(0, max).map((i, n) => { const r = D.rows[i]; return [n + 1, dc.ins[r[0]], dc.jab[r[1]], dc.lok[r[2]], gajiFull(r[8], r[9]), short(dc.pend[r[3]]), r[5], titleCase(dc.jf[r[4]])]; });
}
const fname = ext => `Formasi CPNS ${ev.nama.replace(/[^\w ]+/g, '')} ${new Date().toISOString().slice(0, 10)}.${ext}`;
async function busy(btn, label, fn) { const t = btn.textContent; btn.disabled = true; btn.textContent = label; try { await fn(); } catch (e) { toast(e.message); } btn.disabled = false; btn.textContent = t; }
function exportPDF() {
  if (!D || !D.res || !D.res.length) return toast('Tidak ada formasi untuk diunduh.');
  const MAX = 3000; if (D.res.length > MAX) toast(`PDF memuat ${num(MAX)} formasi pertama. Persempit filter untuk data lainnya.`);
  return busy($('fmPdf'), 'Menyiapkan PDF…', async () => {
    await load(CDN.pdf); await load(CDN.at);
    const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const rows = tableRows(MAX), keb = D.res.slice(0, MAX).reduce((s, i) => s + D.rows[i][5], 0);
    doc.setFontSize(15); doc.setFont('helvetica', 'bold'); doc.text(`Formasi CPNS · ${ev.nama}`, 36, 40);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(`Data SSCASN BKN, diperbarui ${tgl(ev.updated)}. ${num(rows.length)} formasi, ${num(keb)} kebutuhan. Filter: ${filterText()}.`, 770), 36, 56);
    doc.autoTable({ startY: 74, head: [['No', 'Instansi', 'Jabatan / Unit', 'Gaji', 'Pendidikan', 'Kebutuhan']],
      body: rows.map(r => [r[0], r[1], r[2] + '\n' + r[3] + (r[7] !== 'Umum' ? '\n(' + r[7] + ')' : ''), r[4], r[5], r[6]]),
      styles: { fontSize: 7.5, cellPadding: 4, valign: 'top', lineColor: [200, 205, 215], lineWidth: .5 }, headStyles: { fillColor: [27, 47, 107], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [246, 248, 252] },
      columnStyles: { 0: { cellWidth: 26, halign: 'center' }, 1: { cellWidth: 96 }, 2: { cellWidth: 200 }, 3: { cellWidth: 92 }, 4: { cellWidth: 'auto' }, 5: { cellWidth: 52, halign: 'center' } },
      didDrawPage: () => { const n = doc.internal.getNumberOfPages(); doc.setFontSize(8); doc.setTextColor(120); doc.text(`hidayatbelajar.online · Formasi CPNS · halaman ${n}`, 36, doc.internal.pageSize.getHeight() - 16); doc.setTextColor(0); },
      margin: { left: 36, right: 36 } });
    doc.save(fname('pdf'));
  });
}
function exportJPG() {
  if (!D || !D.res || !D.res.length) return toast('Tidak ada formasi untuk diunduh.');
  const MAX = 60; if (D.res.length > MAX) toast(`Gambar memuat ${MAX} formasi pertama. Gunakan PDF untuk daftar lengkap.`);
  return busy($('fmJpg'), 'Menyiapkan gambar…', async () => {
    await load(CDN.h2c);
    const rows = tableRows(MAX), keb = D.res.slice(0, MAX).reduce((s, i) => s + D.rows[i][5], 0);
    const box = document.createElement('div'); box.className = 'fm-shot';
    box.innerHTML = `<h3>Formasi CPNS · ${esc(ev.nama)}</h3><p>Data SSCASN BKN, diperbarui ${esc(tgl(ev.updated))}. ${num(rows.length)} formasi, ${num(keb)} kebutuhan. Filter: ${esc(filterText())}.</p>
      <table><thead><tr><th>No</th><th>Instansi</th><th>Jabatan / Unit</th><th>Gaji</th><th>Pendidikan</th><th>Kebutuhan</th></tr></thead><tbody>${rows.map(r => `<tr><td class="c">${r[0]}</td><td>${esc(r[1])}</td><td><b>${esc(r[2])}</b><br>${esc(r[3])}${r[7] !== 'Umum' ? `<br><i>${esc(r[7])}</i>` : ''}</td><td>${esc(r[4])}</td><td>${esc(r[5])}</td><td class="c">${r[6]}</td></tr>`).join('')}</tbody></table>
      <p class="ft">hidayatbelajar.online · Formasi CPNS</p>`;
    document.body.appendChild(box);
    try {
      const cv = await window.html2canvas(box, { scale: 2, backgroundColor: '#ffffff', logging: false });
      const a = document.createElement('a'); a.href = cv.toDataURL('image/jpeg', 0.9); a.download = fname('jpg'); a.click();
    } finally { box.remove(); }
  });
}

return { open };
})();
