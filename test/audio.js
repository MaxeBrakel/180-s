// Prüfstand Ton & Ansagen: Stimmenwahl, Ansagetexte 0–180 und „du brauchst“, keine veralteten/überlappenden Ansagen
// (schnelle Pfeile, Zurück), Entsperren nach Berührung, Caller-Studio (Bausteine, Ersatz durch Computerstimme, Aufnahme, Speicherfehler).
// speechSynthesis wird durch eine Attrappe ersetzt, die jede Ansage mitschreibt.
// Aufruf: python3 -m http.server 8111 (im Projektordner) und dann: node test/audio.js [http://localhost:8111/]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8111/';
let fails=0,passes=0;
const ok=(c,m,extra)=>{if(c){passes++;console.log('OK  '+m)}else{fails++;console.log('XX  '+m+(extra!==undefined?'  → '+JSON.stringify(extra):''))}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// Unabhängige Referenz: deutsche Zahlwörter
const ONES=['','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const TENS=['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
function deWord(n){if(n===0)return'noscore';if(n===180)return'hundertachtzig';let s=n>=100?'hundert':'';const r=n%100;
  if(r===0)return s;if(r<20)return s+ONES[r];const u=r%10,t=TENS[Math.floor(r/10)];return s+(u?(u===1?'ein':ONES[u])+'und':'')+t}
const WORD=id=>id==='noscore'?'noscore':id==='s180'?'hundertachtzig':id==='hundert'?'hundert':id==='ein'?'ein':id==='und'?'und':id[0]==='n'?ONES[+id.slice(1)]:id[0]==='t'?TENS[+id.slice(1)/10]:'?'+id;

// Attrappe für die Sprachausgabe; Stimmen kommen wie in Chrome erst verzögert (voiceschanged)
function stub(voices){
  const log=[],L=[];let q=[],cur=null,timer=null;const T=window.__tts={log,cancels:0,maxQ:0,get queue(){return q.length}};
  class U{constructor(t){this.text=t;this.lang='';this.voice=null;this.rate=1;this.pitch=1;this.volume=1}}
  let vs=[];setTimeout(()=>{vs=voices;L.forEach(f=>f());ss.onvoiceschanged&&ss.onvoiceschanged()},60);
  const end=()=>{const c=cur;cur=null;ss.speaking=false;c&&c.onend&&c.onend({});pump()};
  function pump(){if(cur||!q.length)return;cur=q.shift();ss.speaking=true;const c=cur;
    log.push({text:c.text,voice:c.voice&&c.voice.name,lang:c.lang,vol:c.volume,t:performance.now()});
    if(c.voice&&c.voice.fail)timer=setTimeout(()=>{if(cur!==c)return;cur=null;ss.speaking=false;c.onerror&&c.onerror({error:'network'});pump()},5);
    else timer=setTimeout(end,40*c.text.length+20)}
  const ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>vs,
    speak(u){q.push(u);T.maxQ=Math.max(T.maxQ,q.length+(cur?1:0));pump()},
    cancel(){T.cancels++;clearTimeout(timer);const all=[cur,...q].filter(Boolean);q=[];cur=null;ss.speaking=false;all.forEach(u=>u.onerror&&u.onerror({error:'interrupted'}))},
    resume(){},pause(){},addEventListener(t,f){if(t==='voiceschanged')L.push(f)}};
  Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true,writable:true});
}
const V=(name,lang,o={})=>({name,lang,voiceURI:name,localService:!!o.local,default:false,fail:!!o.fail});
const VOICES=[V('Samantha','en-US',{local:1}),V('Anna','de-DE',{local:1}),V('Grandpa (Deutsch (Deutschland))','de-DE',{local:1}),
  V('Google Deutsch','de-DE'),V('Microsoft Katja Online (Natural) - German (Germany)','de-DE'),V('Eddy (Deutsch (Deutschland))','de-DE',{local:1})];

