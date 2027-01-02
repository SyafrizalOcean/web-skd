/* Inti aplikasi: utilitas, lapisan data (Supabase atau mode demo), autentikasi, router, halaman umum */
window.APP = (() => {
const cfg = window.APP_CONFIG || {};
const ONLINE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
const sb = ONLINE ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } }) : null;

/* ---------- utilitas ---------- */
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* baris berawalan "|" di teks soal (sudah aman/di-escape) menjadi tabel; baris "|---|" menandai baris judul di atasnya */
function rich(s) {
  const L = String(s ?? '').split('\n'), out = []; let rows = [];
  const flush = () => { if (!rows.length) return; let head = null; if (rows.length > 1 && /^\|[\s:|-]+\|?$/.test(rows[1])) { head = rows[0]; rows = rows.slice(2); }
    const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim()), td = (c, tag) => `<${tag}${c === '?' ? ' class="qm"' : ''}>${c}</${tag}>`;
    out.push(`<table class="ntab">${head ? '<thead><tr>' + cells(head).map(c => td(c, 'th')).join('') + '</tr></thead>' : ''}<tbody>${rows.map(r => '<tr>' + cells(r).map(c => td(c, 'td')).join('') + '</tr>').join('')}</tbody></table>`); rows = []; };
  for (const l of L) { if (/^\s*\|.*\|\s*$/.test(l)) rows.push(l.trim()); else { flush(); out.push(l); } }
  flush(); return out.join('\n').replace(/\n?(<table class="ntab">[\s\S]*?<\/table>)\n?/g, '$1');
}
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtTime = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(x).padStart(2, '0'); };
const fmtDate = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
let toastT;
const toast = (msg) => { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), 3500); };
const md = (txt) => {
  const lines = esc(txt).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n/);
  let out = '', inList = false;
  for (let l of lines) {
    const t = l.trim();
    const li = t.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (li) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + li[2].replace(/^([-*•]\s+)+/, '') + '</li>'; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    const h = t.match(/^#{1,6}\s+(.*)$/);
    if (h) out += '<h4>' + h[1] + '</h4>'; else if (t) out += '<p>' + t + '</p>';
  }
  if (inList) out += '</ul>';
  return out;
};
let dlgCb = null;
function ask(title, text, cb, yes = 'Ya', no = 'Kembali') {
  $('dlgT').textContent = title; $('dlgP').textContent = text; $('dlgYes').textContent = yes; $('dlgNo').textContent = no;
  $('dlgNo').classList.toggle('hide', !no);
  dlgCb = cb; $('dlg').classList.remove('hide'); $('dlgYes').focus();
}
$('dlgNo').onclick = () => $('dlg').classList.add('hide');
$('dlgYes').onclick = () => { $('dlg').classList.add('hide'); const f = dlgCb; dlgCb = null; f && f(); };

/* ---------- penyimpanan lokal (mode demo) ---------- */
const local = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};

