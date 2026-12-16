/* Screen-awake session manager: native Capacitor keep-awake first, browser wake-lock fallback. */
(() => {
  'use strict';
  const running = { guided: false, quest: false };
  let engaged = false, pending = Promise.resolve(), browserLock = null;
  const visible = (name) => {
    const el = document.getElementById(name === 'guided' ? 'practice' : 'quest');
    return !!el && !el.classList.contains('hidden');
  };
  function plugin() { return window.Capacitor?.Plugins?.KeepAwake; }
  async function acquire() {
    if (plugin()) {
      await plugin().keepAwake();
    } else if (navigator.wakeLock?.request) {
      browserLock = await navigator.wakeLock.request('screen');
      browserLock.addEventListener('release', () => { browserLock = null; }, { once: true });
    }
  }
  async function release() {
    if (plugin()) await plugin().allowSleep();
    if (browserLock) { const previous = browserLock; browserLock = null; await previous.release(); }
  }
  function desired() {
    return !document.hidden && ((running.guided && visible('guided')) || (running.quest && visible('quest')));
  }
  function refresh() {
    const want = desired();
    if (want === engaged && !(want && !plugin() && !browserLock)) return;
    engaged = want;
    pending = pending.catch(() => {}).then(async () => {
      try {
        if (desired()) await acquire(); else await release();
      } catch (error) {
        console.warn('Screen awake unavailable; check system settings.', error);
        engaged = false;
      }
      const state = desired() ? (engaged ? 'Screen awake while practising' : 'Screen timeout follows device settings') : 'Screen timeout normal';
      document.querySelectorAll('[data-screen-awake-status]').forEach(el => { el.textContent = state; });
    });
  }
  window.bansuriKeepAwake = {
    update(name, value) {
      if (!(name in running)) return;
      if (running[name] === !!value) return;
      running[name] = !!value; refresh();
    },
    refresh
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', () => { engaged = false; pending = pending.catch(() => {}).then(release).catch(() => {}); });
  window.addEventListener('pageshow', refresh);
})();
