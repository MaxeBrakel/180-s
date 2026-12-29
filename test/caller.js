// Fertige Stimmen (js/caller.js): englischer Caller als Standard, richtige Ansage je Spielsituation, keine deutsche Stimme mehr, Ersatz bei fehlender Datei.
// Aufruf: node test/caller.js http://localhost:8099/
const{chromium}=require('playwright'),fs=require('fs');let fails=0;const ok=(c,t,x)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t,c?'':JSON.stringify(x))};
(async()=>{
for(const v of['george']){const d=__dirname+'/../audio/caller/'+v+'/',m=JSON.parse(fs.readFileSync(d+'manifest.json')),f=[...new Set(Object.values(m.clips).flat())];
  ok(f.every(x=>fs.existsSync(d+x)&&fs.statSync(d+x).size>1500),v+': alle '+f.length+' Dateien da',f.filter(x=>!fs.existsSync(d+x)))}
ok(fs.readdirSync(__dirname+'/../audio/caller').join()==='george','nur noch George liegt in der App',fs.readdirSync(__dirname+'/../audio/caller'));
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const seite=async set=>{const c=await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.addInitScript(s=>{if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify(s));localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))},set);
  await p.goto(process.argv[2]);await p.waitForSelector('#eName');await p.fill('#eName','Tom');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me());await p.waitForTimeout(300);return p};
