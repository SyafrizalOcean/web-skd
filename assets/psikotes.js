/* Psikotes: Kraepelin, kepribadian gaya DISC, tes menggambar (Wartegg, orang, pohon) */
window.PSI = (() => {
const { $, esc, toast, ask, S, show, setHash } = APP;
const R = () => EXAM.RESULT;

/* ======================= KRAEPELIN ======================= */
let K = null, kTick = null;
const DIG = 46; // 46 angka per lajur = 45 penjumlahan
function kraepelin() {
  $('kraIntro').classList.remove('hide'); $('kraRun').classList.add('hide');
  setHash('tes'); show('vKra');
}
document.querySelectorAll('[data-kcols]').forEach(b => b.onclick = () => kStart(+b.dataset.kcols));
function kStart(cols) {
  K = { cols, sec: 15, col: 0, pos: 0, left: 15, data: Array.from({ length: cols }, () => Array.from({ length: DIG }, () => 1 + Math.floor(Math.random() * 9))), ans: Array.from({ length: cols }, () => []), t0: Date.now() };
  $('kraIntro').classList.add('hide'); $('kraRun').classList.remove('hide');
  S.busy = { stop() { clearInterval(kTick); K = null; } };
  clearInterval(kTick);
  kTick = setInterval(() => { K.left--; if (K.left <= 0) { K.col++; K.pos = 0; K.left = K.sec; if (K.col >= K.cols) { clearInterval(kTick); return kFinish(); } toast('Pindah ke lajur ' + (K.col + 1)); } kPaint(); }, 1000);
  kPaint();
}
function kPaint() {
  if (!K) return;
  const d = K.data[K.col], a = K.ans[K.col], lo = Math.max(0, K.pos - 2), hi = Math.min(DIG - 1, lo + 8);
  let h = '';
  for (let i = lo; i <= hi; i++) {
    const cur = i === K.pos || i === K.pos + 1;
    const av = i < a.length ? a[i].v : i === K.pos && i < DIG - 1 ? '?' : '';
    h += `<div class="kcell${cur ? ' cur' : ''}"><span class="d">${d[i]}</span><span class="a${i === K.pos ? ' now' : ''}">${av}</span></div>`;
  }
  $('kcol').innerHTML = h;
  $('kLane').textContent = `Lajur ${K.col + 1} dari ${K.cols}`;
  $('kLeft').textContent = K.left + ' detik';
  $('kDone').textContent = `${a.length} terjawab di lajur ini`;
  $('kBarI').style.width = (K.left / K.sec * 100) + '%';
}
function kInput(v) {
  if (!K || K.pos >= DIG - 1) return;
  const d = K.data[K.col], right = (d[K.pos] + d[K.pos + 1]) % 10;
  K.ans[K.col].push({ v, ok: v === right });
  K.pos++; kPaint();
}
$('pad').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) kInput(+b.dataset.n); });
document.addEventListener('keydown', e => { if (S.view === 'vKra' && K && /^[0-9]$/.test(e.key)) { kInput(+e.key); e.preventDefault(); } });
$('kQuit').onclick = () => ask('Hentikan tes?', 'Hasil tes Kraepelin ini tidak akan disimpan.', () => { S.busy.stop(); S.busy = null; APP.go('beranda'); });
function kFinish() {
  S.busy = null;
  const n = K.ans.map(c => c.length), err = K.ans.map(c => c.filter(x => !x.ok).length);
  const tot = n.reduce((s, x) => s + x, 0), te = err.reduce((s, x) => s + x, 0);
  const mean = tot / K.cols, range = Math.max(...n) - Math.min(...n);
  const xm = (K.cols - 1) / 2; let num = 0, den = 0; n.forEach((y, i) => { num += (i - xm) * (y - mean); den += (i - xm) ** 2; });
  const slope = den ? num / den : 0, acc = tot ? (tot - te) / tot * 100 : 0;
  const half = Math.floor(K.cols / 2), h1 = n.slice(0, half).reduce((s, x) => s + x, 0) / half, h2 = n.slice(half).reduce((s, x) => s + x, 0) / (K.cols - half);
  const lab = { acc: acc >= 95 ? 'Sangat teliti' : acc >= 90 ? 'Teliti' : acc >= 80 ? 'Cukup teliti' : 'Perlu lebih teliti', rng: range <= 4 ? 'Stabil' : range <= 8 ? 'Cukup stabil' : 'Kurang stabil', slope: slope > 0.05 ? 'Meningkat' : slope < -0.05 ? 'Menurun' : 'Bertahan' };
  const dur = Math.round((Date.now() - K.t0) / 1000);
  const summary = { tes: 'Kraepelin', jumlah_lajur: K.cols, detik_per_lajur: K.sec, total_dijawab: tot, total_salah: te, rata2_per_lajur: +mean.toFixed(2), ketelitian_persen: +acc.toFixed(1), rentang_tertinggi_terendah: range, kemiringan_tren: +slope.toFixed(3), rata2_paruh_awal: +h1.toFixed(2), rata2_paruh_akhir: +h2.toFixed(2), jumlah_per_lajur: n, salah_per_lajur: err };
  const cols = n, errs = err;
  R().open({
    kind: 'KRA', title: 'Hasil tes Kraepelin', sub: 'Penilaian empat aspek: kecepatan, ketelitian, keajegan, dan ketahanan kerja. Label adalah patokan latihan, bukan norma baku.',
    total: mean.toFixed(1), totalSub: 'rata-rata jawaban per lajur',
    rows: [
      { name: 'Kecepatan', sub: `${tot} jawaban dalam ${K.cols} lajur`, v: +mean.toFixed(1), max: 45, note: 'rata-rata per lajur' },
      { name: 'Ketelitian', sub: `${te} jawaban salah`, v: +acc.toFixed(1), max: 100, unit: '%', pass: acc >= 90, note: lab.acc },
      { name: 'Keajegan', sub: `selisih tertinggi–terendah ${range}`, v: Math.max(0, 45 - range), max: 45, pass: range <= 8, note: lab.rng },
      { name: 'Ketahanan', sub: `awal ${h1.toFixed(1)} → akhir ${h2.toFixed(1)}`, v: Math.round(h2), max: 45, pass: slope >= -0.05, note: lab.slope }
    ],
    note: 'Keajegan digambarkan sebagai 45 dikurangi selisih jumlah jawaban lajur tertinggi dan terendah; makin panjang, makin stabil.',
    extra: (el) => {
      el.innerHTML = '<div class="card" style="margin-bottom:18px"><h3 style="font-size:18px;margin-bottom:4px">Grafik kerja per lajur</h3><p class="small mute">Garis biru: jumlah jawaban. Batang kuning: jumlah salah.</p><div class="fig" id="kfig"></div></div>';
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); $('kfig').appendChild(s);
      const draw = () => {
        const W = s.clientWidth, H = s.clientHeight, p = { l: 34, r: 10, t: 12, b: 26 }, mx = Math.max(10, ...cols) + 2;
        const x = i => p.l + (cols.length === 1 ? 0.5 : i / (cols.length - 1)) * (W - p.l - p.r), y = v => H - p.b - v / mx * (H - p.t - p.b);
        const bw = Math.max(2, (W - p.l - p.r) / cols.length * .5);
        let g = '';
        for (let v = 0; v <= mx; v += mx > 30 ? 10 : 5) g += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${p.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${v}</text>`;
        g += errs.map((e, i) => e ? `<rect x="${x(i) - bw / 2}" y="${y(e)}" width="${bw}" height="${y(0) - y(e)}" fill="var(--hi)"/>` : '').join('');
        g += `<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" points="${cols.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>`;
        const step = W < 520 ? Math.ceil(cols.length / 5) : Math.ceil(cols.length / 10);
        g += cols.map((_, i) => i % step === 0 || i === cols.length - 1 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--mute)">${i + 1}</text>` : '').join('');
        s.innerHTML = g;
      };
      const ro = new ResizeObserver(draw); ro.observe(s);
    },
    again: () => kraepelin(),
    attempt: { kind: 'KRA', title: 'Kraepelin ' + K.cols + ' lajur', score: tot - te, max_score: null, passed: null, duration_sec: dur, detail: summary },
    ai: { kind: 'KRA', summary }
  });
  K = null;
}

