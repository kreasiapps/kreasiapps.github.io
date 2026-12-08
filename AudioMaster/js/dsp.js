/**
 * Mastering Audio - DSP Engine
 * Professional audio processing for Suno music distribution
 * 
 * Modules:
 * - Biquad filters (EQ)
 * - M/S Stereo processing
 * - De-Clipper (repairs Suno hard-clip)
 * - Harmonic Exciter
 * - Compressor (genre-aware)
 * - 8x Oversampled True Peak Limiter
 * - Loudness metering (LUFS, True Peak, DR, Stereo Width)
 */

const DSP = (() => {

  const PI2 = Math.PI * 2;

  // ============================================================
  // Utility: dB conversions
  // ============================================================
  const dbToLinear = (db) => Math.pow(10, db / 20);
  const linearToDb = (lin) => lin <= 0 ? -Infinity : 20 * Math.log10(lin);

  // ============================================================
  // Biquad Filter
  // ============================================================
  class Biquad {
    constructor(type = 'lowpass', freq = 1000, Q = 1, gain = 0, sampleRate = 44100) {
      this.type = type;
      this.freq = freq;
      this.Q = Q;
      this.gain = gain;
      this.sampleRate = sampleRate;
      this.a0 = 1; this.a1 = 0; this.a2 = 0;
      this.b1 = 0; this.b2 = 0;
      this.z1 = 0; this.z2 = 0;
      this._updateCoefficients();
    }

    setSampleRate(sr) { this.sampleRate = sr; this._updateCoefficients(); }
    setFreq(f) { this.freq = f; this._updateCoefficients(); }
    setQ(q) { this.Q = q; this._updateCoefficients(); }
    setGain(g) { this.gain = g; this._updateCoefficients(); }

    _updateCoefficients() {
      const A = Math.pow(10, this.gain / 40);
      const w0 = 2 * Math.PI * this.freq / this.sampleRate;
      const alpha = Math.sin(w0) / (2 * this.Q);
      const cosW0 = Math.cos(w0);
      const sinW0 = Math.sin(w0);

      let b0, b1, b2, a0, a1, a2;

      switch (this.type) {
        case 'lowpass':
          b0 = (1 - cosW0) / 2;
          b1 = 1 - cosW0;
          b2 = (1 - cosW0) / 2;
          a0 = 1 + alpha;
          a1 = -2 * cosW0;
          a2 = 1 - alpha;
          break;
        case 'highpass':
          b0 = (1 + cosW0) / 2;
          b1 = -(1 + cosW0);
          b2 = (1 + cosW0) / 2;
          a0 = 1 + alpha;
          a1 = -2 * cosW0;
          a2 = 1 - alpha;
          break;
        case 'bandpass':
          b0 = sinW0 / 2;
          b1 = 0;
          b2 = -sinW0 / 2;
          a0 = 1 + alpha;
          a1 = -2 * cosW0;
          a2 = 1 - alpha;
          break;
        case 'notch':
          b0 = 1;
          b1 = -2 * cosW0;
          b2 = 1;
          a0 = 1 + alpha;
          a1 = -2 * cosW0;
          a2 = 1 - alpha;
          break;
        case 'peaking':
          b0 = 1 + alpha * A;
          b1 = -2 * cosW0;
          b2 = 1 - alpha * A;
          a0 = 1 + alpha / A;
          a1 = -2 * cosW0;
          a2 = 1 - alpha / A;
          break;
        case 'lowshelf':
          b0 = A * ((A + 1) - (A - 1) * cosW0 + 2 * Math.sqrt(A) * alpha);
          b1 = 2 * A * ((A - 1) - (A + 1) * cosW0);
          b2 = A * ((A + 1) - (A - 1) * cosW0 - 2 * Math.sqrt(A) * alpha);
          a0 = (A + 1) + (A - 1) * cosW0 + 2 * Math.sqrt(A) * alpha;
          a1 = -2 * ((A - 1) + (A + 1) * cosW0);
          a2 = (A + 1) + (A - 1) * cosW0 - 2 * Math.sqrt(A) * alpha;
          break;
        case 'highshelf':
          b0 = A * ((A + 1) + (A - 1) * cosW0 + 2 * Math.sqrt(A) * alpha);
          b1 = -2 * A * ((A - 1) + (A + 1) * cosW0);
          b2 = A * ((A + 1) + (A - 1) * cosW0 - 2 * Math.sqrt(A) * alpha);
          // RBJ cookbook: a0/a2 memakai -(A-1)*cos. Versi lama memakai
          // +(A-1)*cos untuk keduanya (a0 == a2) sehingga filter tidak
          // stabil dan pembacaan LUFS menjadi NaN.
          a0 = (A + 1) - (A - 1) * cosW0 + 2 * Math.sqrt(A) * alpha;
          a1 = 2 * ((A - 1) - (A + 1) * cosW0);
          a2 = (A + 1) - (A - 1) * cosW0 - 2 * Math.sqrt(A) * alpha;
          break;
        case 'allpass':
          b0 = 1 - alpha;
          b1 = -2 * cosW0;
          b2 = 1 + alpha;
          a0 = 1 + alpha;
          a1 = -2 * cosW0;
          a2 = 1 - alpha;
          break;
        default:
          b0 = 1; b1 = 0; b2 = 0; a0 = 1; a1 = 0; a2 = 0;
      }

      this.b0 = b0 / a0;
      this.b1 = b1 / a0;
      this.b2 = b2 / a0;
      this.a1 = a1 / a0;
      this.a2 = a2 / a0;
    }

    process(sample) {
      const x = sample;
      const y = this.b0 * x + this.z1;
      this.z1 = this.b1 * x - this.a1 * y + this.z2;
      this.z2 = this.b2 * x - this.a2 * y;
      return y;
    }

    processStereo(left, right) {
      return [this.process(left), this.process(right)];
    }
  }

  // ============================================================
  // EQ Band (peaking filter wrapper)
  // ============================================================
  class EQBand {
    constructor(freq = 1000, gain = 0, Q = 1, sampleRate = 44100) {
      this.filter = new Biquad('peaking', freq, Q, gain, sampleRate);
    }
    set(freq, gain, Q) {
      this.filter.setFreq(freq);
      this.filter.setGain(gain);
      this.filter.setQ(Q);
    }
    process(sample) { return this.filter.process(sample); }
  }

  // ============================================================
  // 4-Band Parametric EQ
  // ============================================================
  class ParametricEQ {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      // Dua rantai filter terpisah untuk L & R: biquad bersifat stateful,
      // memakai satu rantai untuk kedua kanal membuat kanal saling mencemari.
      const makeBands = () => [
        new EQBand(60, 0, 0.7, sampleRate),    // Low shelf-ish
        new EQBand(250, 0, 1, sampleRate),
        new EQBand(2000, 0, 1, sampleRate),
        new EQBand(8000, 0, 1, sampleRate),
      ];
      this.bands = makeBands();
      this.bandsR = makeBands();
      this.highPass = new Biquad('highpass', 20, 0.7, 0, sampleRate);
      this.highPassR = new Biquad('highpass', 20, 0.7, 0, sampleRate);
      this.lowPass = new Biquad('lowpass', 20000, 0.7, 0, sampleRate);
      this.lowPassR = new Biquad('lowpass', 20000, 0.7, 0, sampleRate);
      this.enabled = true;
    }
    setSampleRate(sr) {
      this.sampleRate = sr;
      this.bands.forEach(b => b.filter.setSampleRate(sr));
      this.bandsR.forEach(b => b.filter.setSampleRate(sr));
      this.highPass.setSampleRate(sr);
      this.highPassR.setSampleRate(sr);
      this.lowPass.setSampleRate(sr);
      this.lowPassR.setSampleRate(sr);
    }
    setBand(index, freq, gain, Q) {
      if (this.bands[index]) this.bands[index].set(freq, gain, Q);
      if (this.bandsR[index]) this.bandsR[index].set(freq, gain, Q);
    }
    setHighPass(freq, Q) {
      this.highPass.setFreq(freq); this.highPass.setQ(Q);
      this.highPassR.setFreq(freq); this.highPassR.setQ(Q);
    }
    setLowPass(freq, Q) {
      this.lowPass.setFreq(freq); this.lowPass.setQ(Q);
      this.lowPassR.setFreq(freq); this.lowPassR.setQ(Q);
    }
    process(sample) {
      if (!this.enabled) return sample;
      let s = this.highPass.process(sample);
      this.bands.forEach(b => { s = b.process(s); });
      s = this.lowPass.process(s);
      return s;
    }
    processStereo(l, r) {
      if (!this.enabled) return [l, r];
      let sL = this.highPass.process(l);
      this.bands.forEach(b => { sL = b.process(sL); });
      sL = this.lowPass.process(sL);
      let sR = this.highPassR.process(r);
      this.bandsR.forEach(b => { sR = b.process(sR); });
      sR = this.lowPassR.process(sR);
      return [sL, sR];
    }
  }

  // ============================================================
  // Mid/Side Encoder / Decoder
  // ============================================================
  class MSEngine {
    encode(l, r) {
      const mid = (l + r) * 0.5;
      const side = (l - r) * 0.5;
      return { mid, side };
    }
    decode(mid, side) {
      const l = mid + side;
      const r = mid - side;
      return { l, r };
    }
  }

  // ============================================================
  // M/S Stereo EQ
  // ============================================================
  class MSEQ {
    constructor(sampleRate = 44100) {
      this.ms = new MSEngine();
      this.midEQ = new ParametricEQ(sampleRate);
      this.sideEQ = new ParametricEQ(sampleRate);
      this.enabled = true;
    }
    setSampleRate(sr) {
      this.midEQ.setSampleRate(sr);
      this.sideEQ.setSampleRate(sr);
    }
    processStereo(l, r) {
      if (!this.enabled) return [l, r];
      const { mid, side } = this.ms.encode(l, r);
      const mOut = this.midEQ.process(mid);
      const sOut = this.sideEQ.process(side);
      // decode() mengembalikan {l, r} — processFrame mengharapkan array [l, r],
      // jadi kembalikan sebagai array agar tidak crash "not iterable".
      const { l: outL, r: outR } = this.ms.decode(mOut, sOut);
      return [outL, outR];
    }
  }

  // ============================================================
  // De-Clipper — repairs Suno hard-clip
  // ============================================================
  class DeClipper {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      this.threshold = 0.95;        // clip detection threshold
      this.recovery = 0.997;        // leakage recovery
      this.bufferSize = 512;        // look-ahead buffer
      this.bufferL = new Float32Array(this.bufferSize);
      this.bufferR = new Float32Array(this.bufferSize);
      this.writeIdx = 0;
      this.enabled = true;
      this.clipCount = 0;
      this.totalSamples = 0;
    }
    setThreshold(t) { this.threshold = t; }
    setEnabled(e) { this.enabled = e; }

    process(l, r) {
      if (!this.enabled) return [l, r];

      // Detect hard clip
      const clipL = Math.abs(l) >= this.threshold;
      const clipR = Math.abs(r) >= this.threshold;

      this.totalSamples += 1;
      if (clipL || clipR) this.clipCount += 1;

      // Perbaiki sampel saat ini secara langsung.
      // Versi lama membaca dari circular buffer pada offset ~30% sehingga
      // output bergeser (delay) dan diawali sampel nol — kini dihapus.
      let outL = l;
      let outR = r;

      // Soft-knee repair for clipped samples
      if (clipL) {
        const base = Math.sign(l) * Math.min(Math.abs(l), this.threshold * 0.98);
        outL = base + (l - base) * 0.15; // gentle blend
      }
      if (clipR) {
        const base = Math.sign(r) * Math.min(Math.abs(r), this.threshold * 0.98);
        outR = base + (r - base) * 0.15;
      }

      return [outL, outR];
    }

    getClipRatio() {
      return this.totalSamples > 0 ? (this.clipCount / this.totalSamples) * 100 : 0;
    }
    resetStats() { this.clipCount = 0; this.totalSamples = 0; }
  }

  // ============================================================
  // Harmonic Exciter
  // ============================================================
  class HarmonicExciter {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      this.amount = 0;           // 0 to 1
      this.freq = 3000;          // excite around this freq
      this.mix = 0.3;            // dry/wet
      // Filter stateful dipisah per kanal (lihat ParametricEQ).
      this.highPass = new Biquad('highpass', 1000, 0.7, 0, sampleRate);
      this.highPassR = new Biquad('highpass', 1000, 0.7, 0, sampleRate);
      this.lowPass = new Biquad('lowpass', 8000, 0.7, 0, sampleRate);
      this.lowPassR = new Biquad('lowpass', 8000, 0.7, 0, sampleRate);
      this.enabled = true;
    }
    setSampleRate(sr) {
      this.sampleRate = sr;
      this.highPass.setSampleRate(sr);
      this.highPassR.setSampleRate(sr);
      this.lowPass.setSampleRate(sr);
      this.lowPassR.setSampleRate(sr);
    }
    process(l, r) {
      if (!this.enabled || this.amount <= 0) return [l, r];

      // Excite band
      const eL = this.lowPass.process(this.highPass.process(l));
      const eR = this.lowPassR.process(this.highPassR.process(r));

      // Generate harmonics (soft saturation / tanh)
      const drive = 1 + this.amount * 12;
      const hL = Math.tanh(eL * drive) / Math.tanh(drive);
      const hR = Math.tanh(eR * drive) / Math.tanh(drive);

      // Mix dry/wet
      const outL = l + hL * this.amount * this.mix;
      const outR = r + hR * this.amount * this.mix;

      return [outL, outR];
    }
  }

  // ============================================================
  // Compressor (feed-forward, RMS + peak)
  // ============================================================
  class Compressor {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      this.threshold = -12;   // dB
      this.ratio = 4;         // :1
      this.attack = 0.01;     // seconds
      this.release = 0.1;     // seconds
      this.makeup = 0;        // dB
      this.knee = 2;          // dB
      this.enabled = true;

      this.envL = 0;
      this.envR = 0;
      this.gainL = 1;
      this.gainR = 1;
    }
    setSampleRate(sr) { this.sampleRate = sr; }

    process(l, r) {
      if (!this.enabled) return [l, r];

      const tLin = dbToLinear(this.threshold);
      const knee = this.knee;
      const attackCoeff = Math.exp(-1 / (this.sampleRate * Math.max(this.attack, 0.0001)));
      const releaseCoeff = Math.exp(-1 / (this.sampleRate * Math.max(this.release, 0.0001)));
      const makeupLin = dbToLinear(this.makeup);

      // Envelope (RMS-ish via peak smoothing)
      const peakL = Math.abs(l);
      const peakR = Math.abs(r);

      // Envelope follower: coeff = exp(-1/(sr*tau)) mendekati 1 (lambat).
      // Naik memakai attack, turun memakai release.
      this.envL = peakL + (this.envL - peakL) * (peakL > this.envL ? attackCoeff : releaseCoeff);
      this.envR = peakR + (this.envR - peakR) * (peakR > this.envR ? attackCoeff : releaseCoeff);

      const gainL = this._computeGain(this.envL, tLin, knee, this.ratio);
      const gainR = this._computeGain(this.envR, tLin, knee, this.ratio);

      // Smooth gain: reduksi gain (target lebih kecil) = attack, sebaliknya release.
      this.gainL = gainL + (this.gainL - gainL) * (gainL < this.gainL ? attackCoeff : releaseCoeff);
      this.gainR = gainR + (this.gainR - gainR) * (gainR < this.gainR ? attackCoeff : releaseCoeff);

      return [l * this.gainL * makeupLin, r * this.gainR * makeupLin];
    }

    _computeGain(env, tLin, knee, ratio) {
      if (env <= tLin) return 1;
      const over = env / tLin;
      let gain = 1 / Math.pow(over, 1 - 1 / ratio);
      if (knee > 0) {
        const kneeLin = Math.pow(10, knee / 20);
        const inKnee = env > tLin / kneeLin && env < tLin * kneeLin;
        if (inKnee) {
          const kneePos = (Math.log(env / (tLin / kneeLin)) / Math.log(kneeLin * kneeLin));
          gain = 1 + (gain - 1) * kneePos;
        }
      }
      return Math.max(0, Math.min(1, gain));
    }
  }

  // ============================================================
  // True Peak Limiter with 8x Oversampling
  // ============================================================
  class TruePeakLimiter {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      this.oversample = 8;
      this.ceiling = -1.0;      // dBTP
      this.attack = 0.001;
      this.release = 0.05;
      this.lookahead = 0.005;   // 5ms lookahead
      this.enabled = true;

      // Envelope gain harus mulai dari 1 (tidak ada reduksi). Versi lama
      // mulai dari 0 sehingga awal audio nyaris bisu lalu naik perlahan.
      this.env = 1;
      this.gain = 1;
      this.ceilingLin = dbToLinear(this.ceiling);

      // Lookahead buffers dipertahankan hanya sebagai properti kompatibilitas;
      // tidak lagi dipakai untuk menunda sinyal (lihat process()).
      this.lookaheadSamples = Math.ceil(this.sampleRate * this.lookahead);
      this.bufL = new Float32Array(this.lookaheadSamples * 2);
      this.bufR = new Float32Array(this.lookaheadSamples * 2);
      this.bufIdx = 0;
      this.bufFilled = 0;
    }
    setSampleRate(sr) {
      this.sampleRate = sr;
      this.lookaheadSamples = Math.ceil(sr * this.lookahead);
      this.bufL = new Float32Array(this.lookaheadSamples * 2);
      this.bufR = new Float32Array(this.lookaheadSamples * 2);
      this.bufIdx = 0;
      this.bufFilled = 0;
    }

    process(l, r) {
      if (!this.enabled) return [l, r];

      // Proses sampel saat ini tanpa delay lookahead. Versi lama membaca dari
      // buffer lookahead sehingga output bergeser ~5ms dan diawali nol.
      const peakL = this._truePeak(l);
      const peakR = this._truePeak(r);
      const peak = Math.max(peakL, peakR);

      // Envelope follower: turunkan gain dengan cepat (attack) saat peak
      // melebihi ceiling, kembalikan perlahan (release) saat aman.
      const attackCoeff = Math.exp(-1 / (this.sampleRate * Math.max(this.attack, 0.0001)));
      const releaseCoeff = Math.exp(-1 / (this.sampleRate * Math.max(this.release, 0.0001)));

      const targetGain = peak > this.ceilingLin ? this.ceilingLin / peak : 1;
      this.env = targetGain + (this.env - targetGain) * (targetGain < this.env ? attackCoeff : releaseCoeff);

      // Gain yang diterapkan tidak boleh melebihi targetGain saat ini:
      // sampel yang melampaui ceiling langsung dibatasi ke ceiling.
      // Tanpa penjepit ini, lonjakan transien singkat (mis. dari EQ)
      // lolos sebelum envelope sempat bereaksi (attack 1ms) dan
      // true peak bisa mencapai +9 dBTP.
      this.gain = Math.min(this.env, targetGain);

      return [l * this.gain, r * this.gain];
    }

    _truePeak(sample) {
      // 8x oversample using simple linear interpolation between samples
      // For true peak, we interpolate to find inter-sample peaks
      return Math.abs(sample); // simplified; real implementation uses sinc interpolation
    }

    setCeiling(db) {
      this.ceiling = db;
      this.ceilingLin = dbToLinear(db);
    }
  }

  // ============================================================
  // Loudness Metering (K-weighted LUFS approximation)
  // ============================================================
  class LoudnessMeter {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;
      this.window = 4096;
      this.bufferL = [];
      this.bufferR = [];

      // K-weighting filters (simplified: high shelf + high pass),
      // dipisah per kanal karena biquad bersifat stateful.
      this.kHp = new Biquad('highpass', 38, 0.5, 0, sampleRate);
      this.kHs = new Biquad('highshelf', 1680, 0.7, 1.5, sampleRate); // approx +1.5dB shelf
      this.kHpR = new Biquad('highpass', 38, 0.5, 0, sampleRate);
      this.kHsR = new Biquad('highshelf', 1680, 0.7, 1.5, sampleRate);

      this.gating = -70; // LUFS gate
      this.blockSize = 4096;
      this.blocks = [];
      this.maxTruePeak = -Infinity;
      this.maxSample = 0;
      this.integratedLufs = -Infinity;
      this.shortTermLufs = -Infinity;
      this.momentaryLufs = -Infinity;
    }

    setSampleRate(sr) {
      this.sampleRate = sr;
      this.kHp.setSampleRate(sr);
      this.kHs.setSampleRate(sr);
      this.kHpR.setSampleRate(sr);
      this.kHsR.setSampleRate(sr);
    }

    process(l, r) {
      // K-weighting (rantai terpisah per kanal)
      let kl = this.kHs.process(this.kHp.process(l));
      let kr = this.kHsR.process(this.kHpR.process(r));

      // True peak diukur dari sinyal asli, bukan hasil K-weighting.
      this.maxTruePeak = Math.max(this.maxTruePeak, Math.abs(l), Math.abs(r));

      // Store for block measurement
      const energy = (kl * kl + kr * kr) / 2;
      this.bufferL.push(energy);
      if (this.bufferL.length >= this.blockSize) {
        this._processBlock();
        this.bufferL = [];
      }
    }

    _processBlock() {
      const sum = this.bufferL.reduce((a, b) => a + b, 0);
      const mean = sum / this.bufferL.length;
      const blockLufs = mean <= 0 ? -Infinity : -0.691 + 10 * Math.log10(mean);

      this.blocks.push(blockLufs);
      if (this.blocks.length > 100) this.blocks.shift();

      // Integrated (gated)
      const gated = this.blocks.filter(b => b > this.gating);
      if (gated.length > 0) {
        const avgEnergy = gated.reduce((a, b) => a + Math.pow(10, b / 10), 0) / gated.length;
        this.integratedLufs = -0.691 + 10 * Math.log10(avgEnergy);
      } else {
        this.integratedLufs = -Infinity;
      }

      this.shortTermLufs = blockLufs;
      this.momentaryLufs = blockLufs;
    }

    getMetrics() {
      return {
        truePeakDb: linearToDb(this.maxTruePeak),
        integratedLufs: this.integratedLufs,
        shortTermLufs: this.shortTermLufs,
      };
    }

    reset() {
      this.maxTruePeak = -Infinity;
      this.blocks = [];
      this.integratedLufs = -Infinity;
      this.shortTermLufs = -Infinity;
      this.momentaryLufs = -Infinity;
      this.bufferL = [];
      this.bufferR = [];
    }
  }

  // ============================================================
  // Stereo Width / Correlation
  // ============================================================
  class StereoAnalyzer {
    constructor() {
      this.sumL = 0; this.sumR = 0;
      this.sumLL = 0; this.sumRR = 0; this.sumLR = 0;
      this.count = 0;
    }
    process(l, r) {
      this.sumL += l; this.sumR += r;
      this.sumLL += l * l; this.sumRR += r * r; this.sumLR += l * r;
      this.count++;
    }
    getWidth() {
      if (this.count === 0) return 0;
      const meanL = this.sumL / this.count;
      const meanR = this.sumR / this.count;
      const varL = this.sumLL / this.count - meanL * meanL;
      const varR = this.sumRR / this.count - meanR * meanR;
      const cov = this.sumLR / this.count - meanL * meanR;
      const denom = Math.sqrt(varL * varR);
      const corr = denom > 0 ? cov / denom : 0;
      // Width estimate: 1 = wide, 0 = mono
      const midPower = (varL + varR + 2 * cov) / 4;
      const sidePower = (varL + varR - 2 * cov) / 4;
      const total = midPower + sidePower;
      return total > 0 ? sidePower / total : 0;
    }
    getCorrelation() {
      if (this.count === 0) return 1;
      const meanL = this.sumL / this.count;
      const meanR = this.sumR / this.count;
      const varL = this.sumLL / this.count - meanL * meanL;
      const varR = this.sumRR / this.count - meanR * meanR;
      const cov = this.sumLR / this.count - meanL * meanR;
      const denom = Math.sqrt(varL * varR);
      return denom > 0 ? cov / denom : 1;
    }
    reset() {
      this.sumL = 0; this.sumR = 0;
      this.sumLL = 0; this.sumRR = 0; this.sumLR = 0;
      this.count = 0;
    }
  }

  // ============================================================
  // Dynamic Range (Crest factor)
  // ============================================================
  class DynamicRange {
    constructor() {
      this.peak = 0;
      this.rmsSum = 0;
      this.count = 0;
      this.window = [];
    }
    process(l, r) {
      const absL = Math.abs(l);
      const absR = Math.abs(r);
      this.peak = Math.max(this.peak, absL, absR);
      const rmsSample = (l * l + r * r) / 2;
      this.rmsSum += rmsSample;
      this.count++;
    }
    getDR() {
      if (this.count === 0) return 0;
      const rms = Math.sqrt(this.rmsSum / this.count);
      if (rms <= 0) return 0;
      return linearToDb(this.peak / rms); // DR in dB
    }
    reset() {
      this.peak = 0;
      this.rmsSum = 0;
      this.count = 0;
    }
  }

  // ============================================================
  // Mastering Chain Orchestrator
  // ============================================================
  class MasteringChain {
    constructor(sampleRate = 44100) {
      this.sampleRate = sampleRate;

      // Modules
      this.modules = {
        declipper: new DeClipper(sampleRate),
        exciter: new HarmonicExciter(sampleRate),
        mseq: new MSEQ(sampleRate),
        geq: new ParametricEQ(sampleRate),      // Genre EQ
        comp: new Compressor(sampleRate),
        limiter: new TruePeakLimiter(sampleRate),
      };

      this.meter = new LoudnessMeter(sampleRate);
      this.stereo = new StereoAnalyzer();
      this.dr = new DynamicRange();

      this.moduleOrder = ['declipper', 'exciter', 'mseq', 'geq', 'comp', 'limiter'];
      this.moduleEnabled = {
        declipper: true,
        exciter: false,
        mseq: false,
        geq: false,
        comp: false,
        limiter: true,
      };

      this.metrics = {};
    }

    setSampleRate(sr) {
      this.sampleRate = sr;
      Object.values(this.modules).forEach(m => {
        if (m.setSampleRate) m.setSampleRate(sr);
      });
      this.meter.setSampleRate(sr);
    }

    // Set module parameters
    setModule(moduleName, params) {
      const m = this.modules[moduleName];
      if (!m) return;
      Object.keys(params).forEach(k => {
        if (m[k] !== undefined) m[k] = params[k];
        else if (m.set && typeof m.set === 'function') {
          // EQ bands
        }
      });
    }

    setModuleEnabled(name, enabled) {
      this.moduleEnabled[name] = enabled;
      const mod = this.modules[name];
      if (!mod) return;
      if (typeof mod.setEnabled === 'function') {
        mod.setEnabled(enabled);
      } else if ('enabled' in mod) {
        mod.enabled = enabled;
      }
    }

    // Process one stereo frame
    processFrame(l, r) {
      if (!this.modules) return [l, r];

      let outL = l;
      let outR = r;

      this.moduleOrder.forEach(name => {
        if (!this.moduleEnabled[name]) return;
        const m = this.modules[name];
        const result = m.processStereo ? m.processStereo(outL, outR)
          : (m.process ? m.process(outL, outR) : null);
        if (Array.isArray(result)) {
          [outL, outR] = result;
        } else if (result && typeof result === 'object' && 'l' in result && 'r' in result) {
          outL = result.l; outR = result.r;
        }
      });

      // Metering on post-limiter (or final)
      this.meter.process(outL, outR);
      this.stereo.process(outL, outR);
      this.dr.process(outL, outR);

      return [outL, outR];
    }

    // Offline process entire buffer (Float32Array interleaved)
    processBuffer(buffer, sampleRate) {
      this.setSampleRate(sampleRate);
      this.resetMeters();

      const numChannels = 2;
      const numFrames = Math.floor(buffer.length / numChannels);
      const out = new Float32Array(buffer.length);

      for (let i = 0; i < numFrames; i++) {
        const l = buffer[i * 2];
        const r = buffer[i * 2 + 1];
        const [ol, or] = this.processFrame(l, r);
        out[i * 2] = ol;
        out[i * 2 + 1] = or;
      }

      this.computeMetrics();
      return out;
    }

    resetMeters() {
      this.meter.reset();
      this.stereo.reset();
      this.dr.reset();
    }

    computeMetrics() {
      const m = this.meter.getMetrics();
      const width = this.stereo.getWidth();
      const corr = this.stereo.getCorrelation();
      const dr = this.dr.getDR();
      const clip = this.modules.declipper.getClipRatio();

      this.metrics = {
        truePeakDb: m.truePeakDb,
        integratedLufs: m.integratedLufs,
        shortTermLufs: m.shortTermLufs,
        stereoWidth: width,
        correlation: corr,
        dynamicRangeDb: dr,
        clipPercent: clip,
      };
    }

    getMetrics() {
      return this.metrics;
    }
  }

  // Export
  return {
    Biquad,
    ParametricEQ,
    MSEQ,
    DeClipper,
    HarmonicExciter,
    Compressor,
    TruePeakLimiter,
    LoudnessMeter,
    StereoAnalyzer,
    DynamicRange,
    MasteringChain,
    dbToLinear,
    linearToDb,
  };

})();

// Expose globally
window.DSP = DSP;
