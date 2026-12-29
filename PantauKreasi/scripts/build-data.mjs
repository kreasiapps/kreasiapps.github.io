#!/usr/bin/env node
/*
 * PantauKreasi — pipeline data CCTV publik Indonesia.
 *
 * Mengambil katalog dari portal resmi yang memang membuka CCTV untuk publik:
 *   1. BPJT (bpjt.pu.go.id/cctv/)        — dataset JSON tertanam di HTML, HLS operator tol
 *   2. JakCCTV (jakcctv.jakarta.go.id)   — katalog publik, embed BaliTower
 *   3. Bandung Kota                      — API Pelindung + ATCS Dishub Kota Bandung
 *   4. Kab. Bandung                      — katalog tertanam Dishub Kab. Bandung
 *   5. Entri statis terverifikasi        — Yogyakarta (portal saja) + fallback Jakarta
 *
 * Bila suatu sumber gagal diambil, entri lama sumber itu dari
 * data/cameras.json sebelumnya dipertahankan — data tidak menyusut diam-diam.
 *
 * Lalu: normalisasi ke skema aplikasi, buang kamera non-publik-jalan
 * (ruang sidang/kantin/mushola/ruang dalam/dll), probe playlist HLS
 * (konkurensi kecil, dibatasi per host), tulis data/cameras.json.
 *
 * Hanya Node stdlib (fetch bawaan Node >= 18), tanpa npm install.
 * Jalan lokal maupun GitHub Actions:
 *   node scripts/build-data.mjs
 *   node scripts/build-data.mjs --no-probe
 *   node scripts/build-data.mjs --probe-limit 300 --concurrency 8
 *
 * Prinsip: hanya stream yang dipublikasikan pengelolanya untuk publik.
 * Jangan tambahkan kamera bocor / default password / ruang dalam.
 */
import { mkdir, readFile, writeFile, stat, unlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------------- argumen ---------------- */
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def;
};
const CFG = {
  out: resolve(ROOT, opt('out', 'data/cameras.json')),
  probe: !args.includes('--no-probe'),
  probeNewOnly: args.includes('--probe-new-only'), // hanya kamera tanpa status probe sebelumnya
  probeLimit: Number(opt('probe-limit', '0')) || Infinity, // 0 = semua
  concurrency: Math.max(1, Number(opt('concurrency', '12')) || 12),
  perHost: Math.max(1, Number(opt('per-host', '2')) || 2),
  hostDelayMs: Math.max(0, Number(opt('host-delay', '250')) || 0),
  timeoutMs: Math.max(1000, Number(opt('timeout', '8000')) || 8000),
  skipBpjt: args.includes('--skip-bpjt'),
  skipJakcctv: args.includes('--skip-jakcctv'),
  skipBandung: args.includes('--skip-bandung'),
  thumbs: !args.includes('--no-thumbs'),
  thumbsOnly: args.includes('--thumbs-only'), // hanya ambil thumbnail dari data yang ada
  thumbConcurrency: Math.max(1, Number(opt('thumb-concurrency', '8')) || 8),
};
const UA = 'PantauKreasi/1.1 (agregator CCTV publik Kreasi Apps; kontak via kreasiapps.github.io)';

/* ---------------- util ---------------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slugify = s => String(s || '').toLowerCase().normalize('NFKD')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'kamera';
const hash8 = s => createHash('sha1').update(String(s)).digest('hex').slice(0, 8);
const cleanText = s => String(s ?? '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const titleCase = s => cleanText(s).toLowerCase()
  .replace(/\b([a-z])/g, m => m.toUpperCase())
  .replace(/\b(Jl|Km|Gt|Cctv|Tol|Dki|Polda|Satpol|Pp)\b/g,
    m => ({ Jl: 'Jl.', Km: 'KM', Gt: 'GT', Cctv: 'CCTV', Tol: 'Tol', Dki: 'DKI', Polda: 'Polda', Satpol: 'Satpol', Pp: 'PP' }[m]));
function coord(v, min, max) {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 1e6) / 1e6 : null;
}
async function fetchText(url, { timeoutMs = CFG.timeoutMs, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal, redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept': '*/*', ...headers },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, url: res.url };
  } finally { clearTimeout(t); }
}

async function fetchPost(url, body, { timeoutMs = CFG.timeoutMs, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST', signal: ctrl.signal, redirect: 'follow',
      headers: {
        'User-Agent': UA, 'Accept': '*/*',
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Requested-With': 'XMLHttpRequest', ...headers,
      },
      body,
    });
    return { ok: res.ok, status: res.status, text: await res.text(), url: res.url };
  } finally { clearTimeout(t); }
}

