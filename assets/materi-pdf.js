/* Unduh materi sebagai PDF: per topik (MATPDF.topic) atau satu bagian TWK/TIU/TKP (MATPDF.section).
   Halaman A4 disusun sebagai HTML (794×1123 px), dipecah per blok agar teks tidak terpotong,
   lalu tiap halaman difoto html2canvas dan disatukan jsPDF. Pustaka dimuat dari jsdelivr saat diklik. */
window.MATPDF = (() => {
const { esc, toast, S } = APP;
const M = window.MATERI, L = 'ABCDE', W = 794, H = 1123, SITE = 'hidayatbelajar.online';
const CDN = { pdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', h2c: 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js' };
const loaded = {};
const load = src => loaded[src] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error('Gagal memuat pustaka PDF. Periksa koneksi internet.')); }; document.head.appendChild(s); });
const url = h => (window.APP_CONFIG?.SITE_URL || 'https://' + SITE + '/') + '#' + h;
const NAMA = { TWK: 'Tes Wawasan Kebangsaan', TIU: 'Tes Intelegensia Umum', TKP: 'Tes Karakteristik Pribadi' };

/* ---------- gaya khusus PDF (selalu terang, tidak ikut tema web) ---------- */
const CSS = `
.pz{position:absolute;left:-20000px;top:0;width:${W}px;font:14.5px/1.6 "Plus Jakarta Sans",Arial,sans-serif;color:#1d2a40;-webkit-font-smoothing:antialiased}
.pz *{box-sizing:border-box}
.pz .mp-pg{position:relative;width:${W}px;height:${H}px;background:#fff;overflow:hidden;display:flex;flex-direction:column;margin-bottom:20px}
.pz .mp-pg::before{content:"";position:absolute;right:-120px;bottom:-120px;width:330px;height:330px;border-radius:50%;border:38px solid #f3f6fb}
.pz .mp-hd{position:relative;display:flex;align-items:center;gap:10px;margin:0 56px;padding:26px 0 12px;border-bottom:2px solid #013b78}
.pz .mp-hd img{width:30px;height:auto}
.pz .mp-wm{font:900 16px Nunito,"Plus Jakarta Sans",Arial,sans-serif;color:#013b78;letter-spacing:-.01em}.pz .mp-wm b{color:#e3a400;font-weight:900}
.pz .mp-hd .mp-tp{margin-left:auto;font-size:11.5px;font-weight:700;color:#5b6880;letter-spacing:.06em;text-transform:uppercase}
.pz .mp-hd .mp-tp i{font-style:normal;color:#fff;background:#013b78;border-radius:6px;padding:2px 7px;margin-right:6px}
.pz .mp-bd{position:relative;flex:1;margin:0 56px;padding-top:20px;overflow:hidden}
.pz .mp-ft{position:relative;display:flex;align-items:center;margin:0 56px;padding:12px 0 24px;border-top:1px solid #dfe5ee;font-size:11px;color:#7a869b}
.pz .mp-ft b{color:#013b78}.pz .mp-ft .mp-pn{margin-left:auto;font-weight:700;color:#013b78}
.pz .mp-ft .mp-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#feb902;margin:0 8px 1px}
/* sampul topik */
.pz .mp-band{position:relative;border-radius:18px;padding:30px 32px 28px;background:linear-gradient(135deg,#013b78 0%,#012e5b 100%);color:#fff;overflow:hidden;margin-bottom:22px}
.pz .mp-band::after{content:"";position:absolute;right:-50px;top:-70px;width:230px;height:230px;border-radius:50%;border:30px solid rgba(254,185,2,.16)}
.pz .mp-band .mp-kick{position:relative;display:flex;gap:8px;align-items:center;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#feb902}
.pz .mp-band .mp-kick span{background:#feb902;color:#012e5b;border-radius:6px;padding:3px 8px;letter-spacing:.06em}
.pz .mp-band h1{position:relative;font-size:34px;line-height:1.12;font-weight:800;margin:12px 0 10px;letter-spacing:-.015em;max-width:560px}
.pz .mp-band p{position:relative;color:#d5def0;font-size:14.5px;max-width:560px;margin:0}
.pz .mp-band .mp-no{position:absolute;right:30px;bottom:24px;text-align:right;font-size:11px;color:#aebbd6;letter-spacing:.06em;text-transform:uppercase}
.pz .mp-band .mp-no b{display:block;font-size:40px;line-height:1;color:#fff;letter-spacing:-.02em;font-weight:800}
.pz .mp-chips{display:flex;gap:8px;flex-wrap:wrap;margin:-6px 0 18px}
.pz .mp-chips span{font-size:11.5px;font-weight:700;color:#013b78;background:#eef3fb;border:1px solid #d6e1f2;border-radius:99px;padding:4px 11px}
/* isi */
.pz h3{font-size:18px;line-height:1.25;font-weight:800;color:#013b78;margin:20px 0 8px;padding-left:12px;border-left:4px solid #feb902}
.pz .mp-bd>:first-child,.pz .mp-keep>:first-child{margin-top:0}
.pz p{margin:6px 0}
.pz ul,.pz ol{margin:6px 0;padding-left:24px}.pz li{margin:4px 0}.pz li::marker{color:#e3a400;font-weight:800}
.pz b{color:#0f1d33}
.pz table{width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:13px;border:1px solid #d9e1ec}
.pz th{background:#013b78;color:#fff;text-align:left;padding:8px 10px;font-weight:700}
.pz td{padding:7px 10px;border-top:1px solid #e3e9f1;vertical-align:top}
.pz tbody tr:nth-child(even) td{background:#f6f8fc}
.pz .mp-sh{display:flex;align-items:center;gap:10px;margin:22px 0 10px;padding:12px 16px;border-radius:12px;background:#f3f6fb;border:1px solid #dfe6f1}
.pz .mp-sh h2{margin:0;font-size:19px;font-weight:800;color:#012e5b}
.pz .mp-sh .mp-pill{font-size:11px;font-weight:800;letter-spacing:.08em;border-radius:6px;padding:3px 8px;background:#feb902;color:#012e5b}
.pz .mp-sh .mp-pill.mp-nv{background:#013b78;color:#fff}
.pz .mp-sh small{margin-left:auto;font-size:12px;color:#5b6880}
.pz .mp-tips{border-radius:14px;padding:16px 18px;background:#fff8e1;border:1px solid #f6d77c;margin:16px 0 8px}
.pz .mp-tips h4{margin:0 0 6px;font-size:15.5px;color:#7a5600;display:flex;gap:8px;align-items:center}
.pz .mp-tips h4 i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#feb902;color:#012e5b;font-weight:900;font-size:13px}
.pz .mp-tips ul{margin:0}
/* contoh soal */
.pz .mp-q{border:1px solid #dbe2ec;border-radius:14px;padding:14px 16px;margin:10px 0}
.pz .mp-q .mp-qn{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6880;margin-bottom:6px}
.pz .mp-q .mp-qn b{color:#fff;background:#013b78;border-radius:6px;padding:2px 8px;margin-right:6px}
.pz .mp-q .mp-qt{margin-bottom:8px}.pz .mp-q .mp-qt table{margin:6px 0}
.pz .mp-q .mp-fig{display:flex;gap:10px;flex-wrap:wrap;align-items:center;width:fit-content;max-width:100%;background:#f3f6fb;border-radius:12px;padding:10px;margin:6px 0 10px;color:#0f1d33}
.pz .mp-q .mp-fig svg{width:64px;height:64px;background:#fff;border-radius:8px;border:1px solid #e3e9f1}
.pz .mp-q .mp-fig .qm{width:64px;height:64px;border-radius:8px;border:2px dashed #013b78;display:grid;place-items:center;font-weight:800;font-size:26px;color:#013b78}
.pz .mp-q .mp-fig .sep{font-weight:800;color:#5b6880}.pz .mp-q .mp-fig .mx{display:grid;grid-template-columns:repeat(3,64px);gap:6px}
.pz .mp-op{display:flex;gap:10px;align-items:flex-start;padding:5px 0}
.pz .mp-op .mp-l{flex:none;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;border:2px solid #013b78;color:#013b78;font-weight:800;font-size:12px}
.pz .mp-op svg{width:56px;height:56px;flex:none;color:#0f1d33;background:#fff;border:1px solid #e3e9f1;border-radius:8px}
.pz .mp-ops.mp-fo{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.pz .mp-ops.mp-fo .mp-op{flex-direction:column;align-items:center}
.pz .mp-key{border-left:4px solid #1a9b62;background:#f1faf5;border-radius:0 12px 12px 0;padding:12px 16px;margin:10px 0}
.pz .mp-key .mp-kh{font-weight:800;color:#12704a;margin-bottom:4px}
.pz .mp-key .mp-sc{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.pz .mp-key .mp-sc span{font-size:12px;border-radius:6px;padding:2px 8px;background:#fff;border:1px solid #cfe9dc}
/* penutup */
.pz .mp-cta{position:relative;border-radius:16px;padding:22px 24px;background:linear-gradient(135deg,#013b78,#012e5b);color:#fff;margin-top:22px;overflow:hidden}
.pz .mp-cta::after{content:"";position:absolute;right:-40px;bottom:-60px;width:170px;height:170px;border-radius:50%;border:26px solid rgba(254,185,2,.18)}
.pz .mp-cta h3{border:0;padding:0;color:#feb902;margin:0 0 6px;font-size:19px}.pz .mp-cta p{color:#d5def0;margin:0 0 12px;max-width:520px}
.pz .mp-cta .mp-go{display:inline-block;background:#feb902;color:#012e5b;font-weight:800;border-radius:10px;padding:9px 16px}
/* sampul bagian (unduh semua) */
.pz .mp-cov{position:absolute;inset:0;background:linear-gradient(160deg,#013b78 0%,#012e5b 70%);color:#fff;padding:70px 64px;display:flex;flex-direction:column}
.pz .mp-cov::before{content:"";position:absolute;right:-160px;top:-160px;width:520px;height:520px;border-radius:50%;border:70px solid rgba(254,185,2,.13)}
.pz .mp-cov::after{content:"";position:absolute;left:-90px;bottom:-140px;width:360px;height:360px;border-radius:50%;border:50px solid rgba(255,255,255,.05)}
.pz .mp-cov .mp-lg{position:relative;display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:10px 16px;align-self:flex-start}
.pz .mp-cov .mp-lg img{width:44px}.pz .mp-cov .mp-lg .mp-wm{font-size:22px}
.pz .mp-cov .mp-kick{position:relative;margin-top:110px;font-size:13px;font-weight:800;letter-spacing:.16em;color:#feb902;text-transform:uppercase}
.pz .mp-cov h1{position:relative;font-size:56px;line-height:1.04;font-weight:800;margin:14px 0 16px;letter-spacing:-.02em}
.pz .mp-cov h1 span{color:#feb902}
.pz .mp-cov p{position:relative;color:#d5def0;font-size:16px;max-width:520px;margin:0}
.pz .mp-cov .mp-toc{position:relative;margin-top:44px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:16px 22px}
.pz .mp-cov .mp-toc div{display:flex;gap:12px;align-items:baseline;padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.16);font-size:14.5px}
.pz .mp-cov .mp-toc div:last-child{border:0}.pz .mp-cov .mp-toc i{font-style:normal;color:#feb902;font-weight:800;width:22px}.pz .mp-cov .mp-toc em{margin-left:auto;font-style:normal;color:#aebbd6;font-size:12.5px}
.pz .mp-cov .mp-bt{position:relative;margin-top:auto;display:flex;justify-content:space-between;font-size:12.5px;color:#aebbd6}.pz .mp-cov .mp-bt b{color:#fff}
`;

