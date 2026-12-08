// Data portofolio. Commit file ini ke GitHub Pages.
// Admin dapat menyunting data lewat panel admin di situs,
// lalu mengunduh file ini dan melakukan commit.

window.DEFAULT_PROFILE = {
  name: "Nama Kamu",
  role: "Pengembang perangkat lunak",
  bio: "Daftar repository GitHub saya. Silakan kunjungi repo untuk melihat kode sumber dan dokumentasinya.",
  photoUrl: "",
  email: "",
  githubUrl: "https://github.com/",
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
  linkedinUrl: "",
  initials: "NK"
};

window.DEFAULT_REPOS = [
  {
    id: "repo-1",
    title: "portfolio-website",
    url: "https://github.com/username/portfolio-website",
    description: "Website portofolio yang dihosting di GitHub Pages.",
    language: "HTML",
    tags: ["github-pages", "portfolio"],
    featured: true,
    visible: true
  },
  {
    id: "repo-2",
    title: "awesome-project",
    url: "https://github.com/username/awesome-project",
    description: "Aplikasi web contoh. Ganti dengan proyek utama Anda.",
    language: "JavaScript",
    tags: ["web-app"],
    featured: true,
    visible: true
  },
  {
    id: "repo-3",
    title: "belajar-coding",
    url: "https://github.com/username/belajar-coding",
    description: "Latihan pemrograman dan catatan belajar.",
    language: "Python",
    tags: ["latihan"],
    featured: false,
    visible: true
  },
  {
    id: "repo-4",
    title: "tools-cli",
    url: "https://github.com/username/tools-cli",
    description: "Utilitas command-line untuk pekerjaan sehari-hari.",
    language: "Go",
    tags: ["cli", "tools"],
    featured: false,
    visible: true
  },
  {
    id: "repo-5",
    title: "ui-component-kit",
    url: "https://github.com/username/ui-component-kit",
    description: "Komponen antarmuka: tombol, kartu, modal, dan formulir.",
    language: "TypeScript",
    tags: ["ui", "component"],
    featured: false,
    visible: true
  },
  {
    id: "repo-6",
    title: "api-backend",
    url: "https://github.com/username/api-backend",
    description: "REST API dengan autentikasi dan pengujian otomatis.",
    language: "JavaScript",
    tags: ["api", "backend"],
    featured: false,
    visible: false
  }
];
