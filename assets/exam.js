/* Mesin ujian pilihan ganda (SKD & psikotes kognitif) + halaman hasil + analisis AI */
window.EXAM = (() => {
const { $, esc, rich, shuffle, fmtTime, toast, md, ask, API, S, show, setHash } = APP;
const FULL = { TWK: { pg: 65, max: 150, n: 30 }, TIU: { pg: 80, max: 175, n: 35 }, TKP: { pg: 166, max: 225, n: 45 } };
const NAME = { TWK: 'Tes Wawasan Kebangsaan', TIU: 'Tes Intelegensia Umum', TKP: 'Tes Karakteristik Pribadi', Verbal: 'Kemampuan verbal', Numerik: 'Kemampuan numerik', Logika: 'Penalaran logis', Spasial: 'Kemampuan spasial' };
const L = 'ABCDE';
const AI_KINDS = ['DRAW']; // jenis tes yang mendapat analisis AI
let X = null, tick = null;

const txt = (q, v) => rich(q.src === 'db' ? esc(v) : v); // teks dari database selalu di-escape; tabel "|" dirender

// acak urutan pilihan jawaban (seperti CAT); map[i] = indeks pilihan asli
function wrap(qs, shuf) { return qs.map(q => ({ q, map: shuf ? shuffle([0, 1, 2, 3, 4].slice(0, q.o.length)) : q.o.map((_, i) => i) })); }
function build(bank, sections, shuf) {
  let qs = [];
  for (const k of sections) { const g = bank.filter(q => q.k === k && q.active !== false); qs = qs.concat(shuf ? shuffle(g) : g); }
  return wrap(qs, shuf);
}
/* soal untuk satu bagian dalam paket tertentu: '1' | '2' | '3' | 'A' (acak) */
const SEED = p => p * 1001; // seed generator TIU per paket (2 → 2002, 3 → 3003, …)
const P1_OUT = ['tiu15', 'tiu25', 'tiu14', 'tiu24', 'tiu08', 'tiu13'];
function paketQs(paket, k) {
  // soal Try Out (p > 100) tidak pernah masuk latihan gratis
  const pool = APP.S.banks.SKD.filter(q => q.k === k && q.active !== false && !(q.p > 100));
  if (paket === 'A') {
    if (k === 'TIU') return [...shuffle(pool).slice(0, 17), ...GEN.acak()]; // soal generator versi 2; seed tercatat di id soal → bisa dibuka ulang admin
    return shuffle(pool).slice(0, FULL[k].n);
  }
  const p = +paket; let qs = pool.filter(q => q.p === p);
  if (k === 'TIU' && p > 1 && qs.length) qs = qs.concat(GEN.paketTIU(SEED(p)));
  // Paket 1 (soal tulisan): 6 soal numerik lama diganti tipe baru kisi-kisi 2026 (pola tabel, matriks bilangan, taksiran/setara, kecukupan data, membaca tabel, PK tiga data)
  if (k === 'TIU' && p === 1 && qs.length) qs = qs.filter(q => !P1_OUT.includes(q.id)).concat(GEN.paket1(SEED(1)));
  return qs;
}
const PNAME = (p) => p === 'A' ? 'Paket Acak' : 'Paket ' + p;
function run(cfg) {
  if (!cfg.items.length) { toast('Belum ada soal aktif untuk tes ini.'); return; }
  X = { ...cfg, ans: cfg.items.map(() => null), flag: cfg.items.map(() => false), i: 0, left: cfg.timeSec, t0: Date.now() };
  clearInterval(tick);
  $('timer').classList.toggle('hide', cfg.learn);
  if (!cfg.learn) tick = setInterval(() => { X.left--; paintTimer(); if (X.left <= 0) { clearInterval(tick); finish(true); } }, 1000);
  S.busy = { stop() { clearInterval(tick); PROC.off(); X = null; } };
  $('viol').classList.toggle('hide', !cfg.proctor); $('quit').classList.toggle('hide', !!cfg.proctor);
  paintTimer(); render(); setHash('tes'); show('vExam');
  if (cfg.proctor) PROC.on();
}

/* ---------- pengawasan Mode Try Out ----------
   Browser tidak bisa melarang pindah tab. Yang dilakukan: wajib layar penuh, setiap pindah tab,
   jendela kehilangan fokus, atau keluar layar penuh dicatat sebagai pelanggaran; pada pelanggaran
   ke-MAXV tes dikumpulkan otomatis. Salin, tempel, klik kanan, dan pilih teks dinonaktifkan. */
const PROC = (() => {
  const MAXV = 3;
  let active = false, lastAt = 0;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFs = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  const enterFs = () => { const d = document.documentElement; try { const r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); r && r.catch && r.catch(() => { }); } catch (e) { } };
  const exitFs = () => { try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { } };
  function paint() { const n = X.viol.length; const v = $('viol'); v.textContent = `Pelanggaran ${n}/${MAXV}`; v.classList.toggle('bad', n > 0); }
  function violate(why) {
    if (!active || !X) return;
    const now = Date.now(); if (now - lastAt < 1500) return; // satu kejadian bisa memicu blur + visibilitychange
    lastAt = now;
    X.viol.push({ why, t: Math.round((now - X.t0) / 1000) }); paint();
    if (X.viol.length >= MAXV) { $('pDlg').classList.add('hide'); $('dlg').classList.add('hide'); finish(false, 'pelanggaran'); return; }
    $('pDlgT').textContent = `Pelanggaran ${X.viol.length} dari ${MAXV}`;
    $('pDlgP').textContent = `${why}. Selama Try Out, tetap di halaman ini dalam layar penuh. Pada pelanggaran ke-${MAXV}, tes otomatis dikumpulkan dengan jawaban yang sudah ada.`;
    $('pDlg').classList.remove('hide');
  }
  const onVis = () => { if (document.hidden) violate('Anda berpindah tab atau meninggalkan aplikasi'); };
  const onBlur = () => setTimeout(() => { if (active && !document.hasFocus() && !document.hidden) violate('Jendela tes kehilangan fokus (membuka jendela atau aplikasi lain)'); }, 300);
  const onFs = () => { if (active && canFs() && !fsEl()) violate('Anda keluar dari layar penuh'); };
  const block = e => { if (active) e.preventDefault(); };
  const onKey = e => { if (!active) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && 'cvxapsu'.includes(k) || e.key === 'F12' || e.key === 'PrintScreen') e.preventDefault(); };
  const EV = [[document, 'visibilitychange', onVis], [window, 'blur', onBlur], [document, 'fullscreenchange', onFs], [document, 'webkitfullscreenchange', onFs],
    [document, 'copy', block], [document, 'cut', block], [document, 'paste', block], [document, 'contextmenu', block], [document, 'selectstart', block], [document, 'keydown', onKey, true], [window, 'beforeunload', e => { if (active) { e.preventDefault(); e.returnValue = ''; } }]];
  $('pDlgBtn').onclick = () => { $('pDlg').classList.add('hide'); if (canFs() && !fsEl()) enterFs(); };
  return {
    canFs, enterFs,
    on() { if (active) return; active = true; lastAt = Date.now(); X.viol = []; paint(); document.body.classList.add('proctor'); EV.forEach(([t, n, f, c]) => t.addEventListener(n, f, !!c)); },
    off() { if (!active) return; active = false; document.body.classList.remove('proctor'); EV.forEach(([t, n, f, c]) => t.removeEventListener(n, f, !!c)); exitFs(); $('pDlg').classList.add('hide'); }
  };
})();
function paintTimer() { const t = $('timer'); t.textContent = fmtTime(X.left); t.classList.toggle('low', X.left <= 300); }
function isRight(it, a) { return it.q.k === 'TKP' ? it.q.s[a] === 5 : a === it.q.a; }
function optHTML(it, j, chosen, reveal, asDiv) {
  const q = it.q, oi = it.map[j];
  let c = 'ch';
  if (chosen === oi) c += ' on';
  if (reveal) { if (q.k === 'TKP' ? q.s[oi] === 5 : oi === q.a) c += ' right'; else if (chosen === oi) c += ' wrong'; }
  const pt = reveal && q.k === 'TKP' ? `<span class="pt">${q.s[oi]} poin</span>` : '';
  const tag = asDiv ? 'div' : 'button';
  return `<${tag} class="${c}" data-j="${oi}"${asDiv ? '' : ' type="button"'}><span class="b">${L[j]}</span>${q.fo ? q.o[oi] : `<span>${txt(q, q.o[oi])}</span>`}${pt}</${tag}>`;
}
function render() {
  const it = X.items[X.i], q = it.q, a = X.ans[X.i], reveal = X.learn && a !== null;
  $('subName').textContent = NAME[q.k] || q.k;
  $('progress').textContent = `Soal ${X.i + 1} dari ${X.items.length} · ${X.ans.filter(x => x !== null).length} terjawab`;
  $('qcard').innerHTML = `<div class="qno">${esc(q.k)} · Nomor ${X.i + 1}${q.t ? ' · ' + esc(q.t) : ''}</div><div class="qtext">${txt(q, q.q)}</div>` +
    (q.fig ? `<div class="qfig">${q.fig}</div>` : '') +
    it.map.map((_, j) => optHTML(it, j, a, reveal)).join('') +
    (reveal ? `<div class="exp"><b>${q.k === 'TKP' ? 'Skor Anda: ' + q.s[a] + ' poin. ' : a === q.a ? 'Benar. ' : 'Kurang tepat. Jawaban: ' + L[it.map.indexOf(q.a)] + '. '}</b>${txt(q, q.e)}</div>` : '');
  $('prev').disabled = X.i === 0;
  $('next').textContent = X.i === X.items.length - 1 ? 'Selesai' : 'Berikutnya';
  $('flag').textContent = X.flag[X.i] ? 'Batal ragu' : 'Ragu-ragu';
  let last = '';
  $('grid').innerHTML = X.items.map((t, k) => { let h = ''; if (X.sections.length > 1 && t.q.k !== last) { last = t.q.k; h = `<div class="gsec">${esc(t.q.k)}</div>`; } return h + `<button type="button" class="nb${X.flag[k] ? ' r' : X.ans[k] !== null ? ' f' : ''}${k === X.i ? ' cur' : ''}" data-k="${k}" aria-label="Soal ${k + 1}">${k + 1}</button>`; }).join('');
  const cur = $('grid').querySelector('.cur'); if (cur && cur.scrollIntoViewIfNeeded) cur.scrollIntoViewIfNeeded(false);
}
$('qcard').addEventListener('click', e => { const b = e.target.closest('button.ch'); if (!b || !X) return; if (X.learn && X.ans[X.i] !== null) return; X.ans[X.i] = +b.dataset.j; render(); });
$('grid').addEventListener('click', e => { const b = e.target.closest('.nb'); if (!b) return; X.i = +b.dataset.k; render(); scrollTo({ top: 0 }); });
$('prev').onclick = () => { if (X.i > 0) { X.i--; render(); scrollTo({ top: 0 }); } };
$('next').onclick = () => { if (X.i < X.items.length - 1) { X.i++; render(); scrollTo({ top: 0 }); } else askFinish(); };
$('flag').onclick = () => { X.flag[X.i] = !X.flag[X.i]; render(); };
$('finish').onclick = () => askFinish();
$('quit').onclick = () => ask('Keluar dari tes?', 'Jawaban Anda tidak akan dinilai dan tidak disimpan.', () => { S.busy.stop(); S.busy = null; APP.go('beranda'); });
document.addEventListener('keydown', e => {
  if (!X || S.view !== 'vExam' || !$('dlg').classList.contains('hide') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const j = 'ABCDE12345'.indexOf(e.key.toUpperCase());
  if (j > -1 && !e.ctrlKey && !e.metaKey && !e.altKey) { const c = $('qcard').querySelectorAll('button.ch')[j % 5]; if (c) c.click(); }
  else if (e.key === 'ArrowRight') $('next').click(); else if (e.key === 'ArrowLeft') $('prev').click();
});
function askFinish() {
  const e = X.ans.filter(x => x === null).length, r = X.flag.filter(Boolean).length;
  ask('Selesaikan tes?', (e ? `Masih ada ${e} soal kosong. ` : 'Semua soal sudah dijawab. ') + (r ? `${r} soal ditandai ragu-ragu.` : ''), () => finish(false), 'Selesai', 'Kembali');
}

/* ---------- penilaian ---------- */
function scoreSKD() {
  const out = {}, tags = {};
  for (const k of ['TWK', 'TIU', 'TKP']) {
    const idx = X.items.map((t, i) => t.q.k === k ? i : -1).filter(i => i > -1); if (!idx.length) continue;
    let v = 0, ok = 0, empty = 0;
    for (const i of idx) {
      const q = X.items[i].q, a = X.ans[i], tg = (tags[k + ' · ' + (q.t || '-')] ||= { n: 0, ok: 0, pt: 0 }); tg.n++;
      if (a === null) { empty++; continue; }
      if (k === 'TKP') { v += q.s[a]; tg.pt += q.s[a]; if (q.s[a] === 5) { ok++; tg.ok++; } } else if (a === q.a) { v += 5; ok++; tg.ok++; }
    }
    const max = idx.length * 5, pg = idx.length === FULL[k].n ? FULL[k].pg : Math.ceil(FULL[k].pg * max / FULL[k].max);
    out[k] = { v, max, pg, ok, n: idx.length, empty, pass: v >= pg };
  }
  return { out, tags };
}
function finish(timeout, why) {
  clearInterval(tick); S.busy = null; PROC.off(); X.autoWhy = why;
  const dur = Math.round((Date.now() - X.t0) / 1000);
  if (X.mode === 'SKD') return finishSKD(timeout, dur);
  if (X.mode === 'TOPIK') return finishTopic(timeout, dur);
  return finishKOG(timeout, dur);
}
function finishSKD(timeout, dur) {
  const { out, tags } = scoreSKD(), ks = Object.keys(out);
  const tot = ks.reduce((s, k) => s + out[k].v, 0), max = ks.reduce((s, k) => s + out[k].max, 0), pass = ks.every(k => out[k].pass);
  const full = ks.every(k => out[k].n === FULL[k].n);
  const rows = ks.map(k => { const x = out[k]; return { name: k, sub: k === 'TKP' ? `${x.ok} jawaban terbaik` : `${x.ok} dari ${x.n} benar`, v: x.v, max: x.max, pg: x.pg, pass: x.pass, note: `ambang ${x.pg} · ${x.pass ? 'lolos' : 'belum'}` }; });
  const summary = { tes: X.title, mode_belajar: X.learn, waktu_habis: timeout, durasi_menit: Math.round(dur / 60), batas_waktu_menit: Math.round(X.timeSec / 60), total: tot, total_maks: max, lolos_semua: pass,
    subtes: Object.fromEntries(ks.map(k => [k, { nilai: out[k].v, maks: out[k].max, ambang_batas: out[k].pg, benar_atau_terbaik: out[k].ok, kosong: out[k].empty, jumlah_soal: out[k].n }])),
    per_materi: Object.fromEntries(Object.entries(tags).map(([t, x]) => [t, `${x.ok}/${x.n}`])) };
  if (X.proctor) { summary.pelanggaran = X.viol.length; summary.dikumpulkan_otomatis_karena_pelanggaran = X.autoWhy === 'pelanggaran'; }
  const viol = X.proctor ? (X.autoWhy === 'pelanggaran' ? `Dikumpulkan otomatis karena ${X.viol.length} pelanggaran pengawasan. ` : `Pelanggaran pengawasan: ${X.viol.length}. `) : '';
  RESULT.open({
    kind: X.kind, title: pass ? (ks.length > 1 ? 'Lolos semua ambang batas' : 'Lolos ambang batas') : 'Belum lolos ambang batas',
    sub: viol + (timeout ? 'Waktu habis. ' : '') + (pass ? 'Pertahankan dan ulangi dengan urutan soal berbeda.' : 'Pelajari pembahasan, terutama soal yang salah, lalu coba lagi.'),
    total: tot, totalSub: `dari ${max} poin`, rows,
    note: full ? 'Garis kuning adalah ambang batas resmi formasi umum' + (ks.length === 3 ? ': TWK 65, TIU 80, TKP 166.' : ` untuk ${ks[0]}: ${out[ks[0]].pg}.`) : 'Garis kuning adalah ambang batas yang disesuaikan proporsional ke jumlah soal (dari TWK 65/150, TIU 80/175, TKP 166/225).',
    review: { items: X.items, ans: X.ans, flag: X.flag },
    again: () => X0.to ? startTO(X0.to) : startSKD(X0.sec, X0.learn, X0.shuf, X0.paket, X0.proctor),
    attempt: { kind: X.kind, title: X.title, score: tot, max_score: max, passed: pass, duration_sec: dur, detail: { paket: X0.paket, ...(X.proctor ? { pelanggaran: X.viol } : {}), subtes: summary.subtes, per_materi: summary.per_materi, materi: tags, jawaban: X.items.map((t, i) => [t.q.id, X.ans[i]]) } },
    ai: { kind: 'SKD', summary },
    extra: el => ANALISIS.render(el, { materi: tags, out, isTO: !!X0.to, title: X.title, score: tot, kind: X.kind, paket: X0.paket })
  });
}
function finishKOG(timeout, dur) {
  const asp = {};
  X.items.forEach((t, i) => { const k = t.q.k, a = (asp[k] ||= { n: 0, ok: 0 }); a.n++; if (X.ans[i] === t.q.a) a.ok++; });
  const ok = Object.values(asp).reduce((s, a) => s + a.ok, 0), n = X.items.length, pct = Math.round(ok / n * 100);
  const cat = (p) => p >= 80 ? 'Sangat baik' : p >= 60 ? 'Baik' : p >= 40 ? 'Cukup' : 'Perlu latihan';
  const rows = Object.entries(asp).map(([k, a]) => { const p = Math.round(a.ok / a.n * 100); return { name: k, sub: `${a.ok} dari ${a.n} benar`, v: p, max: 100, pass: p >= 60, note: cat(p), unit: '%' }; });
  const summary = { tes: 'Psikotes kemampuan kognitif', waktu_habis: timeout, durasi_menit: Math.round(dur / 60), batas_waktu_menit: 25, benar: ok, jumlah_soal: n, persen: pct, per_aspek: Object.fromEntries(Object.entries(asp).map(([k, a]) => [k, `${a.ok}/${a.n}`])) };
  RESULT.open({
    kind: 'KOG', title: 'Kemampuan kognitif: ' + cat(pct).toLowerCase(), sub: (timeout ? 'Waktu habis. ' : '') + 'Persentase jawaban benar per aspek. Kategori adalah patokan latihan, bukan norma tes resmi.',
    total: pct + '%', totalSub: `${ok} dari ${n} benar`, rows, note: 'Garis kuning menandai 60%, batas kategori "baik".',
    review: { items: X.items, ans: X.ans, flag: X.flag },
    again: () => startKOG(X0.learn, X0.shuf),
    attempt: { kind: 'KOG', title: 'Psikotes kognitif', score: ok, max_score: n, passed: null, duration_sec: dur, detail: { per_aspek: summary.per_aspek, jawaban: X.items.map((t, i) => [t.q.id, X.ans[i]]) } },
    ai: { kind: 'KOG', summary }
  });
}

/* ---------- mulai ---------- */
let X0 = {};
function startSKD(sec, learn, shuf, paket = '1', proctor = false) {
  proctor = proctor && !learn; // mode belajar tidak memakai pengawasan
  const go = () => {
    X0 = { sec, learn, shuf, paket, proctor };
    const sections = sec === 'ALL' ? ['TWK', 'TIU', 'TKP'] : [sec];
    const qs = sections.flatMap(k => { const g = paketQs(paket, k); return shuf ? shuffle(g) : g; });
    const items = wrap(qs, shuf);
    run({ mode: 'SKD', kind: 'SKD-' + sec, title: (sec === 'ALL' ? 'Simulasi SKD lengkap' : NAME[sec]) + ' · ' + PNAME(paket), sections, items, learn, proctor, timeSec: Math.round(items.length * 100 * 60 / 110) });
  };
  if (!proctor) return go();
  const fs = PROC.canFs();
  ask('Mulai mode ujian?', `${fs ? 'Tes berjalan dalam layar penuh. ' : ''}Pindah tab, membuka aplikasi lain${fs ? ', atau keluar dari layar penuh' : ''} dicatat sebagai pelanggaran, seperti Try Out. Pada pelanggaran ke-3, tes otomatis dikumpulkan.`, () => { if (fs) PROC.enterFs(); go(); }, 'Mulai', 'Batal');
}
/* Try Out: simulasi lengkap dengan pengawasan (premium) */
/* soal satu set Try Out: soal tulisan khusus + soal figural dari generator dengan seed tetap */
function toQs(n, k) {
  const qs = APP.S.banks.SKD.filter(q => q.k === k && q.p === 100 + n && q.active !== false);
  if (k !== 'TIU' || !qs.length) return qs;
  const sisa = FULL.TIU.n - qs.length, mx = Math.min(3, Math.ceil(sisa / 2)); // figural: serial/analogi + penalaran matriks
  return qs.concat(GEN.make(['Figural'], sisa - mx, 9000 + n * 37), GEN.make(['Penalaran matriks'], mx, 9500 + n * 37));
}
function startTO(n) {
  n = +n;
  const fs = PROC.canFs();
  ask('Mulai Try Out?', `Try Out ${n}: 110 soal, 100 menit. ${fs ? 'Tes berjalan dalam layar penuh. ' : ''}Pindah tab, membuka aplikasi lain${fs ? ', atau keluar dari layar penuh' : ''} dicatat sebagai pelanggaran. Pada pelanggaran ke-3, tes otomatis dikumpulkan. Salin teks dan klik kanan dinonaktifkan. Pastikan koneksi stabil dan notifikasi dimatikan.`, () => {
    if (fs) PROC.enterFs();
    X0 = { sec: 'ALL', learn: false, shuf: true, paket: 'TO' + n, to: n };
    const sections = ['TWK', 'TIU', 'TKP'];
    const items = wrap(sections.flatMap(k => shuffle(toQs(n, k))), true);
    run({ mode: 'SKD', kind: 'TO', title: 'Try Out ' + n, sections, items, learn: false, proctor: true, timeSec: 100 * 60 });
  }, 'Mulai Try Out');
}
/* latihan 10 soal per topik materi (mode belajar) */
function startTopic(sec, tags, judul) {
  X0 = { sec, tags, judul };
  const genTags = tags.filter(t => GEN.GROUPS[t]);
  const hand = shuffle(APP.S.banks.SKD.filter(q => q.k === sec && q.active !== false && !(q.p > 100) && tags.includes(q.t)));
  const qs = genTags.length ? [...hand.slice(0, 4), ...GEN.make(genTags, 10 - Math.min(4, hand.length), undefined, 2)] : hand.slice(0, 10);
  run({ mode: 'TOPIK', kind: 'TOPIK', title: 'Latihan materi: ' + judul, sections: [sec], items: wrap(shuffle(qs), true), learn: true, timeSec: 0 });
}
function finishTopic(timeout, dur) {
  const sec = X.sections[0], tk = sec === 'TKP', g = {};
  X.items.forEach((t, i) => { const q = t.q, a = X.ans[i], x = (g[q.t || sec] ||= { n: 0, ok: 0, pt: 0 }); x.n++; if (a === null) return; if (tk) { x.pt += q.s[a]; if (q.s[a] === 5) x.ok++; } else if (a === q.a) x.ok++; });
  const n = X.items.length, V = Object.values(g), ok = V.reduce((s, x) => s + x.ok, 0), pts = V.reduce((s, x) => s + x.pt, 0);
  const pct = tk ? Math.round(pts / (n * 5) * 100) : Math.round(ok / n * 100);
  const rows = Object.entries(g).map(([t, x]) => { const v = tk ? Math.round(x.pt / (x.n * 5) * 100) : Math.round(x.ok / x.n * 100); return { name: t, sub: tk ? `rata-rata ${(x.pt / x.n).toFixed(1).replace('.', ',')} poin` : `${x.ok} dari ${x.n} benar`, v, max: 100, unit: '%', pass: v >= (tk ? 74 : 60), note: v >= 80 ? 'Menguasai' : v >= 60 ? 'Cukup' : 'Perlu belajar lagi' }; });
  const summary = { tes: X.title + ' (latihan 10 soal, mode belajar)', bagian: sec, benar_atau_terbaik: ok, jumlah_soal: n, persen: pct, per_materi: Object.fromEntries(Object.entries(g).map(([t, x]) => [t, tk ? `rata-rata ${(x.pt / x.n).toFixed(1)} poin dari 5` : `${x.ok}/${x.n}`])) };
  RESULT.open({
    kind: 'TOPIK', title: pct >= 80 ? 'Topik ini sudah Anda kuasai' : pct >= 60 ? 'Cukup menguasai topik ini' : 'Topik ini perlu dipelajari lagi',
    sub: 'Hasil latihan materi ' + X0.judul + '. Baca lagi pembahasan soal yang salah, lalu ulangi dengan soal berbeda.',
    total: pct + '%', totalSub: tk ? `${pts} dari ${n * 5} poin` : `${ok} dari ${n} benar`, rows,
    note: tk ? 'Garis kuning menandai 60%. Untuk lolos TKP, targetkan rata-rata minimal 3,7 poin per soal (74%).' : 'Garis kuning menandai 60%.',
    review: { items: X.items, ans: X.ans, flag: X.flag },
    again: () => startTopic(X0.sec, X0.tags, X0.judul),
    attempt: { kind: 'TOPIK', title: X.title, score: tk ? pts : ok, max_score: tk ? n * 5 : n, passed: null, duration_sec: dur, detail: { bagian: sec, per_materi: summary.per_materi, jawaban: X.items.map((t, i) => [t.q.id, X.ans[i]]),
      // soal generator diacak tanpa seed, jadi isinya disimpan agar bisa dibuka lagi di admin
      soal: Object.fromEntries(X.items.filter(t => String(t.q.id).startsWith('gen-')).map(({ q }) => [q.id, { k: q.k, t: q.t, q: q.q, o: q.o, a: q.a, s: q.s, e: q.e, fig: q.fig, fo: q.fo }])) } },
    ai: { kind: 'SKD', summary }
  });
}
function startKOG(learn, shuf) {
  X0 = { learn, shuf };
  const sections = ['Verbal', 'Numerik', 'Logika', 'Spasial'];
  run({ mode: 'KOG', kind: 'KOG', title: 'Psikotes kemampuan kognitif', sections, items: build(APP.S.banks.KOG, sections, shuf), learn, timeSec: 25 * 60 });
}

/* ---------- halaman hasil (dipakai semua tes) ---------- */
const RESULT = (() => {
  let R = null, filter = 'all';
  function open(r) {
    R = r; filter = 'all';
    $('rTitle').textContent = r.title; $('rSub').textContent = r.sub;
    $('rTotal').innerHTML = `${esc(r.total)}<small>${esc(r.totalSub || '')}</small>`;
    $('rRows').innerHTML = (r.rows || []).map(x => `<div class="srow"><div class="nm">${esc(x.name)}<small>${esc(x.sub)}</small></div>
      <div class="track">${'pg' in x || x.unit === '%' ? '' : ''}<div class="fill${x.pass ? ' pass' : ''}" style="width:0" data-w="${Math.max(0, Math.min(100, x.v / x.max * 100))}"></div>${x.pg != null ? `<div class="pg" style="left:${x.pg / x.max * 100}%"></div>` : x.unit === '%' ? '<div class="pg" style="left:60%"></div>' : ''}</div>
      <div class="v">${esc(x.v)}${x.unit === '%' ? '%' : ' / ' + esc(x.max)}<small>${esc(x.note || '')}</small></div></div>`).join('') + (r.note ? `<p class="small mute">${esc(r.note)}</p>` : '');
    $('rRows').classList.toggle('hide', !(r.rows || []).length);
    $('rExtra').innerHTML = ''; if (r.extra) r.extra($('rExtra'));
    requestAnimationFrame(() => requestAnimationFrame(() => { for (const f of $('rRows').querySelectorAll('.fill')) f.style.width = f.dataset.w + '%'; }));
    $('rRevWrap').classList.toggle('hide', !r.review);
    if (r.review) paintReview();
    // Analisis AI hanya untuk psikotes menggambar; tes lain cukup nilai + pembahasan
    const useAI = !!(R.ai && AI_KINDS.includes(R.ai.kind));
    document.querySelector('#vResult section.ai').classList.toggle('hide', !useAI);
    $('aiOut').innerHTML = ''; $('aiBtn').classList.add('hide');
    setHash('hasil'); show('vResult');
    const isTO = r.kind === 'TO', rk = $('rRank');
    rk.classList.toggle('hide', !isTO); rk.innerHTML = isTO ? '<p class="mute small"><span class="spin"></span> Menyimpan nilai dan memuat peringkat…</p>' : '';
    save().then(() => { if (isTO) APP.paintRank(rk, { compact: true, limit: 10, score: R.attempt && R.attempt.score }); if (useAI) runAI(); });
  }
  async function save() {
    try { R.id = await API.saveAttempt(R.attempt); }
    catch (e) { console.warn(e); toast('Hasil tidak tersimpan ke server: ' + e.message); }
  }
  async function runAI() {
    if (!(R.ai && AI_KINDS.includes(R.ai.kind))) return;
    const out = $('aiOut'), btn = $('aiBtn');
    btn.classList.add('hide');
    // Progres perkiraan: AI tidak mengirim progres asli, jadi persentase naik mendekati 95% lalu 100% saat jawaban tiba
    const draw = R.ai.kind === 'DRAW', tau = draw ? 11000 : 7000, t0 = Date.now();
    out.innerHTML = `<div class="aiprog"><div class="row"><span id="aiStage">Mengirim hasil tes…</span><span class="sp"></span><b id="aiPct">0%</b></div><div class="kbar"><i id="aiBar" style="width:0;transition:width .3s"></i></div><p class="small mute" id="aiNote">Biasanya selesai dalam 5–20 detik.</p></div>`;
    const stage = (p, t) => p >= 100 ? 'Selesai' : t > 30000 ? 'Server AI sedang ramai, sistem mencoba lagi otomatis…' : p < 15 ? 'Mengirim hasil tes…' : p < 45 ? (draw ? 'AI mengamati gambar Anda…' : 'AI membaca jawaban Anda…') : p < 80 ? 'Menyusun analisis dan saran…' : 'Hampir selesai…';
    const paint = (p) => { const t = Date.now() - t0, s = $('aiStage'); if (!s) return; $('aiPct').textContent = Math.floor(p) + '%'; $('aiBar').style.width = p + '%'; s.textContent = stage(p, t); };
    const prog = setInterval(() => paint(95 * (1 - Math.exp(-(Date.now() - t0) / tau))), 200);
    try {
      const text = await API.ai(R.ai.kind, R.ai.summary, R.ai.images);
      clearInterval(prog); paint(100);
      await new Promise(r => setTimeout(r, 350));
      out.innerHTML = md(text);
      API.setAI(R.id, text);
    } catch (e) {
      clearInterval(prog);
      out.innerHTML = `<p class="msg">${esc(e.message)}</p>`;
      if (API.online) { btn.classList.remove('hide'); btn.textContent = 'Coba analisis lagi'; }
    }
  }
  $('aiBtn').onclick = () => runAI();
  function paintReview() {
    const { items, ans, flag } = R.review;
    const wrong = i => ans[i] === null || !isRight(items[i], ans[i]);
    const nW = items.filter((_, i) => wrong(i)).length, nR = flag.filter(Boolean).length;
    $('flt').innerHTML = [['all', 'Semua (' + items.length + ')'], ['wrong', 'Salah / kurang (' + nW + ')'], ['flag', 'Ragu-ragu (' + nR + ')']].map(([v, t]) => `<button type="button" class="btn sm${filter === v ? ' on' : ''}" data-f="${v}">${t}</button>`).join('');
    const html = items.map((it, i) => {
      if (filter === 'wrong' && !wrong(i)) return ''; if (filter === 'flag' && !flag[i]) return '';
      const q = it.q, a = ans[i];
      return `<article class="card"><div class="qno">${esc(q.k)} · Nomor ${i + 1}${q.t ? ' · ' + esc(q.t) : ''}${a === null ? ' · tidak dijawab' : ''}</div><div class="qtext">${txt(q, q.q)}</div>${q.fig ? `<div class="qfig">${q.fig}</div>` : ''}` +
        it.map.map((_, j) => optHTML({ q, map: it.map }, j, a, true, true).replace(/<span class="pt">.*?<\/span>/, q.k === 'TKP' ? `<span class="pt">${q.s[it.map[j]]} poin</span>` : '')).join('') +
        `<div class="exp">${txt(q, q.e)}</div></article>`;
    }).join('');
    $('rev').innerHTML = html || '<p class="mute">Tidak ada soal pada filter ini.</p>';
  }
  $('flt').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; paintReview(); });
  $('rAgain').onclick = () => R && R.again && R.again();
  $('rHome').onclick = () => APP.go('beranda');
  return { open };
})();

return { startSKD, startTO, startKOG, startTopic, RESULT, SEED };
})();