/* Kamera yang BUKAN pantauan jalan/ruang publik luar — selalu dibuang. */
const NON_PUBLIC = [
  'pengadilan', 'ruang sidang', 'sidang', 'kantin', 'mushola', 'musholla', 'mushalla',
  'ruang tunggu', 'ruang dalam', 'dalam ruangan', 'indoor', 'lobby', 'lobi',
  'toilet', 'dapur', 'gudang', 'kantor', 'kelas', 'perpustakaan', 'arsip',
  'parkir dalam', 'basement', 'lift', 'tangga darurat', 'pos satpam dalam',
];
const isNonPublic = name => {
  const n = ' ' + String(name || '').toLowerCase() + ' ';
  return NON_PUBLIC.some(k => n.includes(k));
};

/* ---------------- entri statis terverifikasi ----------------
 * Dipakai apa adanya (Yogyakarta) dan sebagai fallback JakCCTV bila
 * katalognya tidak terjangkau dari mesin yang menjalankan pipeline. */
const STATIC_CAMERAS = [
  { id: 'jog-malioboro-pajeksan', nama: 'Malioboro Simpang Pajeksan–Suryatmajan', kota: 'Yogyakarta',
    area: 'Malioboro', lat: -7.796, lng: 110.365, tipe: 'portal', stream: '',
    sumber: 'Pemkot Yogyakarta', portal: 'https://cctv.jogjakota.go.id/' },
  { id: 'jog-malioboro-mall-utara', nama: 'Malioboro Mall Utara', kota: 'Yogyakarta',
    area: 'Malioboro', lat: -7.793, lng: 110.366, tipe: 'portal', stream: '',
    sumber: 'Pemkot Yogyakarta', portal: 'https://cctv.jogjakota.go.id/' },
  { id: 'jog-simpang-km-nol', nama: 'Simpang KM Nol (PTZ)', kota: 'Yogyakarta',
    area: 'KM Nol', lat: -7.799, lng: 110.364, tipe: 'portal', stream: '',
    sumber: 'Pemkot Yogyakarta', portal: 'https://cctv.jogjakota.go.id/' },
  { id: 'jog-simpang-gondomanan', nama: 'Simpang Gondomanan (PTZ)', kota: 'Yogyakarta',
    area: 'Gondomanan', lat: -7.800, lng: 110.371, tipe: 'portal', stream: '',
    sumber: 'Pemkot Yogyakarta', portal: 'https://cctv.jogjakota.go.id/' },
];
const JAKCCTV_FALLBACK = [
  ['jkt-thamrin-c09', 'Simpang Jl. MH Thamrin C09', -6.195, 106.823,
   'https://dki-jkt.balitower.co.id:7028/502493_JKP_SATPOL-PP_SIMPANG-JL.-MH.-THAMRIN-C09_CCTV-01/embed.html'],
  ['jkt-gerbang-pemuda-c04', 'Jl. Gerbang Pemuda C04', -6.212, 106.802,
   'https://dki-jkt.balitower.co.id:7028/502506_JKP_SATPOL-PP_JL.-GERBANG-PEMUDA-C04_CCTV-01/embed.html'],
  ['jkt-gatsu-c11', 'Jl. Jend. Gatot Subroto C11', -6.229, 106.812,
   'https://dki-jkt.balitower.co.id:7028/502507_JKP_SATPOL-PP_JL.-JEND.-GATOT-SUBROTO-C11_CCTV-01/embed.html'],
  ['jkt-gatsu-c14', 'Jl. Jend. Gatot Subroto C14', -6.232, 106.816,
   'https://dki-jkt.balitower.co.id:7028/503303_JKP_POLDA_JL.-JEND.-GATOT-SUBROTO-C14_CCTV-01/embed.html'],
  ['jkt-gatsu-c13', 'Jl. Jend. Gatot Subroto C13', -6.231, 106.814,
   'https://dki-jkt.balitower.co.id:7028/503300_JKP_POLDA_JL.-JEND.-GATOT-SUBROTO-C13_CCTV-01/embed.html'],
].map(([id, nama, lat, lng, stream]) => ({
  id, nama, kota: 'Jakarta', area: 'Jakarta Pusat', lat, lng, tipe: 'embed', stream,
  sumber: 'JakCCTV / BaliTower', portal: 'https://jakcctv.jakarta.go.id/publik',
}));

/* ---------------- BPJT ----------------
 * Dataset tertanam sebagai objek JSON di HTML halaman /cctv/.
 * Urai dengan pemindaian kurung kurawal yang sadar string, bukan regex rapuh. */
