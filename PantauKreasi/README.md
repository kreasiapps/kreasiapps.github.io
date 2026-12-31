# PantauKreasi

Agregator CCTV publik Indonesia, bagian dari Kreasi Apps.
Aplikasi satu file `index.html` + data hasil pipeline `data/cameras.json`.
Live di https://kreasiapps.github.io/PantauKreasi/ (folder `PantauKreasi/`
di repo `kreasiapps/kreasiapps.github.io`).

## Cara kerja

- `index.html` memuat `data/cameras.json` (fetch relatif) bila tersedia.
  Bila gagal — dibuka sebagai file lokal, offline, atau data belum ada —
  aplikasi memakai daftar fallback tertanam 5 kamera terverifikasi (2 tol + 3 Cimahi).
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
node scripts/build-data.mjs --probe-new-only   # probe kamera baru saja, status lama dipertahankan
```

Opsi: `--out`, `--probe-limit`, `--concurrency` (default 12),
`--per-host` (default 2), `--host-delay` ms (default 250),
`--timeout` ms (default 8000), `--skip-bpjt`, `--skip-cimahi`,
`--skip-bandung`, `--probe-new-only`.

Yang dilakukan pipeline:

1. **BPJT** `https://bpjt.pu.go.id/cctv/` — mengurai dataset JSON yang
   tertanam di HTML (82 ruas tol), normalisasi ke skema aplikasi
   `{id,nama,kota,area,lat,lng,tipe,stream,sumber,portal}`.
   Stream `.m3u8` jadi tipe `hls`, snapshot JPEG jadi `snapshot`,
   halaman player operator HTTPS jadi `embed`. Stream HTTP polos
   dibuang (mixed content tidak akan jalan di halaman HTTPS).
2. **Kota Bandung** — API Pelindung
   `https://pelindung.bandung.go.id:8443/api/cek` (nama, koordinat,
   stream HLS `:3443/video/...`) plus ATCS Dishub Kota Bandung
   (`/ajax/lokasi` → `/ajax/cctv-list` → `/ajax/cctv-info`).
   Catatan CORS: playlist Pelindung hanya mengizinkan origin
   `pelindung.bandung.go.id`, jadi hls.js dari domain Kreasi bisa
   ditolak browser walau probe menyatakan online — kartu memberi
   jalan ke portal resmi; proxy CORS adalah perbaikan tuntasnya.
3. **Kab. Bandung** — katalog tertanam di halaman
   `https://dishub.bandungkab.go.id/cctv` (nama, pengelola, koordinat,
   stream HLS `cctv.bandungkab.go.id`, CORS terbuka).
4. **Kota Cimahi** — katalog resmi Cimahi Smart City
   `https://demo-cctv.cimahikota.go.id/` (kartu per channel, player
   go2rtc di portal `https://smartcity.cimahikota.go.id/cctv`).
   Stream HLS `/rtc/api/stream.m3u8?src=N`, CORS terbuka
   (`Access-Control-Allow-Origin: *` playlist induk + turunan,
   dicek 2026-12-30) jadi diputar langsung tanpa proxy; snapshot
   resmi `/rtc/api/frame.jpeg?src=N` dipakai untuk thumbnail.
   Katalog tidak memuat koordinat.
5. **Filter non-publik** — kamera ruang sidang/pengadilan, kantin,
   mushola, ruang tunggu/dalam, lobby, kantor, dll selalu dibuang.
   Duplikat stream/id juga dibuang.
6. **Probe** — GET playlist HLS (cek `#EXTM3U`) dan snapshot (cek
   content-type gambar), konkurensi global kecil, dibatasi per host
   plus jeda antar-start, timeout per kamera. Hasilnya `status`
   (`online`/`offline`) + `last_checked` per kamera. Embed dan portal
   tidak di-probe (`unknown`) karena keberhasilan iframe tidak bisa
   dibuktikan dari server. Label "Online" dari portal sumber tidak
   dipercaya — dari sampel awal hanya sebagian yang benar-benar jalan.