/* ---------- isi dokumen ---------- */
const rq = (q, v) => APP.rich(q.src === 'db' ? esc(v || '') : (v || ''));
function examples(t) { const bank = S.banks?.SKD || []; return (t.contoh || []).map(id => bank.find(q => q.id === id)).filter(q => q && Array.isArray(q.o)).map(mix); }
/* pilihan diacak dengan urutan tetap per soal (seperti di web), supaya letak kunci tidak berpola */
function mix(q) {
  if (q.fo) return q;
  let h = 2166136261; for (const c of String(q.id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const idx = q.o.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return { ...q, o: idx.map(i => q.o[i]), a: q.a != null ? idx.indexOf(q.a) : q.a, s: q.s ? idx.map(i => q.s[i]) : q.s };
}
function topicBlocks(sec, t, i, n, solo) {
  const id = sec + '-' + t.id, B = [], ex = examples(t);
  const html = s => { const d = document.createElement('div'); d.innerHTML = s; return [...d.children]; };
  const el = s => html(s)[0];
  B.push({ el: el(`<div class="mp-band"><div class="mp-kick"><span>${sec}</span>${esc(NAMA[sec])}</div><h1>${esc(t.judul)}</h1><p>${esc(t.ringkas)}</p><div class="mp-no">Topik<b>${String(i + 1).padStart(2, '0')}</b>dari ${n}</div></div>`), topic: t.judul, start: !solo });
  B.push({ el: el(`<div class="mp-chips"><span>Kisi-kisi SKD 2026/2027</span>${window.MATERI_DALAM?.[id] ? '<span>Pendalaman HOTS</span>' : ''}${ex.length ? `<span>${ex.length} contoh soal + pembahasan</span>` : ''}</div>`) });
  const flow = nodes => { for (let k = 0; k < nodes.length; k++) { const a = nodes[k]; if (a.tagName === 'H3' && nodes[k + 1]) { B.push({ keep: [a, nodes[++k]] }); } else B.push({ el: a }); } };
  flow(html(t.isi));
  if (window.MATERI_DALAM?.[id]) { B.push({ keep: [el('<div class="mp-sh"><span class="mp-pill">HOTS</span><h2>Pendalaman materi</h2><small>Level soal SKD terbaru</small></div>')], glue: true }); flow(html(window.MATERI_DALAM[id])); }
  B.push({ el: el(`<div class="mp-tips"><h4><i>!</i>Tips mengerjakan soal</h4><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`) });
  if (ex.length) {
    B.push({ keep: [el(`<div class="mp-sh"><span class="mp-pill mp-nv">LATIHAN</span><h2>Contoh soal</h2><small>Kunci dan pembahasan di bagian akhir</small></div>`)], glue: true });
    ex.forEach((q, j) => B.push({ el: el(`<div class="mp-q"><div class="mp-qn"><b>${j + 1}</b>${esc(q.k)}${q.t ? ' · ' + esc(q.t) : ''}</div><div class="mp-qt">${rq(q, q.q)}</div>${q.fig ? `<div class="mp-fig">${q.fig}</div>` : ''}
      <div class="mp-ops${q.fo ? ' mp-fo' : ''}">${q.o.map((o, k) => `<div class="mp-op"><span class="mp-l">${L[k]}</span>${q.fo ? o : `<span>${rq(q, o)}</span>`}</div>`).join('')}</div></div>`) }));
    B.push({ keep: [el(`<div class="mp-sh"><span class="mp-pill">KUNCI</span><h2>Kunci &amp; pembahasan</h2></div>`)], glue: true });
    ex.forEach((q, j) => { const tkp = q.k === 'TKP' && q.s;
      B.push({ el: el(`<div class="mp-key"><div class="mp-kh">Nomor ${j + 1} · ${tkp ? 'Jawaban terbaik ' + L[q.s.indexOf(5)] : 'Jawaban ' + L[q.a]}</div>${tkp ? `<div class="mp-sc">${q.s.map((p, k) => `<span>${L[k]} = ${p} poin</span>`).join('')}</div>` : ''}<div>${rq(q, q.e)}</div></div>`) }); });
  }
  return B;
}
const cta = (h, sec) => ({ el: (() => { const d = document.createElement('div'); d.className = 'mp-cta'; d.dataset.link = url(h);
  d.innerHTML = `<h3>Sudah paham? Uji kemampuanmu sekarang</h3><p>Kerjakan latihan 10 soal per topik, paket latihan ${sec}, dan Try Out SKD berpengawasan lengkap dengan ranking nasional di HidayatBelajar.</p><span class="mp-go">${SITE} →</span>`; return d; })() });

/* ---------- penyusun halaman ---------- */
function makeStage() { const st = document.createElement('style'); st.textContent = CSS; const z = document.createElement('div'); z.className = 'pz'; z.appendChild(st); document.body.appendChild(z); return z; }
function newPage(z, label) {
  const p = document.createElement('div'); p.className = 'mp-pg';
  p.innerHTML = `<div class="mp-hd"><img src="assets/brand/mark.png" alt=""><span class="mp-wm">Hidayat<b>Belajar</b></span><span class="mp-tp">${label}</span></div><div class="mp-bd"></div><div class="mp-ft"><span><b>${SITE}</b><span class="mp-dot"></span>Materi SKD CPNS</span><span class="mp-pn"></span></div>`;
  z.appendChild(p); return p;
}
function layout(z, blocks, sec, firstLabel) {
  let label = firstLabel, page = newPage(z, label), body = page.querySelector('.mp-bd');
  const over = () => body.scrollHeight > body.clientHeight + 1, empty = () => !body.children.length;
  const fresh = () => { page = newPage(z, label); body = page.querySelector('.mp-bd'); };
  const put = n => { body.appendChild(n); if (over() && body.children.length > 1) { n.remove(); fresh(); body.appendChild(n); } };
  // tabel dan daftar dipecah per baris/butir bila tidak muat; kepala tabel diulang
  const putSplit = n => {
    body.appendChild(n); if (!over()) return; n.remove();
    const tag = n.tagName;
    if (tag === 'TABLE') {
      const rows = [...n.querySelectorAll('tbody tr, :scope > tr')], head = n.querySelector('thead');
      const shell = () => { const t = document.createElement('table'); if (head) t.appendChild(head.cloneNode(true)); const tb = document.createElement('tbody'); t.appendChild(tb); body.appendChild(t); return tb; };
      let tb = shell();
      for (const r of rows) { tb.appendChild(r); if (over()) { r.remove(); if (!tb.children.length) tb.parentNode.remove(); fresh(); tb = shell(); tb.appendChild(r); } }
    } else if (tag === 'UL' || tag === 'OL') {
      const items = [...n.children]; let cnt = 0;
      const shell = () => { const l = document.createElement(tag); if (tag === 'OL') l.start = cnt + 1; body.appendChild(l); return l; };
      let l = shell();
      for (const it of items) { l.appendChild(it); if (over()) { it.remove(); if (!l.children.length) l.remove(); fresh(); l = shell(); l.appendChild(it); } cnt++; }
    } else { if (!empty()) fresh(); body.appendChild(n); }
  };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.topic) { label = `<i>${sec}</i>${esc(b.topic)}`; if (b.start && !empty()) fresh(); page.querySelector('.mp-tp').innerHTML = label; }
    if (b.keep) {
      // judul selalu menempel dengan blok sesudahnya
      const parts = b.glue ? [...b.keep, ...(blocks[i + 1]?.el ? [blocks[++i].el] : blocks[i + 1]?.keep ? blocks[++i].keep : [])] : b.keep;
      const g = document.createElement('div'); g.className = 'mp-keep'; parts.forEach(x => g.appendChild(x)); body.appendChild(g);
      if (!over()) continue;
      g.remove(); if (!empty()) { fresh(); body.appendChild(g); if (!over()) continue; g.remove(); }
      parts.forEach((x, k) => k === 0 ? put(x) : putSplit(x));
      continue;
    }
    if (/^(TABLE|UL|OL)$/.test(b.el.tagName)) putSplit(b.el); else put(b.el);
  }
}
function coverPage(z, sec) {
  const p = document.createElement('div'); p.className = 'mp-pg';
  const m = M[sec];
  p.innerHTML = `<div class="mp-cov"><div class="mp-lg"><img src="assets/brand/mark.png" alt=""><span class="mp-wm">Hidayat<b>Belajar</b></span></div>
    <div class="mp-kick">Modul Materi SKD CPNS 2026/2027</div><h1>Materi <span>${sec}</span><br>${esc(NAMA[sec])}</h1><p>${esc(m.desc)}</p>
    <div class="mp-toc">${m.topik.map((t, i) => `<div><i>${String(i + 1).padStart(2, '0')}</i><span>${esc(t.judul)}</span><em data-toc="${esc(t.judul)}"></em></div>`).join('')}</div>
    <div class="mp-bt"><span><b>${m.topik.length} topik</b> · contoh soal &amp; pembahasan · pendalaman HOTS</span><span><b>${SITE}</b></span></div></div>`;
  z.appendChild(p);
}

