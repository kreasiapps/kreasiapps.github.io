/*
 * PantauKreasi — proxy CORS khusus CCTV Kota Bandung.
 *
 * Kenapa ada: playlist + segment Pelindung (pelindung.bandung.go.id:3443)
 * hanya mengizinkan CORS origin pelindung.bandung.go.id, dan ATCS Dishub
 * (atcs-dishub.bandung.go.id:1990) tidak mengirim header CORS sama sekali.
 * Akibatnya hls.js di kreasiapps.github.io ditolak browser walau stream
 * hidup (terbukti di perangkat Agus 2026-12-30). Worker ini meneruskan
 * HLS kedua host resmi itu saja — bukan open proxy — dan menulis ulang
 * URL playlist/segment supaya tetap lewat proxy.
 *
 * Rute:
 *   GET /p/pelindung/video/{DAHUA|HIKSVISION}/{kode}.m3u8
 *   GET /p/pelindung/video/{DAHUA|HIKSVISION}/{segment}.ts
 *   GET /p/atcs/{nama}/index.m3u8  (+ playlist turunan & segment)
 */
const UPSTREAMS = {
  pelindung: 'https://pelindung.bandung.go.id:3443',
  atcs: 'https://atcs-dishub.bandung.go.id:1990',
};
const ALLOWED_EXT = /\.(m3u8|ts|m4s|mp4|jpe?g|png)$/i;

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range',
    ...extra,
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders() });
    }
    const m = url.pathname.match(/^\/p\/(pelindung|atcs)\/(.+)$/);
    if (!m) {
      return new Response('PantauKreasi proxy: hanya HLS Pelindung & ATCS Kota Bandung.',
        { status: 404, headers: corsHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }) });
    }
    const [, key, restRaw] = m;
    let rest;
    try { rest = decodeURIComponent(restRaw); } catch { rest = restRaw; }
    if (rest.includes('..') || rest.includes('\\') || !ALLOWED_EXT.test(rest)) {
      return new Response('Path tidak diizinkan', { status: 400, headers: corsHeaders() });
    }
    const upstream = `${UPSTREAMS[key]}/${rest.split('/').map(encodeURIComponent).join('/')}`;
    const headers = { 'User-Agent': 'PantauKreasi/1.1 (proxy CORS Kreasi Apps)' };
    const range = request.headers.get('Range');
    if (range) headers.Range = range;

    let res;
    try {
      res = await fetch(upstream, { method: request.method, headers, redirect: 'follow' });
    } catch {
      return new Response('Server sumber tidak terjangkau', { status: 502, headers: corsHeaders() });
    }

    const isPlaylist = /\.m3u8$/i.test(rest);
    if (isPlaylist && res.ok && request.method === 'GET') {
      const text = await res.text();
      const baseDir = rest.slice(0, rest.lastIndexOf('/') + 1);
      const rewritten = text.split('\n').map(line => {
        const t = line.trim();
        if (!t) return line;
        // URI="..." di dalam tag (mis. EXT-X-MAP / EXT-X-KEY)
        if (t.startsWith('#')) {
          return line.replace(/URI="([^"]+)"/g, (all, uri) => {
            try {
              const abs = new URL(uri, upstream);
              if (abs.origin === UPSTREAMS[key]) {
                return `URI="/p/${key}${abs.pathname}"`;
              }
            } catch {}
            return all;
          });
        }
        // baris URL playlist turunan / segment
        try {
          const abs = new URL(t, upstream);
          if (abs.origin === UPSTREAMS[key]) return `/p/${key}${abs.pathname}`;
        } catch {}
        return `/p/${key}/${baseDir}${t}`;
      }).join('\n');
      return new Response(rewritten, {
        status: res.status,
        headers: corsHeaders({
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Cache-Control': 'no-store',
        }),
      });
    }

    const out = new Headers(corsHeaders());
    for (const h of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']) {
      const v = res.headers.get(h);
      if (v) out.set(h, v);
    }
    // Segment live namanya berputar (mis. ALUN0.ts dipakai ulang) — jangan cache lama.
    out.set('Cache-Control', isPlaylist ? 'no-store' : 'public, max-age=5');
    return new Response(request.method === 'HEAD' ? null : res.body, {
      status: res.status, headers: out,
    });
  },
};
