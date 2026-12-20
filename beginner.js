/* Bansuri Guru · original beginner curriculum and daily practice entry point. */
(() => {
  'use strict';
  const root = document.getElementById('home');
  if (!root) return;
  const points = [
    {id:'setup', title:'Meet your bansuri', time:'2 min', group:'Getting started', icon:'♪', intro:'Find the blowing hole and the six finger holes. Your first goal is simply a clear sound.', steps:['Sit or stand upright with relaxed shoulders. Hold the flute sideways without gripping it tightly.','Support the flute with your thumbs. Cover the holes with the soft pads of the fingers, not the tips.','Rest the blowing hole against your lower lip. Aim a small, gentle stream of air across its far edge.'], tip:'If you only hear air, rotate the flute a tiny amount in either direction. Avoid forcing your breath.', note:'S'},
    {id:'sa', title:'Your first clear Sa', time:'4 min', group:'Find your sound', icon:'S', intro:'Learn Sa, the home note of Indian music. Three holes closest to the blowing hole are covered.', steps:['Close holes 1, 2 and 3 fully; leave 4, 5 and 6 open.','Listen to the reference Sa, stop the reference, then play softly into the microphone.','Aim for a steady two-second tone. Pause to breathe between repetitions.'], tip:'No sound? Check for air leaks at all three covered holes. A steady tone matters more than volume.', note:'S', seq:['S','S','S']},
    {id:'re', title:'Move from Sa to Re', time:'4 min', group:'Build finger control', icon:'R', intro:'Lift the finger on hole 3 to play Re. Keep the other fingers relaxed.', steps:['Start with Sa. Raise finger 3 just enough to uncover the hole.','Alternate the two notes slowly. Try to keep the same gentle airstream.','Play one swara at a time and wait for the green pitch indicator.'], tip:'If Re is difficult, return to Sa and try again. Do not rush the transition.', note:'R', seq:['S','R','S','R','S']},
    {id:'ga', title:'Play your first three notes', time:'5 min', group:'Build finger control', icon:'G', intro:'Ga uses just the first finger hole covered. You now have enough notes to make a small melody.', steps:['Play Sa, then Re, then Ga by lifting fingers one at a time.','Reverse the motion slowly: Ga, Re, Sa.','Practise this phrase without a beat first. Let every swara become steady.'], tip:'Keep unused fingers close to their holes, ready for the next note.', note:'G', seq:['S','R','G','R','S','G','R','S']},
    {id:'ma', title:'Discover Shuddha Ma', time:'5 min', group:'Develop your ear', icon:'M', intro:'Ma often requires partially covering the first hole. The exact opening varies with the flute.', steps:['Listen to Ma before trying it. From Ga, gradually uncover part of hole 1.','Adjust the opening and air gently until the pitch approaches the target.','Practise Ga–Ma–Ga in small, unhurried steps.'], tip:'A half-covered hole is only an illustration. Tune by ear and microphone, not by the diagram alone.', note:'M', seq:['G','M','G','M','G']},
    {id:'pa', title:'Cross the Ma–Pa bridge', time:'6 min', group:'Develop your ear', icon:'P', intro:'Pa in the middle register commonly uses all six holes closed with higher-register air.', steps:['Cover all six holes, then use a focused airstream to find the middle-register Pa.','Listen to the reference. The lower Pa is an octave below the target.','Try Ma, then Pa, then Ma again, leaving time to settle each note.'], tip:'If Pa drops to the lower octave, refine the air direction rather than blowing hard.', note:'P', seq:['G','M','P','M','G','M','P','G']},
    {id:'alankar', title:'Your first alankar', time:'6 min', group:'Make music', icon:'↗', intro:'An alankar is a repeating practice pattern. Today you will turn familiar swaras into a simple musical phrase.', steps:['Listen to the whole pattern, then sing the names aloud.','Play slowly, allowing each note to settle before moving on.','Once the pattern feels comfortable, use Sur Quest practice mode with a slow beat.'], tip:'Accuracy and a relaxed tone come before speed.', note:'S', seq:['S','R','G','R','S','R','G','M','G','R','S']},
    {id:'melody', title:'Play a gentle melody', time:'6 min', group:'Make music', icon:'♫', intro:'Play an original devotional-style phrase made from the swaras you have learned.', steps:['Listen to the phrase, noticing its rise and return to Sa.','Play the phrase one note at a time, giving the final Sa a calm finish.','Repeat for enjoyment. When ready, explore raag, taal and the song notebook.'], tip:'Take a breath whenever needed; music does not need to be loud.', note:'S', seq:['S','R','G','M','G','R','S','R','G','P','M','G','R','S']}
  ];
  const noteMap = {
    S:['Sa',0,'ooo...'], R:['Re',2,'oo....'], G:['Ga',4,'o.....'], M:['Ma',5,'h.....'], P:['Pa',7,'oooooo'], D:['Dha',9,'ooooo.'], N:['Ni',11,'oooo..'], "S'":['Upper Sa',12,'ooo...']
  };
  const storeKey = 'bansuri-beginner-journey-v3';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storeKey)||'{}'); } catch { saved = {}; }
  let done = new Set(Array.isArray(saved?.done) ? saved.done.filter(x => points.some(p=>p.id===x)) : []);
  let selected = points.find(x=>!done.has(x.id))?.id || points[0].id;
  let detail = false;
  let playing = false, referenceTimer = 0;
  const first = () => points.find(x=>!done.has(x.id)) || points[0];
  const persist = () => { try { localStorage.setItem(storeKey,JSON.stringify({done:[...done]})); } catch {} };
  const sa = () => Number(document.getElementById('activeSa')?.value) || 440;
  const fmt = n => noteMap[n]?.[0] || n;
  const diagram = n => {
    const info = noteMap[n];
    return '<div class="bj-flute-diagram" role="img" aria-label="'+fmt(n)+' fingering from blowing hole: '+[...info[2]].map((v,i)=>(i+1)+' '+(v==='o'?'covered':v==='h'?'partly covered':'open')).join(', ')+'"><div class="bj-mouth"><i></i><small>Blow</small></div>'+[...info[2]].map((v,i)=>'<div><i class="hole '+(v==='o'?'closed':v==='h'?'half':'')+'"></i><small>'+ (i+1)+'</small></div>').join('')+'</div><div class="bj-legend"><span><i class="closed"></i> Covered</span><span><i></i> Open</span><span><i class="half"></i> Partial</span></div>';
  };
  function stopReference() {
    clearTimeout(referenceTimer);
    if (playing && refContext) {
      // Stop all scheduled notes on leaving the tutorial.
      for (const node of refNodes) { try { node.stop(); } catch {} }
      refNodes = [];
    }
    playing = false;
    const b = root.querySelector('[data-bj="listen"]');
    if(b) { b.textContent='▶ Hear reference'; b.setAttribute('aria-pressed','false'); }
  }
  let refContext, refNodes=[];
  async function reference(notes) {
    if (playing) { stopReference(); return; }
    try {
      const C = window.AudioContext||window.webkitAudioContext;
      if (!C) throw Error('Audio unavailable');
      refContext ||= new C();
      playing = true;
      await refContext.resume();
      if (!playing || root.classList.contains('hidden')) return;
      const now = refContext.currentTime;
      notes.forEach((note,i)=>{
        const osc=refContext.createOscillator(), gain=refContext.createGain(), at=now+i*.75;
        osc.type='sine'; osc.frequency.value=sa()*Math.pow(2,noteMap[note][1]/12);
        gain.gain.setValueAtTime(.0001,at); gain.gain.exponentialRampToValueAtTime(.13,at+.06);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.58);
        osc.connect(gain); gain.connect(refContext.destination); osc.start(at); osc.stop(at+.60);
        osc.onended=()=>{ osc.disconnect(); gain.disconnect(); }; refNodes.push(osc);
      });
      const b=root.querySelector('[data-bj="listen"]');
      if(b){ b.textContent='■ Stop reference'; b.setAttribute('aria-pressed','true'); }
      referenceTimer=setTimeout(stopReference,notes.length*750+100);
    }catch(e){stopReference();const status=root.querySelector('#bj-status');if(status)status.textContent='Could not play audio. Check your device volume and try again.';}
  }
  function lesson(p) {
    return '<article class="bj-lesson"><button type="button" class="bj-back" data-bj="back">← Learning path</button><div class="bj-kicker">'+p.group+' · '+p.time+'</div><h2>'+p.title+'</h2><p class="bj-intro">'+p.intro+'</p><div class="bj-finger"><div class="bj-finger-head"><div class="bj-note">'+fmt(p.note)+'</div><div><strong>'+ (sa()*Math.pow(2,noteMap[p.note][1]/12)).toFixed(1)+' Hz</strong><small>Reference for your flute</small></div></div>'+diagram(p.note)+'<button type="button" data-bj="listen" aria-pressed="false">▶ Hear reference</button><p class="bj-caption">Synthesized reference tone, not a flute recording.</p></div><h3>Try this</h3><ol class="bj-steps">'+p.steps.map(x=>'<li>'+x+'</li>').join('')+'</ol><div class="bj-tip"><strong>Teacher’s tip</strong><p>'+p.tip+'</p></div>'+(p.seq?'<div class="bj-phrase">'+p.seq.map(n=>'<span>'+fmt(n)+'</span>').join('')+'</div><button class="bj-cta" type="button" data-bj="launch">Start microphone lesson <span>→</span></button><p class="bj-caption">Enable mic and tap Start. Each note must stay within ±25 cents for 2 seconds before it advances. You can retry as often as needed.</p>':'<button class="bj-cta" type="button" data-bj="complete">I’m ready for my first Sa <span>→</span></button>')+'<p id="bj-status" role="status"></p></article>';
  }
  function home() {
    const p=first(), count=done.size;
    return '<div class="bj-hero"><div class="bj-hero-copy"><span class="bj-kicker">YOUR DAILY RIYAZ</span><h1>Find your<br>first note.</h1><p>From your first breath to your first melody. Learn at your own pace.</p><button class="bj-cta" type="button" data-bj="continue">'+(count===0?'Begin learning':count===points.length?'Revisit your lessons':'Continue learning')+' <span>→</span></button></div><div class="bj-hero-art" aria-hidden="true"><div class="bj-sun"></div><div class="bj-bamboo"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span>सा</span></div></div><div class="ps-home-modes" aria-label="Practice modes"><button type="button" class="ps-tile" data-practice-open="practice"><span class="ps-symbol">♪</span><strong>Practice</strong><small>Daily routine</small></button><button type="button" class="ps-tile" data-practice-open="focus"><span class="ps-symbol">◎</span><strong>Focus</strong><small>One swara & live pitch</small></button><button type="button" class="ps-tile" data-practice-open="custom"><span class="ps-symbol">＋</span><strong>Custom Practice</strong><small>Choose your own notes</small></button></div><div class="bj-section-head"><div><h2>Your learning path</h2><p>'+count+' of '+points.length+' lessons complete</p></div><strong class="bj-percentage">'+Math.round(count/points.length*100)+'%</strong></div><div class="bj-progress" role="progressbar" aria-label="Lessons completed" aria-valuenow="'+count+'" aria-valuemax="'+points.length+'" aria-valuemin="0"><i style="width:'+count/points.length*100+'%"></i></div><div class="bj-path">'+points.map((x,i)=>'<button type="button" data-lesson="'+x.id+'" class="bj-path-item '+(x.id===p.id?'bj-current':'')+'"><span class="bj-path-icon">'+(done.has(x.id)?'✓':x.icon)+'</span><span class="bj-path-copy"><small>'+x.group+'</small><strong>'+x.title+'</strong><span>'+x.time+(done.has(x.id)?' · Completed':x.id===p.id?' · Up next':'')+'</span></span><span aria-hidden="true">›</span></button>').join('')+'</div><div class="bj-section-head"><div><h2>Make riyaz a habit</h2><p>Today: '+Number(document.getElementById('today')?.textContent||0)+' min of logged riyaz</p></div></div><div class="bj-practice-grid"><article class="bj-practice"><span class="bj-mini-icon">S</span><h3>One swara</h3><p>Repeat one note at your own pace.</p><label for="bj-single">Choose swara</label><select id="bj-single">'+Object.keys(noteMap).map(n=>'<option value="'+n+'">'+fmt(n)+'</option>').join('')+'</select><button data-bj="single" class="bj-cta">Practise swara →</button></article><article class="bj-practice bj-warm"><span class="bj-mini-icon">◷</span><h3>Daily riyaz</h3><p>Follow the guided routine, including tone, alankar and rhythm.</p><button data-practice-open="practice">Start routine →</button><button data-nav="tools">Tuner & taal</button></article></div><details class="bj-sources"><summary>Explore lessons with real teachers</summary><p>These external references complement our original exercises. Internet access may be needed.</p><ul><li><a href="https://www.anubodh.com/fingering-charts.php" target="_blank" rel="noopener noreferrer">Anubodh · reference fingering charts</a></li><li><a href="https://www.youtube.com/watch?v=FaVOU6XFB1k" target="_blank" rel="noopener noreferrer">Himanshu Nanda · introduction to alankar</a></li><li><a href="https://www.radheflutes.com/blogs/tutorials/step-by-step-bansuri-learning-tutorial" target="_blank" rel="noopener noreferrer">Radhe Flutes · beginner tutorial</a></li></ul><button data-nav="academy">Browse full academy →</button></details><p id="bj-status" role="status"></p>';
  }
  function draw(){ root.innerHTML=detail?lesson(points.find(p=>p.id===selected)||first()):home(); }
  function newLesson(id) { stopReference(); selected=id; detail=true; draw(); root.scrollIntoView({block:'start',behavior:'auto'}); }
  function launch(item){ stopReference(); if(window.surQuest?.openExercise?.(item)){ window.tab('quest'); document.getElementById('quest')?.scrollIntoView({block:'start',behavior:'auto'}); }else { const status=root.querySelector('#bj-status'); if(status)status.textContent='Could not open practice. Finish your current session or try again.'; } }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.lesson){newLesson(b.dataset.lesson);return;}
    if(b.dataset.nav){window.tab(b.dataset.nav);return;}
    const p=points.find(x=>x.id===selected)||first();
    switch(b.dataset.bj){
      case 'continue':newLesson(first().id);break;
      case 'back':stopReference();detail=false;draw();root.scrollIntoView({block:'start'});break;
      case 'listen':reference(p.seq||[p.note]);break;
      case 'complete':done.add(p.id);persist();newLesson(first().id);break;
      case 'launch':launch({id:'beginner-'+p.id,name:p.title,kind:'Beginner lesson',bpm:40,seq:p.seq,help:p.tip});break;
      case 'single':{const n=root.querySelector('#bj-single').value;launch({id:'single-'+n,name:'One swara · '+fmt(n),kind:'Single swara',bpm:40,seq:Array(5).fill(n),help:'Hold this note steadily, release and take a breath, then repeat.'});break;}
    }
  });
  window.addEventListener('bansuri-quest-finished',e=>{
    const d=e.detail, id=d?.lesson?.id?.replace(/^beginner-/,'');
    if(!d?.lesson?.id?.startsWith('beginner-')||!points.some(p=>p.id===id)||d.mode!=='learn'||!d.microphone||d.skippedIndices?.length||!d.lesson.seq.every((n,i)=>d.evidence?.[i]?.steady))return;
    done.add(id);persist();detail=false;draw();
    const result=document.getElementById('sqResult');
    if(result){const a=document.createElement('button');a.type='button';a.className='primary bj-next-lesson';a.textContent='Continue learning →';a.onclick=()=>{window.tab('home');newLesson(first().id);};result.insertAdjacentElement('afterend',a);}
  });
  window.addEventListener('bansuri-sa-changed',()=>{stopReference();if(detail)draw();});
  window.addEventListener('bansuri-page-changed',e=>{if(e.detail.name!=='home')stopReference();else draw();});
  draw();
})();