/* ---------- lapisan data ---------- */
const API = {
  online: ONLINE, sb,
  async session() { if (!ONLINE) return { user: { id: 'demo', email: 'tamu@demo' } }; const { data } = await sb.auth.getSession(); return data.session; },
  async signUp(name, email, password) {
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: cfg.SITE_URL || location.href.split('#')[0] } });
    if (error) throw error; return data;
  },
  async signIn(email, password) { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; return data; },
  async resend(email) { const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: cfg.SITE_URL || location.href.split('#')[0] } }); if (error) throw error; },
  async forgot(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: cfg.SITE_URL || location.href.split('#')[0] }); if (error) throw error; },
  async setPassword(pw) { const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw error; },
  async signOut() { if (ONLINE) await sb.auth.signOut(); },
  async profile(user) {
    if (!ONLINE) return { id: 'demo', full_name: local.get('demoName', 'Tamu'), email: '', role: 'user', blocked: false };
    const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;
    return data || { id: user.id, full_name: user.user_metadata?.full_name || '', email: user.email, role: 'user', blocked: false };
  },
  /* papan peringkat Try Out: nilai tertinggi tiap peserta dari semua Try Out (fungsi SQL to_leaderboard) */
  async leaderboard(limit = 20) {
    if (!ONLINE) return null;
    const { data, error } = await sb.rpc('to_leaderboard', { p_limit: limit });
    if (error) throw error; return data;
  },
  async updateRank(mode, alias) {
    if (!ONLINE) { local.set('demoRank', { mode, alias }); return; }
    const { error } = await sb.from('profiles').update({ rank_mode: mode, rank_alias: alias || null }).eq('id', S.user.id); if (error) throw error;
  },
  async updateName(name) {
    if (!ONLINE) { local.set('demoName', name); return; }
    const { error } = await sb.from('profiles').update({ full_name: name }).eq('id', S.user.id); if (error) throw error;
  },
  async saveAttempt(a) {
    if (!ONLINE) { const h = local.get('demoAttempts', []); a.id = 'L' + Date.now(); a.created_at = new Date().toISOString(); h.unshift(a); local.set('demoAttempts', h.slice(0, 50)); return a.id; }
    const { data, error } = await sb.from('attempts').insert({ user_id: S.user.id, kind: a.kind, title: a.title, score: a.score, max_score: a.max_score, passed: a.passed, duration_sec: a.duration_sec, detail: a.detail }).select('id').single();
    if (error) throw error; return data.id;
  },
  async setAI(id, text) {
    if (!id) return;
    if (!ONLINE) { const h = local.get('demoAttempts', []); const x = h.find(r => r.id === id); if (x) { x.ai_feedback = text; local.set('demoAttempts', h); } return; }
    await sb.from('attempts').update({ ai_feedback: text }).eq('id', id);
  },
  async myAttempts() {
    if (!ONLINE) return local.get('demoAttempts', []).map(a => ({ ...a, pelanggaran: a.detail?.pelanggaran }));
    const { data, error } = await sb.from('attempts').select('id,kind,title,score,max_score,passed,duration_sec,ai_feedback,created_at,pelanggaran:detail->pelanggaran').eq('user_id', S.user.id).order('created_at', { ascending: false }).limit(100);
    if (error) throw error; return data;
  },
  /* satu riwayat tes untuk dibuka kembali analisisnya (tanpa daftar jawaban) */
  async attemptDetail(id) {
    if (!ONLINE) { const a = local.get('demoAttempts', []).find(r => String(r.id) === String(id)); return a ? { ...a, paket: a.detail?.paket, subtes: a.detail?.subtes, materi: a.detail?.materi, per_materi: a.detail?.per_materi, pelanggaran: a.detail?.pelanggaran } : null; }
    const { data, error } = await sb.from('attempts').select('id,kind,title,score,max_score,passed,duration_sec,created_at,paket:detail->>paket,subtes:detail->subtes,materi:detail->materi,per_materi:detail->per_materi,pelanggaran:detail->pelanggaran').eq('id', id).eq('user_id', S.user.id).maybeSingle();
    if (error) throw error; return data;
  },
  /* posisi nilai dibanding peserta lain pada tes yang sama (angka gabungan saja; fungsi SQL skd_percentile) */
  async percentile(kind, paket, score) {
    if (!ONLINE) return null;
    const { data, error } = await sb.rpc('skd_percentile', { p_kind: kind, p_paket: String(paket), p_score: score });
    if (error) return null; return data;
  },
  /* riwayat Try Out untuk analisis perkembangan (hanya kolom ringkas dari detail) */
  async toHistory() {
    if (!ONLINE) return local.get('demoAttempts', []).filter(a => a.kind === 'TO').map(a => ({ id: a.id, title: a.title, score: a.score, created_at: a.created_at, materi: a.detail?.materi, per_materi: a.detail?.per_materi, paket: a.detail?.paket }));
    const { data, error } = await sb.from('attempts').select('id,title,score,created_at,materi:detail->materi,per_materi:detail->per_materi,paket:detail->paket').eq('user_id', S.user.id).eq('kind', 'TO').order('created_at', { ascending: true }).limit(60);
    if (error) throw error; return data;
  },
  async ai(kind, summary, images) {
    if (!ONLINE) throw new Error('Penilaian AI aktif setelah Supabase dan Gemini dihubungkan (lihat README).');
    const { data, error } = await sb.functions.invoke('ai-feedback', { body: { kind, summary, images: images || [] } });
    if (error) {
      let m = error.message; try { const j = await error.context.json(); m = j.error || m; } catch (e) { }
      throw new Error(m);
    }
    if (data?.error) throw new Error(data.error);
    return data.text;
  },
  async access() {
    if (!ONLINE) return [];
    const { data, error } = await sb.from('entitlements').select('product,source,granted_at,expires_at');
    if (error) { console.warn(error); return []; }
    return data;
  },
  async redeem(code) {
    if (!ONLINE) throw new Error('Penukaran kode aktif setelah web terhubung ke Supabase.');
    const { data, error } = await sb.rpc('redeem_voucher', { p_code: code });
    if (error) throw new Error(error.message);
    if (!data?.ok) throw new Error(data?.error || 'Kode tidak dapat dipakai.');
    return data;
  },
  async claimOrders() {
    if (!ONLINE) return 0;
    const { data, error } = await sb.rpc('claim_lynk_orders');
    if (error) { console.warn(error); return 0; }
    return data || 0;
  },
  async questions() {
    if (!ONLINE) return [];
    // Supabase membatasi 1.000 baris per permintaan, jadi ambil bertahap sampai habis
    const all = [], step = 1000;
    for (let from = 0; ; from += step) {
      const { data, error } = await sb.from('questions').select('*').order('id').range(from, from + step - 1);
      if (error) { console.warn(error); break; }
      all.push(...data);
      if (data.length < step) break;
    }
    return all;
  }
};

/* ---------- state ---------- */
const S = { user: null, profile: null, view: null, busy: null, banks: {} };

/* gabungkan bank bawaan dengan soal dari database (hasil edit admin) */
function mergeBank(base, rows, bank) {
  const map = new Map(base.map(q => [q.id, { ...q }]));
  for (const r of rows.filter(r => r.bank === bank)) {
    const cur = map.get(r.id);
    if (cur && cur.fo) { cur.active = r.active; continue; }
    map.set(r.id, { ...(cur || {}), id: r.id, k: r.k, t: r.t || '', q: r.q, o: r.o, a: r.a, s: r.s, e: r.e || '', active: r.active, p: r.paket ?? cur?.p, prem: !!r.premium, src: 'db' });
  }
  return [...map.values()];
}
async function loadBanks() {
  const [rows, acc] = await Promise.all([API.questions(), API.access()]);
  S.accessAll = acc;
  S.access = acc.filter(a => !a.expires_at || new Date(a.expires_at) > new Date());
  S.premium = S.profile?.role === 'admin' || S.access.some(a => a.product === 'SKD_PREMIUM');
  S.banks.SKD = mergeBank(window.SKD_BANK, rows, 'SKD');
  S.banks.KOG = mergeBank(window.KOG_BANK, rows, 'KOG');
  S.qrows = rows;
}

