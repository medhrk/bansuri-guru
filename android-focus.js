/* Full-screen Android riyaz: reuse original live analyser, microphone buttons and meter. */
(() => {
  'use strict';
  let active = '', overlay = null, monitor = null, placeholder = null, chartTimer = null, samples = [], lastSample = 0, startedAt = 0;
  let graph, ctx, chartWidth = 0, chartHeight = 0, chartLastTime = 0;
  const $ = id => document.getElementById(id);
  const isNative = () => !!window.Capacitor?.isNativePlatform?.();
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
      samples.push({t:now, diff, good:Math.abs(diff)<=35, note, target, current});
      if (samples.length>900) samples.shift();
    }
    const latest = samples.slice(-120);
    const inTune = latest.filter(s => s.good).length;
    const rate = latest.length ? Math.round(inTune/latest.length*100) : null;
    overlay.querySelector('[data-live-accuracy]').textContent = rate===null ? '—' : rate+'%';
    overlay.querySelector('[data-live-accuracy-caption]').textContent = rate===null ? 'Play a note to begin' : 'Recent pitch samples within ±35 cents';
    overlay.querySelector('[data-mode-title]').textContent = e.name?.textContent?.trim() || 'Guided practice';
    overlay.querySelector('[data-session-time]').textContent = e.time?.textContent?.trim() || '0:00';
    overlay.querySelector('[data-session-label]').textContent = e.status?.textContent?.trim() || 'Ready';
    overlay.querySelector('[data-current-phrase]').textContent = Array.from(e.sequence?.querySelectorAll('.guided-swara,.sq-highway span') || []).map(el=>el.textContent.trim()).join('  ') || 'Play the indicated swara';
    const feedback = overlay.querySelector('[data-live-feedback]');
    if (!playing) feedback.textContent = 'Start or resume to track your sur';
    else if (!target) feedback.textContent = 'Rest / breathe';
    else if (!current) feedback.textContent = 'Listening for flute…';
    else {
      const delta = cents(current,target);
      feedback.textContent = Math.abs(delta) <= 35 ? '✓ In tune' : delta < 0 ? '↑ Raise your pitch' : '↓ Lower your pitch';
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
    for (const threshold of [-100,-35,0,35,100]) {
      const y=center-threshold*scale;
      ctx.strokeStyle=threshold===0?'#79b68e':Math.abs(threshold)===35?'#4f8164':'#31473b';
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
    if (!isNative() || !['quest','guided'].includes(mode)) return;
    if (active) close();
    const e=elements(mode);
    if (!e.monitor) return;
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
    const graphPanel=dom('div','bfp-chart-panel');
    const graphTitle=dom('div','bfp-chart-title');
    graphTitle.append(dom('strong','', 'Live pitch trail'),dom('small','', 'Center = correct note · each line ±35 cents'));
    graph=dom('canvas','bfp-graph');graph.setAttribute('aria-label','Live pitch deviation during the last twelve seconds');
    const feedback=dom('strong','bfp-feedback','Start practising');feedback.dataset.liveFeedback='';
    const accuracy=dom('div','bfp-accuracy');
    const rate=dom('strong','', '—');rate.dataset.liveAccuracy='';
    const rateText=dom('small','', 'Play a note to begin');rateText.dataset.liveAccuracyCaption='';
    accuracy.append(rate,rateText);
    graphPanel.append(graphTitle,graph,feedback,accuracy);
    body.append(sequence,monitorShell,graphPanel);
    overlay.append(header,body);
    document.body.appendChild(overlay);
    document.body.classList.add('bansuri-focus-open');
    samples=[];startedAt=performance.now();lastSample=0;
    resize();
    chartTimer=setInterval(addSample,110);
    addSample();
    // CSS fixed overlay remains full-screen even on WebViews that deny fullscreen API.
    overlay.requestFullscreen?.().catch(()=>{});
  }
  function close() {
    if (!active)return;
    clearInterval(chartTimer);chartTimer=null;
    if (placeholder?.parentNode && monitor) placeholder.parentNode.replaceChild(monitor,placeholder);
    if(document.fullscreenElement===overlay)document.exitFullscreen?.().catch(()=>{});
    overlay?.remove();
    overlay=null;monitor=null;placeholder=null;graph=null;ctx=null;active='';
    document.body.classList.remove('bansuri-focus-open');
  }
  function start() {
    if (!isNative()) return;
    // Provide a manual Focus button, and automatically focus when guided/quest Start is pressed.
    const quick=document.querySelector('.apk-quickbar');
    if (!quick || quick.querySelector('[data-focus-launch]')) return;
    const launch=dom('button','','⛶ Focus');launch.dataset.focusLaunch='';
    launch.onclick=()=>open($('quest')&&!$('quest').classList.contains('hidden')?'quest':'guided');
    quick.appendChild(launch);
    document.addEventListener('click',e=>{
      if (e.target.closest('[data-focus-launch]')) return;
      const button=e.target.closest('#sqStart,#start');
      if(!button || active) return;
      const mode=button.id==='sqStart'?'quest':'guided';
      // Start handler runs on its existing button; enter focus on the next task.
      setTimeout(()=>{const state=elements(mode).status?.textContent;if(state==='Playing'||state==='Practising')open(mode);},0);
    },true);
    document.addEventListener('fullscreenchange',()=>{if(active && document.fullscreenElement!==overlay)close();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){/* retain view but no screen awake when backgrounded */}});
    window.addEventListener('bansuri-quest-finished',()=>{if(active==='quest')close();});
    window.addEventListener('pagehide',close);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