/* ======================= DISC ======================= */
let D = null;
function disc() {
  const G = window.DISC_GROUPS;
  D = { i: 0, pick: G.map(() => ({ p: null, k: null })), order: G.map((_, gi) => { const o = [0, 1, 2, 3]; for (let r = 0; r < gi % 4; r++) o.push(o.shift()); return gi % 2 ? o.reverse() : o; }), t0: Date.now() };
  S.busy = { stop() { D = null; } };
  dPaint(); setHash('tes'); show('vDisc');
}
function dPaint() {
  const G = window.DISC_GROUPS, g = G[D.i], pk = D.pick[D.i];
  $('dProg').textContent = `Kelompok ${D.i + 1} dari ${G.length}`;
  $('dBar').style.width = ((D.i + 1) / G.length * 100) + '%';
  $('dq').innerHTML = D.order[D.i].map(j => `<div class="drow"><span class="w">${esc(g[j])}</span><button type="button" data-p="${j}" class="${pk.p === j ? 'pm' : ''}" aria-label="Paling sesuai: ${esc(g[j])}">P</button><button type="button" data-k="${j}" class="${pk.k === j ? 'pk' : ''}" aria-label="Paling tidak sesuai: ${esc(g[j])}">K</button></div>`).join('');
  $('dPrev').disabled = D.i === 0;
  $('dNext').disabled = pk.p === null || pk.k === null;
  $('dNext').textContent = D.i === G.length - 1 ? 'Lihat hasil' : 'Berikutnya';
}
$('dq').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !D) return; const pk = D.pick[D.i];
  if (b.dataset.p) { const j = +b.dataset.p; pk.p = j; if (pk.k === j) pk.k = null; }
  if (b.dataset.k) { const j = +b.dataset.k; pk.k = j; if (pk.p === j) pk.p = null; }
  dPaint();
  if (pk.p !== null && pk.k !== null && D.i < window.DISC_GROUPS.length - 1) setTimeout(() => { if (D && D.pick[D.i] === pk) { D.i++; dPaint(); } }, 350);
});
$('dPrev').onclick = () => { if (D.i > 0) { D.i--; dPaint(); } };
$('dNext').onclick = () => { if (D.i < window.DISC_GROUPS.length - 1) { D.i++; dPaint(); } else dFinish(); };
$('dQuit').onclick = () => ask('Hentikan tes?', 'Jawaban tes kepribadian ini tidak akan disimpan.', () => { S.busy.stop(); S.busy = null; APP.go('beranda'); });
function dFinish() {
  S.busy = null;
  const T = 'DISC', M = { D: 0, I: 0, S: 0, C: 0 }, Lc = { D: 0, I: 0, S: 0, C: 0 };
  D.pick.forEach(p => { M[T[p.p]]++; Lc[T[p.k]]++; });
  const C = Object.fromEntries([...T].map(t => [t, M[t] - Lc[t]]));
  const rank = [...T].sort((a, b) => C[b] - C[a]), main = rank[0], sec = rank[1], I = window.DISC_INFO;
  const words = D.pick.map((p, gi) => ({ paling_sesuai: window.DISC_GROUPS[gi][p.p], paling_tidak_sesuai: window.DISC_GROUPS[gi][p.k] }));
  const summary = { tes: 'Kepribadian gaya DISC (24 kelompok)', most: M, least: Lc, change: C, gaya_utama: main + ' (' + I[main].n + ')', gaya_kedua: sec + ' (' + I[sec].n + ')', pilihan: words };
  R().open({
    kind: 'DISC', title: 'Gaya utama: ' + I[main].c, sub: `Profil ${main}${sec} — ${I[main].n} dengan unsur ${I[sec].n}. Hasil ini menggambarkan kecenderungan, bukan benar atau salah.`,
    total: main + sec, totalSub: 'kode profil',
    rows: [...T].map(t => ({ name: t + ' · ' + I[t].n, sub: `P ${M[t]} · K ${Lc[t]}`, v: C[t] + 24, max: 48, pass: t === main, note: 'skor ' + (C[t] > 0 ? '+' : '') + C[t] })),
    note: 'Skor = jumlah dipilih "paling sesuai" dikurangi "paling tidak sesuai" (rentang −24 sampai +24). Garis tengah batang adalah 0.',
    extra: (el) => { el.innerHTML = `<div class="cards" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:18px">${[main, sec].map(t => `<div class="card"><span class="tag">${t} · ${esc(I[t].n)}</span><h3 style="font-size:20px;margin:10px 0 6px">${esc(I[t].c)}</h3><p class="mute">${esc(I[t].d)}</p></div>`).join('')}</div>`; setTimeout(() => el.closest('#vResult').querySelectorAll('.track').forEach(tr => { if (!tr.querySelector('.pg')) tr.insertAdjacentHTML('beforeend', '<div class="pg" style="left:50%"></div>'); }), 0); },
    again: () => disc(),
    attempt: { kind: 'DISC', title: 'Kepribadian DISC', score: null, max_score: null, passed: null, duration_sec: Math.round((Date.now() - D.t0) / 1000), detail: { most: M, least: Lc, change: C, profil: main + sec } },
    ai: { kind: 'DISC', summary }
  });
  D = null;
}

