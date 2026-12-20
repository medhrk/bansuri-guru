/* Android-only practical one-screen controls; no changes to deployed website. */
(() => {
  function start() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    document.body.classList.add('bansuri-apk');
    const nav = document.getElementById('nav');
    const main = document.querySelector('main');
    const flute = document.getElementById('fluteLivebar');
    if (!nav || !main || !flute) return;
    const quick = document.createElement('div');
    quick.className = 'apk-quickbar';
    const practice = document.createElement('button');
    practice.textContent = '▶ Practice'; practice.onclick = () => window.tab('practice');
    const quest = document.createElement('button');
    quest.textContent = '🎯 Sur Quest'; quest.onclick = () => window.tab('quest');
    const fluteSettings = document.createElement('details');
    fluteSettings.className = 'apk-flute-settings';
    const summary = document.createElement('summary');
    summary.textContent = '🪈 Flute settings';
    fluteSettings.appendChild(summary);
    flute.parentNode.insertBefore(fluteSettings, flute);
    fluteSettings.appendChild(flute);
    const home = document.createElement('button'); home.textContent = 'Home'; home.onclick = () => window.tab('home');
    quick.append(home, practice, quest);
    // Primary navigation remains available in the redesigned experience.
    quick.hidden = true;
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
        fluteSettings.hidden = !focused;
        quick.querySelectorAll('button').forEach((button, i) => button.classList.toggle('active', name === ['home','practice','quest'][i]));
      };
      window.tab('home');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();

