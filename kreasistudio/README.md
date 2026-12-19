# Kreasi Studio v.2

Satu studio untuk empat kreasi — alur bikin lagu dalam satu pintu: **Lirik → Cover (style) → Narasi/Visual**. Versi 2 (19 Des 2026) menyinkronkan semua modul ke versi live terbaru dan menambah Cover Kreasi (LirikCover) sebagai modul keempat. Tampilan awal adalah **menu utama** untuk memilih:

| Menu | Isi | Folder |
| --- | --- | --- |
| **Lirik Kreasi** | Studio komposisi musik AI — lirik & struktur lagu dengan chord (Gemini / Ollama / OpenRouter) | `lirik/` |
| **Cover Kreasi** | Prompt Style Generator per artis/band untuk Suno — 354 artis, format Singkat/Lengkap, tema Natal, Writing Style anti-klise (tanpa API key, tidak mengurangi trial) | `cover/` |
| **Narasi Kreasi** | Generator prompt narasi & aransemen musik latar untuk Suno (Gemini AI / Ollama lokal) | `narasi/` |
| **Visual Kreasi** | JoiVis Audio Visualizer Studio — video visualizer, teks, karaoke LRC, SFX, render MP4/WebM | `visual/` |

## Cara menjalankan

Cara yang disarankan — jalankan server lokal dari folder ini, lalu buka `http://localhost:8000`:

```bash
cd KreasiStudio
python3 -m http.server 8000
```

Membuka `index.html` langsung dari file (`file://`) juga berfungsi, tetapi sebagian browser membatasi `localStorage` dan unduhan berkas di dalam iframe `file://`. Server lokal menghindari batasan itu dan membuat semua modul berbagi asal yang sama.

Tautan langsung ke modul juga bisa:

- `http://localhost:8000/#lirik`
- `http://localhost:8000/#cover`
- `http://localhost:8000/#narasi`
- `http://localhost:8000/#visual`

## Struktur

```
KreasiStudio/
├── index.html          # Kreasi Studio v.2 — menu utama + shell navigasi
├── lirik/
│   └── index.html      # Lirik Kreasi (salinan LirikKreasi live, default Gemini Helium)
├── cover/
│   ├── index.html      # Cover Kreasi (salinan LirikCover live)
│   ├── style.css
│   ├── app.js
│   └── data.js         # katalog 354 artis
├── narasi/
│   └── index.html      # Narasi Kreasi (salinan NarasiKreasi live)
├── visual/
│   └── index.html      # Visual Kreasi (salinan VisualKreasi live: UI PC lebar, Guide, tap-sync/karaoke)
└── README.md
```

## Kenapa bukan satu file HTML gabungan?

Aplikasi aslinya adalah file HTML mandiri (Cover Kreasi: HTML+CSS+JS), tetapi kelas CSS (`.btn`, `.modal`, `.tabs`, `.toast`, …) dan fungsi/variabel JavaScript global di dalamnya saling bertabrakan. Menggabungkannya menjadi satu dokumen berisiko merusak ketiga aplikasi. Karena itu:

- `index.html` di root adalah shell Kreasi Studio: header navigasi, menu pemilihan studio, donasi, tema, dan panel Pengaturan AI terpusat.
- Setiap modul adalah salinan file aslinya dengan pengecualian berikut — semuanya hanya ada di aplikasi utama: **fitur donasi, panel pengaturan AI & UI di dalam modul dihapus, brand modul di header dihapus, Panduan dihapus, dan LOG dihapus**. Modul meneruskan error-nya ke Log aplikasi utama lewat `postMessage`. Selebihnya kode modul tidak diubah, dan modul dimuat di dalam iframe pada foldernya masing-masing.
- Modul dimuat secara malas (*lazy*) — hanya saat pertama kali dibuka. Setelah itu tetap hidup di balik layar, jadi berpindah antarstudio tidak menghilangkan pekerjaan di modul lain (misalnya audio Visual Kreasi tetap diputar saat kamu membuka Lirik Kreasi).
- Navigasi memakai hash (`#lirik`, `#cover`, `#narasi`, `#visual`, `#menu`) sehingga tombol Back/Forward browser berfungsi normal.

