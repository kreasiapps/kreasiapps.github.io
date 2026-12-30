// Join D' Coffee — server kasir (Cloudflare Worker + D1)
// Pemesan: kreasiapps.github.io/JoinDCoffee/?meja=N&t=TOKEN
// Kasir:   kreasiapps.github.io/JoinDCoffee/kasir.html (PIN dicek di sini)
// Secret hanya lewat binding: SETUP_CODE_HASH (hash kode setup sekali pakai),
// TABLE_SECRET (turunan token QR meja). Tidak ada secret di file ini.
const VERSION = "1.2.0";
const ALLOWED_ORIGINS = ["https://kreasiapps.github.io"];
const SESSION_MS = 12 * 3600 * 1000;
const SEED_MENU = [
  ["Espresso", "Kopi", 18000, []],
  ["Espresso Double Shot", "Kopi", 20000, []],
  ["Cappuccino", "Kopi", 16000, ["Hot", "Ice"]],
  ["Roti Bakar Plain", "Roti Bakar", 5000, []],
  ["Roti Bakar Rasa", "Roti Bakar", 8000, ["Strawberry", "Choco", "Cheese", "Matcha", "Red Velvet"]],
  ["Mie Rebus", "Mie", 5000, []],
  ["Mie Goreng", "Mie", 7000, []],
];
// 'menunggu' = pesanan pertama sesi meja, menunggu diterima kasir.
// (payment_status 'menunggu' itu field lain: klaim QRIS pemesan.)
const STATUSES = ["menunggu", "baru", "dibuat", "siap", "selesai", "batal"];
const TABLE_SESSION_IDLE_MS = 2 * 3600 * 1000; // sesi kedaluwarsa 2 jam tanpa pesanan aktif
const PAY_METHODS = ["Tunai", "QRIS", "Transfer"];
const PAY_PLANS = ["QRIS", "Kasir"]; // rencana bayar pilihan pemesan

function corsHeaders(req) {
  const origin = req.headers.get("Origin") || "";
  const ok = ALLOWED_ORIGINS.includes(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Device-Token",
    "Vary": "Origin",
  };
}
function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(req) },
  });
}
const err = (req, msg, status = 400) => json(req, { ok: false, error: msg }, status);

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function sha256(text) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(text))); }
function timingSafeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function hashPin(pin, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return hex(bits);
}
async function tableToken(env, table) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.TABLE_SECRET || ""),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`meja:${table.id}:${table.token_version}`));
  return b64url(sig).slice(0, 22);
}
function jakartaDay(ts = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(ts));
}
const clean = (v, max) => String(v ?? "").trim().slice(0, max);

