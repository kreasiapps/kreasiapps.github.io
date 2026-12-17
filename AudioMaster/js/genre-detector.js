/**
 * Mastering Audio - Genre Detector
 * Auto-detects 40+ genres from audio features using Web Audio API
 */

const GenreDetector = (() => {

  const GENRES = [
    // Pop & Mainstream
    { id: 'pop', name: 'Pop', family: 'Pop', descriptors: ['catchy', 'mainstream', 'vocal'] },
    { id: 'electropop', name: 'Electropop', family: 'Electronic', descriptors: ['synth', 'danceable', 'polished'] },
    { id: 'synthwave', name: 'Synthwave', family: 'Electronic', descriptors: ['retro-synth', 'gated-bass', 'arp'] },
    { id: 'kpop', name: 'K-Pop', family: 'Pop', descriptors: ['idol', 'high-energy', 'produced'] },
    { id: 'hiphop', name: 'Hip Hop / Rap', family: 'Hip Hop', descriptors: ['beats', 'bass', 'vocal'] },
    { id: 'trap', name: 'Trap', family: 'Hip Hop', descriptors: ['808', 'hi-hats', 'dark'] },
    { id: 'rnb', name: 'R&B', family: 'R&B', descriptors: ['soulful', 'smooth', 'vocal'] },
    { id: 'soul', name: 'Soul', family: 'R&B', descriptors: ['warm', 'organic', 'groove'] },
    { id: 'funk', name: 'Funk', family: 'R&B', descriptors: ['bass', 'groove', 'brass'] },
    { id: 'disco', name: 'Disco', family: 'Dance', descriptors: ['four-on-floor', 'strings', 'groove'] },
    { id: 'house', name: 'House', family: 'Electronic', descriptors: ['4x4', 'piano', 'uplifting'] },
    { id: 'techno', name: 'Techno', family: 'Electronic', descriptors: ['repetitive', 'industrial', 'dark'] },
    { id: 'trance', name: 'Trance', family: 'Electronic', descriptors: ['melodic', 'euphoric', 'build-ups'] },
    { id: 'dubstep', name: 'Dubstep', family: 'Electronic', descriptors: ['wobble', 'sub-bass', 'half-time'] },
    { id: 'edm', name: 'EDM / Festival', family: 'Electronic', descriptors: ['big-room', 'drops', 'energetic'] },
    { id: 'drumandbass', name: 'Drum & Bass', family: 'Electronic', descriptors: ['fast-breaks', 'bass', 'jungle'] },
    { id: 'garage', name: 'UK Garage', family: 'Electronic', descriptors: ['2-step', 'shuffled', 'soulful'] },
    { id: 'rock', name: 'Rock', family: 'Rock', descriptors: ['guitar', 'drums', 'energetic'] },
    { id: 'alternative', name: 'Alternative Rock', family: 'Rock', descriptors: ['indie', 'raw', 'guitar'] },
    { id: 'punk', name: 'Punk', family: 'Rock', descriptors: ['fast', 'aggressive', 'distorted'] },
    { id: 'metal', name: 'Metal', family: 'Rock', descriptors: ['heavy', 'distorted', 'aggressive'] },
    { id: 'hardrock', name: 'Hard Rock', family: 'Rock', descriptors: ['riffs', 'loud', 'driving'] },
    { id: 'indie', name: 'Indie', family: 'Alternative', descriptors: ['lo-fi', 'guitar', 'authentic'] },
    { id: 'folk', name: 'Folk', family: 'Alternative', descriptors: ['acoustic', 'storytelling', 'organic'] },
    { id: 'acoustic', name: 'Acoustic', family: 'Alternative', descriptors: ['stripped', 'natural', 'vocal'] },
    { id: 'country', name: 'Country', family: 'Country', descriptors: ['twang', 'storytelling', 'acoustic'] },
    { id: 'bluegrass', name: 'Bluegrass', family: 'Country', descriptors: ['banjo', 'fast', 'acoustic'] },
    { id: 'jazz', name: 'Jazz', family: 'Jazz', descriptors: ['swing', 'improvisation', 'complex'] },
    { id: 'blues', name: 'Blues', family: 'Jazz', descriptors: ['soulful', 'guitar', '12-bar'] },
    { id: 'latin', name: 'Latin', family: 'Latin', descriptors: ['percussion', 'rhythmic', 'passionate'] },
    { id: 'reggaeton', name: 'Reggaeton', family: 'Latin', descriptors: ['dem-bow', 'urban', 'spanish'] },
    { id: 'salsa', name: 'Salsa', family: 'Latin', descriptors: ['brass', 'percussion', 'danceable'] },
    { id: 'reggae', name: 'Reggae', family: 'Caribbean', descriptors: ['offbeat', 'bass', 'laid-back'] },
    { id: 'dancehall', name: 'Dancehall', family: 'Caribbean', descriptors: ['riddim', 'digital', 'energetic'] },
    { id: 'afrobeats', name: 'Afrobeats', family: 'African', descriptors: ['percussion', 'rhythmic', 'vocal'] },
    { id: 'amapiano', name: 'Amapiano', family: 'African', descriptors: ['piano', 'log-drum', 'house'] },
    { id: 'classical', name: 'Classical', family: 'Classical', descriptors: ['orchestral', 'dynamic', 'acoustic'] },
    { id: 'orchestral', name: 'Orchestral / Cinematic', family: 'Classical', descriptors: ['epic', 'strings', 'dynamic'] },
    { id: 'ambient', name: 'Ambient', family: 'Electronic', descriptors: ['atmospheric', 'slow', 'space'] },
    { id: 'lofi', name: 'Lo-Fi / Chillhop', family: 'Electronic', descriptors: ['chill', 'dusty', 'hip-hop'] },
    { id: 'chillout', name: 'Chillout', family: 'Electronic', descriptors: ['relaxed', 'downtempo', 'chill'] },
    { id: 'newage', name: 'New Age', family: 'Ambient', descriptors: ['meditative', 'synth', 'peaceful'] },
  ];

  // Genre-specific mastering target profiles
  const GENRE_PROFILES = {
    pop: { lufs: -14, truePeak: -1, dr: 8, bass: 2, presence: 3, air: 2, width: 70 },
    electropop: { lufs: -12, truePeak: -1, dr: 6, bass: 3, presence: 4, air: 3, width: 80 },
    synthwave: { lufs: -12, truePeak: -1, dr: 7, bass: 4, presence: 2, air: 3, width: 85 },
    hiphop: { lufs: -11, truePeak: -1, dr: 5, bass: 5, presence: 2, air: 1, width: 60 },
    trap: { lufs: -10, truePeak: -1, dr: 4, bass: 6, presence: 1, air: 0, width: 50 },
    rnb: { lufs: -14, truePeak: -1, dr: 9, bass: 2, presence: 3, air: 3, width: 70 },
    rock: { lufs: -12, truePeak: -1, dr: 7, bass: 1, presence: 4, air: 2, width: 80 },
    metal: { lufs: -9, truePeak: -0.5, dr: 4, bass: 3, presence: 5, air: 1, width: 90 },
    edm: { lufs: -8, truePeak: -0.5, dr: 5, bass: 4, presence: 3, air: 4, width: 95 },
    house: { lufs: -10, truePeak: -1, dr: 6, bass: 4, presence: 2, air: 2, width: 85 },
    techno: { lufs: -9, truePeak: -0.5, dr: 5, bass: 5, presence: 1, air: 0, width: 70 },
    classical: { lufs: -23, truePeak: -2, dr: 18, bass: 0, presence: 1, air: 4, width: 90 },
    jazz: { lufs: -18, truePeak: -1, dr: 14, bass: 0, presence: 1, air: 3, width: 80 },
    lofi: { lufs: -16, truePeak: -2, dr: 10, bass: 2, presence: 1, air: 1, width: 60 },
    ambient: { lufs: -20, truePeak: -2, dr: 15, bass: 0, presence: 0, air: 5, width: 95 },
    country: { lufs: -14, truePeak: -1, dr: 10, bass: 1, presence: 3, air: 2, width: 60 },
    folk: { lufs: -16, truePeak: -1, dr: 12, bass: 0, presence: 2, air: 3, width: 70 },
    latin: { lufs: -12, truePeak: -1, dr: 8, bass: 3, presence: 3, air: 2, width: 80 },
    reggae: { lufs: -14, truePeak: -1, dr: 10, bass: 4, presence: 1, air: 2, width: 70 },
    default: { lufs: -14, truePeak: -1, dr: 8, bass: 2, presence: 2, air: 2, width: 70 },
  };

  // ============================================================
  // Feature Extraction from AudioBuffer
  // ============================================================
  class FeatureExtractor {
    static async analyze(audioBuffer, onProgress = null) {
      const sampleRate = audioBuffer.sampleRate;
      const numChannels = audioBuffer.numberOfChannels;
      const length = audioBuffer.length;

      // Merge to mono for analysis
      const mono = new Float32Array(length);
      for (let c = 0; c < numChannels; c++) {
        const ch = audioBuffer.getChannelData(c);
        for (let i = 0; i < length; i++) mono[i] += ch[i] / numChannels;
      }

      const fftSize = 2048;
      const hop = 512;
      // File sangat pendek (<fftSize) tetap dianalisis sebagai satu frame ber-padding nol.
      const numFrames = Math.max(1, Math.floor((length - fftSize) / hop) + 1);

      let spectralCentroidSum = 0;
      let spectralRolloffSum = 0;
      let zeroCrossingSum = 0;
      let rmsSum = 0;
      let peak = 0;
      let bassEnergy = 0;
      let midEnergy = 0;
      let trebleEnergy = 0;
      let totalEnergy = 0;
      let lowMidEnergy = 0; // 200-2000Hz
      let subBassEnergy = 0; // 20-60Hz

      let frameCount = 0;
      let prevMag = null;
      let fluxSum = 0;
      let fluxCount = 0;

      // Process frames in chunks to avoid blocking the main thread
      const CHUNK = 120; // frames per yield
      for (let f = 0; f < numFrames; f += CHUNK) {
        const end = Math.min(f + CHUNK, numFrames);
        for (let ff = f; ff < end; ff++) {
          const start = ff * hop;
          const frame = new Float32Array(fftSize);
          for (let i = 0; i < fftSize; i++) frame[i] = mono[start + i] || 0;

          // Apply Hann window
          for (let i = 0; i < fftSize; i++) {
            frame[i] *= 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (fftSize - 1));
          }

          // FFT
          const spectrum = this._fft(frame);
          const mag = new Float32Array(fftSize / 2);
          for (let i = 0; i < fftSize / 2; i++) {
            mag[i] = Math.sqrt(spectrum[2*i]*spectrum[2*i] + spectrum[2*i+1]*spectrum[2*i+1]);
          }

          // Spectral flux (akumulasi di pass yang sama — tidak perlu FFT ulang)
          if (prevMag) {
            let flux = 0;
            for (let i = 0; i < fftSize / 2; i++) {
              const d = mag[i] - prevMag[i];
              if (d > 0) flux += d;
            }
            let magTotal = 0;
            for (let i = 0; i < fftSize / 2; i++) magTotal += mag[i];
            fluxSum += magTotal > 0 ? flux / magTotal : 0;
            fluxCount++;
          }
          prevMag = mag;

          // Spectral centroid
          let weightedSum = 0;
          let magSum = 0;
          for (let i = 0; i < fftSize / 2; i++) {
            const freq = (i * sampleRate) / fftSize;
            weightedSum += freq * mag[i];
            magSum += mag[i];
          }
          const centroid = magSum > 0 ? weightedSum / magSum : 0;
          spectralCentroidSum += centroid;

          // Spectral rolloff (85% energy)
          let cumulative = 0;
          const totalMag = magSum;
          let rolloffFreq = 0;
          for (let i = 0; i < fftSize / 2; i++) {
            cumulative += mag[i];
            if (cumulative >= 0.85 * totalMag) {
              rolloffFreq = (i * sampleRate) / fftSize;
              break;
            }
          }
          spectralRolloffSum += rolloffFreq;

          // Zero crossing rate
          let zc = 0;
          for (let i = 1; i < fftSize; i++) {
            if ((frame[i] >= 0) !== (frame[i-1] >= 0)) zc++;
          }
          zeroCrossingSum += zc / fftSize;

          // RMS
          let frameRms = 0;
          for (let i = 0; i < fftSize; i++) frameRms += frame[i] * frame[i];
          frameRms = Math.sqrt(frameRms / fftSize);
          rmsSum += frameRms;

          // Energy bands
          for (let i = 0; i < fftSize / 2; i++) {
            const freq = (i * sampleRate) / fftSize;
            const m = mag[i] * mag[i];
            totalEnergy += m;
            if (freq >= 20 && freq <= 60) subBassEnergy += m;
            if (freq >= 60 && freq <= 250) bassEnergy += m;
            if (freq >= 250 && freq <= 500) lowMidEnergy += m;
            if (freq >= 200 && freq <= 2000) midEnergy += m;
            if (freq >= 4000 && freq <= 16000) trebleEnergy += m;
          }

          // Peak
          for (let i = 0; i < fftSize; i++) peak = Math.max(peak, Math.abs(frame[i]));

          frameCount++;
        }
        // Yield to browser to keep UI responsive
        if (onProgress) onProgress(f / numFrames);
        await new Promise(r => setTimeout(r, 0));
      }

      // Tempo estimation (autocorrelation on onset envelope)
      const bpm = this._estimateTempo(mono, sampleRate);

      const spectralFlux = fluxCount > 0 ? fluxSum / fluxCount : 0;

      return {
        sampleRate,
        duration: length / sampleRate,
        spectralCentroid: spectralCentroidSum / Math.max(1, frameCount),
        spectralRolloff: spectralRolloffSum / Math.max(1, frameCount),
        zeroCrossingRate: zeroCrossingSum / Math.max(1, frameCount),
        rms: rmsSum / Math.max(1, frameCount),
        peak,
        bpm,
        spectralFlux,
        bassRatio: totalEnergy > 0 ? bassEnergy / totalEnergy : 0,
        subBassRatio: totalEnergy > 0 ? subBassEnergy / totalEnergy : 0,
        lowMidRatio: totalEnergy > 0 ? lowMidEnergy / totalEnergy : 0,
        midRatio: totalEnergy > 0 ? midEnergy / totalEnergy : 0,
        trebleRatio: totalEnergy > 0 ? trebleEnergy / totalEnergy : 0,
        dynamicRange: peak > 0 ? 20 * Math.log10(peak / Math.max(rmsSum / Math.max(1,frameCount), 0.0001)) : 0,
      };
    }

    static _fft(samples) {
      // Iterative Cooley-Tukey (radix-2). Mengembalikan array interleaved
      // [re0, im0, re1, im1, ...]. Implementasi lama bersifat rekursif,
      // mengalokasikan banyak array per frame, dan membuang komponen
      // imajiner sehingga magnitudo spektrumnya salah.
      const n = samples.length;
      const re = new Float32Array(n);
      const im = new Float32Array(n);
      for (let i = 0; i < n; i++) re[i] = samples[i] || 0;

      if (n <= 1 || (n & (n - 1)) !== 0) {
        // Bukan pangkat dua: kembalikan salinan interleaved apa adanya.
        const out = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) out[2 * i] = re[i];
        return out;
      }

      // Bit-reversal permutation
      for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j |= bit;
        if (i < j) {
          let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
          tmp = im[i]; im[i] = im[j]; im[j] = tmp;
        }
      }

      // Butterfly stages
      for (let len = 2; len <= n; len <<= 1) {
        const ang = -2 * Math.PI / len;
        const wlenRe = Math.cos(ang);
        const wlenIm = Math.sin(ang);
        const half = len >> 1;
        for (let i = 0; i < n; i += len) {
          let wRe = 1;
          let wIm = 0;
          for (let k = 0; k < half; k++) {
            const a = i + k;
            const b = i + k + half;
            const vRe = re[b] * wRe - im[b] * wIm;
            const vIm = re[b] * wIm + im[b] * wRe;
            re[b] = re[a] - vRe;
            im[b] = im[a] - vIm;
            re[a] += vRe;
            im[a] += vIm;
            const nextWRe = wRe * wlenRe - wIm * wlenIm;
            wIm = wRe * wlenIm + wIm * wlenRe;
            wRe = nextWRe;
          }
        }
      }

      const out = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        out[2 * i] = re[i];
        out[2 * i + 1] = im[i];
      }
      return out;
    }

    static _estimateTempo(mono, sampleRate) {
      // Simple onset-based BPM estimation
      const hop = 256;
      const onsetEnv = [];
      for (let i = hop; i < mono.length; i += hop) {
        let energy = 0;
        for (let j = 0; j < hop && i + j < mono.length; j++) energy += mono[i+j] * mono[i+j];
        onsetEnv.push(Math.sqrt(energy / hop));
      }

      // Pakai kenaikan energi (onset), bukan energi mentah: envelope mentah
      // berkorelasi tinggi di semua lag sehingga tempo mudah melompat.
      for (let i = onsetEnv.length - 1; i > 0; i--) {
        onsetEnv[i] = Math.max(0, onsetEnv[i] - onsetEnv[i - 1]);
      }
      if (onsetEnv.length) onsetEnv[0] = 0;

      // Autocorrelation to find tempo
      let bestLag = 0;
      let bestCorr = 0;
      const corrs = [];
      const minLag = Math.floor(sampleRate * 0.4 / hop);   // ~150 BPM max
      const maxLag = Math.floor(sampleRate * 2.0 / hop);   // ~30 BPM min

      for (let lag = minLag; lag < maxLag && lag < onsetEnv.length; lag++) {
        let corr = 0;
        let norm = 0;
        for (let i = 0; i < onsetEnv.length - lag; i++) {
          corr += onsetEnv[i] * onsetEnv[i + lag];
          norm += onsetEnv[i] * onsetEnv[i] + onsetEnv[i+lag] * onsetEnv[i+lag];
        }
        corr = norm > 0 ? corr / norm : 0;
        corrs.push([lag, corr]);
        if (corr > bestCorr) {
          bestCorr = corr;
          bestLag = lag;
        }
      }

      if (bestLag === 0) return 120;
      // Half-time adalah kesalahan klasik estimator ini (112 BPM terbaca
      // 56). Bila ada lag di rentang musikal 85–150 BPM dengan korelasi
      // sebanding (>=65% terbaik), pilih itu.
      const musical = corrs.filter(([lag]) => {
        const bpm = 60 / ((lag * hop) / sampleRate);
        return bpm >= 85 && bpm <= 150;
      });
      if (musical.length) {
        const [mLag, mCorr] = musical.reduce((a, b) => (b[1] > a[1] ? b : a));
        if (mCorr >= 0.65 * bestCorr) bestLag = mLag;
      }
      const secondsPerBeat = (bestLag * hop) / sampleRate;
      return Math.round(60 / secondsPerBeat);
    }

    static _spectralFlux(mono, sampleRate, fftSize, hop) {
      let prevMag = null;
      let fluxSum = 0;
      let count = 0;
      for (let f = 0; f + fftSize <= mono.length; f += hop) {
        const frame = new Float32Array(fftSize);
        for (let i = 0; i < fftSize; i++) frame[i] = mono[f + i];
        const spectrum = this._fft(frame);
        const mag = new Float32Array(fftSize / 2);
        for (let i = 0; i < fftSize / 2; i++) mag[i] = spectrum[2*i]*spectrum[2*i] + spectrum[2*i+1]*spectrum[2*i+1];
        if (prevMag) {
          let flux = 0;
          for (let i = 0; i < fftSize / 2; i++) {
            const d = mag[i] - prevMag[i];
            if (d > 0) flux += d;
          }
          fluxSum += flux;
          count++;
        }
        prevMag = mag;
      }
      return count > 0 ? fluxSum / count : 0;
    }
  }

  // ============================================================
  // Genre Classification
  // ============================================================
  class Classifier {
    static classify(features) {
      const scores = {};

      GENRES.forEach(g => {
        let score = 0;
        const f = features;

        // --- Pop: balanced spectrum, mid-centric, moderate tempo ---
        if (g.id === 'pop') {
          score += f.spectralCentroid > 1500 && f.spectralCentroid < 4000 ? 2 : 0;
          score += f.bpm > 90 && f.bpm < 130 ? 2 : 0;
          score += f.trebleRatio > 0.1 ? 1 : 0;
          score += f.bassRatio > 0.05 && f.bassRatio < 0.25 ? 1 : 0;
        }
        // --- Electropop: bright, synthetic, high centroid ---
        else if (g.id === 'electropop') {
          score += f.spectralCentroid > 3000 ? 2 : 0;
          score += f.trebleRatio > 0.15 ? 2 : 0;
          score += f.bpm > 110 && f.bpm < 135 ? 2 : 0;
          score += f.spectralFlux > 0.22 ? 1 : 0;
        }
        // --- Hip Hop: heavy bass, low-mid, slower ---
        else if (g.id === 'hiphop') {
          score += f.subBassRatio > 0.08 ? 3 : 0;
          score += f.bassRatio > 0.15 ? 2 : 0;
          score += f.bpm > 70 && f.bpm < 100 ? 2 : 0;
          score += f.spectralCentroid < 2500 ? 1 : 0;
        }
        // --- Trap: extreme sub-bass, fast hats, 140/70 ---
        else if (g.id === 'trap') {
          score += f.subBassRatio > 0.12 ? 3 : 0;
          score += f.bpm > 130 ? 2 : 0;
          score += f.zeroCrossingRate > 0.15 ? 2 : 0;
          score += f.spectralCentroid < 2200 ? 1 : 0;
        }
        // --- R&B: smooth, vocal-centric, moderate ---
        else if (g.id === 'rnb') {
          score += f.spectralCentroid > 1200 && f.spectralCentroid < 3000 ? 2 : 0;
          score += f.bpm > 70 && f.bpm < 100 ? 2 : 0;
          score += f.trebleRatio > 0.08 ? 1 : 0;
          score += f.bassRatio > 0.08 && f.bassRatio < 0.2 ? 1 : 0;
        }
        // --- Rock: guitar mid, high energy, wide DR ---
        else if (g.id === 'rock') {
          score += f.midRatio > 0.25 ? 3 : 0;
          score += f.spectralCentroid > 2000 && f.spectralCentroid < 5000 ? 2 : 0;
          score += f.bpm > 90 && f.bpm < 140 ? 2 : 0;
          score += f.dynamicRange > 8 ? 1 : 0;
        }
        // --- Metal: distorted, high mid-treble, fast ---
        else if (g.id === 'metal') {
          score += f.zeroCrossingRate > 0.18 ? 3 : 0;
          score += f.spectralCentroid > 3500 ? 2 : 0;
          score += f.bpm > 120 ? 2 : 0;
          score += f.trebleRatio > 0.12 ? 1 : 0;
        }
        // --- EDM: bright, high energy, 120-128 ---
        else if (g.id === 'edm') {
          score += f.spectralCentroid > 3500 ? 2 : 0;
          score += f.trebleRatio > 0.18 ? 2 : 0;
          score += f.bpm > 120 && f.bpm < 132 ? 2 : 0;
          score += f.spectralFlux > 0.28 ? 1 : 0;
        }
        // --- House: 4x4, 120-128, piano/chords ---
        else if (g.id === 'house') {
          score += f.bpm > 118 && f.bpm < 130 ? 3 : 0;
          score += f.bassRatio > 0.1 ? 2 : 0;
          score += f.spectralCentroid > 2000 ? 1 : 0;
        }
        // --- Techno: repetitive, dark, sub-bass, 120-135 ---
        else if (g.id === 'techno') {
          score += f.subBassRatio > 0.1 ? 3 : 0;
          score += f.bpm > 120 && f.bpm < 135 ? 2 : 0;
          score += f.spectralCentroid < 2500 ? 2 : 0;
          score += f.spectralFlux < 0.16 ? 1 : 0;
        }
        // --- Trance: melodic, build-ups, 130-145 ---
        else if (g.id === 'trance') {
          score += f.bpm > 130 && f.bpm < 148 ? 3 : 0;
          score += f.trebleRatio > 0.12 ? 2 : 0;
          score += f.spectralFlux > 0.22 ? 2 : 0;
        }
        // --- Dubstep: wobble, sub-bass, 140 half-time ---
        else if (g.id === 'dubstep') {
          score += f.subBassRatio > 0.15 ? 3 : 0;
          score += f.bpm > 135 ? 2 : 0;
          score += f.spectralCentroid < 2000 ? 2 : 0;
        }
        // --- Classical: wide DR, low centroid, acoustic ---
        else if (g.id === 'classical') {
          score += f.dynamicRange > 14 ? 3 : 0;
          score += f.spectralCentroid < 2500 ? 2 : 0;
          score += f.zeroCrossingRate < 0.08 ? 2 : 0;
          score += f.trebleRatio < 0.08 ? 1 : 0;
        }
        // --- Jazz: complex, moderate DR, acoustic ---
        else if (g.id === 'jazz') {
          score += f.dynamicRange > 10 ? 2 : 0;
          score += f.spectralCentroid > 1500 && f.spectralCentroid < 4000 ? 2 : 0;
          score += f.zeroCrossingRate < 0.12 ? 2 : 0;
          score += f.bpm > 60 && f.bpm < 140 ? 1 : 0;
        }
        // --- Lo-fi: dusty, low fidelity, chill ---
        else if (g.id === 'lofi') {
          score += f.spectralCentroid < 2000 ? 2 : 0;
          score += f.trebleRatio < 0.06 ? 2 : 0;
          score += f.bpm > 60 && f.bpm < 95 ? 2 : 0;
          score += f.zeroCrossingRate < 0.1 ? 1 : 0;
        }
        // --- Ambient: very wide DR, slow, atmospheric ---
        else if (g.id === 'ambient') {
          score += f.dynamicRange > 12 ? 3 : 0;
          score += f.bpm < 80 ? 2 : 0;
          score += f.spectralCentroid < 2500 ? 2 : 0;
          score += f.spectralFlux < 0.12 ? 1 : 0;
        }
        // --- Country: acoustic, vocal, mid ---
        else if (g.id === 'country') {
          score += f.spectralCentroid > 1500 && f.spectralCentroid < 4000 ? 2 : 0;
          score += f.zeroCrossingRate < 0.12 ? 2 : 0;
          score += f.trebleRatio > 0.1 ? 1 : 0;
          score += f.bpm > 80 && f.bpm < 120 ? 1 : 0;
        }
        // --- Folk: acoustic, organic ---
        else if (g.id === 'folk') {
          score += f.zeroCrossingRate < 0.1 ? 3 : 0;
          score += f.spectralCentroid < 3000 ? 2 : 0;
          score += f.trebleRatio < 0.1 ? 1 : 0;
        }
        // --- Latin: percussion, rhythmic ---
        else if (g.id === 'latin') {
          score += f.spectralFlux > 0.22 ? 3 : 0;
          score += f.zeroCrossingRate > 0.12 ? 2 : 0;
          score += f.bpm > 90 && f.bpm < 160 ? 2 : 0;
        }
        // --- Reggae: offbeat, bass, laid back ---
        else if (g.id === 'reggae') {
          score += f.bassRatio > 0.12 ? 3 : 0;
          score += f.bpm > 60 && f.bpm < 90 ? 2 : 0;
          score += f.spectralCentroid < 2500 ? 2 : 0;
        }
        // --- Afrobeats: rhythmic, percussion ---
        else if (g.id === 'afrobeats') {
          score += f.spectralFlux > 0.22 ? 3 : 0;
          score += f.bpm > 95 && f.bpm < 115 ? 2 : 0;
          score += f.bassRatio > 0.1 ? 2 : 0;
        }
        // --- Amapiano: piano, log-drum, house ---
        else if (g.id === 'amapiano') {
          score += f.bpm > 110 && f.bpm < 125 ? 3 : 0;
          score += f.bassRatio > 0.15 ? 2 : 0;
          score += f.trebleRatio > 0.1 ? 1 : 0;
        }
        // --- K-pop: bright, produced, high energy ---
        else if (g.id === 'kpop') {
          score += f.spectralCentroid > 3000 ? 2 : 0;
          score += f.trebleRatio > 0.15 ? 2 : 0;
          score += f.bpm > 100 && f.bpm < 140 ? 2 : 0;
          score += f.spectralFlux > 0.22 ? 1 : 0;
        }
        // --- Disco: four-on-floor, strings, 110-120 ---
        else if (g.id === 'disco') {
          score += f.bpm > 105 && f.bpm < 125 ? 3 : 0;
          score += f.bassRatio > 0.1 ? 2 : 0;
          score += f.trebleRatio > 0.1 ? 1 : 0;
        }
        // --- Funk: bass, groove ---
        else if (g.id === 'funk') {
          score += f.bassRatio > 0.12 ? 3 : 0;
          score += f.bpm > 90 && f.bpm < 115 ? 2 : 0;
          score += f.midRatio > 0.2 ? 2 : 0;
        }
        // --- Soul: warm, vocal ---
        else if (g.id === 'soul') {
          score += f.spectralCentroid > 1000 && f.spectralCentroid < 3000 ? 3 : 0;
          score += f.bpm > 60 && f.bpm < 100 ? 2 : 0;
          score += f.zeroCrossingRate < 0.12 ? 2 : 0;
        }
        // --- Blues: guitar, soulful ---
        else if (g.id === 'blues') {
          score += f.spectralCentroid > 1200 && f.spectralCentroid < 3500 ? 3 : 0;
          score += f.zeroCrossingRate < 0.15 ? 2 : 0;
          score += f.bpm > 60 && f.bpm < 120 ? 2 : 0;
        }
        // --- Reggaeton: dem-bow, urban ---
        else if (g.id === 'reggaeton') {
          score += f.bpm > 85 && f.bpm < 100 ? 3 : 0;
          score += f.bassRatio > 0.15 ? 2 : 0;
          score += f.spectralFlux > 0.18 ? 2 : 0;
        }
        // --- Salsa: brass, percussion ---
        else if (g.id === 'salsa') {
          score += f.spectralFlux > 0.28 ? 3 : 0;
          score += f.bpm > 150 ? 2 : 0;
          score += f.trebleRatio > 0.1 ? 2 : 0;
        }
        // --- Dancehall: digital riddim ---
        else if (g.id === 'dancehall') {
          score += f.bpm > 90 && f.bpm < 110 ? 3 : 0;
          score += f.bassRatio > 0.15 ? 2 : 0;
          score += f.spectralCentroid < 3000 ? 2 : 0;
        }
        // --- Drum & Bass: fast breaks ---
        else if (g.id === 'drumandbass') {
          score += f.bpm > 160 ? 3 : 0;
          score += f.subBassRatio > 0.1 ? 2 : 0;
          score += f.spectralFlux > 0.28 ? 2 : 0;
        }
        // --- UK Garage: 2-step, shuffled ---
        else if (g.id === 'garage') {
          score += f.bpm > 125 && f.bpm < 140 ? 3 : 0;
          score += f.spectralFlux > 0.22 ? 2 : 0;
          score += f.bassRatio > 0.1 ? 2 : 0;
        }
        // --- Alternative / Indie ---
        else if (g.id === 'alternative' || g.id === 'indie') {
          score += f.spectralCentroid > 1800 && f.spectralCentroid < 4500 ? 2 : 0;
          score += f.zeroCrossingRate < 0.15 ? 2 : 0;
          score += f.dynamicRange > 8 ? 1 : 0;
        }
        // --- Punk ---
        else if (g.id === 'punk') {
          score += f.zeroCrossingRate > 0.18 ? 3 : 0;
          score += f.bpm > 150 ? 2 : 0;
          score += f.spectralCentroid > 3000 ? 2 : 0;
        }
        // --- Hard Rock ---
        else if (g.id === 'hardrock') {
          score += f.midRatio > 0.25 ? 3 : 0;
          score += f.bpm > 90 && f.bpm < 140 ? 2 : 0;
          score += f.zeroCrossingRate > 0.12 ? 2 : 0;
        }
        // --- Bluegrass ---
        else if (g.id === 'bluegrass') {
          score += f.zeroCrossingRate < 0.08 ? 3 : 0;
          score += f.spectralCentroid > 3000 ? 2 : 0;
          score += f.bpm > 100 ? 2 : 0;
        }
        // --- New Age ---
        else if (g.id === 'newage') {
          score += f.dynamicRange > 12 ? 3 : 0;
          score += f.bpm < 90 ? 2 : 0;
          score += f.spectralCentroid < 3000 ? 2 : 0;
        }
        // --- Chillout ---
        else if (g.id === 'chillout') {
          score += f.bpm < 100 ? 2 : 0;
          score += f.spectralCentroid < 3000 ? 2 : 0;
          score += f.dynamicRange > 10 ? 2 : 0;
        }
        // --- Orchestral / Cinematic ---
        else if (g.id === 'orchestral') {
          score += f.dynamicRange > 14 ? 3 : 0;
          score += f.spectralCentroid < 3000 ? 2 : 0;
          score += f.trebleRatio < 0.1 ? 2 : 0;
        }

        else if (g.id === 'synthwave') {
          score += (f.bpm > 100 && f.bpm < 128) || (f.bpm > 50 && f.bpm < 64) ? 3 : 0;
          score += f.bassRatio > 0.18 ? 2 : 0;
          score += f.spectralCentroid > 1200 && f.spectralCentroid < 6000 ? 2 : 0;
          score += f.trebleRatio > 0.03 ? 1 : 0;
          score += f.spectralFlux > 0.15 ? 1 : 0;
        }

        // Energi sub-bass/bass elektronik yang dominan bukan ciri akustik
        // klasik/ambient — cegah demo synth terbaca Classical hanya karena
        // dynamic range lebar dan zero-crossing rendah.
        if (['classical','orchestral','ambient','newage','chillout','folk','acoustic','jazz','country','bluegrass','blues'].includes(g.id) &&
            (f.subBassRatio > 0.12 || f.bassRatio > 0.35)) {
          score = Math.max(0, score - 4);
        }

        scores[g.id] = score;
      });

      // Sort and return top genres
      const sorted = Object.entries(scores)
        .filter(([_, s]) => s > 0)
        .sort((a, b) => b[1] - a[1]);

      const topScore = sorted.length ? sorted[0][1] : 0;
      const secondScore = sorted.length > 1 ? sorted[1][1] : 0;
      const results = sorted.map(([id, score], idx) => {
        const genre = GENRES.find(g => g.id === id);
        // Confidence jujur: pangsa skor terhadap pesaing terdekat, bukan
        // 40 + skor*12 yang membuat skor 5 saja tampil sebagai 95%.
        const rival = idx === 0 ? secondScore : topScore;
        const confidence = Math.round(Math.min(88, 30 + 58 * (score / (score + rival + 2))));
        return {
          id,
          name: genre ? genre.name : id,
          family: genre ? genre.family : 'Other',
          score,
          confidence,
          margin: idx === 0 ? score - secondScore : score - topScore,
          uncertain: idx === 0 && (score - secondScore) <= 1,
        };
      });

      // If nothing detected, default to Pop
      if (results.length === 0) {
        results.push({
          id: 'pop', name: 'Pop', family: 'Pop', score: 1, confidence: 45,
        });
      }

      return { primary: results[0], top5: results.slice(0, 5), all: results };
    }

    static getProfile(genreId) {
      return GENRE_PROFILES[genreId] || GENRE_PROFILES.default;
    }

    static getAllGenres() {
      return GENRES;
    }
  }

  return {
    GENRES,
    GENRE_PROFILES,
    FeatureExtractor,
    Classifier,
  };

})();

window.GenreDetector = GenreDetector;
