// Prüfstand Ton & Ansagen: Ansagen im Spiel 0–180 und „You require“, keine veralteten/überlappenden Ansagen
// (schnelle Pfeile, Zurück), Entsperren nach Berührung, Caller-Studio (Bausteine, Ersatz durch George, Aufnahme, Speicherfehler).
// Mitgelesen wird, was der Caller abspielt (Caller.thorsten.played).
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

// Hinweis: Auf einem ausgelasteten Rechner laufen Timer im Spiel stark verzögert – daher wird auf Zustände gewartet statt auf feste Zeiten.
let state=null;// Profil aus der ersten Einrichtung wiederverwenden (Einrichtung ist langsam)
async function page(browser){
  const ctx=await browser.newContext({viewport:{width:420,height:860},...(state?{storageState:state}:{})});
  await ctx.addInitScript(()=>{localStorage.setItem('180.settings',JSON.stringify({voice:true,sfx:true,mini:true}));localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.errs=errs;
  p.setDefaultTimeout(120000);await p.goto(URL,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.Caller&&window.ShotClock,null,{timeout:120000});
  if(await p.locator('#eName').count()){await p.fill('#eName','Anna');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me(),null,{timeout:10000})}
  await p.waitForTimeout(200);if(!state)state=await ctx.storageState();p.ctx=ctx;return p}
const until=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:30000,polling:50}).then(()=>true,()=>false);
// wartet, bis ein Timer mit ms Verzögerung (ab jetzt) gelaufen wäre
const after=(p,ms)=>p.evaluate(ms=>new Promise(r=>setTimeout(r,ms)),ms);
const log=p=>p.evaluate(()=>Caller.thorsten.played.map(x=>x.key));
const leer=p=>p.evaluate(()=>{hush();Caller.thorsten.played.length=0});
const kommt=async(p,n=1)=>{await until(p,n=>Caller.thorsten.played.length>=n,n);await after(p,300);return log(p)};
const start=async(p,o={start:501})=>{await p.evaluate(o=>{startGame('x01',{start:o.start,out:2,legs:1,bo:0},[{kind:'human',name:'Anna'},{kind:'human',name:'Ben'}])},o);await kommt(p);await leer(p)};

