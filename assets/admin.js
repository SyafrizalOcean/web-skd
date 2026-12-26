/* Panel admin: ringkasan, pengguna, hasil tes, bank soal */
window.ADMIN = (() => {
const { $, esc, toast, ask, md, API, S, fmtDate, KIND, withBtn } = APP;
const sb = API.sb;
let tab = 'sum', users = [], atts = [], qFilter = { bank: 'SKD', k: '', s: '' }, detTok = 0, listY = 0;

function open(page = 'admin') {
  const id = (/^admin-hasil-(.+)$/.exec(page) || [])[1], back = !$('admDet').classList.contains('hide');
  $('admMain').classList.toggle('hide', !!id); $('admDet').classList.toggle('hide', !id);
  detTok++; // batalkan pemuatan detail sebelumnya
  if (!API.online) { $('admBody').innerHTML = '<div class="card"><p>Panel admin aktif setelah web terhubung ke Supabase. Ikuti langkah di README untuk mengisi <code>assets/config.js</code>.</p></div>'; return; }
  if (id) { openDetail(id); return; }
  $('admDet').innerHTML = '';
  if (back) { // kembali dari detail: daftar, pencarian, dan posisi gulir tetap seperti semula
    if (tab === 'att' && $('aBody')) { setTimeout(() => scrollTo({ top: listY, behavior: 'instant' })); return; }
    tab = 'att';
  }
  setTab(tab);
}
function setTab(t) {
  tab = t;
  document.querySelectorAll('#admTabs button').forEach(b => b.classList.toggle('pri', b.dataset.a === t));
  $('admBody').onclick = null;
  $('admBody').innerHTML = '<p class="mute"><span class="spin"></span> Memuat…</p>';
  ({ sum: paintSum, users: paintUsers, att: paintAtt, q: paintQ, v: paintV, buy: paintBuy })[t]().catch(e => { $('admBody').innerHTML = `<p class="msg err">${esc(e.message)}</p>`; });
}
document.querySelectorAll('#admTabs button').forEach(b => b.onclick = () => setTab(b.dataset.a));
const must = ({ data, error, count }) => { if (error) throw error; return count ?? data; };

async function loadUsers() {
  const [u, e] = await Promise.all([sb.from('profiles').select('id,full_name,email,role,blocked,created_at').order('created_at', { ascending: false }).limit(2000), sb.from('entitlements').select('user_id,source,expires_at')]);
  users = must(u); const prem = new Map((e.data || []).filter(x => !x.expires_at || new Date(x.expires_at) > new Date()).map(x => [x.user_id, x.source + (x.expires_at ? ' · sampai ' + new Date(x.expires_at).toLocaleDateString('id-ID') : '')]));
  users.forEach(x => x.prem = prem.get(x.id));
}
async function loadAtt() { atts = must(await sb.from('attempts').select('id,user_id,kind,title,score,max_score,passed,duration_sec,created_at,paket:detail->>paket,profiles(full_name,email)').order('created_at', { ascending: false }).limit(1000)); }

/* ---------- ringkasan ---------- */
async function paintSum() {
  await Promise.all([loadUsers(), loadAtt()]);
  const wk = Date.now() - 7 * 864e5, last7 = atts.filter(a => new Date(a.created_at) > wk).length;
  const full = atts.filter(a => a.kind === 'SKD-ALL');
  const by = {}; atts.forEach(a => { const x = (by[a.kind] ||= { n: 0, s: 0, m: 0 }); x.n++; if (a.max_score) { x.s += a.score / a.max_score; x.m++; } });
  const active = new Set(atts.filter(a => new Date(a.created_at) > wk).map(a => a.user_id)).size;
  $('admBody').innerHTML = `<div class="stats">
    <div class="stat"><b>${users.length}</b><span>pengguna terdaftar</span></div>
    <div class="stat"><b>${active}</b><span>pengguna aktif 7 hari</span></div>
    <div class="stat"><b>${last7}</b><span>tes dikerjakan 7 hari</span></div>
    ${simCard(full)}</div>
    <h3 style="margin:24px 0 10px;font-size:20px">Per jenis tes</h3>
    <div class="tbl"><table class="stack"><thead><tr><th>Tes</th><th class="n">Dikerjakan</th><th class="n">Rata-rata nilai</th></tr></thead><tbody>${Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `<tr><td>${esc(KIND[k] || k)}</td><td class="n">${x.n}</td><td class="n">${x.m ? Math.round(x.s / x.m * 100) + '%' : '–'}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">Belum ada data.</td></tr>'}</tbody></table></div>
    <p class="small mute" style="margin-top:10px">Data dihitung dari 1.000 tes terakhir.</p>`;
}

/* kartu simulasi SKD lengkap: tampilkan nilai tertinggi + jumlah lolos, bukan persentase lolos yang sering 0% */
function simCard(full) {
  if (!full.length) return '<div class="stat"><b>–</b><span>belum ada simulasi SKD lengkap</span></div>';
  const best = full.reduce((m, a) => (a.score ?? 0) > (m.score ?? 0) ? a : m, full[0]), lolos = full.filter(a => a.passed).length;
  const pct = best.max_score ? Math.min(100, best.score / best.max_score * 100) : 0, gate = 311 / 550 * 100; // 65 + 80 + 166
  return `<div class="stat sim"><b>${esc(best.score ?? '–')}${best.max_score ? `<small> / ${esc(best.max_score)}</small>` : ''}</b><span>nilai tertinggi simulasi lengkap</span>
    <div class="sim-bar" title="Garis = total ambang batas 311"><i style="width:${pct}%"></i><u style="left:${gate}%"></u></div>
    <em class="${lolos ? 'ok' : ''}">${lolos ? `${lolos} dari ${full.length} lolos ambang batas` : `${full.length} percobaan · belum ada yang lolos`}</em></div>`;
}

/* ---------- pengguna ---------- */
async function paintUsers() {
  await Promise.all([loadUsers(), loadAtt()]);
  const cnt = {}; atts.forEach(a => cnt[a.user_id] = (cnt[a.user_id] || 0) + 1);
  $('admBody').innerHTML = `<div class="toolbar"><input class="i" id="uSearch" placeholder="Cari nama atau email" type="search"></div><div class="tbl"><table class="stack"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Terdaftar</th><th class="n">Tes</th><th>Aksi</th></tr></thead><tbody id="uBody"></tbody></table></div>`;
  const paint = () => {
    const q = $('uSearch').value.toLowerCase();
    $('uBody').innerHTML = users.filter(u => !q || (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)).map(u => `<tr>
      <td><b>${esc(u.full_name || '–')}</b>${u.blocked ? ' <span class="tag" style="color:var(--bad)">diblokir</span>' : ''}${u.prem ? ` <span class="tag" title="${esc(u.prem)}">Premium</span>` : ''}</td><td>${esc(u.email)}</td>
      <td>${u.role === 'admin' ? '<span class="tag">Admin</span>' : 'Peserta'}</td><td>${esc(fmtDate(u.created_at))}</td><td class="n">${cnt[u.id] || 0}</td>
      <td><div class="row">${u.id === S.user.id ? '<span class="mute small">Akun Anda</span>' : `<button class="btn sm" data-prem="${u.id}">${u.prem ? 'Cabut premium' : 'Beri premium'}</button><button class="btn sm" data-role="${u.id}">${u.role === 'admin' ? 'Jadikan peserta' : 'Jadikan admin'}</button><button class="btn sm" data-block="${u.id}">${u.blocked ? 'Aktifkan' : 'Blokir'}</button>`}</div></td></tr>`).join('') || '<tr><td colspan="6" class="mute">Tidak ada pengguna.</td></tr>';
  };
  $('uSearch').oninput = paint; paint();
  $('uBody').onclick = e => {
    const r = e.target.closest('[data-role]'), b = e.target.closest('[data-block]'), pm = e.target.closest('[data-prem]');
    if (pm) { const u = users.find(x => x.id === pm.dataset.prem), to = !u.prem; ask(to ? 'Beri akses premium?' : 'Cabut akses premium?', `${u.full_name || u.email} ${to ? 'akan mendapat akses premium Try Out selama 1 tahun tanpa kode.' : 'tidak bisa lagi membuka konten premium.'}`, async () => { try { must(await sb.rpc('admin_set_premium', { uid: u.id, on_off: to })); toast('Akses diperbarui.'); paintUsers(); } catch (x) { toast(x.message); } }); }
    if (r) { const u = users.find(x => x.id === r.dataset.role), to = u.role === 'admin' ? 'user' : 'admin'; ask(to === 'admin' ? 'Jadikan admin?' : 'Cabut akses admin?', `${u.full_name || u.email} ${to === 'admin' ? 'akan bisa melihat semua data pengguna dan mengubah bank soal.' : 'akan kembali menjadi peserta biasa.'}`, async () => { try { must(await sb.rpc('admin_set_role', { uid: u.id, new_role: to })); toast('Peran diperbarui.'); paintUsers(); } catch (x) { toast(x.message); } }); }
    if (b) { const u = users.find(x => x.id === b.dataset.block), to = !u.blocked; ask(to ? 'Blokir pengguna?' : 'Aktifkan pengguna?', to ? `${u.full_name || u.email} tidak akan bisa masuk ke aplikasi.` : `${u.full_name || u.email} akan bisa masuk kembali.`, async () => { try { must(await sb.rpc('admin_set_blocked', { uid: u.id, is_blocked: to })); toast(to ? 'Pengguna diblokir.' : 'Pengguna diaktifkan.'); paintUsers(); } catch (x) { toast(x.message); } }); }
  };
}

/* ---------- hasil tes ---------- */
async function paintAtt() {
  await loadAtt();
  const kinds = [...new Set(atts.map(a => a.kind))];
  $('admBody').innerHTML = `<div class="toolbar"><input class="i" id="aSearch" type="search" placeholder="Cari nama atau email"><select class="i" id="aKind" style="flex:0 1 220px"><option value="">Semua tes</option>${kinds.map(k => `<option value="${esc(k)}">${esc(KIND[k] || k)}</option>`).join('')}</select></div>
    <div class="tbl"><table class="stack"><thead><tr><th>Waktu</th><th>Peserta</th><th>Tes</th><th class="n">Nilai</th><th>Hasil</th><th></th></tr></thead><tbody id="aBody"></tbody></table></div>`;
  const paint = () => {
    const q = $('aSearch').value.toLowerCase(), k = $('aKind').value;
    $('aBody').innerHTML = atts.filter(a => (!k || a.kind === k) && (!q || (a.profiles?.full_name || '').toLowerCase().includes(q) || (a.profiles?.email || '').toLowerCase().includes(q))).slice(0, 300).map(a => `<tr>
      <td>${esc(fmtDate(a.created_at))}</td><td>${esc(a.profiles?.full_name || '–')}<br><span class="small mute">${esc(a.profiles?.email || '')}</span></td><td>${esc(KIND[a.kind] || a.kind)}</td>
      <td class="n">${a.max_score ? esc(a.score) + ' / ' + esc(a.max_score) : a.score != null ? esc(a.score) : '–'}</td><td>${a.passed === true ? '<b style="color:var(--ok)">Lolos</b>' : a.passed === false ? '<b style="color:var(--bad)">Belum</b>' : '–'}</td>
      <td><div class="row"><button class="btn sm" data-see="${a.id}">Detail</button><button class="btn sm" data-del="${a.id}">Hapus</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="mute">Tidak ada data.</td></tr>';
  };
  $('aSearch').oninput = paint; $('aKind').onchange = paint; paint();
  $('aBody').onclick = e => {
    const s = e.target.closest('[data-see]'), d = e.target.closest('[data-del]');
    if (s) { listY = scrollY; location.hash = 'admin-hasil-' + s.dataset.see; }
    if (d) ask('Hapus hasil tes ini?', 'Data yang dihapus tidak bisa dikembalikan.', async () => { try { must(await sb.from('attempts').delete().eq('id', d.dataset.del)); atts = atts.filter(x => x.id !== d.dataset.del); paint(); toast('Hasil tes dihapus.'); } catch (x) { toast(x.message); } }, 'Hapus');
  };
}


/* ---------- detail hasil tes: nilai, analisis per materi, dan jawaban per soal ---------- */
const L = 'ABCDE';
/* soal generator TIU dibuat ulang dari seed yang tercatat di id soal (id tanpa nomor urut terakhir) */
function genMap(paket, ids) {
  const m = new Map(), add = qs => qs.forEach(q => m.set(q.id.replace(/-\d+$/, ''), q));
  const gids = ids.filter(id => String(id).startsWith('gen-'));
  if (!gids.length || !window.GEN) return m;
  const P = String(paket || '');
  try {
    if (/^TO\d+$/.test(P)) { const n = +P.slice(2); add(GEN.make(['Figural'], 12, 9000 + n * 37)); add(GEN.make(['Penalaran matriks'], 6, 9500 + n * 37)); }
    else if (/^\d+$/.test(P)) { add(GEN.paketTIU(EXAM.SEED(+P))); if (+P === 1 && GEN.paket1) add(GEN.paket1(EXAM.SEED(1))); if (GEN.paketTIU1) add(GEN.paketTIU1(EXAM.SEED(+P))); } // versi 2 dan versi lama
    else if (P === 'A') { const seeds = [...new Set(gids.map(id => id.split('-')[2]).filter(x => /^\d+$/.test(x)))].map(Number);
      const v2 = seeds.filter(x => x >= 2e9); if (v2.length && GEN.acak) add(GEN.acak(Math.min(...v2)));
      seeds.filter(x => x < 2e9).forEach(sd => add(GEN.make(Object.keys(GEN.GROUPS), 18, sd))); }
  } catch (e) { console.warn(e); }
  return m;
}
const qTxt = (q, v) => APP.rich(q.src === 'db' ? esc(v || '') : (v || ''));
function qStatus(q, a) {
  if (a === null || a === undefined) return { c: 'kosong', t: 'Tidak dijawab' };
  if (q.k === 'TKP' || q.s) { const p = q.s[a]; return { c: p === 5 ? 'benar' : p >= 3 ? 'cukup' : 'salah', t: p + ' poin' }; }
  return a === q.a ? { c: 'benar', t: 'Benar' } : { c: 'salah', t: 'Salah' };
}
/* halaman detail (#admin-hasil-<id>): tampilannya sama dengan saat peserta membuka riwayatnya sendiri */
const ATT_COLS = 'id,user_id,kind,title,score,max_score,passed,duration_sec,created_at,profiles(full_name,email),detail';
async function openDetail(id) {
  const box = $('admDet'), tok = detTok;
  box.innerHTML = `<div class="row" style="margin-bottom:14px"><a class="btn sm" href="#admin">← Kembali ke hasil tes</a></div><div id="admDetB"><p class="mute"><span class="spin"></span> Memuat detail…</p></div>`;
  try {
    const a = must(await sb.from('attempts').select(ATT_COLS).eq('id', id).maybeSingle());
    if (tok !== detTok) return; // admin sudah membuka halaman lain
    if (!a) { $('admDetB').innerHTML = '<p class="msg err">Hasil tes tidak ditemukan. Mungkin sudah dihapus.</p>'; return; }
    await renderDetail(a, tok);
  } catch (x) { console.error(x); if (tok === detTok) $('admDetB').innerHTML = `<p class="msg err">Detail gagal ditampilkan: ${esc(x.message || x)}</p>`; }
}
async function userTO(uid) { return must(await sb.from('attempts').select('id,title,score,created_at,materi:detail->materi,per_materi:detail->per_materi,paket:detail->paket').eq('user_id', uid).eq('kind', 'TO').order('created_at', { ascending: true }).limit(60)); }
async function renderDetail(a, tok) {
  const body = $('admDetB'), det = a.detail || {}, viol = Array.isArray(det.pelanggaran) ? det.pelanggaran.length : null;
  const tgl = new Date(a.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const info = [tgl, a.duration_sec && Math.round(a.duration_sec / 60) + ' menit', viol != null && 'pelanggaran pengawasan: ' + viol, a.passed === true ? 'Lolos semua ambang batas' : a.passed === false && 'Belum lolos ambang batas'].filter(Boolean).join(' · ');
  const head = `<section class="verdict"><div><h1>${esc(a.title || KIND[a.kind] || a.kind)}</h1><p><b>${esc(a.profiles?.full_name || 'Peserta')}</b> · ${esc(a.profiles?.email || '')}</p><p>${esc(info)}</p></div>${a.score != null ? `<div class="total">${esc(a.score)}${a.max_score ? `<small>dari ${esc(a.max_score)} poin</small>` : ''}</div>` : ''}</section>`;
  let h = '';
  if (!det.subtes && (det.per_aspek || det.per_materi)) h += `<div class="an-box" style="margin-top:18px"><h3>Rincian</h3><ul>${Object.entries(det.per_aspek || det.per_materi).map(([k, v]) => `<li><b>${esc(k)}</b>: ${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</li>`).join('')}</ul></div>`;
  const jw = Array.isArray(det.jawaban) ? det.jawaban : [];
  if (jw.length) {
    if (!S.banks.SKD) await APP.loadBanks();
    if (tok !== detTok) return;
    const bank = new Map([...(S.banks.SKD || []), ...(S.banks.KOG || [])].map(q => [q.id, q])), gm = genMap(det.paket, jw.map(x => x[0])), saved = det.soal || {};
    const items = jw.map(([id, ans], i) => { const q = bank.get(id) || (saved[id] && Array.isArray(saved[id].o) ? { id, ...saved[id] } : null) || gm.get(String(id).replace(/-\d+$/, '')); return { i, id, ans, q, st: q ? qStatus(q, ans) : { c: 'na', t: 'Soal tidak tersedia' } }; });
    const cnt = c => items.filter(x => x.st.c === c).length, secs = [...new Set(items.filter(x => x.q).map(x => x.q.k))];
    h += `<h3 class="hd-h">Jawaban per soal</h3><p class="small mute">Urutan sesuai yang dikerjakan peserta. Pilihan ditampilkan dalam urutan asli (di layar peserta urutannya diacak).</p>
      <div class="hd-f" id="hdF"><button class="btn sm on" data-f="all">Semua (${items.length})</button><button class="btn sm" data-f="benar">Benar (${cnt('benar')})</button><button class="btn sm" data-f="salah">Salah / kurang (${cnt('salah') + cnt('cukup')})</button><button class="btn sm" data-f="kosong">Kosong (${cnt('kosong')})</button>${secs.map(k => `<button class="btn sm" data-f="k:${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <div class="hd-grid">${items.map(x => `<a href="#hdq${x.i}" class="${x.st.c}" title="${esc(x.st.t)}">${x.i + 1}</a>`).join('')}</div>
      <div id="hdQ">${items.map(x => {
        const q = x.q;
        if (!q) return `<article class="hd-q na" data-c="na" id="hdq${x.i}"><div class="qno">Nomor ${x.i + 1} · <span class="hd-st na">${x.st.t}</span></div><p class="small mute">${String(x.id).startsWith('gen-') ? 'Soal hitungan acak dari generator pada tes lama, isinya tidak tersimpan.' : 'Soal ' + esc(x.id) + ' sudah dihapus dari bank soal.'} Jawaban peserta: ${x.ans == null ? 'kosong' : 'pilihan ke-' + (x.ans + 1)}.</p></article>`;
        const tkp = !!q.s && q.k === 'TKP';
        return `<article class="hd-q" data-c="${x.st.c}" data-k="${esc(q.k)}" id="hdq${x.i}"><div class="qno">${esc(q.k)} · Nomor ${x.i + 1}${q.t ? ' · ' + esc(q.t) : ''} · <span class="hd-st ${x.st.c}">${esc(x.st.t)}</span></div>
          <div class="qtext">${qTxt(q, q.q)}</div>${q.fig ? `<div class="qfig">${q.fig}</div>` : ''}
          ${q.o.map((o, j) => { const key = tkp ? q.s[j] === 5 : j === q.a, mine = x.ans === j; return `<div class="ch${key ? ' right' : mine ? ' wrong' : ''}${mine ? ' mine' : ''}"><span class="b">${L[j]}</span>${q.fo ? o : `<span>${qTxt(q, o)}</span>`}<span class="pt">${tkp ? q.s[j] + ' poin' : ''}${mine ? (key ? ' ✓ jawaban peserta' : ' ✗ jawaban peserta') : key && !tkp ? ' · kunci' : ''}</span></div>`; }).join('')}
          ${q.e ? `<details class="hd-exp"><summary>Pembahasan</summary><div class="exp">${qTxt(q, q.e)}</div></details>` : ''}</article>`;
      }).join('')}</div>`;
  } else if (det.subtes || a.kind === 'TOPIK') h += `<p class="msg" style="margin-top:14px">Daftar jawaban per soal tidak tercatat untuk tes ini.${a.kind === 'TOPIK' ? ' Latihan materi baru menyimpan jawaban per soal mulai 16 Des 2026; tes sebelum itu hanya punya rekap di atas.' : ''}</p>`;
  if (!det.subtes && !jw.length && a.kind !== 'TOPIK') { const d = { ...det }; h += `<details style="margin-top:14px"><summary>Data tes</summary><pre class="hd-raw">${esc(JSON.stringify(d, null, 2))}</pre></details>`; }
  if (tok !== detTok) return;
  body.innerHTML = head;
  if (window.ANALISIS && det.subtes) ANALISIS.adminView(body, a, det, () => userTO(a.user_id));
  if (h) body.insertAdjacentHTML('beforeend', `<div class="hd-page">${h}</div>`);
  const f = $('hdF');
  if (f) f.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; f.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const v = b.dataset.f;
    body.querySelectorAll('.hd-q').forEach(el => { const c = el.dataset.c; el.classList.toggle('hide', !(v === 'all' || (v === 'salah' ? c === 'salah' || c === 'cukup' : v.startsWith('k:') ? el.dataset.k === v.slice(2) : c === v))); }); };
  body.querySelectorAll('.hd-grid a').forEach(x => x.onclick = e => { e.preventDefault(); const t = body.querySelector(x.getAttribute('href')); if (t) { t.classList.remove('hide'); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
}

/* ---------- pembelian lynk.id (otomatis lewat webhook) ---------- */
async function paintBuy() {
  const [o, l, u] = await Promise.all([sb.from('lynk_orders').select('ref_id,email,name,phone,product,amount,status,created_at,granted_at,user_id').order('created_at', { ascending: false }).limit(500),
    sb.from('lynk_logs').select('received_at,ok,note,ref_id').order('received_at', { ascending: false }).limit(30), loadUsers()]);
  const orders = must(o), logs = l.data || [];
  const pend = orders.filter(x => x.status === 'pending').length;
  const rp = n => n == null ? '–' : 'Rp' + Number(n).toLocaleString('id-ID');
  $('admBody').innerHTML = `<div class="stats"><div class="stat"><b>${orders.length}</b><span>pembelian tercatat</span></div><div class="stat"><b>${orders.length - pend}</b><span>akses sudah aktif</span></div><div class="stat"><b>${pend}</b><span>menunggu pembeli masuk</span></div></div>
    <p class="small mute" style="margin:12px 0">Status <b>menunggu</b> berarti belum ada akun terverifikasi dengan email pembeli. Akses akan aktif otomatis saat pembeli mendaftar/masuk dengan email itu, atau Anda bisa memberikannya ke akun lain bila pembeli memakai email berbeda.</p>
    <div class="tbl"><table class="stack"><thead><tr><th>Waktu</th><th>Pembeli</th><th>Produk</th><th class="n">Nominal</th><th>Status</th><th></th></tr></thead><tbody>${orders.map(x => `<tr>
      <td class="small">${esc(fmtDate(x.created_at))}</td><td><b>${esc(x.name || '–')}</b><br><span class="small mute">${esc(x.email || '')}${x.phone ? ' · ' + esc(x.phone) : ''}</span></td>
      <td class="small">${esc(x.product || '')}</td><td class="n">${rp(x.amount)}</td>
      <td>${x.status === 'granted' ? '<b style="color:var(--ok)">Aktif</b>' : '<span style="color:var(--bad)">Menunggu</span>'}</td>
      <td>${x.status === 'pending' ? `<button class="btn sm" data-assign="${esc(x.ref_id)}">Berikan ke akun…</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mute">Belum ada pembelian dari lynk.id.</td></tr>'}</tbody></table></div>
    <h3 style="margin:22px 0 8px;font-size:18px">Log webhook terakhir</h3>
    <div class="tbl"><table class="stack"><thead><tr><th>Waktu</th><th>Hasil</th><th>Ref</th></tr></thead><tbody>${logs.map(g => `<tr><td class="small">${esc(fmtDate(g.received_at))}</td><td>${g.ok ? '' : '<b style="color:var(--bad)">Gagal: </b>'}${esc(g.note || '')}</td><td class="small">${esc(g.ref_id || '')}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">Belum ada notifikasi masuk. Pastikan URL webhook sudah disimpan di dashboard lynk.id.</td></tr>'}</tbody></table></div>`;
  $('admBody').onclick = e => {
    const b = e.target.closest('[data-assign]'); if (!b) return;
    const em = prompt('Email akun penerima akses (harus sudah terdaftar di web):'); if (!em) return;
    const u = users.find(x => (x.email || '').toLowerCase() === em.trim().toLowerCase());
    if (!u) return toast('Akun dengan email itu tidak ditemukan.');
    ask('Berikan akses premium?', `Pesanan ini akan diberikan kepada ${u.full_name || u.email} (1 tahun).`, async () => { try { must(await sb.rpc('admin_assign_lynk_order', { p_ref: b.dataset.assign, uid: u.id })); toast('Akses diberikan.'); paintBuy(); } catch (x) { toast(x.message); } });
  };
}

/* ---------- kode akses (voucher) ---------- */
let vFilter = '';
async function paintV() {
  const [vs, us] = await Promise.all([sb.from('vouchers').select('*').order('created_at', { ascending: false }).limit(2000), sb.from('profiles').select('id,full_name,email').limit(5000)]);
  const list = must(vs), who = new Map((us.data || []).map(u => [u.id, u]));
  const fmt = c => 'HB-' + c.slice(2, 6) + '-' + c.slice(6, 10) + '-' + c.slice(10, 14);
  const used = list.filter(v => v.used_by).length, free = list.filter(v => !v.used_by && !v.revoked).length;
  const batches = [...new Set(list.map(v => v.batch).filter(Boolean))];
  $('admBody').innerHTML = `<div class="card sendcard" style="margin-bottom:16px"><h3 style="font-size:19px;margin-bottom:6px">Kirim kode ke pembeli</h3>
      <p class="small mute">Ada pesanan baru di lynk.id? Isi nama pembeli, lalu salin pesan atau langsung kirim lewat WhatsApp. Kode yang diambil otomatis diberi catatan nama pembeli agar tidak terkirim dua kali.</p>
      <form id="vSend" class="row" style="margin-top:12px;align-items:end"><label class="f" style="flex:1 1 220px">Nama / email pembeli<input class="i" id="vBuyer" placeholder="mis. Budi · budi@gmail.com" maxlength="80" required></label>
      <label class="f" style="flex:0 1 190px">No. WhatsApp (opsional)<input class="i" id="vWa" placeholder="08xxxxxxxxxx" inputmode="tel" maxlength="20"></label><button class="btn pri" id="vSendBtn">Ambil kode</button></form>
      <div id="vMsg"></div></div>
    <div class="card" style="margin-bottom:16px"><h3 style="font-size:19px;margin-bottom:6px">Buat kode baru</h3>
      <p class="small mute">Untuk menyiapkan stok kode sekaligus. Setiap kode unik, sekali pakai, dan langsung terkunci ke akun pertama yang menukarkannya. Kirim satu kode untuk satu pembeli.</p>
      <form id="vGen" class="row" style="margin-top:12px;align-items:end"><label class="f" style="flex:0 1 120px">Jumlah<input class="i" id="vN" type="number" min="1" max="500" value="10" required></label>
      <label class="f" style="flex:1 1 200px">Label batch (opsional)<input class="i" id="vBatch" placeholder="mis. lynk-des-2026" maxlength="40"></label><button class="btn pri" id="vGo">Buat kode</button></form>
      <div id="vNew"></div></div>
    <div class="stats"><div class="stat"><b>${list.length}</b><span>kode dibuat</span></div><div class="stat"><b>${free}</b><span>belum dipakai</span></div><div class="stat"><b>${used}</b><span>sudah dipakai</span></div></div>
    <div class="toolbar" style="margin-top:16px"><input class="i" id="vSearch" type="search" placeholder="Cari kode, catatan, atau email"><select class="i" id="vSt" style="flex:0 1 170px"><option value="">Semua status</option><option value="free">Belum dipakai</option><option value="used">Sudah dipakai</option><option value="rev">Dicabut</option></select>
      <select class="i" id="vB" style="flex:0 1 190px"><option value="">Semua batch</option>${batches.map(b => `<option>${esc(b)}</option>`).join('')}</select><button class="btn" id="vCopy">Salin yang tampil</button><button class="btn" id="vCsv">Unduh CSV</button></div>
    <div class="tbl vlist"><table class="stack"><thead><tr><th>Kode</th><th>Batch / catatan</th><th>Status</th><th>Dibuat</th><th></th></tr></thead><tbody id="vBody"></tbody></table></div>`;
  let shown = [];
  const status = v => v.revoked ? 'rev' : v.used_by ? 'used' : 'free';
  const paint = () => {
    const q = $('vSearch').value.toLowerCase().replace(/[^a-z0-9@. ]/g, ''), st = $('vSt').value, b = $('vB').value;
    shown = list.filter(v => (!st || status(v) === st) && (!b || v.batch === b) && (!q || v.code.toLowerCase().includes(q.replace(/[^a-z0-9]/g, '')) || (v.note || '').toLowerCase().includes(q) || (who.get(v.used_by)?.email || '').toLowerCase().includes(q)));
    $('vBody').innerHTML = shown.slice(0, 500).map(v => { const u = who.get(v.used_by); return `<tr><td><code>${fmt(v.code)}</code></td>
      <td>${esc(v.batch || '–')}${v.note ? `<br><span class="small mute">${esc(v.note)}</span>` : ''}</td>
      <td>${v.revoked ? '<span style="color:var(--bad)">Dicabut</span>' : u ? `<b>Dipakai</b><br><span class="small mute">${esc(u.full_name || u.email)} · ${esc(fmtDate(v.used_at))}</span>` : 'Belum dipakai'}</td>
      <td class="small">${esc(fmtDate(v.created_at))}</td>
      <td><div class="row"><button class="btn sm" data-cp="${v.code}">Salin</button>${v.used_by || v.revoked ? '' : `<button class="btn sm" data-msg="${v.code}">Salin pesan</button>`}<button class="btn sm" data-nt="${v.code}">Catatan</button>${v.revoked ? '' : `<button class="btn sm" data-rv="${v.code}">Cabut</button>`}</div></td></tr>`; }).join('') || '<tr><td colspan="5" class="mute">Belum ada kode.</td></tr>';
  };
  ['vSearch', 'vSt', 'vB'].forEach(id => $(id).oninput = paint); paint();
  const site = (window.APP_CONFIG?.SITE_URL || location.href.split('#')[0]).replace(/#.*$/, '');
  const msg = (code, name) => `Halo${name ? ' ' + name : ''}, terima kasih sudah membeli akses premium HidayatBelajar SKD (berlaku 1 tahun sejak kode dipakai).\n\nKode akses Anda: ${code}\n\nCara memakai:\n1. Buka ${site}\n2. Daftar atau masuk dengan email Anda\n3. Buka menu Try Out SKD, masukkan kode, lalu klik Pakai kode\n\nKode hanya bisa dipakai untuk 1 akun. Jangan bagikan kode ini ke orang lain. Selamat berlatih!`;
  const waNum = n => { n = (n || '').replace(/\D/g, ''); return n.startsWith('0') ? '62' + n.slice(1) : n; };
  const copy = t => navigator.clipboard.writeText(t).then(() => toast('Disalin.'), () => toast('Gagal menyalin.'));
  $('vCopy').onclick = () => copy(shown.map(v => fmt(v.code)).join('\n'));
  $('vCsv').onclick = () => {
    const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    const csv = ['kode,batch,catatan,status,dipakai_oleh,dipakai_pada,dibuat'].concat(shown.map(v => [fmt(v.code), v.batch, v.note, { free: 'belum dipakai', used: 'dipakai', rev: 'dicabut' }[status(v)], who.get(v.used_by)?.email, v.used_at, v.created_at].map(q).join(','))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'kode-akses-hidayatbelajar.csv'; a.click();
  };
  $('vSend').onsubmit = e => { e.preventDefault(); withBtn($('vSendBtn'), async () => {
    const name = $('vBuyer').value.trim(), wa = waNum($('vWa').value);
    let v = [...list].reverse().find(x => !x.used_by && !x.revoked && !x.note);
    try {
      if (!v) { const c = must(await sb.rpc('admin_generate_vouchers', { n: 1, p_batch: 'otomatis' })); v = { code: c[0].replace(/-/g, '') }; }
      must(await sb.rpc('admin_voucher_note', { p_code: v.code, p_note: name + (wa ? ' · ' + wa : '') + ' · dikirim ' + new Date().toLocaleDateString('id-ID') }));
      const text = msg(fmt(v.code), name.split(/[ ·@]/)[0]);
      await paintV();
      $('vMsg').innerHTML = `<p class="msg ok" style="margin-top:12px">Kode <code>${fmt(v.code)}</code> disiapkan untuk ${esc(name)}.</p><textarea class="i" readonly rows="9" id="vMsgT" style="margin-top:8px">${esc(text)}</textarea>
        <div class="row" style="margin-top:8px"><button class="btn sm pri" id="vMsgCp">Salin pesan</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(text)}">Kirim lewat WhatsApp</a><button class="btn sm" id="vCodeCp">Salin kode saja</button></div>`;
      $('vMsgCp').onclick = () => copy(text); $('vCodeCp').onclick = () => copy(fmt(v.code));
      $('vBuyer').value = ''; $('vWa').value = '';
    } catch (x) { toast(x.message); }
  }); };
  $('vGen').onsubmit = e => { e.preventDefault(); withBtn($('vGo'), async () => {
    try {
      const codes = must(await sb.rpc('admin_generate_vouchers', { n: +$('vN').value, p_batch: $('vBatch').value.trim() || null }));
      const txt = codes.join('\n');
      await paintV();
      $('vNew').innerHTML = `<p class="msg ok" style="margin-top:12px">${codes.length} kode baru dibuat.</p><textarea class="i" readonly rows="${Math.min(codes.length, 8)}" style="margin-top:8px;font-family:ui-monospace,monospace">${esc(txt)}</textarea><button class="btn sm" id="vCpNew" style="margin-top:8px">Salin semua kode baru</button>`;
      $('vCpNew').onclick = () => copy(txt);
    } catch (x) { toast(x.message); }
  }); };
  $('vBody').onclick = e => {
    const c = e.target.closest('[data-cp]'), n = e.target.closest('[data-nt]'), r = e.target.closest('[data-rv]');
    if (c) copy(fmt(c.dataset.cp));
    const mg = e.target.closest('[data-msg]'); if (mg) { const v = list.find(x => x.code === mg.dataset.msg); copy(msg(fmt(v.code), (v.note || '').split(/[ ·@]/)[0])); }
    if (n) { const v = list.find(x => x.code === n.dataset.nt); const t = prompt('Catatan untuk ' + fmt(v.code) + ' (mis. nama/email pembeli):', v.note || ''); if (t === null) return;
      sb.rpc('admin_voucher_note', { p_code: v.code, p_note: t.trim() }).then(({ error }) => { if (error) return toast(error.message); v.note = t.trim(); paint(); toast('Catatan disimpan.'); }); }
    if (r) ask('Cabut kode ini?', 'Kode tidak bisa dipakai lagi. Jika sudah dipakai, akses premium akun tersebut juga dicabut.', async () => { try { must(await sb.rpc('admin_revoke_voucher', { p_code: r.dataset.rv })); toast('Kode dicabut.'); paintV(); } catch (x) { toast(x.message); } }, 'Cabut');
  };
}

/* ---------- bank soal ---------- */
const SECS = { SKD: ['TWK', 'TIU', 'TKP'], KOG: ['Verbal', 'Numerik', 'Logika', 'Spasial'] };
async function paintQ() {
  await APP.loadBanks();
  const bank = qFilter.bank, list = S.banks[bank];
  $('admBody').innerHTML = `<div class="toolbar">
    <select class="i" id="qBank" style="flex:0 1 200px"><option value="SKD">Bank SKD</option><option value="KOG">Bank psikotes kognitif</option></select>
    <select class="i" id="qSec" style="flex:0 1 160px"><option value="">Semua bagian</option>${SECS[bank].map(k => `<option>${k}</option>`).join('')}</select>
    <input class="i" id="qSearch" type="search" placeholder="Cari teks soal"><button class="btn pri" id="qAdd">Tambah soal</button></div>
    <p class="small mute" id="qInfo"></p><div class="tbl"><table class="stack"><thead><tr><th>ID</th><th>Bagian</th><th>Soal</th><th>Status</th><th></th></tr></thead><tbody id="qBody"></tbody></table></div>`;
  $('qBank').value = bank; $('qSec').value = qFilter.k; $('qSearch').value = qFilter.s;
  const paint = () => {
    qFilter.k = $('qSec').value; qFilter.s = $('qSearch').value;
    const s = qFilter.s.toLowerCase(), f = list.filter(q => (!qFilter.k || q.k === qFilter.k) && (!s || (q.q || '').toLowerCase().includes(s)));
    const cnt = SECS[bank].map(k => `${k} ${list.filter(q => q.k === k && q.active !== false).length}`).join(' · ');
    $('qInfo').textContent = `Soal aktif: ${cnt}. Soal bawaan yang diedit disimpan sebagai salinan di database.`;
    $('qBody').innerHTML = f.map(q => `<tr><td class="small">${esc(q.id)}</td><td>${esc(q.k)}${q.p > 100 ? ' · Try Out ' + (q.p - 100) : q.p ? ' · Paket ' + q.p : q.p === 0 ? ' · Contoh materi' : ' · Acak'}${q.prem ? ' <span class="tag">premium</span>' : ''}<br><span class="small mute">${esc(q.t || '')}</span></td><td>${esc((q.q || '').slice(0, 140))}${(q.q || '').length > 140 ? '…' : ''}${q.fo ? ' <span class="tag">gambar</span>' : ''}${q.src === 'db' ? ' <span class="tag">diedit</span>' : ''}</td>
      <td>${q.active === false ? '<span class="mute">Nonaktif</span>' : 'Aktif'}</td><td><button class="btn sm" data-ed="${esc(q.id)}">${q.fo ? 'Atur' : 'Edit'}</button></td></tr>`).join('') || '<tr><td colspan="5" class="mute">Tidak ada soal.</td></tr>';
  };
  $('qBank').onchange = () => { qFilter = { bank: $('qBank').value, k: '', s: '' }; paintQ(); };
  $('qSec').onchange = paint; $('qSearch').oninput = paint; paint();
  $('qAdd').onclick = () => edit(null, bank);
  $('qBody').onclick = e => { const b = e.target.closest('[data-ed]'); if (b) edit(list.find(q => q.id === b.dataset.ed), bank); };
}
function edit(q, bank) {
  const isNew = !q, fo = q && q.fo, tkp = (k) => k === 'TKP';
  q = q || { id: (bank === 'SKD' ? 'skd' : 'kog') + '-' + Date.now().toString(36), k: SECS[bank][0], t: '', q: '', o: ['', '', '', '', ''], a: 0, s: [5, 4, 3, 2, 1], e: '', active: true };
  const body = $('qDlgB');
  $('qDlgT').textContent = isNew ? 'Tambah soal' : 'Edit soal ' + q.id;
  if (fo) {
    body.innerHTML = `<p class="mute">Soal bergambar hanya bisa diaktifkan atau dinonaktifkan dari sini.</p><label class="opts"><input type="checkbox" id="qeAct" ${q.active !== false ? 'checked' : ''}> Soal aktif</label>`;
  } else {
    body.innerHTML = `<div class="qedit">
      <div class="two"><label class="f">Bagian<select class="i" id="qeK">${SECS[bank].map(k => `<option ${k === q.k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="f">Materi<input class="i" id="qeT" value="${esc(q.t || '')}" placeholder="mis. Pancasila"></label>
      <label class="f" style="align-self:end"><span class="row"><input type="checkbox" id="qeAct" ${q.active !== false ? 'checked' : ''} style="width:20px;height:20px"> Aktif</span></label></div>
      <label class="f">Pertanyaan<textarea class="i" id="qeQ" rows="4">${esc(q.q)}</textarea></label>
      <div><b class="small" id="qeHint"></b>${[0, 1, 2, 3, 4].map(j => `<div class="oprow" style="margin-top:8px"><b>${'ABCDE'[j]}</b><input class="i" data-o="${j}" value="${esc(q.o[j] || '')}"><span class="qeKey"></span></div>`).join('')}</div>
      <label class="f">Pembahasan<textarea class="i" id="qeE" rows="3">${esc(q.e || '')}</textarea></label></div>`;
    const keys = () => {
      const k = $('qeK').value;
      $('qeHint').textContent = tkp(k) ? 'Pilihan dan skor (1–5, masing-masing dipakai sekali)' : 'Pilihan jawaban (pilih kunci)';
      body.querySelectorAll('.qeKey').forEach((el, j) => {
        el.innerHTML = tkp(k) ? `<select class="i" data-s="${j}">${[1, 2, 3, 4, 5].map(v => `<option ${q.s && q.s[j] === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : `<label class="row small"><input type="radio" name="qeA" value="${j}" ${q.a === j ? 'checked' : ''} style="width:20px;height:20px"> Kunci</label>`;
      });
    };
    $('qeK').onchange = keys; keys();
  }
  $('qDel').classList.toggle('hide', !(q.src === 'db' && !fo));
  $('qDel').textContent = window.SKD_BANK.concat(window.KOG_BANK).some(b => b.id === q.id) ? 'Kembalikan ke versi bawaan' : 'Hapus soal';
  $('qDel').onclick = () => ask($('qDel').textContent + '?', 'Perubahan ini langsung berlaku untuk semua peserta.', async () => { try { must(await sb.from('questions').delete().eq('id', q.id)); $('qDlg').classList.add('hide'); toast('Selesai.'); paintQ(); } catch (x) { toast(x.message); } });
  $('qSave').onclick = () => withBtn($('qSave'), async () => {
    let row;
    if (fo) row = { id: q.id, bank, k: q.k, t: q.t, q: q.q.replace(/<[^>]+>/g, ''), o: ['(gambar)', '(gambar)', '(gambar)', '(gambar)', '(gambar)'], a: q.a, s: null, e: '', active: $('qeAct').checked };
    else {
      const k = $('qeK').value, o = [...body.querySelectorAll('[data-o]')].map(i => i.value.trim());
      if (!$('qeQ').value.trim() || o.some(x => !x)) return toast('Pertanyaan dan kelima pilihan wajib diisi.');
      let a = null, s = null;
      if (tkp(k)) { s = [...body.querySelectorAll('[data-s]')].map(x => +x.value); if ([...s].sort().join() !== '1,2,3,4,5') return toast('Skor TKP harus 1 sampai 5, masing-masing dipakai sekali.'); }
      else { const r = body.querySelector('input[name=qeA]:checked'); if (!r) return toast('Pilih kunci jawaban.'); a = +r.value; }
      row = { id: q.id, bank, k, t: $('qeT').value.trim(), q: $('qeQ').value.trim(), o, a, s, e: $('qeE').value.trim(), active: $('qeAct').checked };
    }
    try { must(await sb.from('questions').upsert({ ...row, updated_by: S.user.id, updated_at: new Date().toISOString() })); $('qDlg').classList.add('hide'); toast('Soal disimpan.'); paintQ(); }
    catch (x) { toast(x.message); }
  });
  $('qDlg').classList.remove('hide');
}
$('qCancel').onclick = () => $('qDlg').classList.add('hide');

return { open };
})();