/* ---------- foto halaman → PDF ---------- */
async function build(name, fill, onProg) {
  await Promise.all([load(CDN.pdf), load(CDN.h2c)]);
  try { await document.fonts.ready; } catch (e) {}
  if (!S.banks?.SKD && APP.loadBanks) { try { await APP.loadBanks(); } catch (e) {} }
  const z = makeStage();
  try {
    fill(z);
    await Promise.all([...z.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    const pages = [...z.querySelectorAll('.mp-pg')], N = pages.length;
    pages.forEach((p, k) => { const pn = p.querySelector('.mp-pn'); if (pn) pn.textContent = `Halaman ${k + 1} dari ${N}`; });
    z.querySelectorAll('[data-toc]').forEach(e => { const pg = pages.findIndex(p => p.querySelector('.mp-tp')?.textContent.endsWith(e.dataset.toc)); if (pg >= 0) e.textContent = 'hal. ' + (pg + 1); });
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true }), k = 210 / W;
    for (let i = 0; i < N; i++) {
      onProg && onProg(i + 1, N);
      const p = pages[i], r = p.getBoundingClientRect();
      const cv = await window.html2canvas(p, { scale: 1.7, backgroundColor: '#ffffff', logging: false, useCORS: true, scrollX: 0, scrollY: 0, windowWidth: W + 40,
        // di salinan dokumen milik html2canvas, panggung dipindah ke layar dan tinggal halaman ini saja
        onclone: d => { const c = d.querySelector('.pz'); c.style.cssText = 'left:0;top:0;position:absolute'; [...c.querySelectorAll('.mp-pg')].forEach((x, j) => { if (j !== i) x.remove(); }); d.body.style.cssText = 'padding:0;margin:0'; } });
      if (i) doc.addPage();
      doc.addImage(cv.toDataURL('image/jpeg', 0.82), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      p.querySelectorAll('[data-link]').forEach(a => { const q = a.getBoundingClientRect(); doc.link((q.left - r.left) * k, (q.top - r.top) * k, q.width * k, q.height * k, { url: a.dataset.link }); });
      await new Promise(res => setTimeout(res, 0));
    }
    doc.setProperties({ title: name, author: 'HidayatBelajar', subject: 'Materi SKD CPNS', creator: SITE });
    doc.save(name + '.pdf');
  } finally { z.remove(); }
}
async function run(btn, name, fill) {
  if (btn.disabled) return; const t = btn.innerHTML; btn.disabled = true;
  try { await build(name, fill, (i, n) => { btn.textContent = `Menyiapkan PDF… ${i}/${n}`; }); toast('PDF berhasil diunduh.'); }
  catch (e) { console.error(e); toast(e.message || 'PDF gagal dibuat.'); }
  btn.disabled = false; btn.innerHTML = t;
}
const fileName = s => s.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim();
function topic(btn, sec, tid) {
  const m = M[sec], i = m.topik.findIndex(t => t.id === tid), t = m.topik[i]; if (!t) return;
  return run(btn, fileName(`Materi ${sec} ${String(i + 1).padStart(2, '0')} ${t.judul} - HidayatBelajar`), z => layout(z, [...topicBlocks(sec, t, i, m.topik.length, true), cta('materi-' + sec + '-' + t.id, sec)], sec, `<i>${sec}</i>${esc(t.judul)}`));
}
function section(btn, sec) {
  const m = M[sec];
  return run(btn, fileName(`Modul Materi ${sec} lengkap - HidayatBelajar`), z => { coverPage(z, sec); layout(z, [...m.topik.flatMap((t, i) => topicBlocks(sec, t, i, m.topik.length, false)), cta('materi-' + sec, sec)], sec, `<i>${sec}</i>`); });
}
return { topic, section };
})();
