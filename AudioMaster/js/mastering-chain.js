/**
 * Mastering Audio - Mastering Chain (SunoMaster PRO UI)
 * Connects DSP engine with the new professional UI
 */

const MasteringChainApp = (() => {

  let audioContext = null;
  let audioBuffer = null;
  let processedBuffer = null;
  let originalBuffer = null;

  let chain = null;
  let currentGenre = null;
  // Profil default agar slider/preset tidak crash sebelum analisis pertama.
  let currentProfile = { lufs: -14, truePeak: -1, dr: 8, bass: 2, presence: 2, air: 2, width: 70 };

  // Nama modul dari modal picker -> kunci modul di DSP chain.
  const MODULE_ALIASES = { 'ms-eq': 'mseq', compressor: 'comp' };
  const resolveModule = (name) => MODULE_ALIASES[name] || name;

  let processTimer = null;
  let toastTimer = null;
  let toastHideTimer = null;
  let lastDrawnBuffer = null;

  const PLAY_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  const STOP_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" ry="2"/></svg>';

  // UI elements
  const els = {};

  // Playback state
  let isPlaying = false;
  let isSolo = false;
  let sourceNode = null;
  let playStartTime = 0;
  let playOffset = 0;
  let bypassAB = false; // true = dengarkan audio asli (B), volume disamakan
  let loopPlay = false;
  let normalizeOn = false;
  let lastGainDb = 0;
  let lastMetrics = null;
  let undoStack = [];
  let redoStack = [];
  let restoring = false;
  let rafId = null;

  // ============================================================
  // Initialization
  // ============================================================
  function init() {
    cacheElements();
    bindEvents();
    // Buat chain sejak awal agar toggle/slider berfungsi sebelum file dimuat
    // dan status toggle di UI sinkron dengan engine.
    ensureChain(44100);
    applySlidersToChain();
    renderChainUI();
    renderMeters(null);
    updateEmptyState();
    pushUndo(true);
    observeCanvasResize();
    drawWaveform(null);
    drawFFT(null);
    log('Sistem siap. Muat file audio untuk memulai.');
  }

  function ensureChain(sampleRate) {
    if (!chain) chain = new DSP.MasteringChain(sampleRate || 44100);
    return chain;
  }

  // Terapkan nilai awal semua slider HTML ke engine.
  function applySlidersToChain() {
    if (!chain) return;
    chain.modules.declipper.setThreshold(parseFloat(els.paramDeclipThresh.value));
    chain.modules.geq.setBand(0, 100, parseFloat(els.paramEqBass.value), 0.7);
    chain.modules.geq.setBand(2, 3000, parseFloat(els.paramEqPres.value), 1);
    chain.modules.geq.setBand(3, 10000, parseFloat(els.paramEqAir.value), 1);
    chain.modules.exciter.amount = parseFloat(els.paramExcAmount.value) / 100;
    chain.modules.comp.threshold = parseFloat(els.paramCompThresh.value);
    chain.modules.comp.ratio = parseFloat(els.paramCompRatio.value);
    chain.modules.comp.makeup = parseFloat(els.paramCompMakeup.value);
    chain.modules.limiter.setCeiling(parseFloat(els.paramLimCeiling.value));
    syncTogglesFromUI();
  }

  // Toggle di HTML semuanya aktif secara default — samakan engine dengannya.
  function syncTogglesFromUI() {
    if (!chain) return;
    ['declipper', 'geq', 'exciter', 'comp', 'limiter', 'mseq'].forEach(name => {
      chain.setModuleEnabled(name, true);
    });
  }

  function formatDb(v, unit = 'dB') {
    const n = parseFloat(v);
    return (n >= 0 ? '+' : '') + n.toFixed(1) + ' ' + unit;
  }

  // Escape data sebelum dirender lewat innerHTML.
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function interleave(buffer) {
    const frames = buffer.length;
    const out = new Float32Array(frames * 2);
    const ch0 = buffer.getChannelData(0);
    const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;
    for (let i = 0; i < frames; i++) {
      out[i * 2] = ch0[i];
      out[i * 2 + 1] = ch1[i];
    }
    return out;
  }

  function showStatusPills(mastered) {
    if (els.statusPill) els.statusPill.style.display = mastered ? 'inline-flex' : 'none';
    if (els.statusPillRaw) els.statusPillRaw.style.display = mastered ? 'none' : 'inline-flex';
  }

  function cacheElements() {
    // Header
    els.btnLoadFile = document.getElementById('btnLoadFile');
    els.btnDemoTrack = document.getElementById('btnDemoTrack');
    els.btnExport = document.getElementById('btnExport');
    els.btnPlay = document.getElementById('btnPlay');
    els.btnStop = document.getElementById('btnStop');

    // Info bar
    els.trackName = document.getElementById('trackName');
    els.trackMeta = document.getElementById('trackMeta');
    els.statusPill = document.getElementById('statusPill');
    els.statusPillRaw = document.getElementById('statusPillRaw');
    els.genreResult = document.getElementById('genreResult');
    els.genreSelect = document.getElementById('genreSelect');
    els.btnScan = document.getElementById('btnScan');
    els.meterLufs = document.getElementById('meterLufs');
    els.meterTruePeak = document.getElementById('meterTruePeak');
    els.complianceSummary = document.getElementById('complianceSummary');
    els.fftPhase = document.getElementById('fftPhase');
    els.btnFixRemaster = document.getElementById('btnFixRemaster');
    els.btnAB = document.getElementById('btnAB');
    els.dropZone = document.getElementById('dropZone');
    els.waveformContainer = document.getElementById('waveformContainer');
    els.btnLoop = document.getElementById('btnLoop');
    els.btnUndo = document.getElementById('btnUndo');
    els.btnRedo = document.getElementById('btnRedo');
    els.playhead = document.getElementById('playhead');
    els.targetSelect = document.getElementById('targetSelect');
    els.btnNormalize = document.getElementById('btnNormalize');
    els.complianceDetail = document.getElementById('complianceDetail');
    els.exportModal = document.getElementById('exportModal');
    els.exportBackdrop = document.getElementById('exportBackdrop');
    els.btnCloseExport = document.getElementById('btnCloseExport');
    els.btnDoExport = document.getElementById('btnDoExport');
    els.exportFormat = document.getElementById('exportFormat');
    els.exportRate = document.getElementById('exportRate');
    els.exportDither = document.getElementById('exportDither');
    els.exportName = document.getElementById('exportName');
    els.exportSummary = document.getElementById('exportSummary');
    els.mpSearch = document.getElementById('mpSearch');
    els.mpGrid = document.getElementById('mpGrid');
    els.navTabs = document.querySelectorAll('.nav-tab');

    // File input
    els.fileInput = document.getElementById('fileInput');

    // Module cards - toggles
    els.toggleDeclipper = document.getElementById('toggle-declipper');
    els.toggleGeq = document.getElementById('toggle-geq');
    els.toggleExciter = document.getElementById('toggle-exciter');
    els.toggleComp = document.getElementById('toggle-comp');
    els.toggleLimiter = document.getElementById('toggle-limiter');

    // Module params
    els.paramDeclipThresh = document.getElementById('param-declip-thresh');
    els.valDeclipThresh = document.getElementById('val-declip-thresh');
    els.paramEqBass = document.getElementById('param-eq-bass');
    els.valEqBass = document.getElementById('val-eq-bass');
    els.paramEqPres = document.getElementById('param-eq-pres');
    els.valEqPres = document.getElementById('val-eq-pres');
    els.paramEqAir = document.getElementById('param-eq-air');
    els.valEqAir = document.getElementById('val-eq-air');
    els.paramExcAmount = document.getElementById('param-exc-amount');
    els.valExcAmount = document.getElementById('val-exc-amount');
    els.paramMsWidth = document.getElementById('param-ms-width');
    els.valMsWidth = document.getElementById('val-ms-width');
    els.paramCompThresh = document.getElementById('param-comp-thresh');
    els.valCompThresh = document.getElementById('val-comp-thresh');
    els.paramCompRatio = document.getElementById('param-comp-ratio');
    els.valCompRatio = document.getElementById('val-comp-ratio');
    els.paramCompMakeup = document.getElementById('param-comp-makeup');
    els.valCompMakeup = document.getElementById('val-comp-makeup');
    els.paramLimCeiling = document.getElementById('param-lim-ceiling');
    els.valLimCeiling = document.getElementById('val-lim-ceiling');

    // Canvases
    els.waveformCanvas = document.getElementById('waveformCanvas');
    els.fftCanvas = document.getElementById('fftCanvas');

    // Modals
    els.moduleModal = document.getElementById('moduleModal');
    els.modalBackdrop = document.getElementById('modalBackdrop');
    els.btnCloseModal = document.getElementById('btnCloseModal');
    els.mpModal = document.getElementById('marketplaceModal');
    els.mpBackdrop = document.getElementById('mpBackdrop');
    els.btnCloseMp = document.getElementById('btnCloseMp');
    els.fixModal = document.getElementById('fixModal');
    els.fixBackdrop = document.getElementById('fixBackdrop');
    els.btnCloseFix = document.getElementById('btnCloseFix');
    els.fixIssues = document.getElementById('fixIssues');

    // Add module
    els.btnAddModule = document.getElementById('btnAddModule');

    // Remove module buttons
    document.querySelectorAll('.btn-icon.remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const card = e.target.closest('.module-card');
        if (card && card.id && card.id.startsWith('mod-')) {
          const moduleName = card.id.replace('mod-', '');
          removeModule(moduleName);
        }
      });
    });
  }

  function bindEvents() {
    // File load
    els.btnLoadFile.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = ''; // izinkan memilih file yang sama lagi
      if (file) loadFile(file);
    });

    els.btnDemoTrack.addEventListener('click', loadDemoTrack);
    els.btnExport.addEventListener('click', openExportModal);

    // Playback
    els.btnPlay.addEventListener('click', togglePlay);
    els.btnStop.addEventListener('click', stopPlayback);
    if (els.btnAB) els.btnAB.addEventListener('click', toggleAB);
    if (els.btnLoop) els.btnLoop.addEventListener('click', () => {
      loopPlay = !loopPlay;
      els.btnLoop.setAttribute('aria-pressed', String(loopPlay));
    });
    if (els.btnUndo) els.btnUndo.addEventListener('click', undo);
    if (els.btnRedo) els.btnRedo.addEventListener('click', redo);
    if (els.btnNormalize) els.btnNormalize.addEventListener('click', () => {
      normalizeOn = !normalizeOn;
      els.btnNormalize.setAttribute('aria-pressed', String(normalizeOn));
      pushUndo();
      if (audioBuffer) {
        processOfflineNow();
        if (normalizeOn && lastMetrics) {
          toast(`Normalize ${lastGainDb >= 0 ? '+' : ''}${lastGainDb.toFixed(1)} dB → ${lastMetrics.integratedLufs.toFixed(1)} LUFS`, 'success');
        } else if (!normalizeOn) toast('Normalize mati', 'info');
      }
    });
    if (els.targetSelect) els.targetSelect.addEventListener('change', () => { pushUndo(); if (normalizeOn) processOffline(); });
    if (els.complianceSummary) els.complianceSummary.addEventListener('click', () => {
      if (els.complianceDetail) els.complianceDetail.hidden = !els.complianceDetail.hidden;
    });
    if (els.btnCloseExport) els.btnCloseExport.addEventListener('click', closeExportModal);
    if (els.exportBackdrop) els.exportBackdrop.addEventListener('click', closeExportModal);
    if (els.btnDoExport) els.btnDoExport.addEventListener('click', doExport);
    // Seek: klik waveform
    if (els.waveformContainer) els.waveformContainer.addEventListener('click', (e) => {
      if (!audioBuffer || e.target.closest('.drop-zone')) return;
      const rect = els.waveformContainer.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      seekTo(ratio * audioBuffer.duration);
    });
    // Undo snapshot saat slider selesai digeser / toggle diklik
    document.querySelectorAll('.param-slider').forEach(s => s.addEventListener('change', () => pushUndo(false, s.id)));
    document.querySelectorAll('.toggle-switch').forEach(t => t.addEventListener('click', () => setTimeout(() => pushUndo(), 0)));

    // Drag & drop file audio ke waveform
    if (els.dropZone) els.dropZone.addEventListener('click', () => els.fileInput.click());
    const dropTarget = els.waveformContainer || document.body;
    ['dragenter', 'dragover'].forEach(ev => dropTarget.addEventListener(ev, (e) => {
      e.preventDefault();
      if (els.dropZone) els.dropZone.classList.add('is-dragover');
    }));
    ['dragleave', 'drop'].forEach(ev => dropTarget.addEventListener(ev, (e) => {
      e.preventDefault();
      if (els.dropZone) els.dropZone.classList.remove('is-dragover');
    }));
    dropTarget.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) loadFile(file);
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());

    // Genre
    els.btnScan.addEventListener('click', runAnalysis);
    els.genreSelect.addEventListener('change', (e) => {
      applyGenrePreset(e.target.value);
    });

    // Module toggles
    els.toggleDeclipper.addEventListener('click', () => toggleBool('declipper', els.toggleDeclipper));
    els.toggleGeq.addEventListener('click', () => toggleBool('geq', els.toggleGeq));
    els.toggleExciter.addEventListener('click', () => toggleBool('exciter', els.toggleExciter));
    els.toggleComp.addEventListener('click', () => toggleBool('comp', els.toggleComp));
    els.toggleLimiter.addEventListener('click', () => toggleBool('limiter', els.toggleLimiter));

    // Module params
    els.paramDeclipThresh.addEventListener('input', (e) => {
      els.valDeclipThresh.textContent = e.target.value;
      if (chain) { chain.modules.declipper.setThreshold(parseFloat(e.target.value)); processOffline(); }
    });

    els.paramEqBass.addEventListener('input', (e) => {
      els.valEqBass.textContent = formatDb(e.target.value);
      if (chain) { chain.modules.geq.setBand(0, 100, parseFloat(e.target.value), 0.7); if (currentProfile) currentProfile.bass = parseFloat(e.target.value); processOffline(); }
    });
    els.paramEqPres.addEventListener('input', (e) => {
      els.valEqPres.textContent = formatDb(e.target.value);
      if (chain) { chain.modules.geq.setBand(2, 3000, parseFloat(e.target.value), 1); if (currentProfile) currentProfile.presence = parseFloat(e.target.value); processOffline(); }
    });
    els.paramEqAir.addEventListener('input', (e) => {
      els.valEqAir.textContent = formatDb(e.target.value);
      if (chain) { chain.modules.geq.setBand(3, 10000, parseFloat(e.target.value), 1); if (currentProfile) currentProfile.air = parseFloat(e.target.value); processOffline(); }
    });

    els.paramExcAmount.addEventListener('input', (e) => {
      els.valExcAmount.textContent = e.target.value + '%';
      if (chain) { chain.modules.exciter.amount = parseFloat(e.target.value) / 100; processOffline(); }
    });

    els.paramMsWidth.addEventListener('input', (e) => {
      els.valMsWidth.textContent = e.target.value + '%';
      if (chain) {
        const sideGain = (parseFloat(e.target.value) - 100) / 20;
        chain.modules.mseq.sideEQ.setBand(0, 8000, sideGain, 1);
        processOffline();
      }
    });

    els.paramCompThresh.addEventListener('input', (e) => {
      els.valCompThresh.textContent = formatDb(e.target.value);
      if (chain) { chain.modules.comp.threshold = parseFloat(e.target.value); processOffline(); }
    });
    els.paramCompRatio.addEventListener('input', (e) => {
      els.valCompRatio.textContent = e.target.value + ' : 1';
      if (chain) { chain.modules.comp.ratio = parseFloat(e.target.value); processOffline(); }
    });
    els.paramCompMakeup.addEventListener('input', (e) => {
      els.valCompMakeup.textContent = formatDb(e.target.value);
      if (chain) { chain.modules.comp.makeup = parseFloat(e.target.value); processOffline(); }
    });

    els.paramLimCeiling.addEventListener('input', (e) => {
      els.valLimCeiling.textContent = formatDb(e.target.value, 'dBTP');
      if (chain) { chain.modules.limiter.setCeiling(parseFloat(e.target.value)); processOffline(); }
    });

    // Modals
    els.btnCloseModal.addEventListener('click', closeModuleModal);
    els.modalBackdrop.addEventListener('click', closeModuleModal);
    els.btnCloseMp.addEventListener('click', closeMarketplace);
    els.mpBackdrop.addEventListener('click', closeMarketplace);
    els.btnCloseFix.addEventListener('click', closeFixModal);
    els.fixBackdrop.addEventListener('click', closeFixModal);

    // Module modal items
    document.querySelectorAll('.module-item').forEach(item => {
      item.addEventListener('click', () => addModule(item.dataset.module));
    });

    // Fix
    document.getElementById('btnApplyFix').addEventListener('click', applyFix);

    // Add module button
    els.btnAddModule.addEventListener('click', openModuleModal);

    // Header nav tabs
    els.navTabs.forEach(tab => {
      tab.addEventListener('click', () => handleNav(tab.dataset.nav));
    });

    // Fix & Remaster (tombol di header)
    if (els.btnFixRemaster) els.btnFixRemaster.addEventListener('click', openFixModal);

    // Marketplace: pencarian + delegasi klik tombol "Muat"
    if (els.mpSearch) {
      els.mpSearch.addEventListener('input', (e) => renderMarketplace(e.target.value));
    }
    if (els.mpGrid) {
      els.mpGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-preset-id]');
        if (btn) applyMarketplacePreset(btn.dataset.presetId);
      });
    }

    // Item modal bisa dipilih dengan keyboard (Enter/Space)
    document.querySelectorAll('.module-item').forEach(item => {
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          addModule(item.dataset.module);
        }
      });
    });

    // Escape menutup modal yang terbuka
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (e.key !== 'Escape') return;
      closeModuleModal();
      closeMarketplace();
      closeFixModal();
      closeExportModal();
    });
  }

  // Nonaktifkan aksi yang butuh track sampai ada audio dimuat.
  function updateEmptyState() {
    const has = !!audioBuffer;
    document.body.classList.toggle('has-track', has);
    [els.btnPlay, els.btnStop, els.btnScan, els.btnFixRemaster, els.btnExport, els.btnAB, els.btnNormalize, els.targetSelect]
      .forEach(btn => { if (btn) btn.disabled = !has; });
  }

  function rmsOfInterleaved(samples) {
    if (!samples || !samples.length) return 0;
    let sum = 0;
    const step = Math.max(1, Math.floor(samples.length / 200000));
    let n = 0;
    for (let i = 0; i < samples.length; i += step) { sum += samples[i] * samples[i]; n++; }
    return n ? Math.sqrt(sum / n) : 0;
  }

  // Gain penyeimbang agar A (mastered) dan B (asli) sama kerasnya.
  function levelMatchGain() {
    if (!processedBuffer || !originalBuffer) return 1;
    const proc = rmsOfInterleaved(processedBuffer);
    const orig = rmsOfInterleaved(interleave(originalBuffer));
    if (!proc || !orig) return 1;
    return Math.min(4, Math.max(0.25, orig / proc));
  }

  function snapshotState() {
    const sliders = {};
    document.querySelectorAll('.param-slider').forEach(s => { sliders[s.id] = s.value; });
    const toggles = {};
    document.querySelectorAll('.toggle-switch').forEach(t => { toggles[t.id] = t.getAttribute('aria-checked') === 'true'; });
    return { sliders, toggles, normalizeOn, target: els.targetSelect ? els.targetSelect.value : '-14' };
  }

  let lastUndoKey = null;
  let lastUndoAt = 0;
  function pushUndo(initial, key) {
    if (restoring) return;
    const now = Date.now();
    // Gabungkan geseran slider yang sama dalam 1 detik jadi satu langkah undo.
    if (key && key === lastUndoKey && now - lastUndoAt < 1000 && undoStack.length) {
      undoStack[undoStack.length - 1] = JSON.stringify(snapshotState());
      lastUndoAt = now;
      updateUndoButtons();
      return;
    }
    lastUndoKey = key || null;
    lastUndoAt = now;
    undoStack.push(JSON.stringify(snapshotState()));
    if (undoStack.length > 60) undoStack.shift();
    if (!initial) redoStack = [];
    updateUndoButtons();
  }

  function updateUndoButtons() {
    if (els.btnUndo) els.btnUndo.disabled = undoStack.length < 2;
    if (els.btnRedo) els.btnRedo.disabled = redoStack.length === 0;
  }

  function restoreState(json) {
    const st = JSON.parse(json);
    restoring = true;
    Object.entries(st.sliders).forEach(([id, v]) => {
      const el = document.getElementById(id);
      if (el && el.value !== v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    Object.entries(st.toggles).forEach(([id, on]) => {
      const el = document.getElementById(id);
      if (el && (el.getAttribute('aria-checked') === 'true') !== on) el.click();
    });
    normalizeOn = !!st.normalizeOn;
    if (els.btnNormalize) els.btnNormalize.setAttribute('aria-pressed', String(normalizeOn));
    if (els.targetSelect) els.targetSelect.value = st.target;
    restoring = false;
    processOffline();
  }

  function undo() {
    if (undoStack.length < 2) return;
    redoStack.push(undoStack.pop());
    restoreState(undoStack[undoStack.length - 1]);
    updateUndoButtons();
    toast('Diurungkan', 'info');
  }

  function redo() {
    if (!redoStack.length) return;
    const next = redoStack.pop();
    undoStack.push(next);
    restoreState(next);
    updateUndoButtons();
    toast('Diulangi', 'info');
  }

  function seekTo(sec) {
    playOffset = Math.min(Math.max(0, sec), Math.max(0, audioBuffer.duration - 0.05));
    updatePlayhead(playOffset);
    if (isPlaying && audioContext) {
      const old = sourceNode; sourceNode = null;
      if (old) { try { old.stop(); } catch (e) { /* abaikan */ } old.disconnect(); }
      startPlayback(playOffset);
    }
  }

  function updatePlayhead(sec) {
    if (!audioBuffer) return;
    if (els.playhead) els.playhead.style.left = (100 * sec / audioBuffer.duration) + '%';
    const sr = audioBuffer.sampleRate + ' Hz';
    const ch = audioBuffer.numberOfChannels === 2 ? 'Stereo' : 'Mono';
    els.trackMeta.textContent = `${formatDuration(sec)} / ${formatDuration(audioBuffer.duration)} · ${sr} · ${ch}`;
  }

  function tickPlayhead() {
    if (!isPlaying || !audioContext) return;
    updatePlayhead(Math.min(audioBuffer.duration, playOffset + (audioContext.currentTime - playStartTime)));
    rafId = requestAnimationFrame(tickPlayhead);
  }

  function handleNav(name) {
    if (name === 'bulk') {
      toast('Bulk Mastering segera hadir. Untuk sekarang, mastering satu per satu dulu ya.', 'info');
      return;
    }
    els.navTabs.forEach(t => t.classList.toggle('active', t.dataset.nav === name));
    if (name === 'marketplace') {
      openMarketplace();
    } else {
      closeModuleModal();
      closeMarketplace();
      closeFixModal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ============================================================
  // File Loading
  // ============================================================
  async function loadFile(file) {
    try {
      setStatus('Memuat file...', true);
      const arrayBuffer = await file.arrayBuffer();

      if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }

      audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
      originalBuffer = audioBuffer;

      stopPlayback();
      ensureChain(audioBuffer.sampleRate);
      chain.setSampleRate(audioBuffer.sampleRate);
      applySlidersToChain();
      processedBuffer = null;
      lastDrawnBuffer = null;

      // Update UI (status masih RAW sampai proses mastering selesai)
      els.trackName.textContent = file.name;
      els.trackName.title = file.name;
      const duration = formatDuration(audioBuffer.duration);
      const sr = audioBuffer.sampleRate + ' Hz';
      const ch = audioBuffer.numberOfChannels === 2 ? 'Stereo' : 'Mono';
      els.trackMeta.textContent = `00:00 / ${duration} · ${sr} · ${ch} · 24-Bit`;
      showStatusPills(false);
      updateEmptyState();
      renderMeters(null);
      renderCompliance(null);
      lastDrawnBuffer = interleave(audioBuffer);
      drawWaveform(lastDrawnBuffer);
      drawFFT(lastDrawnBuffer);

      setStatus('Siap', false);
      toast(`File dimuat: ${file.name}`, 'success');
      log(`File dimuat: ${file.name} (${duration})`);

      // Auto analysis after short delay
      setTimeout(() => runAnalysis(), 500);

    } catch (err) {
      console.error(err);
      toast('Gagal memuat file audio', 'error');
      setStatus('Siap', false);
    }
  }

  async function loadDemoTrack() {
    // Generate a demo synthwave-like track
    try {
      setStatus('Membuat demo track...', true);
      if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }

      const sampleRate = audioContext.sampleRate;
      const duration = 16; // seconds
      const numFrames = sampleRate * duration;
      const numChannels = 2;
      const buffer = audioContext.createBuffer(numChannels, numFrames, sampleRate);

      // Demo synthwave sungguhan: 112 BPM, progresi Am–F–C–G, kick tiap
      // ketukan, bass gated 1/8, arp 1/16, pad, dan hat offbeat. Demo lama
      // hanya nada konstan 55/110/220 Hz tanpa beat sehingga wajar terbaca
      // Classical oleh detektor genre.
      const bpm = 112;
      const beat = 60 / bpm;
      const chords = [
        { root: 55.00, tones: [220.00, 261.63, 329.63, 440.00] },  // Am
        { root: 43.65, tones: [174.61, 220.00, 261.63, 349.23] },  // F
        { root: 65.41, tones: [196.00, 261.63, 329.63, 392.00] },  // C
        { root: 49.00, tones: [196.00, 246.94, 293.66, 392.00] },  // G
      ];
      const mono = new Float32Array(numFrames);
      let prevNoise = 0;
      for (let i = 0; i < numFrames; i++) {
        const t = i / sampleRate;
        const bar = Math.floor(t / (beat * 4)) % 4;
        const chord = chords[bar];
        const beatPos = (t % beat) / beat;
        const eighthPos = (t % (beat / 2)) / (beat / 2);
        const sixteenth = Math.floor(t / (beat / 4));
        const sixteenthPos = (t % (beat / 4)) / (beat / 4);

        // Kick: sine pitch-drop tiap ketukan
        const kickFreq = 45 + 75 * Math.exp(-beatPos * 18);
        const kick = Math.sin(2 * Math.PI * kickFreq * (t % beat)) * 0.42 * Math.exp(-beatPos * 7);

        // Bass gated 1/8, oktaf bergantian, harmonik saw lembut
        const bassFreq = chord.root * (Math.floor(t / (beat / 2)) % 2 ? 2 : 1);
        const bassPhase = 2 * Math.PI * bassFreq * t;
        const bass = (Math.sin(bassPhase) + 0.4 * Math.sin(2 * bassPhase) + 0.18 * Math.sin(3 * bassPhase))
          * 0.18 * Math.exp(-eighthPos * 1.2);

        // Arp 1/16 naik-turun akor
        const arpIndex = [0, 1, 2, 3, 2, 1][sixteenth % 6];
        const arpFreq = chord.tones[arpIndex];
        const arpPhase = 2 * Math.PI * arpFreq * t;
        const arp = (Math.sin(arpPhase) + 0.5 * Math.sin(2 * arpPhase) + 0.3 * Math.sin(3 * arpPhase))
          * 0.14 * Math.exp(-sixteenthPos * 2);

        // Pad akor
        let pad = 0;
        for (const f of chord.tones) pad += Math.sin(2 * Math.PI * (f / 2) * t);
        pad *= 0.035;

        // Hat offbeat (noise high-pass sederhana)
        const noise = Math.random() * 2 - 1;
        const hp = noise - prevNoise;
        prevNoise = noise;
        const hat = hp * 0.07 * Math.exp(-eighthPos * 6);
        // Snare noise di ketukan 2 & 4
        const beatInBar = Math.floor(t / beat) % 4;
        const snare = (beatInBar === 1 || beatInBar === 3)
          ? hp * 0.16 * Math.exp(-beatPos * 9) : 0;

        mono[i] = kick + bass + arp + pad + hat + snare;
      }
      // Normalisasi puncak ke -1 dBFS, tanpa clipping buatan
      let peak = 0;
      for (let i = 0; i < numFrames; i++) peak = Math.max(peak, Math.abs(mono[i]));
      const gain = peak > 0 ? 0.89 / peak : 1;
      for (let c = 0; c < numChannels; c++) {
        const ch = buffer.getChannelData(c);
        const delay = c === 1 ? Math.round(sampleRate * 0.00035) : 0;
        for (let i = 0; i < numFrames; i++) {
          ch[i] = mono[Math.max(0, i - delay)] * gain * (c === 1 ? 0.98 : 1);
        }
      }

      audioBuffer = buffer;
      originalBuffer = buffer;
      stopPlayback();
      ensureChain(sampleRate);
      chain.setSampleRate(sampleRate);
      applySlidersToChain();
      processedBuffer = null;
      lastDrawnBuffer = null;

      els.trackName.textContent = 'Suno_Synthwave_Demo_v4.wav';
      els.trackName.title = 'Suno_Synthwave_Demo_v4.wav';
      els.trackMeta.textContent = `00:00 / 00:16 · ${sampleRate} Hz · Stereo · 24-Bit`;
      showStatusPills(false);
      updateEmptyState();
      renderMeters(null);
      renderCompliance(null);
      lastDrawnBuffer = interleave(audioBuffer);
      drawWaveform(lastDrawnBuffer);
      drawFFT(lastDrawnBuffer);

      setStatus('Siap', false);
      toast('Demo track dimuat', 'success');

      setTimeout(() => runAnalysis(), 500);

    } catch (err) {
      console.error(err);
      toast('Gagal membuat demo track', 'error');
      setStatus('Siap', false);
    }
  }

  // ============================================================
  // Analysis
  // ============================================================
  async function runAnalysis() {
    if (!audioBuffer) {
      toast('Muat file audio atau klik Demo dulu, baru Scan.', 'warning');
      return;
    }

    try {
      setStatus('Menganalisis genre...', true);
      els.btnScan.disabled = true;

      const features = await GenreDetector.FeatureExtractor.analyze(audioBuffer, (p) => {
        // Progress could be shown here
      });
      const result = GenreDetector.Classifier.classify(features);

      currentGenre = result.primary;
      currentProfile = GenreDetector.Classifier.getProfile(currentGenre.id);

      // Update UI (dropdown hanya punya 7 genre umum — jangan kosongkan jika
      // genre terdeteksi tidak ada di daftar pilihan manual)
      const top3 = result.top5.slice(0, 3).map(g => g.name).join(' / ');
      els.genreResult.textContent = currentGenre.uncertain
        ? `${currentGenre.name.toUpperCase()}? · ${Math.round(currentGenre.confidence)}% · ${top3}`
        : `${currentGenre.name.toUpperCase()} · ${Math.round(currentGenre.confidence)}% MATCH`;
      els.genreResult.title = `Kandidat teratas: ${top3}`;
      if (els.genreSelect.querySelector(`option[value="${currentGenre.id}"]`)) {
        els.genreSelect.value = currentGenre.id;
      }

      // Skor mepet = tebakan; jangan timpa slider pengguna dengan preset
      // yang belum tentu benar. Biarkan ia memilih manual.
      if (!currentGenre.uncertain) {
        applyGenreMastering(currentGenre.id, currentProfile);
        // Hasil mastering langsung dibawa ke target loudness terpilih;
        // tombol Normalize terlihat aktif dan bisa dimatikan pengguna.
        normalizeOn = true;
        if (els.btnNormalize) els.btnNormalize.setAttribute('aria-pressed', 'true');
        processOfflineNow();
      }

      els.btnScan.disabled = false;
      setStatus('Analisis selesai', false);

      toast(currentGenre.uncertain
        ? `Genre belum pasti (${top3}) — preset tidak diterapkan otomatis`
        : `Genre terdeteksi: ${currentGenre.name} (${Math.round(currentGenre.confidence)}%)`,
        currentGenre.uncertain ? 'warning' : 'success');
      log(`Analisis: ${currentGenre.name} - BPM ${features.bpm}`);

    } catch (err) {
      console.error(err);
      toast('Analisis gagal', 'error');
      setStatus('Siap', false);
      els.btnScan.disabled = false;
    }
  }

  function applyGenrePreset(genreId) {
    const profile = GenreDetector.Classifier.getProfile(genreId);
    const genre = GenreDetector.Classifier.getAllGenres().find(g => g.id === genreId);
    currentGenre = { id: genreId, name: genre ? genre.name : genreId, family: genre ? genre.family : '', confidence: 100 };
    currentProfile = profile;
    els.genreResult.textContent = `${currentGenre.name.toUpperCase()} · MANUAL`;

    // Terapkan profil genre secara penuh (EQ, exciter, M/S, comp, limiter)
    // agar konsisten dengan hasil auto-scan, bukan hanya sebagian slider.
    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    applyGenreMastering(genreId, profile);

    toast(`Preset diterapkan: ${currentGenre.name}`, 'success');
  }

  // ============================================================
  // Apply Genre-Aware Mastering
  // ============================================================
  function applyGenreMastering(genreId, profile) {
    if (!chain) return;
    const p = profile;

    // Set UI sliders
    els.paramEqBass.value = p.bass;
    els.valEqBass.textContent = formatDb(p.bass);
    els.paramEqPres.value = p.presence;
    els.valEqPres.textContent = formatDb(p.presence);
    els.paramEqAir.value = p.air;
    els.valEqAir.textContent = formatDb(p.air);
    els.paramLimCeiling.value = p.truePeak;
    els.valLimCeiling.textContent = formatDb(p.truePeak, 'dBTP');

    // De-clipper
    chain.setModuleEnabled('declipper', true);
    chain.modules.declipper.setThreshold(0.95);

    // Exciter
    const exciteAmount = genreId === 'metal' || genreId === 'rock' ? 0.25 :
                         genreId === 'edm' || genreId === 'electropop' ? 0.35 :
                         genreId === 'classical' || genreId === 'ambient' ? 0.05 : 0.15;
    chain.setModuleEnabled('exciter', exciteAmount > 0);
    chain.modules.exciter.amount = exciteAmount;
    chain.modules.exciter.mix = 0.25;
    els.paramExcAmount.value = exciteAmount * 100;
    els.valExcAmount.textContent = (exciteAmount * 100) + '%';

    // M/S EQ
    chain.setModuleEnabled('mseq', true);
    const sideGain = genreId === 'edm' || genreId === 'house' || genreId === 'trance' ? 2 :
                     genreId === 'rnb' || genreId === 'soul' || genreId === 'country' ? -1 : 0;
    chain.modules.mseq.sideEQ.setBand(0, 8000, sideGain, 1);
    els.paramMsWidth.value = 100 + sideGain * 20;
    els.valMsWidth.textContent = (100 + sideGain * 20) + '%';

    // Genre EQ
    chain.setModuleEnabled('geq', true);
    chain.modules.geq.setHighPass(genreId === 'hiphop' || genreId === 'trap' || genreId === 'edm' ? 30 : 20, 0.7);
    chain.modules.geq.setLowPass(genreId === 'classical' || genreId === 'ambient' ? 18000 : 20000, 0.7);
    chain.modules.geq.setBand(0, 100, p.bass, 0.7);
    chain.modules.geq.setBand(1, 500, -1, 1);
    chain.modules.geq.setBand(2, 3000, p.presence, 1);
    chain.modules.geq.setBand(3, 10000, p.air, 1);

    // Compressor
    const compRatio = genreId === 'classical' || genreId === 'ambient' || genreId === 'jazz' ? 1.5 :
                      genreId === 'hiphop' || genreId === 'trap' || genreId === 'edm' ? 5 : 3;
    chain.setModuleEnabled('comp', true);
    chain.modules.comp.threshold = -14;
    chain.modules.comp.ratio = compRatio;
    chain.modules.comp.attack = genreId === 'hiphop' || genreId === 'trap' ? 0.005 : 0.01;
    chain.modules.comp.release = 0.1;
    chain.modules.comp.makeup = 2;
    els.paramCompThresh.value = -14;
    els.valCompThresh.textContent = '-14 dB';
    els.paramCompRatio.value = compRatio;
    els.valCompRatio.textContent = compRatio + ' : 1';
    els.paramCompMakeup.value = 2;
    els.valCompMakeup.textContent = '+2.0 dB';

    // Limiter
    chain.setModuleEnabled('limiter', true);
    chain.modules.limiter.setCeiling(p.truePeak);

    renderChainUI();
    processOffline();
  }

  // ============================================================
  // Chain UI
  // ============================================================
  function renderChainUI() {
    if (!chain) return;

    // Update toggle states
    const toggles = {
      declipper: els.toggleDeclipper,
      geq: els.toggleGeq,
      exciter: els.toggleExciter,
      comp: els.toggleComp,
      limiter: els.toggleLimiter,
    };

    Object.entries(toggles).forEach(([name, el]) => {
      if (!el) return;
      const active = !!chain.moduleEnabled[name];
      el.classList.toggle('active', active);
      el.setAttribute('aria-checked', String(active));
      const card = el.closest('.module-card');
      if (card) card.classList.toggle('is-disabled', !active);
    });
  }

  function cardForModule(chainName) {
    const toggles = {
      declipper: els.toggleDeclipper,
      geq: els.toggleGeq,
      exciter: els.toggleExciter,
      comp: els.toggleComp,
      limiter: els.toggleLimiter,
    };
    const el = toggles[chainName];
    return el ? el.closest('.module-card') : null;
  }

  // ============================================================
  // Module Management
  // ============================================================
  function toggleBool(moduleName, toggleEl) {
    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    const name = resolveModule(moduleName);
    const active = !chain.moduleEnabled[name];
    chain.setModuleEnabled(name, active);
    if (toggleEl) {
      toggleEl.classList.toggle('active', active);
      toggleEl.setAttribute('aria-checked', String(active));
      const card = toggleEl.closest('.module-card');
      if (card) card.classList.toggle('is-disabled', !active);
    }
    processOffline();
  }

  function removeModule(moduleName) {
    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    const name = resolveModule(moduleName);
    chain.setModuleEnabled(name, false);
    renderChainUI();
    processOffline();
    toast(`Modul ${name} dinonaktifkan`, 'info');
  }

  function addModule(name) {
    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    // Nama dari modal ("ms-eq", "compressor") harus dipetakan ke kunci chain
    // ("mseq", "comp") — sebelumnya kedua modul itu diam-diam tidak aktif.
    const chainName = resolveModule(name);
    chain.setModuleEnabled(chainName, true);
    closeModuleModal();
    renderChainUI();
    processOffline();
    toast(`Modul ditambahkan: ${name}`, 'success');
  }

  function setModalVisible(el, visible) {
    if (!el) return;
    el.style.display = visible ? 'flex' : 'none';
    el.setAttribute('aria-hidden', String(!visible));
  }

  function openModuleModal() { setModalVisible(els.moduleModal, true); }
  function closeModuleModal() { setModalVisible(els.moduleModal, false); }
  function openMarketplace() { renderMarketplace(els.mpSearch ? els.mpSearch.value : ''); setModalVisible(els.mpModal, true); }
  function closeMarketplace() { setModalVisible(els.mpModal, false); }
  function closeFixModal() { setModalVisible(els.fixModal, false); }

  // ============================================================
  // Offline Processing
  // ============================================================
  // Debounce: memproses ulang seluruh track setiap event slider membuat UI
  // membeku. Tunggu jeda singkat lalu proses sekali.
  function processOffline() {
    if (!audioBuffer || !chain) return;
    clearTimeout(processTimer);
    processTimer = setTimeout(() => { processTimer = null; doProcessOffline(); }, 150);
  }

  function processOfflineNow() {
    clearTimeout(processTimer);
    processTimer = null;
    doProcessOffline();
  }

  function doProcessOffline() {
    if (!audioBuffer || !chain) return;

    try {
      processedBuffer = chain.processBuffer(interleave(audioBuffer), audioBuffer.sampleRate);
      chain.computeMetrics();

      let metrics = chain.getMetrics();
      lastGainDb = 0;
      if (normalizeOn && isFinite(metrics.integratedLufs)) {
        const target = parseFloat(els.targetSelect ? els.targetSelect.value : -14);
        const ceiling = parseFloat(els.paramLimCeiling.value);
        // Gain menuju target; peak yang melewati ceiling ditangkap limiter
        // (bukan gain-nya yang dibatalkan, supaya target tetap tercapai).
        let gainDb = Math.max(-24, Math.min(24, target - metrics.integratedLufs));
        if (Math.abs(gainDb) > 0.01) {
          const g = Math.pow(10, gainDb / 20);
          const lim = new DSP.TruePeakLimiter(audioBuffer.sampleRate);
          lim.setCeiling(ceiling);
          for (let i = 0; i < processedBuffer.length; i += 2) {
            const [l, r] = lim.process(processedBuffer[i] * g, processedBuffer[i + 1] * g);
            processedBuffer[i] = l;
            processedBuffer[i + 1] = r;
          }
          lastGainDb = gainDb;
          metrics = { ...metrics,
            integratedLufs: metrics.integratedLufs + gainDb,
            truePeakDb: Math.min(metrics.truePeakDb + gainDb, ceiling) };
        }
      }
      lastMetrics = metrics;
      renderMeters(metrics);
      renderCompliance(metrics);
      if (els.fftPhase && isFinite(metrics.correlation)) {
        els.fftPhase.textContent = (metrics.correlation >= 0 ? '+' : '') + metrics.correlation.toFixed(2);
      }
      showStatusPills(true);
      lastDrawnBuffer = processedBuffer;
      drawWaveform(processedBuffer);
      drawFFT(processedBuffer);

    } catch (err) {
      console.error(err);
    }
  }

  function renderMeters(metrics) {
    if (!metrics) {
      els.meterLufs.textContent = '— LUFS';
      els.meterTruePeak.textContent = '— dBTP';
      if (els.fftPhase) els.fftPhase.textContent = '—';
      return;
    }
    const lufs = metrics.integratedLufs;
    const tp = metrics.truePeakDb;
    els.meterLufs.textContent = lufs === -Infinity ? '-∞ LUFS' : lufs.toFixed(1) + ' LUFS';
    els.meterTruePeak.textContent = tp === -Infinity ? '-∞ dBTP' : tp.toFixed(1) + ' dBTP';
  }

  function renderCompliance(metrics) {
    if (!els.complianceSummary) return;
    if (!metrics || typeof Compliance === 'undefined') {
      els.complianceSummary.textContent = 'Streaming: —';
      els.complianceSummary.className = 'compliance-summary';
      return;
    }
    const results = Compliance.check(metrics);
    const summary = Compliance.getSummary(results);
    const spotify = results.find(r => r.id === 'spotify');
    const spotifyOk = spotify && spotify.overall === 'pass';
    els.complianceSummary.textContent = `Streaming ✓ ${summary.pass}/${summary.total}`;
    els.complianceSummary.title =
      `Lolos ${summary.pass}, perhatian ${summary.notice}, gagal ${summary.fail} dari ${summary.total} platform` +
      (spotify ? ` · Spotify target ${spotify.target} LUFS` : '') +
      `. ${Compliance.getRecommendation(results, metrics)}`;
    els.complianceSummary.className = 'compliance-summary ' +
      (summary.fail > 0 ? 'fail' : (summary.notice > 0 || !spotifyOk ? 'warn' : 'ok'));
    if (els.complianceDetail) {
      const label = { pass: 'Lolos', notice: 'Perhatian', fail: 'Gagal' };
      els.complianceDetail.innerHTML = '<table><tr><th>Platform</th><th>Target</th><th>Selisih</th><th>Status</th></tr>' +
        results.map(r => `<tr><td>${escapeHTML(r.name)}</td><td>${r.target} LUFS</td><td>${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(1)} dB</td><td class="st-${r.overall}">${label[r.overall]}</td></tr>`).join('') +
        '</table>';
    }
  }

  // ============================================================
  // Waveform Drawing
  // ============================================================
  // Sesuaikan ukuran canvas dengan kontainer & devicePixelRatio (tampilan
  // tajam di layar retina/HP, tidak lagi melebar dari atribut 1400x320).
  function fitCanvas(canvas) {
    const parent = canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: 300, height: 200 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function observeCanvasResize() {
    if (typeof ResizeObserver === 'undefined' || !els.waveformCanvas) return;
    let raf = null;
    const redraw = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = null;
        if (lastDrawnBuffer) {
          drawWaveform(lastDrawnBuffer);
          drawFFT(lastDrawnBuffer);
        }
      });
    };
    const ro = new ResizeObserver(redraw);
    if (els.waveformCanvas.parentElement) ro.observe(els.waveformCanvas.parentElement);
    if (els.fftCanvas && els.fftCanvas.parentElement) ro.observe(els.fftCanvas.parentElement);
  }

  function drawWaveform(buffer) {
    if (!els.waveformCanvas) return;
    const { ctx, w, h } = fitCanvas(els.waveformCanvas);
    ctx.clearRect(0, 0, w, h);

    // Garis tengah
    const centerY = h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(w, centerY);
    ctx.stroke();

    if (!buffer || buffer.length < 2) return; // drop zone HTML yang memberi petunjuk

    // Hitung puncak per piksel sekali saja (versi lama: 3x loop penuh buffer)
    const numFrames = Math.floor(buffer.length / 2);
    const peaks = new Float32Array(w);
    const step = Math.max(1, Math.floor(numFrames / w));
    for (let x = 0; x < w; x++) {
      const start = Math.min(numFrames - 1, x * step);
      const end = Math.min(numFrames, start + step);
      let max = 0;
      for (let i = start; i < end; i++) {
        const a = Math.abs(buffer[i * 2]);
        const b = Math.abs(buffer[i * 2 + 1]);
        if (a > max) max = a;
        if (b > max) max = b;
      }
      peaks[x] = max;
    }

    // Area waveform terisi gradien oranye, cermin atas/bawah
    const amp = centerY - 10;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(234,88,12,0.78)');
    grad.addColorStop(0.5, 'rgba(245,158,11,0.92)');
    grad.addColorStop(1, 'rgba(234,88,12,0.78)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      const y = centerY - peaks[x] * amp;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = w - 1; x >= 0; x--) {
      ctx.lineTo(x, centerY + peaks[x] * amp);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawFFT(buffer) {
    if (!els.fftCanvas) return;
    const { ctx, w, h } = fitCanvas(els.fftCanvas);
    ctx.clearRect(0, 0, w, h);

    // Garis grid horizontal
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let gy = 0.25; gy < 1; gy += 0.25) {
      ctx.beginPath();
      ctx.moveTo(0, h * gy);
      ctx.lineTo(w, h * gy);
      ctx.stroke();
    }

    if (!buffer || buffer.length < 2) {
      ctx.fillStyle = 'rgba(168,162,158,0.9)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Spektrum muncul setelah track dimuat', w / 2, h / 2);
      return;
    }

    const numFrames = Math.floor(buffer.length / 2);
    const numBars = 56;
    const barGap = 3;
    const barWidth = Math.max(2, w / numBars - barGap);

    for (let i = 0; i < numBars; i++) {
      const start = Math.floor((i / numBars) * numFrames);
      const end = Math.floor(((i + 1) / numBars) * numFrames);
      let energy = 0;
      const stride = Math.max(1, Math.floor((end - start) / 64));
      let count = 0;
      for (let j = start; j < end && j < numFrames; j += stride) {
        energy += Math.abs(buffer[j * 2]) + Math.abs(buffer[j * 2 + 1]);
        count++;
      }
      energy = count > 0 ? (energy / count) * 2.2 : 0; // rata-rata -> skala

      const barHeight = Math.min(h * 0.92, Math.sqrt(Math.max(0, energy)) * h * 0.9);
      const x = i * (w / numBars) + barGap / 2;
      const y = h - barHeight;

      const hue = 26 - (i / numBars) * 12; // oranye -> oranye tua, selaras tema
      ctx.fillStyle = `hsl(${hue}, 86%, 56%)`;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, barWidth, Math.max(0, barHeight), [3, 3, 0, 0]);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();
    }
  }

  // ============================================================
  // Fix & Remaster
  // ============================================================
  async function openFixModal() {
    if (!audioBuffer) {
      toast('Muat file audio atau klik Demo dulu.', 'warning');
      return;
    }
    ensureChain(audioBuffer.sampleRate);
    if (!processedBuffer) processOfflineNow();

    const metrics = chain.getMetrics() || {};
    const issues = [];

    if (isFinite(metrics.clipPercent) && metrics.clipPercent > 1) {
      issues.push({ name: 'Clipping', desc: `${metrics.clipPercent.toFixed(1)}% sampel ter-clipping`, severity: 'high' });
    }
    if (isFinite(metrics.truePeakDb) && metrics.truePeakDb > -1) {
      issues.push({ name: 'True Peak Tinggi', desc: `Peak ${metrics.truePeakDb.toFixed(1)} dBTP melebihi -1 dBTP`, severity: 'high' });
    }
    if (isFinite(metrics.dynamicRangeDb) && metrics.dynamicRangeDb > 0 && metrics.dynamicRangeDb < 5) {
      issues.push({ name: 'Dynamic Range Rendah', desc: `${metrics.dynamicRangeDb.toFixed(1)} dB DR`, severity: 'medium' });
    }
    if (currentProfile && isFinite(metrics.integratedLufs) && metrics.integratedLufs < currentProfile.lufs - 4) {
      issues.push({ name: 'Loudness Rendah', desc: `Di bawah target ${currentProfile.lufs} LUFS`, severity: 'low' });
    }

    if (issues.length === 0) {
      toast('Tidak ada masalah yang terdeteksi', 'info');
      return;
    }

    els.fixIssues.innerHTML = issues.map(iss => `
      <div class="fix-issue">
        <div class="fix-issue-info">
          <div class="fi-name">${escapeHTML(iss.name)}</div>
          <div class="fi-desc">${escapeHTML(iss.desc)}</div>
        </div>
        <span class="fix-issue-severity ${escapeHTML(iss.severity)}">${escapeHTML(iss.severity)}</span>
      </div>
    `).join('');

    setModalVisible(els.fixModal, true);
  }

  function applyFix() {
    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    if (!currentProfile) currentProfile = { truePeak: -1 };

    chain.setModuleEnabled('declipper', true);
    chain.modules.declipper.setThreshold(0.90);
    els.paramDeclipThresh.value = 0.90;
    els.valDeclipThresh.textContent = '0.90';

    chain.setModuleEnabled('limiter', true);
    chain.modules.limiter.setCeiling(currentProfile.truePeak);
    els.paramLimCeiling.value = currentProfile.truePeak;
    els.valLimCeiling.textContent = formatDb(currentProfile.truePeak, 'dBTP');

    chain.modules.comp.makeup = 3;
    els.paramCompMakeup.value = 3;
    els.valCompMakeup.textContent = formatDb(3);

    renderChainUI();
    processOfflineNow();
    closeFixModal();
    toast('Perbaikan diterapkan dan remaster selesai', 'success');
  }

  // ============================================================
  // Export
  // ============================================================
  function openExportModal() {
    if (!audioBuffer) { toast('Muat file audio atau klik Demo dulu untuk diexport', 'warning'); return; }
    processOfflineNow();
    const m = lastMetrics || {};
    const lufs = isFinite(m.integratedLufs) ? m.integratedLufs.toFixed(1) + ' LUFS' : '—';
    const tp = isFinite(m.truePeakDb) ? m.truePeakDb.toFixed(1) + ' dBTP' : '—';
    const target = els.targetSelect ? els.targetSelect.value : '-14';
    let text = `Loudness: ${lufs} (target ${target} LUFS)\nTrue peak: ${tp}`;
    if (normalizeOn) text += `\nNormalize: ${lastGainDb >= 0 ? '+' : ''}${lastGainDb.toFixed(1)} dB`;
    if (isFinite(m.truePeakDb) && m.truePeakDb > -1) text += '\n⚠ True peak di atas −1 dBTP: berisiko clipping di streaming.';
    if (els.exportSummary) els.exportSummary.textContent = text;
    const base = (els.trackName.title || 'audio').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_');
    const genre = currentGenre ? currentGenre.id : 'mastered';
    if (els.exportName) els.exportName.value = `mastered_${genre}_${base}`;
    setModalVisible(els.exportModal, true);
  }

  function closeExportModal() { if (els.exportModal) setModalVisible(els.exportModal, false); }

  async function doExport() {
    closeExportModal();
    await exportMaster();
  }

  async function exportMaster() {
    if (!audioBuffer) {
      toast('Muat file audio atau klik Demo dulu untuk diexport', 'warning');
      return;
    }

    try {
      setStatus('Mengexport...', true);
      if (els.btnExport) els.btnExport.disabled = true;

      // Pastikan hasil proses terbaru (termasuk perubahan slider terakhir)
      processOfflineNow();
      if (!processedBuffer) throw new Error('Belum ada audio hasil proses');

      const fmt = els.exportFormat ? els.exportFormat.value : '24';
      const bits = fmt === '32f' ? 32 : parseInt(fmt, 10);
      const dither = !!(els.exportDither && els.exportDither.checked) && bits < 32;
      let samples = processedBuffer;
      let rate = audioBuffer.sampleRate;
      const wantRate = els.exportRate ? parseInt(els.exportRate.value, 10) : 0;
      if (wantRate && wantRate !== rate) {
        samples = await resampleInterleaved(processedBuffer, rate, wantRate);
        rate = wantRate;
      }
      const wav = encodeWAV(samples, 2, rate, bits, dither);
      const blob = new Blob([wav], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);

      const name = ((els.exportName && els.exportName.value) || 'mastered').replace(/[^\w-]+/g, '_');

      const a = document.createElement('a');
      a.href = url;
      a.download = `${name}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      toast(`Export berhasil! WAV ${bits === 32 ? '32-bit float' : bits + '-bit'} · ${rate} Hz siap distribusi.`, 'success');
      setStatus('Siap', false);
    } catch (err) {
      console.error(err);
      toast('Export gagal', 'error');
      setStatus('Siap', false);
    } finally {
      if (els.btnExport) els.btnExport.disabled = false;
    }
  }

  async function resampleInterleaved(samples, fromRate, toRate) {
    const frames = Math.floor(samples.length / 2);
    const offline = new OfflineAudioContext(2, Math.ceil(frames * toRate / fromRate), toRate);
    const buf = offline.createBuffer(2, frames, fromRate);
    const l = buf.getChannelData(0), r = buf.getChannelData(1);
    for (let i = 0; i < frames; i++) { l[i] = samples[i * 2]; r[i] = samples[i * 2 + 1]; }
    const src = offline.createBufferSource();
    src.buffer = buf;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    return interleave(rendered);
  }

  // WAV PCM 16/24-bit atau 32-bit float, dither TPDF opsional.
  function encodeWAV(samples, numChannels, sampleRate, bits = 24, dither = false) {
    const isFloat = bits === 32;
    const bytesPerSample = bits / 8;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = samples.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, isFloat ? 3 : 1, true); // 3=float, 1=PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bits, true); // bits per sample
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    const maxInt = Math.pow(2, bits - 1) - 1;
    for (let i = 0; i < samples.length; i++) {
      let s = samples[i];
      if (isFloat) {
        view.setFloat32(offset, s, true);
        offset += 4;
        continue;
      }
      if (dither) s += (Math.random() + Math.random() - 1) / maxInt; // TPDF
      s = Math.max(-1, Math.min(1, s));
      const v = Math.round(s < 0 ? s * (maxInt + 1) : s * maxInt);
      for (let b = 0; b < bytesPerSample; b++) view.setUint8(offset + b, (v >> (8 * b)) & 0xFF);
      offset += bytesPerSample;
    }
    return buffer;
  }

  // ============================================================
  // Playback — memutar hasil mastering, bukan file mentah.
  // (Versi lama memakai flag isSolo yang tidak pernah diatur sehingga
  //  yang terdengar selalu audio asli; dan processedBuffer adalah
  //  Float32Array interleaved, bukan AudioBuffer, sehingga akan error.)
  // ============================================================
  function processedAudioBuffer() {
    const frames = Math.floor(processedBuffer.length / 2);
    const buf = audioContext.createBuffer(2, frames, audioBuffer.sampleRate);
    const chL = buf.getChannelData(0);
    const chR = buf.getChannelData(1);
    for (let i = 0; i < frames; i++) {
      chL[i] = processedBuffer[i * 2];
      chR[i] = processedBuffer[i * 2 + 1];
    }
    return buf;
  }

  function togglePlay() {
    if (!audioBuffer) {
      toast('Muat file audio atau klik Demo dulu.', 'warning');
      return;
    }
    if (!audioContext) return;
    if (audioContext.state === 'suspended') audioContext.resume();

    if (isPlaying) {
      stopPlayback();
      return;
    }

    // Flush perubahan slider yang masih menunggu debounce
    if (processTimer) processOfflineNow();

    try {
      startPlayback(playOffset);
    } catch (err) {
      console.error(err);
      isPlaying = false;
      sourceNode = null;
      if (els.btnPlay) els.btnPlay.innerHTML = PLAY_ICON;
      toast('Gagal memutar audio', 'error');
    }
  }

  function startPlayback(offset) {
      const node = audioContext.createBufferSource();
      const useOriginal = bypassAB || !processedBuffer;
      node.buffer = useOriginal ? originalBuffer : processedAudioBuffer();
      const gain = audioContext.createGain();
      gain.gain.value = useOriginal ? 1 : levelMatchGain();
      node.connect(gain);
      gain.connect(audioContext.destination);

      sourceNode = node;
      isPlaying = true;
      playOffset = offset || 0;
      playStartTime = audioContext.currentTime;
      if (els.btnPlay) els.btnPlay.innerHTML = STOP_ICON;

      node.onended = () => {
        if (sourceNode !== node) return; // sudah dihentikan manual
        sourceNode = null;
        isPlaying = false;
        playOffset = 0;
        if (els.btnPlay) els.btnPlay.innerHTML = PLAY_ICON;
        if (loopPlay) { startPlayback(0); return; }
        updatePlayhead(0);
      };
      node.start(0, playOffset);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tickPlayhead);
  }

  function toggleAB() {
    if (!audioBuffer) return;
    bypassAB = !bypassAB;
    if (els.btnAB) els.btnAB.setAttribute('aria-pressed', String(bypassAB));
    toast(bypassAB ? 'B: audio asli (bypass, volume disamakan)' : 'A: hasil mastering', 'info');
    if (isPlaying && audioContext) {
      const offset = playOffset + (audioContext.currentTime - playStartTime);
      const old = sourceNode;
      sourceNode = null;
      if (old) { try { old.stop(); } catch (e) { /* abaikan */ } old.disconnect(); }
      if (processTimer) processOfflineNow();
      startPlayback(Math.min(offset, Math.max(0, audioBuffer.duration - 0.05)));
    }
  }

  function stopPlayback() {
    if (sourceNode) {
      try { sourceNode.stop(); } catch (e) { /* sudah berhenti */ }
      sourceNode.disconnect();
      sourceNode = null;
    }
    isPlaying = false;
    playOffset = 0;
    cancelAnimationFrame(rafId);
    if (audioBuffer) updatePlayhead(0);
    if (els.btnPlay) els.btnPlay.innerHTML = PLAY_ICON;
  }

  // ============================================================
  // Marketplace
  // ============================================================
  function renderMarketplace(filter = '') {
    if (!els.mpGrid) return;
    const q = String(filter).toLowerCase().trim();
    const presets = Presets.getAll().filter(p => {
      if (!q) return true;
      const haystack = `${p.name} ${p.genre} ${p.author} ${(p.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });

    if (presets.length === 0) {
      els.mpGrid.innerHTML = '<div class="marketplace-empty">Tidak ada preset yang cocok dengan pencarian.</div>';
      return;
    }

    els.mpGrid.innerHTML = presets.map(p => `
      <div class="marketplace-item">
        <div class="marketplace-item-info">
          <div class="mi-name">${escapeHTML(p.name)}</div>
          <div class="mi-genre">${escapeHTML(p.genre)} • oleh ${escapeHTML(p.author)}</div>
        </div>
        <div class="marketplace-item-actions">
          <button type="button" class="btn btn-sm btn-primary" data-preset-id="${escapeHTML(p.id)}">Muat</button>
        </div>
      </div>
    `).join('');
  }

  function applyMarketplacePreset(presetId) {
    const preset = Presets.getById(presetId);
    if (!preset) return;
    closeMarketplace();

    ensureChain(audioBuffer ? audioBuffer.sampleRate : 44100);
    if (!currentProfile) currentProfile = { bass: 0, presence: 0, air: 0, truePeak: -1 };

    if (preset.settings) {
      const s = preset.settings;

      if (s.declipper) {
        chain.setModuleEnabled('declipper', s.declipper.enabled);
        if (isFinite(s.declipper.threshold)) {
          chain.modules.declipper.setThreshold(s.declipper.threshold);
          els.paramDeclipThresh.value = s.declipper.threshold;
          els.valDeclipThresh.textContent = Number(s.declipper.threshold).toFixed(2);
        }
      }

      if (s.exciter) {
        chain.setModuleEnabled('exciter', s.exciter.enabled);
        if (isFinite(s.exciter.amount)) {
          chain.modules.exciter.amount = s.exciter.amount;
          els.paramExcAmount.value = Math.round(s.exciter.amount * 100);
          els.valExcAmount.textContent = Math.round(s.exciter.amount * 100) + '%';
        }
        if (isFinite(s.exciter.mix)) chain.modules.exciter.mix = s.exciter.mix;
      }

      if (s.mseq) chain.setModuleEnabled('mseq', s.mseq.enabled);

      if (s.geq) {
        chain.setModuleEnabled('geq', s.geq.enabled);
        // Terapkan ke band EQ DAN slider UI (versi lama hanya mengubah
        // currentProfile sehingga tidak ada efek suara sama sekali)
        if (isFinite(s.geq.bass)) {
          chain.modules.geq.setBand(0, 100, s.geq.bass, 0.7);
          els.paramEqBass.value = s.geq.bass;
          els.valEqBass.textContent = formatDb(s.geq.bass);
          currentProfile.bass = s.geq.bass;
        }
        if (isFinite(s.geq.presence)) {
          chain.modules.geq.setBand(2, 3000, s.geq.presence, 1);
          els.paramEqPres.value = s.geq.presence;
          els.valEqPres.textContent = formatDb(s.geq.presence);
          currentProfile.presence = s.geq.presence;
        }
        if (isFinite(s.geq.air)) {
          chain.modules.geq.setBand(3, 10000, s.geq.air, 1);
          els.paramEqAir.value = s.geq.air;
          els.valEqAir.textContent = formatDb(s.geq.air);
          currentProfile.air = s.geq.air;
        }
      }

      if (s.comp) {
        chain.setModuleEnabled('comp', s.comp.enabled);
        if (isFinite(s.comp.threshold)) {
          chain.modules.comp.threshold = s.comp.threshold;
          els.paramCompThresh.value = s.comp.threshold;
          els.valCompThresh.textContent = formatDb(s.comp.threshold);
        }
        if (isFinite(s.comp.ratio)) {
          chain.modules.comp.ratio = s.comp.ratio;
          els.paramCompRatio.value = s.comp.ratio;
          els.valCompRatio.textContent = s.comp.ratio + ' : 1';
        }
        if (isFinite(s.comp.makeup)) {
          chain.modules.comp.makeup = s.comp.makeup;
          els.paramCompMakeup.value = s.comp.makeup;
          els.valCompMakeup.textContent = formatDb(s.comp.makeup);
        }
      }

      if (s.limiter) {
        chain.setModuleEnabled('limiter', s.limiter.enabled);
        if (isFinite(s.limiter.ceiling)) {
          chain.modules.limiter.setCeiling(s.limiter.ceiling);
          els.paramLimCeiling.value = s.limiter.ceiling;
          els.valLimCeiling.textContent = formatDb(s.limiter.ceiling, 'dBTP');
        }
      }

      renderChainUI();
      processOfflineNow();
    }
    toast(`Preset dimuat: ${preset.name}`, 'success');
  }

  // ============================================================
  // UI Helpers
  // ============================================================
  function setStatus(text, loading) {
    // Status ditampilkan lewat toast & tombol yang dinonaktifkan sementara.
  }

  function toast(message, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = message;
    const colors = { success: 'var(--success)', error: 'var(--danger)', warning: 'var(--warning)', info: 'var(--accent)' };
    t.style.borderLeftColor = colors[type] || colors.info;
    t.style.display = 'block';
    t.classList.remove('show');
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    requestAnimationFrame(() => t.classList.add('show'));
    toastTimer = setTimeout(() => {
      t.classList.remove('show');
      toastHideTimer = setTimeout(() => { t.style.display = 'none'; }, 350);
    }, 3500);
  }

  function log(msg) { console.log('[SunoMaster]', msg); }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // Expose
  return {
    init,
    applyMarketplacePreset,
    openModuleModal,
    closeModuleModal,
    openMarketplace,
    closeMarketplace,
    openFixModal,
    closeFixModal,
    toggleBool,
  };

})();

document.addEventListener('DOMContentLoaded', () => {
  MasteringChainApp.init();
});
