/* Sinkronisasi data formasi CPNS dari portal SSCASN BKN ke file statis di data/formasi/.
   Dijalankan oleh GitHub Actions (.github/workflows/formasi.yml) atau manual: node scripts/formasi-sync.mjs
   Sumber: API publik yang dipakai halaman https://sscasn.bkn.go.id/daftar-formasi
     GET https://api-rekrutmen.bkn.go.id/portal/api/event          → daftar seleksi (event)
     GET https://api-rekrutmen.bkn.go.id/portal/api/spf/<event_id> → semua formasi satu seleksi (±70 MB)
   Hasil dipadatkan (kamus string + baris berupa angka) agar ringan dimuat di web:
     data/formasi/index.json        ringkasan per seleksi & per instansi
     data/formasi/<event_id>.json   data lengkap satu seleksi
   File hanya ditulis ulang jika isinya berubah, sehingga commit otomatis hanya terjadi saat formasi berubah.
   Opsi uji: FORMASI_SRC=folder berisi event.json dan spf-<event_id>.json (tanpa internet). */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const API = 'https://api-rekrutmen.bkn.go.id/portal/api';
const OUT = path.resolve(process.argv[2] || 'data/formasi');
const SRC = process.env.FORMASI_SRC;
const HEAD = { Accept: 'application/json', Origin: 'https://sscasn.bkn.go.id', Referer: 'https://sscasn.bkn.go.id/', 'User-Agent': 'Mozilla/5.0 (compatible; HidayatBelajar-formasi-sync; +https://hidayatbelajar.online/)' };

async function get(url, name) {
  if (SRC) return JSON.parse(await fs.readFile(path.join(SRC, name), 'utf8'));
  let err;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: HEAD, signal: AbortSignal.timeout(180000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (!j || j.error !== false || !Array.isArray(j.data)) throw new Error('Format respons tidak dikenal: ' + String(j?.message || '').slice(0, 100));
      return j;
    } catch (e) { err = e; console.warn(`  gagal (${i + 1}/4): ${e.message}`); await new Promise(r => setTimeout(r, 5000 * (i + 1))); }
  }
  throw err;
}

/* teks persyaratan dari SSCASN boleh berisi sedikit HTML; simpan sebagai teks biasa dengan baris baru */
const clean = s => String(s ?? '').replace(/<\s*br\s*\/?>|<\/\s*(p|li|div)\s*>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const sp = s => String(s ?? '').replace(/\s+/g, ' ').trim();

function dict() { const list = [], map = new Map(); return { list, id(v) { const k = typeof v === 'string' ? v : JSON.stringify(v); let i = map.get(k); if (i === undefined) { i = list.length; list.push(v); map.set(k, i); } return i; } }; }

function pack(ev, data) {
  const D = { ins: dict(), jab: dict(), lok: dict(), pend: dict(), jf: dict(), job: dict(), syarat: dict(), set: dict() };
  const rows = [];
  // urutkan stabil agar hash tidak berubah hanya karena urutan API berbeda
  data = [...data].sort((a, b) => sp(a.instansi).localeCompare(sp(b.instansi)) || sp(a.nama_jabatan).localeCompare(sp(b.nama_jabatan)) || sp(a.lokasi_formasi).localeCompare(sp(b.lokasi_formasi)) || String(a.id).localeCompare(String(b.id)));
  for (const x of data) {
    const ins = sp(x.instansi);
    let lok = sp(x.lokasi_formasi);
    if (lok.toLowerCase().startsWith(ins.toLowerCase() + ' | ')) lok = lok.slice(ins.length + 3); // nama instansi sudah ada di kolom sendiri
    const syarat = (Array.isArray(x.persyaratan) ? x.persyaratan : []).map(p => D.syarat.id([clean(p.nama), p.mandatory === 1 ? 1 : 0, sp(p.jenis_formasi_nama) || '']));
    rows.push([
      D.ins.id(ins), D.jab.id(sp(x.nama_jabatan)), D.lok.id(lok), D.pend.id(sp(x.nama_pendidikan)), D.jf.id(sp(x.jenis_formasi) || 'UMUM'),
      +x.jumlah || 0, x.usia_min ?? null, x.usia_max ?? null, x.penghasilan_min ? +x.penghasilan_min : null, x.penghasilan_max ? +x.penghasilan_max : null,
      x.jobdesc ? D.job.id(clean(x.jobdesc)) : -1, D.set.id(syarat), String(x.is_butuh_str) === '1' ? 1 : 0, sp(x.jenis_pengadaan) || 'CPNS'
    ]);
  }
  const body = { cols: ['instansi', 'jabatan', 'lokasi', 'pendidikan', 'jenis_formasi', 'jumlah', 'usia_min', 'usia_max', 'gaji_min', 'gaji_max', 'jobdesc', 'persyaratan', 'butuh_str', 'pengadaan'],
    dict: Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.list])), rows };
  const hash = crypto.createHash('sha1').update(JSON.stringify(body)).digest('hex').slice(0, 16);
  // ringkasan per instansi untuk index.json
  const per = new Map();
  for (const r of rows) { const s = per.get(r[0]) || { nama: D.ins.list[r[0]], formasi: 0, kebutuhan: 0 }; s.formasi++; s.kebutuhan += r[5]; per.set(r[0], s); }
  const jenis = {}; for (const r of rows) jenis[D.jf.list[r[4]]] = (jenis[D.jf.list[r[4]]] || 0) + r[5];
  const summary = { id: ev.event_id, nama: sp(ev.nama_event), file: ev.event_id + '.json', hash, formasi: rows.length, kebutuhan: rows.reduce((s, r) => s + r[5], 0),
    jabatan: D.jab.list.length, instansi: [...per.values()].sort((a, b) => b.kebutuhan - a.kebutuhan), jenis_formasi: jenis };
  return { body, summary, hash };
}

