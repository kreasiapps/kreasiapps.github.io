(function () {
  "use strict";

  var ARTISTS = window.ARTISTS || [];
  var PRESETS = window.MASTERING_PRESETS || {};
  var ERAS = window.ERA_PRESETS || {};
  var ARTIST_IMAGES = window.ARTIST_IMAGES || {};

  /* ---------- Bahasa aplikasi (ID / EN) ---------- */
  var LANG_KEY = "prompt-lang";
  var lang = (function () {
    try {
      var v = localStorage.getItem(LANG_KEY);
      return v === "en" ? "en" : "id";
    } catch (e) { return "id"; }
  })();

  var I18N = {
    id: {
      docTitle: "Prompt Style Generator — Artis & Band Indonesia & Dunia",
      brandAria: "Prompt Style Generator — ke atas",
      langSwitchAria: "Pilih bahasa aplikasi",
      themeToDark: "Beralih ke mode gelap",
      themeToLight: "Beralih ke mode terang",
      themeDarkTitle: "Mode gelap",
      themeLightTitle: "Mode terang",
      heroEyebrow: "Studio Prompt Musik AI",
      heroLede: "Pilih artis atau band favoritmu — dari <strong>Indonesia</strong> sampai <strong>dunia</strong> — lalu generate prompt style berisi <strong>alat musik</strong>, <strong>vokalis</strong>, <strong>chord dasar</strong>, dan <strong>mastering audio</strong> yang khas. Prompt bisa langsung <strong>disalin</strong> atau <strong>di-export</strong> ke file.",
      statArtists: "artis / band",
      statFromIndo: "dari Indonesia",
      statFromWorld: "dari dunia",
      statSections: "4 bagian prompt: alat musik · vokal · chord dasar · mastering",
      artistTitle: "1 · Pilih Artis / Band",
      filterCat: "Kategori",
      catAll: "Semua kategori",
      filterCountry: "Negara",
      countryAll: "Semua negara",
      filterEra: "Era mulai",
      eraAll: "Semua era",
      eraClassic: "Sebelum 1970",
      era1970: "1970-an",
      era1980: "1980-an",
      era1990: "1990-an",
      era2000: "2000-an",
      era2010: "2010-an ke atas",
      filterSort: "Urutkan",
      sortName: "Nama A–Z",
      sortOldest: "Era terlama",
      sortNewest: "Era terbaru",
      sortRegion: "Indonesia dulu",
      emptyStrong: "Tidak ada artis yang cocok.",
      emptyText: "Coba ubah kata kunci atau filter kategori / negara / era / alfabet di atas.",
      resetFilter: "Reset filter",
      searchLabel: "Cari artis / band",
      searchPh: "Ketik nama artis, band, genre, atau negara…",
      alphaAria: "Filter alfabet",
      alphaAll: "Semua",
      selectAriaPrefix: "Pilih ",
      showing: "Menampilkan {n} dari {total} artis",
      detailRegionEmpty: "Pilih artis di panel atas",
      detailTitleEmpty: "Belum ada artis terpilih",
      regionIndo: "Indonesia",
      regionWorld: "Dunia",
      formTitle: "2 · Atur Prompt",
      labelBlend: "Blend dengan artis lain (opsional, pengaruh sekunder)",
      blendNone: "Tanpa blend — satu artis saja",
      blendGroupIndo: "Indonesia",
      blendGroupWorld: "Dunia",
      labelEra: "Era / dekade rekaman (karakter produksi)",
      eraOptAuto: "Otomatis — sesuai era artis",
      eraOpt1940: "Sebelum 1950-an — Vintage Jazz / Crooner",
      eraOpt1950: "1950-an — Doo-Wop / Rock & Roll / Keroncong",
      eraOpt1960: "1960-an — Motown / British Invasion / Psychedelic",
      eraOpt1970: "1970-an — Disco / Classic Rock / Funk Analog",
      eraOpt1980: "1980-an — City Pop / Synth-Pop / New Wave",
      eraOpt1990: "1990-an — Grunge / Britpop / R&B 90-an",
      eraOpt2000: "2000-an — Pop Punk / Nu-Metal / R&B Digital",
      eraOpt2010: "2010-an — EDM / Indie Pop / Era Streaming",
      eraOpt2020: "2020-an — Hyperpop / Bedroom Pop / Retro Modern",
      labelFormat: "Format prompt",
      fmtSuno: "Singkat EN — Suno/Udio",
      fmtFullEn: "Lengkap EN",
      fmtFullId: "Lengkap ID",
      labelVocalLang: "Bahasa vokal",
      vocalAuto: "Sesuai artis",
      vocalIndo: "Bahasa Indonesia",
      vocalEnglish: "Bahasa Inggris",
      vocalInstrumental: "Instrumental (tanpa vokal)",
      labelMood: "Mood tambahan (opsional)",
      moodNone: "Tanpa tambahan",
      moodEnerjik: "Lebih enerjik",
      moodMelankolis: "Lebih melankolis",
      moodCeria: "Lebih ceria",
      moodIntim: "Intim / akustik",
      moodGelap: "Gelap sinematik",
      moodEpik: "Epik megah",
      moodSedih: "Sedih",
      moodMarah: "Marah",
      moodBahagia: "Bahagia",
      moodJatuhCinta: "Jatuh Cinta",
      moodPatahHati: "Patah Hati",
      labelGender: "Gender penyanyi",
      genderAuto: "Sesuai ciri khas artis",
      genderWanita: "Penyanyi wanita",
      genderPria: "Penyanyi pria",
      genderDuet: "Duet pria & wanita",
      genderGrup: "Grup campuran",
      labelTempo: "Tempo",
      tempoAuto: "Sesuai artis (rentang BPM artis)",
      tempoLambat: "Lambat — 70–90 BPM",
      tempoSedang: "Sedang — 90–115 BPM",
      tempoCepat: "Cepat — 116–140 BPM",
      tempoSangatCepat: "Sangat cepat — 141–180 BPM",
      togglesLegend: "Sertakan dalam prompt",
      toggleInstruments: "Alat musik",
      toggleVocal: "Vokal",
      toggleChords: "Chord dasar",
      toggleMastering: "Mastering audio",
      toggleTempo: "Tempo (BPM)",
      toggleEra: "Era rekaman",
      toggleHint: "Minimal satu bagian (alat musik / vokal / chord dasar / mastering) harus aktif.",
      outputTitle: "3 · Hasil Prompt",
      outputAria: "Hasil prompt style",
      copyBtn: "Salin Prompt",
      exportBtn: "Unduh .txt",
      outputHint: "Tempel prompt ke Suno, Udio, atau generator musik AI lain. Format “Singkat EN” paling cocok untuk kolom <em>Style</em> Suno (di bawah 500 karakter).",
      backToCard: "↑ Kembali ke Kartu Artis Terpilih",
      suggestTitle: "Punya saran artis?",
      suggestHint: "Artis favoritmu belum ada di daftar? Tulis namanya di bawah — saranmu akan terkirim ke WhatsApp.",
      suggestNameLabel: "Nama artis / band",
      suggestNamePh: "cth: Nama artis atau band",
      suggestNoteLabel: "Catatan (opsional)",
      suggestNotePh: "cth: genre / negara asalnya",
      suggestSubmit: "Kirim via WhatsApp",
      navAria: "Navigasi utama",
      navArtists: "Artis",
      navPrompt: "Prompt",
      navRandom: "Acak",
      navRandomAria: "Acak artis",
      navTheme: "Tema",
      navThemeAria: "Ganti tema terang atau gelap",
      eraHintAuto: "Era otomatis: ",
      eraHintManual: "Era dipilih: ",
      eraHintIndoVariant: " · varian Indonesia (Keroncong / Pop Lama 50-an)",
      charCount: "{n} karakter",
      warnLong: "Jauh di atas batas Suno — potong blend / era / mood tambahan",
      warnMid: "Di atas 500 karakter — pertimbangkan tanpa blend / era agar muat di Suno",
      toastCopied: "Prompt berhasil disalin ✓",
      toastDownloaded: "File {name} berhasil diunduh ✓",
      toastRandom: "Artis acak: {name}",
      toastSuggestEmpty: "Isi nama artisnya dulu ya",
      waMessage: "Halo! Saya ingin menyarankan artis/band untuk ditambahkan ke Prompt Style Generator.\n\nNama artis: ",
      waNote: "\nCatatan: ",
      exportBlend: "ya, dengan pengaruh sekunder",
      exportIndo: "Indonesia",
      exportWorld: "Dunia",
      exportDetails: "--- RINCIAN GAYA ---",
      exportInstruments: "Alat Musik",
      exportVocals: "Vokal",
      exportChords: "Chord Dasar",
      exportEraRec: "Era Rekaman",
      exportMastering: "Mastering",
      exportTempoMood: "Tempo & Mood",
      exportSignature: "Ciri khas",
      exportGenerated: "Digenerate dengan Prompt Style Generator pada ",
      locale: "id-ID"
    },
    en: {
      docTitle: "Prompt Style Generator — Indonesian & World Artists & Bands",
      brandAria: "Prompt Style Generator — back to top",
      langSwitchAria: "Choose app language",
      themeToDark: "Switch to dark mode",
      themeToLight: "Switch to light mode",
      themeDarkTitle: "Dark mode",
      themeLightTitle: "Light mode",
      heroEyebrow: "AI Music Prompt Studio",
      heroLede: "Pick your favorite artist or band — from <strong>Indonesia</strong> to the <strong>rest of the world</strong> — then generate a style prompt covering <strong>instruments</strong>, <strong>vocals</strong>, <strong>basic chords</strong>, and <strong>audio mastering</strong> that define their sound. The prompt can be <strong>copied</strong> right away or <strong>exported</strong> to a file.",
      statArtists: "artists / bands",
      statFromIndo: "from Indonesia",
      statFromWorld: "from around the world",
      statSections: "4 prompt sections: instruments · vocals · basic chords · mastering",
      artistTitle: "1 · Choose an Artist / Band",
      filterCat: "Category",
      catAll: "All categories",
      filterCountry: "Country",
      countryAll: "All countries",
      filterEra: "Starting era",
      eraAll: "All eras",
      eraClassic: "Before 1970",
      era1970: "1970s",
      era1980: "1980s",
      era1990: "1990s",
      era2000: "2000s",
      era2010: "2010s and later",
      filterSort: "Sort by",
      sortName: "Name A–Z",
      sortOldest: "Earliest era",
      sortNewest: "Latest era",
      sortRegion: "Indonesia first",
      emptyStrong: "No matching artists.",
      emptyText: "Try changing the keyword or the category / country / era / alphabet filters above.",
      resetFilter: "Reset filters",
      searchLabel: "Search artist / band",
      searchPh: "Type an artist, band, genre, or country…",
      alphaAria: "Alphabet filter",
      alphaAll: "All",
      selectAriaPrefix: "Select ",
      showing: "Showing {n} of {total} artists",
      detailRegionEmpty: "Choose an artist in the panel above",
      detailTitleEmpty: "No artist selected yet",
      regionIndo: "Indonesia",
      regionWorld: "World",
      formTitle: "2 · Customize Prompt",
      labelBlend: "Blend with another artist (optional, secondary influence)",
      blendNone: "No blend — single artist only",
      blendGroupIndo: "Indonesia",
      blendGroupWorld: "World",
      labelEra: "Recording era / decade (production character)",
      eraOptAuto: "Automatic — match the artist's era",
      eraOpt1940: "Before the 1950s — Vintage Jazz / Crooner",
      eraOpt1950: "1950s — Doo-Wop / Rock & Roll / Keroncong",
      eraOpt1960: "1960s — Motown / British Invasion / Psychedelic",
      eraOpt1970: "1970s — Disco / Classic Rock / Analog Funk",
      eraOpt1980: "1980s — City Pop / Synth-Pop / New Wave",
      eraOpt1990: "1990s — Grunge / Britpop / '90s R&B",
      eraOpt2000: "2000s — Pop Punk / Nu-Metal / Digital R&B",
      eraOpt2010: "2010s — EDM / Indie Pop / Streaming Era",
      eraOpt2020: "2020s — Hyperpop / Bedroom Pop / Retro Modern",
      labelFormat: "Prompt format",
      fmtSuno: "Short EN — Suno/Udio",
      fmtFullEn: "Full EN",
      fmtFullId: "Full ID",
      labelVocalLang: "Vocal language",
      vocalAuto: "Match the artist",
      vocalIndo: "Indonesian",
      vocalEnglish: "English",
      vocalInstrumental: "Instrumental (no vocals)",
      labelMood: "Additional mood (optional)",
      moodNone: "No addition",
      moodEnerjik: "More energetic",
      moodMelankolis: "More melancholic",
      moodCeria: "More cheerful",
      moodIntim: "Intimate / acoustic",
      moodGelap: "Dark cinematic",
      moodEpik: "Epic and grand",
      moodSedih: "Sad",
      moodMarah: "Angry",
      moodBahagia: "Happy",
      moodJatuhCinta: "In Love",
      moodPatahHati: "Heartbroken",
      labelGender: "Singer gender",
      genderAuto: "Match the artist's signature",
      genderWanita: "Female singer",
      genderPria: "Male singer",
      genderDuet: "Male & female duet",
      genderGrup: "Mixed group",
      labelTempo: "Tempo",
      tempoAuto: "Match the artist (artist's BPM range)",
      tempoLambat: "Slow — 70–90 BPM",
      tempoSedang: "Medium — 90–115 BPM",
      tempoCepat: "Fast — 116–140 BPM",
      tempoSangatCepat: "Very fast — 141–180 BPM",
      togglesLegend: "Include in the prompt",
      toggleInstruments: "Instruments",
      toggleVocal: "Vocals",
      toggleChords: "Basic chords",
      toggleMastering: "Audio mastering",
      toggleTempo: "Tempo (BPM)",
      toggleEra: "Recording era",
      toggleHint: "At least one section (instruments / vocals / basic chords / mastering) must be enabled.",
      outputTitle: "3 · Prompt Result",
      outputAria: "Style prompt result",
      copyBtn: "Copy Prompt",
      exportBtn: "Download .txt",
      outputHint: "Paste the prompt into Suno, Udio, or any other AI music generator. The “Short EN” format works best for Suno's <em>Style</em> field (under 500 characters).",
      backToCard: "↑ Back to the Selected Artist Card",
      suggestTitle: "Have an artist suggestion?",
      suggestHint: "Your favorite artist isn't listed yet? Write their name below — your suggestion will be sent via WhatsApp.",
      suggestNameLabel: "Artist / band name",
      suggestNamePh: "e.g. Artist or band name",
      suggestNoteLabel: "Note (optional)",
      suggestNotePh: "e.g. genre / country of origin",
      suggestSubmit: "Send via WhatsApp",
      navAria: "Main navigation",
      navArtists: "Artists",
      navPrompt: "Prompt",
      navRandom: "Random",
      navRandomAria: "Random artist",
      navTheme: "Theme",
      navThemeAria: "Switch light or dark theme",
      eraHintAuto: "Automatic era: ",
      eraHintManual: "Selected era: ",
      eraHintIndoVariant: " · Indonesian variant (Keroncong / Classic 50s Pop)",
      charCount: "{n} characters",
      warnLong: "Well over Suno's limit — trim blend / era / extra mood",
      warnMid: "Over 500 characters — consider dropping blend / era to fit Suno",
      toastCopied: "Prompt copied ✓",
      toastDownloaded: "File {name} downloaded ✓",
      toastRandom: "Random artist: {name}",
      toastSuggestEmpty: "Please enter the artist's name first",
      waMessage: "Hello! I'd like to suggest an artist/band to add to Prompt Style Generator.\n\nArtist name: ",
      waNote: "\nNote: ",
      exportBlend: "yes, with secondary influence",
      exportIndo: "Indonesia",
      exportWorld: "World",
      exportDetails: "--- STYLE DETAILS ---",
      exportInstruments: "Instruments",
      exportVocals: "Vocals",
      exportChords: "Basic Chords",
      exportEraRec: "Recording Era",
      exportMastering: "Mastering",
      exportTempoMood: "Tempo & Mood",
      exportSignature: "Signature elements",
      exportGenerated: "Generated with Prompt Style Generator on ",
      locale: "en-US"
    }
  };
  function t(key) {
    var dict = I18N[lang] || I18N.id;
    return dict[key] != null ? dict[key] : (I18N.id[key] != null ? I18N.id[key] : key);
  }
  function tf(key, vars) {
    return t(key).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] != null ? vars[k] : m;
    });
  }

  /* ---------- Elemen ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    stats: $("statsBar"), grid: $("artistGrid"), empty: $("emptyState"), count: $("resultCount"),
    search: $("searchInput"), alphaBar: $("alphaBar"),
    cat: $("catSelect"), country: $("countrySelect"), era: $("eraSelect"), sort: $("sortSelect"),
    resetBtn: $("resetFilterBtn"),
    avatar: $("detailAvatar"), region: $("detailRegion"), title: $("detailTitle"), sub: $("detailSub"),
    desc: $("detailDesc"),
    blend: $("blendSelect"), eraStyle: $("eraStyleSelect"), eraHint: $("eraHint"),
    format: $("formatSelect"), vocalLang: $("vocalLangSelect"), extraMood: $("extraMoodSelect"),
    gender: $("vocalGenderSelect"), tempo: $("tempoSelect"),
    incI: $("incInstruments"), incV: $("incVocal"), incChords: $("incChords"), incM: $("incMastering"), incBpm: $("incBpm"), incEra: $("incEra"),
    toggleHint: $("toggleHint"), output: $("promptOutput"), charCount: $("charCount"), lenWarn: $("lenWarn"),
    copy: $("copyBtn"), expTxt: $("exportTxtBtn"), themeBtn: $("themeBtn"),
    backToCard: $("backToCardBtn"),
    toast: $("toast")
  };

  /* ---------- State ---------- */
  var state = {
    selectedId: "slank",
    alpha: "all"
  };

  var EXTRA_MOODS = {
    energik:    { id: "lebih enerjik dan bertenaga",       en: "more energetic and powerful" },
    melankolis: { id: "lebih melankolis dan sendu",        en: "more melancholic and wistful" },
    ceria:      { id: "lebih ceria dan ringan",            en: "more cheerful and light" },
    intim:      { id: "intim dan akustik, dekat dan hangat", en: "intimate and acoustic, close and warm" },
    gelap:      { id: "lebih gelap dan sinematik",         en: "darker and more cinematic" },
    epik:       { id: "lebih epik dan megah",              en: "more epic and grand" },
    sedih:      { id: "lebih sedih dan pilu",              en: "sadder and more sorrowful" },
    marah:      { id: "lebih marah dan agresif",           en: "angrier and more aggressive" },
    bahagia:    { id: "lebih bahagia dan gembira",         en: "happier and more joyful" },
    "jatuh-cinta": { id: "bernuansa jatuh cinta, romantis dan manis", en: "romantic and lovestruck" },
    "patah-hati":  { id: "bernuansa patah hati, kecewa dan getir",   en: "heartbroken, hurt and bittersweet" }
  };

  /* Tempo absolut menimpa rentang BPM artis bila dipilih (toggle Tempo tetap berlaku) */
  var TEMPOS = {
    lambat:        { range: "70–90 BPM",   id: "tempo lambat",        en: "slow tempo" },
    sedang:        { range: "90–115 BPM",  id: "tempo sedang",        en: "medium tempo" },
    cepat:         { range: "116–140 BPM", id: "tempo cepat",         en: "fast tempo" },
    "sangat-cepat": { range: "141–180 BPM", id: "tempo sangat cepat", en: "very fast tempo" }
  };
  function tempoText(a, o, en) {
    var t = TEMPOS[o.tempo];
    if (!t) return a.bpm;
    return en ? t.en + " (" + t.range + ")" : t.id + " (" + t.range + ")";
  }

  var PALETTE = ["#c8502e", "#207567", "#a67c1b", "#38618c", "#8c4a6e",
                 "#4e7a3a", "#9c3848", "#2f6f6a", "#b5651d", "#5b7c99"];

  /* Bendera negara asal artis (kunci sesuai field country di data.js) */
  var FLAG_MAP = {
    "Indonesia": "🇮🇩", "Amerika Serikat": "🇺🇸", "Australia": "🇦🇺", "Belanda": "🇳🇱",
    "Filipina": "🇵🇭", "India": "🇮🇳", "Inggris": "🇬🇧", "Inggris / Albania": "🇬🇧🇦🇱",
    "Irlandia": "🇮🇪", "Italia": "🇮🇹", "Jamaika": "🇯🇲", "Jepang": "🇯🇵", "Jepang / AS": "🇯🇵🇺🇸",
    "Jerman": "🇩🇪", "Kanada": "🇨🇦", "Kolombia": "🇨🇴", "Korea Selatan": "🇰🇷",
    "Korea Selatan / AS": "🇰🇷🇺🇸", "Prancis": "🇫🇷", "Puerto Riko": "🇵🇷", "Singapura": "🇸🇬",
    "Swedia": "🇸🇪", "Taiwan": "🇹🇼", "Thailand": "🇹🇭", "Thailand / AS": "🇹🇭🇺🇸",
    "Norwegia": "🇳🇴", "Rusia": "🇷🇺", "Denmark": "🇩🇰", "Brasil": "🇧🇷", "Meksiko": "🇲🇽",
    "Spanyol": "🇪🇸", "Austria": "🇦🇹", "Turki": "🇹🇷", "Barbados": "🇧🇧",
    "Inggris / Amerika Serikat": "🇬🇧🇺🇸"
  };
  function flagFor(country) { return FLAG_MAP[country] || "🌐"; }

  /* Warna dominan bendera negara asal (kunci sama dengan FLAG_MAP) — dipakai untuk avatar dan aksen kartu */
  var FLAG_COLORS = {
    "Indonesia": "#c1272d", "Amerika Serikat": "#3c3b6e", "Australia": "#00247d", "Belanda": "#21468b",
    "Filipina": "#0038a8", "India": "#0d7a06", "Inggris": "#012169", "Inggris / Albania": "#012169",
    "Irlandia": "#0f8a54", "Italia": "#007a3d", "Jamaika": "#008037", "Jepang": "#bc002d", "Jepang / AS": "#bc002d",
    "Jerman": "#dd0000", "Kanada": "#d52b1e", "Kolombia": "#003893", "Korea Selatan": "#cd2e3a",
    "Korea Selatan / AS": "#cd2e3a", "Prancis": "#0055a4", "Puerto Riko": "#0050a0", "Singapura": "#d92335",
    "Swedia": "#006aa7", "Taiwan": "#d90000", "Thailand": "#a51931", "Thailand / AS": "#a51931",
    "Norwegia": "#ba0c2f", "Rusia": "#0039a6", "Denmark": "#c8102e", "Brasil": "#008a35", "Meksiko": "#006847",
    "Spanyol": "#aa151b", "Austria": "#ed2939", "Turki": "#e30a17", "Barbados": "#00267f",
    "Inggris / Amerika Serikat": "#012169"
  };
  function flagColor(country) { return FLAG_COLORS[country] || colorFor(country); }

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
    function lettersOf(word) { return word.match(/[\p{L}]/gu) || []; }
    if (words.length >= 2) {
      return ((lettersOf(words[0])[0] || "") + (lettersOf(words[1])[0] || "")).toUpperCase();
    }
    return lettersOf(words[0] || "?").slice(0, 2).join("").toUpperCase() || "?";
  }
  /* Isi avatar dengan foto artis/band; fallback ke inisial bila foto tidak tersedia/gagal dimuat */
  function fillAvatar(el, a) {
    el.innerHTML = "";
    el.style.background = flagColor(a.country);
    var url = ARTIST_IMAGES[a.id];
    if (!url) { el.textContent = initials(a.name); return; }
    var img = document.createElement("img");
    img.src = url;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", function () {
      img.remove();
      el.textContent = initials(a.name);
    });
    el.appendChild(img);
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
      "<li><strong>" + ARTISTS.length + "</strong> " + t("statArtists") + "</li>" +
      "<li><strong>" + indo + "</strong> " + t("statFromIndo") + "</li>" +
      "<li><strong>" + dunia + "</strong> " + t("statFromWorld") + "</li>" +
      "<li>" + t("statSections") + "</li>";
  }

  function populateCategories() {
    var keep = els.cat.value || "all";
    var cats = Array.from(new Set(ARTISTS.map(function (a) { return a.cat; })))
      .sort(function (a, b) { return a.localeCompare(b, "id"); });
    els.cat.innerHTML = "";
    var all = document.createElement("option");
    all.value = "all"; all.textContent = t("catAll");
    els.cat.appendChild(all);
    cats.forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c; opt.textContent = c;
      els.cat.appendChild(opt);
    });
    els.cat.value = cats.indexOf(keep) >= 0 ? keep : "all";
  }

  /* Opsi negara dari semua artis; urut jumlah artis terbanyak dulu */
  function populateCountries() {
    var keep = els.country.value || "all";
    var counts = {};
    ARTISTS.forEach(function (a) {
      counts[a.country] = (counts[a.country] || 0) + 1;
    });
    var countries = Object.keys(counts).sort(function (x, y) {
      return counts[y] - counts[x] || x.localeCompare(y, "id");
    });
    els.country.innerHTML = "";
    var all = document.createElement("option");
    all.value = "all"; all.textContent = t("countryAll");
    els.country.appendChild(all);
    countries.forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c; opt.textContent = flagFor(c) + " " + c + " (" + counts[c] + ")";
      els.country.appendChild(opt);
    });
    els.country.value = counts[keep] ? keep : "all";
  }

  function populateBlend(currentValue) {
    var keep = currentValue || "";
    els.blend.innerHTML = "";
    var none = document.createElement("option");
    none.value = ""; none.textContent = t("blendNone");
    els.blend.appendChild(none);
    ["indonesia", "dunia"].forEach(function (region) {
      var group = document.createElement("optgroup");
      group.label = region === "indonesia" ? t("blendGroupIndo") : t("blendGroupWorld");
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
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function eraMatches(a, val) {
    if (val === "all") return true;
    if (val === "classic") return a.start < 1970;
    var y = parseInt(val, 10);
    if (val === "2010") return a.start >= 2010;
    return a.start >= y && a.start < y + 10;
  }

  function filteredArtists() {
    var q = norm(els.search ? els.search.value.trim() : "");
    var list = ARTISTS.filter(function (a) {
      if (q) {
        var hay = norm(a.name + " " + a.country + " " + a.city + " " + a.genre + " " + a.cat + " " + (a.tags || []).join(" "));
        if (hay.indexOf(q) === -1) return false;
      }
      if (state.alpha !== "all") {
        var ch = norm(a.name).charAt(0).toUpperCase();
        var key = /^[A-Z]$/.test(ch) ? ch : "#";
        if (key !== state.alpha) return false;
      }
      if (els.cat.value !== "all" && a.cat !== els.cat.value) return false;
      if (els.country.value !== "all" && a.country !== els.country.value) return false;
      if (!eraMatches(a, els.era.value)) return false;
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

  function letterOf(name) {
    var ch = norm(name).charAt(0).toUpperCase();
    return /^[A-Z]$/.test(ch) ? ch : "#";
  }

  /* Pilihan alfabet di atas daftar artis: Semua, A–Z (huruf tanpa artis dinonaktifkan), # bila ada */
  function populateAlphaBar() {
    if (!els.alphaBar) return;
    var available = {};
    ARTISTS.forEach(function (a) { available[letterOf(a.name)] = true; });
    var keys = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    if (available["#"]) keys.push("#");
    if (state.alpha !== "all" && !available[state.alpha]) state.alpha = "all";
    els.alphaBar.innerHTML = "";
    var allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "alpha-btn" + (state.alpha === "all" ? " active" : "");
    allBtn.textContent = t("alphaAll");
    allBtn.setAttribute("data-alpha", "all");
    allBtn.setAttribute("aria-pressed", state.alpha === "all" ? "true" : "false");
    els.alphaBar.appendChild(allBtn);
    keys.forEach(function (k) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "alpha-btn" + (state.alpha === k ? " active" : "");
      btn.textContent = k;
      btn.setAttribute("data-alpha", k);
      btn.setAttribute("aria-pressed", state.alpha === k ? "true" : "false");
      if (!available[k]) btn.disabled = true;
      els.alphaBar.appendChild(btn);
    });
    els.alphaBar.querySelectorAll(".alpha-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-alpha");
        if (state.alpha === val) return;
        state.alpha = val;
        els.alphaBar.querySelectorAll(".alpha-btn").forEach(function (b) {
          var active = b.getAttribute("data-alpha") === state.alpha;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderCards();
      });
    });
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
      card.setAttribute("aria-label", t("selectAriaPrefix") + a.name);
      card.dataset.id = a.id;
      card.style.setProperty("--flag", flagColor(a.country));

      var top = document.createElement("div"); top.className = "card-top";
      var av = document.createElement("div"); av.className = "avatar";
      fillAvatar(av, a);
      var head = document.createElement("div");
      var h = document.createElement("h3"); h.textContent = a.name;
      var origin = document.createElement("p"); origin.className = "origin";
      origin.textContent = a.country + " · " + a.city;
      head.appendChild(h); head.appendChild(origin);
      top.appendChild(av); top.appendChild(head);

      var genre = document.createElement("p"); genre.className = "card-genre"; genre.textContent = a.genre;
      var era = document.createElement("p"); era.className = "card-era"; era.textContent = a.era;

      var badge = document.createElement("span");
      badge.className = "region-badge";
      badge.textContent = flagFor(a.country);
      badge.title = a.country;
      badge.setAttribute("aria-label", a.country);

      card.appendChild(top); card.appendChild(genre); card.appendChild(era);
      card.appendChild(badge);

      card.addEventListener("click", function () { selectArtist(a.id, false); scrollToPromptResult(); });
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); selectArtist(a.id, false); scrollToPromptResult(); }
      });
      els.grid.appendChild(card);
    });
    els.empty.hidden = list.length > 0;
    els.count.textContent = tf("showing", { n: list.length, total: ARTISTS.length });
  }

  function resetFilters() {
    if (els.search) els.search.value = "";
    state.alpha = "all";
    populateAlphaBar();
    els.cat.value = "all";
    els.country.value = "all";
    els.era.value = "all";
    els.sort.value = "name";
    populateCountries();
    renderCards();
  }

  /* ---------- Detail artis ---------- */
  function renderDetail() {
    var a = byId(state.selectedId);
    if (!a) return;
    fillAvatar(els.avatar, a);
    els.region.textContent = (a.region === "indonesia" ? t("regionIndo") : t("regionWorld")) + " · " + a.country + " · " + a.city;
    els.title.textContent = a.name;
    els.sub.textContent = a.genre + " — " + a.era;
    els.desc.textContent = a.desc;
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
      vocalGender: els.gender.value,
      tempo: els.tempo.value,
      extraMood: els.extraMood.value,
      era: els.eraStyle.value,
      incI: els.incI.checked, incV: els.incV.checked, incChords: els.incChords.checked,
      incM: els.incM.checked, incBpm: els.incBpm.checked, incEra: els.incEra.checked
    };
  }
  function hasSection(o) { return o.incI || o.incV || o.incChords || o.incM; }

  /* Era/dekade otomatis dari tahun mulai artis; sebelum 1950-an masuk preset 1940 */
  function eraKeyFor(a) {
    var y = parseInt(a && a.start, 10);
    if (isNaN(y)) return null;
    if (y < 1950) return "1940";
    var dec = Math.floor(y / 10) * 10;
    if (dec > 2020) dec = 2020;
    return String(dec);
  }
  function eraPreset(a, o) {
    if (!o.incEra) return null;
    var key = o.era && o.era !== "auto" ? o.era : eraKeyFor(a);
    var p = key ? ERAS[key] : null;
    if (!p) return null;
    /* Varian Keroncong / Pop Lama 1950-an untuk artis Indonesia */
    var indoVariant = key === "1950" && a.region === "indonesia" && !!p.enIndo;
    return {
      key: key, label: p.label, indoVariant: indoVariant,
      en: indoVariant ? p.enIndo : p.en,
      id: indoVariant ? (p.idIndo || p.id) : p.id
    };
  }
  function eraText(a, o, en) {
    var e = eraPreset(a, o);
    if (!e) return "";
    var text = en ? e.en : e.id;
    if (!text) return "";
    /* Instrumental murni: buang frasa vokal dari deskripsi era agar tidak bertentangan */
    if (o.vocalLang === "instrumental") {
      text = text.split(", ").filter(function (part) {
        return en
          ? !/\b(vocal|vocals|crooner|crooning|falsetto|choir|singing|rap)\b/i.test(part)
          : !/\b(vokal|vokalis|falseto|crooner|rap)\b/i.test(part);
      }).join(", ");
    }
    return text;
  }

  function replaceWord(text, from, to) {
    return text.replace(new RegExp("\\b" + from + "\\b", "gi"), function (m) {
      if (m === m.toUpperCase() && m !== m.toLowerCase()) return to.toUpperCase();
      return m.charAt(0) === m.charAt(0).toUpperCase() ? cap(to) : to;
    });
  }
  function swapWords(text, a, b) {
    var tmp = "swaptmpword";
    return replaceWord(replaceWord(replaceWord(text, a, tmp), b, a), tmp, b);
  }
  function artistGender(a) {
    var text = (a.vocal + " " + a.vocalEn).toLowerCase();
    var female = (text.match(/\bwanita\b/g) || []).length + (text.match(/\bfemale\b/g) || []).length;
    var male = (text.match(/\bpria\b/g) || []).length + (text.match(/\bmale\b/g) || []).length;
    if (female > male) return "wanita";
    if (male > female) return "pria";
    return null;
  }
  /* Gender pilihan pengguna: wanita/pria menimpa gender artis (termasuk jenis suara tenor/soprano/alto/bariton bila berlawanan) */
  function applyGender(a, gender, en) {
    var base = en ? a.vocalEn : a.vocal;
    if (!gender || gender === "auto") return base;
    if (gender === "duet") return en
      ? "male and female duet vocals taking turns, " + base
      : "vokal duet pria dan wanita bergantian, " + base;
    if (gender === "grup") return en
      ? "mixed male and female group vocals singing together, " + base
      : "vokal grup campuran pria dan wanita berpadu, " + base;
    var primary = artistGender(a);
    if (primary === gender) return base;
    if (!primary) return (en
      ? (gender === "wanita" ? "female lead vocals, " : "male lead vocals, ")
      : (gender === "wanita" ? "vokal wanita, " : "vokal pria, ")) + base;
    var out = base;
    if (en) {
      out = swapWords(out, "male", "female");
      if (gender === "wanita") {
        out = replaceWord(out, "tenor", "soprano");
        out = replaceWord(out, "baritone", "alto");
      } else {
        out = replaceWord(out, "mezzo-soprano", "tenor");
        out = replaceWord(out, "soprano", "tenor");
        out = replaceWord(out, "alto", "tenor");
      }
      /* Rapikan urutan khas Inggris: "soprano female vocals" -> "female soprano vocals" */
      out = out.replace(/\b(tenor|alto|soprano|baritone) (male|female) vocals\b/gi, "$2 $1 vocals");
    } else {
      out = swapWords(out, "pria", "wanita");
      if (gender === "wanita") {
        out = replaceWord(out, "tenor", "soprano");
        out = replaceWord(out, "bariton", "alto");
      } else {
        out = replaceWord(out, "mezzo-sopran", "tenor");
        out = replaceWord(out, "mezzosopran", "tenor");
        out = replaceWord(out, "soprano", "tenor");
        out = replaceWord(out, "alto", "tenor");
      }
    }
    return out;
  }

  function vocalDesc(a, lang, en, gender) {
    if (lang === "instrumental") {
      return en ? "no vocals, instrumental only" : "instrumental murni, tanpa vokal sama sekali";
    }
    var base = applyGender(a, gender, en);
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
      var eraEn = eraText(a, o, true);
      if (eraEn) parts.push(eraEn);
      if (o.incI) {
        parts.push(a.instrumentsEn);
        if (b) parts.push("secondary influence: " + b.instrumentsEn);
      }
      if (o.incV) {
        parts.push(vocalDesc(a, o.vocalLang, true, o.vocalGender));
        if (b) parts.push("secondary vocal colour: " + vocalDesc(b, o.vocalLang, true));
      }
      if (o.incChords && a.chords) {
        parts.push("basic chord progression " + a.chords);
        if (b && b.chords && b.chords !== a.chords) {
          parts.push("secondary basic chords: " + b.chords);
        }
      }
      parts.push(moodText(a, o, true) + " mood");
      if (o.incBpm) parts.push(tempoText(a, o, true));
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
    var eraFull = eraText(a, o, en);
    if (eraFull) L.push((en ? "Recording Style: " : "Gaya Era Rekaman: ") + cap(eraFull) + ".");
    L.push("");

    if (o.incI) {
      L.push(en ? "Instruments:" : "Alat Musik:");
      L.push("  " + cap(en ? a.instrumentsEn : a.instruments) + ".");
      if (b) L.push("  " + (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? b.instrumentsEn : b.instruments) + ".");
    }
    if (o.incV) {
      L.push(en ? "Vocals:" : "Vokal:");
      L.push("  " + cap(vocalDesc(a, o.vocalLang, en, o.vocalGender)) + ".");
      if (b && o.vocalLang !== "instrumental") L.push("  " +
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(vocalDesc(b, o.vocalLang, en)) + ".");
    }
    if (o.incChords && a.chords) {
      L.push(en ? "Basic Chords:" : "Chord Dasar:");
      L.push("  " + (en
        ? "Basic chord progression commonly used in this style: " + a.chords + "."
        : "Progresi chord dasar yang umum digunakan dalam gaya ini: " + a.chords + "."));
      if (b && b.chords && b.chords !== a.chords) L.push("  " +
        (en ? "Blend influence (basic chords): " : "Pengaruh blend (chord dasar): ") +
        b.chords + ".");
    }
    if (o.incM) {
      L.push(en ? "Audio Mastering:" : "Mastering Audio:");
      L.push("  " + cap(en ? (preset.en || a.mastering) : (preset.id || a.mastering)) + ".");
      if (b && b.mastering !== a.mastering && bPreset) L.push("  " +
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? (bPreset.en || b.mastering) : (bPreset.id || b.mastering)) + ".");
    }
    L.push(en ? "Tempo & Mood:" : "Tempo & Mood:");
    L.push("  " + moodText(a, o, en) + (o.incBpm ? " · " + tempoText(a, o, en) : "") + ".");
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

    /* Info era terpilih (otomatis atau manual) */
    var ep = eraPreset(a, o);
    if (ep) {
      els.eraHint.hidden = false;
      els.eraHint.textContent = (o.era === "auto" ? t("eraHintAuto") : t("eraHintManual")) + ep.label +
        (ep.indoVariant ? t("eraHintIndoVariant") : "");
    } else {
      els.eraHint.hidden = true;
      els.eraHint.textContent = "";
    }

    var len = prompt.length;
    els.charCount.textContent = tf("charCount", { n: len });
    els.lenWarn.hidden = true; els.lenWarn.className = "warn-badge";
    if (o.format === "suno" && len > 500) {
      els.lenWarn.hidden = false;
      if (len > 1000) {
        els.lenWarn.classList.add("danger");
        els.lenWarn.textContent = t("warnLong");
      } else {
        els.lenWarn.textContent = t("warnMid");
      }
    }

    var ok = hasSection(o);
    els.toggleHint.hidden = ok;
    [els.copy, els.expTxt].forEach(function (btn) { btn.disabled = !ok; });
  }

  /* ---------- Salin & export ---------- */
  function copyPrompt() {
    var text = els.output.value;
    function done() { toast(t("toastCopied")); }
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
    toast(tf("toastDownloaded", { name: filename }));
  }

  function currentExportData() {
    var a = byId(state.selectedId);
    var b = els.blend.value ? byId(els.blend.value) : null;
    var o = getOptions();
    return { artist: a, blend: b, options: o, preset: PRESETS[a.mastering] || {}, prompt: els.output.value };
  }

  function exportTxt() {
    var d = currentExportData(); var a = d.artist;
    var en = lang === "en";
    function head(label, value) { return label.padEnd(11) + ": " + value; }
    function row(label, value) { return label.padEnd(15) + ": " + value; }
    var lines = [
      "PROMPT STYLE",
      head(en ? "Region" : "Wilayah", a.country + " · " + a.city + " (" + (a.region === "indonesia" ? t("exportIndo") : t("exportWorld")) + ")"),
      head("Genre", a.genre),
      head("Era", a.era),
      head(en ? "Category" : "Kategori", a.cat)
    ];
    if (d.blend) lines.push(head("Blend", t("exportBlend")));
    lines.push("", "--- PROMPT ---", d.prompt, "",
      t("exportDetails"),
      row(t("exportInstruments"), cap(en ? a.instrumentsEn : a.instruments) + "."),
      row(t("exportVocals"), cap(vocalDesc(a, d.options.vocalLang, en, d.options.vocalGender)) + "."),
      row(t("exportChords"), a.chords ? a.chords + "." : "-"),
      row(t("exportEraRec"), (function () {
        var et = eraText(a, d.options, en);
        return et ? cap(et) + "." : "-";
      })()),
      row(t("exportMastering"), cap(en ? (d.preset.en || a.mastering) : (d.preset.id || a.mastering)) + "."),
      row(t("exportTempoMood"), tempoText(a, d.options, en) + " · " + moodText(a, d.options, en)),
      row(t("exportSignature"), (a.tags || []).join(", ")),
      "",
      t("exportGenerated") + new Date().toLocaleString(t("locale"))
    );
    download("prompt-" + slug(a.name) + ".txt", lines.join("\n"), "text/plain");
  }

  /* ---------- Event ---------- */
  [els.cat, els.country, els.era, els.sort].forEach(function (el) { el.addEventListener("change", renderCards); });
  if (els.search) els.search.addEventListener("input", renderCards);
  els.resetBtn.addEventListener("click", resetFilters);

  /* Acak artis — tombolnya ada di bottom navbar mobile (#randomNavBtn) */
  function randomArtist() {
    resetFilters();
    var pick = ARTISTS[Math.floor(Math.random() * ARTISTS.length)];
    selectArtist(pick.id, true);
    toast(tf("toastRandom", { name: pick.name }));
  }

  [els.blend, els.eraStyle, els.format, els.vocalLang, els.extraMood, els.gender, els.tempo,
   els.incI, els.incV, els.incChords, els.incM, els.incBpm, els.incEra].forEach(function (el) {
    el.addEventListener("change", generate);
  });
  $("genForm").addEventListener("submit", function (ev) { ev.preventDefault(); });

  els.copy.addEventListener("click", copyPrompt);
  els.expTxt.addEventListener("click", exportTxt);

  /* Kotak saran artis -> WhatsApp */
  var WA_NUMBER = "6288224553181";
  $("suggestForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var nameInput = $("suggestionName");
    var name = nameInput.value.trim();
    if (!name) {
      toast(t("toastSuggestEmpty"));
      nameInput.focus();
      return;
    }
    var note = $("suggestionNote").value.trim();
    var message = t("waMessage") + name + (note ? t("waNote") + note : "");
    window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(message), "_blank", "noopener");
  });
  els.backToCard.addEventListener("click", scrollToSelectedCard);

  /* ---------- Tema terang/gelap (class 'dark' di <html>, diterapkan sebelum render oleh skrip di <head>) ---------- */
  function syncThemeBtn() {
    var dark = document.documentElement.classList.contains("dark");
    els.themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    els.themeBtn.setAttribute("aria-label", dark ? t("themeToLight") : t("themeToDark"));
    els.themeBtn.title = dark ? t("themeLightTitle") : t("themeDarkTitle");
  }
  els.themeBtn.addEventListener("click", function () {
    var dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem("prompt-theme", dark ? "dark" : "light"); } catch (e) { /* abaikan */ }
    syncThemeBtn();
  });
  var themeNavBtn = document.getElementById("themeNavBtn");
  if (themeNavBtn) themeNavBtn.addEventListener("click", function () { els.themeBtn.click(); });
  var randomNavBtn = document.getElementById("randomNavBtn");
  if (randomNavBtn) randomNavBtn.addEventListener("click", randomArtist);

  /* ---------- Bahasa aplikasi: terapkan teks statis + render ulang bagian dinamis ---------- */
  function applyStaticLang() {
    document.documentElement.lang = lang;
    document.title = t("docTitle");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      el.placeholder = t(el.getAttribute("data-i18n-ph"));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
  }
  function syncLangBtns() {
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      var active = btn.getAttribute("data-lang") === lang;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("active", active);
    });
  }
  function applyLanguage() {
    applyStaticLang();
    syncLangBtns();
    syncThemeBtn();
    renderStats();
    populateCategories();
    populateCountries();
    populateAlphaBar();
    if (!byId(state.selectedId)) state.selectedId = ARTISTS[0] && ARTISTS[0].id;
    populateBlend(els.blend.value);
    renderCards();
    renderDetail();
    generate();
  }
  document.querySelectorAll(".lang-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = btn.getAttribute("data-lang") === "en" ? "en" : "id";
      if (next === lang) return;
      lang = next;
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* abaikan */ }
      applyLanguage();
    });
  });

  /* ---------- Init ---------- */
  applyLanguage();
})();