7. Menulis `data/cameras.json` berisi metadata (`generated_at`,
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

Catatan: portal `smartcity.cimahikota.go.id` menolak koneksi dari
jaringan Muse (kemungkinan dibatasi IP Indonesia), tetapi katalog
+ stream `demo-cctv.cimahikota.go.id` terjangkau dan terprobe.

Bila suatu sumber gagal diambil (atau dilewati dengan `--skip-*`),
entri lama sumber itu dari `data/cameras.json` sebelumnya
dipertahankan dan dicatat sebagai `preserved` di laporan — data
tidak menyusut diam-diam.

## Status sumber (terakhir dicek 2026-12-30)

- **BPJT**: katalog berhasil diambil penuh dari lingkungan Muse
  (1.530 baris, 82 ruas). Angka akhir + hasil probe ada di
  `report` dalam `data/cameras.json`.
- **Kota Bandung (v1.1.0)**: Pelindung pulih — API `:8443/api/cek`
  mengembalikan 436 baris, 426 kamera lolos filter (287 online,
  139 offline saat probe 2026-12-30); ATCS Dishub menambah 25
  kamera (13 online). Total Kota Bandung 451. CORS Pelindung
  terbatas origin sendiri (lihat catatan pipeline di atas), jadi
  putar langsung dari situs Kreasi belum terverifikasi di perangkat.
- **Kab. Bandung (v1.1.0)**: 12 kamera Dishub Kab. Bandung dari
  katalog resmi halamannya, 11 online saat probe, CORS terbuka.
- **Kota Cimahi (v1.2.0)**: 17 kamera dari katalog resmi Cimahi
  Smart City, 16 online + 1 offline (Sangkuriang) saat probe
  2026-12-30, 15 thumbnail asli dari snapshot resmi, CORS terbuka.
  Jakarta + Yogyakarta dihapus atas permintaan Agus.
- **Total v1.2.0**: 1.826 kamera (713 online, 189 unknown,
  924 offline) — 1.346 tol, 451 Kota Bandung, 17 Kota Cimahi,
  12 Kab. Bandung.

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
4. Sumber tambahan bila terbuka: Dishub Jabar, NusantaraHub Kemenhub,
   Kab. Bandung Barat (ATCS KBB).

## Proxy CORS Kota Bandung (v1.1.1)

Uji perangkat Agus 2026-12-30: kamera Pelindung berlabel online gagal
diputar di PantauKreasi, padahal portal resminya jalan di perangkat
yang sama. Penyebab terbukti header: URL stream kita sama persis
dengan portal, tetapi playlist + segment Pelindung hanya mengirim
`Access-Control-Allow-Origin: https://pelindung.bandung.go.id`, dan
ATCS Dishub tidak mengirim header CORS — browser di
kreasiapps.github.io menolak hls.js lintas-origin. Kab. Bandung
mengirim `Access-Control-Allow-Origin: *` di playlist + segment,
jadi diputar langsung.

Perbaikan: Cloudflare Worker `pantaukreasi-proxy`
(`worker/pantaukreasi-proxy.js`, live di
`https://pantaukreasi-proxy.kreasiapp.workers.dev`) meneruskan HLS
dua host resmi Kota Bandung saja (`pelindung.bandung.go.id:3443`,
`atcs-dishub.bandung.go.id:1990`), menulis ulang URL
playlist/segment, dan menambah CORS `*`. Aplikasi mengarahkan
stream kedua host itu lewat proxy dan memberi badge
"online · via proxy". Playlist + segment lewat proxy terverifikasi
200 + ACAO `*` dari origin Kreasi; putar di perangkat Agus adalah
uji penentu berikutnya.

## Player custom (v1.1.2)

Pop-up player memakai kontrol custom khas Kreasi: indikator LIVE +
judul kamera, play/pause, mute + volume, fullscreen, auto-hide
2,5 detik saat video jalan dan muncul lagi saat mouse gerak/sentuh,
target sentuh ≥44px. Berlaku untuk HLS dan snapshot/MJPEG; embed
iframe memakai kontrol bawaannya sendiri (tidak ada tombol mati).
Tombol "Buka di portal resmi" di pop-up dihapus atas permintaan
Agus; atribusi sumber di bawah judul tetap ada, dan tautan portal
hanya tersisa di teks pesan error sebagai jalan keluar saat stream
gagal. Jalur proxy Kota Bandung terverifikasi di perangkat Agus
2026-12-30 05.05 WIB (Alun-Alun 01 Banceuy live, badge
"online · via proxy").

## Default Kota Bandung + prev/next (v1.1.3)

Filter kota bawaan pengunjung baru langsung "Kota Bandung";
pilihan manual tersimpan di localStorage `pantaukreasi-city` dan
dipakai pada kunjungan berikutnya. Pop-up player punya tombol
‹ Sebelumnya / Berikutnya › (dan panah ←/→ keyboard) yang pindah
kamera mengikuti urutan daftar filter aktif, memutar balik di ujung
daftar, stream lama dihentikan sebelum yang baru dimuat.

## Thumbnail asli (v1.1.4)

Kartu tidak lagi kotak hitam. Tidak ada sumber yang membuka
endpoint snapshot resmi (dicek 2026-12-30), jadi pipeline mengambil
satu frame dari stream HLS kamera online memakai ffmpeg
(`thumbs/<id>.jpg.b64` base64 teks karena jalur push repo hanya
menerima berkas teks; aplikasi memuatnya lazy per kartu tampil,
256px, konkurensi 8, timeout
25 dtk/kamera, kegagalan tidak menggagalkan pipeline). Hasil run
pertama: 591 dari 697 kamera online dapat gambar asli
(Kota Bandung 287, Jalan Tol 295, Kab. Bandung 9), total gambar ±2,8 MB.
Kamera tanpa thumbnail memakai gradasi oranye Kreasi + ikon/nama
kota. Thumbnail bersifat statis: diperbarui tiap pipeline jalan
(workflow 6 jam), bukan tayangan live. File workflow manual
menyertakan langkah memastikan ffmpeg + commit folder thumbs.

## Peta terlipat + titik status (v1.1.5)

Peta titik default terlipat (tombol "Peta ▸/▾", pilihan tersimpan
`pantaukreasi-map`; tombol Peta di navigasi bawah membuka lipatan).
Indikator status kamera jadi titik: hijau online, merah offline,
kuning belum diketahui — tooltip/aria-label menyebut statusnya
(termasuk "via proxy"), badge LIVE tetap.

## Frame pop-up tipis (v1.1.6)

Pop-up player: padding dipangkas (desktop sisa frame 12px,
HP 8px), lebar maks 1100px/97vw, video hampir memenuhi pop-up
di tema terang/gelap tanpa overflow.

## Hapus section portal (v1.1.7)

Section "Portal resmi sumber" (8 kartu portal + tombol "Buka portal
resmi") dihapus total atas permintaan Agus, termasuk markup, data
`PORTALS`, fungsi render, dan CSS-nya. Atribusi sumber per kartu
kamera tetap ada.

## Ganti Jakarta/Yogyakarta dengan Cimahi (v1.2.0)

Atas permintaan Agus, Jakarta (JakCCTV) dan Yogyakarta dihapus
total dari pipeline, data, fallback tertanam, dan chip filter.
Penggantinya Kota Cimahi: 17 kamera HLS resmi Cimahi Smart City
(16 online, 1 offline saat probe), CORS terbuka sehingga tidak
perlu proxy, thumbnail dari snapshot resmi `frame.jpeg`.
Chip kota: Semua / Kota Bandung / Kab. Bandung / Kota Cimahi /
Jalan Tol, default tetap Kota Bandung. Thumbnail lama yang masih
ada kini dipakai ulang pipeline (tidak ambil ulang ratusan frame).

## Pangkas UI (v1.2.1)

Atas permintaan Agus, lima pemangkasan: section hero + chip
statistik dihapus total; pemilih kota chip diganti dropdown
`<select>` (default tetap Kota Bandung, pilihan manual tersimpan);
peta titik dihapus total (markup, toggle, CSS, JS — data lat/lng
pipeline tetap); info sumber di kartu dan baris atribusi sumber di
pop-up player dihapus (field sumber di data tetap); bottom navbar
mobile dihapus total — Dinding/Donasi/tema tetap di header.