(async()=>{
const browser=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=user-gesture-required']});
try{
/* ---------- Bausteine 0–180, „du brauchst“ 2–170 ---------- */
{const p=await page(browser);
  const r=await p.evaluate(()=>{const o={};for(let n=0;n<=180;n++)o[n]=Caller.parts(n);return{o,label:Object.keys(Caller.LABEL),need:Caller.NEED,bad:[-1,181,1.5,NaN].map(n=>Caller.parts(n))}});
  const bad=[],missing=new Set();
  for(let n=0;n<=180;n++){const ids=r.o[n];if(!ids){bad.push(n);continue}ids.forEach(i=>{if(!r.label.includes(i))missing.add(i)});if(ids.map(WORD).join('')!==deWord(n))bad.push([n,ids.join('+')])}
  ok(!bad.length,'Bausteine ergeben für 0–180 das richtige Zahlwort',bad.slice(0,8));
  ok(!missing.size,'alle Bausteine stehen in der Clip-Liste des Studios',[...missing]);
  const needIds=new Set(Object.values(r.o).flat());ok([...needIds].filter(i=>i!=='noscore'&&i!=='s180').every(i=>r.need.includes(i)),'alle Zahl-Bausteine sind Pflicht-Clips');
  ok(r.bad.every(x=>x===null),'ungültige Zahlen ergeben keine Bausteine');
  await p.mouse.click(5,5);   // Ton entsperren
  /* Ansagen im Spiel */
  await start(p);
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:20,m:3},'cam')});
  let L=await kommt(p);ok(L.join()==='s180','180 wird angesagt, die einzelnen Pfeile bleiben still',L);
  await leer(p);await p.evaluate(()=>{callScore(141);say('Ben, du brauchst 121',undefined,undefined,true)});L=await kommt(p,2);
  ok(L.join()==='s141,n121','Anschluss-Ansage wird angehängt und bricht die Punktzahl nicht ab',L);
  // No score
  await leer(p);await p.evaluate(()=>{next();for(let i=0;i<3;i++)throwDart({n:0,m:0},'cam')});L=await kommt(p);ok(L.at(-1)==='noscore','0 Punkte → No score',L);
  // Du brauchst
  await start(p,{start:301});
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:20,m:3},'cam');next()});await after(p,600);
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:1,m:1},'cam');next()});
  await until(p,()=>Caller.thorsten.played.some(x=>x.key==='n121'));L=await log(p);ok(L.at(-1)==='n121','Anna braucht 121: You require 121',L);
  // Zurück direkt nach dem Wechsel: keine veraltete Ansage
  await start(p,{start:201});
  await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:1,m:1},'cam');next();undo();Caller.thorsten.played.length=0});await after(p,900);
  L=await log(p);ok(!L.length&&await p.evaluate(()=>!Caller.thorsten.busy()),'nach Zurück keine veraltete Ansage, die laufende bricht ab',L);
  // Satz-Ansage bei Zurück ebenfalls verworfen
  const satz=await p.evaluate(()=>{const alt=sayLater,g0=G,da=[];sayLater=(t,ms,q)=>da.push([t,ms,q]);
    try{startGame('x01',{start:301,out:2,legs:1,sets:2},[{kind:'g',name:'Ada'},{kind:'g',name:'Bo'}]);const q=G.ps[0];q.rem=40;G.turn=[{n:20,m:2}];next();return da}finally{sayLater=alt;G=g0}});
  ok(satz.some(([t,ms,q])=>/^Satz für Ada/.test(t)&&ms>0&&q===true),'Satz-Ansage läuft über sayLater (verwerfbar)',satz);
  // Ton aus
  await leer(p);await p.evaluate(()=>{SET.voice=false;callScore(100);SET.voice=true});await after(p,500);ok(!(await log(p)).length,'Ton aus → keine Ansage');
  // Lautstärke
  const vol=await p.evaluate(async()=>{const c=AudioContext.prototype.createGain,l=[];AudioContext.prototype.createGain=function(){const g=c.call(this);l.push(g);return g};SET.vol=.4;hush();Caller.thorsten.played.length=0;callScore(60);const t=Date.now();while(!Caller.thorsten.played.length&&Date.now()-t<9000)await new Promise(r=>setTimeout(r,50));SET.vol=1;AudioContext.prototype.createGain=c;return l.map(g=>g.gain.value)});
  ok(vol.some(v=>Math.abs(v-.4)<.001),'Lautstärke wirkt auf die Ansage',vol);
  // Einstellungen: keine Gerätestimme mehr
  await p.evaluate(()=>{closeModal&&closeModal();settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});
  ok(!await p.locator('[data-act=voicePick]').count()&&!/Ersatzstimme|Computerstimme|Systemstimme/.test(await p.locator('#modal').innerText()),'Einstellungen ohne Gerätestimme');
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}

/* ---------- Entsperren nach Berührung (iPhone-Verhalten) ---------- */
{const p=await page(browser);
  const st=await p.evaluate(()=>{AC=null;sfx('hit');return AC&&AC.state});
  await p.mouse.click(200,400);await until(p,()=>AC&&AC.state==='running');
  const st2=await p.evaluate(()=>AC.state);
  ok(st2==='running','AudioContext läuft nach der ersten Berührung',{vorher:st,nachher:st2});
  await p.ctx.close()}

