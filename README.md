# Portofolio GitHub Pages — Link Repo bisa Diedit Admin

Landing page portofolio statis untuk **GitHub Pages**. Pengunjung melihat
daftar repository; **admin bisa menambah / mengedit / menghapus / menyembunyikan
link repo** lewat panel admin dengan PIN **`170884`**.

## File

| File | Fungsi |
|---|---|
| `index.html` | Struktur halaman |
| `style.css` | Tampilan (tema gelap ala GitHub) |
| `app.js` | Logika: render, filter, pencarian, panel admin |
| `data.js` | **Data repo + profil** (`DEFAULT_REPOS`, `DEFAULT_PROFILE`) — ini yang di-commit |

## Deploy ke GitHub Pages

1. Buat repo baru di GitHub, mis. `username.github.io` (agar langsung live di
   `https://username.github.io`) atau repo biasa apa pun.
2. Upload / push keempat file di atas ke branch `main`.
3. Di repo: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** → Save.
4. Tunggu ±1 menit, situs tampil di `https://username.github.io`.

Lewat terminal:

```bash
git init && git add . && git commit -m "portofolio github pages"
git branch -M main
git remote add origin https://github.com/USERNAME/USERNAME.github.io.git
git push -u origin main
```

## Cara Admin Mengedit Repo

1. Buka situs → klik tombol **Admin** (pojok kanan atas).
2. Masukkan PIN: **`170884`**
3. Gunakan panel admin:
   - **+ Tambah Repo** — isi nama, link GitHub, deskripsi, bahasa, tags, centang *Unggulan* / *Tampil*.
   - **Edit / Sembunyikan / Hapus** — pada setiap kartu repo.
   - **Edit Profil** — nama, peran, bio, link GitHub profil.
   - **Impor** — muat file JSON berisi daftar repo.
   - **Reset** — kembali ke isi `data.js` di GitHub.
4. **Penting — agar perubahan tampil untuk semua pengunjung:**
   klik **Unduh data.js**, ganti file `data.js` lama di repo dengan file
   hasil unduhan, lalu commit/push. (Sebelum itu, perubahan tersimpan di
   `localStorage` browser admin sendiri — cocok untuk pratinjau.)

### Mengganti PIN

PIN disimpan sebagai *hash* SHA-256 di `app.js` (`PIN_HASH`), bukan teks biasa.
Untuk mengganti, hitung hash baru:

```bash
printf 'PINBARU' | sha256sum
# lalu ganti nilai PIN_HASH di app.js
```

> Catatan keamanan: GitHub Pages adalah situs statis tanpa server, jadi
> PIN ini hanya mengunci UI (tidak bisa 100% aman dari orang teknis).
> Jangan pakai PIN ini untuk hal sensitif lain.

## Kustomisasi cepat

Edit langsung `data.js` untuk mengganti repo bawaan, nama, dan bio —
atau lakukan semuanya dari panel Admin lalu unduh `data.js` terbaru.
