// Protection basique côté client en production
(() => {
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return;
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('keydown', e => {
    const k = e.key.toUpperCase();
    if (k === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(k)) || (e.ctrlKey && k === 'U')) {
      e.preventDefault();
    }
  });
})();
