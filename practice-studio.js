/* Bansuri Guru · three independent practice entry points. */
(() => {
  'use strict';
  const root = document.getElementById('practiceHub');
  if (!root) return;
  const names={S:'Sa',r:'Komal Re',R:'Re',g:'Komal Ga',G:'Ga',M:'Ma','M^':'Tivra Ma',P:'Pa',d:'Komal Dha',D:'Dha',n:'Komal Ni',N:'Ni',"S'":'Upper Sa','—':'Rest'};
  const notes=Object.keys(names);
  const key='bansuri-custom-practice-v1';
  const presets=[
    {name:'One swara · Sa',text:'S S S S S'},
    {name:'Sa–Re–Ga',text:'S R G R S'},
    {name:'Ma–Pa transition',text:'M P M P G M P M'},
    {name:'Full sargam',text:"S R G M P D N S' N D P M G R S"}
  ];
  const parse=value=>String(value||'').trim().split(/[\s,|]+/).filter(Boolean);
  let custom={sequence:'S R G R S',rounds:3,bpm:45,mode:'learn'};
  try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old&&typeof old.sequence==='string')custom={...custom,...old};}catch{}
  let selected='practice';
  const $=id=>document.getElementById(id);
  const options=notes.filter(n=>n!=='—').map(n=>'<option value="'+n+'">'+names[n]+'</option>').join('');
  function validSeq(value){const seq=parse(value);return seq.length>=1&&seq.length<=32&&seq.some(n=>n!=='—')&&seq.every(n=>Object.hasOwn(names,n))?seq:null;}
  function normalize(value,min,max,fallback){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n))):fallback;}
  function readCustom(){
    return {sequence:$('ps-sequence').value.trim(),rounds:normalize($('ps-rounds').value,1,10,3),bpm:normalize($('ps-tempo').value,35,130,45),mode:$('ps-mode').value==='practice'?'practice':'learn'};
  }
  function status(msg){$('ps-status').textContent=msg||'';}
  function refreshPreview(){
    const cfg=readCustom(), seq=validSeq(cfg.sequence);
    $('ps-count').textContent=seq?(seq.length*cfg.rounds)+' steps · '+(cfg.mode==='learn'?'Wait for each note':cfg.bpm+' BPM'):'Enter 1–32 valid notes (at least one swara).';
    $('ps-launch-custom').disabled=!seq;
    $('ps-tempo').disabled=cfg.mode==='learn';
  }
  function show(name,scroll=true){
    if(!['practice','focus','custom'].includes(name))name='practice';
    selected=name;
    root.querySelectorAll('[data-ps-tab]').forEach(b=>{const active=b.dataset.psTab===selected;b.setAttribute('aria-pressed',String(active));b.classList.toggle('ps-active',active);});
    root.querySelectorAll('[data-ps-panel]').forEach(p=>p.hidden=p.dataset.psPanel!==selected);
    status('');
    if(scroll)root.querySelector('[data-ps-panel="'+name+'"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  function go(name){
    window.tab('practiceHub');show(name,false);root.scrollIntoView({block:'start',behavior:'auto'});
  }
  function open(item,mode,focus){
    if(!window.surQuest?.openExercise?.(item,mode)){status('Current session kept. Finish it or confirm switching exercises.');return false;}
    window.tab('quest');
    if(focus)window.bansuriFocus?.open?.('quest');
    else $('quest').scrollIntoView({block:'start',behavior:'auto'});
    return true;
  }
  root.innerHTML='<div class="ps-heading"><span class="ps-kicker">YOUR RIYAZ STUDIO</span><h1>Choose your practice</h1><p>Three ways to practise. Use the same flute reference and microphone feedback in each.</p></div>'+
    '<div class="ps-tiles" role="group" aria-label="Practice mode"><button type="button" data-ps-tab="practice" aria-pressed="true" class="ps-tile ps-active"><span class="ps-symbol">♪</span><strong>Practice</strong><small>Daily routine & note-by-note</small></button><button type="button" data-ps-tab="focus" aria-pressed="false" class="ps-tile"><span class="ps-symbol">◎</span><strong>Focus</strong><small>Full-screen pitch and long tones</small></button><button type="button" data-ps-tab="custom" aria-pressed="false" class="ps-tile"><span class="ps-symbol">＋</span><strong>Custom Practice</strong><small>Build your own swara sequence</small></button></div>'+
    '<article class="ps-panel" data-ps-panel="practice"><h2>Daily practice</h2><p>Start with a patient, note-by-note exercise, or follow a timed routine.</p><div class="ps-field"><label for="ps-routine">Exercise</label><select id="ps-routine"><option value="0">Long Sa · 5 repetitions</option><option value="1">Sa Re Ga · finger control</option><option value="2">Ma Pa · transition</option><option value="3">Full sargam · up & down</option></select></div><button type="button" class="primary ps-launch" data-ps-action="mastery">Start note-by-note practice →</button><p class="ps-note">Waits until the note is within ±25 cents for two seconds.</p><div class="ps-divider"></div><div class="ps-field"><label for="ps-duration">Guided daily routine</label><select id="ps-duration"><option value="15">15 minutes · short riyaz</option><option value="30" selected>30 minutes · complete routine</option><option value="45">45 minutes · extended routine</option><option value="60">60 minutes · deep practice</option></select></div><button type="button" class="ps-secondary ps-launch" data-ps-action="guided">Open timed practice →</button><p class="ps-note">Breath, sargam, alankar and rhythm. Set the tempo in each stage.</p></article>'+
    '<article class="ps-panel" data-ps-panel="focus" hidden><h2>Focus on one swara</h2><p>See the pitch target, live microphone response, steady-note counter and pitch graph together. Nothing advances until you play a stable, correct note.</p><div class="ps-fields"><div class="ps-field"><label for="ps-focus-note">Swara</label><select id="ps-focus-note">'+options+'</select></div><div class="ps-field"><label for="ps-focus-reps">Repetitions</label><select id="ps-focus-reps"><option>3</option><option selected>5</option><option>10</option></select></div></div><button type="button" class="primary ps-launch" data-ps-action="focus">Open Focus →</button><p class="ps-note">Take a breath between repetitions. Start enables the microphone if needed; Exit focus returns to the same exercise.</p></article>'+
    '<article class="ps-panel" data-ps-panel="custom" hidden><h2>Build your own exercise</h2><p>Tap notes to add them, or enter sargam directly. One note is fine too.</p><div class="ps-presets" role="group" aria-label="Sequence presets">'+presets.map((p,i)=>'<button type="button" data-ps-preset="'+i+'">'+p.name+'</button>').join('')+'</div><div class="ps-note-buttons" role="group" aria-label="Add swara">'+notes.map(n=>'<button type="button" data-ps-note="'+n+'" title="'+names[n]+'" aria-label="Add '+names[n]+'">'+n+'</button>').join('')+'</div><label class="ps-field" for="ps-sequence">Swara sequence</label><textarea id="ps-sequence" rows="3" spellcheck="false" autocomplete="off" aria-describedby="ps-format"></textarea><small id="ps-format">Separate notes by spaces. Lowercase r, g, d, n are komal; M^ is tivra; S\' is upper Sa; — is rest.</small><div class="ps-mini-actions"><button type="button" data-ps-action="undo">Undo note</button><button type="button" data-ps-action="clear">Clear</button></div><div class="ps-fields"><div class="ps-field"><label for="ps-rounds">Repeat sequence</label><input id="ps-rounds" type="number" min="1" max="10" step="1"></div><div class="ps-field"><label for="ps-tempo">Tempo (BPM)</label><input id="ps-tempo" type="number" min="35" max="130" step="1"></div></div><div class="ps-field"><label for="ps-mode">Advance notes</label><select id="ps-mode"><option value="learn">Wait for correct pitch (recommended)</option><option value="practice">Follow tempo automatically</option></select></div><p class="ps-count" id="ps-count" aria-live="polite"></p><button type="button" class="primary ps-launch" id="ps-launch-custom" data-ps-action="custom">Start custom practice →</button><p class="ps-note">Your last exercise is remembered on this device after you launch it.</p></article><p id="ps-status" role="status" class="ps-status"></p>';
  $('ps-sequence').value=String(custom.sequence||'');
  $('ps-rounds').value=normalize(custom.rounds,1,10,3);
  $('ps-tempo').value=normalize(custom.bpm,35,130,45);
  $('ps-mode').value=custom.mode==='practice'?'practice':'learn';
  const duration=$('goal')?.value;
  if(['15','30','45','60'].includes(duration))$('ps-duration').value=duration;
  root.addEventListener('input',e=>{if(['ps-sequence','ps-rounds','ps-tempo','ps-mode'].includes(e.target.id))refreshPreview();});
  root.addEventListener('change',e=>{if(e.target.id==='ps-mode')refreshPreview();});
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.psTab){show(b.dataset.psTab);return;}
    if(b.dataset.psPreset!==undefined){$('ps-sequence').value=presets[Number(b.dataset.psPreset)].text;refreshPreview();return;}
    if(b.dataset.psNote!==undefined){const seq=parse($('ps-sequence').value);if(seq.length<32){seq.push(b.dataset.psNote);$('ps-sequence').value=seq.join(' ');refreshPreview();}return;}
    const action=b.dataset.psAction;
    if(action==='clear'||action==='undo'){let seq=parse($('ps-sequence').value);if(action==='clear')seq=[];else seq.pop();$('ps-sequence').value=seq.join(' ');refreshPreview();return;}
    if(action==='guided'){const g=$('goal'),v=$('ps-duration').value;if(g&&g.value!==v){if(window.guidedRiyaz?.hasAttempt?.()&&!confirm('Change the duration and reset the previous guided session?'))return;g.value=v;window.guidedRiyaz?.reset?.();}window.tab('practice');$('practice').scrollIntoView({block:'start',behavior:'auto'});return;}
    if(action==='mastery'){const p=presets[Number($('ps-routine').value)]||presets[0];open({id:'daily-'+$('ps-routine').value,name:p.name,kind:'Daily note-by-note practice',bpm:45,seq:parse(p.text),help:'Hold each note steadily, then move to the next swara.'},'learn',false);return;}
    if(action==='focus'){const n=$('ps-focus-note').value,reps=normalize($('ps-focus-reps').value,3,10,5);open({id:'focus-'+n,name:'Focus · '+names[n],kind:'Single swara focus',bpm:40,seq:Array(reps).fill(n),help:'Hold the note, release, breathe and repeat.'},'learn',true);return;}
    if(action==='custom'){const cfg=readCustom(),seq=validSeq(cfg.sequence);if(!seq){status('Please enter a valid swara sequence.');return;}const expanded=Array.from({length:cfg.rounds},()=>seq).flat();const id='custom-'+seq.join('_')+'-x'+cfg.rounds;if(open({id,name:'Custom practice',kind:cfg.rounds+' rounds · '+seq.length+' steps each',bpm:cfg.bpm,seq:expanded,help:cfg.mode==='learn'?'Wait for a steady correct note before moving to the next.':'Play the sequence at the selected beat.'},cfg.mode,false)){try{localStorage.setItem(key,JSON.stringify(cfg));}catch{}}}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-practice-open]');
    if(!b)return;
    const name=b.dataset.practiceOpen;
    if(name==='focus-current'){
      if(!$('quest').classList.contains('hidden'))window.bansuriFocus?.open?.('quest');
      else if(!$('practice').classList.contains('hidden'))window.bansuriFocus?.open?.('guided');
      else go('focus');
    }else go(name);
  });
  window.addEventListener('bansuri-page-changed',e=>{const name=e.detail.name;const bar=$('practice-modebar');if(bar)bar.hidden=!['practice','quest'].includes(name);});
  refreshPreview();show('practice',false);
  window.bansuriPracticeStudio={go,parseSequence:validSeq};
})();
