// Registers the service worker (sw.js) on https and localhost. Add ?nosw to the address to skip it (dev) and drop an old one.
(() => {
  if (!('serviceWorker' in navigator)) return;
  const h = location.hostname;
  const ok = location.protocol === 'https:' || h === 'localhost' || h === '127.0.0.1';
  if (!ok) return;
  if (/[?&]nosw\b/.test(location.search)) {
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister()));
    return;
  }
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