/* ======================= TES MENGGAMBAR ======================= */
function pad(c) { const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; return x; }
function makeCanvas(cv, opt) {
  if (cv._ed) return cv._ed; // satu editor per kanvas agar pendengar tidak menumpuk
  const ctx = pad(cv); const st = { tool: 'pen', size: 4, undo: [], drawing: false, dirty: false };
  const snap = () => { st.undo.push(ctx.getImageData(0, 0, cv.width, cv.height)); if (st.undo.length > 25) st.undo.shift(); };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); snap(); st.drawing = true; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .1, y + .1); stroke(); st.dirty = true; });
  cv.addEventListener('pointermove', e => { if (!st.drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); stroke(); });
  const end = () => { st.drawing = false; opt.onChange && opt.onChange(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  function stroke() { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = st.tool === 'eraser' ? 'destination-out' : 'source-over'; ctx.strokeStyle = '#111'; ctx.lineWidth = st.tool === 'eraser' ? st.size * 5 : st.size; ctx.stroke(); }
  return cv._ed = {
    st, ctx,
    setTool(t) { st.tool = t; }, setSize(s) { st.size = s; },
    undo() { const d = st.undo.pop(); if (d) { ctx.putImageData(d, 0, 0); opt.onChange && opt.onChange(); } },
    clear() { snap(); ctx.clearRect(0, 0, cv.width, cv.height); st.dirty = false; opt.onChange && opt.onChange(); },
    load(img) { ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, cv.width, cv.height); if (img) ctx.putImageData(img, 0, 0); st.undo = []; st.dirty = !!img; st.drawing = false; },
    data() { return ctx.getImageData(0, 0, cv.width, cv.height); }
  };
}
// gabungkan lapisan stimulus (putih + stimulus) dengan lapisan gambar
function flatten(w, h, stim, layer) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = pad(c);
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.strokeStyle = '#111'; x.lineWidth = Math.max(2, w / 150);
  if (stim) stim(x, w);
  if (layer) { const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(layer, 0, 0); x.drawImage(t, 0, 0); }
  return c;
}
let W = null, ed = null;
const SZ = 600;
function draw(type) {
  W = { type, t0: Date.now(), boxes: Array.from({ length: 8 }, () => ({ img: null, title: '', order: null })), seq: 0 };
  S.busy = { stop() { W = null; } };
  const info = {
    W: ['Tes Wartegg', 'Lengkapi kedelapan kotak menjadi gambar yang bermakna, dengan memanfaatkan tanda kecil yang sudah ada di setiap kotak. Kerjakan dengan urutan bebas, lalu beri judul tiap gambar.'],
    O: ['Tes menggambar orang', 'Gambarlah satu orang secara utuh dari kepala sampai kaki, bukan gambar kartun atau orang lidi. Setelah selesai, ceritakan siapa orang itu, usianya, dan apa yang sedang ia lakukan.'],
    P: ['Tes menggambar pohon', 'Gambarlah sebatang pohon berkayu (bukan pohon kelapa, pisang, atau bambu) secara utuh beserta akar, batang, dahan, dan daunnya. Setelah selesai, sebutkan jenis dan usia pohon tersebut.']
  }[type];
  $('drTitle').textContent = info[0]; $('drInfo').textContent = info[1];
  $('wgrid').classList.toggle('hide', type !== 'W'); $('single').classList.toggle('hide', type === 'W');
  if (type === 'W') {
    $('wgrid').innerHTML = window.WARTEGG.map((s, i) => `<div class="wbox"><span class="n">Kotak ${i + 1}</span><canvas width="300" height="300" data-b="${i}" aria-label="Kotak ${i + 1}: ${esc(s.n)}"></canvas><input class="i" data-t="${i}" placeholder="Judul gambar" maxlength="60"></div>`).join('');
    $('wgrid').querySelectorAll('canvas').forEach(c => wThumb(+c.dataset.b));
  } else {
    const cv = $('scv'); cv.width = SZ; cv.height = type === 'O' ? 800 : 800; cv.classList.add('tall');
    ed = makeCanvas(cv, {}); ed.load(null);
    $('story').value = ''; $('storyL').textContent = type === 'O' ? 'Ceritakan gambar Anda: siapa orang itu, berapa usianya, dan sedang apa?' : 'Pohon apa ini, berapa kira-kira usianya, dan bagaimana keadaannya?';
    toolsBind($('stools'), () => ed);
  }
  setHash('tes'); show('vDraw');
}
function wThumb(i) {
  const c = $('wgrid').querySelector(`canvas[data-b="${i}"]`), f = flatten(SZ, SZ, window.WARTEGG[i].draw, W.boxes[i].img);
  const x = c.getContext('2d'); x.clearRect(0, 0, 300, 300); x.drawImage(f, 0, 0, 300, 300);
}
$('wgrid').addEventListener('click', e => { const c = e.target.closest('canvas'); if (c) wOpen(+c.dataset.b); });
$('wgrid').addEventListener('input', e => { const t = e.target.closest('input[data-t]'); if (t) W.boxes[+t.dataset.t].title = t.value; });
let wCur = -1, wEd = null;
function wOpen(i) {
  wCur = i; const cv = $('wcv');
  const bg = $('wbg'); bg.width = SZ; bg.height = SZ; const bx = pad(bg); bx.fillStyle = '#fff'; bx.fillRect(0, 0, SZ, SZ); bx.fillStyle = '#111'; bx.strokeStyle = '#111'; bx.lineWidth = 4; window.WARTEGG[i].draw(bx, SZ);
  wEd = makeCanvas(cv, {}); wEd.load(W.boxes[i].img);
  $('wDlgT').textContent = `Kotak ${i + 1}`;
  toolsBind($('wtools'), () => wEd);
  $('wDlg').classList.remove('hide');
}
$('wSave').onclick = () => { const b = W.boxes[wCur]; b.img = wEd.data(); if (b.order === null) b.order = ++W.seq; wThumb(wCur); $('wDlg').classList.add('hide'); };
$('wCancel').onclick = () => $('wDlg').classList.add('hide');
function toolsBind(el, get) {
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const E = get();
    if (b.dataset.tool) { E.setTool(b.dataset.tool); if (b.dataset.size) E.setSize(+b.dataset.size); el.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.act === 'undo') E.undo();
    if (b.dataset.act === 'clear') E.clear();
  };
  el.querySelectorAll('[data-tool]').forEach((x, i) => x.classList.toggle('on', i === 0));
  const E = get(); E.setTool('pen'); E.setSize(4);
}
$('drQuit').onclick = () => ask('Hentikan tes?', 'Gambar Anda tidak akan disimpan.', () => { S.busy.stop(); S.busy = null; APP.go('beranda'); });
$('drDone').onclick = () => {
  if (W.type === 'W') {
    const empty = W.boxes.filter(b => !b.img).length;
    if (empty) return ask('Ada kotak yang belum digambar', `${empty} kotak masih kosong. Dalam tes asli, semua kotak sebaiknya diisi. Tetap kirim untuk dinilai?`, drFinish, 'Tetap kirim', 'Lanjut menggambar');
  } else if (!ed.st.dirty) return toast('Kanvas masih kosong.');
  drFinish();
};
function drFinish() {
  S.busy = null;
  let img, meta;
  if (W.type === 'W') {
    const c = document.createElement('canvas'), u = 300; c.width = u * 4; c.height = u * 2 + 30; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    W.boxes.forEach((b, i) => { const f = flatten(SZ, SZ, window.WARTEGG[i].draw, b.img); const cx = (i % 4) * u, cy = Math.floor(i / 4) * (u + 15); x.drawImage(f, cx + 6, cy + 6, u - 12, u - 12); x.strokeStyle = '#111'; x.lineWidth = 2; x.strokeRect(cx + 6, cy + 6, u - 12, u - 12); x.fillStyle = '#0b2a6f'; x.font = 'bold 18px sans-serif'; x.fillText(String(i + 1), cx + 12, cy + 26); });
    img = c; meta = { tes: 'Wartegg (8 kotak)', kotak: W.boxes.map((b, i) => ({ nomor: i + 1, stimulus: window.WARTEGG[i].n, judul: b.title || '(tanpa judul)', urutan_dikerjakan: b.order, terisi: !!b.img })) };
  } else {
    img = flatten(SZ, 800, null, ed.data());
    meta = { tes: W.type === 'O' ? 'Menggambar orang (DAP)' : 'Menggambar pohon (BAUM)', cerita_peserta: $('story').value.trim() || '(tidak diisi)' };
  }
  const url = img.toDataURL('image/jpeg', .82), b64 = url.split(',')[1];
  const dur = Math.round((Date.now() - W.t0) / 1000); meta.durasi_menit = Math.round(dur / 60);
  const kind = 'DRAW-' + W.type, type = W.type;
  R().open({
    kind, title: meta.tes, sub: 'Interpretasi AI bersifat latihan dan refleksi diri, bukan diagnosis psikologis. Psikotes resmi dinilai oleh psikolog dengan mempertimbangkan banyak data.',
    total: Math.max(1, Math.round(dur / 60)) + ' mnt', totalSub: 'waktu menggambar', rows: [],
    extra: (el) => { el.innerHTML = `<div class="card" style="margin-bottom:18px"><img src="${url}" alt="Gambar Anda" style="width:100%;max-width:${type === 'W' ? 900 : 420}px;display:block;margin:0 auto;border-radius:8px;border:1px solid var(--line)">${type === 'W' ? `<div class="tbl" style="margin-top:14px"><table class="stack"><thead><tr><th>Kotak</th><th>Judul</th><th class="n">Urutan</th></tr></thead><tbody>${meta.kotak.map(k => `<tr><td>${k.nomor} · ${esc(k.stimulus)}</td><td>${esc(k.judul)}</td><td class="n">${k.urutan_dikerjakan ?? '–'}</td></tr>`).join('')}</tbody></table></div>` : `<p style="margin-top:12px"><b>Cerita Anda:</b> ${esc(meta.cerita_peserta)}</p>`}</div>`; },
    again: () => draw(type),
    attempt: { kind, title: meta.tes, score: null, max_score: null, passed: null, duration_sec: dur, detail: meta },
    ai: { kind: 'DRAW', summary: meta, images: [b64] }
  });
  W = null;
}

return { kraepelin, disc, draw };
})();