// Hinweis: Auf einem ausgelasteten Rechner laufen Timer im Spiel stark verzögert – daher wird auf Zustände gewartet statt auf feste Zeiten.
let state=null;// Profil aus der ersten Einrichtung wiederverwenden (Einrichtung ist langsam)
async function page(browser,voices){
  const ctx=await browser.newContext({viewport:{width:420,height:860},...(state?{storageState:state}:{})});
  await ctx.addInitScript(()=>{localStorage.setItem('180.settings',JSON.stringify({voice:true,sfx:true,mini:true,cv:'system'}));localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  await ctx.addInitScript(stub,voices);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.errs=errs;
  p.setDefaultTimeout(120000);await p.goto(URL,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.Caller&&window.ShotClock,null,{timeout:120000});
  if(await p.locator('#eName').count()){await p.fill('#eName','Anna');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me(),null,{timeout:10000})}
  await p.waitForTimeout(200);if(!state)state=await ctx.storageState();p.ctx=ctx;return p}
const until=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:30000,polling:50}).then(()=>true,()=>false);
// wartet, bis ein Timer mit ms Verzögerung (ab jetzt) gelaufen wäre
const after=(p,ms)=>p.evaluate(ms=>new Promise(r=>setTimeout(r,ms)),ms);
const log=p=>p.evaluate(()=>window.__tts.log.map(x=>x.text));
const start=(p,o={start:501})=>p.evaluate(o=>{startGame('x01',{start:o.start,out:2,legs:1,bo:0},[{kind:'human',name:'Anna'},{kind:'human',name:'Ben'}]);window.__tts.log.length=0},o);

