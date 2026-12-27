(function () {
  "use strict";

  var ARTISTS = window.ARTISTS || [];
  var PRESETS = window.MASTERING_PRESETS || {};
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
      tempoAuto: "Sesuai artis (satu BPM dari rentang artis)",
      tempoLambat: "Lambat — 80 BPM",
      tempoSedang: "Sedang — 103 BPM",
      tempoCepat: "Cepat — 128 BPM",
      tempoSangatCepat: "Sangat cepat — 161 BPM",
      togglesLegend: "Sertakan dalam prompt",
      toggleInstruments: "Alat musik",
      toggleVocal: "Vokal",
      toggleChords: "Chord dasar",
      toggleMastering: "Mastering audio",
      toggleTempo: "Tempo (BPM)",
      toggleWritingStyle: "Writing Style (anti-klise AI)",
      toggleHint: "Minimal satu bagian (alat musik / vokal / chord dasar / mastering) harus aktif.",
      nyPromptTitle: "🎆 Prompt tambahan tema Tahun Baru & Natal",
      nyPromptHint: "Aktifkan untuk menambahkan nuansa perayaan ke hasil akhir prompt.",
      labelNyStyle: "Gaya perayaan",
      nyStyleHangat: "Natal hangat — lonceng, piano & string",
      nyStyleAkustik: "Natal akustik — gitar & perapian",
      nyStylePop: "Natal pop ceria — jingle bells & tepuk tangan",
      nyStyleJazz: "Natal jazz lounge — Rhodes & trumpet lembut",
      nyStyleChoir: "Natal megah — orkestra & paduan suara",
      nyStyleNewYear: "Tahun Baru 2027 — hitung mundur & kembang api",
      nyPromptOff: "Nonaktif — hasil prompt tanpa tambahan tema perayaan.",
      nyPromptOn: "Aktif — tambahan tema perayaan dimasukkan ke hasil akhir prompt.",
      exportNy: "Tema perayaan",
      exportWriting: "Writing Style",
      outputTitle: "3 · Hasil Prompt",
      outputAria: "Hasil prompt style",
      copyBtn: "Salin Prompt",
      exportBtn: "Unduh .txt",
      outputHint: "Tempel prompt ke Suno, Udio, atau generator musik AI lain. Format “Singkat EN” dipadatkan otomatis agar muat di kolom <em>Style</em> Suno (target di bawah 500 karakter). Blok <em>Writing Style</em> di akhir adalah instruksi penulisan lirik — pisahkan dari kolom <em>Style</em> Suno bila perlu.",
      backToCard: "↑ Kembali ke Kartu Artis Terpilih",
      holidayEyebrow: "Menyambut Tahun Baru 2027",
      holidayTitle: "Rekomendasi Artis & Prompt Tahun Baru 2027",
      holidayJump: "🎆 Rekomendasi Artis & Prompt Tahun Baru 2027",
      holidayIntro: "Artis yang sering merilis lagu pergantian tahun dan Natal — klik <strong>Pilih artis</strong> untuk langsung memakai gayanya di katalog. Di bawahnya ada prompt orisinal siap tempel untuk menyambut 2027, plus prompt Natal pilihan.",
      holidayArtistHeading: "Artis / band lagu pergantian tahun & Natal",
      holidayPromptHeading: "Prompt khusus Tahun Baru 2027 & Natal",
      nyCountdown: "🎆 {d} hari {h} jam {m} menit {s} detik menuju 2027",
      nyArrived: "🎆 Selamat Tahun Baru 2027!",
      holidayPromptHint: "Semua prompt ditulis dalam bahasa Inggris agar cocok untuk Suno/Udio. Lirik dibuat orisinal — tidak menyalin melodi atau lirik lagu yang sudah ada.",
      holidayMore: "Semua 21 artis di atas kini tersedia di katalog dan bisa langsung dipilih lewat tombol Pilih artis.",
      holidayThemeNatal: "Natal",
      holidayThemeNewYear: "Tahun Baru",
      holidayPick: "Pilih artis",
      holidayPickAria: "Pilih {name} di katalog",
      holidayCopy: "Salin prompt",
      holidayCopyAria: "Salin prompt: {title}",
      toastHolidayPick: "Artis dipilih: {name}",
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
      charCount: "{n} karakter",
      charCountSuno: "{n} karakter style · {total} total",
      warnLong: "Jauh di atas batas Suno — potong blend / mood tambahan",
      warnMid: "Di atas 500 karakter — pertimbangkan tanpa blend agar muat di Suno",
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
      tempoAuto: "Match the artist (single BPM from artist range)",
      tempoLambat: "Slow — 80 BPM",
      tempoSedang: "Medium — 103 BPM",
      tempoCepat: "Fast — 128 BPM",
      tempoSangatCepat: "Very fast — 161 BPM",
      togglesLegend: "Include in the prompt",
      toggleInstruments: "Instruments",
      toggleVocal: "Vocals",
      toggleChords: "Basic chords",
      toggleMastering: "Audio mastering",
      toggleTempo: "Tempo (BPM)",
      toggleWritingStyle: "Writing Style (anti-AI-cliché)",
      toggleHint: "At least one section (instruments / vocals / basic chords / mastering) must be enabled.",
      nyPromptTitle: "🎆 Additional New Year & Christmas prompt",
      nyPromptHint: "Turn on to add a festive feel to the final prompt.",
      labelNyStyle: "Celebration style",
      nyStyleHangat: "Warm Christmas — bells, piano & strings",
      nyStyleAkustik: "Acoustic Christmas — guitar & fireplace",
      nyStylePop: "Joyful Christmas pop — jingle bells & handclaps",
      nyStyleJazz: "Christmas jazz lounge — Rhodes & soft trumpet",
      nyStyleChoir: "Grand Christmas — orchestra & choir",
      nyStyleNewYear: "New Year — countdown & fireworks",
      nyPromptOff: "Off — the prompt has no additional celebration theme.",
      nyPromptOn: "On — the celebration addition is included in the final prompt.",
      exportNy: "Celebration theme",
      exportWriting: "Writing Style",
      outputTitle: "3 · Prompt Result",
      outputAria: "Style prompt result",
      copyBtn: "Copy Prompt",
      exportBtn: "Download .txt",
      outputHint: "Paste the prompt into Suno, Udio, or any other AI music generator. The “Short EN” format is auto-compacted to fit Suno's <em>Style</em> field (target under 500 characters). The <em>Writing Style</em> block at the end is a lyric-writing instruction — separate it from Suno's <em>Style</em> field when needed.",
      backToCard: "↑ Back to the Selected Artist Card",
      holidayEyebrow: "Welcoming New Year 2027",
      holidayTitle: "New Year 2027 Artist Picks & Prompts",
      holidayJump: "🎆 New Year 2027 Artist Picks & Prompts",
      holidayIntro: "Artists who frequently release New Year and Christmas songs — hit <strong>Pick artist</strong> to use their style in the catalog right away. Below are original ready-to-paste prompts for welcoming 2027, plus selected Christmas prompts.",
      holidayArtistHeading: "Artists / bands for New Year & Christmas songs",
      holidayPromptHeading: "Special New Year 2027 & Christmas prompts",
      nyCountdown: "🎆 {d}d {h}h {m}m {s}s until 2027",
      nyArrived: "🎆 Happy New Year 2027!",
      holidayPromptHint: "All prompts are written in English for Suno/Udio. The lyrics are original — no copied melodies or existing lyrics.",
      holidayMore: "All 21 artists above are now in the catalog and can be picked directly with the Pick artist button.",
      holidayThemeNatal: "Christmas",
      holidayThemeNewYear: "New Year",
      holidayPick: "Pick artist",
      holidayPickAria: "Pick {name} in the catalog",
      holidayCopy: "Copy prompt",
      holidayCopyAria: "Copy prompt: {title}",
      toastHolidayPick: "Artist selected: {name}",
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
      charCount: "{n} characters",
      charCountSuno: "{n} style characters · {total} total",
      warnLong: "Well over Suno's limit — trim blend / extra mood",
      warnMid: "Over 500 characters — consider dropping blend to fit Suno",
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
    blend: $("blendSelect"),
    format: $("formatSelect"), vocalLang: $("vocalLangSelect"), extraMood: $("extraMoodSelect"),
    gender: $("vocalGenderSelect"), tempo: $("tempoSelect"),
    incI: $("incInstruments"), incV: $("incVocal"), incChords: $("incChords"), incM: $("incMastering"), incBpm: $("incBpm"),
    incW: $("incWritingStyle"),
    nyToggle: $("nyPromptToggle"), nyStyle: $("nyStyleSelect"),
    nyBox: $("nyPromptBox"), nyStatus: $("nyPromptStatus"),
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

  /* Tempo absolut menimpa BPM artis bila dipilih (toggle Tempo tetap berlaku).
     Hasil prompt selalu memakai SATU angka BPM (titik tengah rentang), bukan
     rentang lebar — Suno menafsirkan rentang seperti 100–130 BPM terlalu bebas,
     sehingga tempo hasil generate bisa meleset jauh dari bayangan. */
  var TEMPOS = {
    lambat:        { bpm: 80,  id: "tempo lambat",        en: "slow tempo" },
    sedang:        { bpm: 103, id: "tempo sedang",        en: "medium tempo" },
    cepat:         { bpm: 128, id: "tempo cepat",         en: "fast tempo" },
    "sangat-cepat": { bpm: 161, id: "tempo sangat cepat", en: "very fast tempo" }
  };
  function singleBpm(rangeText) {
    var nums = String(rangeText || "").match(/\d+/g);
    if (!nums || !nums.length) return rangeText;
    if (nums.length === 1) return nums[0] + " BPM";
    return Math.round((Number(nums[0]) + Number(nums[1])) / 2) + " BPM";
  }
  function tempoText(a, o, en) {
    var t = TEMPOS[o.tempo];
    if (!t) return singleBpm(a.bpm);
    return en ? t.en + " (" + t.bpm + " BPM)" : t.id + " (" + t.bpm + " BPM)";
  }

  var PALETTE = ["#c8502e", "#207567", "#a67c1b", "#38618c", "#8c4a6e",
                 "#4e7a3a", "#9c3848", "#2f6f6a", "#b5651d", "#5b7c99"];

  /* ---------- Rekomendasi artis & prompt Tahun Baru 2027 / Natal ---------- */
  var HOLIDAY_ARTISTS = [
    { id: "mariahcarey", themes: ["natal", "tahun-baru"], songs: "All I Want for Christmas Is You · O Holy Night",
      note: { id: "Ratu Natal modern; album Merry Christmas dan lagu Natal paling ikonik.", en: "Modern Queen of Christmas; the Merry Christmas album and the most iconic holiday song." } },
    { id: "michaelbuble", themes: ["natal"], songs: "It's Beginning to Look a Lot Like Christmas · Holly Jolly Christmas",
      note: { id: "Spesialis big-band Natal lewat album Christmas (2011).", en: "Big-band Christmas specialist behind the album Christmas (2011)." } },
    { id: "arianagrande", themes: ["natal"], songs: "Santa Tell Me · Last Christmas",
      note: { id: "Pop R&B Natal yang manis dan kekinian lewat EP Christmas & Chill.", en: "Sweet, modern pop-R&B holiday songs via the Christmas & Chill EP." } },
    { id: "taylorswift", themes: ["natal", "tahun-baru"], songs: "Christmas Tree Farm · New Year's Day",
      note: { id: "Dari lagu Natal orisinal hingga New Year's Day untuk malam pergantian tahun.", en: "From original holiday tune Christmas Tree Farm to New Year's Day." } },
    { id: "celinedion", themes: ["natal"], songs: "O Holy Night · Happy Xmas (War Is Over)",
      note: { id: "Ballad megah dari album Natal These Are Special Times.", en: "Powerhouse ballads from the holiday album These Are Special Times." } },
    { id: "coldplay", themes: ["natal"], songs: "Christmas Lights",
      note: { id: "Rock alternatif lembut dengan nuansa Natal yang melankolis.", en: "Gentle alternative rock with a bittersweet Christmas glow." } },
    { id: "natkingcole", themes: ["natal"], songs: "The Christmas Song (Chestnuts Roasting on an Open Fire)",
      note: { id: "Suara jazz klasik di balik standar lagu Natal abadi.", en: "Classic jazz voice behind an enduring holiday standard." } },
    { id: "franksinatra", themes: ["natal"], songs: "Have Yourself a Merry Little Christmas · Let It Snow!",
      note: { id: "Crooner klasik dengan album A Jolly Christmas from Frank Sinatra.", en: "Classic crooner behind A Jolly Christmas from Frank Sinatra." } },
    { id: "elvispresley", themes: ["natal"], songs: "Blue Christmas · Here Comes Santa Claus",
      note: { id: "Rock and roll Natal dari album Elvis' Christmas Album.", en: "Rock-and-roll holiday classics from Elvis' Christmas Album." } },
    { id: "johnlennon", themes: ["natal"], songs: "Happy Xmas (War Is Over)",
      note: { id: "Himne Natal damai dengan paduan suara dan pesan kemanusiaan.", en: "Peaceful Christmas anthem with choir and a humanitarian message." } },
    { id: "thejackson5", themes: ["natal"], songs: "Santa Claus Is Coming to Town · I Saw Mommy Kissing Santa Claus",
      note: { id: "Motown ceria dari album Jackson 5 Christmas Album (1970).", en: "Joyful Motown from the Jackson 5 Christmas Album (1970)." } },
    { id: "abba", themes: ["tahun-baru", "natal"], songs: "Happy New Year · Little Things",
      note: { id: "Europop ikonik untuk malam pergantian tahun.", en: "Iconic Europop for New Year's Eve." } },
    { id: "wham", themes: ["natal"], songs: "Last Christmas",
      note: { id: "Duo pop 80-an dengan lagu Natal abadi Last Christmas.", en: "80s pop duo behind the timeless holiday classic Last Christmas." } },
    { id: "pentatonix", themes: ["natal"], songs: "That's Christmas to Me · Hallelujah · Little Drummer Boy",
      note: { id: "Grup a cappella dengan album-album Natal berlapis dan beatbox presisi.", en: "A cappella group with layered holiday albums and precise beatboxing." } },
    { id: "transsiberianorchestra", themes: ["natal"], songs: "Christmas Eve/Sarajevo 12/24 · Carol of the Bells",
      note: { id: "Rock simfoni yang mengubah lagu Natal menjadi kisah orkestra megah.", en: "Symphonic rock that turns Christmas songs into grand orchestral stories." } },
    { id: "josefeliciano", themes: ["natal"], songs: "Feliz Navidad · The Little Drummer Boy",
      note: { id: "Gitaris fingerstyle Puerto Riko dan pencipta Feliz Navidad.", en: "Puerto Rican fingerstyle guitarist and creator of Feliz Navidad." } },
    { id: "brendalee", themes: ["natal"], songs: "Rockin' Around the Christmas Tree",
      note: { id: "Ikon rock and roll Nashville dengan lagu Natal paling sering diputar.", en: "Nashville rock-and-roll icon behind a perennial holiday favourite." } },
    { id: "andywilliams", themes: ["natal"], songs: "It's the Most Wonderful Time of the Year · White Christmas",
      note: { id: "Crooner tenor jernih dengan album-album Natal klasik.", en: "Clear-voiced tenor crooner with classic holiday albums." } },
    { id: "bingcrosby", themes: ["natal"], songs: "White Christmas · Silent Night",
      note: { id: "Legenda crooner di balik White Christmas, salah satu singel terlaris sepanjang masa.", en: "Crooner legend behind White Christmas, one of the best-selling singles ever." } },
    { id: "deanmartin", themes: ["natal"], songs: "Let It Snow! Let It Snow! Let It Snow! · Winter Wonderland",
      note: { id: "Anggota Rat Pack dengan swing santai dan lagu Natal klasik.", en: "Rat Pack member with laid-back swing and classic holiday songs." } },
    { id: "bandaid", themes: ["natal"], songs: "Do They Know It's Christmas?",
      note: { id: "Supergrup amal Inggris yang menghadirkan puluhan bintang pop 80-an.", en: "British charity supergroup bringing together dozens of 80s pop stars." } }
  ];

  var HOLIDAY_PROMPTS = [
    {
      id: "tahun-baru-disko", theme: "tahun-baru",
      title: { id: "Tahun Baru Pesta Disko", en: "New Year Disco Party" },
      desc: {
        id: "Disko pop empat ketukan dengan kibaran string, brass stab, dan seruan hitung mundur.",
        en: "Four-on-the-floor disco pop with synth strings, brass stabs, and countdown chants."
      },
      prompt: "Festive New Year's Eve disco pop, four-on-the-floor drums, funky rhythm guitar, bright synth strings, brass stabs, shimmering arpeggios, energetic female and male vocals, group countdown chants, original lyrics about fireworks, dancing and fresh starts. 122 BPM, 4/4, verse-build-chorus structure, shiny modern mastering, euphoric party mood. No samples or famous melody quotes."
    },
    {
      id: "tahun-baru-reflektif", theme: "tahun-baru",
      title: { id: "Tahun Baru Reflektif", en: "New Year's Reflection" },
      desc: {
        id: "Indie-pop sinematik yang tenang untuk mengenang tahun lalu dan menyambut tahun baru.",
        en: "Quiet cinematic indie-pop for looking back on the past year and welcoming the next."
      },
      prompt: "Cinematic indie-pop New Year's ballad, ambient felt piano, warm synth pads, soft drum machine, electric guitar swells, breathy female vocals, original lyrics reflecting on the past year and quietly hoping for the next. 84 BPM, 4/4, midnight fireworks atmosphere, slow build to a wide chorus, spacious atmospheric mastering. No samples or famous melody quotes."
    },
    {
      id: "tahun-baru-rock", theme: "tahun-baru",
      title: { id: "Tahun Baru Anthem Rock", en: "New Year Rock Anthem" },
      desc: {
        id: "Rock stadion bertempo cepat dengan gang vocal besar untuk merayakan tahun baru.",
        en: "Fast stadium rock with big gang vocals to celebrate the new year."
      },
      prompt: "Anthemic rock New Year's Eve countdown song, driving live drums, overdriven rhythm guitars, soaring lead guitar, heavy bass, passionate male lead with stadium gang vocals on the chorus, original lyrics about letting go of the old year and running into the new one. 140 BPM, 4/4, huge chorus, stadium-sized mix, powerful mastering. No samples or famous melody quotes."
    },
    {
      id: "natal-akustik", theme: "natal",
      title: { id: "Natal Hangat Akustik", en: "Warm Acoustic Christmas" },
      desc: {
        id: "Ballad gitar akustik intim dengan lirik bahasa Indonesia tentang pulang ke keluarga saat malam Natal.",
        en: "Intimate acoustic-guitar ballad with Indonesian lyrics about coming home to family on Christmas Eve."
      },
      prompt: "Warm acoustic Christmas ballad, fingerpicked acoustic guitar, soft felt piano, sleigh bells, gentle string pad, intimate male and female harmonies, original Indonesian-language lyrics about coming home to family on Christmas Eve, candlelight and old photos. Slow 72 BPM, 4/4, cozy nostalgic mood, dynamic chorus, organic warm mastering. No samples or famous melody quotes."
    },
    {
      id: "natal-pop", theme: "natal",
      title: { id: "Natal Pop Ceria", en: "Sparkling Pop Christmas" },
      desc: {
        id: "Pop Natal modern yang cerah dengan lonceng, handclap, dan hook paduan suara yang mudah diingat.",
        en: "Bright modern Christmas pop with bells, handclaps, and a singalong group-vocal hook."
      },
      prompt: "Uplifting modern Christmas pop, bright piano, jingle bells, groovy bass, punchy drums, handclaps, shimmering synth bells, female lead with layered group vocals, original English lyrics about city lights, snow and togetherness. 118 BPM, 4/4, verse-prechorus-chorus with a big festive hook, radio-ready glossy mastering, joyful mood. No samples or famous melody quotes."
    },
    {
      id: "natal-jazz", theme: "natal",
      title: { id: "Natal Jazz Lounge", en: "Vintage Jazz Lounge Christmas" },
      desc: {
        id: "Suasana kafe lilin dengan vokal crooner, piano Rhodes, dan saksofon yang hangat.",
        en: "Candlelit lounge mood with crooner vocals, Rhodes piano, and warm saxophone."
      },
      prompt: "Vintage jazz lounge Christmas, upright bass, brushed drums, Rhodes piano, muted trumpet, warm tenor sax fills, smoky female crooner vocals, original English lyrics about a snowy evening and a quiet toast to loved ones. Slow swing 94 BPM, 4/4, candlelit cabaret mood, analog tape warmth, soft dynamics, intimate mastering. No samples or famous melody quotes."
    }
  ];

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
      incI: els.incI.checked, incV: els.incV.checked, incChords: els.incChords.checked,
      incM: els.incM.checked, incBpm: els.incBpm.checked,
      incWriting: els.incW ? els.incW.checked : true,
      nyPrompt: !!(els.nyToggle && els.nyToggle.checked),
      nyStyle: els.nyStyle ? els.nyStyle.value : "tahun-baru"
    };
  }
  function hasSection(o) { return o.incI || o.incV || o.incChords || o.incM; }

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

  /* Prompt tambahan tema perayaan Tahun Baru/Natal (opsional, diaktifkan lewat switch).
     shortEn untuk format Suno, en/id untuk format lengkap. */
  var CELEBRATION_PROMPTS = {
    "hangat": {
      shortEn: "Christmas, sleigh bells, warm piano, lush strings, cozy festive glow",
      en: "Christmas theme with sleigh bells, warm piano, lush strings, and a cozy festive glow, like a snowy Christmas Eve at home with family",
      id: "tema Natal dengan lonceng kereta salju, piano hangat, string megah, dan suasana meriah yang hangat, seperti malam Natal bersalju di rumah bersama keluarga"
    },
    "akustik": {
      shortEn: "acoustic Christmas, fingerpicked guitar, felt piano, gentle sleigh bells, fireplace warmth",
      en: "intimate acoustic Christmas theme with fingerpicked guitar, soft felt piano, gentle sleigh bells, and fireplace warmth",
      id: "tema Natal akustik yang intim dengan gitar fingerpicking, piano felt lembut, lonceng salju halus, dan kehangatan perapian"
    },
    "pop": {
      shortEn: "joyful Christmas pop, jingle bells, bright piano, handclaps, sparkling festive energy",
      en: "joyful Christmas pop theme with jingle bells, bright piano, handclaps, shimmering synth bells, and sparkling festive energy",
      id: "tema Natal pop yang ceria dengan jingle bells, piano cerah, tepuk tangan, lonceng synth berkilau, dan energi perayaan yang meriah"
    },
    "jazz": {
      shortEn: "Christmas jazz lounge, Rhodes piano, upright bass, brushed drums, muted trumpet, soft sleigh bells",
      en: "vintage Christmas jazz lounge theme with Rhodes piano, upright bass, brushed drums, muted trumpet, warm saxophone fills, and soft sleigh bells",
      id: "tema Natal jazz lounge vintage dengan piano Rhodes, bass betot, drum brush, trumpet lembut, isian saksofon hangat, dan lonceng salju halus"
    },
    "choir": {
      shortEn: "grand Christmas, orchestral strings, majestic choir harmonies, church bells, cinematic climax",
      en: "grand cinematic Christmas theme with orchestral strings, majestic choir harmonies, church bells, and a triumphant festive climax",
      id: "tema Natal megah yang sinematik dengan string orkestra, harmoni paduan suara agung, lonceng gereja, dan klimaks perayaan yang triumfal"
    },
    "tahun-baru": {
      shortEn: "New Year celebration, countdown energy, fireworks sparkle, crowd claps, triumphant chorus",
      en: "New Year celebration theme with countdown energy, fireworks sparkle, crowd claps, and a triumphant festive chorus for the midnight moment",
      id: "tema perayaan Tahun Baru dengan energi hitung mundur, kilau kembang api, tepuk tangan kerumunan, dan chorus perayaan yang triumfal untuk momen tengah malam"
    }
  };
  function celebrationText(o, kind) {
    var item = CELEBRATION_PROMPTS[o.nyStyle] || CELEBRATION_PROMPTS["tahun-baru"];
    return item[kind] || item.en;
  }
  function syncNyPromptUI(o) {
    if (!els.nyToggle) return;
    var on = !!o.nyPrompt;
    els.nyToggle.setAttribute("aria-checked", on ? "true" : "false");
    if (els.nyStyle) els.nyStyle.disabled = !on;
    if (els.nyBox) els.nyBox.classList.toggle("is-on", on);
    if (els.nyStatus) els.nyStatus.textContent = t(on ? "nyPromptOn" : "nyPromptOff");
  }


  /* ---------- Pemformatan prompt (v5) ---------- */
  var COUNTRY_EN = {
    "Inggris": "England", "Amerika Serikat": "United States", "Irlandia": "Ireland",
    "Prancis": "France", "Kanada": "Canada", "Inggris / Albania": "England / Albania",
    "Jamaika": "Jamaica", "Kolombia": "Colombia", "Puerto Riko": "Puerto Rico",
    "Korea Selatan": "South Korea", "Jerman": "Germany", "Italia": "Italy",
    "Swedia": "Sweden", "Jepang": "Japan", "Singapura": "Singapore", "Filipina": "Philippines",
    "Korea Selatan / AS": "South Korea / US", "Belanda": "Netherlands",
    "Jepang / AS": "Japan / US", "Thailand / AS": "Thailand / US",
    "Norwegia": "Norway", "Rusia": "Russia", "Meksiko": "Mexico", "Brasil": "Brazil",
    "Spanyol": "Spain", "Inggris / Amerika Serikat": "England / United States",
    "Austria": "Austria", "Turki": "Turkey"
  };
  function countryName(a, en) { return en ? (COUNTRY_EN[a.country] || a.country) : a.country; }
  function eraText(a, en) {
    var era = a.era.split("(")[0].trim().replace(/;\s*$/, "");
    if (!en) return era;
    return era.replace(/sekarang/g, "present").replace(/sejak/g, "since");
  }
  var TAG_EN = {
    "legenda": "legendary", "puitis": "poetic", "romantis": "romantic", "glamor": "glamorous",
    "teatrikal": "theatrical", "orkestra": "orchestral", "sinematik": "cinematic",
    "emosional": "emotional", "epik": "epic", "sendu": "melancholic", "enerjik": "energetic",
    "eksperimental": "experimental", "harmoni": "harmonies", "gelap": "dark", "klasik": "classic",
    "hangat": "warm", "dramatis": "dramatic", "atmosferik": "atmospheric", "melankolis": "melancholic",
    "jalanan": "streetwise", "harmonika": "harmonica", "ceria": "cheerful", "intim": "intimate",
    "megah": "grand", "lembut": "gentle", "keras": "hard-hitting", "cepat": "fast",
    "swedia": "Swedish", "jepang": "Japanese", "kanada": "Canadian", "thailand": "Thai",
    "inggris": "English", "amerika": "American", "pop legendaris": "legendary pop",
    "vokal grup": "group vocals", "paduan suara": "choir", "alat musik tiup": "wind instruments"
  };
  function tagsText(a, en) {
    var tags = (a.tags || []).slice();
    if (!en) return tags.join(", ");
    return tags.map(function (tag) {
      var low = String(tag).toLowerCase();
      if (TAG_EN[low]) return TAG_EN[low];
      var m = low.match(/^(\d{2})an$/);
      if (m) return "'" + m[1] + "s";
      return tag;
    }).join(", ");
  }
  function phrases(text) {
    return String(text || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function cleanPhrase(text) {
    return String(text || "")
      .replace(/\s+that (?:are|is) instantly memorable/gi, "")
      .replace(/\s+/g, " ").trim();
  }
  function compactChords(chords) {
    return "chords: " + String(chords).replace(/\s*[–—-]\s*/g, "-");
  }
  function compactMastering(preset, fallback) {
    var text = preset.shortEn || preset.en || fallback || "";
    return phrases(text).filter(function (x) { return !/LUFS/i.test(x); }).slice(0, 2).join(", ");
  }

  /* Writing Style anti-klise AI: disertakan verbatim di akhir setiap hasil prompt
     (aktif secara default, bisa dimatikan lewat checkbox). Di format Suno ia jadi
     paragraf terpisah setelah baris style agar style tetap <=500 karakter.
     Dilewati saat instrumental karena isinya instruksi penulisan lirik. */
  var WRITING_STYLE = [
    "Writing Style:",
    "Focus on emotional conflict, dialogue between characters, or real action.",
    "- AVOID the use of AI distinctive clichéd objects (such as neon lights, shadows, echoes, statics, blue cups, kitchen sinks, coats, dusty shelves, coffee stains, shattered glass).",
    "Do not use excessive metaphors or forced rhymes (avoid AABB rhyming patterns)."
  ].join("\n");
  function writingStyleText(o) {
    return (o.incWriting !== false && o.vocalLang !== "instrumental") ? WRITING_STYLE : "";
  }

  function buildPrompt(a, b, o) {
    var preset = PRESETS[a.mastering] || {};
    var bPreset = b ? (PRESETS[b.mastering] || {}) : null;
    var en = o.format !== "lengkap-id";

    if (o.format === "suno") {
      /* Format Suno: tag ringkas, info terpenting di depan, target <=500 karakter.
         Urutan: genre -> mood -> tempo -> instrumen -> vokal -> Natal -> chord -> mastering. */
      var genre = phrases(a.genre).slice(0, 4);
      var mood = phrases(moodText(a, o, true)).filter(function (piece) {
        return genre.join(" ").toLowerCase().indexOf(piece.toLowerCase()) === -1;
      });
      var instruments = o.incI ? phrases(a.instrumentsEn).map(cleanPhrase) : [];
      var vocals = o.incV ? phrases(vocalDesc(a, o.vocalLang, true, o.vocalGender)).map(cleanPhrase) : [];
      var blend = [];
      if (b) {
        if (o.incI) blend = blend.concat(phrases(b.instrumentsEn).map(cleanPhrase).slice(0, 3));
        if (o.incV && o.vocalLang !== "instrumental") {
          blend = blend.concat(phrases(vocalDesc(b, o.vocalLang, true)).map(cleanPhrase).slice(0, 1));
        }
      }
      var celebration = o.nyPrompt ? phrases(celebrationText(o, "shortEn")) : [];
      var chords = (o.incChords && a.chords) ? [compactChords(a.chords)] : [];
      var mastering = o.incM ? phrases(compactMastering(preset, a.mastering)) : [];
      if (b && o.incM && b.mastering !== a.mastering && bPreset) {
        mastering = mastering.concat(["blend mastering: " + phrases(compactMastering(bPreset, b.mastering))[0]]);
      }
      var tempo = o.incBpm ? [tempoText(a, o, true).replace(/^.*?(\d+ BPM)$/, "$1")] : [];

      function assemble() {
        var seen = {}, out = [];
        [genre, mood, tempo, instruments, vocals,
         blend.length ? [{ keep: "secondary influence: " + blend.join(", ") }] : [],
         celebration, chords, mastering].forEach(function (group) {
          group.forEach(function (item) {
            (item && item.keep ? [item.keep] : phrases(item)).forEach(function (piece) {
              var key = piece.toLowerCase();
              if (!seen[key]) { seen[key] = true; out.push(piece); }
            });
          });
        });
        return cap(out.join(", ")) + ".";
      }
      var txt = assemble();
      /* Pangkas bertahap dari yang paling tidak penting sampai muat 500 karakter:
         pengaruh blend -> ekor instrumen -> ekor vokal -> genre ketiga -> mastering blend.
         Bagian yang diaktifkan pengguna (termasuk Natal) tidak dihapus habis. */
      var guard = 0;
      while (txt.length > 500 && guard++ < 40) {
        if (mastering.length > 1) mastering.pop();
        else if (blend.length > 2) blend.pop();
        else if (instruments.length > 3) instruments.pop();
        else if (vocals.length > 2) vocals.pop();
        else if (blend.length) blend.pop();
        else if (genre.length > 2) genre.pop();
        else if (mood.length > 2) mood.pop();
        else break;
        txt = assemble();
      }
      var writingSuno = writingStyleText(o);
      return writingSuno ? txt + "\n\n" + writingSuno : txt;
    }

    /* Format lengkap (EN / ID): bagian-bagian terpisah baris kosong, mudah dibaca
       manusia maupun generator musik AI. Mastering di akhir sebagai sentuhan produksi. */
    var sections = [];
    var head = [(en ? "STYLE PROMPT — " : "PROMPT STYLE — ") + countryName(a, en),
      "Genre: " + a.genre,
      "Era: " + eraText(a, en)];
    if (b) head.push(en
      ? "Blend: primary style with a secondary influence"
      : "Blend: gaya utama dengan pengaruh sekunder");
    sections.push(head.join("\n"));

    function section(title, lines) {
      if (lines.length) sections.push(title + "\n" + lines.join("\n"));
    }
    if (o.incI) {
      var inst = [cap(en ? a.instrumentsEn : a.instruments) + "."];
      if (b) inst.push((en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? b.instrumentsEn : b.instruments) + ".");
      section(en ? "Instruments" : "Alat Musik", inst);
    }
    if (o.incV) {
      var voc = [cap(vocalDesc(a, o.vocalLang, en, o.vocalGender)) + "."];
      if (b && o.vocalLang !== "instrumental") voc.push(
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(vocalDesc(b, o.vocalLang, en)) + ".");
      section(en ? "Vocals" : "Vokal", voc);
    }
    if (o.incChords && a.chords) {
      var ch = [a.chords + (en ? " — basic progression in this style." : " — progresi dasar dalam gaya ini.")];
      if (b && b.chords && b.chords !== a.chords) ch.push(
        (en ? "Blend influence: " : "Pengaruh blend: ") + b.chords + ".");
      section(en ? "Basic Chords" : "Chord Dasar", ch);
    }
    section(en ? "Tempo & Mood" : "Tempo & Mood", [
      cap(moodText(a, o, en)) + (o.incBpm ? " · " + tempoText(a, o, en) : "") + "."
    ]);
    if (o.nyPrompt) {
      section(o.nyStyle === "tahun-baru"
        ? (en ? "New Year Theme Addition" : "Tambahan Tema Tahun Baru")
        : (en ? "Christmas Theme Addition" : "Tambahan Tema Natal"),
        [cap(celebrationText(o, en ? "en" : "id")) + "."]);
    }
    if (o.incM) {
      var mast = [cap(en ? (preset.en || a.mastering) : (preset.id || a.mastering)) + "."];
      if (b && b.mastering !== a.mastering && bPreset) mast.push(
        (en ? "Blend influence: " : "Pengaruh blend: ") +
        cap(en ? (bPreset.en || b.mastering) : (bPreset.id || b.mastering)) + ".");
      section(en ? "Audio Mastering" : "Mastering Audio", mast);
    }
    if ((a.tags || []).length) {
      section(en ? "Signature" : "Ciri Khas", [cap(tagsText(a, en)) + "."]);
    }
    section(en ? "Avoid" : "Hindari", [en
      ? "Generic stock production; do not copy the melody or lyrics of the original song — create an original track inspired by this style" +
        (o.vocalLang === "instrumental" ? "; strictly no vocals or lyrics" : "") + "."
      : "Produksi generik tanpa karakter; jangan meniru melodi atau lirik lagu asli secara persis — buat karya orisinal yang terinspirasi gaya ini" +
        (o.vocalLang === "instrumental" ? "; tanpa vokal dan tanpa lirik sama sekali" : "") + "."]);
    var writingFull = writingStyleText(o);
    if (writingFull) sections.push(writingFull);
    return sections.join("\n\n");
  }

  function generate() {
    var a = byId(state.selectedId);
    if (!a) return;
    var o = getOptions();
    syncNyPromptUI(o);
    var b = els.blend.value ? byId(els.blend.value) : null;
    var prompt = buildPrompt(a, b, o);
    els.output.value = prompt;

    var len = prompt.length;
    var styleLen = o.format === "suno" ? prompt.split("\n\nWriting Style:")[0].length : len;
    els.charCount.textContent = (o.format === "suno" && styleLen !== len)
      ? tf("charCountSuno", { n: styleLen, total: len })
      : tf("charCount", { n: len });
    els.lenWarn.hidden = true; els.lenWarn.className = "warn-badge";
    if (o.format === "suno" && styleLen > 500) {
      els.lenWarn.hidden = false;
      if (styleLen > 1000) {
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
  function copyText(text) {
    function done() { toast(t("toastCopied")); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function copyPrompt() {
    copyText(els.output.value);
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
    function row(label, value) { return (label + ":").padEnd(18) + value; }
    var formatLabel = d.options.format === "suno"
      ? (en ? "Short EN — Suno/Udio" : "Singkat EN — Suno/Udio")
      : (d.options.format === "lengkap-en" ? (en ? "Full EN" : "Lengkap EN")
                                           : (en ? "Full ID" : "Lengkap ID"));
    var lines = [
      "PROMPT STYLE",
      "============",
      row(en ? "Region" : "Wilayah", countryName(a, en) + " · " + a.city +
        " (" + (a.region === "indonesia" ? t("exportIndo") : t("exportWorld")) + ")"),
      row("Genre", a.genre),
      row("Era", eraText(a, en)),
      row(en ? "Category" : "Kategori", a.cat),
      row(en ? "Format" : "Format", formatLabel)
    ];
    if (d.blend) lines.push(row("Blend", t("exportBlend")));
    if (d.options.incWriting) {
      lines.push(row(t("exportWriting"), d.options.vocalLang === "instrumental"
        ? (en ? "skipped (instrumental)" : "dilewati (instrumental)")
        : (en ? "included at the end of the prompt" : "disertakan di akhir prompt")));
    }
    if (d.options.nyPrompt) {
      lines.push(row(t("exportNy"),
        els.nyStyle && els.nyStyle.selectedOptions && els.nyStyle.selectedOptions[0]
          ? els.nyStyle.selectedOptions[0].textContent : d.options.nyStyle));
    }
    lines.push("", "--- PROMPT ---", d.prompt, "",
      t("exportDetails"),
      row(t("exportInstruments"), cap(en ? a.instrumentsEn : a.instruments) + "."),
      row(t("exportVocals"), cap(vocalDesc(a, d.options.vocalLang, en, d.options.vocalGender)) + "."),
      row(t("exportChords"), a.chords ? a.chords + "." : "-"),
      row(t("exportTempoMood"), cap(moodText(a, d.options, en)) + " · " + tempoText(a, d.options, en)),
      ...(d.options.nyPrompt
        ? [row(t("exportNy"), cap(celebrationText(d.options, en ? "en" : "id")) + ".")]
        : []),
      row(t("exportMastering"), cap(en ? (d.preset.en || a.mastering) : (d.preset.id || a.mastering)) + "."),
      row(t("exportSignature"), cap(tagsText(a, en))),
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

  [els.blend, els.format, els.vocalLang, els.extraMood, els.gender, els.tempo,
   els.incI, els.incV, els.incChords, els.incM, els.incBpm, els.incW,
   els.nyToggle, els.nyStyle].forEach(function (el) {
    if (!el) return;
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

  /* ---------- Panel rekomendasi & prompt Natal / Tahun Baru ---------- */
  function renderHolidayContent() {
    var artistsBox = $("holidayArtists");
    if (artistsBox) {
      artistsBox.innerHTML = "";
      HOLIDAY_ARTISTS.forEach(function (item) {
        var a = byId(item.id);
        if (!a) return;
        var card = document.createElement("article");
        card.className = "holiday-artist";

        var av = document.createElement("div");
        av.className = "avatar holiday-avatar";
        fillAvatar(av, a);

        var body = document.createElement("div");
        body.className = "holiday-artist-body";

        var head = document.createElement("div");
        head.className = "holiday-artist-head";
        var name = document.createElement("h4");
        name.textContent = a.name;
        head.appendChild(name);
        item.themes.forEach(function (theme) {
          var tag = document.createElement("span");
          tag.className = "holiday-tag" + (theme === "tahun-baru" ? " holiday-tag--newyear" : "");
          tag.textContent = theme === "tahun-baru" ? t("holidayThemeNewYear") : t("holidayThemeNatal");
          head.appendChild(tag);
        });

        var songs = document.createElement("p");
        songs.className = "holiday-songs";
        songs.textContent = item.songs;
        var note = document.createElement("p");
        note.className = "holiday-note";
        note.textContent = item.note[lang] || item.note.id;

        var pick = document.createElement("button");
        pick.type = "button";
        pick.className = "btn btn-ghost holiday-pick";
        pick.textContent = t("holidayPick");
        pick.setAttribute("aria-label", tf("holidayPickAria", { name: a.name }));
        pick.addEventListener("click", function () {
          resetFilters();
          selectArtist(a.id, false);
          toast(tf("toastHolidayPick", { name: a.name }));
          scrollToPromptResult();
        });

        body.appendChild(head);
        body.appendChild(songs);
        body.appendChild(note);
        body.appendChild(pick);
        card.appendChild(av);
        card.appendChild(body);
        artistsBox.appendChild(card);
      });
    }

    var promptsBox = $("holidayPrompts");
    if (promptsBox) {
      promptsBox.innerHTML = "";
      HOLIDAY_PROMPTS.forEach(function (item) {
        var card = document.createElement("article");
        card.className = "holiday-prompt";

        var head = document.createElement("div");
        head.className = "holiday-prompt-head";
        var title = document.createElement("h4");
        title.textContent = item.title[lang] || item.title.id;
        var tag = document.createElement("span");
        tag.className = "holiday-tag" + (item.theme === "tahun-baru" ? " holiday-tag--newyear" : "");
        tag.textContent = item.theme === "tahun-baru" ? t("holidayThemeNewYear") : t("holidayThemeNatal");
        head.appendChild(title);
        head.appendChild(tag);

        var desc = document.createElement("p");
        desc.className = "holiday-prompt-desc";
        desc.textContent = item.desc[lang] || item.desc.id;

        var text = document.createElement("p");
        text.className = "holiday-prompt-text";
        text.textContent = item.prompt;

        var copy = document.createElement("button");
        copy.type = "button";
        copy.className = "btn btn-ghost holiday-copy";
        copy.textContent = t("holidayCopy");
        copy.setAttribute("aria-label", tf("holidayCopyAria", { title: title.textContent }));
        copy.addEventListener("click", function () { copyText(item.prompt); });

        card.appendChild(head);
        card.appendChild(desc);
        card.appendChild(text);
        card.appendChild(copy);
        promptsBox.appendChild(card);
      });
    }
  }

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
    renderHolidayContent();
    generate();
    updateCountdown();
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

  /* ---------- Hiasan Tahun Baru 2027: kilau perayaan turun perlahan ---------- */
  function initSparklefall() {
    var box = document.getElementById("sparklefall");
    if (!box) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["#f5c451", "#c4b5fd", "#67e8f9", "#f0abfc", "#fff7d6"];
    var count = window.matchMedia && window.matchMedia("(max-width: 719px)").matches ? 40 : 68;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var spark = document.createElement("span");
      spark.className = "sparkle";
      var dur = (Math.random() * 12 + 14).toFixed(1); /* 14–26 detik: turun perlahan */
      spark.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "%");
      spark.style.setProperty("--size", (Math.random() * 3.4 + 2).toFixed(2) + "px");
      spark.style.setProperty("--dur", dur + "s");
      spark.style.setProperty("--delay", (-Math.random() * dur).toFixed(1) + "s");
      spark.style.setProperty("--drift", (Math.random() * 110 - 55).toFixed(0) + "px");
      spark.style.setProperty("--o", (Math.random() * 0.45 + 0.4).toFixed(2));
      spark.style.setProperty("--blur", (Math.random() < 0.25 ? 1 : 0) + "px");
      spark.style.setProperty("--c", colors[i % colors.length]);
      frag.appendChild(spark);
    }
    box.appendChild(frag);
  }

  /* ---------- Hitung mundur menuju 1 Januari 2027 (waktu lokal pengunjung) ---------- */
  var nyTarget = new Date(2027, 0, 1, 0, 0, 0);
  function updateCountdown() {
    var el = document.getElementById("nyCountdown");
    if (!el) return;
    var diff = nyTarget.getTime() - Date.now();
    if (diff <= 0) { el.textContent = t("nyArrived"); return; }
    var s = Math.floor(diff / 1000);
    el.textContent = tf("nyCountdown", {
      d: Math.floor(s / 86400),
      h: Math.floor(s % 86400 / 3600),
      m: Math.floor(s % 3600 / 60),
      s: s % 60
    });
  }
  function initCountdown() {
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  /* ---------- Init ---------- */
  initSparklefall();
  initCountdown();
  applyLanguage();
})();
