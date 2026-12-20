/* Explicit focus view for web and Android, preserving the original session controls. */
(() => {
  'use strict';
  let active = '', overlay = null, monitor = null, placeholder = null, chartTimer = null, samples = [], lastSample = 0, startedAt = 0;
  let graph, ctx, chartWidth = 0, chartHeight = 0, chartLastTime = 0;
  const $ = id => document.getElementById(id);
  let moved = [];
  const tolerance = () => active==='quest'?25:35;
  const source = mode => mode === 'quest' ? $('quest') : $('practice');
  const elements = mode => ({
    monitor: source(mode)?.querySelector('.practice-monitor'),
    controls: mode === 'quest' ? source(mode)?.querySelector('.apk-in-session-actions') : source(mode)?.querySelector('.apk-in-session-actions'),
    sequence: mode === 'quest' ? $('sqHighway') : $('guidedPhrase'),
    name: mode === 'quest' ? $('sqTitle') : $('guidedTitle'),
    target: mode === 'quest' ? $('sqTargetHz') : $('guidedTargetHz'),
    note: mode === 'quest' ? $('sqNote') : $('guidedNote'),
    heard: mode === 'quest' ? $('sqHeard') : $('guidedMeasured'),
    time: mode === 'quest' ? $('sqTimer') : $('clock'),
    button: mode === 'quest' ? $('sqStart') : $('start'),
    status: mode === 'quest' ? $('sqStatus') : $('guidedState')
  });
  function dom(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function parseHz(text) {
    const m = String(text || '').match(/(\d+(?:\.\d+)?)\s*Hz/i);
    if (!m) return null;
    const f = Number(m[1]);
    return f >= 80 && f <= 1800 ? f : null;
  }
  const cents = (a,b) => 1200 * Math.log2(a/b);
  function addSample() {
    if (!overlay || document.hidden) return;
    const e = elements(active);
    const target = parseHz(e.target?.textContent), current = parseHz(e.heard?.textContent);
    const playing = active === 'quest' ? e.status?.textContent === 'Playing' : e.status?.textContent === 'Practising';
    const now = performance.now();
    const note = e.note?.textContent?.trim() || '';
    if (playing && target && current) {
      const diff = Math.max(-150,Math.min(150,cents(current,target)));
      samples.push({t:now, diff, good:Math.abs(diff)<=tolerance(), note, target, current});
      if (samples.length>900) samples.shift();
    }
    const latest = samples.slice(-120);
    const inTune = latest.filter(s => s.good).length;
    const rate = latest.length ? Math.round(inTune/latest.length*100) : null;
    overlay.querySelector('[data-live-accuracy]').textContent = rate===null ? '—' : rate+'%';
    overlay.querySelector('[data-live-accuracy-caption]').textContent = rate===null ? 'Play a note to begin' : 'Recent pitch samples within ±'+tolerance()+' cents';
    overlay.querySelector('[data-mode-title]').textContent = e.name?.textContent?.trim() || 'Guided practice';
    overlay.querySelector('[data-session-time]').textContent = e.time?.textContent?.trim() || '0:00';
    overlay.querySelector('[data-session-label]').textContent = e.status?.textContent?.trim() || 'Ready';
    const phrase=overlay.querySelector('[data-current-phrase]');
    const parts=Array.from(e.sequence?.children||[]), at=parts.findIndex(el=>el.classList.contains('now'));
    phrase.textContent=parts.length?parts.slice(Math.max(0,at-3),Math.max(0,at-3)+9).map(el=>el.textContent.trim()).join('  '):'Play the indicated swara';
    const feedback = overlay.querySelector('[data-live-feedback]');
    if (!playing) feedback.textContent = 'Start or resume to track your sur';
    else if (!target) feedback.textContent = 'Rest / breathe';
    else if (!current) feedback.textContent = 'Listening for flute…';
    else {
      const delta = cents(current,target);
      feedback.textContent = Math.abs(delta) <= tolerance() ? '✓ In tune' : delta < 0 ? '↑ Raise your pitch' : '↓ Lower your pitch';
    }
    draw(now, target, current, playing);
  }
  function resize() {
    if (!graph) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    chartWidth = Math.max(250, graph.clientWidth);
    chartHeight = Math.max(130, graph.clientHeight);
    graph.width = Math.round(chartWidth*ratio);
    graph.height = Math.round(chartHeight*ratio);
    ctx = graph.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  function draw(now, target, current, playing) {
    if (!ctx) return;
    const w = chartWidth, h = chartHeight;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#101e1b'; ctx.fillRect(0,0,w,h);
    const center = h/2, scale=(h-26)/320;
    ctx.font='11px system-ui';ctx.textAlign='left';
    const tol=tolerance();
    for (const threshold of [-100,-tol,0,tol,100]) {
      const y=center-threshold*scale;
      ctx.strokeStyle=threshold===0?'#79b68e':Math.abs(threshold)===tol?'#4f8164':'#31473b';
      ctx.lineWidth=threshold===0?2:1;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
      if(threshold===0){ctx.fillStyle='#a8dac0';ctx.fillText('TARGET',7,y-5);}
    }
    // Show only the latest 12 seconds, scrolling horizontally as the practice continues.
    const duration=12000;
    const visible=samples.filter(s=>now-s.t<=duration);
    ctx.beginPath();
    visible.forEach((s,i)=>{
      const x=w-((now-s.t)/duration)*w;
      const y=center-s.diff*scale;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    });
    if(visible.length>1){ctx.strokeStyle='#ffd18a';ctx.lineWidth=3;ctx.lineJoin='round';ctx.stroke();}
    if(visible.length) {
      const last=visible[visible.length-1],x=w-((now-last.t)/duration)*w,y=center-last.diff*scale;
      ctx.fillStyle=last.good?'#71e5ad':'#ffd18a';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#93ac9d';ctx.textAlign='right';ctx.fillText('12 seconds → now',w-8,h-7);
  }
  function open(mode) {
    if (!['quest','guided'].includes(mode) || source(mode)?.classList.contains('hidden')) return false;
    if (active===mode) return true;
    if (active) close();
    const e=elements(mode);
    if (!e.monitor) return false;
    active=mode;
    overlay=dom('section','bansuri-full-practice');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Full-screen bansuri practice');
    const header=dom('header','bfp-header');
    const exit=dom('button','bfp-exit','✕ Exit focus');exit.type='button';exit.onclick=close;
    const heading=dom('div','bfp-heading');
    const title=dom('strong','', 'Bansuri Guru');
    const sessionName=dom('small');sessionName.dataset.modeTitle='';
    heading.append(title,sessionName);
    const clock=dom('div','bfp-clock');
    const clockValue=dom('strong','', '0:00');clockValue.dataset.sessionTime='';
    const clockState=dom('small','', 'Ready');clockState.dataset.sessionLabel='';
    clock.append(clockValue,clockState);
    header.append(exit,heading,clock);
    const body=dom('div','bfp-body');
    const sequence=dom('div','bfp-sequence');sequence.dataset.currentPhrase='';sequence.textContent='Practice swaras';
    const monitorShell=dom('div','bfp-monitor');
    placeholder=document.createComment('original monitor position');
    e.monitor.parentNode.insertBefore(placeholder,e.monitor);
    monitor=e.monitor;
    monitorShell.appendChild(monitor);
    // Keep the actual hold counter and action controls visible inside Focus.
    // Every moved node is restored to its original position on exit.
    moved=[];
    const hold=$(mode==='quest'?'sqHold':'guidedHold');
    const actions=mode==='quest'?source(mode).querySelector('.sq-main .sq-buttons:has([data-act="hear"])'):source(mode).querySelector('.guided-controls');
    for(const node of [hold,actions]){
      if(!node||monitor.contains(node))continue;
      const anchor=document.createComment('focus control position');
      node.parentNode.insertBefore(anchor,node);moved.push({node,anchor});monitor.appendChild(node);
    }
    const graphPanel=dom('div','bfp-chart-panel');
    const graphTitle=dom('div','bfp-chart-title');
    graphTitle.append(dom('strong','', 'Live pitch trail'),dom('small','', 'Center = correct note · green band ±'+tolerance()+' cents'));
    graph=dom('canvas','bfp-graph');graph.setAttribute('aria-label','Live pitch deviation during the last twelve seconds');
    const feedback=dom('strong','bfp-feedback','Start practising');feedback.dataset.liveFeedback='';
    const accuracy=dom('div','bfp-accuracy');
    const rate=dom('strong','', '—');rate.dataset.liveAccuracy='';
    const rateText=dom('small','', 'Play a note to begin');rateText.dataset.liveAccuracyCaption='';
    accuracy.append(rate,rateText);
    graphPanel.append(graphTitle,graph,feedback,accuracy);
    body.append(sequence,monitorShell,graphPanel);
    overlay.append(header,body);
    // The quest's click handler is delegated to its section. Keep the overlay
    // inside that section instead of moving its buttons outside the event tree.
    source(mode).appendChild(overlay);
    document.body.classList.add('bansuri-focus-open');
    samples=[];startedAt=performance.now();lastSample=0;
    resize();
    chartTimer=setInterval(addSample,110);
    addSample();
    // A fixed overlay is reliable in WebView and does not depend on browser fullscreen permission.
    exit.focus?.();
    return true;
  }
  function close() {
    if (!active)return;
    clearInterval(chartTimer);chartTimer=null;
    for(const {node,anchor} of moved){if(anchor.parentNode)anchor.parentNode.replaceChild(node,anchor);}
    moved=[];
    if (placeholder?.parentNode && monitor) placeholder.parentNode.replaceChild(monitor,placeholder);
    overlay?.remove();
    overlay=null;monitor=null;placeholder=null;graph=null;ctx=null;active='';
    document.body.classList.remove('bansuri-focus-open');
    document.querySelector('#practice-modebar [data-practice-open="focus-current"]')?.focus?.();
  }
  function start() {
    // Focus is an intentional user action, never forced when tapping Start.
    window.bansuriFocus={open,close,isOpen:()=>!!active};
    window.addEventListener('bansuri-page-changed',e=>{if(active&&e.detail.name!==(active==='quest'?'quest':'practice'))close();});
    window.addEventListener('bansuri-quest-finished',()=>{if(active==='quest')close();});
    window.addEventListener('bansuri-guided-finished',()=>{if(active==='guided')close();});
    window.addEventListener('resize',()=>{if(active)resize()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)close();});
    window.addEventListener('pagehide',close);
  }
  start();
})();