(async()=>{
const browser=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=user-gesture-required']});
try{
/* ---------- Bausteine 0–180, „du brauchst“ 2–170 ---------- */
{const p=await page(browser,VOICES);
  const r=await p.evaluate(()=>{const o={};for(let n=0;n<=180;n++)o[n]=Caller.parts(n);return{o,label:Object.keys(Caller.LABEL),need:Caller.NEED,bad:[-1,181,1.5,NaN].map(n=>Caller.parts(n))}});
  const bad=[],missing=new Set();
  for(let n=0;n<=180;n++){const ids=r.o[n];if(!ids){bad.push(n);continue}ids.forEach(i=>{if(!r.label.includes(i))missing.add(i)});if(ids.map(WORD).join('')!==deWord(n))bad.push([n,ids.join('+')])}
  ok(!bad.length,'Bausteine ergeben für 0–180 das richtige Zahlwort',bad.slice(0,8));
  ok(!missing.size,'alle Bausteine stehen in der Clip-Liste des Studios',[...missing]);
  const needIds=new Set(Object.values(r.o).flat());ok([...needIds].filter(i=>i!=='noscore'&&i!=='s180').every(i=>r.need.includes(i)),'alle Zahl-Bausteine sind Pflicht-Clips');
  ok(r.bad.every(x=>x===null),'ungültige Zahlen ergeben keine Bausteine');
  /* Stimmenwahl */
  const v=await p.evaluate(()=>voiceDe&&voiceDe.name);ok(/Katja.*Natural/.test(v),'natürliche deutsche Stimme bevorzugt',v);
  /* Ansagetexte im Spiel */
  await start(p);
  await p.evaluate(()=>{throwDart({n:20,m:3},'cam');throwDart({n:20,m:3},'cam');throwDart({n:20,m:3},'cam')});
  let L=await log(p);ok(L.at(-1)==='Hundert-achtzig!','180 wird als „Hundert-achtzig!“ angesagt',L);
  const lastU=await p.evaluate(()=>window.__tts.log.at(-1));ok(lastU.lang==='de-DE'&&/Katja/.test(lastU.voice),'Ansage mit de-DE und gewählter Stimme',lastU);
  ok(await p.evaluate(()=>window.__tts.maxQ<=2),'schnelle Kamera-Pfeile stauen keine Ansagen');
  const c=await p.evaluate(()=>{window.__tts.log.length=0;callScore(141);const c0=window.__tts.cancels;say('Ben',undefined,undefined,true);return[c0,window.__tts.cancels,window.__tts.queue]});
  ok(c[0]===c[1]&&c[2]===1,'Anschluss-Ansage wird angehängt und bricht die Punktzahl nicht ab',c);
  await p.evaluate(()=>{speechSynthesis.cancel();window.__tts.log.length=0;next()});
  await until(p,()=>window.__tts.log.length>=1);L=await log(p);
  ok(L[0]==='Ben','nach „Weiter“ wird der nächste Spieler angesagt',L);
  // No score
  await p.evaluate(()=>{window.__tts.log.length=0;for(let i=0;i<3;i++)throwDart({n:0,m:0},'cam')});
  L=await log(p);ok(L.at(-1)==='No score','0 Punkte → „No score“ (nicht „null“)',L);
  // du brauchst
  await start(p,{start:301});
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:20,m:3},'cam');next()});await after(p,600);
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:1,m:1},'cam');window.__tts.log.length=0;next()});
  await until(p,()=>window.__tts.log.some(x=>/brauchst/.test(x.text)));L=await log(p);ok(L.includes('Anna, du brauchst 121'),'„Anna, du brauchst 121“',L);
  // Zurück direkt nach dem Wechsel: keine veraltete Ansage
  await start(p,{start:301});
  const t=await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:20,m:1},'cam');next();undo();return performance.now()});
  await after(p,700);
  const late=await p.evaluate(t=>window.__tts.log.filter(x=>x.t>t).map(x=>x.text),t);
  ok(!late.length,'nach Zurück keine veraltete Ansage („Ben“)',late);
  ok(await p.evaluate(()=>!speechSynthesis.speaking),'Zurück bricht laufende Ansage ab');
  // Satz-Ansage bei Zurück ebenfalls verworfen
  const satz=await p.evaluate(()=>{const alt=sayLater,g0=G,da=[];sayLater=(t,ms,q)=>da.push([t,ms,q]);
    try{startGame('x01',{start:301,out:2,legs:1,sets:2},[{kind:'g',name:'Ada'},{kind:'g',name:'Bo'}]);const q=G.ps[0];q.rem=40;G.turn=[{n:20,m:2}];next();return da}finally{sayLater=alt;G=g0}});
  ok(satz.some(([t,ms,q])=>/^Satz für Ada/.test(t)&&ms>0&&q===true),'Satz-Ansage läuft über sayLater (verwerfbar)',satz);
  // Ton aus
  await p.evaluate(()=>{SET.voice=false;window.__tts.log.length=0;callScore(100);SET.voice=true});ok(!(await log(p)).length,'Ton aus → keine Ansage');
  // Lautstärke
  await p.evaluate(()=>{SET.vol=.4;say('Test');SET.vol=1});ok(await p.evaluate(()=>window.__tts.log.at(-1).vol===.4),'Lautstärke wirkt auf die Ansage');
  // Einstellungen: Stimme wechseln
  await p.evaluate(()=>{closeModal&&closeModal();settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});
  ok(await p.locator('[data-act=voicePick]').count()===1,'Einstellungen zeigen Stimmenwahl');
  await p.click('[data-act=voicePick]');const v2=await p.evaluate(()=>[SET.vname,voiceDe&&voiceDe.name]);
  ok(v2[0]&&v2[0]===v2[1],'Stimme wechseln wählt eine feste Stimme',v2);
  for(let i=0;i<10&&await p.evaluate(()=>!!SET.vname);i++)await p.click('[data-act=voicePick]');
  ok(await p.evaluate(()=>!SET.vname&&/Katja/.test(voiceDe.name)),'Durchschalten führt zurück zu Automatisch');
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}

