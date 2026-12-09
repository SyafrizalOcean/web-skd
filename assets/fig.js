/* Pembuat gambar SVG untuk soal figural dan spasial */
window.FIG = (() => {
  const S = (inner) => `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const INK = 'currentColor';
  const arrow = (deg) => S(`<g transform="rotate(${deg} 30 30)" fill="${INK}"><rect x="27" y="22" width="6" height="26" rx="2"/><path d="M30 8 L42 26 H18 Z"/></g>`);
  const poly = (n, fill = 'none') => {
    if (n === 0) return S(`<circle cx="30" cy="30" r="20" fill="${fill}" stroke="${INK}" stroke-width="3"/>`);
    const pts = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return `${(30 + 21 * Math.cos(a)).toFixed(1)},${(31 + 21 * Math.sin(a)).toFixed(1)}`; }).join(' ');
    return S(`<polygon points="${pts}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
  };
  // polyomino: daftar sel [x,y], rot = jumlah putaran 90° searah jarum jam, mir = dicerminkan
  const cells = (list, rot = 0, mir = false, fill = INK) => {
    let c = list.map(([x, y]) => [mir ? -x : x, y]);
    for (let r = 0; r < rot; r++) c = c.map(([x, y]) => [-y, x]);
    const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1]));
    c = c.map(([x, y]) => [x - mx, y - my]);
    const w = Math.max(...c.map(p => p[0])) + 1, h = Math.max(...c.map(p => p[1])) + 1, u = Math.min(44 / w, 44 / h);
    const ox = 30 - w * u / 2, oy = 30 - h * u / 2;
    return S(c.map(([x, y]) => `<rect x="${(ox + x * u).toFixed(1)}" y="${(oy + y * u).toFixed(1)}" width="${(u - 1.5).toFixed(1)}" height="${(u - 1.5).toFixed(1)}" fill="${fill}" rx="1.5"/>`).join(''));
  };
  // persegi dengan titik di sudut (0 kiri atas, 1 kanan atas, 2 kanan bawah, 3 kiri bawah)
  const corner = (k, shade) => {
    const p = [[18, 18], [42, 18], [42, 42], [18, 42]][k];
    return S(`<rect x="8" y="8" width="44" height="44" fill="${shade ? '#9aa6c4' : 'none'}" stroke="${INK}" stroke-width="3"/><circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${INK}"/>`);
  };
  const dots = (n) => {
    const pos = [];
    const cols = n <= 3 ? n : Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols; const inRow = Math.min(cols, n - r * cols); pos.push([30 + (c - (inRow - 1) / 2) * 13, 30 + (r - (rows - 1) / 2) * 13]); }
    return S(pos.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>`).join(''));
  };
  // lingkaran dengan satu kuadran hitam (0 kanan atas, 1 kanan bawah, 2 kiri bawah, 3 kiri atas)
  const quad = (k) => {
    const d = ['M30 30 L30 10 A20 20 0 0 1 50 30 Z', 'M30 30 L50 30 A20 20 0 0 1 30 50 Z', 'M30 30 L30 50 A20 20 0 0 1 10 30 Z', 'M30 30 L10 30 A20 20 0 0 1 30 10 Z'][k];
    return S(`<circle cx="30" cy="30" r="20" fill="none" stroke="${INK}" stroke-width="3"/><path d="${d}" fill="${INK}"/><path d="M30 10V50M10 30H50" stroke="${INK}" stroke-width="1.5"/>`);
  };
  const tri = (up, fill) => S(`<path d="${up ? 'M30 10 L50 48 H10 Z' : 'M30 50 L50 12 H10 Z'}" fill="${fill ? INK : 'none'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
  const rect = (vertical, fill) => S(vertical ? `<rect x="20" y="8" width="20" height="44" fill="${fill ? INK : 'none'}" stroke="${INK}" stroke-width="3"/>` : `<rect x="8" y="20" width="44" height="20" fill="${fill ? INK : 'none'}" stroke="${INK}" stroke-width="3"/>`);
  // sel penalaran matriks: s = bentuk (0 lingkaran, 1 persegi, 2 segitiga), n = jumlah (1–3), f = isi (0 kosong, 1 arsir, 2 hitam)
  const GLYPH_FILL = ['none', '#9aa6c4', INK];
  const glyph = ({ s, n, f }) => {
    const pos = n === 1 ? [[30, 30]] : n === 2 ? [[19, 30], [41, 30]] : [[30, 18], [18, 41], [42, 41]];
    const r = n === 1 ? 14 : 9.5;
    const one = ([x, y]) => {
      const st = `fill="${GLYPH_FILL[f]}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;
      if (s === 0) return `<circle cx="${x}" cy="${y}" r="${r}" ${st}/>`;
      if (s === 1) return `<rect x="${x - r * .88}" y="${y - r * .88}" width="${r * 1.76}" height="${r * 1.76}" ${st}/>`;
      return `<path d="M${x} ${y - r} L${(x + r * 1.05).toFixed(1)} ${(y + r * .8).toFixed(1)} H${(x - r * 1.05).toFixed(1)} Z" ${st}/>`;
    };
    return S(pos.map(one).join(''));
  };
  // kisi 3×3; sel berisi string SVG atau '?'
  const matrix = (cells) => `<div class="mx">${cells.map(c => c === '?' ? '<div class="qm">?</div>' : c).join('')}</div>`;
  const seq = (items) => items.map(x => x === '?' ? '<div class="qm">?</div>' : x === ':' ? '<span class="sep">:</span>' : x === '=' ? '<span class="sep">=</span>' : x).join('');
  return { arrow, poly, cells, corner, dots, quad, tri, rect, seq, glyph, matrix };
})();
