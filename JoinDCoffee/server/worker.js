// Join D' Coffee — server kasir (Cloudflare Worker + D1)
// Pemesan: kreasiapps.github.io/JoinDCoffee/?meja=N&t=TOKEN
// Kasir:   kreasiapps.github.io/JoinDCoffee/kasir.html (PIN dicek di sini)
// Secret hanya lewat binding: SETUP_CODE_HASH (hash kode setup sekali pakai),
// TABLE_SECRET (turunan token QR meja). Tidak ada secret di file ini.
const VERSION = "1.1.0";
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
const STATUSES = ["baru", "dibuat", "siap", "selesai", "batal"];
const PAY_METHODS = ["Tunai", "QRIS", "Transfer"];
const PAY_PLANS = ["QRIS", "Kasir"]; // rencana bayar pilihan pemesan

function corsHeaders(req) {
  const origin = req.headers.get("Origin") || "";
  const ok = ALLOWED_ORIGINS.includes(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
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
    ];
    for (const s of stmts) await env.DB.prepare(s).run();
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
function menuRow(r) {
  return { id: r.id, name: r.name, category: r.category, price: r.price,
    variants: JSON.parse(r.variants || "[]"), available: !!r.available, sort: r.sort };
}
function orderRow(r) {
  return { id: r.id, code: r.code, tableNumber: r.table_number, customerName: r.customer_name,
    note: r.note, items: JSON.parse(r.items || "[]"), total: r.total, status: r.status,
    paymentStatus: r.payment_status, paymentMethod: r.payment_method, day: r.day,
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
        return json(req, { ok: true, table: { number: table.number, label: table.label },
          menu: rows.map(menuRow) });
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
        const code = "JDC-" + hex(crypto.getRandomValues(new Uint8Array(6))).toUpperCase();
        await env.DB.prepare(
          `INSERT INTO orders(code,table_id,table_number,customer_name,note,items,total,status,payment_status,payment_method,day,created_at,updated_at)
           VALUES(?,?,?,?,?,?,?,'baru','belum',?,?,?,?)`)
          .bind(code, table.id, table.number, name, note, JSON.stringify(items), total,
            payPlan, jakartaDay(now), now, now).run();
        return json(req, { ok: true, code, total, status: "baru", tableNumber: table.number,
          paymentStatus: "belum", paymentMethod: payPlan });
      }

      const statusMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
      if (statusMatch && req.method === "GET") {
        const row = await env.DB.prepare("SELECT * FROM orders WHERE code=?")
          .bind(statusMatch[1].toUpperCase()).first();
        if (!row) return err(req, "Pesanan tidak ditemukan.", 404);
        const o = orderRow(row);
        return json(req, { ok: true, code: o.code, tableNumber: o.tableNumber, items: o.items,
          total: o.total, status: o.status, paymentStatus: o.paymentStatus,
          paymentMethod: o.paymentMethod, createdAt: o.createdAt });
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
          const active = orders.filter((o) => o.status !== "batal");
          const recap = {
            day, orderCount: active.length,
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
          return json(req, { ok: true });
        }
        if (orderMatch && req.method === "DELETE") {
          await env.DB.prepare("DELETE FROM orders WHERE id=?").bind(Number(orderMatch[1])).run();
          return json(req, { ok: true });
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
          for (const r of rows) tables.push({ id: r.id, number: r.number, label: r.label,
            active: !!r.active, token: await tableToken(env, r) });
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