/* ---------- Keine deutsche Stimme / Online-Stimme fällt aus ---------- */
{const p=await page(browser,[V('Samantha','en-US',{local:1})]);
  await p.evaluate(()=>{window.__tts.log.length=0;say('Game on')});const u=await p.evaluate(()=>window.__tts.log.at(-1));
  ok(u&&u.lang==='de-DE'&&!u.voice,'ohne deutsche Stimme: Standardstimme mit lang de-DE',u);
  await p.evaluate(()=>{settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});ok(/Keine deutsche Stimme/.test(await p.locator('#modal').innerText()),'Hinweis „Keine deutsche Stimme“ in den Einstellungen');
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}
{const p=await page(browser,[V('Google Deutsch','de-DE',{fail:1}),V('Anna','de-DE',{local:1})]);
  ok(await p.evaluate(()=>voiceDe.name)==='Google Deutsch','Google-Stimme zuerst gewählt');
  await p.evaluate(()=>{window.__tts.log.length=0;say('Hundert-achtzig!')});await until(p,()=>window.__tts.log.length>=2);
  const L=await p.evaluate(()=>window.__tts.log.map(x=>x.voice+':'+x.text));
  ok(L[1]==='Anna:Hundert-achtzig!'&&(await p.evaluate(()=>voiceDe.name))==='Anna','Online-Stimme fällt aus → Wiederholung mit lokaler Stimme',L);
  await p.ctx.close()}

/* ---------- Entsperren nach Berührung (iPhone-Verhalten) ---------- */
{const p=await page(browser,VOICES);
  const st=await p.evaluate(()=>{AC=null;sfx('hit');return AC&&AC.state});
  await p.mouse.click(200,400);await until(p,()=>AC&&AC.state==='running');
  const st2=await p.evaluate(()=>AC.state);
  ok(st2==='running','AudioContext läuft nach der ersten Berührung',{vorher:st,nachher:st2});
  ok(await p.evaluate(()=>window.__tts.log.some(x=>x.text===' '&&x.vol===0)),'Sprachausgabe beim ersten Tippen leise angestoßen');
  await p.ctx.close()}

/* ---------- Caller-Studio: eigene Clips ---------- */
{const p=await page(browser,VOICES);
  await p.evaluate(async()=>{await Caller.ready;
    // jeder Clip bekommt eine eigene Länge, damit man ihn beim Abspielen wiedererkennt
    window.__ids=[...Caller.NEED,'match','set'];window.__ids.forEach((id,i)=>{const d=new Float32Array(800+i*8);for(let k=0;k<d.length;k++)d[k]=.3*Math.sin(k/5);Caller.clips[id]={sr:8000,data:d}});
    window.__played=[];window.__stopped=0;
    const st=AudioBufferSourceNode.prototype.start,sp=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(...a){const id=window.__ids[(this.buffer.length-800)/8];if(id&&this.buffer.sampleRate===8000)window.__played.push(id);return st.apply(this,a)};
    AudioBufferSourceNode.prototype.stop=function(...a){window.__stopped++;return sp.apply(this,a)};
    SET.own=true;SET.voice=true});
  await start(p,{start:301});
  const run=fn=>p.evaluate(fn);
  let r=await run(()=>{window.__played.length=0;window.__tts.log.length=0;callScore(141);return[window.__played.slice(),window.__tts.log.map(x=>x.text)]});
  ok(r[0].join()==='hundert,ein,und,t40'&&!r[1].length,'eigene Stimme: 141 = hundert·ein·und·vierzig, keine Computerstimme',r);
  r=await run(()=>{window.__played.length=0;callScore(0);callScore(180);return window.__played.slice()});
  ok(r.join()==='noscore,s180','eigene Stimme: No score und 180',r);
  r=await run(()=>{window.__played.length=0;window.__tts.log.length=0;throwDart({n:20,m:3},'cam');return[window.__played.length,window.__tts.log.length]});
  ok(r[0]===0&&r[1]===0,'eigene Stimme: einzelne Pfeile bleiben still',r);
  r=await run(()=>{window.__played.length=0;callScore(60);say('Anna, du brauchst 121',undefined,undefined,true);return window.__played.slice()});
  ok(r.join()==='t60,require,hundert,ein,und,t20','„du brauchst 121“ wird hinten angestellt',r);
  r=await run(()=>{window.__stopped=0;hush();return window.__stopped});ok(r>=1,'Zurück/hush stoppt laufende Clips',r);
  r=await run(()=>{delete Caller.clips.t40;window.__played.length=0;window.__tts.log.length=0;callScore(141);return[window.__played.slice(),window.__tts.log.map(x=>x.text)]});
  ok(!r[0].length&&r[1][0]==='141','fehlender Clip → Computerstimme statt Stille',r);
  r=await run(()=>{window.__tts.log.length=0;say('Zeit');return window.__tts.log.map(x=>x.text)});
  ok(r[0]==='Zeit','Ansagen ohne Clip (z. B. „Zeit“) spricht die Computerstimme',r);
  r=await run(()=>{const v=Caller.numIds;Caller.clips.x100={sr:8000,data:new Float32Array(800)};return[v(100),v(141),v(0),v(180)]});
  ok(JSON.stringify(r)===JSON.stringify([['x100'],null,['noscore'],['s180']]),'numIds: ganze Zahl bevorzugt, fehlende Bausteine → null',r);
  // Trimmen/Normalisieren
  r=await run(()=>{const sr=8000,x=new Float32Array(sr);for(let i=2000;i<5000;i++)x[i]=.05*Math.sin(i/4);const y=Caller.trim(x,sr);let pk=0,e=0;for(const v of y){pk=Math.max(pk,Math.abs(v));e+=v*v}
    return{len:y.length,pk,rms:Math.sqrt(e/y.length),silent:Caller.trim(new Float32Array(sr),sr)}});
  ok(r.len<3800&&r.len>2900&&r.pk<=.951&&r.rms>.12&&r.silent===null,'Stille abgeschnitten, Lautstärke angeglichen, Stille → null',r);
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}

