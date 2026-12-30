#!/usr/bin/env python3
"""Deploy server kasir Join D' Coffee ke Cloudflare Worker + D1.

- Membuat D1 `joindcoffee` bila belum ada (memakai yang lama bila sudah ada).
- Generate kode setup sekali pakai + secret token meja; hanya hash kode setup
  dan secret token yang masuk binding Worker. Kode setup dicetak SEKALI di
  stdout untuk disampaikan ke pemilik, tidak ditulis ke file mana pun.
- PERINGATAN: menjalankan deploy ini lagi mengganti kode setup dan secret
  token meja -> QR meja lama hangus (cetak ulang dari kasir) dan kode setup
  lama tidak berlaku. Data D1 (menu/meja/pesanan/PIN) tidak hilang.
"""
import hashlib, hmac, base64, json, secrets, subprocess, os, sys

BASE = os.path.expanduser("~/workspace/joindcoffee/server")
WORKER = open(os.path.join(BASE, "worker.js")).read()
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
