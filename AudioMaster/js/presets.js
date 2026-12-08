/**
 * Mastering Audio - Preset Marketplace
 * Manages mastering presets for download/share
 */

const Presets = (() => {

  const MARKETPLACE = [
    {
      id: 'pop-polish',
      name: 'Suno Pop Polish',
      genre: 'pop',
      author: 'MasterLab',
      downloads: 1204,
      rating: 4.9,
      price: 0,
      tags: ['pop', 'vocal', 'radio'],
      settings: {
        declipper: { enabled: true, threshold: 0.95 },
        exciter: { enabled: true, amount: 0.15, mix: 0.25 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 2, presence: 3, air: 2 },
        comp: { enabled: true, threshold: -14, ratio: 3, makeup: 2 },
        limiter: { enabled: true, ceiling: -1 },
      },
    },
    {
      id: 'hiphop-thump',
      name: 'Hip Hop Thump',
      genre: 'hiphop',
      author: 'BeatSmith',
      downloads: 982,
      rating: 4.7,
      price: 0,
      tags: ['hiphop', 'bass', '808'],
      settings: {
        declipper: { enabled: true, threshold: 0.92 },
        exciter: { enabled: true, amount: 0.2, mix: 0.2 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 5, presence: 2, air: 1 },
        comp: { enabled: true, threshold: -12, ratio: 5, makeup: 3 },
        limiter: { enabled: true, ceiling: -1 },
      },
    },
    {
      id: 'edm-explosion',
      name: 'EDM Explosion',
      genre: 'edm',
      author: 'RaveMaster',
      downloads: 1541,
      rating: 4.8,
      price: 0,
      tags: ['edm', 'festival', 'loud'],
      settings: {
        declipper: { enabled: true, threshold: 0.90 },
        exciter: { enabled: true, amount: 0.35, mix: 0.3 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 4, presence: 3, air: 4 },
        comp: { enabled: true, threshold: -10, ratio: 4, makeup: 3 },
        limiter: { enabled: true, ceiling: -0.5 },
      },
    },
    {
      id: 'vocal-presence',
      name: 'Vocal Presence',
      genre: 'rnb',
      author: 'SoulEng',
      downloads: 765,
      rating: 4.6,
      price: 0,
      tags: ['rnb', 'soul', 'vocal'],
      settings: {
        declipper: { enabled: true, threshold: 0.96 },
        exciter: { enabled: true, amount: 0.1, mix: 0.2 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 1, presence: 4, air: 3 },
        comp: { enabled: true, threshold: -16, ratio: 2.5, makeup: 2 },
        limiter: { enabled: true, ceiling: -1 },
      },
    },
    {
      id: 'rock-punch',
      name: 'Rock Punch',
      genre: 'rock',
      author: 'AmpLab',
      downloads: 893,
      rating: 4.7,
      price: 0,
      tags: ['rock', 'guitar', 'drums'],
      settings: {
        declipper: { enabled: true, threshold: 0.94 },
        exciter: { enabled: true, amount: 0.25, mix: 0.25 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 1, presence: 4, air: 2 },
        comp: { enabled: true, threshold: -12, ratio: 3.5, makeup: 2.5 },
        limiter: { enabled: true, ceiling: -1 },
      },
    },
    {
      id: 'classical-natural',
      name: 'Classical Natural',
      genre: 'classical',
      author: 'Philharmonic',
      downloads: 432,
      rating: 4.9,
      price: 0,
      tags: ['classical', 'dynamic', 'acoustic'],
      settings: {
        declipper: { enabled: false },
        exciter: { enabled: true, amount: 0.05, mix: 0.15 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 0, presence: 1, air: 4 },
        comp: { enabled: true, threshold: -20, ratio: 1.5, makeup: 0 },
        limiter: { enabled: true, ceiling: -2 },
      },
    },
    {
      id: 'lofi-chill',
      name: 'Lo-Fi Chill',
      genre: 'lofi',
      author: 'DustyBeats',
      downloads: 612,
      rating: 4.5,
      price: 0,
      tags: ['lofi', 'chill', 'dusty'],
      settings: {
        declipper: { enabled: true, threshold: 0.97 },
        exciter: { enabled: true, amount: 0.08, mix: 0.15 },
        mseq: { enabled: false },
        geq: { enabled: true, bass: 1, presence: 1, air: 1 },
        comp: { enabled: true, threshold: -14, ratio: 2, makeup: 1 },
        limiter: { enabled: true, ceiling: -2 },
      },
    },
    {
      id: 'club-techno',
      name: 'Club Techno',
      genre: 'techno',
      author: 'DarkRoom',
      downloads: 720,
      rating: 4.7,
      price: 0,
      tags: ['techno', 'club', 'sub-bass'],
      settings: {
        declipper: { enabled: true, threshold: 0.91 },
        exciter: { enabled: true, amount: 0.12, mix: 0.2 },
        mseq: { enabled: true },
        geq: { enabled: true, bass: 5, presence: 1, air: 0 },
        comp: { enabled: true, threshold: -10, ratio: 5, makeup: 3 },
        limiter: { enabled: true, ceiling: -0.5 },
      },
    },
  ];

  const USER_PRESETS = [];

  function getAll() {
    return [...USER_PRESETS, ...MARKETPLACE];
  }

  function getByGenre(genre) {
    return getAll().filter(p => p.genre === genre);
  }

  function getById(id) {
    return getAll().find(p => p.id === id);
  }

  function addUserPreset(name, settings, genre) {
    const preset = {
      id: 'user-' + Date.now(),
      name,
      genre,
      author: 'Anda',
      downloads: 0,
      rating: 5,
      price: 0,
      tags: [genre],
      settings,
      user: true,
    };
    USER_PRESETS.unshift(preset);
    return preset;
  }

  function getUserPresets() {
    return USER_PRESETS;
  }

  return {
    getAll,
    getByGenre,
    getById,
    addUserPreset,
    getUserPresets,
    MARKETPLACE,
  };

})();

window.Presets = Presets;
