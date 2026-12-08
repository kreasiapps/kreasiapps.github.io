// Portofolio — render repository dan panel admin (PIN).
// Data bawaan berasal dari data.js (DEFAULT_REPOS / DEFAULT_PROFILE).
// Perubahan admin tersimpan di localStorage. Agar tampil untuk semua
// pengunjung: Admin > Publikasikan ke GitHub (commit data.js via API),
// atau Admin > Unduh data.js lalu commit manual.
(function () {
  "use strict";

  // SHA-256 dari PIN admin "170884"
  var PIN_HASH = "58cd457a7f77d21948b9b42f3fbed73b8001d4c192fb6f87e32d0909731a2d42";

  var LS_REPOS = "portfolio_repos_v2";
  var LS_PROFILE = "portfolio_profile_v2";
  var SS_ADMIN = "portfolio_admin_unlocked";

  var LANG_COLORS = {
    JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", PHP: "#4F5D95",
    Laravel: "#ff2d20", HTML: "#e34c26", CSS: "#563d7c", Go: "#00add8", Rust: "#dea584",
    Java: "#b07219", "C++": "#f34b7d", C: "#555555", Ruby: "#701516", Swift: "#F05138",
    Kotlin: "#A97BFF", Dart: "#00B4AB", Shell: "#89e051"
  };

  // Ikon SVG garis (stroke) — satu set, ukuran dan ketebalan konsisten.
  var ICON_PATHS = {
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.4"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 3l2.65 5.45 6.02.86-4.36 4.24 1.03 5.98L12 16.77l-5.34 2.76 1.03-5.98L3.33 9.31l6.02-.86Z"/>',
    external: '<path d="M15 3h6v6"/><path d="m10 14 11-11"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-2.9 3.9"/><path d="M6.6 6.7A16.8 16.8 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 3.4-.7"/><path d="m3 3 18 18"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="m6 6 1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/><path d="M10 11v6M14 11v6"/>',
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
    youtube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><path d="m9.75 15.02 5.75-3.27-5.75-3.27Z"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'
  };
  var TIKTOK_PATH = "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z";
  function socialIcon(name) {
    if (name === "tiktok") {
      return '<svg class="icon icon-social" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + TIKTOK_PATH + '"/></svg>';
    }
    return '<svg class="icon icon-social" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON_PATHS[name] + "</svg>";
  }
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "icon-sm") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON_PATHS[name] + "</svg>";
  }

  var state = {
    isAdmin: sessionStorage.getItem(SS_ADMIN) === "1",
    repos: loadRepos(),
    profile: loadProfile()
  };

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    grid: $("repoList"), empty: $("emptyState"),
    adminBtn: $("adminBtn"), adminBar: $("adminBar"),
    toast: $("toast")
  };

  // ---------- Data ----------
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function loadRepos() {
    try {
      var saved = localStorage.getItem(LS_REPOS);
      if (saved) { var p = JSON.parse(saved); if (Array.isArray(p)) return p; }
    } catch (e) { /* abaikan */ }
    return clone(window.DEFAULT_REPOS || []);
  }
  function loadProfile() {
    var base = clone(window.DEFAULT_PROFILE || {});
    try {
      var saved = localStorage.getItem(LS_PROFILE);
      if (saved) return Object.assign(base, JSON.parse(saved));
    } catch (e) { /* abaikan */ }
    return base;
  }
  function saveRepos() { localStorage.setItem(LS_REPOS, JSON.stringify(state.repos)); }
  function saveProfile() { localStorage.setItem(LS_PROFILE, JSON.stringify(state.profile)); }

  function visibleRepos() {
    return state.repos.filter(function (r) { return state.isAdmin ? true : r.visible !== false; });
  }

  // ---------- Render ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderSocials(p) {
    var items = [
      { label: "GitHub", url: p.githubUrl, icon: "github" },
      { label: "Instagram", url: p.instagramUrl, icon: "instagram" },
      { label: "TikTok", url: p.tiktokUrl, icon: "tiktok" },
      { label: "YouTube", url: p.youtubeUrl, icon: "youtube" },
      { label: "LinkedIn", url: p.linkedinUrl, icon: "linkedin" },
      { label: "Email", url: p.email ? "mailto:" + p.email : "", icon: "mail", internal: true }
    ];
    $("socialRow").innerHTML = items.filter(function (i) { return i.url; }).map(function (i) {
      var attrs = i.internal ? "" : ' target="_blank" rel="noopener"';
      return '<a href="' + esc(i.url) + '"' + attrs + ' aria-label="' + esc(i.label) + '" title="' + esc(i.label) + '">' + socialIcon(i.icon) + "</a>";
    }).join("");
  }

  function renderProfile() {
    var p = state.profile;
    $("profileName").textContent = p.name || "";
    $("profileRole").textContent = p.role || "";
    $("profileBio").textContent = p.bio || "";
    $("footerName").textContent = p.name || "";
    $("brandName").textContent = p.name || "Portofolio";
    document.title = (p.name || "Portofolio") + " — Repository";
    $("year").textContent = new Date().getFullYear();

    var photo = $("profilePhoto"), initialsEl = $("profileInitials");
    var computed = p.initials || (p.name || "").trim().split(/\s+/).filter(Boolean)
      .slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase();
    initialsEl.textContent = computed || "?";
    if (p.photoUrl) {
      initialsEl.hidden = true;
      photo.hidden = false;
      if (photo.getAttribute("src") !== p.photoUrl) photo.src = p.photoUrl;
      photo.onerror = function () { photo.hidden = true; initialsEl.hidden = false; };
    } else {
      photo.hidden = true;
      initialsEl.hidden = false;
      photo.removeAttribute("src");
    }
    renderSocials(p);
  }

  function renderRepos() {
    var list = visibleRepos().slice().sort(function (a, b) {
      if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
      return String(a.title).localeCompare(String(b.title));
    });
    var countEl = $("repoCount");
    if (countEl) countEl.textContent = list.length + " repo";
    els.empty.classList.toggle("hidden", list.length > 0);
    els.grid.innerHTML = list.map(function (r) {
      var color = LANG_COLORS[r.language] || "#8b949e";
      var hiddenCard = (state.isAdmin && r.visible === false) ? " is-hidden-card" : "";
      var featured = r.featured ? " featured" : "";
      var metaParts = [];
      if (r.language) metaParts.push('<span class="lang-dot" style="background:' + color + '"></span>' + esc(r.language));
      if (r.description) metaParts.push(esc(r.description));
      if (state.isAdmin && r.visible === false) metaParts.push('<span class="repo-hidden-tag">' + icon("eyeOff") + "Tersembunyi</span>");
      var meta = metaParts.length ? '<span class="repo-meta">' + metaParts.join(" · ") + "</span>" : "";
      var adminActions = "";
      if (state.isAdmin) {
        adminActions =
          '<div class="repo-actions">' +
          '<button class="btn btn-sm" data-edit="' + esc(r.id) + '" type="button">' + icon("pencil") + "Edit</button>" +
          '<button class="btn btn-sm" data-toggle="' + esc(r.id) + '" type="button">' +
            (r.visible === false ? icon("eye") + "Tampilkan" : icon("eyeOff") + "Sembunyikan") + "</button>" +
          '<button class="btn btn-sm btn-danger-ghost" data-delete="' + esc(r.id) + '" type="button">' + icon("trash") + "Hapus</button>" +
          "</div>";
      }
      return (
        '<article class="repo-item' + featured + hiddenCard + '">' +
        '<a class="repo-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">' +
        '<span class="repo-thumb">' + icon("book", "") + "</span>" +
        '<span class="repo-text">' +
        '<span class="repo-title">' + esc(r.title) + "</span>" +
        meta +
        "</span>" +
        '<span class="repo-arrow">' + icon("external", "") + "</span>" +
        "</a>" +
        adminActions +
        "</article>"
      );
    }).join("");

    els.grid.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () { openRepoForm(findRepo(b.getAttribute("data-edit"))); });
    });
    els.grid.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = findRepo(b.getAttribute("data-toggle"));
        r.visible = r.visible === false ? true : false;
        saveRepos(); render(); toast(r.visible ? "Repository ditampilkan." : "Repository disembunyikan.");
      });
    });
    els.grid.querySelectorAll("[data-delete]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = findRepo(b.getAttribute("data-delete"));
        askConfirm("Hapus repository?", '"' + r.title + '" akan dihapus dari daftar.', function () {
          state.repos = state.repos.filter(function (x) { return x.id !== r.id; });
          saveRepos(); render(); toast("Repository dihapus.");
        });
      });
    });
  }

  function renderAdminUI() {
    els.adminBar.classList.toggle("hidden", !state.isAdmin);
    els.adminBtn.classList.toggle("unlocked", state.isAdmin);
    els.adminBtn.innerHTML = icon(state.isAdmin ? "unlock" : "lock", "");
    els.adminBtn.setAttribute("aria-label", state.isAdmin ? "Admin (mode aktif)" : "Admin");
    els.adminBtn.title = state.isAdmin ? "Admin (mode aktif)" : "Admin";
  }

  function render() { renderProfile(); renderRepos(); renderAdminUI(); }

  function findRepo(id) { return state.repos.find(function (r) { return r.id === id; }); }

  // ---------- Toast & modal ----------
  var toastTimer = null;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.add("hidden"); }, 3200);
  }
  function openModal(id) { $(id).classList.remove("hidden"); }
  function closeModal(id) { $(id).classList.add("hidden"); }
  document.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", function () { closeModal(b.getAttribute("data-close")); });
  });
  document.querySelectorAll(".modal-backdrop").forEach(function (bd) {
    bd.addEventListener("mousedown", function (e) { if (e.target === bd) bd.classList.add("hidden"); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach(function (m) { m.classList.add("hidden"); });
  });

  var confirmCb = null;
  function askConfirm(title, text, cb) {
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    confirmCb = cb;
    openModal("confirmModal");
  }
  $("confirmOk").addEventListener("click", function () { closeModal("confirmModal"); if (confirmCb) confirmCb(); confirmCb = null; });
  $("confirmCancel").addEventListener("click", function () { closeModal("confirmModal"); confirmCb = null; });

  // ---------- Admin: PIN ----------
  function sha256Hex(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }

  function openAdminPanel() {
    if (state.isAdmin) {
      var bar = document.querySelector(".admin-bar");
      if (bar) bar.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    $("pinError").classList.add("hidden");
    $("pinInput").value = "";
    openModal("pinModal");
    setTimeout(function () { $("pinInput").focus(); }, 50);
  }
  els.adminBtn.addEventListener("click", openAdminPanel);
  var navAdmin = $("navAdmin");
  if (navAdmin) navAdmin.addEventListener("click", openAdminPanel);

  $("pinForm").addEventListener("submit", function (e) {
    e.preventDefault();
    sha256Hex($("pinInput").value.trim()).then(function (hash) {
      if (hash === PIN_HASH) {
        state.isAdmin = true;
        sessionStorage.setItem(SS_ADMIN, "1");
        closeModal("pinModal");
        render();
        toast("Anda masuk sebagai admin.");
      } else {
        $("pinError").classList.remove("hidden");
        var m = document.querySelector("#pinModal .modal");
        m.classList.remove("shake"); void m.offsetWidth; m.classList.add("shake");
        $("pinInput").select();
      }
    });
  });

  $("logoutBtn").addEventListener("click", function () {
    state.isAdmin = false;
    sessionStorage.removeItem(SS_ADMIN);
    render();
    toast("Mode admin dimatikan.");
  });

  // ---------- Admin: formulir repository ----------
  function openRepoForm(repo) {
    $("repoFormTitle").textContent = repo ? "Edit repository" : "Tambah repository";
    $("repoId").value = repo ? repo.id : "";
    $("repoTitle").value = repo ? repo.title : "";
    $("repoUrl").value = repo ? repo.url : "";
    $("repoDesc").value = repo ? repo.description || "" : "";
    $("repoLang").value = repo ? repo.language || "" : "";
    $("repoTags").value = repo ? (repo.tags || []).join(", ") : "";
    $("repoFeatured").checked = repo ? !!repo.featured : false;
    $("repoVisible").checked = repo ? repo.visible !== false : true;
    $("repoFormError").classList.add("hidden");
    openModal("repoModal");
    setTimeout(function () { $("repoTitle").focus(); }, 50);
  }
  $("addRepoBtn").addEventListener("click", function () { openRepoForm(null); });

  $("repoForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("repoTitle").value.trim();
    var url = $("repoUrl").value.trim();
    var err = $("repoFormError");
    function fail(msg) { err.textContent = msg; err.classList.remove("hidden"); }
    if (!title) return fail("Nama repository wajib diisi.");
    try { var u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw 0; }
    catch (x) { return fail("URL tidak valid. Contoh: https://github.com/username/repo"); }

    var data = {
      title: title,
      url: url,
      description: $("repoDesc").value.trim(),
      language: $("repoLang").value.trim(),
      tags: $("repoTags").value.split(",").map(function (t) { return t.trim(); }).filter(Boolean),
      featured: $("repoFeatured").checked,
      visible: $("repoVisible").checked
    };
    var id = $("repoId").value;
    if (id && findRepo(id)) {
      Object.assign(findRepo(id), data);
      toast("Repository diperbarui.");
    } else {
      data.id = "repo-" + Date.now().toString(36);
      state.repos.push(data);
      toast("Repository ditambahkan.");
    }
    saveRepos();
    closeModal("repoModal");
    render();
  });

  // ---------- Admin: profil ----------
  $("profileBtn").addEventListener("click", function () {
    var p = state.profile;
    $("pfName").value = p.name || "";
    $("pfInitials").value = p.initials || "";
    $("pfRole").value = p.role || "";
    $("pfBio").value = p.bio || "";
    $("pfPhoto").value = p.photoUrl || "";
    $("pfEmail").value = p.email || "";
    $("pfGithub").value = p.githubUrl || "";
    $("pfInstagram").value = p.instagramUrl || "";
    $("pfTiktok").value = p.tiktokUrl || "";
    $("pfYoutube").value = p.youtubeUrl || "";
    $("pfLinkedin").value = p.linkedinUrl || "";
    openModal("profileModal");
  });
  $("profileForm").addEventListener("submit", function (e) {
    e.preventDefault();
    state.profile = {
      name: $("pfName").value.trim(),
      initials: $("pfInitials").value.trim(),
      role: $("pfRole").value.trim(),
      bio: $("pfBio").value.trim(),
      photoUrl: $("pfPhoto").value.trim(),
      email: $("pfEmail").value.trim(),
      githubUrl: $("pfGithub").value.trim(),
      instagramUrl: $("pfInstagram").value.trim(),
      tiktokUrl: $("pfTiktok").value.trim(),
      youtubeUrl: $("pfYoutube").value.trim(),
      linkedinUrl: $("pfLinkedin").value.trim()
    };
    saveProfile();
    closeModal("profileModal");
    render();
    toast("Profil diperbarui.");
  });

  // ---------- Admin: ekspor / impor / reset ----------
  function buildDataJs() {
    return "// Diperbarui dari panel admin. Commit file ini ke GitHub Pages.\n" +
      "window.DEFAULT_PROFILE = " + JSON.stringify(state.profile, null, 2) + ";\n\n" +
      "window.DEFAULT_REPOS = " + JSON.stringify(state.repos, null, 2) + ";\n";
  }
  function download(filename, content, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: type }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  $("exportBtn").addEventListener("click", function () {
    download("data.js", buildDataJs(), "text/javascript");
    toast("data.js terunduh. Commit file ini ke GitHub Pages agar perubahan tampil untuk semua pengunjung.");
  });

  // ---------- Admin: publikasi langsung ke GitHub (GitHub API) ----------
  // Meng-commit data.js ke repo GitHub Pages memakai token admin,
  // sehingga perubahan tampil untuk semua pengunjung tanpa unduh manual.
  var LS_PUBLISH = "portfolio_publish_v1";
  var publishSettings = (function () {
    try {
      var s = JSON.parse(localStorage.getItem(LS_PUBLISH) || "{}");
      return { repo: s.repo || "", branch: s.branch || "main", token: s.token || "" };
    } catch (e) { return { repo: "", branch: "main", token: "" }; }
  })();

  function normalizeRepo(value) {
    return String(value || "").trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$/, "")
      .replace(/\/$/, "");
  }
  function savePublishSettings() {
    publishSettings = {
      repo: normalizeRepo($("pubRepo").value),
      branch: $("pubBranch").value.trim() || "main",
      token: $("pubToken").value.trim()
    };
    try { localStorage.setItem(LS_PUBLISH, JSON.stringify(publishSettings)); } catch (e) { /* abaikan */ }
    return publishSettings;
  }
  function publishFormError(msg) {
    var el = $("pubError");
    if (msg) { el.textContent = msg; el.classList.remove("hidden"); }
    else el.classList.add("hidden");
  }
  function validatePublishForm() {
    savePublishSettings();
    if (!/^[\w.-]+\/[\w.-]+$/.test(publishSettings.repo)) {
      publishFormError("Repository belum benar. Contoh: username/username.github.io");
      $("pubRepo").focus(); return false;
    }
    if (!publishSettings.token) {
      publishFormError("Token akses GitHub wajib diisi.");
      $("pubToken").focus(); return false;
    }
    publishFormError("");
    return true;
  }
  function openPublishModal() {
    $("pubRepo").value = publishSettings.repo || "";
    $("pubBranch").value = publishSettings.branch || "main";
    $("pubToken").value = publishSettings.token || "";
    publishFormError("");
    openModal("publishModal");
    setTimeout(function () { $("pubRepo").focus(); }, 50);
  }
  $("pubSettingsBtn").addEventListener("click", openPublishModal);
  $("pubSave").addEventListener("click", function () {
    if (!validatePublishForm()) return;
    closeModal("publishModal");
    toast("Pengaturan publikasi disimpan di perangkat ini.");
  });
  $("pubNow").addEventListener("click", function () {
    if (!validatePublishForm()) return;
    closeModal("publishModal");
    doPublish();
  });
  $("publishBtn").addEventListener("click", function () {
    if (!publishSettings.repo || !publishSettings.token) { openPublishModal(); return; }
    askConfirm("Publikasikan perubahan?",
      'data.js akan di-commit ke repo "' + publishSettings.repo + '" (branch ' + (publishSettings.branch || "main") + "). Semua pengunjung akan melihat perubahan setelah GitHub Pages selesai membangun (±1 menit).",
      doPublish);
  });

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  // Status proses panjang + tombol batalkan.
  var publishController = null;
  function showTask(text) {
    $("taskText").textContent = text;
    $("taskCancel").disabled = false;
    $("taskBar").classList.remove("hidden");
  }
  function hideTask() { $("taskBar").classList.add("hidden"); }
  $("taskCancel").addEventListener("click", function () {
    if (!publishController) return;
    publishController.abort();
    $("taskCancel").disabled = true;
    $("taskText").textContent = "Membatalkan…";
  });

  function doPublish() {
    if (publishController) return;
    var repo = publishSettings.repo;
    var branch = publishSettings.branch || "main";
    var btn = $("publishBtn");
    var pubNow = $("pubNow");
    if (btn) btn.disabled = true;
    if (pubNow) pubNow.disabled = true;
    publishController = new AbortController();
    var signal = publishController.signal;
    var headers = {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + publishSettings.token,
      "X-GitHub-Api-Version": "2022-11-28"
    };
    function done(ok, cancelled) {
      publishController = null;
      if (btn) btn.disabled = false;
      if (pubNow) pubNow.disabled = false;
      hideTask();
      if (cancelled) { toast("Publikasi dibatalkan."); return; }
      toast(ok
        ? "Terpublikasi ke GitHub. Perubahan akan tampil untuk semua pengunjung setelah GitHub Pages selesai membangun (sekitar 1 menit)."
        : "Publikasi gagal. Periksa repository, branch, izin token (Contents: Read and write), dan koneksi internet.");
    }
    showTask("Mempublikasikan ke GitHub…");
    fetch("https://api.github.com/repos/" + repo + "/contents/data.js?ref=" + encodeURIComponent(branch), { headers: headers, signal: signal })
      .then(function (res) {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("get " + res.status);
        return res.json();
      })
      .then(function (existing) {
        var body = { message: "Perbarui data portofolio", content: utf8ToBase64(buildDataJs()), branch: branch };
        if (existing && existing.sha) body.sha = existing.sha;
        return fetch("https://api.github.com/repos/" + repo + "/contents/data.js", {
          method: "PUT", headers: headers, body: JSON.stringify(body), signal: signal
        });
      })
      .then(function (res) {
        if (!res.ok) throw new Error("put " + res.status);
        done(true);
      })
      .catch(function (err) {
        done(false, err && err.name === "AbortError");
      });
  }

  $("importInput").addEventListener("change", function () {
    var file = this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        var repos = Array.isArray(parsed) ? parsed : parsed.repos;
        var profile = Array.isArray(parsed) ? null : parsed.profile;
        if (!Array.isArray(repos)) throw new Error("format");
        state.repos = repos.filter(function (r) { return r && r.title && r.url; }).map(function (r, i) {
          return {
            id: r.id || "repo-import-" + i,
            title: String(r.title), url: String(r.url),
            description: r.description || "", language: r.language || "",
            tags: Array.isArray(r.tags) ? r.tags : [],
            featured: !!r.featured, visible: r.visible !== false
          };
        });
        if (profile) { state.profile = Object.assign({}, state.profile, profile); saveProfile(); }
        saveRepos(); render();
        toast("Impor berhasil: " + state.repos.length + " repository.");
      } catch (e) {
        toast("File tidak valid. Gunakan file JSON berisi daftar repository.");
      }
      $("importInput").value = "";
    };
    reader.readAsText(file);
  });

  $("resetBtn").addEventListener("click", function () {
    askConfirm("Reset data?", "Perubahan di perangkat ini akan dihapus dan kembali ke isi data.js di GitHub.", function () {
      localStorage.removeItem(LS_REPOS);
      localStorage.removeItem(LS_PROFILE);
      state.repos = loadRepos(); state.profile = loadProfile();
      render(); toast("Data direset.");
    });
  });

  // ---------- Tema ----------
  var LS_THEME = "portfolio_theme_v1";
  var THEMES = [
    { id: "light", label: "Terang", bg: "#f6f6f4", swatches: ["#f6f6f4", "#ea580c", "#1c1917"] },
    { id: "dark", label: "Gelap", bg: "#121110", swatches: ["#121110", "#ea580c", "#f5f3f0"] },
    { id: "paper", label: "Kertas", bg: "#faf4e6", swatches: ["#faf4e6", "#ea580c", "#3d3220"] },
    { id: "forest", label: "Hutan", bg: "#0c1710", swatches: ["#0c1710", "#ea580c", "#e4f1e7"] }
  ];
  var themeBtn = $("themeBtn"), themeMenu = $("themeMenu");

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }
  function applyTheme(id, persist) {
    var theme = themeById(id);
    var root = document.documentElement;
    root.setAttribute("data-theme", theme.id);
    root.classList.toggle("dark", theme.id === "dark" || theme.id === "forest");
    if (persist !== false) {
      try { localStorage.setItem(LS_THEME, theme.id); } catch (e) { /* abaikan */ }
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme.bg);
    if (themeMenu) {
      themeMenu.querySelectorAll(".theme-option").forEach(function (opt) {
        var active = opt.getAttribute("data-theme-id") === theme.id;
        opt.classList.toggle("active", active);
        opt.setAttribute("aria-checked", active ? "true" : "false");
      });
    }
  }
  function closeThemeMenu() {
    if (!themeMenu) return;
    themeMenu.classList.add("hidden");
    themeBtn.setAttribute("aria-expanded", "false");
    var nt = $("navTheme");
    if (nt) nt.setAttribute("aria-expanded", "false");
  }

  if (themeBtn && themeMenu) {
    var checkSvg = '<svg class="icon icon-sm theme-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    themeMenu.innerHTML = THEMES.map(function (t) {
      var swatches = t.swatches.map(function (c) {
        return '<span class="swatch" style="background:' + c + '"></span>';
      }).join("");
      return '<button type="button" class="theme-option" role="menuitemradio" aria-checked="false" data-theme-id="' + t.id + '">' +
        '<span class="swatches">' + swatches + "</span>" + esc(t.label) + checkSvg + "</button>";
    }).join("");

    themeBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = themeMenu.classList.toggle("hidden") === false;
      themeBtn.setAttribute("aria-expanded", open ? "true" : "false");
      var nt = $("navTheme");
      if (nt) nt.setAttribute("aria-expanded", open ? "true" : "false");
    });
    themeMenu.addEventListener("click", function (e) {
      var opt = e.target.closest(".theme-option");
      if (!opt) return;
      applyTheme(opt.getAttribute("data-theme-id"));
      closeThemeMenu();
      themeBtn.focus();
    });
    document.addEventListener("click", function (e) {
      if (!themeMenu.classList.contains("hidden") && !e.target.closest(".theme-wrap")) closeThemeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !themeMenu.classList.contains("hidden")) closeThemeMenu();
    });
    var navTheme = $("navTheme");
    if (navTheme) {
      navTheme.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!themeMenu.classList.contains("hidden")) { closeThemeMenu(); return; }
        themeMenu.classList.remove("hidden");
        themeBtn.setAttribute("aria-expanded", "true");
        navTheme.setAttribute("aria-expanded", "true");
      });
    }
  }
  applyTheme(document.documentElement.getAttribute("data-theme") || "light", false);

  render();
})();