/* ---------- tampilan ---------- */
const VIEWS = ['vAuth', 'vHome', 'vExam', 'vResult', 'vKra', 'vDisc', 'vDraw', 'vHist', 'vAcc', 'vAdmin', 'vMateri', 'vLatihan', 'vPsi', 'vGuide', 'vRoad', 'vTO', 'vAnal', 'vFormasi'];
const FOCUS = ['vExam', 'vKra', 'vDisc', 'vDraw'];
function show(id) {
  if (id === 'vAuth') paintLanding(); // halaman depan diisi apa pun jalur yang menampilkan halaman masuk
  for (const v of VIEWS) $(v).classList.toggle('hide', v !== id);
  S.view = id;
  document.body.classList.toggle('focus', FOCUS.includes(id));
  document.body.classList.toggle('noside', id === 'vAuth' || !S.user);
  const h = location.hash.slice(1);
  document.querySelectorAll('#nav a[data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === id || (id === 'vResult' && a.dataset.v === 'vLatihan') || (id === 'vAnal' && a.dataset.v === 'vHist')));
  document.querySelectorAll('#nav .sub a').forEach(a => a.classList.toggle('on', id === 'vMateri' && h.startsWith('materi-' + a.dataset.m)));
  drawer(false);
  scrollTo(0, 0);
}
function paintNav() {
  const inApp = !!S.user;
  $('sidebar').classList.toggle('hide', !inApp);
  $('menuBtn').classList.toggle('hide', !inApp);
  const nm = S.profile ? (S.profile.full_name || (S.user && S.user.email) || 'Peserta') : '';
  $('meName').textContent = nm; $('meAv').textContent = (nm.trim()[0] || '?').toUpperCase();
  $('meRole').textContent = S.profile && S.profile.role === 'admin' ? 'Admin' : 'Peserta';
  $('navAdmin').classList.toggle('hide', !(S.profile && S.profile.role === 'admin'));
  $('who').textContent = S.profile ? (S.profile.full_name || S.user.email || '') : '';
  $('demoBanner').classList.toggle('hide', ONLINE);
  $('navToTag').classList.toggle('hide', !!S.premium);
}

/* ---------- router ---------- */
/* ---------- tema terang/gelap: disimpan di perangkat ("hbTheme"), default mengikuti perangkat ---------- */
const THEME = (() => {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const get = () => { try { return localStorage.getItem('hbTheme') || 'system'; } catch (e) { return 'system'; } };
  const isDark = () => { const t = get(); return t === 'dark' || (t === 'system' && mq.matches); };
  function apply() {
    const t = get();
    if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    document.querySelectorAll('[data-theme-set]').forEach(b => { const on = b.dataset.themeSet === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    const tb = $('themeBtn');
    if (tb) { // ikon menunjukkan tema tujuan: matahari saat gelap, bulan saat terang
      tb.setAttribute('aria-label', isDark() ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
      tb.innerHTML = isDark() ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
    }
  }
  function set(t) { try { t === 'system' ? localStorage.removeItem('hbTheme') : localStorage.setItem('hbTheme', t); } catch (e) { } apply(); }
  document.querySelectorAll('[data-theme-set]').forEach(b => b.onclick = () => set(b.dataset.themeSet));
  if ($('themeBtn')) $('themeBtn').onclick = () => set(isDark() ? 'light' : 'dark');
  mq.addEventListener && mq.addEventListener('change', apply);
  apply();
  return { set, get, isDark };
})();
/* ---------- halaman depan untuk pengunjung yang belum login ---------- */
let landDone = false;
function paintLanding() {
  if (landDone || !window.ANALISIS) return; landDone = true;
  const C = window.APP_CONFIG || {};
  $('landPrice').textContent = `${C.PRICE || 'Rp35.000'} / ${C.DURATION || '1 tahun'}`;
  const cd = window.GUIDE && GUIDE.countdown && GUIDE.countdown();
  if (cd && cd.text) { $('landCd').innerHTML = cd.text; $('landCd').classList.remove('hide'); }
  ANALISIS.sample($('landSample'));
  $('landNote').innerHTML = ANALISIS.noteHTML();
  $('landBook').innerHTML = ANALISIS.bookHTML([]);
  $('landSampleMore').onclick = () => { const open = $('landSample').classList.toggle('open'); $('landSampleMore').textContent = open ? 'Ringkas kembali' : 'Lihat contoh selengkapnya'; };
  document.querySelectorAll('[data-land-go]').forEach(b => b.onclick = () => {
    const t = document.querySelector(`#authTabs [data-t="${b.dataset.landGo}"]`); if (t) t.click();
    document.querySelector('#vAuth .auth').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
/* jenis tes SKD yang menyimpan nilai per materi dan bisa dibuka analisisnya dari riwayat */
const ANA_KINDS = ['TO', 'SKD-ALL', 'SKD-TWK', 'SKD-TIU', 'SKD-TKP'];
const PAGES = { beranda: 'vHome', riwayat: 'vHist', analisis: 'vAnal', akun: 'vAcc', admin: 'vAdmin', masuk: 'vAuth', materi: 'vMateri', latihan: 'vLatihan', psikotes: 'vPsi', panduan: 'vGuide', roadmap: 'vRoad', tryout: 'vTO', formasi: 'vFormasi' };
let skipHash = false;
function setHash(h) { if (location.hash !== '#' + h) { skipHash = true; location.hash = h; } }
function go(page) { if (location.hash !== '#' + page) { skipHash = true; location.hash = page; } route(page); }
function route(page) {
  page = page || location.hash.slice(1) || 'beranda';
  if (!S.user) { show('vAuth'); return; }
  if (S.busy) { // sedang tes
    ask('Tinggalkan tes?', 'Jawaban pada tes yang sedang berjalan tidak akan disimpan.', () => { S.busy.stop && S.busy.stop(); S.busy = null; route(page); }, 'Tinggalkan', 'Lanjutkan tes');
    skipHash = true; location.hash = 'tes'; return;
  }
  if (page === 'tes' || page === 'hasil') { if (S.view === 'vResult' && page === 'hasil') return; page = 'beranda'; }
  if (page === 'masuk') page = 'beranda';
  const v = PAGES[page.split('-')[0]] || 'vHome';
  if (v === 'vMateri') { window.MAT && MAT.open(page); show(v); return; }
  if (v === 'vAnal') { window.ANALISIS && ANALISIS.openAttempt(page.slice('analisis-'.length)); show(v); return; }
  if (v === 'vHome') paintHome();
  if (v === 'vLatihan') paintPaket();
  if (v === 'vTO') paintTO();
  if (v === 'vGuide') GUIDE.guide();
  if (v === 'vRoad') GUIDE.road();
  if (v === 'vHist') paintHist();
  if (v === 'vFormasi') window.FORMASI && FORMASI.open();
  if (v === 'vAcc') paintAcc();
  if (v === 'vAdmin') { if (S.profile.role !== 'admin') { toast('Halaman ini khusus admin.'); return go('beranda'); } window.ADMIN && ADMIN.open(page); }
  show(v);
}
addEventListener('hashchange', () => { if (skipHash) { skipHash = false; return; } route(); });

/* ---------- autentikasi ---------- */
function authMsg(text, type = '') { const m = $('authMsg'); m.className = 'msg' + (type ? ' ' + type : ''); m.innerHTML = text; m.classList.toggle('hide', !text); }
function authTab(t) {
  for (const x of ['login', 'daftar', 'lupa']) $('f_' + x).classList.toggle('hide', x !== t);
  document.querySelectorAll('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $('authTabs').classList.toggle('hide', t === 'lupa');
  authMsg('');
}
document.querySelectorAll('#authTabs button').forEach(b => b.onclick = () => authTab(b.dataset.t));
$('toLupa').onclick = () => authTab('lupa');
$('backLogin').onclick = () => authTab('login');
const errText = (e) => {
  const m = (e && e.message) || String(e);
  if (/invalid login credentials/i.test(m)) return 'Email atau kata sandi salah.';
  if (/email not confirmed/i.test(m)) return 'Email belum diverifikasi. Buka email verifikasi yang kami kirim saat pendaftaran.';
  if (/already registered|already been registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa kata sandi".';
  if (/email rate limit|over_email_send/i.test(m)) return 'Server email kami sedang sibuk sehingga email verifikasi belum bisa dikirim. Silakan coba lagi sekitar 1 jam lagi. Jika mendesak, hubungi admin HidayatBelajar.';
  if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
  if (/password should be|at least/i.test(m)) return 'Kata sandi minimal 8 karakter.';
  return m;
};
async function withBtn(btn, fn) { const t = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; try { await fn(); } finally { btn.disabled = false; btn.textContent = t; } }
$('f_login').onsubmit = (e) => {
  e.preventDefault();
  const email = $('lEmail').value.trim(), pw = $('lPass').value;
  withBtn($('lBtn'), async () => {
    try { await API.signIn(email, pw); }
    catch (err) {
      const t = errText(err);
      authMsg(esc(t) + (/belum diverifikasi/.test(t) ? ' <button type="button" class="btn sm" id="resendBtn">Kirim ulang email verifikasi</button>' : ''), 'err');
      const rb = $('resendBtn'); if (rb) rb.onclick = () => withBtn(rb, async () => { try { await API.resend(email); authMsg('Email verifikasi dikirim ulang ke ' + esc(email) + '. Periksa juga folder spam.', 'ok'); } catch (x) { authMsg(esc(errText(x)), 'err'); } });
    }
  });
};
$('f_daftar').onsubmit = (e) => {
  e.preventDefault();
  const name = $('dName').value.trim(), email = $('dEmail').value.trim(), pw = $('dPass').value, pw2 = $('dPass2').value;
  if (pw.length < 8) return authMsg('Kata sandi minimal 8 karakter.', 'err');
  if (pw !== pw2) return authMsg('Konfirmasi kata sandi tidak sama.', 'err');
  withBtn($('dBtn'), async () => {
    try {
      const d = await API.signUp(name, email, pw);
      if (d.user && Array.isArray(d.user.identities) && d.user.identities.length === 0) return authMsg('Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa kata sandi".', 'err');
      $('f_daftar').reset(); authTab('login'); $('lEmail').value = email;
      authMsg('<b>Pendaftaran berhasil.</b> Kami mengirim tautan verifikasi ke <b>' + esc(email) + '</b>. Klik tautan itu, lalu masuk dengan email dan kata sandi Anda. Periksa juga folder spam.', 'ok');
    } catch (err) { authMsg(esc(errText(err)), 'err'); }
  });
};
$('f_lupa').onsubmit = (e) => {
  e.preventDefault();
  const email = $('fEmail').value.trim();
  withBtn($('fBtn'), async () => {
    try { await API.forgot(email); authMsg('Jika email terdaftar, tautan untuk membuat kata sandi baru sudah dikirim ke ' + esc(email) + '.', 'ok'); }
    catch (err) { authMsg(esc(errText(err)), 'err'); }
  });
};
function drawer(open) { $('sidebar').classList.toggle('open', open); $('scrim').classList.toggle('hide', !open); $('menuBtn').setAttribute('aria-expanded', open); }
$('menuBtn').onclick = () => drawer(!$('sidebar').classList.contains('open'));
$('scrim').onclick = () => drawer(false);
addEventListener('keydown', e => { if (e.key === 'Escape') drawer(false); });
$('sideOut').onclick = () => $('logout').click();
$('logout').onclick = () => ask('Keluar dari akun?', 'Anda perlu masuk lagi untuk berlatih.', async () => { await API.signOut(); if (!ONLINE) { entering = null; S.user = null; paintNav(); show('vAuth'); } });

let entering = null;
async function enter(user) {
  if (entering === user.id) return;
  entering = user.id;
  S.user = user;
  try { S.profile = await API.profile(user); } catch (e) { S.profile = { full_name: '', role: 'user' }; }
  if (S.profile.blocked) { await API.signOut(); entering = null; S.user = null; paintNav(); show('vAuth'); authMsg('Akun Anda dinonaktifkan oleh admin. Hubungi pengelola situs.', 'err'); return; }
  const claimed = await API.claimOrders();
  await loadBanks();
  paintNav();
  route();
  if (claimed) toast('Pembayaran dari lynk.id terdeteksi. Akses premium 1 tahun sudah aktif!');
}

/* ---------- beranda ---------- */
function paintHome() {
  const n = (S.profile.full_name || '').split(' ')[0];
  $('hello').textContent = n ? 'Halo, ' + n : 'Selamat datang';
  const np = new Set(S.banks.SKD.filter(q => q.p >= 1 && q.p <= 10 && q.active !== false).map(q => q.p)).size;
  $('cntPaket').textContent = np; $('cntAll').textContent = (np * 110).toLocaleString('id-ID') + '+';
  window.GUIDE && GUIDE.home();
}
/* ---------- paket soal (semua gratis) ---------- */
const PAKETS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
const hasPaket = (p) => p === 'A' || S.banks.SKD.some(q => q.p === +p && q.active !== false);
const TO_SETS = () => { const s = [...new Set(S.banks.SKD.filter(q => q.p > 100 && q.active !== false).map(q => q.p - 100))].sort((a, b) => a - b); return s.length ? s : Array.from({ length: window.APP_CONFIG?.TO_COUNT || 5 }, (_, i) => i + 1); };
function paintPaket() {
  S.paket = S.paket || local.get('paket', '1');
  if (!PAKETS.includes(S.paket) || !hasPaket(S.paket)) S.paket = '1';
  $('paketSel').innerHTML = PAKETS.filter(hasPaket).map(p => `<button type="button" data-p="${p}" class="${p === S.paket ? 'on' : ''}" aria-pressed="${p === S.paket}">${p === 'A' ? 'Acak' : p}</button>`).join('');
  $('paketInfo').textContent = S.paket === 'A' ? 'Paket Acak: soal diambil acak dari semua paket, dan soal hitungan TIU dibuat baru setiap kali dibuka.' : `Paket ${S.paket}: 110 soal tetap, berbeda dari paket lain.`;
}
$('paketSel').onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; S.paket = b.dataset.p; local.set('paket', S.paket); paintPaket(); };

/* ---------- Try Out (premium) ---------- */
const SHOP = () => window.APP_CONFIG?.SHOP_URL;
function codeForm(id) {
  return `<form class="row codef" data-codef style="margin-top:12px;align-items:end"><label class="f" style="flex:1 1 240px">Kode akses<input class="i" name="code" placeholder="HB-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required></label><button class="btn pri">Pakai kode</button></form>`;
}
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-codef]'); if (!f) return;
  e.preventDefault(); const c = f.code.value.trim(); if (!c) return;
  withBtn(f.querySelector('button'), async () => {
    try { await API.redeem(c); await loadBanks(); paintNav(); toast('Kode berhasil dipakai. Try Out sudah terbuka.'); route(); }
    catch (x) { toast(x.message); }
  });
});
const fmtDay = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
function premBox() {
  const C = window.APP_CONFIG || {}, shop = C.SHOP_URL, price = C.PRICE || 'Rp35.000', dur = C.DURATION || '1 tahun';
  const a = (S.access || []).find(x => x.product === 'SKD_PREMIUM');
  const old = (S.accessAll || []).find(x => x.product === 'SKD_PREMIUM');
  const buy = shop ? `<a class="btn pri buy" href="${esc(shop)}" target="_blank" rel="noopener">Beli akses premium · ${esc(price)}</a>` : '';
  if (S.premium) {
    if (!a) return `<p class="msg ok">Akses Try Out aktif (admin). Selamat berlatih!</p>`;
    const left = a.expires_at ? Math.ceil((new Date(a.expires_at) - Date.now()) / 864e5) : null;
    return `<p class="msg ok">Premium aktif${a.expires_at ? ` sampai <b>${esc(fmtDay(a.expires_at))}</b> (${left} hari lagi)` : ''}. Selamat berlatih!</p>` +
      (left !== null && left <= 30 ? `<p class="small" style="margin-top:10px">Masa aktif hampir habis. Kode baru akan menambah ${esc(dur)} dari tanggal berakhir.</p>${codeForm()}` : '');
  }
  return `<div class="pricebar"><div><h3>${old ? 'Masa aktif premium Anda telah berakhir' : 'Buka akses Try Out'}</h3>
      <p>${old && old.expires_at ? `Akses premium berakhir pada ${esc(fmtDay(old.expires_at))}. ` : ''}Akses premium membuka <b>${TO_SETS().length} Try Out eksklusif</b>: soal khusus level HOTS yang <b>tidak ada di paket latihan gratis</b>, lengkap dengan pembahasan, dikerjakan dengan pengawasan seperti CAT. Setiap selesai Try Out, Anda mendapat <b>analisis per materi</b>: materi yang sudah kuat dan yang perlu diperkuat, prioritas belajar, jarak ke ambang batas, posisi nilai dibanding peserta lain, dan perkembangan nilai dari Try Out ke Try Out. <a href="#analisis-contoh"><b>Lihat contoh analisisnya</b></a></p></div>
      <div class="price"><b>${esc(price)}</b><span>untuk ${esc(dur)} akses</span>${buy}</div></div>
    <ol class="steps small"><li>Klik <b>Beli akses premium</b> dan bayar di lynk.id.</li><li>Saat checkout, isi email <b>sama persis</b> dengan email akun ini${S.user?.email ? `: <code>${esc(S.user.email)}</code>` : ''}.</li><li>Setelah pembayaran berhasil, akses premium aktif otomatis. Muat ulang halaman ini atau masuk kembali bila belum terlihat.</li></ol>
    <details class="codealt"><summary>Punya kode akses? Masukkan di sini</summary>${codeForm()}</details>`;
}
async function paintTO() {
  $('toAcc').innerHTML = premBox();
  $('toAcc').classList.toggle('on', !!S.premium);
  const lock = S.premium ? '' : '<svg viewBox="0 0 24 24" aria-hidden="true" class="lk"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
  $('toList').innerHTML = TO_SETS().map(n => `<button type="button" class="tobtn${S.premium ? '' : ' dim'}" data-to="${n}"><b>${n}</b><span>Try Out ${n}</span><small>110 soal · 100 menit</small>${lock}</button>`).join('');
  $('toHist').innerHTML = '<p class="mute small"><span class="spin"></span> Memuat…</p>';
  try {
    const h = (await API.myAttempts()).filter(r => r.kind === 'TO');
    $('toHist').innerHTML = h.length ? `<div class="tbl"><table class="stack"><thead><tr><th>Waktu</th><th>Try Out</th><th class="n">Nilai</th><th class="n">Pelanggaran</th><th>Hasil</th><th>Analisis</th></tr></thead><tbody>${h.map(r => `<tr><td>${esc(fmtDate(r.created_at))}</td><td>${esc(r.title || '')}</td><td class="n">${esc(r.score)} / ${esc(r.max_score)}</td><td class="n">${Array.isArray(r.pelanggaran) ? r.pelanggaran.length : (+r.pelanggaran || 0)}</td><td>${r.passed ? '<b style="color:var(--ok)">Lolos</b>' : '<b style="color:var(--bad)">Belum lolos</b>'}</td><td><a class="btn sm" href="#analisis-${esc(r.id)}">Lihat analisis</a></td></tr>`).join('')}</tbody></table></div>` : '<p class="mute small">Belum ada Try Out yang dikerjakan.</p>';
  } catch (e) { $('toHist').innerHTML = ''; }
  paintRank();
}
/* papan peringkat gabungan Try Out */
/* kalimat motivasi sesuai posisi; me = {pos, nilai}, total = jumlah peserta (termasuk me) */
function rankMsg(r, me, total) {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const top = (r.top || []).filter(x => !x.saya), v = +me.nilai, pos = me.pos;
  const tie = top.filter(x => +x.nilai === v).length;
  const below = Math.max(0, total - pos - tie), pct = Math.max(1, Math.ceil(pos / total * 100));
  // peserta tepat di atas hanya diketahui bila daftar teratas mencapai posisi Anda
  const above = top.length >= pos - 1 ? top.filter(x => +x.nilai > v).sort((x, y) => x.nilai - y.nilai)[0] : null;
  const next = top.filter(x => +x.nilai < v).sort((x, y) => y.nilai - x.nilai)[0]; // tepat di bawah
  const lastTop = top.length ? top[top.length - 1] : null, first = top.find(x => x.pos === 1);
  const L = [];
  let h;
  if (total === 1) h = pick(['Anda peserta pertama di papan peringkat!', 'Papan peringkat dibuka oleh Anda. Pertahankan posisi ini!']);
  else if (pos === 1 && tie) h = pick([`Anda berbagi puncak dengan ${tie} peserta lain!`, `Peringkat 1, tetapi belum sendirian. Satu poin lagi membuat Anda unggul sendiri.`]);
  else if (pos === 1) h = pick(['Anda di puncak papan peringkat!', 'Peringkat 1! Semua peserta lain ada di belakang Anda.', 'Juara sementara. Sekarang tugas Anda mempertahankannya.']);
  else if (pos <= 3) h = pick([`Medali ${pos === 2 ? 'perak' : 'perunggu'}! Anda di peringkat ${pos}.`, `Peringkat ${pos}, sudah di podium!`, `Anda masuk tiga besar, tepatnya peringkat ${pos}.`]);
  else if (pos <= 10) h = pick([`Anda masuk 10 besar, di peringkat ${pos}.`, `Peringkat ${pos}. Podium tinggal beberapa langkah lagi.`, `Selamat, nama Anda ada di 10 besar!`]);
  else if (pct <= 25) h = pick([`Anda masuk ${pct}% peserta teratas.`, `Peringkat ${pos}, sudah di kelompok atas.`]);
  else if (pct <= 50) h = pick([`Anda masuk ${pct}% peserta teratas.`, `Peringkat ${pos}. Separuh peserta sudah Anda lewati.`]);
  else h = pick([`Peringkat ${pos} dari ${total}. Setiap Try Out adalah kesempatan naik.`, `Perjalanan dimulai dari peringkat ${pos}. Ayo kejar!`, `Masih banyak ruang untuk naik dari peringkat ${pos}.`]);
  if (below > 0) L.push(pick([`Anda mengungguli <b>${below}</b> peserta lain.`, `Sudah <b>${below}</b> peserta berada di bawah Anda.`, `Nilai Anda lebih tinggi dari <b>${below}</b> peserta.`]));
  if (pos === 1 && !tie && next) L.push(pick([`Unggul <b>${v - next.nilai}</b> poin dari peringkat 2.`, `Jarak Anda dengan peringkat 2: <b>${v - next.nilai}</b> poin. Jaga jarak ini!`]));
  if (above) {
    const g = above.nilai - v;
    L.push(pick([`Anda hanya berjarak <b>${g}</b> poin dari peringkat ${above.pos}.`, `<b>${g}</b> poin lagi untuk menyalip peringkat ${above.pos}.`, `Tambah <b>${g}</b> poin dan Anda naik ke peringkat ${above.pos}.`]) + (g <= 5 ? ' Cukup satu soal TWK/TIU benar lagi!' : g <= 25 ? ` Setara ${Math.ceil(g / 5)} soal TWK/TIU benar lagi.` : ''));
  } else if (pos > 1 && lastTop && +lastTop.nilai > v) {
    L.push(pick([`Butuh <b>${lastTop.nilai - v}</b> poin lagi untuk masuk ${top.length} besar.`, `Jarak ke ${top.length} besar: <b>${lastTop.nilai - v}</b> poin.`]));
  }
  if (first && pos > 3 && (!above || above.pos !== 1)) L.push(`Puncak papan peringkat ada di <b>${first.nilai}</b> poin, selisih ${first.nilai - v} dari Anda.`);
  if (me.lolos === false) L.push(pick(['Fokus dulu lolos ketiga ambang batas; peringkat akan ikut naik.', 'Catatan: nilai terbaik Anda belum lolos semua ambang batas. Itu target berikutnya.']));
  else if (me.lolos) L.push(pick(['Nilai terbaik Anda sudah lolos semua ambang batas.', 'Ambang batas aman. Sekarang tinggal bersaing di peringkat.']));
  return `<div class="rk-msg"><b>${h}</b>${L.length ? '<ul>' + L.map(x => `<li>${x}</li>`).join('') + '</ul>' : ''}</div>`;
}
/* papan peringkat Try Out; dipakai di halaman Try Out dan di halaman hasil (o.score = nilai TO yang baru dikerjakan) */
async function paintRank(box = $('toRank'), o = {}) {
  if (!box) return;
  const head = o.compact ? `<div class="rhead"><h2>Peringkat Try Out</h2><a class="btn sm" href="#tryout">Lihat peringkat lengkap</a></div>` : '';
  if (!ONLINE) { box.innerHTML = head + '<p class="mute small">Peringkat tampil setelah web terhubung ke Supabase.</p>'; return; }
  box.innerHTML = head + '<p class="mute small"><span class="spin"></span> Memuat peringkat…</p>';
  let r; try { r = await API.leaderboard(o.limit || 20); } catch (e) { box.innerHTML = head + '<p class="mute small">Peringkat belum bisa dimuat. Coba muat ulang halaman.</p>'; return; }
  if (!r || !r.peserta) { box.innerHTML = head + '<p class="mute small">Belum ada peserta yang menyelesaikan Try Out. Jadilah yang pertama di papan peringkat!</p>'; return; }
  const me = r.saya, inTop = (r.top || []).some(x => x.saya), admin = S.profile && S.profile.role === 'admin';
  const row = x => `<tr class="${x.saya ? 'rk-me' : ''}"><td class="n rk-pos" data-l="Peringkat">${x.pos <= 3 ? `<span class="medal m${x.pos}">${x.pos}</span>` : x.pos}</td><td data-l="Peserta">${esc(x.nama)}${x.saya ? ' <small class="rk-you">Anda</small>' : ''}</td><td class="n" data-l="Nilai"><b>${esc(x.nilai)}</b></td><td data-l="Try Out">${esc(x.to || '')}</td><td data-l="Ambang">${x.lolos ? '<b style="color:var(--ok)">Lolos</b>' : '<span class="mute">Belum</span>'}</td></tr>`;
  const cta = admin ? 'Akun admin tidak dihitung di papan peringkat.' : S.premium ? 'Kerjakan satu Try Out untuk masuk papan peringkat.' : 'Buka akses premium untuk ikut bersaing di papan peringkat.';
  let note = '', msg = '';
  if (me) {
    msg = rankMsg(r, me, r.peserta);
    if (o.score != null) note = +o.score < +me.nilai ? `Nilai Try Out ini <b>${esc(o.score)}</b>. Peringkat memakai nilai terbaik Anda, yaitu <b>${esc(me.nilai)}</b>.` : `Nilai Try Out ini menjadi nilai terbaik Anda dan dipakai di peringkat.`;
  } else if (admin && o.score != null) {
    // pratinjau untuk admin: posisi seandainya nilai ini dihitung (akurat bila masuk daftar teratas)
    const v = +o.score, pos = 1 + (r.top || []).filter(x => +x.nilai > v).length + ((r.top || []).length < r.peserta && (r.top || []).every(x => +x.nilai > v) ? r.peserta - r.top.length : 0);
    msg = `<p class="small mute" style="margin-bottom:6px">Pratinjau admin: seandainya nilai ${esc(v)} ini dihitung, peserta akan melihat pesan seperti ini.</p>` + rankMsg(r, { pos, nilai: v, lolos: false }, r.peserta + 1);
  }
  box.innerHTML = head + `<div class="rk-head">${me ? `<div><b>#${me.pos}</b><small>posisi Anda dari ${r.peserta} peserta</small></div><div><b>${esc(me.nilai)}</b><small>nilai terbaik Anda</small></div>${me.pos > 1 && r.top && r.top[0] ? `<div><b>${Math.max(0, r.top[0].nilai - me.nilai)}</b><small>poin lagi ke peringkat 1</small></div>` : ''}` : `<div><b>${r.peserta}</b><small>peserta</small></div><div class="rk-cta">${cta}</div>`}</div>
    ${msg}${note ? `<p class="small" style="margin-bottom:10px">${note}</p>` : ''}
    <div class="tbl"><table class="rk"><thead><tr><th class="n">#</th><th>Peserta</th><th class="n">Nilai</th><th>Try Out</th><th>Ambang</th></tr></thead><tbody>${r.top.map(row).join('')}${me && !inTop ? `<tr class="gap"><td colspan="5">…</td></tr>` + row({ ...me, saya: true }) : ''}</tbody></table></div>
    <p class="small mute" style="margin-top:8px">Dihitung dari nilai tertinggi setiap peserta di semua Try Out (maks. 550). Nilai sama mendapat peringkat sama. Atur cara nama Anda tampil di <a href="#akun">halaman Akun</a>.</p>`;
}
$('toList').onclick = (e) => {
  const b = e.target.closest('[data-to]'); if (!b) return;
  if (!S.premium) { toast('Try Out termasuk akses premium. Masukkan kode akses di atas.'); $('toAcc').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  EXAM.startTO(b.dataset.to);
};
$('ljkArt').innerHTML = Array.from({ length: 15 }, (_, i) => { const f = (i * 7 + 3) % 5; return `<div class="r"><span>${i + 1}</span>${[0, 1, 2, 3, 4].map(j => `<i class="${i < 11 && j === f ? 'f' : ''}"></i>`).join('')}</div>`; }).join('');
/* mode belajar dan mode ujian berpengawasan tidak bisa dipakai bersamaan */
$('optLearn').addEventListener('change', () => { if ($('optLearn').checked) $('optProctor').checked = false; });
$('optProctor').addEventListener('change', () => { if ($('optProctor').checked) $('optLearn').checked = false; });
document.querySelectorAll('[data-start]').forEach(b => b.onclick = () => {
  const m = b.dataset.start, learn = $('optLearn').checked, shuf = $('optShuffle').checked;
  if (m.startsWith('SKD')) EXAM.startSKD(m.slice(4), learn, shuf, S.paket || '1', $('optProctor') && $('optProctor').checked);
  else if (m === 'KOG') EXAM.startKOG(learn, shuf);
  else if (m === 'KRA') PSI.kraepelin();
  else if (m === 'DISC') PSI.disc();
  else if (m.startsWith('DRAW')) PSI.draw(m.slice(5));
});

/* ---------- riwayat ---------- */
const KIND = { 'TO': 'Try Out SKD', 'TOPIK': 'Latihan materi', 'SKD-ALL': 'Simulasi SKD lengkap', 'SKD-TWK': 'TWK', 'SKD-TIU': 'TIU', 'SKD-TKP': 'TKP', 'KOG': 'Psikotes kognitif', 'KRA': 'Kraepelin', 'DISC': 'Kepribadian DISC', 'DRAW-W': 'Wartegg', 'DRAW-O': 'Gambar orang', 'DRAW-P': 'Gambar pohon' };
async function paintHist() {
  $('histList').innerHTML = '<p class="mute"><span class="spin"></span> Memuat…</p>';
  try {
    const h = await API.myAttempts();
    if (!h.length) { $('histList').innerHTML = '<div class="card"><p class="mute">Belum ada riwayat. Mulai latihan dari beranda.</p></div>'; return; }
    const best = {}; h.forEach(r => { if (r.max_score) best[r.kind] = Math.max(best[r.kind] || 0, r.score / r.max_score); });
    $('histList').innerHTML = `<div class="tbl"><table class="stack"><thead><tr><th>Waktu</th><th>Tes</th><th class="n">Nilai</th><th class="n">Durasi</th><th>Hasil</th><th>Analisis</th></tr></thead><tbody>` +
      h.map((r, i) => `<tr><td>${esc(fmtDate(r.created_at))}</td><td>${esc(r.title || KIND[r.kind] || r.kind)}</td><td class="n">${r.max_score ? esc(r.score) + ' / ' + esc(r.max_score) : '–'}</td><td class="n">${r.duration_sec ? esc(Math.round(r.duration_sec / 60)) + ' mnt' : '–'}</td><td>${r.passed === true ? '<b style="color:var(--ok)">Lolos</b>' : r.passed === false ? '<b style="color:var(--bad)">Belum lolos</b>' : '–'}</td><td>${ANA_KINDS.includes(r.kind) ? `<a class="btn sm" href="#analisis-${esc(r.id)}">Lihat analisis</a>` : ''}${r.ai_feedback ? `<button class="btn sm" data-ai="${i}">Analisis AI</button>` : ''}${!ANA_KINDS.includes(r.kind) && !r.ai_feedback ? '<span class="mute">–</span>' : ''}</td></tr>`).join('') + '</tbody></table></div>';
    $('histList').querySelectorAll('[data-ai]').forEach(b => b.onclick = () => { const r = h[+b.dataset.ai]; $('aiDlgT').textContent = (KIND[r.kind] || r.kind) + ' · ' + fmtDate(r.created_at); $('aiDlgB').innerHTML = md(r.ai_feedback); $('aiDlg').classList.remove('hide'); });
  } catch (e) { $('histList').innerHTML = `<p class="msg err">${esc(e.message)}</p>`; }
}
$('aiDlgX').onclick = () => $('aiDlg').classList.add('hide');

/* ---------- akun ---------- */
function paintAcc() {
  $('accName').value = S.profile.full_name || '';
  $('accEmail').textContent = ONLINE ? S.user.email : 'Mode demo (belum terhubung ke Supabase)';
  $('accRole').textContent = S.profile.role === 'admin' ? 'Admin' : 'Peserta';
  $('accMsg').classList.add('hide');
  const rk = ONLINE ? { mode: S.profile.rank_mode, alias: S.profile.rank_alias } : local.get('demoRank', {});
  $('accRankMode').value = rk.mode || 'inisial'; $('accRankAlias').value = rk.alias || ''; rankPreview();
  paintPrem();
}
/* pratinjau nama di peringkat (sama dengan fungsi SQL rank_display_name) */
function rankName(name, mode, alias) {
  const w = (name || '').trim().split(/\s+/).filter(Boolean);
  if (mode === 'anonim') return 'Peserta anonim';
  if (mode === 'alias' && (alias || '').trim()) return alias.trim();
  if (!w.length) return 'Peserta';
  if (mode === 'nama') return name.trim().slice(0, 40);
  return w[0].slice(0, 20) + (w.length > 1 ? ' ' + w[1][0].toUpperCase() + '.' : '');
}
function rankPreview() {
  const m = $('accRankMode').value; $('accRankAliasF').classList.toggle('hide', m !== 'alias');
  $('accRankPrev').textContent = rankName($('accName').value || S.profile.full_name, m, $('accRankAlias').value);
}
$('accRankMode').onchange = rankPreview; $('accRankAlias').oninput = rankPreview;
$('f_rank').onsubmit = (e) => {
  e.preventDefault(); const m = $('accRankMode').value, a = $('accRankAlias').value.trim();
  if (m === 'alias' && (a.length < 2 || a.length > 24)) return toast('Nama samaran 2–24 karakter.');
  withBtn($('accRankBtn'), async () => { try { await API.updateRank(m, m === 'alias' ? a : (a || null)); S.profile.rank_mode = m; S.profile.rank_alias = a || null; toast('Tampilan nama di peringkat disimpan.'); } catch (x) { toast(/rank_|column/.test(x.message) ? 'Fitur peringkat belum aktif di database. Jalankan file SQL ranking terlebih dahulu.' : x.message); } });
};
function paintPrem() { $('premState').innerHTML = premBox(); }
$('f_name').onsubmit = (e) => { e.preventDefault(); const n = $('accName').value.trim(); if (!n) return; withBtn($('accNameBtn'), async () => { try { await API.updateName(n); S.profile.full_name = n; paintNav(); toast('Nama disimpan.'); } catch (x) { toast(x.message); } }); };
$('f_pass').onsubmit = (e) => {
  e.preventDefault(); const a = $('accP1').value, b = $('accP2').value, m = $('accMsg');
  m.classList.remove('hide');
  if (!ONLINE) { m.className = 'msg err'; m.textContent = 'Fitur ini aktif setelah Supabase terhubung.'; return; }
  if (a.length < 8) { m.className = 'msg err'; m.textContent = 'Kata sandi minimal 8 karakter.'; return; }
  if (a !== b) { m.className = 'msg err'; m.textContent = 'Konfirmasi kata sandi tidak sama.'; return; }
  withBtn($('accPassBtn'), async () => { try { await API.setPassword(a); $('f_pass').reset(); m.className = 'msg ok'; m.textContent = 'Kata sandi berhasil diganti.'; } catch (x) { m.className = 'msg err'; m.textContent = errText(x); } });
};

/* ---------- reset kata sandi dari email ---------- */
$('f_reset').onsubmit = (e) => {
  e.preventDefault(); const a = $('rsP1').value, b = $('rsP2').value, m = $('rsMsg');
  m.classList.remove('hide'); m.className = 'msg err';
  if (a.length < 8) { m.textContent = 'Kata sandi minimal 8 karakter.'; return; }
  if (a !== b) { m.textContent = 'Konfirmasi kata sandi tidak sama.'; return; }
  withBtn($('rsBtn'), async () => { try { await API.setPassword(a); $('rsDlg').classList.add('hide'); toast('Kata sandi baru tersimpan.'); } catch (x) { m.textContent = errText(x); } });
};

/* ---------- mulai ---------- */
async function boot() {
  const h = location.hash;
  const urlErr = /error_description=([^&]+)/.exec(h);
  if (!ONLINE) { await enter({ id: 'demo', email: '' }); return; }
  let first = true;
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') { $('rsDlg').classList.remove('hide'); }
    if (ev === 'SIGNED_IN' && session && (!S.user || S.user.id !== session.user.id)) { setTimeout(() => enter(session.user), 0); }
    if (ev === 'SIGNED_OUT') { entering = null; S.user = null; S.profile = null; paintNav(); show('vAuth'); authTab('login'); }
  });
  const s = await API.session();
  if (/type=signup/.test(h) && s) toast('Email berhasil diverifikasi. Selamat datang!');
  if (/^#(access_token|error)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#beranda');
  if (s && first) { first = false; await enter(s.user); }
  else { paintNav(); show('vAuth'); if (urlErr) authMsg('Tautan tidak valid atau sudah kedaluwarsa (' + esc(decodeURIComponent(urlErr[1].replace(/\+/g, ' '))) + '). Silakan minta tautan baru.', 'err'); }
}

return { $, esc, rich, shuffle, fmtTime, fmtDate, toast, md, ask, local, API, S, show, go, route, setHash, KIND, boot, withBtn, loadBanks, paintRank };
})();
