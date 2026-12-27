# TikKreasi

Buka TikTok mode mobile dari desktop: jendela sempit ukuran HP (390/430/500 px)
untuk FYP, Following, Explore, LIVE, pencarian, upload, dan profil, plus player
resmi TikTok untuk link video satuan.

Live: https://kreasiapps.github.io/TikKreasi/

## Cara pakai

- **Buka FYP Mode HP** membuka TikTok di jendela popup selebar HP.
- Kolom isian menerima `@username`, `#hashtag`, kata kunci pencarian, atau link
  video TikTok lengkap (`tiktok.com/@user/video/...`).
- **Putar di Sini** memakai player resmi `tiktok.com/player/v1/<id>`.
- Favorit tersimpan di `localStorage` browser (`TIKKREASI_FAVORITES_V1`),
  lebar jendela di `TIKKREASI_WIDTH`, tema berbagi kunci `kreasiapps-theme`
  dengan aplikasi Kreasi Apps lain.

## Batasan

Halaman utama TikTok menolak ditanam di iframe situs lain dan web biasa tidak
bisa mengganti User-Agent, jadi mode HP di sini adalah tampilan web TikTok yang
responsif dalam jendela sempit — bukan aplikasi TikTok. Login tetap di TikTok.
Link pendek `vm.tiktok.com`/`vt.tiktok.com` bisa dibuka mode HP, tetapi tidak
bisa diputar di sini karena ID videonya tidak ada di link.

Bukan aplikasi resmi TikTok.
