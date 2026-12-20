import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("public Firebase config loads from a single published file",()=>{
 const win={};runInNewContext(read("firebase-config.js"),{window:win});
 const config=win.BANSURI_FIREBASE_CONFIG;
 for(const key of ["apiKey","projectId","authDomain","appId"])assert.ok(config[key]);
 assert.equal(config.projectId,"bansuri-guru");
 assert.equal(config.client_secret,undefined);
 assert.equal(config.private_key,undefined);
});
test("Firebase config loads before the auth module and avoids inline duplicates",()=>{
 const html=read("index.html");
 assert.ok(html.indexOf('src="./firebase-config.js"')<html.indexOf('src="./cloud.js"'));
 assert.match(html,/const PUBLIC_FIREBASE_CONFIG=window\.BANSURI_FIREBASE_CONFIG/);
 assert.doesNotMatch(html,/const PUBLIC_FIREBASE_CONFIG=\{/);
});
test("first-time login uses deployed config instead of requiring browser storage",()=>{
 const html=read("index.html");
 assert.match(html,/function firebaseConfig\(/);
 assert.match(html,/const cfg=firebaseConfig\(\)/);
 assert.match(html,/auth\/unauthorized-domain/);
 assert.match(html,/auth\/popup-blocked/);
});
test("user-authored lesson labels are rendered as text instead of HTML",()=>{
 const js=read("sur-quest.js");
 const start=js.indexOf("function drawList()");
 const end=js.indexOf("const hints=",start);
 assert.ok(start>=0&&end>start);
 const segment=js.slice(start,end);
 assert.match(segment,/textContent=String\(x\.name/);
 assert.match(segment,/textContent=String\(x\.kind/);
 assert.doesNotMatch(segment,/innerHTML/);
});
test("service worker precaches the deployed Firebase config",()=>{
 const sw=read("sw.js");
 assert.match(sw,/bansuri-guru-practice-studio-v33/);
 assert.match(sw,/\.\/beginner\.js/);
 assert.match(sw,/\.\/beginner\.css/);
 assert.match(sw,/\.\/practice-studio\.js/);
 assert.match(sw,/\.\/android-focus\.js/);
 assert.match(sw,/\.\/firebase-config\.js/);
});
test("secure Firestore policy has user-bound backup and deny-by-default fallback",()=>{
 const rules=read("firestore.rules");
 assert.match(rules,/request\.auth\.uid == userId/);
 assert.match(rules,/allow read, write: if false/);
});


test("beginner course requires steady microphone evidence and preserves progress",()=>{
 let html="",clicks,exercise,nav,inserted;
 const handlers={},storage=new Map();
 const result={insertAdjacentElement(_,element){inserted=element}};
 const root={set innerHTML(v){html=v},get innerHTML(){return html},querySelector(selector){return selector==="#bj-single"?{value:"G"}:null},scrollIntoView(){},classList:{contains(){return false}},addEventListener(type,fn){if(type==="click")clicks=fn}};
 const window={surQuest:{openExercise(item){exercise=item;return true}},tab(name){nav=name;handlers["bansuri-page-changed"]?.({detail:{name}})},addEventListener(type,fn){handlers[type]=fn}};
 const document={getElementById:id=>({home:root,activeSa:{value:440},today:{textContent:"12"},sqResult:result,quest:{scrollIntoView(){}}})[id],createElement:()=>({})};
 const localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
 const run=()=>runInNewContext(read("beginner.js"),{document,window,localStorage,setTimeout,clearTimeout});
 const click=dataset=>clicks({target:{closest(){return {dataset}}}});
 run();assert.match(html,/0 of 8 lessons complete/);assert.match(html,/Today: 12 min/);
 click({bj:"continue"});assert.match(html,/Meet your bansuri/);assert.match(html,/440.0 Hz/);
 click({bj:"complete"});assert.match(html,/Your first clear Sa/);
 click({bj:"launch"});assert.equal(exercise.id,"beginner-sa");assert.equal(nav,"quest");
 handlers["bansuri-quest-finished"]({detail:{lesson:exercise,mode:"learn",microphone:true,evidence:{0:{steady:true},1:{steady:true}},skippedIndices:[]}});
 assert.equal(inserted,undefined);
 handlers["bansuri-quest-finished"]({detail:{lesson:exercise,mode:"learn",microphone:true,evidence:{0:{steady:true},1:{steady:true},2:{steady:true}},skippedIndices:[]}});
 assert.match(html,/2 of 8 lessons complete/);inserted.onclick();assert.match(html,/Move from Sa to Re/);
 click({bj:"back"});click({bj:"single"});assert.equal(exercise.id,"single-G");assert.equal(exercise.seq.length,5);assert.ok(exercise.seq.every(note=>note==="G"));
 run();assert.match(html,/2 of 8 lessons complete/);
});

test("practice studio builds single swara and custom practice with correct mode and saves preferences",()=>{
 const nodes={}; const calls=[];const events={};const storage=new Map();
 const make=(value="")=>({value,textContent:"",disabled:false,hidden:false,scrollIntoView(){},classList:{toggle(){},contains(){return false}},setAttribute(){}});
 for(const id of ["ps-sequence","ps-rounds","ps-tempo","ps-mode","ps-count","ps-launch-custom","ps-status","ps-routine","ps-duration","ps-focus-note","ps-focus-reps","goal","quest","practice","practice-modebar"])nodes[id]=make();
 const root={innerHTML:"",querySelectorAll(){return []},querySelector(){return null},scrollIntoView(){},addEventListener(t,fn){events[t]=fn}};
 nodes.practiceHub=root;nodes.goal.value="30";nodes["ps-routine"].value="2";nodes["ps-focus-note"].value="G";nodes["ps-focus-reps"].value="5";nodes["ps-duration"].value="30";
 const window={tab(name){calls.push(["tab",name])},surQuest:{openExercise(item,mode){calls.push(["exercise",item,mode]);return true}},bansuriFocus:{open(name){calls.push(["focus",name])}},addEventListener(){}};
 const document={getElementById:id=>nodes[id],addEventListener(t,fn){events["document-"+t]=fn}};
 const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const run=()=>runInNewContext(read("practice-studio.js"),{document,window,localStorage,confirm:()=>true});
 const click=dataset=>events.click({target:{closest(){return {dataset}}}});
 run();assert.match(root.innerHTML,/Custom Practice/);
 click({psAction:"mastery"});assert.equal(calls[0][1].seq.join(" "),"M P M P G M P M");assert.equal(calls[0][2],"learn");
 click({psAction:"focus"});let exercise=calls.find(x=>x[0]==="exercise"&&x[1].id==="focus-G");assert.equal(exercise[1].seq.join(" "),"G G G G G");assert.ok(calls.some(x=>x[0]==="focus"&&x[1]==="quest"));
 nodes["ps-sequence"].value="M P";nodes["ps-rounds"].value="3";nodes["ps-tempo"].value="65";nodes["ps-mode"].value="practice";
 click({psAction:"custom"});exercise=calls.filter(x=>x[0]==="exercise").at(-1);assert.equal(exercise[1].seq.join(" "),"M P M P M P");assert.equal(exercise[1].bpm,65);assert.equal(exercise[2],"practice");
 assert.equal(JSON.parse(storage.get("bansuri-custom-practice-v1")).sequence,"M P");
 const before=calls.length;nodes["ps-sequence"].value="INVALID";click({psAction:"custom"});assert.equal(calls.length,before);
 assert.equal(window.bansuriPracticeStudio.parseSequence("— —"),null);
 assert.equal(window.bansuriPracticeStudio.parseSequence("S R G").join(" "),"S R G");
 run();assert.equal(nodes["ps-sequence"].value,"M P");
});
test("focus stays inside the active session so delegated controls still work",()=>{
 const focus=read("android-focus.js"), quest=read("sur-quest.js"), html=read("index.html");
 assert.match(focus,/source\(mode\)\.appendChild\(overlay\)/);
 assert.doesNotMatch(focus,/document\.body\.appendChild\(overlay\)/);
 assert.match(focus,/anchor\.parentNode\.replaceChild\(node,anchor\)/);
 assert.doesNotMatch(focus,/closest\('#sqStart,#start'\)/);
 assert.match(quest,/if\(st\.mode==="learn"&&!st\.stream\)/);
 assert.match(quest,/if\(!await ensureMic\(\)\)return/);
 assert.match(html,/id="practiceHub"/);
 assert.match(html,/data-practice-open="focus-current"/);
 assert.match(html,/const tolerance=prefix==='sq'\?25:35/);
});
test("pitch detector finds sustained flute-like tones and rejects silence",()=>{
 const src=read("sur-quest.js");const fn=src.slice(src.indexOf("function listenPitch("),src.indexOf("window.bansuriDetectPitch"));
 const detect=runInNewContext(fn+";listenPitch");
 const rate=48000;
 for(const hz of [220,261.63,440,493.88,523.25,659.25,880]){
  const buf=Float32Array.from({length:4096},(_,i)=>.15*Math.sin(2*Math.PI*hz*i/rate)+.04*Math.sin(4*Math.PI*hz*i/rate));
  const result=detect(buf,rate);assert.ok(Math.abs(1200*Math.log2(result/hz))<10,`Expected ${hz}, got ${result}`);
 }
 assert.equal(detect(new Float32Array(4096),rate),0);
});