function extractJsonObjects(html, marker) {
  const out = [];
  let idx = 0;
  while (true) {
    const at = html.indexOf(marker, idx);
    if (at < 0) break;
    idx = at + marker.length;
    // mundur ke '{' pembuka objek ini
    let start = html.lastIndexOf('{', at);
    if (start < 0) continue;
    // maju sampai kurung seimbang
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let i = start; i < html.length; i++) {
      const ch = html[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    if (end < 0) continue;
    try {
      const obj = JSON.parse(html.slice(start, end + 1));
      if (obj && typeof obj === 'object') out.push(obj);
    } catch { /* bukan JSON murni, lewati */ }
  }
  return out;
}

async function fetchBpjt(report) {
  const url = 'https://bpjt.pu.go.id/cctv/';
  const { ok, status, text } = await fetchText(url, { timeoutMs: 30000 });
  if (!ok) throw new Error(`HTTP ${status}`);
  let rows = extractJsonObjects(text, '"nama_ruas"');
  if (!rows.length) rows = extractJsonObjects(text, 'nama_ruas');
  report.fetched = rows.length;
  const cams = [];
  for (const r of rows) {
    const stream = cleanText(r.streamhls || r.stream || '');
    const ruas = cleanText(r.nama_ruas || '');
    let titik = cleanText(r.nama_km || r.nama_segment || '');
    if (!titik && stream) {
      // sebagian operator tidak mengisi nama titik; ambil dari parameter/path stream
      try {
        const u = new URL(stream);
        titik = cleanText((u.searchParams.get('src') || '').replace(/_/g, ' '))
          || cleanText(decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '')
              .replace(/\.(html?|m3u8|jpg)$/i, '').replace(/[_-]+/g, ' '));
        if (/^[a-f0-9-]{16,}$/i.test(titik)) titik = ''; // UUID bukan nama
      } catch {}
    }
    const nama = titik && ruas ? `${titik} — Tol ${ruas}` : (titik || ruas);
    if (!nama) { report.dropped['tanpa-nama'] = (report.dropped['tanpa-nama'] || 0) + 1; continue; }
    if (isNonPublic(nama)) { report.dropped['non-publik'] = (report.dropped['non-publik'] || 0) + 1; continue; }
    if (!/^https?:\/\//i.test(stream)) { report.dropped['tanpa-stream'] = (report.dropped['tanpa-stream'] || 0) + 1; continue; }
    // Klasifikasi: HLS diputar hls.js; snapshot JPEG di-refresh berkala;
    // halaman player operator (https) dipasang sebagai embed iframe.
    // HTTP polos dibuang: mixed content di halaman https tidak akan jalan.
    let tipe = null;
    if (/^https:\/\//i.test(stream) && /\.m3u8(\?|$)/i.test(stream)) tipe = 'hls';
    else if (/^https:\/\//i.test(stream) && /\.(jpe?g|png)(\?|$)/i.test(stream)) tipe = 'snapshot';
    else if (/^https:\/\//i.test(stream)) tipe = 'embed';
    if (!tipe) { report.dropped['http-bukan-https'] = (report.dropped['http-bukan-https'] || 0) + 1; continue; }
    const lat = coord(r.lat, -11.5, 6.5);
    const lng = coord(r.lon ?? r.lng, 94.5, 141.5);
    cams.push({
      id: 'tol-' + slugify(ruas + '-' + titik) + '-' + hash8(stream),
      nama: titleCase(nama),
      kota: 'Jalan Tol',
      area: ruas ? 'Tol ' + titleCase(ruas) : 'Jalan Tol',
      // koordinat hanya dipakai bila pasangan lengkap & masuk wilayah Indonesia
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      tipe,
      stream,
      sumber: 'BPJT / operator tol',
      portal: url,
    });
  }
  return cams;
}

/* ---------------- JakCCTV ----------------
 * Coba endpoint katalog publik per halaman; respons bisa JSON berisi
 * potongan HTML kartu (iframe embed) atau daftar objek. Apa pun bentuknya,
 * yang diambil hanya URL embed BaliTower + judul terdekatnya.
 * Bila gagal/kosong -> fallback 5 kamera terverifikasi. */
const EMBED_RE = /https:\/\/dki-jkt\.balitower\.co\.id:7028\/([A-Za-z0-9._-]+)\/embed\.html/g;
function camsFromEmbedUrls(text, seen) {
  const cams = [];
  for (const m of text.matchAll(EMBED_RE)) {
    const stream = m[0], slug = m[1];
    if (seen.has(stream)) continue;
    seen.add(stream);
    // slug contoh: 502493_JKP_SATPOL-PP_SIMPANG-JL.-MH.-THAMRIN-C09_CCTV-01
    const parts = slug.split('_').filter(Boolean);
    const camNo = parts.length && /^CCTV-/i.test(parts[parts.length - 1]) ? parts.pop() : '';
    const numeric = parts.length && /^\d+$/.test(parts[0]) ? parts.shift() : '';
    const wilayah = parts.length && /^JK[A-Z]$/i.test(parts[0]) ? parts.shift() : '';
    const namaRaw = parts.join(' ').replace(/-/g, ' ');
    const nama = titleCase(namaRaw) + (camNo ? ' · ' + camNo.replace('-', ' ') : '');
    if (!namaRaw || isNonPublic(nama)) continue;
    cams.push({
      id: 'jkt-' + slugify(slug) + '-' + hash8(stream),
      nama, kota: 'Jakarta',
      area: wilayah ? 'Jakarta (' + wilayah.toUpperCase() + ')' : 'Jakarta',
      lat: null, lng: null, tipe: 'embed', stream,
      sumber: 'JakCCTV / BaliTower', portal: 'https://jakcctv.jakarta.go.id/publik',
      _numeric: numeric,
    });
  }
  return cams;
}
async function fetchJakcctv(report) {
  const seen = new Set();
  const cams = [];
  let pagesOk = 0;
  for (let page = 1; page <= 12; page++) {
    const url = `https://jakcctv.jakarta.go.id/publik/data?q=&page=${page}`;
    let res;
    try { res = await fetchText(url, { timeoutMs: 20000 }); }
    catch (e) { report.errors.push(`halaman ${page}: ${e.cause?.code || e.name}`); break; }
    if (!res.ok) { report.errors.push(`halaman ${page}: HTTP ${res.status}`); break; }
    pagesOk++;
    const found = camsFromEmbedUrls(res.text, seen);
    cams.push(...found);
    if (!found.length) break; // halaman habis / bentuk respons berubah
    await sleep(400); // jangan membanjiri portal
  }
  if (!cams.length) {
    // cadangan kedua: halaman publiknya sendiri
    try {
      const res = await fetchText('https://jakcctv.jakarta.go.id/publik', { timeoutMs: 20000 });
      if (res.ok) cams.push(...camsFromEmbedUrls(res.text, seen));
      else report.errors.push(`halaman publik: HTTP ${res.status}`);
    } catch (e) { report.errors.push(`halaman publik: ${e.cause?.code || e.name}`); }
  }
  report.fetched = cams.length;
  report.pagesOk = pagesOk;
  if (!cams.length) {
    report.fallback = true;
    return JAKCCTV_FALLBACK.map(c => ({ ...c }));
  }
  for (const c of cams) delete c._numeric;
  return cams;
}

/* ---------------- Bandung (Kota + Kabupaten) ----------------
 * Kota Bandung:
 *  - Pelindung: GET https://pelindung.bandung.go.id:8443/api/cek
 *    [{id, cctv_name, lat, lng, stream_cctv, dinas}] — HLS di :3443.
 *    Catatan: playlist Pelindung hanya mengizinkan CORS origin-nya sendiri,
 *    jadi hls.js dari domain lain bisa ditolak browser walau probe online;
 *    kartu tetap memberi jalan ke portal resmi.
 *  - ATCS Dishub Kota: POST /ajax/lokasi -> /ajax/cctv-list (HTML) ->
 *    /ajax/cctv-info {name, src}. Jumlahnya kecil (10 lokasi).
 * Kab. Bandung:
 *  - https://dishub.bandungkab.go.id/cctv menanam katalognya di HTML:
 *    {id, name, code, owner, coordinates:[lat,lng], streamUrl} — HLS,
 *    CORS terbuka. */
const BANDUNG_KOTA_PORTAL = 'https://pelindung.bandung.go.id';
const BANDUNG_KAB_PORTAL = 'https://dishub.bandungkab.go.id/cctv';

function bandungCam({ id, nama, kota, area, lat, lng, stream, sumber, portal, cors }, report) {
  const clean = titleCase(String(nama || '').replace(/^cctv\s+/i, ''));
  if (!clean) { report.dropped['tanpa-nama'] = (report.dropped['tanpa-nama'] || 0) + 1; return null; }
  if (isNonPublic(clean)) { report.dropped['non-publik'] = (report.dropped['non-publik'] || 0) + 1; return null; }
  if (!/^https:\/\//i.test(stream || '') || !/\.m3u8(\?|$)/i.test(stream)) {
    report.dropped['tanpa-stream-hls'] = (report.dropped['tanpa-stream-hls'] || 0) + 1;
    return null;
  }
  const la = coord(lat, -11.5, 6.5), ln = coord(lng, 94.5, 141.5);
  return {
    id, nama: clean, kota, area,
    lat: la !== null && ln !== null ? la : null,
    lng: la !== null && ln !== null ? ln : null,
    tipe: 'hls', stream, sumber, portal,
    // cors 'proxy': host memblokir CORS lintas-origin, aplikasi memutar
    // lewat proxy Cloudflare Worker whitelist (worker/pantaukreasi-proxy.js).
    // cors 'open': ACAO * terverifikasi playlist + segment.
    cors: cors || 'unknown',
  };
}

async function fetchPelindung(report) {
  // API ini kadang lambat menjawab pertama kali; timeout longgar sekali saja.
  const { ok, status, text } = await fetchText(
    'https://pelindung.bandung.go.id:8443/api/cek', { timeoutMs: 60000 });
  if (!ok) throw new Error(`HTTP ${status}`);
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) throw new Error('respons bukan array');
  report.fetched = rows.length;
  const cams = [];
  for (const r of rows) {
    const dinas = cleanText(r.dinas || '');
    const cam = bandungCam({
      id: 'bdg-kota-' + slugify(r.cctv_name) + '-' + hash8(r.stream_cctv || r.id),
      nama: r.cctv_name, kota: 'Kota Bandung',
      area: dinas.length > 2 ? titleCase(dinas) : 'Kota Bandung',
      lat: r.lat, lng: r.lng ?? r.lon, stream: cleanText(r.stream_cctv || ''),
      sumber: 'Pelindung Kota Bandung', portal: BANDUNG_KOTA_PORTAL, cors: 'proxy',
    }, report);
    if (cam) cams.push(cam);
  }
  return cams;
}

async function fetchAtcsBandungKota(report) {
  const base = 'https://atcs-dishub.bandung.go.id';
  const lok = await fetchPost(base + '/ajax/lokasi', '', { timeoutMs: 30000 });
  if (!lok.ok) throw new Error(`lokasi HTTP ${lok.status}`);
  const lokasi = JSON.parse(lok.text);
  report.fetched = 0;
  const cams = [];
  for (const l of lokasi) {
    const list = await fetchPost(base + '/ajax/cctv-list',
      'id=' + encodeURIComponent(l.id_lokasi), { timeoutMs: 30000 });
    if (!list.ok) { report.errors.push(`cctv-list ${l.id_lokasi}: HTTP ${list.status}`); continue; }
    const ids = [...list.text.matchAll(/showStreamingModal\((\d+)\)/g)].map(m => m[1]);
    for (const id of [...new Set(ids)]) {
      report.fetched++;
      try {
        const info = await fetchPost(base + '/ajax/cctv-info',
          'id=' + encodeURIComponent(id), { timeoutMs: 30000 });
        if (!info.ok) { report.errors.push(`cctv-info ${id}: HTTP ${info.status}`); continue; }
        const j = JSON.parse(info.text);
        const cam = bandungCam({
          id: 'bdg-atcs-' + id + '-' + hash8(j.src || id),
          nama: j.name, kota: 'Kota Bandung',
          area: cleanText(l.nama_lokasi || 'ATCS Dishub'),
          lat: l.lat_lokasi, lng: l.lon_lokasi, stream: cleanText(j.src || ''),
          sumber: 'ATCS Dishub Kota Bandung', portal: base + '/', cors: 'proxy',
        }, report);
        if (cam) cams.push(cam);
      } catch (e) {
        report.errors.push(`cctv-info ${id}: ${e.cause?.code || e.name}`);
      }
      await sleep(250); // jangan membanjiri server ATCS
    }
    await sleep(250);
  }
  return cams;
}

async function fetchBandungKab(report) {
  const { ok, status, text } = await fetchText(BANDUNG_KAB_PORTAL, { timeoutMs: 30000 });
  if (!ok) throw new Error(`HTTP ${status}`);
  const re = /\{\s*id:\s*(\d+),\s*name:\s*"([^"]+)",\s*code:\s*"([^"]*)",\s*owner:\s*"([^"]*)",\s*coordinates:\s*\[([-\d.]+),\s*([-\d.]+)\],\s*streamUrl:\s*"([^"]+)"\s*\}/g;
  const rows = [...text.matchAll(re)];
  report.fetched = rows.length;
  const cams = [];
  for (const m of rows) {
    const cam = bandungCam({
      id: 'bdg-kab-' + slugify(m[2]) + '-' + hash8(m[7]),
      nama: m[2], kota: 'Kab. Bandung',
      area: m[4] ? titleCase(m[4]) : 'Kab. Bandung',
      lat: m[5], lng: m[6], stream: m[7],
      sumber: 'Dishub Kab. Bandung', portal: BANDUNG_KAB_PORTAL, cors: 'open',
    }, report);
    if (cam) cams.push(cam);
  }
  if (!rows.length) throw new Error('katalog tertanam tidak ditemukan di halaman');
  return cams;
}

/* ---------------- probe HLS ----------------
 * GET playlist saja (bukan segmen video), baca secukupnya, cek #EXTM3U.
 * Konkurensi global kecil + batas per host + jeda antar-start per host,
 * supaya tidak membanjiri server operator mana pun. */
async function probeOne(cam) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), CFG.timeoutMs);
  try {
    const res = await fetch(cam.stream, {
      signal: ctrl.signal, redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept': 'application/vnd.apple.mpegurl,application/x-mpegURL,*/*' },
    });
    if (!res.ok) { try { await res.body?.cancel(); } catch {} return 'offline'; }
    if (cam.tipe === 'snapshot') {
      const ct = res.headers.get('content-type') || '';
      try { await res.body?.cancel(); } catch {}
      return ct.startsWith('image/') ? 'online' : 'offline';
    }
    const reader = res.body?.getReader();
    if (!reader) return 'offline';
    let buf = '';
    const dec = new TextDecoder();
    while (buf.length < 4096) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      if (buf.includes('#EXTM3U')) break;
    }
    try { await reader.cancel(); } catch {}
    return buf.includes('#EXTM3U') ? 'online' : 'offline';
  } catch {
    return 'offline';
  } finally { clearTimeout(t); }
}

async function probeAll(cams, report) {
  const probeable = cams.filter(c => (c.tipe === 'hls' || c.tipe === 'snapshot')
    && (!CFG.probeNewOnly || !c.last_checked));
  // Selang-seling antar host supaya satu host besar (mis. 500 kamera)
  // tidak memblokir antrean host lain.
  const byHost = new Map();
  for (const c of probeable) {
    let host = '';
    try { host = new URL(c.stream).host; } catch {}
    if (!byHost.has(host)) byHost.set(host, []);
    byHost.get(host).push(c);
  }
  const interleaved = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of byHost.values()) {
      if (list.length) { interleaved.push(list.shift()); added = true; }
    }
  }
  const targets = interleaved.slice(0, CFG.probeLimit);
  report.probe = { targets: targets.length, online: 0, offline: 0, skipped: probeable.length - targets.length,
    ...(CFG.probeNewOnly ? { note: 'hanya kamera baru yang di-probe; status lama dipertahankan' } : {}) };
  const hostActive = new Map(), hostNextStart = new Map();
  let i = 0, done = 0;
  async function worker() {
    while (i < targets.length) {
      const cam = targets[i++];
      let host = '';
      try { host = new URL(cam.stream).host; } catch {}
      // tunggu giliran host ini
      while ((hostActive.get(host) || 0) >= CFG.perHost) await sleep(120);
      const wait = (hostNextStart.get(host) || 0) - Date.now();
      if (wait > 0) await sleep(wait);
      hostActive.set(host, (hostActive.get(host) || 0) + 1);
      hostNextStart.set(host, Date.now() + CFG.hostDelayMs);
      try {
        cam.status = await probeOne(cam);
        cam.last_checked = new Date().toISOString();
        report.probe[cam.status]++;
      } finally {
        hostActive.set(host, hostActive.get(host) - 1);
        if (++done % 100 === 0) console.log(`  probe ${done}/${targets.length}…`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CFG.concurrency, targets.length || 1) }, worker));
}

/* ---------------- main ---------------- */
/* Thumbnail: tidak ada sumber yang membuka endpoint snapshot resmi
   (dicek 2026-12-30: Pelindung/Kab. Bandung .jpg = 404/bukan gambar),
   jadi satu frame diambil dari stream HLS kamera online memakai ffmpeg
   (320px, kualitas rendah, target <=20KB). Kegagalan per kamera tidak
   menggagalkan pipeline; kamera itu memakai fallback gradasi di UI. */
function grabFrame(stream, dest) {
  return new Promise(resolvePromise => {
    execFile('ffmpeg', ['-v', 'error', '-y',
      '-rw_timeout', '15000000', '-i', stream,
      '-frames:v', '1', '-vf', 'scale=256:-2', '-q:v', '8', dest],
      { timeout: 25000 }, err => resolvePromise(!err));
  });
}
async function grabThumbs(cams, report) {
  const targets = cams.filter(c => c.status === 'online' && c.tipe === 'hls' && c.stream);
  const dir = resolve(ROOT, 'thumbs');
  await mkdir(dir, { recursive: true });
  let ok = 0, fail = 0, bytes = 0, i = 0;
  const queue = [...targets];
  async function worker() {
    while (queue.length) {
      const c = queue.shift();
      const file = `${c.id}.jpg`;
      const dest = resolve(dir, file);
      const good = await grabFrame(c.stream, dest);
      let size = 0;
      if (good) { try { size = (await stat(dest)).size; } catch {} }
      if (good && size > 1000) {
        // Disimpan base64 teks (.jpg.b64): jalur push repo Kreasi hanya
        // menerima berkas teks; aplikasi memuatnya lazy per kartu tampil.
        const b64 = (await readFile(dest)).toString('base64');
        await writeFile(dest + '.b64', b64, 'utf8');
        await unlink(dest).catch(() => {});
        c.thumb = `thumbs/${file}.b64`; ok++; bytes += size;
      } else { delete c.thumb; fail++; }
      if (++i % 100 === 0) console.log(`  thumbnail ${i}/${targets.length} (ok ${ok})`);
    }
  }
  await Promise.all(Array.from({ length: CFG.thumbConcurrency }, worker));
  report.thumbs = { targets: targets.length, ok, fail, totalKB: Math.round(bytes / 1024) };
  console.log(`Thumbnail: ${ok}/${targets.length} kamera online dapat gambar asli, total ${Math.round(bytes / 1024)} KB`);
}

async function main() {
  const started = new Date();
  const report = { sources: {}, dropped: {}, errors: [] };
  let cams = [];

  // Data sebelumnya: untuk mempertahankan entri sumber yang gagal diambil
  // (data tidak menyusut diam-diam) dan status probe terakhir.
  let prevCameras = [];
  let prevPayload = null;
  try {
    prevPayload = JSON.parse(await readFile(CFG.out, 'utf8'));
    if (Array.isArray(prevPayload.cameras)) prevCameras = prevPayload.cameras;
  } catch { /* belum ada data sebelumnya */ }
  if (CFG.thumbsOnly) {
    if (!prevPayload) { console.error('--thumbs-only butuh data/cameras.json yang sudah ada'); process.exit(1); }
    await grabThumbs(prevPayload.cameras, report);
    prevPayload.report = { ...(prevPayload.report || {}), thumbs: report.thumbs };
    await writeFile(CFG.out, JSON.stringify(prevPayload, null, 1) + '\n', 'utf8');
    console.log(`Tulis ${CFG.out} (thumbs-only)`);
    return;
  }
  const preserve = (label, predicate, r) => {
    const old = prevCameras.filter(predicate).map(c => ({ ...c }));
    if (old.length) {
      r.preserved = old.length;
      r.kept = old.length;
      cams.push(...old);
      console.log(`${label}: entri lama dipertahankan (${old.length} kamera)`);
    }
    return old.length;
  };

  if (!CFG.skipBpjt) {
    const r = { fetched: 0, dropped: {} };
    try {
      const list = await fetchBpjt(r);
      if (!list.length) throw new Error('katalog kosong');
      r.kept = list.length;
      cams.push(...list);
      console.log(`BPJT: ${r.fetched} baris katalog -> ${r.kept} kamera (HLS/embed/snapshot)`);
    } catch (e) {
      r.error = e.cause?.code || e.message || e.name;
      console.log(`BPJT: GAGAL diambil (${r.error})`);
      preserve('BPJT', c => c.kota === 'Jalan Tol', r);
    }
    report.sources.bpjt = r;
    for (const [k, v] of Object.entries(r.dropped)) report.dropped['bpjt:' + k] = v;
  } else {
    const r = { skipped: true };
    preserve('BPJT (dilewati)', c => c.kota === 'Jalan Tol', r);
    report.sources.bpjt = r;
  }

  if (!CFG.skipJakcctv) {
    const r = { fetched: 0, errors: [] };
    try {
      const list = await fetchJakcctv(r);
      r.kept = list.length;
      cams.push(...list);
      console.log(`JakCCTV: ${r.fetched} kamera dari katalog${r.fallback ? ' (katalog tidak terjangkau, pakai fallback terverifikasi)' : ''} -> ${r.kept} kamera embed`);
    } catch (e) {
      r.error = e.cause?.code || e.message || e.name;
      if (!preserve('JakCCTV', c => c.kota === 'Jakarta', r)) {
        r.fallback = true;
        r.kept = JAKCCTV_FALLBACK.length;
        cams.push(...JAKCCTV_FALLBACK.map(c => ({ ...c })));
      }
      console.log(`JakCCTV: GAGAL (${r.error})`);
    }
    report.sources.jakcctv = r;
  } else {
    const r = { skipped: true };
    preserve('JakCCTV (dilewati)', c => c.kota === 'Jakarta', r);
    report.sources.jakcctv = r;
  }

  if (!CFG.skipBandung) {
    // Kota Bandung: Pelindung (utama) + ATCS Dishub (tambahan sudut lain).
    const rk = { fetched: 0, dropped: {}, errors: [] };
    const kotaList = [];
    try {
      const list = await fetchPelindung(rk);
      rk.pelindung = list.length;
      kotaList.push(...list);
      console.log(`Pelindung Kota Bandung: ${rk.fetched} baris API -> ${list.length} kamera`);
    } catch (e) {
      rk.error = 'pelindung: ' + (e.cause?.code || e.message || e.name);
      console.log(`Pelindung Kota Bandung: GAGAL diambil (${rk.error})`);
    }
    try {
      const ra = { fetched: 0, dropped: {}, errors: [] };
      const list = await fetchAtcsBandungKota(ra);
      rk.atcs = list.length;
      rk.atcsFetched = ra.fetched;
      rk.errors.push(...ra.errors);
      for (const [k, v] of Object.entries(ra.dropped))
        rk.dropped[k] = (rk.dropped[k] || 0) + v;
      kotaList.push(...list);
      console.log(`ATCS Dishub Kota Bandung: ${ra.fetched} kamera katalog -> ${list.length} kamera`);
    } catch (e) {
      rk.errors.push('atcs: ' + (e.cause?.code || e.message || e.name));
      console.log(`ATCS Dishub Kota Bandung: GAGAL diambil (${rk.errors[rk.errors.length - 1]})`);
    }
    if (kotaList.length) {
      rk.kept = kotaList.length;
      cams.push(...kotaList);
    } else {
      preserve('Kota Bandung', c => c.kota === 'Kota Bandung', rk);
    }
    report.sources.bandungKota = rk;
    for (const [k, v] of Object.entries(rk.dropped)) report.dropped['bandung-kota:' + k] = v;

    const rb = { fetched: 0, dropped: {}, errors: [] };
    try {
      const list = await fetchBandungKab(rb);
      if (!list.length) throw new Error('katalog kosong');
      rb.kept = list.length;
      cams.push(...list);
      console.log(`Dishub Kab. Bandung: ${rb.fetched} baris katalog -> ${rb.kept} kamera`);
    } catch (e) {
      rb.error = e.cause?.code || e.message || e.name;
      console.log(`Dishub Kab. Bandung: GAGAL diambil (${rb.error})`);
      preserve('Kab. Bandung', c => c.kota === 'Kab. Bandung', rb);
    }
    report.sources.bandungKab = rb;
    for (const [k, v] of Object.entries(rb.dropped)) report.dropped['bandung-kab:' + k] = v;
  } else {
    const rk = { skipped: true }, rb = { skipped: true };
    preserve('Kota Bandung (dilewati)', c => c.kota === 'Kota Bandung', rk);
    preserve('Kab. Bandung (dilewati)', c => c.kota === 'Kab. Bandung', rb);
    report.sources.bandungKota = rk;
    report.sources.bandungKab = rb;
  }

  cams.push(...STATIC_CAMERAS.map(c => ({ ...c })));
  report.sources.statis = { kept: STATIC_CAMERAS.length };

  // buang non-publik (jaring pengaman terakhir) + dedupe stream & id
  const seenStream = new Set(), seenId = new Set(), final = [];
  for (const c of cams) {
    if (isNonPublic(c.nama)) { report.dropped['non-publik'] = (report.dropped['non-publik'] || 0) + 1; continue; }
    const key = c.stream || c.id;
    if (seenStream.has(key) || seenId.has(c.id)) { report.dropped['duplikat'] = (report.dropped['duplikat'] || 0) + 1; continue; }
    seenStream.add(key); seenId.add(c.id);
    c.status = c.status || 'unknown';
    c.last_checked = c.last_checked || null;
    final.push(c);
  }

  // Pertahankan status probe run sebelumnya untuk stream yang sama,
  // supaya --no-probe / probe terbatas tidak menghapus hasil cek terakhir.
  {
    const prevByStream = new Map(prevCameras
      .filter(c => c.stream && c.last_checked).map(c => [c.stream, c]));
    let carried = 0;
    for (const c of final) {
      const p = prevByStream.get(c.stream);
      if (p && !c.last_checked) { c.status = p.status; c.last_checked = p.last_checked; carried++; }
    }
    if (carried) console.log(`Status probe sebelumnya dipertahankan untuk ${carried} kamera`);
    report.carriedStatus = carried;
  }

  if (CFG.probe) {
    console.log(`Probe HLS: konkurensi ${CFG.concurrency}, per host ${CFG.perHost}, timeout ${CFG.timeoutMs}ms…`);
    await probeAll(final, report);
    console.log(`Probe selesai: ${report.probe.online} online, ${report.probe.offline} offline, ${report.probe.skipped} dilewati (batas)`);
  } else {
    report.probe = {
      targets: 0,
      online: final.filter(c => c.status === 'online').length,
      offline: final.filter(c => c.status === 'offline').length,
      skipped: final.filter(c => (c.tipe === 'hls' || c.tipe === 'snapshot') && !c.last_checked).length,
      note: 'probe dilewati; status dari run sebelumnya bila ada',
    };
    console.log('Probe dilewati (--no-probe)');
  }

  const rank = { online: 0, unknown: 1, offline: 2 };
  final.sort((a, b) => (rank[a.status] - rank[b.status])
    || a.kota.localeCompare(b.kota) || a.nama.localeCompare(b.nama));

  if (CFG.thumbs) await grabThumbs(final, report);

  const payload = {
    generated_at: started.toISOString(),
    generator: 'scripts/build-data.mjs',
    note: 'Hanya CCTV yang dipublikasikan pengelolanya untuk publik. Status dari probe playlist HLS; embed/portal tidak di-probe (unknown).',
    report,
    total: final.length,
    cameras: final,
  };
  await mkdir(dirname(CFG.out), { recursive: true });
  await writeFile(CFG.out, JSON.stringify(payload, null, 1) + '\n', 'utf8');
  console.log(`Tulis ${CFG.out}: ${final.length} kamera `
    + `(${final.filter(c => c.status === 'online').length} online, `
    + `${final.filter(c => c.status === 'unknown').length} unknown, `
    + `${final.filter(c => c.status === 'offline').length} offline)`);
  if (Object.keys(report.dropped).length)
    console.log('Dibuang:', JSON.stringify(report.dropped));
}

main().catch(e => { console.error('Pipeline gagal:', e); process.exit(1); });