async function readJSON(f) { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return null; } }

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const old = await readJSON(path.join(OUT, 'index.json'));
  const oldEv = new Map((old?.events || []).map(e => [e.id, e]));
  console.log('Mengambil daftar seleksi…');
  const evs = (await get(`${API}/event`, 'event.json')).data.filter(e => e?.event_id && e?.nama_event);
  if (!evs.length) throw new Error('Daftar seleksi kosong');
  const now = new Date().toISOString(), events = [];
  for (const ev of evs) {
    console.log(`Mengambil formasi: ${ev.nama_event}…`);
    let j;
    try { j = await get(`${API}/spf/${encodeURIComponent(ev.event_id)}`, `spf-${ev.event_id}.json`); }
    catch (e) {
      // satu seleksi gagal: pertahankan data lama bila ada, jangan hapus
      console.warn(`  dilewati: ${e.message}`);
      if (oldEv.has(ev.event_id)) events.push(oldEv.get(ev.event_id));
      continue;
    }
    if (!j.data.length) { console.log('  kosong, dilewati'); continue; }
    const { body, summary, hash } = pack(ev, j.data);
    const prev = oldEv.get(ev.event_id);
    summary.updated = prev && prev.hash === hash ? prev.updated : now;
    if (!prev || prev.hash !== hash) {
      await fs.writeFile(path.join(OUT, summary.file), JSON.stringify({ v: 1, event: { id: summary.id, nama: summary.nama }, updated: summary.updated, hash, ...body }));
      console.log(`  ${summary.formasi} formasi, ${summary.kebutuhan} kebutuhan → ditulis (${hash})`);
    } else console.log(`  tidak berubah (${summary.formasi} formasi)`);
    events.push(summary);
  }
  if (!events.length) throw new Error('Tidak ada data formasi yang berhasil diambil');
  // urutan: seleksi nasional dulu
  events.sort((a, b) => (/nasional/i.test(b.nama) - /nasional/i.test(a.nama)) || b.kebutuhan - a.kebutuhan);
  const changed = !old || JSON.stringify(old.events) !== JSON.stringify(events);
  const index = { v: 1, sumber: 'https://sscasn.bkn.go.id/daftar-formasi', updated: changed ? now : old.updated, events };
  await fs.writeFile(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
  // hapus file seleksi yang sudah tidak ada di portal
  const keep = new Set(['index.json', 'pelamar.json', ...events.map(e => e.file)]); // pelamar.json diisi manual dari rilis BKN
  for (const f of await fs.readdir(OUT)) if (f.endsWith('.json') && !keep.has(f)) { await fs.unlink(path.join(OUT, f)); console.log('Dihapus:', f); }
  console.log(changed ? 'Selesai: ada perubahan.' : 'Selesai: tidak ada perubahan.');
}
main().catch(e => { console.error('GAGAL:', e.message); process.exit(1); });