/* ---------- Caller-Studio: eigene Clips ---------- */
{const p=await page(browser);
  await p.evaluate(async()=>{await Caller.ready;
    // jeder Clip bekommt eine eigene Länge, damit man ihn beim Abspielen wiedererkennt
    window.__ids=[...Caller.NEED,'match','set'];window.__ids.forEach((id,i)=>{const d=new Float32Array(800+i*8);for(let k=0;k<d.length;k++)d[k]=.3*Math.sin(k/5);Caller.clips[id]={sr:8000,data:d}});
    window.__played=[];window.__stopped=0;
    const st=AudioBufferSourceNode.prototype.start,sp=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(...a){const id=window.__ids[(this.buffer.length-800)/8];if(id&&this.buffer.sampleRate===8000)window.__played.push(id);return st.apply(this,a)};
    AudioBufferSourceNode.prototype.stop=function(...a){window.__stopped++;return sp.apply(this,a)};
    SET.own=true;SET.voice=true});
  await p.mouse.click(5,5);await p.evaluate(()=>startGame('x01',{start:301,out:2,legs:1,bo:0},[{kind:'human',name:'Anna'},{kind:'human',name:'Ben'}]));await after(p,300);await leer(p);
  const run=fn=>p.evaluate(fn);
  let r=await run(()=>{window.__played.length=0;Caller.thorsten.played.length=0;callScore(141);return[window.__played.slice(),Caller.thorsten.played.map(x=>x.key)]});
  ok(r[0].join()==='hundert,ein,und,t40'&&!r[1].length,'eigene Stimme: 141 = hundert·ein·und·vierzig, George bleibt still',r);
  r=await run(()=>{window.__played.length=0;callScore(0);callScore(180);return window.__played.slice()});
  ok(r.join()==='noscore,s180','eigene Stimme: No score und 180',r);
  r=await run(()=>{window.__played.length=0;Caller.thorsten.played.length=0;throwDart({n:20,m:3},'cam');return[window.__played.length,Caller.thorsten.played.length]});
  ok(r[0]===0&&r[1]===0,'eigene Stimme: einzelne Pfeile bleiben still',r);
  r=await run(()=>{window.__played.length=0;callScore(60);say('Anna, du brauchst 121',undefined,undefined,true);return window.__played.slice()});
  ok(r.join()==='t60,require,hundert,ein,und,t20','„du brauchst 121“ wird hinten angestellt',r);
  r=await run(()=>{window.__stopped=0;hush();return window.__stopped});ok(r>=1,'Zurück/hush stoppt laufende Clips',r);
  await leer(p);r=await run(()=>{delete Caller.clips.t40;window.__played.length=0;callScore(141);say('Anna, du brauchst 121',undefined,undefined,true);return window.__played.slice()});let g=await kommt(p);await after(p,2500);
  ok(!r.length&&g.join()==='s141','fehlende Aufnahme → George ruft die Zahl',[r,g]);r=await run(()=>window.__played.slice());ok(r.join()==='require,hundert,ein,und,t20','danach folgt die eigene Aufnahme in der richtigen Reihenfolge',r);
  await leer(p);await run(()=>say('Zeit'));g=await kommt(p);ok(g.join()==='zeit','Ansagen ohne Aufnahme (z. B. „Zeit“) ruft George',g);
  // Fehlt nur die 180, ruft George sie ganz aus, erst dann folgt die eigene Aufnahme
  {const z=await run(async()=>{hush();await new Promise(r=>setTimeout(r,200));Caller.thorsten.played.length=0;const alt=Caller.clips.s180,l=[],st=AudioBufferSourceNode.prototype.start;delete Caller.clips.s180;
    AudioBufferSourceNode.prototype.start=function(t){if(this.buffer.sampleRate===8000)l.push(t);return st.apply(this,arguments)};
    callScore(180);const t0=Date.now();while(!Caller.thorsten.played.length&&Date.now()-t0<9000)await new Promise(r=>setTimeout(r,30));
    await new Promise(r=>setTimeout(r,300));say('Anna, du brauchst 121',undefined,undefined,true);await new Promise(r=>setTimeout(r,300));AudioBufferSourceNode.prototype.start=st;Caller.clips.s180=alt;
    const q=Caller.thorsten.played[0];return[q?.key,q&&q.end-q.start,l.length&&q?l[0]-q.end:null]});
   ok(z[0]==='s180'&&z[1]>4.5&&z[2]>=0&&z[2]<.3,'fehlende 180: George ruft sie ganz aus, dann „du brauchst 121“',z)}
  // Eigene Punktzahl löst eine noch ladende Ansage von George ab
  await leer(p);r=await run(async()=>{window.__played.length=0;callScore(141);callScore(60);await new Promise(r=>setTimeout(r,1200));return[window.__played.slice(),Caller.thorsten.played.map(x=>x.key)]});ok(r[0].join()==='t60'&&!r[1].length,'die neue Punktzahl löst George ab',r);
  r=await run(()=>{const v=Caller.numIds;Caller.clips.x100={sr:8000,data:new Float32Array(800)};return[v(100),v(141),v(0),v(180)]});
  ok(JSON.stringify(r)===JSON.stringify([['x100'],null,['noscore'],['s180']]),'numIds: ganze Zahl bevorzugt, fehlende Bausteine → null',r);
  // Trimmen/Normalisieren
  r=await run(()=>{const sr=8000,x=new Float32Array(sr);for(let i=2000;i<5000;i++)x[i]=.05*Math.sin(i/4);const y=Caller.trim(x,sr);let pk=0,e=0;for(const v of y){pk=Math.max(pk,Math.abs(v));e+=v*v}
    return{len:y.length,pk,rms:Math.sqrt(e/y.length),silent:Caller.trim(new Float32Array(sr),sr)}});
  ok(r.len<3800&&r.len>2900&&r.pk<=.951&&r.rms>.12&&r.silent===null,'Stille abgeschnitten, Lautstärke angeglichen, Stille → null',r);
  ok(!p.errs.length,'keine Skriptfehler',p.errs);await p.ctx.close()}

/* ---------- Aufnahme mit (Fake-)Mikrofon, Speicherfehler ---------- */
{const p=await page(browser);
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
