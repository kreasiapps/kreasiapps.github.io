# Prompt Style Generator 🎸

Aplikasi web statis untuk men-generate **prompt style musik** berdasarkan artis/band yang dipilih —
dari **Indonesia** dan **dunia**. Setiap prompt berisi:

1. **Jenis & gaya alat musik** — instrumen yang khas dari gaya artis tersebut
2. **Jenis & gaya vokalis** — karakter suara, teknik, dan cara bernyanyi
3. **Chord dasar** — progresi chord dasar yang umum digunakan sesuai gaya artis tersebut
4. **Jenis & gaya mastering audio** — preset mastering (modern, vintage analog, lo-fi tape, loud metal/rock, dance/club, cinematic, audiophile, raw live) lengkap dengan target LUFS

Prompt yang dihasilkan bisa **disalin** ke clipboard dan **di-export** ke file `.txt`.

## Cara menjalankan

Tidak perlu instalasi / build. Cukup buka `index.html` di browser, atau jalankan server lokal:

```bash
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

## Fitur

- **354 artis/band**: 80 dari Indonesia (Slank, Dewa 19, NOAH, Sheila On 7, Iwan Fals, Denny Caknan, NIKI, Rich Brian, Raim Laode, JKT48, No Na, Burgerkill, Bernadya, Nadin Amizah, Sal Priadi, .Feast, Diskoria, Nike Ardilla, Yura Yunita, Tiara Andini, Lyodra, Salma Salsabil, Bunga Citra Lestari, Titiek Puspa, Vina Panduwinata, Ruth Sahanaya, Titi DJ, Krisdayanti, Nicky Astria, Danilla, Feby Putri, Idgitaf, Raissa Anggiani, Kerispatih, J-Rocks, Flanella, Ada Band, Tipe-X, Shaggydog, Jun Fan Gung Foo, Sentimental Moods, High Time Rebellion, Dirty Glass, dll.) dan 274 dari dunia — termasuk ikon Natal Wham!, Pentatonix, Trans-Siberian Orchestra, José Feliciano, Brenda Lee, Andy Williams, Bing Crosby, Dean Martin, dan Band Aid, serta Silbermond dari Jerman dan Sienna Spiro dari Inggris — termasuk Jepang (YOASOBI, Ado, King Gnu, RADWIMPS, BAND-MAID, AKB48, Tokyo Ska Paradise Orchestra), pionir City Pop Jepang (Tatsuro Yamashita, Mariya Takeuchi, Miki Matsubara, Anri, Taeko Ohnuki, Junko Ohashi, Kingo Hamada, Tomoko Aran, Junko Yagami, Minako Yoshida), Thailand (Bodyslam, MILLI, 4EVE, BUS), Korea (BTS, BLACKPINK, IU, SEVENTEEN, NewJeans, aespa, DAY6, BIGBANG, BABYMONSTER), Eropa (ABBA, John Lennon, Blur, Måneskin, Rammstein, The Specials, Madness, The Selecter, The English Beat, Bad Manners), Amerika (Frank Sinatra, Madonna, Whitney Houston, Tupac, Elvis Presley, Bob Dylan, Evanescence, Sublime, No Doubt, Reel Big Fish, The Mighty Mighty Bosstones, Less Than Jake, Streetlight Manifesto, Goldfinger), Brasil (Tom Jobim, Astrud Gilberto), serta tambahan artis terlaris dunia seperti The Rolling Stones, Bee Gees, Eagles, Elton John, Mariah Carey, Aerosmith, Barbra Streisand, Phil Collins, Bon Jovi, Def Leppard, dan Deftones — plus artis berciri khas kuat seperti Tame Impala, Lana Del Rey, Frank Ocean, Rosalía, BABYMETAL, Hozier, Khruangbin, Cigarettes After Sex, GHOST, dan AURORA, serta legenda ska/2 Tone seperti The Skatalites, Prince Buster, Desmond Dekker, dan Los Fabulosos Cadillacs
- **Pencarian artis**: kotak cari di panel artis untuk mencari berdasarkan nama artis/band, genre, kota, atau negara (tidak peka huruf besar/kecil maupun diakritik, mis. `maneskin` menemukan Måneskin)
- **Filter lengkap**: kategori (Pop, City Pop, Rock, Metal & Punk, Hip Hop & R&B, Dangdut & Koplo, Jazz & Soul, K-Pop, Reggae & Ska, Latin, Skor Film & Klasik, dll.), negara asal (diisi otomatis dari data, dengan jumlah artis per negara), era mulai, dan urutan tampil — kartu artis juga menampilkan bendera negara asal
- **Foto artis/band**: avatar tiap artis menampilkan foto asli dari Deezer CDN (`window.ARTIST_IMAGES` di `data.js`, ±250px); bila foto tidak tersedia/gagal dimuat, otomatis kembali ke inisial dengan warna bendera negara asal
- **Tema terang/gelap**: tombol di header menerapkan class `dark` pada `<html>`, tersimpan di `localStorage`. Saat ini tema Menyambut Tahun Baru 2027 aktif sehingga halaman selalu dimuat dalam suasana malam (tombol tema tetap bisa mengganti terang/gelap selama sesi)
- **Tema Menyambut Tahun Baru 2027**: latar malam indigo dengan glow violet/cyan/emas, untaian lampu, kembang api berdenyut dan siluet skyline kota di hero, badge "🎆 Menyambut Tahun Baru 2027", hitung mundur langsung menuju 1 Januari 2027 (waktu lokal pengunjung; sesudahnya berubah jadi ucapan Selamat Tahun Baru 2027), serta animasi kilau perayaan berwarna turun perlahan (14–26 detik per butir, 68 butir desktop / 40 butir mobile). Mode terang berupa fajar champagne-lavender. Animasi otomatis dimatikan saat `prefers-reduced-motion`
- **Rekomendasi artis & prompt Tahun Baru 2027**: panel khusus berisi 21 artis/band katalog lagu pergantian tahun & Natal (Mariah Carey, Michael Bublé, Ariana Grande, Taylor Swift, Celine Dion, Coldplay, Nat King Cole, Frank Sinatra, Elvis Presley, John Lennon, The Jackson 5, ABBA, Wham!, Pentatonix, Trans-Siberian Orchestra, José Feliciano, Brenda Lee, Andy Williams, Bing Crosby, Dean Martin, Band Aid) dengan tombol *Pilih artis* yang langsung memilih artis di katalog, plus 6 prompt orisinal siap salin (3 Tahun Baru ditampilkan lebih dulu, lalu 3 Natal) dan tautan cepat dari hero
- **Bahasa aplikasi (ID / EN)**: pilihan ikon bendera 🇮🇩 / 🇬🇧 di header untuk mengganti seluruh antarmuka (label, opsi, tombol, toast, hasil export) antara Bahasa Indonesia dan English; pilihan tersimpan di `localStorage` (`prompt-lang`)
- **Layout simple modern & mobile-friendly**: mobile-first satu kolom dengan bottom navbar (Artis/Prompt/Acak/Tema) di layar kecil, daftar artis 2 kolom berbentuk kartu lembut membulat dengan pilihan filter alfabet A–Z di atas daftar (avatar bercincin emas, bendera, genre, era; kartu terpilih menyala emas-merah), target sentuh minimal 44px. Di desktop ≥1024px katalog dan panel prompt tampil berdampingan dengan panel prompt sticky
- **Panel detail artis**: genre, era aktif, dan deskripsi singkat artis terpilih; rincian alat musik/vokal/chord dasar/mastering tersedia pada hasil export `.txt`
- **Blend dua artis**: padukan gaya artis utama dengan pengaruh sekunder artis lain
- **3 format prompt**:
  - *Singkat EN* — satu paragraf ringkas Bahasa Inggris untuk kolom Style di Suno/Udio, dipadatkan otomatis agar tidak melewati 500 karakter (info terpenting di depan: genre → mood → tempo → instrumen → vokal → tema perayaan → chord → mastering; kata berulang dibuang dan pengaruh blend diringkas), diikuti blok Writing Style sebagai paragraf terpisah bila aktif
  - *Lengkap EN* — prompt detail terstruktur Bahasa Inggris, terbagi per bagian (Instruments, Vocals, Basic Chords, Tempo & Mood, Christmas Theme Addition, Audio Mastering, Signature, Avoid, Writing Style); nama negara, era, dan tag umum diterjemahkan ke Bahasa Inggris
  - *Lengkap ID* — prompt detail terstruktur Bahasa Indonesia dengan pembagian bagian yang sama
- **Opsi vokal**: sesuai artis, Bahasa Indonesia, Bahasa Inggris, atau instrumental murni
- **Gender penyanyi**: sesuai artis, wanita, pria, duet pria–wanita, atau grup campuran (wanita/pria menimpa gender artis beserta jenis suaranya bila berlawanan)
- **Tempo**: selalu satu angka BPM — titik tengah rentang BPM artis (mis. ABBA 100–130 menjadi 115 BPM) agar hasil Suno lebih fokus, atau kategori absolut Lambat (80), Sedang (103), Cepat (128), Sangat cepat (161 BPM)
- **Mood tambahan**: enerjik, melankolis, ceria, intim/akustik, gelap sinematik, epik, sedih, marah, bahagia, jatuh cinta, patah hati
- **Toggle bagian prompt**: alat musik / vokal / chord dasar / mastering / tempo bisa diaktifkan-dimatiikan
- **Prompt tambahan tema Tahun Baru & Natal**: switch on/off di bagian *Atur Prompt* (nonaktif secara default) dengan enam pilihan gaya perayaan — Tahun Baru 2027 (terpilih secara default), Natal hangat, akustik, pop ceria, jazz lounge, dan megah; bila aktif, tambahan tema perayaan dimasukkan ke hasil akhir prompt di semua format, ikut tersalin dan ter-export
- **Writing Style anti-klise AI**: checkbox *Writing Style (anti-klise AI)* di bagian *Sertakan dalam prompt* (aktif secara default); bila aktif, blok instruksi penulisan lirik (fokus konflik emosional/dialog/aksi nyata, hindari objek klise khas AI seperti neon lights/shadows/echoes/blue cups/kitchen sinks, hindari metafora berlebihan dan rima paksa AABB) disertakan verbatim di akhir setiap hasil prompt semua format, ikut tersalin dan ter-export. Di format Singkat EN blok ini jadi paragraf terpisah setelah baris style agar style tetap ≤500 karakter (penghitung menampilkan karakter style dan total); otomatis dilewati saat vokal dipilih Instrumental
- **Salin & export**: tombol *Salin Prompt* dan unduh `.txt` (prompt + rincian gaya, termasuk format yang dipilih, Writing Style, dan gaya perayaan bila aktif)
- **Acak artis** untuk inspirasi spontan
- **Kotak saran artis**: pengunjung bisa mengirim saran nama artis/band lewat WhatsApp (terbuka di wa.me dengan pesan terisi otomatis); kotak ini tampil sebagai panel tersendiri di bagian bawah, di bawah panel hasil prompt

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Struktur halaman aplikasi |
| `style.css` | Tampilan tema Menyambut Tahun Baru 2027 terang/gelap (CSS variables; font Fraunces + Plus Jakarta Sans via Google Fonts dengan fallback font sistem) |
| `data.js` | Database artis (`window.ARTISTS`) + preset mastering (`window.MASTERING_PRESETS`) + foto artis (`window.ARTIST_IMAGES`) |
| `app.js` | Logika filter, pilihan artis, generator prompt, salin & export |

## Menambah artis baru

Edit `data.js`, tambahkan satu objek ke array `window.ARTISTS` dengan field:

```js
{ id:"kodalokal", name:"Nama Artis", region:"indonesia", country:"Indonesia", city:"Kota",
  genre:"Genre utama", cat:"Pop", start:2000, era:"2000–sekarang", bpm:"90–120 BPM",
  chords:"Am – F – C – G", // progresi chord dasar yang umum digunakan sesuai gaya artis
  instruments:"... (Bahasa Indonesia)", instrumentsEn:"... (English)",
  vocal:"... (Bahasa Indonesia)", vocalEn:"... (English)",
  mastering:"modern", // kunci preset: modern | vintageWarm | audiophile | lofiTape | loudImpact | cinematic | danceClub | rawLive
  mood:"... (Bahasa Indonesia)", moodEn:"... (English)",
  desc:"Satu kalimat deskripsi.", tags:["kata","kunci"] }
```

Artis baru akan otomatis muncul di daftar, filter, dan pilihan blend. Tambahkan juga URL fotonya ke `window.ARTIST_IMAGES` dengan kunci `id` yang sama (opsional — tanpa foto, avatar memakai inisial). Untuk memasukkannya ke panel rekomendasi Tahun Baru 2027, tambahkan entri ke `HOLIDAY_ARTISTS` di `app.js`.

> Catatan: deskripsi gaya bersifat inspirasi umum berdasarkan ciri khas yang dikenal luas dari masing-masing artis — bukan tiruan persis karya tertentu. Tetap hormati hak cipta karya asli.
