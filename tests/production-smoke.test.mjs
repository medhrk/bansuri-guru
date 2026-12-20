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
 assert.match(sw,/bansuri-guru-beginner-journey-v32/);
 assert.match(sw,/\.\/beginner\.js/);
 assert.match(sw,/\.\/beginner\.css/);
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
