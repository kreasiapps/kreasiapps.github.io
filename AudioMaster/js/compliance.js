/**
 * Mastering Audio - Streaming Compliance
 * Checks master against streaming platform loudness standards
 */

const Compliance = (() => {

  // Platform loudness targets (LUFS integrated) and true peak limits
  const PLATFORMS = [
    { id: 'spotify', name: 'Spotify', target: -14, unit: 'LUFS', truePeak: -1, codec: 'Ogg Vorbis', loudnessNorm: true },
    { id: 'apple', name: 'Apple Music', target: -16, unit: 'LUFS', truePeak: -1, codec: 'AAC', loudnessNorm: true },
    { id: 'youtube', name: 'YouTube', target: -13, unit: 'LUFS', truePeak: -1, codec: 'AAC/Opus', loudnessNorm: true },
    { id: 'tidal', name: 'Tidal', target: -14, unit: 'LUFS', truePeak: -1, codec: 'FLAC/ALAC', loudnessNorm: false },
    { id: 'deezer', name: 'Deezer', target: -14, unit: 'LUFS', truePeak: -1, codec: 'MP3', loudnessNorm: true },
    { id: 'soundcloud', name: 'SoundCloud', target: -13, unit: 'LUFS', truePeak: -1, codec: 'Opus', loudnessNorm: true },
    { id: 'amazon', name: 'Amazon Music', target: -14, unit: 'LUFS', truePeak: -1, codec: 'FLAC', loudnessNorm: true },
    { id: 'tiktok', name: 'TikTok', target: -12, unit: 'LUFS', truePeak: -1, codec: 'AAC', loudnessNorm: true },
  ];

  function check(metrics) {
    const m = metrics || {};
    const results = PLATFORMS.map(p => {
      const lufs = m.integratedLufs;
      const tp = m.truePeakDb;

      let lufsStatus = 'ok';
      let tpStatus = 'ok';

      if (!isFinite(lufs)) {
        lufsStatus = 'no-data';
      } else if (Math.abs(lufs - p.target) > 5) {
        lufsStatus = 'bad';
      } else if (Math.abs(lufs - p.target) > 2) {
        lufsStatus = 'warn';
      }

      if (!isFinite(tp)) {
        tpStatus = 'no-data';
      } else if (tp > p.truePeak) {
        tpStatus = 'bad';
      } else if (tp > p.truePeak - 0.3) {
        // Hanya peringatan bila nyaris menyentuh ceiling (risiko overshoot
        // codec). Ambang lama (1 dB di bawah ceiling) membuat hasil
        // mastering yang benar di -1 dBTP tidak pernah berstatus pass.
        tpStatus = 'warn';
      }

      const overall = lufsStatus === 'bad' || tpStatus === 'bad' ? 'fail' :
                      lufsStatus === 'warn' || tpStatus === 'warn' ? 'notice' : 'pass';

      return {
        ...p,
        lufs,
        lufsStatus,
        tpStatus,
        overall,
        diff: isFinite(lufs) ? (lufs - p.target) : 0,
      };
    });

    return results;
  }

  function getSummary(results) {
    const pass = results.filter(r => r.overall === 'pass').length;
    const notice = results.filter(r => r.overall === 'notice').length;
    const fail = results.filter(r => r.overall === 'fail').length;
    return { pass, notice, fail, total: results.length };
  }

  function getRecommendation(results, metrics) {
    const avgDiff = results.reduce((sum, r) => sum + Math.abs(r.diff), 0) / results.length;
    if (avgDiff > 4) return 'Loudness jauh dari target standar streaming. Pertimbangkan normalisasi.';
    if (avgDiff > 2) return 'Loudness cukup dekat. Beberapa platform mungkin menurunkan volume.';
    return 'Loudness optimal untuk distribusi streaming.';
  }

  return {
    PLATFORMS,
    check,
    getSummary,
    getRecommendation,
  };

})();

window.Compliance = Compliance;
