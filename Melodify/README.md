# Melodify

Pemutar musik bebas iklan & karaoke (YouTube embed), disalin dari
`budijoi/budijoi.github.io` folder `melodify/` pada 28 Desember 2026.

Live: https://kreasiapps.github.io/Melodify/

Perbaikan saat penyalinan:

- ID YouTube lagu Indonesia di katalog diganti ID resmi terverifikasi
  (sebelumnya beberapa ID karangan/salah lagu, sehingga lagu Indonesia
  gagal diputar lalu otomatis skip).
- Pencarian, pencarian sumber alternatif, dan lagu ber-ID placeholder
  kini jalan client-side lewat layanan publik Piped/Invidious
  (pola KaraokeKreasi), dengan katalog lokal sebagai cadangan.
  Sebelumnya semuanya memanggil `/api/*` milik `server.py` yang tidak
  pernah jalan di GitHub Pages, jadi pencarian selalu kosong.
- Lirik diambil langsung dari lrclib.net di hosting statis.
- `server.py` tetap disertakan untuk jalan lokal
  (`python3 server.py`, http://localhost:8080, butuh `yt-dlp`);
  endpoint `/api/*` hanya dipakai saat hostname localhost.

- Iklan embed: dicoba audio langsung tanpa embed lewat Piped/Invidious
  (bebas iklan bila tembus; instance publik sering diblokir YouTube,
  jadi best-effort dengan jeda 10 menit bila semua endpoint gagal).
  Cadangannya embed YouTube dengan iklan dibisukan otomatis dan
  player kecil ditampilkan agar tombol Skip Ad bisa diklik manual.

- UI fresh 28 Desember 2026: aurora glass, kartu melayang, player bar
  berpendar; fungsi dan ID elemen tidak berubah.
- PWA: `manifest.webmanifest` + `sw.js` (shell network-first, audio/API
  tidak di-cache) + ikon 192/512; tombol Install App muncul bila browser
  menawarkan instalasi.

- Lirik karaoke ala richmusic (28 Desember 2026): pencarian berlapis
  LRCLIB exact (judul dibersihkan) -> LRCLIB fuzzy (durasi terdekat)
  -> lyrics.ovh; tampilan baris besar tebal, aktif putih berpendar,
  latar cover blur, auto-scroll sepertiga atas, klik baris melompat.
  Ranking pencarian mengutamakan versi audio resmi / Topic agar
  jarang kena iklan dan durasinya pas untuk sinkron lirik.

- Jalur lagu katalog YouTube Music (28 Desember 2026 sore, ala
  richmusic): pencarian memakai filter music_songs Piped dan setiap
  lagu ditukar dulu ke versi audio YT Music-nya (di-cache di
  localStorage melodify_music_ids) agar jarang kena iklan; gagal
  tukar turun ke jalur lama.
