# Join D' Coffee — Order dari Meja ☕

Web order kedai kopi: pengunjung scan QR di meja, pilih menu, pesan;
pesanan masuk ke halaman kasir terpisah.

## Alamat

- **Pemesan:** https://kreasiapps.github.io/JoinDCoffee/?meja=1&t=TOKEN
  (link lengkap per meja ada di QR; di halaman pemesan hanya ada
  **Menu** dan **Pesanan Saya**, tanpa akses kasir)
- **Kasir:** https://kreasiapps.github.io/JoinDCoffee/kasir.html
  (masuk pakai PIN kasir, PIN dicek di server)
- **Server:** https://joindcoffee.kreasiapp.workers.dev
  (Cloudflare Worker + D1 `joindcoffee`)

## Cara pakai

1. Buka halaman kasir. Pertama kali: masukkan **kode setup sekali pakai**
   dari Kang Mus, lalu buat PIN kasir (6–12 angka). Kode setup hangus
   sesudah dipakai.
2. Tab **Meja & QR** → **Cetak Semua QR**, tempel kartu QR di tiap meja
   (contoh awal Meja 1–4).
3. Pengunjung scan QR → menu meja itu terbuka → pesan → status bisa
   dipantau di **Pesanan Saya**. Bayar di kasir.
4. Kasir menerima pesanan (nyalakan bunyi notifikasi), mengubah status
   Baru → Dibuat → Siap → Selesai, menandai lunas Tunai/QRIS/Transfer,
   melihat rekap hari ini, mengelola menu dan meja.

## Keamanan

- QR tiap meja berisi token rahasia per meja (turunan HMAC dari secret
  server), jadi orang luar tidak bisa kirim pesanan palsu. Token bisa
  dirotasi dari kasir; QR lama langsung hangus.
- QR dibuat lokal di browser kasir (qrcodejs MIT disematkan), token meja
  tidak dikirim ke layanan QR pihak ketiga.
- Harga dan total dihitung ulang server dari menu D1.
- PIN kasir tersimpan sebagai hash PBKDF2 ber-salt di server; sesi kasir
  token acak ber-hash dengan kedaluwarsa 12 jam; 5× PIN salah terkunci
  5 menit. Rate-limit pesanan per meja/IP.

## Struktur

- `index.html` — halaman pemesan (Menu + Pesanan Saya saja)
- `kasir.html` — halaman kasir (pesanan, menu, meja & QR, pengaturan)
- `server/worker.js` — API Cloudflare Worker + D1
- `server/deploy.py` — deploy Worker + D1 lewat konektor Cloudflare.
  **Hati-hati:** deploy ulang mengganti kode setup dan secret token meja,
  jadi QR lama hangus dan harus cetak ulang. Data D1 tidak hilang.

Menu contoh: Espresso 18rb, Espresso Double Shot 20rb, Cappuccino
Hot/Ice 16rb, Roti Bakar Plain 5rb, Roti Bakar Rasa 8rb
(Strawberry/Choco/Cheese/Matcha/Red Velvet), Mie Rebus 5rb, Mie Goreng 7rb.
Menu dan meja bisa diubah dari halaman kasir.
