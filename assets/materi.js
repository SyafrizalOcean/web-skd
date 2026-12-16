/* Halaman Materi: daftar bagian (TWK/TIU/TKP) → daftar topik → isi topik + contoh soal + latihan */
window.MAT = (() => {
const { $, esc, S, local, setHash, show } = APP;
const M = window.MATERI, SECS = ['TWK', 'TIU', 'TKP'], L = 'ABCDE';
const key = () => 'materiRead:' + (S.user ? S.user.id : 'tamu');
const readSet = () => new Set(local.get(key(), []));
const markRead = (id, on) => { const s = readSet(); on ? s.add(id) : s.delete(id); local.set(key(), [...s]); };

function open(page) {
  const [, sec, tid] = (page || 'materi').split('-');
  if (sec && M[sec] && tid) return topic(sec, tid);
  if (sec && M[sec]) return section(sec);
  return home();
}
function crumb(parts) { return `<nav class="crumb">${parts.map(([t, h]) => h ? `<a href="#${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('<i>›</i>')}</nav>`; }

function home() {
  const r = readSet();
  $('matBody').innerHTML = `<section class="hero"><div><h1>Materi <b>SKD</b></h1><p>Belajar dari dasar sebelum berlatih soal. Pilih bagian, lalu pelajari topiknya satu per satu. Setiap topik dilengkapi contoh soal dan latihan singkat.</p></div><div class="facts"><div><b>${SECS.reduce((n, s) => n + M[s].topik.length, 0)}</b>topik</div><div><b>${r.size}</b>sudah dipelajari</div></div></section>
  <div class="cards sec">${SECS.map(s => { const t = M[s].topik, done = t.filter(x => r.has(s + '-' + x.id)).length; return `<a class="mode matcard" href="#materi-${s}"><span class="tag">${s}</span><h3>${esc(M[s].nama)}</h3><p>${esc(M[s].desc)}</p><div class="prog"><i style="width:${done / t.length * 100}%"></i></div><div class="meta">${done} dari ${t.length} topik dipelajari</div></a>`; }).join('')}</div>`;
}
function section(sec) {
  const m = M[sec], r = readSet();
  $('matBody').innerHTML = crumb([['Materi', 'materi'], [sec]]) + `<section class="mhead"><span class="tag">${sec}</span><h1>${esc(m.nama)}</h1><p>${esc(m.desc)}</p><p class="small"><b>${esc(m.info)}</b></p>
  <div class="row" style="margin-top:14px"><button type="button" class="btn pdfbtn" id="mPdfAll"><svg viewBox="0 0 24 24" aria-hidden="true" class="ic"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>Unduh modul ${sec} lengkap (PDF)</button><span class="small mute">${m.topik.length} topik dalam satu file, siap dicetak</span></div></section>
  <ol class="tlist">${m.topik.map((t, i) => { const done = r.has(sec + '-' + t.id); return `<li><a href="#materi-${sec}-${t.id}" class="${done ? 'done' : ''}"><span class="no">${done ? '✓' : i + 1}</span><span class="tx"><b>${esc(t.judul)}</b><small>${esc(t.ringkas)}</small></span><span class="go">Pelajari</span></a></li>`; }).join('')}</ol>`;
  $('mPdfAll').onclick = e => window.MATPDF && MATPDF.section(e.currentTarget, sec);
}
function topic(sec, tid) {
  const m = M[sec], i = m.topik.findIndex(t => t.id === tid), t = m.topik[i];
  if (!t) return section(sec);
  const id = sec + '-' + t.id, done = readSet().has(id), prev = m.topik[i - 1], next = m.topik[i + 1];
  const bank = S.banks.SKD, ex = t.contoh.map(cid => bank.find(q => q.id === cid)).filter(Boolean);
  $('matBody').innerHTML = crumb([['Materi', 'materi'], [sec, 'materi-' + sec], [t.judul]]) +
    `<article class="prose card"><div class="row mtop"><span class="tag">${sec} · Topik ${i + 1} dari ${m.topik.length}</span><button type="button" class="btn sm pdfbtn" id="mPdf"><svg viewBox="0 0 24 24" aria-hidden="true" class="ic"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>Unduh PDF</button></div><h1>${esc(t.judul)}</h1><p class="lead">${esc(t.ringkas)}</p>${wrapT(t.isi)}${dalam(id)}
    <div class="tipbox"><h3>Tips mengerjakan soal</h3><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></article>
    <section class="sec"><h2>Contoh soal</h2><p>Coba jawab dulu, lalu lihat pembahasannya.</p><div id="exList">${ex.map((q, n) => exCard(q, n)).join('')}</div></section>
    <section class="mact card"><div><h3>Sudah paham?</h3><p class="mute">Kerjakan 10 soal latihan topik ini dengan pembahasan langsung.</p></div>
      <div class="row"><button class="btn pri" id="mPrac">Latihan 10 soal</button><button class="btn${done ? ' on' : ''}" id="mDone">${done ? '✓ Sudah dipelajari' : 'Tandai sudah dipelajari'}</button></div></section>
    <nav class="mnav">${prev ? `<a class="btn" href="#materi-${sec}-${prev.id}">‹ ${esc(prev.judul)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#materi-${sec}-${next.id}">${esc(next.judul)} ›</a>` : `<a class="btn" href="#materi-${sec}">Kembali ke daftar topik</a>`}</nav>`;
  $('mDone').onclick = () => { const on = !readSet().has(id); markRead(id, on); $('mDone').classList.toggle('on', on); $('mDone').textContent = on ? '✓ Sudah dipelajari' : 'Tandai sudah dipelajari'; };
  $('mPdf').onclick = e => window.MATPDF && MATPDF.topic(e.currentTarget, sec, t.id);
  $('mPrac').onclick = () => { markRead(id, true); EXAM.startTopic(sec, t.tags, t.judul); };
  $('exList').onclick = e => {
    const b = e.target.closest('button.ch'); if (!b) return;
    const card = b.closest('.excard'), q = ex[+card.dataset.n], j = +b.dataset.j;
    card.querySelectorAll('button.ch').forEach(x => { const k = +x.dataset.j; x.disabled = true; if (q.k === 'TKP' ? q.s[k] === 5 : k === q.a) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); if (k === j) x.classList.add('on'); if (q.k === 'TKP') x.insertAdjacentHTML('beforeend', `<span class="pt">${q.s[k]} poin</span>`); });
    card.querySelector('.exp').classList.remove('hide');
  };
}
/* pendalaman level HOTS (data-materi-dalam.js) */
function dalam(id) { const h = (window.MATERI_DALAM || {})[id]; return h ? `<section class="dalam"><h2><span class="tag">HOTS</span> Pendalaman materi</h2>${wrapT(h)}</section>` : ''; }
function wrapT(h) { return h.replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>'); }
function exCard(q, n) {
  const t = (v) => APP.rich(q.src === 'db' ? esc(v) : v);
  return `<article class="card excard" data-n="${n}"><div class="qno">Contoh ${n + 1}${q.t ? ' · ' + esc(q.t) : ''}</div><div class="qtext">${t(q.q)}</div>${q.fig ? `<div class="qfig">${q.fig}</div>` : ''}
    ${q.o.map((o, j) => `<button type="button" class="ch" data-j="${j}"><span class="b">${L[j]}</span>${q.fo ? o : `<span>${t(o)}</span>`}</button>`).join('')}
    <div class="exp hide"><b>${q.k === 'TKP' ? 'Jawaban terbaik: ' + L[q.s.indexOf(5)] + '. ' : 'Jawaban: ' + L[q.a] + '. '}</b>${t(q.e)}</div></article>`;
}
return { open };
})();