let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) schemaReady = (async () => {
    const stmts = [
      `CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)`,
      `CREATE TABLE IF NOT EXISTS menu_items(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, category TEXT, price INTEGER, variants TEXT, available INTEGER DEFAULT 1, sort INTEGER DEFAULT 0)`,
      `CREATE TABLE IF NOT EXISTS cafe_tables(id INTEGER PRIMARY KEY AUTOINCREMENT, number INTEGER UNIQUE, label TEXT DEFAULT '', active INTEGER DEFAULT 1, token_version INTEGER DEFAULT 1)`,
      `CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE, table_id INTEGER, table_number INTEGER, customer_name TEXT, note TEXT, items TEXT, total INTEGER, status TEXT DEFAULT 'baru', payment_status TEXT DEFAULT 'belum', payment_method TEXT DEFAULT '', day TEXT, created_at INTEGER, updated_at INTEGER)`,
      `CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, expires_at INTEGER, created_at INTEGER)`,
      `CREATE TABLE IF NOT EXISTS login_guard(ip_hash TEXT PRIMARY KEY, fails INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0)`,
      `CREATE TABLE IF NOT EXISTS order_rate(k TEXT PRIMARY KEY, window_start INTEGER, count INTEGER DEFAULT 0)`,
      // sesi meja v1.2.0: QR cetak tetap, yang berotasi sesinya.
      // state: 'menunggu' (belum diterima kasir) | 'aktif' | 'tertutup'
      `CREATE TABLE IF NOT EXISTS table_sessions(id INTEGER PRIMARY KEY AUTOINCREMENT, table_id INTEGER, join_code TEXT, state TEXT DEFAULT 'menunggu', created_at INTEGER, last_order_at INTEGER, closed_at INTEGER)`,
      `CREATE TABLE IF NOT EXISTS session_devices(device_hash TEXT PRIMARY KEY, session_id INTEGER, created_at INTEGER)`,
      `CREATE TABLE IF NOT EXISTS join_guard(k TEXT PRIMARY KEY, fails INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0)`,
      // satu sesi terbuka per meja (jaga balapan pesanan pertama bersamaan)
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_open_table_session ON table_sessions(table_id) WHERE closed_at IS NULL`,
    ];
    for (const s of stmts) await env.DB.prepare(s).run();
    // migrasi aman: orders.session_id (pesanan lama NULL, tetap jalan)
    const cols = (await env.DB.prepare("PRAGMA table_info(orders)").all()).results;
    if (!cols.some((c) => c.name === "session_id"))
      await env.DB.prepare("ALTER TABLE orders ADD COLUMN session_id INTEGER").run();
    const menuCount = await env.DB.prepare("SELECT COUNT(*) c FROM menu_items").first();
    if (!menuCount.c) {
      let sort = 1;
      for (const [name, category, price, variants] of SEED_MENU) {
        await env.DB.prepare("INSERT INTO menu_items(name,category,price,variants,available,sort) VALUES(?,?,?,?,1,?)")
          .bind(name, category, price, JSON.stringify(variants), sort++).run();
      }
    }
    const tableCount = await env.DB.prepare("SELECT COUNT(*) c FROM cafe_tables").first();
    if (!tableCount.c) {
      for (let n = 1; n <= 4; n++)
        await env.DB.prepare("INSERT INTO cafe_tables(number) VALUES(?)").bind(n).run();
    }
  })();
  return schemaReady;
}
async function getSetting(env, k) {
  const row = await env.DB.prepare("SELECT v FROM settings WHERE k=?").bind(k).first();
  return row ? row.v : null;
}
async function setSetting(env, k, v) {
  await env.DB.prepare("INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
    .bind(k, v).run();
}
async function createSession(env) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO sessions(token_hash,expires_at,created_at) VALUES(?,?,?)")
    .bind(await sha256(token), Date.now() + SESSION_MS, Date.now()).run();
  return token;
}
async function requireKasir(req, env) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const row = await env.DB.prepare("SELECT expires_at FROM sessions WHERE token_hash=?")
    .bind(await sha256(token)).first();
  return !!row && row.expires_at > Date.now();
}
async function setPin(env, pin) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  await setSetting(env, "pin_salt", salt);
  await setSetting(env, "pin_hash", await hashPin(pin, salt));
}
async function checkPin(env, pin) {
  const salt = await getSetting(env, "pin_salt");
  const hash = await getSetting(env, "pin_hash");
  if (!salt || !hash) return false;
  return timingSafeEq(await hashPin(pin, salt), hash);
}
const validPin = (pin) => /^\d{6,12}$/.test(String(pin || ""));
async function findTable(env, number) {
  return env.DB.prepare("SELECT * FROM cafe_tables WHERE number=?").bind(Number(number)).first();
}
async function validTableToken(env, number, token) {
  const table = await findTable(env, number);
  if (!table || !table.active || !token) return null;
  return timingSafeEq(await tableToken(env, table), String(token)) ? table : null;
}
// ---------- sesi meja ----------
async function closeTableSession(env, sessionId) {
  const now = Date.now();
  await env.DB.prepare(
    "UPDATE table_sessions SET state='tertutup',closed_at=? WHERE id=? AND closed_at IS NULL")
    .bind(now, sessionId).run();
  await env.DB.prepare("DELETE FROM session_devices WHERE session_id=?").bind(sessionId).run();
}
// Sesi tertutup otomatis bila semua pesanannya batal / (selesai + lunas).
async function maybeAutoCloseSession(env, sessionId) {
  if (!sessionId) return false;
  const s = await env.DB.prepare(
    "SELECT * FROM table_sessions WHERE id=? AND closed_at IS NULL").bind(sessionId).first();
  if (!s) return false;
  const rows = (await env.DB.prepare(
    "SELECT status,payment_status FROM orders WHERE session_id=?").bind(sessionId).all()).results;
  if (rows.length && rows.every((o) =>
    o.status === "batal" || (o.status === "selesai" && o.payment_status === "lunas"))) {
    await closeTableSession(env, sessionId);
    return true;
  }
  return false;
}
// Ambil sesi terbuka meja; sekalian cek lazy: tutup otomatis / kedaluwarsa 2 jam
// sejak pesanan terakhir bila tidak ada pesanan aktif.
async function openTableSession(env, tableId) {
  let s = await env.DB.prepare(
    "SELECT * FROM table_sessions WHERE table_id=? AND closed_at IS NULL ORDER BY id DESC")
    .bind(tableId).first();
  if (!s) return null;
  if (await maybeAutoCloseSession(env, s.id)) return null;
  const active = await env.DB.prepare(
    `SELECT COUNT(*) c FROM orders WHERE session_id=?
     AND status NOT IN ('selesai','batal')`).bind(s.id).first();
  if (!active.c && Date.now() - (s.last_order_at || s.created_at) > TABLE_SESSION_IDLE_MS) {
    await closeTableSession(env, s.id);
    return null;
  }
  s = await env.DB.prepare("SELECT * FROM table_sessions WHERE id=?").bind(s.id).first();
  return s && !s.closed_at ? s : null;
}
async function sessionDevice(env, sessionId, deviceToken) {
  if (!deviceToken || String(deviceToken).length < 32) return false;
  const row = await env.DB.prepare(
    "SELECT session_id FROM session_devices WHERE device_hash=?")
    .bind(await sha256(String(deviceToken))).first();
  return !!row && row.session_id === sessionId;
}
async function addSessionDevice(env, sessionId) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32))); // 64 hex
  await env.DB.prepare(
    "INSERT INTO session_devices(device_hash,session_id,created_at) VALUES(?,?,?)")
    .bind(await sha256(token), sessionId, Date.now()).run();
  return token;
}
function sessionPublic(s, member) {
  if (!s) return { state: "bebas", member: false };
  const out = { state: s.state, member: !!member, createdAt: s.created_at };
  if (member) out.joinCode = s.join_code; // hanya anggota sesi yang melihat kode
  return out;
}
function menuRow(r) {
  return { id: r.id, name: r.name, category: r.category, price: r.price,
    variants: JSON.parse(r.variants || "[]"), available: !!r.available, sort: r.sort };
}
function orderRow(r) {
  return { id: r.id, code: r.code, tableNumber: r.table_number, customerName: r.customer_name,
    note: r.note, items: JSON.parse(r.items || "[]"), total: r.total, status: r.status,
    paymentStatus: r.payment_status, paymentMethod: r.payment_method, day: r.day,
    sessionId: r.session_id ?? null,
    createdAt: r.created_at, updatedAt: r.updated_at };
}
async function body(req) { try { return await req.json(); } catch { return {}; } }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
    try {
      await ensureSchema(env);

      if (path === "/api/health" && req.method === "GET") {
        const pinHash = await getSetting(env, "pin_hash");
        return json(req, { ok: true, app: "joindcoffee", version: VERSION, setupNeeded: !pinHash });
      }

      // ---------- pemesan ----------
      if (path === "/api/menu" && req.method === "GET") {
        const table = await validTableToken(env, url.searchParams.get("meja"), url.searchParams.get("t"));
        if (!table) return err(req, "QR meja tidak valid. Scan ulang QR di mejamu ya.", 403);
        const rows = (await env.DB.prepare("SELECT * FROM menu_items ORDER BY sort,id").all()).results;
        const sess = await openTableSession(env, table.id);
        const member = sess
          ? await sessionDevice(env, sess.id, req.headers.get("X-Device-Token")) : false;
        return json(req, { ok: true, table: { number: table.number, label: table.label },
          session: sessionPublic(sess, member), menu: rows.map(menuRow) });
      }

      // keadaan sesi meja (untuk banner pemesan, di-polling)
      if (path === "/api/session/state" && req.method === "POST") {
        const b = await body(req);
        const table = await validTableToken(env, b.meja, b.t);
        if (!table) return err(req, "QR meja tidak valid. Scan ulang QR di mejamu ya.", 403);
        const sess = await openTableSession(env, table.id);
        const member = sess ? await sessionDevice(env, sess.id, b.deviceToken) : false;
        return json(req, { ok: true, session: sessionPublic(sess, member) });
      }

      // perangkat lain gabung sesi meja pakai kode 4 angka
      if (path === "/api/session/join" && req.method === "POST") {
        const b = await body(req);
        const table = await validTableToken(env, b.meja, b.t);
        if (!table) return err(req, "QR meja tidak valid. Scan ulang QR di mejamu ya.", 403);
        const sess = await openTableSession(env, table.id);
        if (!sess)
          return err(req, "Meja ini lagi bebas — langsung pesan saja, pesanan pertamamu membuka sesi meja.", 409);
        if (await sessionDevice(env, sess.id, b.deviceToken))
          return json(req, { ok: true, session: sessionPublic(sess, true) });
        const ip = req.headers.get("CF-Connecting-IP") || "local";
        const guardKey = await sha256(`join:${sess.id}:${ip}`);
        const guard = await env.DB.prepare("SELECT * FROM join_guard WHERE k=?").bind(guardKey).first();
        if (guard && guard.locked_until > Date.now())
          return err(req, "Kode gabung salah berkali-kali. Tunggu 5 menit atau minta kasir membantu ya.", 429);
        if (!timingSafeEq(clean(b.code, 8), String(sess.join_code))) {
          const fails = (guard ? guard.fails : 0) + 1;
          const locked = fails >= 5 ? Date.now() + 5 * 60000 : 0;
          await env.DB.prepare(
            "INSERT INTO join_guard(k,fails,locked_until) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET fails=excluded.fails,locked_until=excluded.locked_until")
            .bind(guardKey, locked ? 0 : fails, locked).run();
          return err(req, locked
            ? "Kode gabung salah 5 kali. Terkunci 5 menit."
            : "Kode gabung salah. Minta kode 4 angka dari teman semejamu ya.", 403);
        }
        await env.DB.prepare("DELETE FROM join_guard WHERE k=?").bind(guardKey).run();
        const deviceToken = await addSessionDevice(env, sess.id);
        return json(req, { ok: true, deviceToken, session: sessionPublic(sess, true) });
      }

      if (path === "/api/orders" && req.method === "POST") {
        const b = await body(req);
        const table = await validTableToken(env, b.meja, b.t);
        if (!table) return err(req, "QR meja tidak valid. Scan ulang QR di mejamu ya.", 403);
        const payPlan = clean(b.paymentMethod, 20) || "Kasir";
        if (!PAY_PLANS.includes(payPlan)) return err(req, "Cara bayar tidak dikenal.");
        const name = clean(b.name, 40);
        const note = clean(b.note, 200);
        const itemsIn = Array.isArray(b.items) ? b.items : [];
        if (!itemsIn.length || itemsIn.length > 20) return err(req, "Keranjang kosong atau kebanyakan item.");
        // sesi meja: meja terisi -> hanya anggota sesi yang bisa pesan
        let sess = await openTableSession(env, table.id);
        const isMember = sess ? await sessionDevice(env, sess.id, b.deviceToken) : false;
        if (sess && !isMember)
          return json(req, { ok: false, needJoinCode: true,
            error: "Meja ini lagi terisi. Minta kode gabung 4 angka dari teman semejamu, lalu masukkan di banner atas ya." }, 403);
        // rate limit: maks 10 pesanan / 10 menit per meja+IP
        const ip = req.headers.get("CF-Connecting-IP") || "local";
        const rateKey = await sha256(`order:${table.id}:${ip}`);
        const now = Date.now();
        const rate = await env.DB.prepare("SELECT * FROM order_rate WHERE k=?").bind(rateKey).first();
        if (rate && now - rate.window_start < 600000 && rate.count >= 10)
          return err(req, "Terlalu banyak pesanan. Tunggu sebentar ya.", 429);
        if (!rate || now - rate.window_start >= 600000)
          await env.DB.prepare("INSERT INTO order_rate(k,window_start,count) VALUES(?,?,1) ON CONFLICT(k) DO UPDATE SET window_start=excluded.window_start,count=1")
            .bind(rateKey, now).run();
        else
          await env.DB.prepare("UPDATE order_rate SET count=count+1 WHERE k=?").bind(rateKey).run();

        const menuRows = (await env.DB.prepare("SELECT * FROM menu_items").all()).results;
        const byId = new Map(menuRows.map((r) => [r.id, r]));
        const items = [];
        let total = 0, totalQty = 0;
        for (const it of itemsIn) {
          const m = byId.get(Number(it.id));
          if (!m) return err(req, "Ada menu yang tidak dikenal. Muat ulang halaman ya.");
          if (!m.available) return err(req, `Menu ${m.name} lagi habis.`);
          const variants = JSON.parse(m.variants || "[]");
          const variant = clean(it.variant, 40);
          if (variants.length && !variants.includes(variant))
            return err(req, `Pilih dulu varian ${m.name}.`);
          const qty = Math.floor(Number(it.qty));
          if (!(qty >= 1 && qty <= 20)) return err(req, "Jumlah item tidak wajar.");
          totalQty += qty;
          if (totalQty > 50) return err(req, "Pesanan kebanyakan, hubungi kasir langsung ya.");
          items.push({ id: m.id, name: m.name, variant: variants.length ? variant : "",
            price: m.price, qty, subtotal: m.price * qty });
          total += m.price * qty;
        }
        // meja bebas -> pesanan pertama membuka sesi (menunggu diterima kasir)
        let newDeviceToken = null;
        if (!sess) {
          const joinCode = String(
            crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, "0");
          try {
            const r = await env.DB.prepare(
              `INSERT INTO table_sessions(table_id,join_code,state,created_at,last_order_at)
               VALUES(?,?,'menunggu',?,?)`).bind(table.id, joinCode, now, now).run();
            sess = { id: r.meta?.last_row_id, join_code: joinCode, state: "menunggu" };
            newDeviceToken = await addSessionDevice(env, sess.id);
          } catch {
            // balapan: perangkat lain baru saja membuka sesi meja ini
            sess = await openTableSession(env, table.id);
            if (!sess || !(await sessionDevice(env, sess.id, b.deviceToken)))
              return json(req, { ok: false, needJoinCode: true,
                error: "Meja ini baru saja terisi. Minta kode gabung 4 angka dari teman semejamu ya." }, 403);
          }
        }
        const status = sess.state === "aktif" ? "baru" : "menunggu";
        const code = "JDC-" + hex(crypto.getRandomValues(new Uint8Array(6))).toUpperCase();
        await env.DB.prepare(
          `INSERT INTO orders(code,table_id,table_number,customer_name,note,items,total,status,payment_status,payment_method,day,created_at,updated_at,session_id)
           VALUES(?,?,?,?,?,?,?,?, 'belum',?,?,?,?,?)`)
          .bind(code, table.id, table.number, name, note, JSON.stringify(items), total,
            status, payPlan, jakartaDay(now), now, now, sess.id).run();
        await env.DB.prepare("UPDATE table_sessions SET last_order_at=? WHERE id=?")
          .bind(now, sess.id).run();
        return json(req, { ok: true, code, total, status, tableNumber: table.number,
          paymentStatus: "belum", paymentMethod: payPlan,
          sessionState: sess.state, joinCode: sess.join_code,
          ...(newDeviceToken ? { deviceToken: newDeviceToken } : {}) });
      }

      const statusMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
      if (statusMatch && req.method === "GET") {
        const row = await env.DB.prepare("SELECT * FROM orders WHERE code=?")
          .bind(statusMatch[1].toUpperCase()).first();
        if (!row) return err(req, "Pesanan tidak ditemukan.", 404);
        const o = orderRow(row);
        let sessionState = null;
        if (row.session_id) {
          const s = await env.DB.prepare("SELECT state FROM table_sessions WHERE id=?")
            .bind(row.session_id).first();
          sessionState = s ? s.state : null;
        }
        return json(req, { ok: true, code: o.code, tableNumber: o.tableNumber, items: o.items,
          total: o.total, status: o.status, paymentStatus: o.paymentStatus,
          paymentMethod: o.paymentMethod, sessionState, createdAt: o.createdAt });
      }

      // pemesan klaim sudah bayar QRIS -> menunggu konfirmasi kasir (idempoten)
      const claimMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)\/claim-paid$/);
      if (claimMatch && req.method === "POST") {
        const row = await env.DB.prepare("SELECT * FROM orders WHERE code=?")
          .bind(claimMatch[1].toUpperCase()).first();
        if (!row) return err(req, "Pesanan tidak ditemukan.", 404);
        if (row.status === "batal") return err(req, "Pesanan ini dibatalkan.", 409);
        if (row.payment_status === "lunas") return err(req, "Pesanan ini sudah lunas.", 409);
        if (row.payment_method !== "QRIS")
          return err(req, "Pesanan ini bayar di kasir, bukan QRIS.", 409);
        if (row.payment_status !== "menunggu")
          await env.DB.prepare("UPDATE orders SET payment_status='menunggu',updated_at=? WHERE id=?")
            .bind(Date.now(), row.id).run();
        return json(req, { ok: true, code: row.code, paymentStatus: "menunggu",
          paymentMethod: "QRIS", total: row.total });
      }

      // ---------- kasir: setup + login ----------
      if (path === "/api/kasir/setup" && req.method === "POST") {
        if (await getSetting(env, "pin_hash")) return err(req, "PIN kasir sudah diatur. Masuk pakai PIN.", 409);
        const b = await body(req);
        if (!env.SETUP_CODE_HASH || !timingSafeEq(await sha256(clean(b.setupCode, 64)), env.SETUP_CODE_HASH))
          return err(req, "Kode setup salah.", 403);
        if (!validPin(b.pin)) return err(req, "PIN harus 6–12 angka.");
        await setPin(env, String(b.pin));
        return json(req, { ok: true, token: await createSession(env) });
      }
      if (path === "/api/kasir/login" && req.method === "POST") {
        if (!(await getSetting(env, "pin_hash")))
          return err(req, "PIN kasir belum diatur. Pakai kode setup dulu.", 409);
        const ip = req.headers.get("CF-Connecting-IP") || "local";
        const ipHash = await sha256("login:" + ip);
        const guard = await env.DB.prepare("SELECT * FROM login_guard WHERE ip_hash=?").bind(ipHash).first();
        if (guard && guard.locked_until > Date.now())
          return err(req, "Terlalu banyak PIN salah. Coba lagi beberapa menit lagi.", 429);
        const b = await body(req);
        if (!(await checkPin(env, String(b.pin || "")))) {
          const fails = (guard ? guard.fails : 0) + 1;
          const locked = fails >= 5 ? Date.now() + 5 * 60000 : 0;
          await env.DB.prepare(
            "INSERT INTO login_guard(ip_hash,fails,locked_until) VALUES(?,?,?) ON CONFLICT(ip_hash) DO UPDATE SET fails=excluded.fails,locked_until=excluded.locked_until")
            .bind(ipHash, locked ? 0 : fails, locked).run();
          return err(req, locked ? "PIN salah 5 kali. Terkunci 5 menit." : "PIN salah.", 403);
        }
        await env.DB.prepare("DELETE FROM login_guard WHERE ip_hash=?").bind(ipHash).run();
        return json(req, { ok: true, token: await createSession(env) });
      }

      if (path.startsWith("/api/kasir/")) {
        if (!(await requireKasir(req, env))) return err(req, "Sesi kasir habis. Masuk lagi ya.", 401);

        if (path === "/api/kasir/logout" && req.method === "POST") {
          const token = (req.headers.get("Authorization") || "").slice(7);
          await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
          return json(req, { ok: true });
        }
        if (path === "/api/kasir/change-pin" && req.method === "POST") {
          const b = await body(req);
          if (!(await checkPin(env, String(b.currentPin || "")))) return err(req, "PIN sekarang salah.", 403);
          if (!validPin(b.newPin)) return err(req, "PIN baru harus 6–12 angka.");
          await setPin(env, String(b.newPin));
          const token = (req.headers.get("Authorization") || "").slice(7);
          await env.DB.prepare("DELETE FROM sessions WHERE token_hash<>?").bind(await sha256(token)).run();
          return json(req, { ok: true });
        }
        if (path === "/api/kasir/orders" && req.method === "GET") {
          const day = clean(url.searchParams.get("day"), 10) || jakartaDay();
          const rows = (await env.DB.prepare(
            "SELECT * FROM orders WHERE day=? ORDER BY id DESC LIMIT 300").bind(day).all()).results;
          const orders = rows.map(orderRow);
          // pesanan 'menunggu' (belum diterima kasir) belum masuk omzet/rekap
          const active = orders.filter((o) => o.status !== "batal" && o.status !== "menunggu");
          const pending = orders.filter((o) => o.status === "menunggu");
          const recap = {
            day, orderCount: active.length,
            pendingCount: pending.length,
            pendingTotal: pending.reduce((s, o) => s + o.total, 0),
            gross: active.reduce((s, o) => s + o.total, 0),
            paid: active.filter((o) => o.paymentStatus === "lunas").reduce((s, o) => s + o.total, 0),
            unpaid: active.filter((o) => o.paymentStatus !== "lunas").reduce((s, o) => s + o.total, 0),
            waiting: active.filter((o) => o.paymentStatus === "menunggu").reduce((s, o) => s + o.total, 0),
            byMethod: Object.fromEntries(PAY_METHODS.map((m) => [m,
              active.filter((o) => o.paymentStatus === "lunas" && o.paymentMethod === m)
                .reduce((s, o) => s + o.total, 0)])),
          };
          return json(req, { ok: true, orders, recap });
        }
        const orderMatch = path.match(/^\/api\/kasir\/orders\/(\d+)$/);
        if (orderMatch && req.method === "PATCH") {
          const b = await body(req);
          const row = await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(Number(orderMatch[1])).first();
          if (!row) return err(req, "Pesanan tidak ditemukan.", 404);
          const status = b.status !== undefined ? clean(b.status, 20) : row.status;
          if (!STATUSES.includes(status)) return err(req, "Status tidak dikenal.");
          // 'menunggu' hanya dari pesanan pertama sesi; keluar darinya lewat
          // Terima/Tolak sesi, bukan patch status biasa.
          if (status === "menunggu" && row.status !== "menunggu")
            return err(req, "Status menunggu diterima tidak bisa disetel manual.");
          if (row.status === "menunggu" && status !== "menunggu")
            return err(req, "Pesanan ini menunggu diterima kasir. Pakai tombol Terima/Tolak sesi ya.", 409);
          let payStatus = row.payment_status, payMethod = row.payment_method;
          if (b.paymentStatus !== undefined) {
            payStatus = clean(b.paymentStatus, 20);
            if (!["belum", "lunas"].includes(payStatus)) return err(req, "Status bayar tidak dikenal.");
            // 'menunggu' hanya dari klaim QRIS pemesan; kasir mengonfirmasi
            // jadi 'lunas' atau mengembalikan ke 'belum' (rencana QRIS tetap).
            payMethod = payStatus === "lunas" ? clean(b.paymentMethod, 20)
              : (row.payment_method === "QRIS" ? "QRIS" : "Kasir");
            if (payStatus === "lunas" && !PAY_METHODS.includes(payMethod))
              return err(req, "Pilih cara bayar: Tunai, QRIS, atau Transfer.");
          }
          await env.DB.prepare("UPDATE orders SET status=?,payment_status=?,payment_method=?,updated_at=? WHERE id=?")
            .bind(status, payStatus, payMethod, Date.now(), row.id).run();
          const sessionClosed = await maybeAutoCloseSession(env, row.session_id);
          return json(req, { ok: true, sessionClosed });
        }
        if (orderMatch && req.method === "DELETE") {
          const row = await env.DB.prepare("SELECT session_id FROM orders WHERE id=?")
            .bind(Number(orderMatch[1])).first();
          await env.DB.prepare("DELETE FROM orders WHERE id=?").bind(Number(orderMatch[1])).run();
          if (row) await maybeAutoCloseSession(env, row.session_id);
          return json(req, { ok: true });
        }
        // terima / tolak sesi meja yang menunggu
        const sessMatch = path.match(/^\/api\/kasir\/sessions\/(\d+)\/(accept|reject)$/);
        if (sessMatch && req.method === "POST") {
          const sid = Number(sessMatch[1]);
          const sess = await env.DB.prepare(
            "SELECT * FROM table_sessions WHERE id=? AND closed_at IS NULL").bind(sid).first();
          if (!sess) return err(req, "Sesi meja tidak ditemukan / sudah tertutup.", 404);
          const now = Date.now();
          if (sessMatch[2] === "accept") {
            await env.DB.prepare("UPDATE table_sessions SET state='aktif' WHERE id=?")
              .bind(sid).run();
            const r = await env.DB.prepare(
              "UPDATE orders SET status='baru',updated_at=? WHERE session_id=? AND status='menunggu'")
              .bind(now, sid).run();
            return json(req, { ok: true, accepted: r.meta?.changes ?? null });
          }
          // tolak: pesanan menunggu jadi batal + sesi ditutup. Pembayaran yang
          // sudah klaim/lunas QRIS tidak diblokir — kasir refund manual.
          const paidRows = (await env.DB.prepare(
            `SELECT COUNT(*) c, COALESCE(SUM(total),0) t FROM orders
             WHERE session_id=? AND status='menunggu'
             AND payment_status IN ('menunggu','lunas')`).bind(sid).all()).results;
          await env.DB.prepare(
            "UPDATE orders SET status='batal',updated_at=? WHERE session_id=? AND status='menunggu'")
            .bind(now, sid).run();
          await closeTableSession(env, sid);
          const warn = paidRows[0] && paidRows[0].c
            ? { count: paidRows[0].c, total: paidRows[0].t } : null;
          return json(req, { ok: true, refundWarning: warn });
        }
        if (path === "/api/kasir/menu" && req.method === "GET") {
          const rows = (await env.DB.prepare("SELECT * FROM menu_items ORDER BY sort,id").all()).results;
          return json(req, { ok: true, menu: rows.map(menuRow) });
        }
        if (path === "/api/kasir/menu" && req.method === "POST") {
          const b = await body(req);
          const name = clean(b.name, 60), category = clean(b.category, 40) || "Menu";
          const price = Math.floor(Number(b.price));
          const variants = Array.isArray(b.variants)
            ? b.variants.map((v) => clean(v, 40)).filter(Boolean).slice(0, 12) : [];
          if (!name || !(price >= 0 && price <= 10000000)) return err(req, "Nama/harga menu tidak valid.");
          const maxSort = await env.DB.prepare("SELECT COALESCE(MAX(sort),0) m FROM menu_items").first();
          const r = await env.DB.prepare(
            "INSERT INTO menu_items(name,category,price,variants,available,sort) VALUES(?,?,?,?,1,?)")
            .bind(name, category, price, JSON.stringify(variants), maxSort.m + 1).run();
          return json(req, { ok: true, id: r.meta?.last_row_id ?? null });
        }
        const menuMatch = path.match(/^\/api\/kasir\/menu\/(\d+)$/);
        if (menuMatch && req.method === "PATCH") {
          const b = await body(req);
          const row = await env.DB.prepare("SELECT * FROM menu_items WHERE id=?").bind(Number(menuMatch[1])).first();
          if (!row) return err(req, "Menu tidak ditemukan.", 404);
          const name = b.name !== undefined ? clean(b.name, 60) : row.name;
          const category = b.category !== undefined ? clean(b.category, 40) : row.category;
          const price = b.price !== undefined ? Math.floor(Number(b.price)) : row.price;
          const variants = Array.isArray(b.variants)
            ? b.variants.map((v) => clean(v, 40)).filter(Boolean).slice(0, 12)
            : JSON.parse(row.variants || "[]");
          const available = b.available !== undefined ? (b.available ? 1 : 0) : row.available;
          if (!name || !(price >= 0 && price <= 10000000)) return err(req, "Nama/harga menu tidak valid.");
          await env.DB.prepare("UPDATE menu_items SET name=?,category=?,price=?,variants=?,available=? WHERE id=?")
            .bind(name, category, price, JSON.stringify(variants), available, row.id).run();
          return json(req, { ok: true });
        }
        if (menuMatch && req.method === "DELETE") {
          await env.DB.prepare("DELETE FROM menu_items WHERE id=?").bind(Number(menuMatch[1])).run();
          return json(req, { ok: true });
        }
        if (path === "/api/kasir/tables" && req.method === "GET") {
          const rows = (await env.DB.prepare("SELECT * FROM cafe_tables ORDER BY number").all()).results;
          const tables = [];
          for (const r of rows) {
            const sess = await openTableSession(env, r.id);
            tables.push({ id: r.id, number: r.number, label: r.label,
              active: !!r.active, token: await tableToken(env, r),
              session: sess ? { id: sess.id, state: sess.state, joinCode: sess.join_code,
                createdAt: sess.created_at, lastOrderAt: sess.last_order_at } : null });
          }
          return json(req, { ok: true, tables });
        }
        if (path === "/api/kasir/tables" && req.method === "POST") {
          const b = await body(req);
          const number = Math.floor(Number(b.number));
          if (!(number >= 1 && number <= 999)) return err(req, "Nomor meja tidak valid.");
          if (await findTable(env, number)) return err(req, `Meja ${number} sudah ada.`, 409);
          await env.DB.prepare("INSERT INTO cafe_tables(number,label) VALUES(?,?)")
            .bind(number, clean(b.label, 40)).run();
          return json(req, { ok: true });
        }
        const closeMatch = path.match(/^\/api\/kasir\/tables\/(\d+)\/close-session$/);
        if (closeMatch && req.method === "POST") {
          const b = await body(req);
          const sess = await openTableSession(env, Number(closeMatch[1]));
          if (!sess) return err(req, "Meja ini tidak punya sesi aktif.", 404);
          const rows = (await env.DB.prepare(
            "SELECT status,payment_status FROM orders WHERE session_id=?")
            .bind(sess.id).all()).results;
          const activeOrders = rows.filter((o) =>
            o.status !== "selesai" && o.status !== "batal").length;
          const unpaidOrders = rows.filter((o) =>
            o.status !== "batal" && o.payment_status !== "lunas").length;
          if ((activeOrders || unpaidOrders) && !b.force)
            return json(req, { ok: false, needConfirm: true, activeOrders, unpaidOrders,
              error: `Masih ada ${activeOrders} pesanan aktif dan ${unpaidOrders} belum lunas di sesi ini.` }, 409);
          await closeTableSession(env, sess.id);
          return json(req, { ok: true, activeOrders, unpaidOrders });
        }
        const tableMatch = path.match(/^\/api\/kasir\/tables\/(\d+)$/);
        if (tableMatch && req.method === "PATCH") {
          const b = await body(req);
          const row = await env.DB.prepare("SELECT * FROM cafe_tables WHERE id=?").bind(Number(tableMatch[1])).first();
          if (!row) return err(req, "Meja tidak ditemukan.", 404);
          const label = b.label !== undefined ? clean(b.label, 40) : row.label;
          const active = b.active !== undefined ? (b.active ? 1 : 0) : row.active;
          const version = b.rotate ? row.token_version + 1 : row.token_version;
          await env.DB.prepare("UPDATE cafe_tables SET label=?,active=?,token_version=? WHERE id=?")
            .bind(label, active, version, row.id).run();
          return json(req, { ok: true, rotated: !!b.rotate });
        }
        return err(req, "Endpoint kasir tidak dikenal.", 404);
      }

      return err(req, "Tidak ditemukan.", 404);
    } catch (e) {
      return err(req, "Server lagi bermasalah: " + (e?.message || e), 500);
    }
  },
};