const keys=(p,n,ms=9000)=>p.evaluate(async([n,ms])=>{const t=Date.now();while(Caller.thorsten.played.length<n&&Date.now()-t<ms)await new Promise(r=>setTimeout(r,50));await new Promise(r=>setTimeout(r,250));return Caller.thorsten.played.map(x=>x.key)},[n,ms]);
const leer=p=>p.evaluate(()=>{Caller.thorsten.played.length=0});
// Wer die deutsche Stimme gewählt hatte (cvE: bewusst), bekommt ohne Meldung George
let p=await seite({voice:true,sfx:true,mini:true,cv:'thorsten',cvE:1});
{const z=await p.evaluate(()=>[Caller.thorsten.state.id,Caller.thorsten.on(),SET.cv||'',JSON.parse(localStorage.getItem('180.settings')).cv||'',document.getElementById('toast').innerText.trim()]);ok(z.join()==='george,true,,,','wer Thorsten hatte, bekommt ohne Meldung George',z)}
{const z=await p.evaluate(()=>{ACT.callerPick();const m=document.getElementById('modal'),r=[[...m.querySelectorAll('[data-act=cVoice]')].map(e=>e.dataset.v).join('/'),m.querySelector('[data-act=cVoice].on')?.dataset.v,/Stimme künstlich erzeugt/.test(m.innerText),/thorsten|deutsch|system/i.test(m.innerText)];closeModal();return r});ok(z.join()==='george/own,george,true,false','Auswahl: George und eigene Stimme, mit Hinweis auf die künstliche Stimme',z)}
await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:3,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));
let k=await keys(p,1);ok(k[0]==='start','Spielbeginn: Game on',k);
const sag=async(f,n)=>{await leer(p);await p.evaluate(f);return keys(p,n)};
k=await sag(()=>callScore(60),1);ok(k.join()==='s060','60 wird angesagt',k);
k=await sag(()=>callScore(180),1);ok(k.join()==='s180','180 wird angesagt',k);
k=await sag(()=>callScore(0),1);ok(k.join()==='noscore','keine Punkte: No score',k);
k=await sag(()=>{Caller.thorsten.state.leg=G.leg;callScore(85);say(cur().name+', du brauchst 121',undefined,undefined,true)},2);ok(k.join()==='s085,n121','nach der Punktzahl folgt You require 121',k);
const t=await p.evaluate(()=>Caller.thorsten.played.map(x=>[x.start,x.sp,x.end]));ok(t.length===2&&t[1][0]>=t[0][1]&&t[0][1]<t[0][2],'Sprache liegt nicht über Sprache',t);
ok(t.length===2&&t[1][0]-t[0][1]<.75,'der Rest folgt ohne tote Pause',t);
{const n=await p.evaluate(async()=>{Caller.thorsten.played.length=0;Caller.thorsten.play([{key:'s100'},{key:'n032'}],false);const t0=Date.now();while(Caller.thorsten.played.length<2&&Date.now()-t0<9000)await new Promise(r=>setTimeout(r,30));return Caller.thorsten.played.map(x=>[x.start,x.sp,x.end])});
  ok(n.length===2&&n[1][0]-n[0][1]>=.1&&n[1][0]-n[0][1]<.15&&n[1][0]<n[0][2],'100 und You require 32: 0,12 s nach dem letzten Wort, in den Hall hinein',n)}
{const V=['george'].map(v=>JSON.parse(fs.readFileSync(__dirname+'/../audio/caller/'+v+'/manifest.json')).version),n=+fs.readFileSync(__dirname+'/../js/caller.js','utf8').match(/TH_V='\?v=(\d+)'/)[1];
  ok(V.every(v=>v===n),'Versionsnummer in der App passt zum Paket',[V,n]);
  const l=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/audio\/caller\//.test(u)));ok(l.length>1&&l.some(u=>/manifest/.test(u))&&l.every(u=>u.endsWith('?v='+n)),'jede Ansage und das Manifest werden mit Versionsnummer geladen',l.filter(u=>!u.endsWith('?v='+n)).slice(0,3))}
{const M=JSON.parse(fs.readFileSync(__dirname+'/../audio/caller/george/manifest.json')),f=[...new Set(Object.values(M.clips).flat())].filter(x=>x!=='s180.mp3');
  ok(f.every(x=>M.enden[x]>.2&&M.enden[x]<2.1)&&!M.enden['s180.mp3'],'Ende der Sprache je Datei, keine über 2,1 s',f.filter(x=>!(M.enden[x]>.2&&M.enden[x]<2.1)))}
{const n=await p.evaluate(async()=>{hush();await new Promise(r=>setTimeout(r,150));Caller.thorsten.played.length=0;const a=AC.currentTime;sfx('leg');Caller.thorsten.play([{key:'leg2'}],false);const t0=Date.now();while(!Caller.thorsten.played.length&&Date.now()-t0<9000)await new Promise(r=>setTimeout(r,30));return Caller.thorsten.played[0].start-a});ok(n>=.27,'Game shot wartet die drei Klopfer ab',n)}
// Die 180 ist länger als die anderen Ansagen: der Rest wartet, die nächste Punktzahl bricht sie sofort ab
k=await sag(()=>{Caller.thorsten.state.leg=G.leg;callScore(180);say(cur().name+', du brauchst 121',undefined,undefined,true)},2);ok(k.join()==='s180,n121','nach der 180 folgt You require 121',k);
{const z=await p.evaluate(()=>Caller.thorsten.played.map(x=>[x.start,x.end]));ok(z.length===2&&z[1][0]>=z[0][1]&&z[0][1]-z[0][0]>4,'die 180 läuft ganz aus, erst dann die nächste Ansage',z)}
k=await sag(async()=>{callScore(180);await new Promise(r=>setTimeout(r,1500));callScore(60)},2);
{const z=await p.evaluate(()=>Caller.thorsten.played.map(x=>[x.start,x.end]));ok(k.join()==='s180,s060'&&z[1][0]>=z[0][1]&&z[0][1]-z[0][0]<2.5,'schnelles Weiter: die nächste Punktzahl löst die 180 ab',[k,z])}
k=await sag(()=>say('Überworfen'),1);ok(k.join()==='bust','Bust',k);
k=await sag(()=>say('Game shot! Tom'),1);ok(k.join()==='leg1','erstes Leg',k);
k=await sag(()=>{G.ps[1].legs=1;say('Game shot! Tom')},1);ok(k.join()==='leg2','zweites Leg',k);
k=await sag(()=>{G.ps[0].legs=2;say('Game shot! Tom')},1);ok(k.join()==='match','Matchgewinn',k);
k=await sag(()=>say('Triple 20'),1).catch(()=>['?']);ok(!k.length,'einzelne Pfeile bleiben im X01 still',k);
k=await sag(()=>say('Zeit'),1);ok(k.join()==='zeit','Zeit abgelaufen',k);
await p.evaluate(()=>startGame('cricket',{},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));await p.waitForTimeout(400);
k=await sag(()=>say('Triple 20'),1);ok(k.join()==='t020','Cricket: Treble twenty',k);k=await sag(()=>say('5'),1);ok(k.join()==='s005','Cricket: einfache Zahl englisch',k);
{const n=await p.evaluate(async()=>{const v=Caller.thorsten.played.length;say('Kim');await new Promise(r=>setTimeout(r,900));return Caller.thorsten.played.slice(v).map(x=>x.key||'TTS:'+x.text)}).catch(e=>['?'+e.message]);ok(!n.length,'Cricket: Name ohne Aufnahme bleibt still, keine fremde Stimme',n)}
// Umschalten auf die eigene Stimme und zurück. Ohne Aufnahmen ruft George
await p.evaluate(()=>ACT.callerPick());await p.click('[data-act=cVoice][data-v=own]');await p.reload();await p.waitForFunction(()=>window.Caller);ok(await p.evaluate(()=>SET.own&&SET.cv==='own'),'bewusste Wahl bleibt nach dem Neuladen');
await p.evaluate(()=>ACT.callerPick());await p.click('[data-act=cVoice][data-v=george]');await leer(p);await p.click('[data-act=cHear][data-k=s060]');k=await keys(p,1);ok(k.join()==='s060'&&await p.evaluate(()=>!SET.own&&Caller.thorsten.state.man?.voice)==='George','und zurück auf George',k);
ok(!(await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name))).some(u=>/thorsten/.test(u)),'keine deutsche Datei wird geladen');
ok(!p.errs.length,'keine Seitenfehler',p.errs);
p=await seite({voice:true,sfx:true,mini:true,cv:'system',vname:'Anna'});ok(await p.evaluate(()=>Caller.thorsten.on()&&!SET.cv&&!SET.vname&&!document.getElementById('toast').innerText.trim()),'wer die Systemstimme hatte, bekommt ohne Meldung George');
p=await seite({voice:true,sfx:true,mini:true});await p.route('**/s045*.mp3*',r=>r.abort());await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:1,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));await keys(p,1);
await leer(p);await p.evaluate(()=>{Caller.thorsten.state.ab={};Caller.thorsten.state.dec.clear();callScore(45)});await p.waitForTimeout(3200);k=await keys(p,1,1);ok(!k.length,'fehlende Datei: es bleibt still',k);
k=await sag(()=>callScore(60),1);ok(k.join()==='s060','die nächste Ansage kommt wieder',k);
{const z=await p.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:15,m:1},'key');next();return[G.ps[0].rem,G.cur]});ok(z.join()==='456,1','der Punktestand läuft ohne Ansage weiter',z)}
// Kommt eine Datei erst nach 4 s, bleibt es still und die Ansage platzt später nicht herein
await p.route('**/s085*.mp3*',async r=>{await new Promise(z=>setTimeout(z,4000));await r.continue().catch(()=>{})});await leer(p);await p.evaluate(()=>{Caller.thorsten.state.ab={};Caller.thorsten.state.dec.clear();callScore(85)});await p.waitForTimeout(5500);k=await keys(p,1,1);ok(!k.length,'zu späte Datei: es bleibt still',k);
await b.close();process.exit(fails?1:0)})();
