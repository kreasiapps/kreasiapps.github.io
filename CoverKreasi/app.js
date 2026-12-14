(function () {
  "use strict";

  var ARTISTS = window.ARTISTS || [];
  var PRESETS = window.MASTERING_PRESETS || {};

  /* ---------- Elemen ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    stats: $("statsBar"), grid: $("artistGrid"), empty: $("emptyState"), count: $("resultCount"),
    search: $("searchInput"), cat: $("catSelect"), era: $("eraSelect"), sort: $("sortSelect"),
    favOnly: $("favOnly"), resetBtn: $("resetFilterBtn"), randomBtn: $("randomBtn"),
    avatar: $("detailAvatar"), region: $("detailRegion"), title: $("detailTitle"), sub: $("detailSub"),
    desc: $("detailDesc"), meta: $("metaGrid"),
    bInst: $("breakInstruments"), bVocal: $("breakVocal"), bMaster: $("breakMastering"),
    detailFav: $("detailFavBtn"),
    blend: $("blendSelect"), format: $("formatSelect"), vocalLang: $("vocalLangSelect"), extraMood: $("extraMoodSelect"),
    incI: $("incInstruments"), incV: $("incVocal"), incM: $("incMastering"), incBpm: $("incBpm"),
    toggleHint: $("toggleHint"), output: $("promptOutput"), charCount: $("charCount"), lenWarn: $("lenWarn"),
    copy: $("copyBtn"), expTxt: $("exportTxtBtn"), expMd: $("exportMdBtn"), expJson: $("exportJsonBtn"),
    backToCard: $("backToCardBtn"),
    toast: $("toast")
  };

  /* ---------- State ---------- */
  var state = {
    region: "all",
    selectedId: "slank",
    favorites: loadFavorites()
  };

  var EXTRA_MOODS = {
    energik:    { id: "lebih enerjik dan bertenaga",       en: "more energetic and powerful" },
    melankolis: { id: "lebih melankolis dan sendu",        en: "more melancholic and wistful" },
    ceria:      { id: "lebih ceria dan ringan",            en: "more cheerful and light" },
    intim:      { id: "intim dan akustik, dekat dan hangat", en: "intimate and acoustic, close and warm" },
    gelap:      { id: "lebih gelap dan sinematik",         en: "darker and more cinematic" },
    epik:       { id: "lebih epik dan megah",              en: "more epic and grand" }
  };

  var PALETTE = ["#c8502e", "#207567", "#a67c1b", "#38618c", "#8c4a6e",
                 "#4e7a3a", "#9c3848", "#2f6f6a", "#b5651d", "#5b7c99"];

  /* ---------- Util ---------- */
  function byId(id) {
    for (var i = 0; i < ARTISTS.length; i++) if (ARTISTS[i].id === id) return ARTISTS[i];
    return null;
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function slug(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artis";
  }
  function colorFor(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }
  function initials(name) {
    var words = name.replace(/^The\s+/i, "").split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || "?").slice(0, 2).toUpperCase();
  }
  function escMd(s) { return String(s).replace(/\|/g, "\\|"); }

  function loadFavorites() {
    try {
      var raw = window.localStorage.getItem("promptStyleFavorites");
      var arr = raw ? JSON.parse(raw) : [];
      return new Set(arr.filter(function (id) { return !!byId(id); }));
    } catch (e) { return new Set(); }
  }
  function saveFavorites() {
    try { window.localStorage.setItem("promptStyleFavorites", JSON.stringify(Array.from(state.favorites))); }
    catch (e) { /* penyimpanan lokal tidak tersedia — favorit tetap jalan selama sesi ini */ }
  }

  var toastTimer = null;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove("show"); }, 2400);
  }

  /* ---------- Statistik & opsi filter ---------- */
  function renderStats() {
    var indo = ARTISTS.filter(function (a) { return a.region === "indonesia"; }).length;
    var dunia = ARTISTS.length - indo;
    els.stats.innerHTML =
      "<li><strong>" + ARTISTS.length + "</strong> artis / band</li>" +
      "<li><strong>" + indo + "</strong> dari Indonesia</li>" +
      "<li><strong>" + dunia + "</strong> dari dunia</li>" +
      "<li>3 bagian prompt: alat musik · vokal · mastering</li>";
  }

  function populateCategories() {
    var cats = Array.from(new Set(ARTISTS.map(function (a) { return a.cat; })))
      .sort(function (a, b) { return a.localeCompare(b, "id"); });
    cats.forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c; opt.textContent = c;
      els.cat.appendChild(opt);
    });
  }

  function populateBlend(currentValue) {
    var keep = currentValue || "";
    els.blend.innerHTML = "";
    var none = document.createElement("option");
    none.value = ""; none.textContent = "Tanpa blend — satu artis saja";
    els.blend.appendChild(none);
    ["indonesia", "dunia"].forEach(function (region) {
      var group = document.createElement("optgroup");
      group.label = region === "indonesia" ? "Indonesia" : "Dunia";
      ARTISTS.filter(function (a) { return a.region === region && a.id !== state.selectedId; })
        .sort(function (a, b) { return a.name.localeCompare(b.name, "id"); })
        .forEach(function (a) {
          var opt = document.createElement("option");
          opt.value = a.id; opt.textContent = a.name;
          group.appendChild(opt);
        });
      els.blend.appendChild(group);
    });
    els.blend.value = byId(keep) && keep !== state.selectedId ? keep : "";
  }

  /* ---------- Filter & daftar artis ---------- */
  function eraMatches(a, val) {
    if (val === "all") return true;
    if (val === "classic") return a.start < 1970;
    var y = parseInt(val, 10);
    if (val === "2010") return a.start >= 2010;
    return a.start >= y && a.start < y + 10;
  }

  function filteredArtists() {
    var q = els.search.value.trim().toLowerCase();
    var list = ARTISTS.filter(function (a) {
      if (state.region !== "all" && a.region !== state.region) return false;
      if (els.cat.value !== "all" && a.cat !== els.cat.value) return false;
      if (!eraMatches(a, els.era.value)) return false;
      if (els.favOnly.checked && !state.favorites.has(a.id)) return false;
      if (q) {
        var hay = [a.name, a.genre, a.cat, a.country, a.city, a.instruments, a.vocal,
                   a.desc, (a.tags || []).join(" ")]
          .join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var mode = els.sort.value;
    list.sort(function (a, b) {
      if (mode === "oldest") return a.start - b.start || a.name.localeCompare(b.name, "id");
      if (mode === "newest") return b.start - a.start || a.name.localeCompare(b.name, "id");
      if (mode === "region") {
        if (a.region !== b.region) return a.region === "indonesia" ? -1 : 1;
        return a.name.localeCompare(b.name, "id");
      }
      return a.name.localeCompare(b.name, "id");
    });
    return list;
  }

  function renderCards() {
    var list = filteredArtists();
    els.grid.innerHTML = "";
    list.forEach(function (a) {
      var card = document.createElement("div");
      card.className = "card" + (a.id === state.selectedId ? " selected" : "");
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-pressed", a.id === state.selectedId ? "true" : "false");
      card.setAttribute("aria-label", "Pilih " + a.name);
      card.dataset.id = a.id;

      var top = document.createElement("div"); top.className = "card-top";
      var av = document.createElement("div"); av.className = "avatar";
      av.style.background = colorFor(a.name); av.textContent = initials(a.name);
      var head = document.createElement("div");
      var h = document.createElement("h3"); h.textContent = a.name;
      var origin = document.createElement("p"); origin.className = "origin";
      origin.textContent = a.country + " · " + a.city;
      head.appendChild(h); head.appendChild(origin);
      top.appendChild(av); top.appendChild(head);

      var genre = document.createElement("p"); genre.className = "card-genre"; genre.textContent = a.genre;
      var era = document.createElement("p"); era.className = "card-era"; era.textContent = a.era;

      var tags = document.createElement("div"); tags.className = "card-tags";
      (a.tags || []).slice(0, 4).forEach(function (t) {
        var s = document.createElement("span"); s.className = "tag"; s.textContent = t;
        tags.appendChild(s);
      });

      var badge = document.createElement("span");
      badge.className = "region-badge" + (a.region === "indonesia" ? " indo" : "");
      badge.textContent = a.region === "indonesia" ? "Indonesia" : "Dunia";

      var fav = document.createElement("button");
      fav.type = "button";
      fav.className = "card-fav" + (state.favorites.has(a.id) ? " on" : "");
      fav.textContent = state.favorites.has(a.id) ? "★" : "☆";
      fav.setAttribute("aria-label", (state.favorites.has(a.id) ? "Hapus dari" : "Simpan ke") + " favorit: " + a.name);
      fav.addEventListener("click", function (ev) {
        ev.stopPropagation();
        toggleFavorite(a.id);
      });

      card.appendChild(top); card.appendChild(genre); card.appendChild(era);
      card.appendChild(tags); card.appendChild(badge); card.appendChild(fav);

      card.addEventListener("click", function () { selectArtist(a.id, false); scrollToPromptResult(); });
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); selectArtist(a.id, false); scrollToPromptResult(); }
      });
      els.grid.appendChild(card);
    });
    els.empty.hidden = list.length > 0;
    els.count.textContent = "Menampilkan " + list.length + " dari " + ARTISTS.length + " artis";
  }

  function resetFilters() {
    els.search.value = "";
    els.cat.value = "all";
    els.era.value = "all";
    els.sort.value = "name";
    els.favOnly.checked = false;
    setRegion("all");
    renderCards();
  }

  function setRegion(region) {
    state.region = region;
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (tab) {
      var active = tab.dataset.region === region;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  /* ---------- Favorit ---------- */
  function toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id);
    saveFavorites();
    var a = byId(id);
    toast(state.favorites.has(id)
      ? a.name + " disimpan ke favorit ★"
      : a.name + " dihapus dari favorit");
    renderCards();
    if (id === state.selectedId) syncDetailFav();
  }
  function syncDetailFav() {
    var on = state.favorites.has(state.selectedId);
    els.detailFav.textContent = on ? "★" : "☆";
    els.detailFav.classList.toggle("on", on);
    els.detailFav.setAttribute("aria-pressed", on ? "true" : "false");
  }

  /* ---------- Detail artis ---------- */
  function renderDetail() {
    var a = byId(state.selectedId);
    if (!a) return;
    var preset = PRESETS[a.mastering] || {};
    els.avatar.textContent = initials(a.name);
    els.avatar.style.background = colorFor(a.name);
    els.region.textContent = (a.region === "indonesia" ? "Indonesia" : "Dunia") + " · " + a.country + " · " + a.city;
    els.title.textContent = a.name;
    els.sub.textContent = a.genre + " — " + a.era;
    els.desc.textContent = a.desc;
    els.detailFav.disabled = false;
    syncDetailFav();

    var rows = [
      ["Genre", a.genre],
      ["Kategori", a.cat],
      ["Era aktif", a.era],
      ["Tempo", a.bpm],
      ["Wilayah", a.country + " · " + a.city],
      ["Preset mastering", preset.label || a.mastering]
    ];
    els.meta.innerHTML = "";
    rows.forEach(function (r) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt"); dt.textContent = r[0];
      var dd = document.createElement("dd"); dd.textContent = r[1];
      wrap.appendChild(dt); wrap.appendChild(dd);
      els.meta.appendChild(wrap);
    });

    els.bInst.textContent = cap(a.instruments) + ".";
    els.bVocal.textContent = cap(a.vocal) + ".";
    els.bMaster.textContent = cap(preset.id || a.mastering) + ".";
  }

  function scrollToPromptResult() {
    if (els.output) els.output.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function scrollToSelectedCard() {
    var card = document.querySelector('.card[data-id="' + state.selectedId + '"]');
    if (!card) {
      /* Kartu terpilih sedang tersembunyi oleh filter — reset filter dulu agar kartu muncul. */
      resetFilters();
      card = document.querySelector('.card[data-id="' + state.selectedId + '"]');
    }
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function selectArtist(id, scroll) {
    if (!byId(id)) return;
    var prevBlend = els.blend.value;
    state.selectedId = id;
    populateBlend(prevBlend);
    renderCards();
    renderDetail();
    generate();
    if (scroll) {
      var detail = document.querySelector(".detail");
      if (detail) detail.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  /* ---------- Pembangun prompt ---------- */
  function getOptions() {
    return {
      format: els.format.value,
      vocalLang: els.vocalLang.value,
      extraMood: els.extraMood.value,
      incI: els.incI.checked, incV: els.incV.checked,
      incM: els.incM.checked, incBpm: els.incBpm.checked
    };
  }
  function hasSection(o) { return o.incI || o.incV || o.incM; }

  function vocalDesc(a, lang, en) {
    if (lang === "instrumental") {
      return en ? "no vocals, instrumental only" : "instrumental murni, tanpa vokal sama sekali";
    }
    var base = en ? a.vocalEn : a.vocal;
    if (lang === "indonesia") return en ? "Indonesian-language vocals, " + base : "vokal dalam Bahasa Indonesia, " + base;
    if (lang === "inggris") return en ? "English-language vocals, " + base : "vokal dalam Bahasa Inggris, " + base;
    return base;
  }
  function moodText(a, o, en) {
    var extra = o.extraMood ? EXTRA_MOODS[o.extraMood] : null;
    var base = en ? a.moodEn : a.mood;
    if (extra) return base + ", " + (en ? extra.en : extra.id);
    return base;
  }

  function buildPrompt(a, b, o) {
    var preset = PRESETS[a.mastering] || {};
    var bPreset = b ? (PRESETS[b.mastering] || {}) : null;
    var en = o.format !== "lengkap-id";

    if (o.format === "suno") {
      var parts = [];
      parts.push(a.genre + (b ? ", blended with a secondary style influence" : ""));
      if (o.incI) {
        parts.push(a.instrumentsEn);
        if (b) parts.push("secondary influence: " + b.instrumentsEn);
      }
      if (o.incV) {
        parts.push(vocalDesc(a, o.vocalLang, true));
        if (b) parts.push("secondary vocal colour: " + vocalDesc(b, o.vocalLang, true));
      }
      parts.push(moodText(a, o, true) + " mood");
      if (o.incBpm) parts.push(a.bpm);
      if (o.incM) {
        parts.push(preset.shortEn || preset.en || a.mastering);
        if (b && b.mastering !== a.mastering && bPreset) {
          parts.push("mastering blended toward " + (bPreset.shortEn || bPreset.en));
        }
      }
      var txt = parts.join(", ");
      return cap(txt) + (txt.endsWith(".") ? "" : ".");
    }

    /* Format lengkap (EN / ID) */
    var L = [];
    L.push(en
      ? "STYLE PROMPT (" + a.country + ")"
      : "PROMPT STYLE (" + a.country + ")");
    /* Era tanpa keterangan dalam kurung — menghindari nama artis lama/grup pada field era. */
    var eraClean = a.era.split("(")[0].trim();
    L.push((en ? "Genre: " : "Genre: ") + a.genre + " · " + eraClean);
    if (b) L.push(en
      ? "Blend: primary style blended with a secondary influence"
      : "Blend: gaya utama dipadukan dengan pengaruh sekunder");
    L.push("");

    if (o.incI) {
      L.push(en ? "Instruments:" : "Alat Musik:");
      L.push("  " + cap(en ? a.instrumentsEn : a.instruments) + ".");
      if (b) L.push("  " + (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? b.instrumentsEn : b.instruments) + ".");
    }
    if (o.incV) {
      L.push(en ? "Vocals:" : "Vokal:");
      L.push("  " + cap(vocalDesc(a, o.vocalLang, en)) + ".");
      if (b && o.vocalLang !== "instrumental") L.push("  " +
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(vocalDesc(b, o.vocalLang, en)) + ".");
    }
    if (o.incM) {
      L.push(en ? "Audio Mastering:" : "Mastering Audio:");
      L.push("  " + cap(en ? (preset.en || a.mastering) : (preset.id || a.mastering)) + ".");
      if (b && b.mastering !== a.mastering && bPreset) L.push("  " +
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? (bPreset.en || b.mastering) : (bPreset.id || b.mastering)) + ".");
    }
    L.push(en ? "Tempo & Mood:" : "Tempo & Mood:");
    L.push("  " + moodText(a, o, en) + (o.incBpm ? " · " + a.bpm : "") + ".");
    L.push(en
      ? "Signature elements: " + (a.tags || []).join(", ") + "."
      : "Ciri khas: " + (a.tags || []).join(", ") + ".");
    L.push(en
      ? "Avoid: generic stock production; do not copy the melody or lyrics of the original song — create an original track inspired by this style" +
        (o.vocalLang === "instrumental" ? "; strictly no vocals or lyrics" : "") + "."
      : "Hindari: produksi generik tanpa karakter; jangan meniru melodi atau lirik lagu asli secara persis — buat karya orisinal yang terinspirasi gaya ini" +
        (o.vocalLang === "instrumental" ? "; tanpa vokal dan tanpa lirik sama sekali" : "") + ".");
    return L.join("\n");
  }

  function generate() {
    var a = byId(state.selectedId);
    if (!a) return;
    var o = getOptions();
    var b = els.blend.value ? byId(els.blend.value) : null;
    var prompt = buildPrompt(a, b, o);
    els.output.value = prompt;

    var len = prompt.length;
    els.charCount.textContent = len + " karakter";
    els.lenWarn.hidden = true; els.lenWarn.className = "warn-badge";
    if (o.format === "suno" && len > 500) {
      els.lenWarn.hidden = false;
      if (len > 1000) {
        els.lenWarn.classList.add("danger");
        els.lenWarn.textContent = "Jauh di atas batas Suno — potong blend / mood tambahan";
      } else {
        els.lenWarn.textContent = "Di atas 500 karakter — pertimbangkan tanpa blend agar muat di Suno";
      }
    }

    var ok = hasSection(o);
    els.toggleHint.hidden = ok;
    [els.copy, els.expTxt, els.expMd, els.expJson].forEach(function (btn) { btn.disabled = !ok; });
  }

  /* ---------- Salin & export ---------- */
  function copyPrompt() {
    var text = els.output.value;
    function done() { toast("Prompt berhasil disalin ✓"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* abaikan */ }
    document.body.removeChild(ta);
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    toast("File " + filename + " berhasil diunduh ✓");
  }

  function currentExportData() {
    var a = byId(state.selectedId);
    var b = els.blend.value ? byId(els.blend.value) : null;
    var o = getOptions();
    return { artist: a, blend: b, options: o, preset: PRESETS[a.mastering] || {}, prompt: els.output.value };
  }

  function exportTxt() {
    var d = currentExportData(); var a = d.artist;
    var lines = [
      "PROMPT STYLE",
      "Wilayah    : " + a.country + " · " + a.city + " (" + (a.region === "indonesia" ? "Indonesia" : "Dunia") + ")",
      "Genre      : " + a.genre,
      "Era        : " + a.era,
      "Kategori   : " + a.cat
    ];
    if (d.blend) lines.push("Blend      : ya, dengan pengaruh sekunder");
    lines.push("", "--- PROMPT ---", d.prompt, "",
      "--- RINCIAN GAYA ---",
      "Alat Musik     : " + cap(a.instruments) + ".",
      "Vokal          : " + cap(a.vocal) + ".",
      "Mastering      : " + cap(d.preset.id || a.mastering) + ".",
      "Tempo & Mood   : " + a.bpm + " · " + a.mood,
      "Ciri khas      : " + (a.tags || []).join(", "),
      "",
      "Digenerate dengan Prompt Style Generator pada " + new Date().toLocaleString("id-ID")
    );
    download("prompt-" + slug(a.name) + ".txt", lines.join("\n"), "text/plain");
  }

  function exportMd() {
    var d = currentExportData(); var a = d.artist;
    var lines = [
      "# Prompt Style", "",
      "| Field | Isi |", "|---|---|",
      "| Wilayah | " + escMd(a.country + " · " + a.city) + " |",
      "| Genre | " + escMd(a.genre) + " |",
      "| Era | " + escMd(a.era) + " |",
      "| Kategori | " + escMd(a.cat) + " |"
    ];
    if (d.blend) lines.push("| Blend | Ya, dengan pengaruh sekunder |");
    lines.push("",
      "## Prompt", "", "```text", d.prompt, "```", "",
      "## Rincian Gaya", "",
      "- **Alat Musik:** " + cap(a.instruments) + ".",
      "- **Vokal:** " + cap(a.vocal) + ".",
      "- **Mastering Audio:** " + cap(d.preset.id || a.mastering) + ".",
      "- **Tempo & Mood:** " + a.bpm + " · " + a.mood + ".",
      "- **Ciri khas:** " + (a.tags || []).join(", ") + ".", "",
      "_Digenerate dengan Prompt Style Generator._"
    );
    download("prompt-" + slug(a.name) + ".md", lines.join("\n"), "text/markdown");
  }

  function exportJson() {
    var d = currentExportData();
    var payload = {
      generatedAt: new Date().toISOString(),
      artist: d.artist,
      blendArtist: d.blend,
      options: d.options,
      masteringPreset: d.preset.label || d.artist.mastering,
      prompt: d.prompt
    };
    download("prompt-" + slug(d.artist.name) + ".json", JSON.stringify(payload, null, 2), "application/json");
  }

  /* ---------- Event ---------- */
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      setRegion(tab.dataset.region);
      renderCards();
    });
  });
  [els.search].forEach(function (el) { el.addEventListener("input", renderCards); });
  [els.cat, els.era, els.sort].forEach(function (el) { el.addEventListener("change", renderCards); });
  els.favOnly.addEventListener("change", renderCards);
  els.resetBtn.addEventListener("click", resetFilters);

  els.randomBtn.addEventListener("click", function () {
    resetFilters();
    var pick = ARTISTS[Math.floor(Math.random() * ARTISTS.length)];
    selectArtist(pick.id, true);
    toast("Artis acak: " + pick.name);
  });

  els.detailFav.addEventListener("click", function () { toggleFavorite(state.selectedId); });

  [els.blend, els.format, els.vocalLang, els.extraMood,
   els.incI, els.incV, els.incM, els.incBpm].forEach(function (el) {
    el.addEventListener("change", generate);
  });
  $("genForm").addEventListener("submit", function (ev) { ev.preventDefault(); });

  els.copy.addEventListener("click", copyPrompt);
  els.expTxt.addEventListener("click", exportTxt);
  els.expMd.addEventListener("click", exportMd);
  els.expJson.addEventListener("click", exportJson);
  els.backToCard.addEventListener("click", scrollToSelectedCard);

  /* ---------- Init ---------- */
  renderStats();
  populateCategories();
  if (!byId(state.selectedId)) state.selectedId = ARTISTS[0] && ARTISTS[0].id;
  populateBlend("");
  renderCards();
  renderDetail();
  generate();
})();
