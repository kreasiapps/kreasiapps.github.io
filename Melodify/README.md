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
