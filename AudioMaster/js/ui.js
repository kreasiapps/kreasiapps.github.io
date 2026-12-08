/**
 * Mastering Audio - UI Module
 * User interface interactions and helpers
 */

const UI = (() => {

  let toastTimer = null;
  let toastHideTimer = null;

  // Format time
  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // Format bytes
  function formatBytes(bytes) {
    if (!isFinite(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Debounce
  function debounce(func, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }

  // Throttle
  function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  // Toast notification
  function showToast(message, type = 'info') {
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

  return {
    formatTime,
    formatBytes,
    debounce,
    throttle,
    showToast,
  };

})();

window.UI = UI;
