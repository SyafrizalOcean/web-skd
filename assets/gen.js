/* Generator soal TIU: deret (+ pola tabel, matriks bilangan, pasangan setara), berhitung (+ taksiran, bentuk setara), soal cerita
   (+ kecukupan data, membaca tabel), perbandingan kuantitatif dua/tiga data, figural (serial & analogi), penalaran matriks.
   Ketidaksamaan gambar (figBeda) tidak lagi dipakai karena sudah keluar dari kisi-kisi SKD 2026/2027.
   Dengan seed yang sama hasilnya selalu sama (dipakai Paket 2/3); tanpa seed hasilnya acak (Paket Acak & latihan topik). */
window.GEN = (() => {
const F = window.FIG;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('id-ID');
const fmt4 = (n) => (Math.round(n * 10000) / 10000).toLocaleString('id-ID', { maximumFractionDigits: 4 });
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
    /* ================= TIPE BARU (kisi-kisi KepmenPANRB 674/2026, level HOTS) =================
       Tabel/matriks memakai baris berawalan "|" (dirender menjadi tabel oleh APP.rich). */

    /* ---------- DERET: pola tabel angka ---------- */
    deretTabel() {
      const RULES = [
        { f: (a, b) => a * b - a, d: 'kolom ketiga = kolom pertama × kolom kedua − kolom pertama' },
        { f: (a, b) => a * b + b, d: 'kolom ketiga = kolom pertama × kolom kedua + kolom kedua' },
        { f: (a, b) => (a + b) * 2, d: 'kolom ketiga = (kolom pertama + kolom kedua) × 2' },
        { f: (a, b) => a * a - b, d: 'kolom ketiga = kuadrat kolom pertama − kolom kedua' },
        { f: (a, b) => a * a + b, d: 'kolom ketiga = kuadrat kolom pertama + kolom kedua' },
        { f: (a, b) => 2 * a + 3 * b, d: 'kolom ketiga = 2 × kolom pertama + 3 × kolom kedua' },
        { f: (a, b) => (a + b) * (a - b), d: 'kolom ketiga = (kolom pertama + kolom kedua) × (kolom pertama − kolom kedua)' },
        { f: (a, b) => a * b - (a + b), d: 'kolom ketiga = hasil kali kedua kolom − jumlah kedua kolom' },
        { f: (a, b) => a * (b + 2), d: 'kolom ketiga = kolom pertama × (kolom kedua + 2)' },
        { f: (a, b) => b * b - a, d: 'kolom ketiga = kuadrat kolom kedua − kolom pertama' }
      ];
      for (let tries = 0; tries < 60; tries++) {
        const rule = pick(RULES), rows = [];
        for (let i = 0; i < 3; i++) { let a = ri(3, 12), b = ri(2, 9); if (a <= b) a = b + ri(1, 4); rows.push([a, b, rule.f(a, b)]); }
        if (rows.some(r => r[2] <= 0) || new Set(rows.map(r => r[0] + ',' + r[1])).size < 3) continue;
        // kunci harus tunggal: semua aturan lain yang cocok dengan dua baris pertama memberi jawaban sama
        const fit = RULES.filter(x => x.f(rows[0][0], rows[0][1]) === rows[0][2] && x.f(rows[1][0], rows[1][1]) === rows[1][2]);
        const ans = rows[2][2];
        if (fit.some(x => x.f(rows[2][0], rows[2][1]) !== ans)) continue;
        const others = RULES.filter(x => x !== rule).map(x => x.f(rows[2][0], rows[2][1])).filter(v => v > 0);
        const tb = ['| Kolom 1 | Kolom 2 | Kolom 3 |', '|---|---|---|', ...rows.map((r, i) => `| ${r[0]} | ${r[1]} | ${i === 2 ? '?' : r[2]} |`)].join('\n');
        return { t: 'Deret', q: `Bilangan pada setiap baris tabel berikut mengikuti aturan yang sama.\n${tb}\nBilangan yang tepat untuk menggantikan tanda tanya adalah…`, ...opts(ans, [...others, ans + rows[2][0], ans - rows[2][1], ans + 1]),
          e: `Cari aturan yang berlaku di dua baris pertama: ${rule.d}. Cek: baris 1 → ${rows[0][2]}, baris 2 → ${rows[1][2]}. Terapkan pada baris 3 (${rows[2][0]} dan ${rows[2][1]}): hasilnya ${ans}. Biasakan menguji calon aturan pada semua baris, bukan hanya baris pertama.` };
      }
      return T.deretBertingkat();
    },
    /* ---------- DERET: matriks pola bilangan 3×3 ---------- */
    matriksBilangan() {
      const KIND = [
        { n: 'rowsum', gen: () => { const S = ri(18, 40), g = []; for (let r = 0; r < 3; r++) { const a = ri(2, S - 8), b = ri(2, S - a - 2); g.push([a, b, S - a - b]); } return { g, d: `jumlah bilangan pada setiap baris selalu ${S}` }; } },
        { n: 'colsum', gen: () => { const g = [[], [], []]; const c = []; for (let k = 0; k < 3; k++) { const a = ri(2, 15), b = ri(2, 15); g[0][k] = a; g[1][k] = b; g[2][k] = a + b; } return { g, d: 'pada setiap kolom, bilangan baris ketiga = baris pertama + baris kedua' }; } },
        { n: 'rowmul', gen: () => { const g = []; for (let r = 0; r < 3; r++) { const a = ri(2, 9), b = ri(2, 9); g.push([a, b, a * b + r + 1]); } return { g, d: 'kolom ketiga = kolom pertama × kolom kedua, lalu ditambah nomor barisnya (1, 2, 3)' }; } },
        { n: 'rowdbl', gen: () => { const g = []; const k = ri(2, 4); for (let r = 0; r < 3; r++) { const a = ri(2, 12); g.push([a, a * k, a * k + a]); } return { g, d: `kolom kedua = kolom pertama × ${k}, dan kolom ketiga = kolom pertama + kolom kedua` }; } },
        { n: 'diag', gen: () => { const a = ri(2, 6), d = ri(2, 5), g = []; for (let r = 0; r < 3; r++) g.push([0, 1, 2].map(c => a + (r + c) * d)); return { g, d: `setiap bilangan bertambah ${d} ke kanan dan ${d} ke bawah (pola diagonal)` }; } }
      ];
      for (let tries = 0; tries < 40; tries++) {
        const K = pick(KIND), { g, d } = K.gen();
        if (g.flat().some(v => v <= 0)) continue;
        const pos = K.n === 'rowmul' ? [[2, 2], [1, 2]] : K.n === 'diag' ? [[2, 2], [1, 1], [2, 1], [1, 2]] : [[2, 2], [1, 2], [2, 1], [0, 2], [1, 1]];
        const [mr, mc] = pick(pos), ans = g[mr][mc];
        const tb = g.map((row, r) => '| ' + row.map((v, c) => r === mr && c === mc ? '?' : v).join(' | ') + ' |').join('\n');
        const cand = [ans + 1, ans - 1, ans + 2, ans + d.length % 5 + 3, g[mr][(mc + 1) % 3], g[(mr + 1) % 3][mc], ans * 2].filter(v => v > 0);
        return { t: 'Deret', q: `Perhatikan matriks bilangan berikut.\n${tb}\nBilangan yang tepat untuk menggantikan tanda tanya adalah…`, ...opts(ans, cand),
          e: `Pola matriks: ${d}. Pola ini berlaku pada baris/kolom yang lengkap, sehingga bilangan yang hilang adalah ${ans}. Pada matriks bilangan, periksa pola baris, kolom, dan diagonal sebelum memilih.` };
      }
      return T.deretKuadrat();
    },
    /* ---------- DERET: pasangan bernilai sama (hubungan yang sama) ---------- */
    pasanganSetara() {
      const F = [
        { f: n => n * n + 1, d: 'n² + 1' }, { f: n => n * n - n, d: 'n² − n' }, { f: n => n * n * n - n, d: 'n³ − n' },
        { f: n => 3 * n + 2, d: '3n + 2' }, { f: n => n * (n + 2), d: 'n × (n + 2)' }, { f: n => 2 * n * n - 1, d: '2n² − 1' }, { f: n => n * n + n + 1, d: 'n² + n + 1' }
      ];
      const rule = pick(F), xs = [ri(2, 4), ri(5, 7)], y = ri(8, 11);
      // pengecoh: cocok dengan aturan lain pada salah satu contoh, tetapi tidak dengan aturan yang benar
      const cand = F.filter(x => x !== rule).map(x => x.f(y)).filter(v => v !== rule.f(y) && v > 0);
      cand.push(rule.f(y) + 1, rule.f(y) - 2, rule.f(y) + y);
      const r = opts(rule.f(y), cand, v => `${y} : ${v}`);
      return { t: 'Deret', q: `Pasangan bilangan ${xs[0]} : ${rule.f(xs[0])} dan ${xs[1]} : ${rule.f(xs[1])} memiliki hubungan yang sama. Pasangan berikut yang memiliki hubungan sama dengan kedua pasangan tersebut adalah…`, ...r,
        e: `Hubungan yang berlaku pada kedua contoh: bilangan kedua = ${rule.d} dengan n bilangan pertama (${xs[0]} → ${rule.f(xs[0])}, ${xs[1]} → ${rule.f(xs[1])}). Untuk n = ${y}: ${rule.f(y)}. Hubungan harus berlaku pada kedua contoh, bukan hanya salah satunya.` };
    },
    /* ---------- DERET: Fibonacci dan operasi berselang (dua suku sekaligus) ---------- */
    deretFibo() {
      const a = ri(1, 6), b = ri(2, 8), s = [a, b]; for (let i = 0; i < 6; i++) s.push(s[s.length - 1] + s[s.length - 2]);
      const ans = `${s[6]}, ${s[7]}`, sh = s.slice(0, 6);
      const alt = [`${s[6]}, ${s[7] + 1}`, `${s[6] + 1}, ${s[7]}`, `${s[5] + s[4] + 1}, ${s[7] + 2}`, `${s[6]}, ${s[6] + s[4]}`, `${2 * s[5]}, ${4 * s[5]}`];
      return { t: 'Deret', q: `${sh.join(', ')}, …, …\nDua bilangan berikutnya adalah…`, ...opts(ans, alt, x => x), e: `Setiap suku adalah jumlah dua suku sebelumnya (pola Fibonacci): ${s[4]} + ${s[5]} = ${s[6]}, lalu ${s[5]} + ${s[6]} = ${s[7]}.` };
    },
    deretOperasiSelang() {
      const p = ri(2, 7), m = pick([2, 3]), a = ri(2, 6), s = [a];
      for (let i = 0; i < 7; i++) s.push(i % 2 === 0 ? s[s.length - 1] + p : s[s.length - 1] * m);
      if (s[7] > 2000) return T.deretOperasiSelang();
      const ans = s[7], sh = s.slice(0, 7);
      return { t: 'Deret', q: `${sh.join(', ')}, …`, ...opts(ans, [s[6] + p, ans + m, s[6] * m + p, ans - p, (s[6] + p) * m]), e: `Operasinya berselang-seling: +${p}, ×${m}, +${p}, ×${m}, dan seterusnya. Langkah terakhir adalah ×${m}: ${s[6]} × ${m} = ${ans}.` };
    },

    /* ---------- BERHITUNG: taksiran ---------- */
    taksiran() {
      const types = [
        () => { const A = pick([40, 50, 60, 80, 200, 400, 500]), B = pick([0.25, 0.5, 2, 4, 5, 20]), C = pick([2, 4, 5, 8, 10]);
          const a = +(A * (1 + (R() - .5) * .02)).toFixed(1), b = +(B * (1 + (R() - .5) * .02)).toFixed(B < 1 ? 3 : 2), c = +(C * (1 + (R() - .5) * .02)).toFixed(2);
          return { ex: `${fmt(a)} × ${fmt(b)} ÷ ${fmt(c)}`, v: a * b / c, est: A * B / C, round: `${A} × ${fmt(B)} ÷ ${C} = ${fmt(A * B / C)}` }; },
        () => { const r = pick([20, 30, 40, 50, 70, 90]), k = pick([3, 4, 5, 6]); const sq = r * r + ri(-6, 6), kk = +(k + (R() - .5) * .08).toFixed(2);
          return { ex: `√${sq.toLocaleString('id-ID')} × ${fmt(kk)}`, v: Math.sqrt(sq) * kk, est: r * k, round: `√${(r * r).toLocaleString('id-ID')} × ${k} = ${r} × ${k} = ${r * k}` }; },
        () => { const p = pick([19.8, 24.9, 33.2, 49.7, 75.3]), P = Math.round(p / 5) * 5 || 20, N = pick([396, 598, 1204, 801, 2397]), NN = Math.round(N / 100) * 100;
          return { ex: `${fmt(p)}% dari ${N.toLocaleString('id-ID')}`, v: p / 100 * N, est: P / 100 * NN, round: `${P}% × ${NN.toLocaleString('id-ID')} = ${fmt(P / 100 * NN)}` }; }
      ];
      const x = pick(types)(), v = x.v, ans = x.est;
      if (!(ans > 0) || Math.abs(ans - v) / v > 0.06) return T.taksiran();
      const cand = [ans * 10, ans / 10, ans * 2, ans / 2, ans * 5, ans / 5].filter(c => c > 0.01 && Math.abs(c - v) > Math.abs(ans - v) * 2 + v * 0.3);
      return { t: 'Berhitung', q: `Nilai yang paling mendekati hasil dari ${x.ex} adalah…`, ...opts(ans, cand), e: `Bulatkan setiap bilangan ke angka yang mudah dihitung: ${x.round}. Hasil sebenarnya ±${fmt(v)}, sehingga pilihan terdekat adalah ${fmt(ans)}. Pada soal taksiran, pengecoh biasanya berbeda kelipatan 10 atau setengahnya, jadi perhatikan letak koma.` };
    },
    /* ---------- BERHITUNG: perkalian/pembagian setara ---------- */
    setara() {
      const forms = [
        () => { const k = pick([4, 8, 5, 20, 25]), m = k * ri(3, 15); const f = { 4: '0,25', 8: '0,125', 5: '0,2', 20: '0,05', 25: '0,04' }[k];
          return { ask: `${f} × ${m}`, v: m / k, ok: `${m} ÷ ${k}`, why: `${f} = 1/${k}, jadi ${f} × ${m} = ${m} ÷ ${k} = ${m / k}` }; },
        () => { const a = pick([12, 16, 24, 32, 48]), b = pick([25, 50, 75, 125]); const h = a * b;
          const d = { 25: [a / 4, 100, `25 = 100 ÷ 4, jadi ${a} × 25 = (${a} ÷ 4) × 100`], 50: [a / 2, 100, `50 = 100 ÷ 2, jadi ${a} × 50 = (${a} ÷ 2) × 100`], 75: [a * 3 / 4, 100, `75 = 3/4 × 100, jadi ${a} × 75 = (${a} × 3/4) × 100`], 125: [a / 8, 1000, `125 = 1.000 ÷ 8, jadi ${a} × 125 = (${a} ÷ 8) × 1.000`] }[b];
          return { ask: `${a} × ${b}`, v: h, ok: `${fmt(d[0])} × ${d[1]}`, why: `${d[2]} = ${fmt(d[0])} × ${d[1].toLocaleString('id-ID')} = ${h.toLocaleString('id-ID')}` }; },
        () => { const a = ri(3, 9) * 6, b = pick([1.5, 2.5, 0.75]); const h = a * b, half = a / 2;
          return { ask: `${a} × ${fmt(b)}`, v: h, ok: `${fmt(half)} × ${fmt(b * 2)}`, why: `Membagi satu faktor dengan 2 dan mengalikan faktor lain dengan 2 tidak mengubah hasil: ${a} × ${fmt(b)} = ${fmt(half)} × ${fmt(b * 2)} = ${fmt(h)}` }; },
        () => { const p = pick([20, 25, 50]), a = pick([120, 180, 240, 360, 480]); const h = a * p / 100;
          return { ask: `${p}% dari ${a}`, v: h, ok: `${a} ÷ ${100 / p}`, why: `${p}% = ${p}/100 = 1/${100 / p}, jadi ${p}% dari ${a} = ${a} ÷ ${100 / p} = ${fmt(h)}` }; }
      ];
      const x = pick(forms)(); if (!x.ok) return T.setara();
      const val = s => { try { return Function('"use strict";return (' + s.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/(\d+(?:\.\d+)?)% dari (\d+)/, '($1/100*$2)') + ')')(); } catch { return NaN; } };
      // pengecoh: bentuk yang mirip tetapi nilainya berbeda
      const [p1, p2] = x.ok.split(/ [×÷] /), op = x.ok.includes('÷') ? '÷' : '×';
      const cand = [`${p1} ${op === '×' ? '÷' : '×'} ${p2}`, `${fmt(val(p1) * 2)} ${op} ${fmt(val(p2) * 2)}`, `${fmt(val(p1) + 1)} ${op} ${p2}`, `${p1} ${op} ${fmt(val(p2) * 10)}`, `${fmt(val(p1) / 10)} ${op} ${p2}`]
        .filter(s => Math.abs(val(s) - x.v) > 1e-9);
      const r = opts(x.ok, cand, s => s);
      return { t: 'Berhitung', q: `Bentuk yang hasilnya sama dengan ${x.ask} adalah…`, ...r, e: `${x.why}. Bentuk lain menghasilkan nilai berbeda.`, _v: x.v, _chk: r.o.map(val) };
    },
    /* ---------- BERHITUNG: persentase berantai ---------- */
    persenBerantai() {
      const up = pick([10, 20, 25, 40, 50]), dn = pick([10, 20, 25, 30, 40]), net = (1 + up / 100) * (1 - dn / 100) - 1, ans = Math.round(net * 1000) / 10;
      const show = x => x === 0 ? 'Tetap' : (x > 0 ? 'Naik ' : 'Turun ') + fmt(Math.abs(x)) + '%';
      return { t: 'Berhitung', q: `Harga suatu barang naik ${up}%, kemudian turun ${dn}% dari harga setelah kenaikan. Dibanding harga awal, harga akhirnya…`, ...opts(ans, [up - dn, -(up - dn), ans + 5, ans - 5, -ans, 0].map(x => Math.round(x * 10) / 10), show),
        e: `Kalikan faktornya: (1 + ${up}/100) × (1 − ${dn}/100) = ${fmt(1 + up / 100)} × ${fmt(1 - dn / 100)} = ${fmt(1 + net)}. Jadi harga ${show(ans).toLowerCase()} dari harga awal. Persentase berantai tidak boleh dijumlahkan langsung.` };
    },

    /* ---------- PERBANDINGAN KUANTITATIF: tiga data (P, Q, R) ---------- */
    pk3() {
      const mk3 = [
        () => { const a = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]); return [[`(${fmt(a)})²`, a * a], [`√${fmt(a * a)}`, a], [`(${fmt(a)})³`, a * a * a]]; },
        () => { const n = pick([3, 4, 5, 6, 7]), d = n + ri(1, 3); return [[`${n}/${d}`, n / d], [`${n + 1}/${d + 1}`, (n + 1) / (d + 1)], [`${fmt(Math.round(n / d * 1000) / 1000 + 0.005)}`, Math.round(n / d * 1000) / 1000 + 0.005]]; },
        () => { const a = pick([20, 25, 40, 60, 75]), b = pick([80, 120, 160, 240]), c = pick([30, 45, 50, 90]); return [[`${a}% dari ${b}`, a * b / 100], [`${b}% dari ${a}`, a * b / 100 + 0.0001 * 0 + (c === 45 ? 0 : 0)], [`${c}% dari ${b / 2 + a}`, c * (b / 2 + a) / 100]]; },
        () => { const x = ri(2, 6); return [[`${x}⁴`, x ** 4], [`${x * x}²`, (x * x) ** 2 + 0], [`${x}³ × ${x + 1}`, x ** 3 * (x + 1)]]; },
        () => { const v = pick([36, 48, 54, 72]), t = pick([1.5, 2, 2.5]); return [[`jarak (km) yang ditempuh ${t} jam dengan kecepatan ${v} km/jam`, v * t], [`${v + 10} × ${fmt(t - 0.5)}`, (v + 10) * (t - 0.5)], [`${fmt(v * t / 2)} × 2 − 1`, v * t - 1]]; }
      ];
      for (let tries = 0; tries < 30; tries++) {
        const d = pick(mk3)(); const vals = d.map(x => x[1]);
        const nm = ['P', 'Q', 'R'];
        // urutan unik? jika ada yang sama, buat pernyataan dengan "="
        const ord = [0, 1, 2].sort((i, j) => vals[i] - vals[j]);
        const rel = (i, j) => Math.abs(vals[i] - vals[j]) < 1e-9 ? '=' : '<';
        const ans = `${nm[ord[0]]} ${rel(ord[0], ord[1])} ${nm[ord[1]]} ${rel(ord[1], ord[2])} ${nm[ord[2]]}`;
        const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => `${nm[p[0]]} < ${nm[p[1]]} < ${nm[p[2]]}`);
        const cand = perms.filter(s => s !== ans).concat([`${nm[ord[0]]} = ${nm[ord[1]]} < ${nm[ord[2]]}`, `${nm[ord[0]]} < ${nm[ord[1]]} = ${nm[ord[2]]}`]);
        const show = v => fmt4(v);
        return { t: 'Perbandingan kuantitatif', q: `P = ${d[0][0]}\nQ = ${d[1][0]}\nR = ${d[2][0]}\nHubungan P, Q, dan R yang tepat adalah…`, ...opts(ans, cand.filter(c => c !== ans).sort(() => R() - .5), x => x),
          e: `Hitung masing-masing: P = ${show(vals[0])}, Q = ${show(vals[1])}, R = ${show(vals[2])}. Urutan dari terkecil: ${ans}. Waspadai jebakan: bilangan antara 0 dan 1 makin kecil jika dipangkatkan, dan akar dari bilangan itu justru lebih besar.` };
      }
      return T.pk();
    },
    /* ---------- PERBANDINGAN KUANTITATIF: dua data level HOTS ---------- */
    pk2h() {
      const O = ['x > y', 'x < y', 'x = y', 'Hubungan x dan y tidak dapat ditentukan', 'x = 2y'];
      const v = ri(0, 4);
      if (v === 0) { const a = pick([3, 5, 7]), b = a + pick([1, 2]); const x = a / b, y = (a + 1) / (b + 1); return { t: 'Perbandingan kuantitatif', q: `x = ${a}/${b}\ny = ${a + 1}/${b + 1}\nHubungan x dan y yang tepat adalah…`, o: O, a: 1, e: `x ≈ ${fmt4(x)}, y ≈ ${fmt4(y)}. Untuk pecahan biasa kurang dari 1, menambah pembilang dan penyebut dengan bilangan yang sama membuat nilainya makin besar. Jadi x < y.` }; }
      if (v === 1) { const k = ri(2, 5); return { t: 'Perbandingan kuantitatif', q: `p adalah bilangan bulat dengan ${k} < p < ${k + 3}\nx = p²\ny = ${k + 1} × p\nHubungan x dan y yang tepat adalah…`, o: O, a: 3, e: `p bisa ${k + 1} atau ${k + 2}. Jika p = ${k + 1}: x = ${(k + 1) ** 2}, y = ${(k + 1) ** 2} (sama). Jika p = ${k + 2}: x = ${(k + 2) ** 2}, y = ${(k + 1) * (k + 2)} (x lebih besar). Karena hasilnya berbeda untuk nilai p yang mungkin, hubungannya tidak dapat ditentukan.` }; }
      if (v === 2) { const a = pick([0.4, 0.5, 0.6, 0.8]); return { t: 'Perbandingan kuantitatif', q: `x = ${fmt(a)}³\ny = ${fmt(a)}²\nHubungan x dan y yang tepat adalah…`, o: O, a: 1, e: `x = ${fmt4(a ** 3)} dan y = ${fmt4(a ** 2)}. Bilangan antara 0 dan 1 makin kecil jika pangkatnya makin besar, jadi x < y.` }; }
      if (v === 3) { const A = ri(6, 15) * 5, k = ri(2, 9), B = 3 * A - k, x = 4 * A - B; return { t: 'Perbandingan kuantitatif', q: `Rata-rata 4 bilangan adalah ${A}. Tiga di antaranya berjumlah ${B}.\nx = bilangan keempat\ny = ${A}\nHubungan x dan y yang tepat adalah…`, o: O, a: 0, e: `Jumlah keempat bilangan = 4 × ${A} = ${4 * A}. Bilangan keempat x = ${4 * A} − ${B} = ${x}, sedangkan y = ${A}. Jadi x > y. Jangan langsung menganggap bilangan keempat sama dengan rata-ratanya.` }; }
      const n = ri(4, 9); return { t: 'Perbandingan kuantitatif', q: `x = banyak bilangan bulat dari 1 sampai ${n * 10} yang habis dibagi ${n}\ny = banyak bilangan bulat dari 1 sampai ${n * 10 + n - 1} yang habis dibagi ${n}\nHubungan x dan y yang tepat adalah…`, o: O, a: 2, e: `x = ${n * 10} ÷ ${n} = 10. y = bilangan bulat dari ${n * 10 + n - 1} ÷ ${n} = ${Math.floor((n * 10 + n - 1) / n)} (sisa diabaikan). Keduanya 10, jadi x = y.` };
    },

    /* ---------- SOAL CERITA: kecukupan data ---------- */
    kecukupan() {
      const O = ['Pernyataan (1) saja cukup, pernyataan (2) saja tidak cukup', 'Pernyataan (2) saja cukup, pernyataan (1) saja tidak cukup', 'Hanya cukup jika pernyataan (1) dan (2) digunakan bersama', 'Pernyataan (1) saja cukup, pernyataan (2) saja juga cukup', 'Pernyataan (1) dan (2) bersama-sama pun tidak cukup'];
      const nama = pick(['Rina', 'Dimas', 'Sinta', 'Fajar', 'Lestari', 'Yoga']);
      const T5 = [
        () => { const b = ri(4, 9) * 1000, p = ri(1, 3) * 1000; return { q: `Berapakah harga satu buku tulis?`, s: [`2 buku tulis dan 3 pensil harganya Rp${(2 * b + 3 * p).toLocaleString('id-ID')}.`, `1 buku tulis dan 1 pensil harganya Rp${(b + p).toLocaleString('id-ID')}.`], a: 2, e: `Ada dua besaran yang tidak diketahui (harga buku dan pensil). Masing-masing pernyataan hanya memberi satu persamaan, jadi tidak cukup. Bersama-sama ada dua persamaan yang tidak sebanding, sehingga harga buku bisa dihitung (Rp${b.toLocaleString('id-ID')}).` }; },
        () => { const b = ri(4, 9) * 1000; return { q: `Berapakah harga satu buku tulis?`, s: [`Harga 4 buku tulis Rp${(4 * b).toLocaleString('id-ID')}.`, `Harga buku tulis Rp2.000 lebih mahal daripada harga pensil.`], a: 0, e: `Pernyataan (1) langsung memberi harga satu buku: Rp${(4 * b).toLocaleString('id-ID')} ÷ 4 = Rp${b.toLocaleString('id-ID')}. Pernyataan (2) hanya memberi selisih dengan harga pensil yang tidak diketahui, jadi tidak cukup.` }; },
        () => { const u = ri(9, 15) * 2, d = ri(5, 9); return { q: `Berapakah umur ${nama} sekarang?`, s: [`${d} tahun yang lalu umur ${nama} ${u - d} tahun.`, `Umur ${nama} dua kali umur adiknya yang sekarang berumur ${u / 2} tahun.`], a: 3, e: `Pernyataan (1): umur sekarang = ${u - d} + ${d} = ${u}. Pernyataan (2): umur sekarang = 2 × ${u / 2} = ${u}. Masing-masing pernyataan sudah cukup.` }; },
        () => { const s = ri(8, 20); return { q: `Berapakah nilai x?`, s: [`x + y = ${s}`, `${3}x + ${3}y = ${3 * s}`], a: 4, e: `Pernyataan (2) hanyalah pernyataan (1) dikalikan 3, jadi tidak menambah informasi baru. Dengan dua besaran (x dan y) dan satu persamaan, nilai x tidak dapat ditentukan.` }; },
        () => { const x = ri(4, 9); return { q: `Berapakah nilai x?`, s: [`x² = ${x * x}`, `x > 0`], a: 2, e: `Pernyataan (1) memberi x = ${x} atau x = −${x}, jadi belum cukup. Pernyataan (2) saja juga tidak cukup. Bersama-sama, x = ${x}.` }; },
        () => { const a = ri(3, 8); return { q: `Apakah p lebih besar daripada q?`, s: [`p − q = ${a}`, `p² > q²`], a: 0, e: `Pernyataan (1): p − q = ${a} > 0, jadi pasti p > q (cukup). Pernyataan (2) tidak cukup: misalnya p = −${a + 2} dan q = 1 memenuhi p² > q² tetapi p < q.` }; },
        () => { const n = ri(20, 40), m = ri(60, 80); return { q: `Berapakah rata-rata nilai seluruh siswa di kelas itu?`, s: [`Rata-rata nilai ${n} siswa putra adalah ${m}.`, `Rata-rata nilai siswa putri adalah ${m + 6}.`], a: 4, e: `Untuk rata-rata gabungan diperlukan jumlah siswa putri. Pernyataan (2) tidak menyebut jumlahnya, jadi kedua pernyataan bersama-sama pun tidak cukup.` }; },
        () => { const v = pick([40, 50, 60]), t = pick([2, 3]); return { q: `Berapa lama waktu tempuh mobil dari kota A ke kota B?`, s: [`Jarak kota A ke kota B ${v * t} km.`, `Kecepatan rata-rata mobil ${v} km/jam.`], a: 2, e: `Waktu = jarak ÷ kecepatan. Diperlukan keduanya: ${v * t} ÷ ${v} = ${t} jam. Satu pernyataan saja tidak cukup.` }; }
      ];
      let x; do { x = pick(T5)(); } while (x.bad);
      // tukar urutan pernyataan sesekali agar kunci "(2) saja cukup" juga muncul
      if (x.a === 0 && R() < 0.5) { x.s.reverse(); x.a = 1; x.e = x.e.replace(/Pernyataan \(1\)/g, '§').replace(/Pernyataan \(2\)/g, 'Pernyataan (1)').replace(/§/g, 'Pernyataan (2)'); }
      return { t: 'Soal cerita', q: `${x.q}\n(1) ${x.s[0]}\n(2) ${x.s[1]}\nManakah pernyataan berikut yang tepat?`, o: O, a: x.a, e: x.e + ' Pada soal kecukupan data, tidak perlu menghitung sampai selesai; cukup pastikan apakah jawaban tunggal bisa diperoleh.' };
    },
    /* ---------- SOAL CERITA: membaca tabel ---------- */
    tabelData() {
      const pr = ['Beras', 'Jagung', 'Kedelai', 'Kopi'], th = [2023, 2024, 2025];
      const d = pr.map(() => { const a = ri(20, 90) * 10; return [a, Math.round(a * (1 + ri(-10, 40) / 100) / 10) * 10, 0]; });
      d.forEach(r => r[2] = Math.round(r[1] * (1 + ri(-10, 45) / 100) / 10) * 10);
      const tb = ['| Komoditas | ' + th.join(' | ') + ' |', '|---|---|---|---|', ...pr.map((p, i) => `| ${p} | ${d[i].join(' | ')} |`)].join('\n');
      const kind = ri(0, 2);
      if (kind === 0) {
        const g = d.map(r => (r[2] - r[0]) / r[0]); const best = g.indexOf(Math.max(...g));
        if (g.filter(x => Math.abs(x - g[best]) < 0.005).length > 1) return T.tabelData();
        const abs = d.map(r => r[2] - r[0]), absBest = abs.indexOf(Math.max(...abs));
        return { t: 'Soal cerita', q: `Tabel produksi (ton) beberapa komoditas di suatu kabupaten:\n${tb}\nKomoditas dengan persentase kenaikan produksi terbesar dari 2023 ke 2025 adalah…`, o: [...pr, 'Semua komoditas naik dengan persentase yang sama'], a: best,
          e: `Persentase kenaikan = (2025 − 2023) ÷ 2023: ${pr.map((p, i) => `${p} ${fmt(Math.round(g[i] * 1000) / 10)}%`).join(', ')}. Terbesar: ${pr[best]}.${absBest !== best ? ` Perhatikan bahwa kenaikan jumlah (ton) terbesar adalah ${pr[absBest]}, tetapi yang ditanya persentase.` : ''}` };
      }
      if (kind === 1) {
        const i = ri(0, 3), avg = (d[i][0] + d[i][1] + d[i][2]) / 3, ans = Math.round(avg * 10) / 10;
        return { t: 'Soal cerita', q: `Tabel produksi (ton) beberapa komoditas di suatu kabupaten:\n${tb}\nRata-rata produksi ${pr[i].toLowerCase()} per tahun selama tiga tahun tersebut adalah…`, ...opts(ans, [Math.round((d[i][0] + d[i][2]) / 2 * 10) / 10, d[i][1], ans + 10, ans - 10, Math.round((d[i][0] + d[i][1] + d[i][2]) / 2)], v => fmt(v) + ' ton'),
          e: `(${d[i].join(' + ')}) ÷ 3 = ${d[i][0] + d[i][1] + d[i][2]} ÷ 3 = ${fmt(ans)} ton.` };
      }
      const tot = th.map((_, j) => d.reduce((s, r) => s + r[j], 0)), i = ri(0, 3), share = Math.round(d[i][2] / tot[2] * 1000) / 10;
      return { t: 'Soal cerita', q: `Tabel produksi (ton) beberapa komoditas di suatu kabupaten:\n${tb}\nPada tahun 2025, produksi ${pr[i].toLowerCase()} adalah sekitar … dari total produksi keempat komoditas.`, ...opts(Math.round(share), [Math.round(d[i][0] / tot[0] * 100), Math.round(share) + 5, Math.round(share) - 5, Math.round(share / 2), Math.round(share) + 10].filter(x => x > 0), v => v + '%'),
        e: `Total 2025 = ${d.map(r => r[2]).join(' + ')} = ${tot[2]} ton. Bagian ${pr[i].toLowerCase()} = ${d[i][2]} ÷ ${tot[2]} × 100% ≈ ${fmt(share)}%, dibulatkan ${Math.round(share)}%.` };
    },
    /* ---------- SOAL CERITA HOTS: campuran, papasan, kerja berganti ---------- */
    campuran() {
      const v1 = pick([200, 300, 400, 500]), c1 = pick([10, 20, 25, 30]), v2 = pick([100, 200, 300]), c2 = pick([40, 50, 60]);
      const ans = Math.round((v1 * c1 + v2 * c2) / (v1 + v2) * 10) / 10;
      return { t: 'Soal cerita', q: `${v1} ml larutan gula berkadar ${c1}% dicampur dengan ${v2} ml larutan gula berkadar ${c2}%. Kadar gula larutan campuran adalah…`, ...opts(ans, [(c1 + c2) / 2, ans + 5, ans - 3, c1 + c2, Math.round(ans * 1.2)], v => fmt(v) + '%'),
        e: `Gula total = ${c1}% × ${v1} + ${c2}% × ${v2} = ${fmt(v1 * c1 / 100)} + ${fmt(v2 * c2 / 100)} = ${fmt((v1 * c1 + v2 * c2) / 100)} ml. Volume total = ${v1 + v2} ml. Kadar = ${fmt((v1 * c1 + v2 * c2) / 100)} ÷ ${v1 + v2} × 100% = ${fmt(ans)}%. Rata-rata biasa (${fmt((c1 + c2) / 2)}%) salah karena volumenya berbeda.` };
    },
    papasan() {
      const d = pick([180, 210, 240, 270, 300]), v1 = pick([40, 50, 60]), v2 = pick([30, 45, 50, 70]), tt = d / (v1 + v2); if (Math.round(tt * 60) % 5) return T.papasan();
      const h = ri(7, 9), m = Math.round(tt * 60), hh = h + Math.floor(m / 60), mm = m % 60, f = (H, M) => `${String(H + Math.floor(M / 60)).padStart(2, '0')}.${String(((M % 60) + 60) % 60).padStart(2, '0')}`;
      const ans = f(h, m);
      return { t: 'Soal cerita', q: `Kota A dan kota B berjarak ${d} km. Pukul ${String(h).padStart(2, '0')}.00 mobil P berangkat dari A ke B dengan kecepatan ${v1} km/jam, dan pada saat yang sama mobil Q berangkat dari B ke A dengan kecepatan ${v2} km/jam. Kedua mobil berpapasan pukul…`, ...opts(ans, [f(h, Math.round(d / Math.abs(v1 - v2 || 10) * 60)), f(h, m + 30), f(h, m - 15), f(h, Math.round(d / v1 * 60)), f(h, m + 15)], x => x),
        e: `Saat bergerak berlawanan arah, kecepatan digabung: ${v1} + ${v2} = ${v1 + v2} km/jam. Waktu sampai berpapasan = ${d} ÷ ${v1 + v2} = ${fmt(tt)} jam = ${m} menit. Jadi pukul ${ans}.` };
    },
    kerjaLanjut() {
      const [x, y] = pick([[12, 6], [10, 15], [20, 30], [12, 18], [24, 12], [15, 30]]), k = ri(2, Math.min(x, y) / 2 | 0);
      const sisa = 1 - k * (1 / x + 1 / y), ans = Math.round(sisa * x * 10) / 10; if (sisa <= 0 || Math.abs(ans - Math.round(ans)) > 1e-9) return T.kerjaLanjut();
      const n1 = pick(['Andi', 'Rudi', 'Maya']), n2 = pick(['Budi', 'Tika', 'Nina']);
      return { t: 'Soal cerita', q: `${n1} dapat menyelesaikan sebuah pekerjaan dalam ${x} hari, sedangkan ${n2} dalam ${y} hari. Mereka bekerja bersama selama ${k} hari, lalu ${n2} berhenti dan ${n1} melanjutkan sendiri. Sisa pekerjaan diselesaikan ${n1} dalam…`, ...opts(ans, [x - k, Math.round(x * y / (x + y)), ans + 1, ans + 2, Math.max(1, ans - 1)], v => fmt(v) + ' hari'),
        e: `Dalam sehari, mereka berdua menyelesaikan 1/${x} + 1/${y} bagian. Selama ${k} hari: ${k} × (1/${x} + 1/${y}) = ${fmt(Math.round((1 - sisa) * 1000) / 1000)} bagian. Sisa ${fmt(Math.round(sisa * 1000) / 1000)} bagian dikerjakan ${n1} sendiri: ${fmt(Math.round(sisa * 1000) / 1000)} × ${x} = ${fmt(ans)} hari.` };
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
/* versi 2 (11 Des 2026): sesuai kisi-kisi KepmenPANRB 674/2026 dan level HOTS.
   Deret = deret angka + pola tabel + matriks bilangan + pasangan bernilai sama; Berhitung = + taksiran & bentuk setara;
   Perbandingan kuantitatif = dua atau tiga data; Soal cerita = + kecukupan data, membaca tabel, campuran, papasan.
   GROUPS (versi 1) TIDAK boleh diubah: dipakai Try Out dan untuk membuka ulang soal lama di panel admin. */
/* tiap topik berisi tingkatan [wajib muncul dulu], [tipe baru lain], [tipe lama]; urutan di dalam tingkatan diacak dengan seed */
const GROUPS2 = {
  Deret: [['deretTabel', 'matriksBilangan'], ['pasanganSetara', 'deretFibo', 'deretOperasiSelang'], ['deretBertingkat', 'deretKaliTambah', 'deretSelang', 'deretKuadrat', 'deretHuruf']],
  Berhitung: [['taksiran', 'setara'], ['persenBerantai'], ['pecahan', 'persen', 'akar']],
  'Soal cerita': [['kecukupan', 'tabelData'], ['campuran', 'papasan', 'kerjaLanjut'], ['kerja', 'rata', 'untung', 'diskon', 'umur', 'jarak']],
  'Perbandingan kuantitatif': [['pk3'], ['pk2h'], ['pk']],
  Figural: [GROUPS.Figural],
  'Penalaran matriks': [['figMatriks', 'figMatriksRot', 'figMatriksPos']]
};
let uid = 0;
/* buat n soal dari daftar topik; seed opsional agar hasil tetap.
   v = 2 memakai GROUPS2 dengan urutan tipe diacak (tetap ter-seed); v = 1 (bawaan) dipakai Try Out & soal lama. */
function make(tags, n, seed, v = 1) {
  const g = mk(rng(seed ?? Math.floor(Math.random() * 1e9))), out = [];
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g.R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // versi 2: tingkatan per topik digabung bergiliran antar-topik agar setiap topik mendapat tipe barunya lebih dulu
  const pool = v === 2 ? (() => { const out = []; for (let lv = 0; lv < 3; lv++) for (const t of tags) for (const f of shuf((GROUPS2[t] || [])[lv] || [])) out.push([t, f]); return out; })()
    : tags.flatMap(t => (GROUPS[t] || []).map(f => [t, f]));
  if (!pool.length) return out;
  for (let i = 0; i < n; i++) {
    const [, f] = i < pool.length ? pool[i] : g.pick(pool);
    const q = g.T[f](); delete q._v; delete q._chk;
    out.push({ id: 'gen-' + f + '-' + (seed ?? 'r') + '-' + i + '-' + (++uid), k: 'TIU', gen: 1, ...q });
  }
  return out;
}
/* komposisi TIU generator untuk satu paket (15 soal). Versi 1 dipertahankan untuk membuka ulang hasil lama. */
function paketTIU1(seed) {
  return [...make(['Deret'], 4, seed), ...make(['Berhitung'], 2, seed + 1), ...make(['Soal cerita'], 4, seed + 2), ...make(['Perbandingan kuantitatif'], 2, seed + 3), ...make(['Figural'], 2, seed + 4), ...make(['Penalaran matriks'], 1, seed + 5)];
}
/* versi 2: seed digeser 700.000 agar id soal berbeda dari versi 1 */
const V2 = 700000;
function paketTIU(seed) {
  const s = seed + V2;
  return [...make(['Deret'], 4, s, 2), ...make(['Berhitung'], 2, s + 1, 2), ...make(['Soal cerita'], 4, s + 2, 2), ...make(['Perbandingan kuantitatif'], 2, s + 3, 2), ...make(['Figural'], 2, s + 4, 2), ...make(['Penalaran matriks'], 1, s + 5, 2)];
}
/* Paket 1: 6 soal tipe baru pengganti soal numerik lama */
function paket1(seed) {
  const s = seed + V2;
  return [...make(['Deret'], 2, s, 2), ...make(['Berhitung'], 1, s + 1, 2), ...make(['Soal cerita'], 2, s + 2, 2), ...make(['Perbandingan kuantitatif'], 1, s + 3, 2)];
}
/* Paket Acak (18 soal generator): seed ≥ 2e9 menandai versi 2 */
function acak(seed) {
  seed = seed ?? 2e9 + Math.floor(Math.random() * 2e9);
  return [...make(['Deret'], 4, seed, 2), ...make(['Berhitung'], 3, seed + 1, 2), ...make(['Soal cerita'], 4, seed + 2, 2), ...make(['Perbandingan kuantitatif'], 2, seed + 3, 2), ...make(['Figural'], 3, seed + 4, 2), ...make(['Penalaran matriks'], 2, seed + 5, 2)];
}
return { make, paketTIU, paketTIU1, paket1, acak, GROUPS, GROUPS2, V2, _mk: s => mk(rng(s)) };
})();
