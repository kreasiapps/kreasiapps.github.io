# KartunKreasi

Web app satu HTML mandiri (tanpa CDN) untuk mengubah foto menjadi ilustrasi
kartun memakai Gemini API key milik pengguna sendiri.

- 6 gaya: Kartun 3D, Anime, Ilustrasi Buku Anak, Komik, Cat Air, Stiker
- Upload klik / seret-letakkan / tempel clipboard / kamera; foto dikecilkan
  maks 1536px sebelum dikirim
- Slider kemiripan wajah, perintah tambahan, rasio aspek
- Model gambar Gemini Nano Banana (2.1 default, 2 Lite, Pro) — model gambar
  Gemini API tidak punya tier gratis, billing perlu aktif
- API key berbagi `localStorage` `GEMINI_CUSTOM_API_KEY` dengan aplikasi
  Kreasi lain di origin yang sama; key hanya tersimpan di browser pengguna
- Slider sebelum–sesudah, unduh PNG, edit hasil lagi, riwayat lokal
  IndexedDB maks 12 hasil

Live: https://kreasiapps.github.io/KartunKreasi/

Kreasi Apps · ApahUdi © 2026
