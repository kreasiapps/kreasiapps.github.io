# PantauKreasi

Agregator CCTV publik Indonesia, bagian dari Kreasi Apps.
Aplikasi satu file `index.html` + data hasil pipeline `data/cameras.json`.
Live di https://kreasiapps.github.io/PantauKreasi/ (folder `PantauKreasi/`
di repo `kreasiapps/kreasiapps.github.io`).

## Cara kerja

- `index.html` memuat `data/cameras.json` (fetch relatif) bila tersedia.
  Bila gagal — dibuka sebagai file lokal, offline, atau data belum ada —
  aplikasi memakai daftar fallback tertanam 11 kamera terverifikasi.
- Kartu dirender bertahap 60 per halaman ("Tampilkan lagi") supaya HP
  tidak berat walau datanya ribuan. Pencarian, filter kota, peta titik,
  dinding pantau maks 4 kamera, dan favorit tetap jalan.
- Status `online`/`offline` + waktu terakhir dicek berasal dari probe
  pipeline. Kamera offline tetap tampil berlabel dan bisa dicoba;
  hasil putar di perangkat pengguna menimpa label probe.
- Tema terang/gelap kunci bersama `kreasiapps-theme`, donasi QRIS
  MOCHVPN + DANA (sama dengan aplikasi Kreasi lain).

## Pipeline data

`scripts/build-data.mjs` — Node >= 18, hanya stdlib, tanpa `npm install`.

```sh
node scripts/build-data.mjs              # ambil katalog + probe + tulis data/cameras.json
node scripts/build-data.mjs --no-probe   # katalog saja, status unknown
node scripts/build-data.mjs --probe-limit 300 --concurrency 8
```

Opsi: `--out`, `--probe-limit`, `--concurrency` (default 12),
`--per-host` (default 2), `--host-delay` ms (default 250),
`--timeout` ms (default 8000), `--skip-bpjt`, `--skip-jakcctv`.

Yang dilakukan pipeline:

1. **BPJT** `https://bpjt.pu.go.id/cctv/` — mengurai dataset JSON yang
   tertanam di HTML (82 ruas tol), normalisasi ke skema aplikasi
   `{id,nama,kota,area,lat,lng,tipe,stream,sumber,portal}`.
   Stream `.m3u8` jadi tipe `hls`, snapshot JPEG jadi `snapshot`,
   halaman player operator HTTPS jadi `embed`. Stream HTTP polos
   dibuang (mixed content tidak akan jalan di halaman HTTPS).
2. **JakCCTV** `https://jakcctv.jakarta.go.id/publik/data?q=&page=N` —
   mengambil URL embed BaliTower dari katalog publik. Bila katalog
   tidak terjangkau dari mesin pipeline (mis. dibatasi IP Indonesia),
   dipakai fallback 5 kamera Jakarta yang sudah terverifikasi jalan
   di perangkat Agus.
3. **Entri statis terverifikasi** — 4 kamera Yogyakarta sebagai tautan
   portal (portal resminya tidak membuka URL stream).
4. **Filter non-publik** — kamera ruang sidang/pengadilan, kantin,
   mushola, ruang tunggu/dalam, lobby, kantor, dll selalu dibuang.
   Duplikat stream/id juga dibuang.
5. **Probe** — GET playlist HLS (cek `#EXTM3U`) dan snapshot (cek
   content-type gambar), konkurensi global kecil, dibatasi per host
   plus jeda antar-start, timeout per kamera. Hasilnya `status`
   (`online`/`offline`) + `last_checked` per kamera. Embed dan portal
   tidak di-probe (`unknown`) karena keberhasilan iframe tidak bisa
   dibuktikan dari server. Label "Online" dari portal sumber tidak
   dipercaya — dari sampel awal hanya sebagian yang benar-benar jalan.
6. Menulis `data/cameras.json` berisi metadata (`generated_at`,
   laporan per sumber, yang dibuang + alasannya, hasil probe) dan
   daftar `cameras` terurut online → unknown → offline.

### GitHub Actions

Pipeline dirancang jalan terjadwal di Actions, contoh:

```yaml
name: Perbarui data kamera
on:
  schedule:
    - cron: '17 */6 * * *'   # tiap 6 jam
  workflow_dispatch:
permissions:
  contents: write
jobs:
  build-data:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: node scripts/build-data.mjs
      - name: Commit bila data berubah
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add data/cameras.json
          git diff --cached --quiet || git commit -m "data: perbarui katalog kamera"
          git push
```

Catatan: dari runner Actions (IP luar Indonesia) katalog JakCCTV dan
embed BaliTower mungkin tidak terjangkau; pipeline otomatis memakai
fallback terverifikasi untuk Jakarta, dan status embed memang tidak
di-probe. Probe HLS tol tetap jalan dari mana pun.

## Status sumber (terakhir dicek 2026-12-29)

- **BPJT**: katalog berhasil diambil penuh dari lingkungan Muse
  (1.530 baris, 82 ruas). Angka akhir + hasil probe ada di
  `report` dalam `data/cameras.json`.
- **JakCCTV**: 52 kamera publik; katalog dan port embed BaliTower
  7028 menolak koneksi dari jaringan Muse (kemungkinan dibatasi IP
  Indonesia) — terkonfirmasi jalan live di Chrome Mint Agus
  2026-12-29 16.52 WIB (Thamrin C09, Gatot Subroto C13). Pipeline
  memakai fallback 5 kamera sampai katalog bisa diambil dari mesin
  ber-IP Indonesia.
- **Yogyakarta** `cctv.jogjakota.go.id`: ~152 kamera, player MSE,
  URL stream tidak terekspos — tautan portal saja.
- **Bandung Pelindung**: API `:8443/api/cek` dan HLS
  `:3443/video/{DAHUA|HIKSVISION}/{kode}.m3u8` sedang down
  (portal menampilkan "Error: Failed to fetch"). Belum dimasukkan;
  bila pulih, tambahkan sebagai sumber baru di pipeline dengan
  filter non-publik yang sama.

## Prinsip

Hanya stream yang dipublikasikan pengelolanya untuk publik, selalu
dengan tautan sumber, tanpa rekaman, dan siap menurunkan kamera atas
permintaan pengelola. Jangan ambil kamera bocor/default password/
ruang dalam. Probe dibatasi per host supaya tidak membanjiri server
operator mana pun.

## Langkah berikutnya

1. Pastikan workflow terjadwal `.github/workflows/pantaukreasi-data.yml`
   di repo homepage berjalan (cek tab Actions sesudah push pertama).
2. Kartu katalog Kreasi Apps.
3. Proxy CORS Cloudflare Worker (whitelist host sumber) untuk host
   HLS yang menolak diputar dari origin lain.
4. Sumber tambahan bila pulih/terbuka: Bandung Pelindung, Dishub
   Jabar, NusantaraHub Kemenhub.
