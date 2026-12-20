/* Android-only practical one-screen controls; no changes to deployed website. */
(() => {
  function start() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    document.body.classList.add('bansuri-apk');
    const nav = document.getElementById('nav');
    const main = document.querySelector('main');
    const flute = document.getElementById('fluteLivebar');
    if (!nav || !main || !flute) return;
    const quick = document.getElementById('practice-modebar');
    if(quick)quick.classList.add('apk-quickbar');
    const fluteSettings = document.createElement('details');
    fluteSettings.className = 'apk-flute-settings';
    const summary = document.createElement('summary');
    summary.textContent = '🪈 Flute settings';
    fluteSettings.appendChild(summary);
    flute.parentNode.insertBefore(fluteSettings, flute);
    fluteSettings.appendChild(flute);
    // Shared practice toolbar is already placed below the navigation.
    const guidedControls = document.querySelector('#practice .guided-controls');
    const guidedMonitor = document.querySelector('#practice .practice-monitor');
    if (guidedControls && guidedMonitor) {
      guidedControls.classList.add('apk-in-session-actions');
      guidedMonitor.appendChild(guidedControls);
    }
    const questControls = document.querySelector('#quest .sq-main .sq-buttons:has([data-act="hear"])');
    const questMonitor = document.querySelector('#quest .practice-monitor');
    if (questControls && questMonitor) {
      questControls.classList.add('apk-in-session-actions');
      questMonitor.appendChild(questControls);
    }
    const oldTab = window.tab;
    if (typeof oldTab === 'function') {
      window.tab = function(name) {
        oldTab(name);
        const focused = name === 'practice' || name === 'quest';
        document.body.classList.toggle('apk-practice-active', focused);
        fluteSettings.hidden = !['practice','quest','curriculum','sargam','fingering','improv','tools'].includes(name);
        if(quick)quick.hidden = !focused;
      };
      window.tab('home');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();

