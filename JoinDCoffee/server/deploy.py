#!/usr/bin/env python3
"""Deploy server kasir Join D' Coffee ke Cloudflare Worker + D1.

Dua mode:
- `python3 deploy.py --update-only` (UNTUK UPDATE KODE): upload worker.js
  baru saja. Binding D1 yang sama dipakai lagi dan secret yang sudah ada
  (SETUP_CODE_HASH, TABLE_SECRET) DIPERTAHANKAN lewat keep_bindings, jadi
  PIN kasir, token QR meja, dan data D1 tidak berubah. Script membuktikan
  binding + token_version meja + keberadaan PIN sebelum dan sesudah.
- `python3 deploy.py` (SETUP AWAL / RESET): membuat D1 bila belum ada,
  generate kode setup sekali pakai + secret token meja baru; hanya hash
  kode setup dan secret token yang masuk binding Worker. Kode setup
  dicetak SEKALI di stdout untuk disampaikan ke pemilik, tidak ditulis
  ke file mana pun.
  PERINGATAN: mode ini mengganti kode setup dan secret token meja ->
  QR meja lama hangus (cetak ulang dari kasir). Data D1 (menu/meja/
  pesanan/PIN) tidak hilang, tetapi jangan dipakai untuk update biasa.
"""
import hashlib, hmac, base64, json, secrets, subprocess, os, sys

BASE = os.path.expanduser("~/workspace/joindcoffee/server")
WORKER = open(os.path.join(BASE, "worker.js")).read()
UPDATE_ONLY = "--update-only" in sys.argv[1:]

if UPDATE_ONLY:
    code = """
async () => {
  const out = { mode: "update-only" };
  const list = await cloudflare.request({method:"GET",
    path:`/accounts/${accountId}/d1/database`, query:{per_page:100}});
  const db = (list.result || []).find(d => d.name === "joindcoffee");
  if (!db) throw new Error("D1 joindcoffee tidak ditemukan; update-only dibatalkan.");
  out.d1Id = db.uuid;
  const bindingNames = async () => {
    const r = await cloudflare.request({method:"GET",
      path:`/accounts/${accountId}/workers/scripts/joindcoffee/bindings`});
    return (r.result || []).map(b => b.type + ":" + b.name).sort();
  };
  const snapshot = async () => {
    const q = async (sql) => {
      const r = await cloudflare.request({method:"POST",
        path:`/accounts/${accountId}/d1/database/${db.uuid}/query`, body:{sql}});
      const first = Array.isArray(r.result) ? r.result[0] : r.result;
      return (first && first.results) || [];
    };
    return {
      tables: await q("SELECT number, token_version, active FROM cafe_tables ORDER BY number"),
      orders: (await q("SELECT COUNT(*) AS c FROM orders"))[0],
      pinSet: (await q("SELECT k FROM settings WHERE k='pin_hash'")).length > 0,
    };
  };
  out.bindingsBefore = await bindingNames();
  for (const need of ["secret_text:SETUP_CODE_HASH", "secret_text:TABLE_SECRET", "d1:DB"])
    if (!out.bindingsBefore.includes(need))
      throw new Error("Binding " + need + " tidak ada; update-only dibatalkan.");
  out.before = await snapshot();
  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2026-12-01",
    bindings: [{type:"d1", name:"DB", database_id: db.uuid}],
    keep_bindings: ["secret_text"]
  };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], {type:"application/json"}));
  form.append("worker.js", new Blob([__WC__], {type:"application/javascript+module"}), "worker.js");
  const up = await cloudflare.request({method:"PUT",
    path:`/accounts/${accountId}/workers/scripts/joindcoffee`, body:form});
  out.upload = {id: up.result && up.result.id, etag: up.result && up.result.etag};
  out.bindingsAfter = await bindingNames();
  out.after = await snapshot();
  return out;
}
""".replace("__WC__", json.dumps(WORKER))
    r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json",
                        json.dumps({"code": code})],
                       capture_output=True, text=True, timeout=900)
    print(r.stdout[-4000:])
    if r.returncode != 0:
        print(r.stderr[-1500:], file=sys.stderr)
        print("UPDATE-ONLY GAGAL — cek keadaan Worker sebelum mencoba lagi.")
        sys.exit(1)
    print("UPDATE-ONLY OK: kode Worker ter-update, secret/PIN/token meja dipertahankan.")
    sys.exit(0)

ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
setup_code = "JDC-" + "-".join(
    "".join(secrets.choice(ALPHABET) for _ in range(4)) for _ in range(2))
setup_hash = hashlib.sha256(setup_code.encode()).hexdigest()
table_secret = secrets.token_hex(32)


def table_token(table_id, version=1):
    sig = hmac.new(table_secret.encode(), f"meja:{table_id}:{version}".encode(),
                   hashlib.sha256).digest()
    return base64.urlsafe_b64encode(sig).decode().rstrip("=")[:22]


code = """
async () => {
  const out = {};
  const list = await cloudflare.request({method:"GET",
    path:`/accounts/${accountId}/d1/database`, query:{per_page:100}});
  let db = (list.result || []).find(d => d.name === "joindcoffee");
  if (!db) {
    const created = await cloudflare.request({method:"POST",
      path:`/accounts/${accountId}/d1/database`, body:{name:"joindcoffee"}});
    db = created.result;
    out.d1Created = true;
  } else out.d1Created = false;
  out.d1Id = db.uuid;
  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2026-12-01",
    bindings: [
      {type:"d1", name:"DB", database_id: db.uuid},
      {type:"secret_text", name:"SETUP_CODE_HASH", text: __SH__},
      {type:"secret_text", name:"TABLE_SECRET", text: __TS__}
    ]
  };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], {type:"application/json"}));
  form.append("worker.js", new Blob([__WC__], {type:"application/javascript+module"}), "worker.js");
  const up = await cloudflare.request({method:"PUT",
    path:`/accounts/${accountId}/workers/scripts/joindcoffee`, body:form});
  out.upload = {id: up.result && up.result.id, etag: up.result && up.result.etag};
  const sub = await cloudflare.request({method:"GET",
    path:`/accounts/${accountId}/workers/subdomain`});
  out.subdomain = sub.result && sub.result.subdomain;
  // pastikan route workers.dev aktif untuk script ini
  try {
    const routes = await cloudflare.request({method:"GET",
      path:`/accounts/${accountId}/workers/scripts/joindcoffee/subdomain`});
    out.workersDev = routes.result;
    if (!routes.result || !routes.result.enabled) {
      const en = await cloudflare.request({method:"POST",
        path:`/accounts/${accountId}/workers/scripts/joindcoffee/subdomain`,
        body:{enabled:true}});
      out.workersDevEnabled = en.result;
    }
  } catch (e) { out.workersDevError = String(e && e.message || e); }
  return out;
}
""".replace("__WC__", json.dumps(WORKER)) \
   .replace("__SH__", json.dumps(setup_hash)) \
   .replace("__TS__", json.dumps(table_secret))

r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json",
                    json.dumps({"code": code})],
                   capture_output=True, text=True, timeout=900)
print(r.stdout[-3000:])
if r.returncode != 0:
    print(r.stderr[-1500:], file=sys.stderr)
    print("DEPLOY GAGAL — kode setup di bawah TIDAK berlaku.")
    sys.exit(1)
print("SETUP_CODE_ONCE:", setup_code)
print("MEJA1_TOKEN_FOR_E2E_TEST_ONLY:", table_token(1))
