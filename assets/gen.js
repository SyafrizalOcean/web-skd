/* Generator soal TIU: deret, berhitung, soal cerita, perbandingan kuantitatif, figural (serial & analogi), penalaran matriks.
   Ketidaksamaan gambar (figBeda) tidak lagi dipakai karena sudah keluar dari kisi-kisi SKD 2026/2027.
   Dengan seed yang sama hasilnya selalu sama (dipakai Paket 2/3); tanpa seed hasilnya acak (Paket Acak & latihan topik). */
window.GEN = (() => {
const F = window.FIG;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('id-ID');
const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');

const MXV = { s: ['lingkaran', 'persegi', 'segitiga'], f: ['kosong', 'berarsir', 'hitam'] };
const MXN = { s: 'bentuk', n: 'jumlah bentuk', f: 'isi' };
function mk(R) {
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  // susun 5 pilihan: jawaban benar + pengecoh unik, posisi acak
  function opts(correct, cands, show = (x) => fmt(x)) {
    const seen = new Set([String(correct)]), d = [];
    for (const c of cands) { if (d.length >= 4) break; if (c === undefined || c === null || Number.isNaN(c)) continue; const k = String(c); if (!seen.has(k) && !(typeof c === 'number' && c < 0 && correct >= 0)) { seen.add(k); d.push(c); } }
    let step = 1; while (d.length < 4) { const c = typeof correct === 'number' ? correct + Math.ceil(step / 2) * (step % 2 ? 1 : -1) * Math.max(1, Math.round(Math.abs(correct) * 0.07)) : correct + step; step++; if (step > 60) break; const k = String(c); if (!seen.has(k) && !(c < 0 && correct >= 0)) { seen.add(k); d.push(c); } }
    const all = [correct, ...d]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return { o: all.map(show), a: all.indexOf(correct) };
  }
  const T = {
    /* ---------- DERET ---------- */
    deretBertingkat() {
      const a = ri(2, 20), d = ri(1, 6), dd = ri(1, 4); const s = [a]; let diff = d;
      for (let i = 0; i < 5; i++) { s.push(s[s.length - 1] + diff); diff += dd; }
      const ans = s.pop(), diffs = s.slice(1).map((x, i) => x - s[i]);
      return { t: 'Deret', q: `${s.join(', ')}, …`, ...opts(ans, [ans + dd, ans - dd, ans + d, s[4] + diffs[3], ans + 2 * dd]), e: `Selisih antarsuku: ${diffs.join(', ')} (bertambah ${dd}). Selisih berikutnya ${diffs[3] + dd}, jadi ${s[4]} + ${diffs[3] + dd} = ${ans}.` };
    },
    deretKaliTambah() {
      const r = pick([2, 3]), a = ri(2, 6), c = pick(a >= 3 ? [-2, -1, 1, 2, 3] : [1, 2, 3]); const s = [a];
      for (let i = 0; i < 5; i++) s.push(s[s.length - 1] * r + c);
      const ans = s.pop();
      return { t: 'Deret', q: `${s.join(', ')}, …`, ...opts(ans, [ans + r, ans - c * 2, s[4] * r, ans + 1, ans - r]), e: `Polanya dikali ${r} lalu ${c > 0 ? 'ditambah ' + c : 'dikurangi ' + (-c)}: ${s[4]} × ${r} ${c > 0 ? '+ ' + c : '− ' + (-c)} = ${ans}.` };
    },
    deretSelang() {
      const a = ri(2, 15), da = ri(2, 6), b = ri(10, 40), db = pick([-3, -2, 2, 3, 4, 5]); const s = [];
      for (let i = 0; i < 4; i++) { s.push(a + i * da); s.push(b + i * db); }
      const ans = s[7]; const shown = s.slice(0, 7);
      return { t: 'Deret', q: `${shown.join(', ')}, …`, ...opts(ans, [s[6] + da, ans + db, ans - db, b + 4 * db, ans + 1]), e: `Ada dua deret berselang. Suku ganjil: ${s.filter((_, i) => i % 2 === 0).slice(0, 4).join(', ')} (+${da}). Suku genap: ${b}, ${b + db}, ${b + 2 * db}, lalu ${ans} (${db > 0 ? '+' : '−'}${Math.abs(db)}). Suku berikutnya adalah suku genap: ${ans}.` };
    },
    deretKuadrat() {
      const k = ri(1, 5), c = pick([-1, 0, 1, 2, 3]); const s = []; for (let n = k; n < k + 6; n++) s.push(n * n + c);
      const ans = s.pop(), n = k + 5;
      return { t: 'Deret', q: `${s.join(', ')}, …`, ...opts(ans, [ans + 1, ans - 2, (n + 1) * (n + 1) + c, ans + n, ans - n]), e: `Polanya n² ${c === 0 ? '' : c > 0 ? '+ ' + c : '− ' + (-c)} untuk n = ${k}, ${k + 1}, …, ${n}. Suku berikutnya ${n}² ${c === 0 ? '' : c > 0 ? '+ ' + c : '− ' + (-c)} = ${ans}.` };
    },
    deretHuruf() {
      const st = ri(1, 4), inc = ri(1, 2), stp = ri(1, 2); const idx = [st]; let d = inc;
      for (let i = 0; i < 5; i++) { idx.push(idx[idx.length - 1] + d); d += stp; }
      if (idx[5] > 26) return T.deretHuruf();
      const L = (i) => String.fromCharCode(64 + i), ans = L(idx[5]);
      const dist = [idx[5] + 1, idx[5] - 1, idx[5] + 2, idx[5] - 2, idx[4] + d - stp, idx[5] + 3, idx[5] - 3, idx[5] + 4].filter(x => x >= 1 && x <= 26 && x !== idx[5]).map(L);
      const r = opts(ans, dist, x => x);
      return { t: 'Deret', q: `${idx.slice(0, 5).map(L).join(', ')}, …`, ...r, e: `Ubah huruf menjadi urutan alfabet: ${idx.slice(0, 5).join(', ')}. Lompatannya ${idx.slice(1, 5).map((x, i) => '+' + (x - idx[i])).join(', ')}, lalu +${idx[5] - idx[4]} → ${idx[5]} = ${ans}.` };
    },
    /* ---------- BERHITUNG ---------- */
    persen() {
      const p1 = pick([5, 10, 12.5, 15, 20, 25, 30, 40, 75]), b1 = pick([80, 120, 160, 240, 320, 400, 480, 640, 800]);
      const p2 = pick([10, 20, 25, 50, 60]), b2 = pick([150, 250, 350, 450, 550, 650]);
      const v1 = p1 * b1 / 100, v2 = p2 * b2 / 100, ans = v1 + v2;
      return { t: 'Berhitung', q: `${fmt(p1)}% dari ${b1} ditambah ${p2}% dari ${b2} adalah…`, ...opts(ans, [v1 + p2 * b1 / 100, ans + 10, ans - 5, v1 * 2 + v2 - 10, ans + 25]), e: `${fmt(p1)}% × ${b1} = ${fmt(v1)}; ${p2}% × ${b2} = ${fmt(v2)}; jumlahnya ${fmt(ans)}.` };
    },
    pecahan() {
      const frs = [[1, 8, 0.125], [3, 8, 0.375], [1, 4, 0.25], [3, 4, 0.75], [1, 5, 0.2], [2, 5, 0.4], [1, 2, 0.5]];
      const f1 = pick(frs), f2 = pick(frs), m = pick([16, 24, 40, 48, 80]);
      const ans = (f1[2] + f2[2]) * m;
      return { t: 'Berhitung', q: `(${f1[0]}/${f1[1]} + ${fmt(f2[2])}) × ${m} = …`, ...opts(ans, [ans + f1[2] * m, ans - 2, (f1[2] + f2[2]) * (m / 2), ans + 4, f1[2] * m + f2[2]]), e: `${f1[0]}/${f1[1]} = ${fmt(f1[2])}. Jadi (${fmt(f1[2])} + ${fmt(f2[2])}) × ${m} = ${fmt(f1[2] + f2[2])} × ${m} = ${fmt(ans)}.` };
    },
    akar() {
      const a = ri(11, 29), b = ri(4, 15); const ans = a + b * b;
      return { t: 'Berhitung', q: `√${a * a} + ${b}² = …`, ...opts(ans, [a + 2 * b, a * 2 + b * b, ans + 10, ans - a, a * a + b]), e: `√${a * a} = ${a} dan ${b}² = ${b * b}. Jumlahnya ${ans}.` };
    },
    /* ---------- SOAL CERITA ---------- */
    kerja() {
      const [x, y] = pick([[6, 12], [10, 15], [12, 24], [20, 30], [4, 12], [6, 3], [12, 6], [15, 10], [18, 9], [24, 8]]);
      const ans = x * y / (x + y), n1 = pick(['Rani', 'Dodi', 'Sari', 'Bayu']), n2 = pick(['Tono', 'Lina', 'Agus', 'Wati']);
      return { t: 'Soal cerita', q: `${n1} dapat menyelesaikan suatu pekerjaan dalam ${x} hari, sedangkan ${n2} dalam ${y} hari. Jika mereka bekerja bersama, pekerjaan selesai dalam…`, ...opts(ans, [(x + y) / 2, Math.abs(x - y), Math.min(x, y) - 1, ans + 2, ans + 1], v => fmt(v) + ' hari'), e: `Per hari: 1/${x} + 1/${y} = ${x + y}/${x * y}. Waktu bersama = ${x * y}/${x + y} = ${fmt(ans)} hari.` };
    },
    jarak() {
      const v = pick([40, 45, 50, 60, 72, 80]), t = pick([1.5, 2, 2.5, 3, 3.5, 4]), d = v * t, h = ri(6, 9);
      const arr = h * 60 + t * 60, hh = Math.floor(arr / 60), mm = arr % 60, ans = `${String(hh).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
      const alt = [arr + 30, arr - 30, arr + 15, arr - 15, arr + 60].map(m => `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`);
      return { t: 'Soal cerita', q: `Sebuah bus berangkat pukul ${String(h).padStart(2, '0')}.00 dan menempuh jarak ${d} km dengan kecepatan rata-rata ${v} km/jam. Bus tiba pukul…`, ...opts(ans, alt, x => x), e: `Waktu tempuh = ${d} ÷ ${v} = ${fmt(t)} jam (${Math.floor(t)} jam ${(t % 1) * 60} menit). Tiba pukul ${ans}.` };
    },
    diskon() {
      const p = pick([150000, 200000, 250000, 300000, 400000, 500000]), d1 = pick([10, 20, 25, 30]), d2 = pick([10, 15, 20]);
      const ans = p * (1 - d1 / 100) * (1 - d2 / 100);
      return { t: 'Soal cerita', q: `Harga sebuah tas ${rp(p)} mendapat diskon ${d1}%, lalu diskon lagi ${d2}% dari harga setelah diskon pertama. Harga akhirnya adalah…`, ...opts(ans, [p * (1 - (d1 + d2) / 100), p * (1 - d1 / 100), ans + 10000, ans - 5000, p * (1 - d2 / 100)], rp), e: `${rp(p)} × ${100 - d1}% = ${rp(p * (1 - d1 / 100))}; lalu × ${100 - d2}% = ${rp(ans)}. Diskon bertingkat tidak sama dengan diskon ${d1 + d2}%.` };
    },
    rata() {
      const n = ri(4, 9), m = ri(65, 80), inc = pick([1, 2, 3]); const ans = (n + 1) * (m + inc) - n * m;
      return { t: 'Soal cerita', q: `Rata-rata nilai ${n} peserta adalah ${m}. Setelah satu peserta baru bergabung, rata-ratanya menjadi ${m + inc}. Nilai peserta baru tersebut adalah…`, ...opts(ans, [m + inc, m + inc * n, ans + inc, ans - n, m + 2 * inc]), e: `Jumlah awal ${n} × ${m} = ${n * m}. Jumlah baru ${n + 1} × ${m + inc} = ${(n + 1) * (m + inc)}. Nilai peserta baru = ${ans}.` };
    },
    untung() {
      const beli = pick([40000, 50000, 60000, 80000, 120000, 150000]), pct = pick([10, 15, 20, 25, 30]), rugi = R() < 0.3;
      const jual = beli * (1 + (rugi ? -pct : pct) / 100);
      const ans = (rugi ? 'Rugi ' : 'Untung ') + pct + '%';
      const alt = [(rugi ? 'Untung ' : 'Rugi ') + pct + '%', (rugi ? 'Rugi ' : 'Untung ') + (pct + 5) + '%', (rugi ? 'Rugi ' : 'Untung ') + (pct - 5) + '%', (rugi ? 'Rugi ' : 'Untung ') + Math.round(pct * 100 / (100 + pct)) + '%', 'Impas'];
      return { t: 'Soal cerita', q: `Seorang pedagang membeli barang seharga ${rp(beli)} dan menjualnya seharga ${rp(jual)}. Persentase ${rugi ? 'untung atau rugi' : 'keuntungan atau kerugiannya'} adalah…`, ...opts(ans, alt, x => x), e: `Selisih = ${rp(Math.abs(jual - beli))}. Persentase dihitung dari harga beli: ${rp(Math.abs(jual - beli))} ÷ ${rp(beli)} × 100% = ${pct}% (${rugi ? 'rugi' : 'untung'}).` };
    },
    umur() {
      const [p, q] = pick([[7, 2], [5, 2], [4, 1], [9, 4], [8, 3], [5, 3]]), u = ri(3, 7), sel = (p - q) * u, ans = p * u;
      return { t: 'Soal cerita', q: `Perbandingan umur ayah dan anak adalah ${p} : ${q}. Selisih umur mereka ${sel} tahun. Umur ayah sekarang adalah…`, ...opts(ans, [q * u, ans + u, ans - u, sel + q * u + u, p * (u + 1)], v => v + ' tahun'), e: `Selisih ${p - q} bagian = ${sel} tahun, jadi 1 bagian = ${u} tahun. Umur ayah = ${p} × ${u} = ${ans} tahun.` };
    },
    /* ---------- PERBANDINGAN KUANTITATIF ---------- */
    pk() {
      const type = ri(0, 2);
      const O = ['x > y', 'x < y', 'x = y', 'x = 2y', 'Hubungan x dan y tidak dapat ditentukan'];
      if (type === 0) { const a = pick([20, 30, 40, 60, 75]), b = pick([40, 60, 80, 120]); return { t: 'Perbandingan kuantitatif', q: `x = ${a}% dari ${b}\ny = ${b}% dari ${a}\nHubungan x dan y yang tepat adalah…`, o: O, a: 2, e: `x = ${a * b / 100} dan y = ${a * b / 100}. a% dari b selalu sama dengan b% dari a.` }; }
      if (type === 1) { const a = ri(2, 9), b = ri(2, 9); return { t: 'Perbandingan kuantitatif', q: `x = (${a} + ${b})²\ny = ${a}² + ${b}²\nHubungan x dan y yang tepat adalah…`, o: O, a: 0, e: `x = ${(a + b) ** 2}, y = ${a * a + b * b}. (a + b)² = a² + 2ab + b² selalu lebih besar dari a² + b² untuk a, b positif.` }; }
      const k = pick([16, 25, 36, 49, 64, 81]), r = Math.sqrt(k); return { t: 'Perbandingan kuantitatif', q: `x² = ${k}\ny = ${r}\nHubungan x dan y yang tepat adalah…`, o: O, a: 4, e: `x bisa ${r} atau −${r}. Jika x = ${r}, maka x = y; jika x = −${r}, maka x < y. Jadi hubungannya tidak dapat ditentukan.` };
    },
    /* ---------- FIGURAL ---------- */
    figPanah() {
      const step = pick([45, 90, -45, -90]), s0 = pick([0, 45, 90, 180, 270]); const ang = [0, 1, 2, 3].map(i => s0 + i * step), ans = s0 + 4 * step;
      const cand = [ans + 45, ans - 45, ans + 90, ans + 180, ans - 90].map(x => ((x % 360) + 360) % 360).filter(x => x !== ((ans % 360) + 360) % 360);
      const norm = ((ans % 360) + 360) % 360; const r = opts(norm, cand, F.arrow);
      return { t: 'Figural', q: 'Gambar manakah yang melanjutkan pola berikut?', fig: F.seq([...ang.map(F.arrow), '?']), fo: 1, ...r, e: `Panah berputar ${Math.abs(step)}° ${step > 0 ? 'searah' : 'berlawanan arah'} jarum jam setiap langkah.` };
    },
    figSisi() {
      const s = ri(3, 4), inc = pick([1, 1, 2]); const n = [0, 1, 2, 3].map(i => s + i * inc), ans = s + 4 * inc;
      if (ans > 12) return T.figSisi();
      const r = opts(ans, [ans - 1, ans + 1, n[3], ans + 2, 0].filter(x => x !== ans && (x === 0 || x >= 3)), F.poly);
      return { t: 'Figural', q: 'Gambar manakah yang melanjutkan pola berikut?', fig: F.seq([...n.map(x => F.poly(x)), '?']), fo: 1, ...r, e: `Jumlah sisi bertambah ${inc}: ${n.join(', ')}, lalu ${ans}.` };
    },
    figTitik() {
      const s = ri(1, 2), inc = pick([1, 2]); const n = [0, 1, 2, 3].map(i => s + i * inc), ans = s + 4 * inc;
      const r = opts(ans, [ans - 1, ans + 1, ans + 2, n[3]].filter(x => x !== ans), F.dots);
      return { t: 'Figural', q: 'Gambar manakah yang melanjutkan pola berikut?', fig: F.seq([...n.map(F.dots), '?']), fo: 1, ...r, e: `Jumlah titik bertambah ${inc} setiap langkah: ${n.join(', ')}, lalu ${ans}.` };
    },
    figBeda() {
      const shapes = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]]];
      const sh = pick(shapes), odd = ri(0, 4), rots = [0, 1, 2, 3];
      const o = rots.map(r => F.cells(sh, r)); o.splice(odd, 0, F.cells(sh, ri(0, 3), true));
      return { t: 'Figural', q: 'Empat gambar berikut adalah bentuk yang sama yang diputar, kecuali satu. Manakah gambar yang berbeda?', o, fo: 1, a: odd, e: `Pilihan ${'ABCDE'[odd]} adalah bayangan cermin. Bayangan cermin tidak bisa diperoleh hanya dengan memutar bentuk aslinya.` };
    },
    /* analogi gambar A : B = C : ? (dua atribut berubah dengan cara yang sama) */
    figAnalogi() {
      const sA = ri(0, 2), sC = (sA + ri(1, 2)) % 3, n0 = ri(1, 2), n1 = n0 + 1, f0 = ri(0, 2), f1 = (f0 + ri(1, 2)) % 3;
      const A = { s: sA, n: n0, f: f0 }, B = { s: sA, n: n1, f: f1 }, C = { s: sC, n: n0, f: f0 }, ans = { s: sC, n: n1, f: f1 };
      const key = g => g.s + '-' + g.n + '-' + g.f;
      const cand = [{ s: sC, n: n1, f: f0 }, { s: sC, n: n0, f: f1 }, B, { s: sC, n: n1, f: 3 - f0 - f1 }, { s: 3 - sA - sC, n: n1, f: f1 }, C];
      const seen = new Set([key(ans)]), all = [ans];
      for (const c of cand) { if (all.length >= 5) break; if (!seen.has(key(c))) { seen.add(key(c)); all.push(c); } }
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      return { t: 'Figural', q: 'Tentukan gambar yang tepat untuk melengkapi analogi berikut.', fig: F.seq([F.glyph(A), ':', F.glyph(B), '=', F.glyph(C), ':', '?']), o: all.map(F.glyph), fo: 1, a: all.findIndex(g => key(g) === key(ans)),
        e: `Dari gambar pertama ke kedua ada dua perubahan: jumlah bentuk bertambah dari ${n0} menjadi ${n1}, dan isi berubah dari ${MXV.f[f0]} menjadi ${MXV.f[f1]}. Bentuknya tetap ${MXV.s[sA]}. Terapkan dua perubahan yang sama pada ${MXV.s[sC]}: ${n1} ${MXV.s[sC]} ${MXV.f[f1]}.` };
    },
    /* ---------- PENALARAN MATRIKS ---------- */
    figMatriks() {
      const attrs = ['s', 'n', 'f'];
      const perm = () => { const v = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
      const plans = [['row', 'col'], ['col', 'row'], ['latin', 'row'], ['latin', 'col'], ['row', 'latin'], ['col', 'latin'], ['latin', 'latin2']];
      const plan = pick(plans), order = perm(), A = {};
      // dua atribut berubah mengikuti aturan, satu atribut tetap
      [attrs[order[0]], attrs[order[1]]].forEach((k, i) => { const v = perm(); A[k] = { rule: plan[i], V: k === 'n' ? v.map(x => x + 1) : v }; });
      const kc = attrs[order[2]]; A[kc] = { rule: 'const', V: [kc === 'n' ? ri(1, 3) : ri(0, 2)] };
      const val = (k, r, c) => { const a = A[k]; return a.rule === 'row' ? a.V[r] : a.rule === 'col' ? a.V[c] : a.rule === 'latin' ? a.V[(r + c) % 3] : a.rule === 'latin2' ? a.V[(r + 2 * c) % 3] : a.V[0]; };
      const cell = (r, c) => ({ s: val('s', r, c), n: val('n', r, c), f: val('f', r, c) });
      const ans = cell(2, 2), key = g => g.s + '-' + g.n + '-' + g.f;
      const alt = (k) => (k === 'n' ? [1, 2, 3] : [0, 1, 2]).filter(x => x !== ans[k]).map(x => ({ ...ans, [k]: x }));
      const cand = [cell(1, 2), cell(2, 1), ...alt(A.s.rule === 'const' ? 'n' : 's'), ...alt('f'), ...alt('n'), ...alt('s')];
      const seen = new Set([key(ans)]), all = [ans];
      for (const c of cand) { if (all.length >= 5) break; if (!seen.has(key(c))) { seen.add(key(c)); all.push(c); } }
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      const grid = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(r === 2 && c === 2 ? '?' : F.glyph(cell(r, c)));
      const show = (k, v) => k === 'n' ? v + ' buah' : MXV[k][v];
      const why = (k) => { const a = A[k], nm = MXN[k];
        if (a.rule === 'const') return `${nm[0].toUpperCase() + nm.slice(1)} selalu sama, yaitu ${show(k, a.V[0])}.`;
        if (a.rule === 'row') return `Setiap baris memakai ${nm} yang sama: ${a.V.map(v => show(k, v)).join(', ')} dari atas ke bawah.`;
        if (a.rule === 'col') return `Setiap kolom memakai ${nm} yang sama: ${a.V.map(v => show(k, v)).join(', ')} dari kiri ke kanan.`;
        return `Pada setiap baris dan setiap kolom, ketiga ${nm} (${a.V.map(v => show(k, v)).join(', ')}) masing-masing muncul satu kali.`; };
      return { t: 'Penalaran matriks', q: 'Gambar manakah yang tepat untuk mengisi kotak bertanda tanya pada matriks berikut?', fig: F.matrix(grid), o: all.map(F.glyph), fo: 1, a: all.findIndex(g => key(g) === key(ans)),
        e: `${why('s')} ${why('n')} ${why('f')} Jadi kotak kanan bawah berisi ${ans.n} ${MXV.s[ans.s]} ${MXV.f[ans.f]}.` };
    },
    figMatriksRot() {
      const dc = pick([45, 90, -45, -90]), dr = pick([90, 180, -90, 45].filter(x => Math.abs(x) !== Math.abs(dc))), a0 = pick([0, 45, 90, 180, 270]);
      const ang = (r, c) => (((a0 + r * dr + c * dc) % 360) + 360) % 360, ans = ang(2, 2);
      const cand = [ang(2, 1), ang(1, 2), ans + 45, ans - 45, ans + 90, ans + 180, ans - 90].map(x => ((x % 360) + 360) % 360);
      const seen = new Set([ans]), all = [ans];
      for (const c of cand) { if (all.length >= 5) break; if (!seen.has(c)) { seen.add(c); all.push(c); } }
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      const grid = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(r === 2 && c === 2 ? '?' : F.arrow(ang(r, c)));
      const arah = (d) => `${Math.abs(d)}° ${d > 0 ? 'searah' : 'berlawanan arah'} jarum jam`;
      return { t: 'Penalaran matriks', q: 'Gambar manakah yang tepat untuk mengisi kotak bertanda tanya pada matriks berikut?', fig: F.matrix(grid), o: all.map(F.arrow), fo: 1, a: all.indexOf(ans),
        e: `Lihat dari dua arah. Ke kanan (antarkolom), panah berputar ${arah(dc)}. Ke bawah (antarbaris), panah berputar ${arah(dr)}. Kotak kanan bawah adalah kotak di kirinya diputar ${arah(dc)}, dan hasilnya sama dengan kotak di atasnya diputar ${arah(dr)}.` };
    },
    /* matriks posisi: titik berpindah sudut searah jarum jam, arsiran berpola papan catur */
    figMatriksPos() {
      const dc = ri(1, 3), dr = pick([1, 2, 3].filter(x => x !== dc)), k0 = ri(0, 3), sh0 = ri(0, 1);
      const k = (r, c) => (k0 + r * dr + c * dc) % 4, sh = (r, c) => (r + c + sh0) % 2 === 0;
      const ans = [k(2, 2), sh(2, 2)], key = x => x[0] + '-' + x[1];
      const cand = [[k(2, 1), ans[1]], [k(1, 2), ans[1]], [ans[0], !ans[1]], [(ans[0] + 1) % 4, ans[1]], [(ans[0] + 2) % 4, ans[1]], [(ans[0] + 3) % 4, !ans[1]]];
      const seen = new Set([key(ans)]), all = [ans];
      for (const c of cand) { if (all.length >= 5) break; if (!seen.has(key(c))) { seen.add(key(c)); all.push(c); } }
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      const grid = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(r === 2 && c === 2 ? '?' : F.corner(k(r, c), sh(r, c)));
      const step = n => n === 1 ? 'satu sudut' : n === 2 ? 'dua sudut' : 'tiga sudut';
      const POS = ['kiri atas', 'kanan atas', 'kanan bawah', 'kiri bawah'];
      return { t: 'Penalaran matriks', q: 'Gambar manakah yang tepat untuk mengisi kotak bertanda tanya pada matriks berikut?', fig: F.matrix(grid), o: all.map(x => F.corner(x[0], x[1])), fo: 1, a: all.findIndex(x => key(x) === key(ans)),
        e: `Ada dua pola. Posisi titik: ke kanan bergeser ${step(dc)} searah jarum jam, ke bawah bergeser ${step(dr)}; maka titik di kotak kanan bawah berada di sudut ${POS[ans[0]]}. Arsiran berselang-seling seperti papan catur, sehingga kotak kanan bawah ${ans[1] ? 'berarsir' : 'tidak berarsir'}.` };
    },
    figSudut() {
      const dir = pick([1, -1]), k0 = ri(0, 3), sh0 = R() < 0.5;
      const seq = [0, 1, 2, 3].map(i => [((k0 + dir * i) % 4 + 4) % 4, i % 2 ? !sh0 : sh0]); const ans = [((k0 + dir * 4) % 4 + 4) % 4, sh0];
      const key = (x) => x[0] + '-' + x[1];
      const cand = [[ans[0], !ans[1]], [(ans[0] + 1) % 4, ans[1]], [(ans[0] + 3) % 4, ans[1]], [(ans[0] + 2) % 4, !ans[1]], [(ans[0] + 1) % 4, !ans[1]]];
      const all = [ans, ...cand.filter(c => key(c) !== key(ans)).slice(0, 4)];
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      return { t: 'Figural', q: 'Gambar manakah yang melanjutkan pola berikut?', fig: F.seq([...seq.map(x => F.corner(x[0], x[1])), '?']), o: all.map(x => F.corner(x[0], x[1])), fo: 1, a: all.findIndex(x => key(x) === key(ans)), e: `Titik berpindah ${dir > 0 ? 'searah' : 'berlawanan arah'} jarum jam satu sudut setiap langkah, dan arsiran kotak berselang-seling.` };
    }
  };
  return { T, R, ri, pick };
}

const GROUPS = {
  Deret: ['deretBertingkat', 'deretKaliTambah', 'deretSelang', 'deretKuadrat', 'deretHuruf'],
  Berhitung: ['persen', 'pecahan', 'akar'],
  'Soal cerita': ['kerja', 'jarak', 'diskon', 'rata', 'untung', 'umur'],
  'Perbandingan kuantitatif': ['pk'],
  Figural: ['figPanah', 'figSisi', 'figTitik', 'figSudut', 'figAnalogi'],
  'Penalaran matriks': ['figMatriks', 'figMatriksRot', 'figMatriksPos', 'figMatriks']
};
let uid = 0;
/* buat n soal dari daftar topik; seed opsional agar hasil tetap */
function make(tags, n, seed) {
  const g = mk(rng(seed ?? Math.floor(Math.random() * 1e9))), out = [];
  const pool = tags.flatMap(t => (GROUPS[t] || []).map(f => [t, f])); if (!pool.length) return out;
  for (let i = 0; i < n; i++) {
    const [, f] = i < pool.length ? pool[i] : g.pick(pool);
    const q = g.T[f](); out.push({ id: 'gen-' + f + '-' + (seed ?? 'r') + '-' + i + '-' + (++uid), k: 'TIU', gen: 1, ...q });
  }
  return out;
}
/* komposisi TIU generator untuk satu paket (15 soal) */
function paketTIU(seed) {
  return [...make(['Deret'], 4, seed), ...make(['Berhitung'], 2, seed + 1), ...make(['Soal cerita'], 4, seed + 2), ...make(['Perbandingan kuantitatif'], 2, seed + 3), ...make(['Figural'], 2, seed + 4), ...make(['Penalaran matriks'], 1, seed + 5)];
}
return { make, paketTIU, GROUPS };
})();