/* ---------- Aufnahme mit (Fake-)Mikrofon, Speicherfehler ---------- */
{const p=await page(browser,VOICES);
  await p.evaluate(async()=>{await Caller.ready;ACT.callerStudio()});await p.waitForTimeout(300);
  await p.click('[data-act=cRec][data-id=n1]');await p.waitForTimeout(1200);await p.click('[data-act=cRec][data-id=n1]');
  await p.waitForFunction(()=>!!Caller.clips.n1,null,{timeout:5000}).catch(()=>{});
  ok(await p.evaluate(()=>!!Caller.clips.n1),'Aufnahme mit Mikrofon wird gespeichert');
  const stored=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('180-caller',1);q.onsuccess=()=>{const g=q.result.transaction('clips').objectStore('clips').get('n1');g.onsuccess=()=>r(!!g.result)}}));
  ok(stored,'Aufnahme liegt in IndexedDB');
  // Speicher voll: Transaktion bricht ab (ohne onerror), sobald put fertig ist, nicht per Zeitgeber – darf nicht hängen bleiben
  await p.evaluate(()=>{window.__toasts=[];const t0=toast;window.toast=function(m,...a){window.__toasts.push(String(m));return t0.call(this,m,...a)};const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(v,k){const t=this.transaction;const r=put.call(this,v,k);r.addEventListener('success',()=>t.abort());return r}});
  await p.click('[data-act=cRec][data-id=n2]');await p.waitForTimeout(1000);await p.click('[data-act=cRec][data-id=n2]');await until(p,()=>window.__toasts.some(m=>/Neuladen/.test(m)));
  const tt=await p.evaluate(()=>window.__toasts.join(' | '));
  ok(/nur bis zum Neuladen/.test(tt),'Speicherfehler wird gemeldet',tt);
  ok(await until(p,()=>document.querySelector('[data-act=cRec][data-id=n2]')?.innerText.trim()==='Neu'),'Studio hängt nach Speicherfehler nicht');
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}
}catch(e){fails++;console.log('XX  Abbruch: '+(e.stack||e))}
await browser.close();
console.log(`\n${passes} ok, ${fails} fehlgeschlagen`);process.exit(fails?1:0)})();
