(function () {
  "use strict";

  var ARTISTS = window.ARTISTS || [];
  var PRESETS = window.MASTERING_PRESETS || {};
  var ERAS = window.ERA_PRESETS || {};

  /* ---------- Elemen ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    stats: $("statsBar"), grid: $("artistGrid"), empty: $("emptyState"), count: $("resultCount"),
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
    selectedId: "slank"
  };

  var EXTRA_MOODS = {
    energik:    { id: "lebih enerjik dan bertenaga",       en: "more energetic and powerful" },
    melankolis: { id: "lebih melankolis dan sendu",        en: "more melancholic and wistful" },
    ceria:      { id: "lebih ceria dan ringan",            en: "more cheerful and light" },
    intim:      { id: "intim dan akustik, dekat dan hangat", en: "intimate and acoustic, close and warm" },
    gelap:      { id: "lebih gelap dan sinematik",         en: "darker and more cinematic" },
    epik:       { id: "lebih epik dan megah",              en: "more epic and grand" }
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
      "<li>4 bagian prompt: alat musik · vokal · chord dasar · mastering</li>";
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
    all.value = "all"; all.textContent = "Semua negara";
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
    var list = ARTISTS.filter(function (a) {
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
      card.style.setProperty("--flag", flagColor(a.country));

      var top = document.createElement("div"); top.className = "card-top";
      var av = document.createElement("div"); av.className = "avatar";
      av.style.background = flagColor(a.country); av.textContent = initials(a.name);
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
    els.count.textContent = "Menampilkan " + list.length + " dari " + ARTISTS.length + " artis";
  }

  function resetFilters() {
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
    els.avatar.textContent = initials(a.name);
    els.avatar.style.background = flagColor(a.country);
    els.region.textContent = (a.region === "indonesia" ? "Indonesia" : "Dunia") + " · " + a.country + " · " + a.city;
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
      els.eraHint.textContent = (o.era === "auto" ? "Era otomatis: " : "Era dipilih: ") + ep.label +
        (ep.indoVariant ? " · varian Indonesia (Keroncong / Pop Lama 50-an)" : "");
    } else {
      els.eraHint.hidden = true;
      els.eraHint.textContent = "";
    }

    var len = prompt.length;
    els.charCount.textContent = len + " karakter";
    els.lenWarn.hidden = true; els.lenWarn.className = "warn-badge";
    if (o.format === "suno" && len > 500) {
      els.lenWarn.hidden = false;
      if (len > 1000) {
        els.lenWarn.classList.add("danger");
        els.lenWarn.textContent = "Jauh di atas batas Suno — potong blend / era / mood tambahan";
      } else {
        els.lenWarn.textContent = "Di atas 500 karakter — pertimbangkan tanpa blend / era agar muat di Suno";
      }
    }

    var ok = hasSection(o);
    els.toggleHint.hidden = ok;
    [els.copy, els.expTxt].forEach(function (btn) { btn.disabled = !ok; });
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
      "Vokal          : " + cap(vocalDesc(a, d.options.vocalLang, false, d.options.vocalGender)) + ".",
      "Chord Dasar    : " + (a.chords ? a.chords + "." : "-"),
      "Era Rekaman    : " + (function () {
        var et = eraText(a, d.options, false);
        return et ? cap(et) + "." : "-";
      })(),
      "Mastering      : " + cap(d.preset.id || a.mastering) + ".",
      "Tempo & Mood   : " + tempoText(a, d.options, false) + " · " + a.mood,
      "Ciri khas      : " + (a.tags || []).join(", "),
      "",
      "Digenerate dengan Prompt Style Generator pada " + new Date().toLocaleString("id-ID")
    );
    download("prompt-" + slug(a.name) + ".txt", lines.join("\n"), "text/plain");
  }

  /* ---------- Event ---------- */
  [els.cat, els.country, els.era, els.sort].forEach(function (el) { el.addEventListener("change", renderCards); });
  els.resetBtn.addEventListener("click", resetFilters);

  /* Acak artis — tombolnya ada di bottom navbar mobile (#randomNavBtn) */
  function randomArtist() {
    resetFilters();
    var pick = ARTISTS[Math.floor(Math.random() * ARTISTS.length)];
    selectArtist(pick.id, true);
    toast("Artis acak: " + pick.name);
  }

  [els.blend, els.eraStyle, els.format, els.vocalLang, els.extraMood, els.gender, els.tempo,
   els.incI, els.incV, els.incChords, els.incM, els.incBpm, els.incEra].forEach(function (el) {
    el.addEventListener("change", generate);
  });
  $("genForm").addEventListener("submit", function (ev) { ev.preventDefault(); });

  els.copy.addEventListener("click", copyPrompt);
  els.expTxt.addEventListener("click", exportTxt);

  /* Kotak saran artis -> WhatsApp (nomor tujuan 088224553181 dalam format internasional) */
  var WA_NUMBER = "6288224553181";
  $("suggestForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var nameInput = $("suggestionName");
    var name = nameInput.value.trim();
    if (!name) {
      toast("Isi nama artisnya dulu ya");
      nameInput.focus();
      return;
    }
    var note = $("suggestionNote").value.trim();
    var message = "Halo! Saya ingin menyarankan artis/band untuk ditambahkan ke Prompt Style Generator.\n\n" +
      "Nama artis: " + name + (note ? "\nCatatan: " + note : "");
    window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(message), "_blank", "noopener");
  });
  els.backToCard.addEventListener("click", scrollToSelectedCard);

  /* ---------- Tema terang/gelap (class 'dark' di <html>, diterapkan sebelum render oleh skrip di <head>) ---------- */
  function syncThemeBtn() {
    var dark = document.documentElement.classList.contains("dark");
    els.themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    els.themeBtn.setAttribute("aria-label", dark ? "Beralih ke mode terang" : "Beralih ke mode gelap");
    els.themeBtn.title = dark ? "Mode terang" : "Mode gelap";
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

  /* ---------- Init ---------- */
  syncThemeBtn();
  renderStats();
  populateCategories();
  populateCountries();
  if (!byId(state.selectedId)) state.selectedId = ARTISTS[0] && ARTISTS[0].id;
  populateBlend("");
  renderCards();
  renderDetail();
  generate();
})();