## Catatan

- **Pengaturan per modul tidak berubah.** API key, model, riwayat, dan tema tersimpan di `localStorage` dengan kunci aslinya masing-masing (`LK_THEME`, `nk_*`, `joivis_theme`). Di server lokal, kunci-kunci ini ikut terbawa per asal server.
- **Tema shell tersinkron.** Tombol bulan/matahari di header Kreasi Studio menulis tema yang sama ke keempat modul (Cover membaca `ks_theme`). Modul yang sedang tampil dimuat ulang seketika; modul yang tersembunyi dimuat ulang saat berikutnya dibuka.
- **Pengaturan AI hanya di aplikasi utama.** Tombol sliders di header shell membuka satu panel Pengaturan (Gemini API key + model, OpenRouter API key + model, Ollama URL + model, dan mesin aktif per studio) yang menulis ke kunci storage asli masing-masing modul (`GEMINI_CUSTOM_API_KEY`/`LK_*`, `nk_*`, `joivis_gemini_key`) — panel pengaturan di dalam modul disembunyikan adapter (pengaturan hanya di shell); model Gemini default shell adalah `gemini-helium`, selaras dropdown Lirik Kreasi live (Helium/Neon/Carbon/Hydrogen/3.5 Flash-Lite), dan menyimpan pengaturan menulis penanda migrasi Helium agar pilihan eksplisit dari shell tidak ditimpa migrasi modul. Menyimpan pengaturan memuat ulang modul yang sedang tampil agar langsung memakai nilai baru. Visual Kreasi tetap memakai `gemini-3.5-flash-lite` khusus untuk deteksi lirik.
- **Mode UI, Panduan, dan Log hanya di aplikasi utama.** Tombol tema di modul dihapus (tema diatur dari shell dan tersinkron seperti sebelumnya); bahasa UI Lirik Kreasi serta rasio/resolusi render Visual Kreasi diatur lewat bagian “Tampilan (UI)” di panel Pengaturan shell (bahasa ditulis ke `LK_UI_LANG`, rasio/resolusi dikirim ke Visual lewat `postMessage`). Panduan API key & instalasi Ollama dibuka dari tombol buku di header shell, dan semua error modul diteruskan ke modal Log aplikasi utama (tersimpan di `ks_logs`).
- **Donasi hanya di aplikasi utama.** Tombol hati, pop-up, dan modal donasi/QRIS di dalam ketiga modul telah dihapus — satu-satunya pintu donasi adalah kartu “Dukung Kreasi Studio” di menu utama. Tombol **Donasi Sekarang** membuka pop-up berisi info donasi (DANA 088224553181 / BNI 2027537451) dan info nominal Rp2.000, Rp5.000, Rp10.000, atau custom minimal Rp2.000. Setelah memilih nominal dan mengisi nama, tombol **Konfirmasi via WhatsApp** membuka WhatsApp ke 088224553181 dengan format: `Nama`, `Nominal`, `Masa Aktif : Selamanya`, dan `Bukti Transaksi : (Screenshot Bukti Transfer)`. File asli di folder proyek masing-masing (di luar Kreasi Studio) tidak diubah.
- **Trial pengguna umum 5x/hari.** Jatah 5 generate AI per hari dipakai bersama studio AI (Lirik: buat lagu + cari referensi gaya cover, Narasi: buat prompt, Visual: deteksi lirik AI). Cover Kreasi adalah generator prompt lokal tanpa AI, jadi tidak mengurangi jatah trial dan reset pukul 00:00 WIB. Yang dihitung hanya generate yang **berhasil** — render/unduh video Visual, menyalin, dan mengunduh hasil tidak mengurangi jatah. IP publik pengguna dideteksi lewat `ipwho.is` (fallback `api.ipify.org`), lalu hanya hash-nya (SHA-256 bila WebCrypto tersedia, fallback hash non-kriptografis) yang disimpan di `localStorage` kunci `ks_trial_v1` bersama tanggal WIB dan rincian per modul; IP mentah tidak disimpan. Perpindahan IP dalam browser yang sama tidak mereset jatah. Batasan versi frontend ini: menghapus data browser, mengganti browser/perangkat, atau memakai VPN dapat mereset hitungan, dan IP bersama (NAT/kantor) tidak bisa dibedakan antarperangkat — penegakan ketat per IP memerlukan backend pencatat. Donatur yang sudah diverifikasi aplikasi utama ke Supabase menyimpan sesi lokal `ks_member_v1` (nomor + masa berlaku), yang dibaca modul AI di `ksTrialIsMemberBypass()` untuk melewati trial. **Deteksi anti-VPN/proxy:** sebelum trial dipakai, IP pengguna diperiksa lewat `ipwho.is` (IP + organisasi/ISP) yang diteruskan ke `proxycheck.io` (flag proxy + tipe) dan `check.torproject.org` (flag Tor), dengan fallback kata kunci nama provider VPN/hosting pada teks organisasi/ISP; pengguna yang terdeteksi VPN/proxy/Tor tidak bisa memakai trial (pesan: matikan VPN, atau aktifkan akses donatur). Donatur terverifikasi dibebaskan dari deteksi ini, dan bila API deteksi tidak terjangkau pemeriksaan dilewati begitu saja (*fail-open*) agar pengguna tidak terblokir massal. Sifatnya probabilistik: VPN residensial bisa lolos, sedangkan jaringan kantor atau iCloud Private Relay bisa terkena *false-positive* — penegakan ketat memerlukan layanan intelijen IP berbayar di backend.
- **Admin pengguna & akses donatur (Supabase, opsional).** Panel **Kelola Pengguna** ada di aplikasi utama (ikon orang di header): admin masuk dengan email+password Supabase Auth dan hanya akun yang `user_id`-nya terdaftar di tabel `admin_users` yang bisa membuka panel (dilindungi Row Level Security). Di panel admin bisa menambah/memperbarui donatur (nama, nomor HP, status aktif/nonaktif, masa berlaku atau seumur hidup, catatan), mengubah status, dan menghapus donatur. Donatur mengaktifkan aksesnya dari kartu donasi (“Sudah donasi? Aktifkan akses”) dengan memasukkan nomor HP; aplikasi memeriksanya lewat RPC `member_access` dan menyimpan sesi lokal `ks_member_v1`, yang divalidasi ulang ke server setiap aplikasi utama dimuat. Penyiapan: (1) buat proyek di supabase.com, (2) jalankan isi `supabase/schema.sql` di SQL Editor, (3) buat user admin di Authentication &gt; Users lalu daftarkan UUID-nya ke `admin_users` (panduan di bawah schema.sql), (4) isi Project URL + anon key ke `supabase-config.js`. Selama `supabase-config.js` masih kosong, panel menampilkan panduan setup dan aplikasi tetap berjalan penuh dalam mode trial. Batasan yang masih berlaku: login donatur saat ini hanya nomor HP tanpa OTP, sehingga siapa pun yang mengetahui nomor donatur aktif bisa memasukkannya, dan sesi `ks_member_v1` bisa dipalsukan lewat storage browser — untuk penegakan ketat, tahap berikutnya adalah OTP/token sesi per pengguna. Anon key aman dipasang di frontend karena RLS; jangan pernah menaruh `service_role` key di browser.
- **Internet dibutuhkan hanya untuk fitur daringnya**: font web Visual Kreasi dan panggilan API AI (Gemini/Ollama/OpenRouter) — sama seperti versi aslinya.
- File modul juga tetap bisa dibuka langsung sendiri-sendiri, misalnya `lirik/index.html` atau `cover/index.html`. Di dalam Kreasi Studio, UI dobel modul (brand, pengaturan AI, donasi, panduan, log, tombol tema) disembunyikan oleh adapter v2 karena semuanya terpusat di shell; fungsi modulnya utuh.
