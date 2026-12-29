// Die App ruft die Sprachausgabe des Geräts nirgends auf: nicht im Code und nicht beim Spielen, auch nicht, wenn Georges Dateien fehlen.
// Was früher vorgelesen wurde, bekommt einen Ton und steht groß auf dem Bildschirm. Vorlesehilfen (VoiceOver) lesen die Meldebereiche, die müssen bleiben.
// Aufruf: node test/keine-sprachausgabe.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');let fails=0;const ok=(c,t,x)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t,c?'':JSON.stringify(x))};
(async()=>{
const W=path.join(__dirname,'..'),D=['index.html',...fs.readdirSync(W+'/js').map(f=>'js/'+f)],boese=D.filter(f=>/speech\s*Synthesis/i.test(fs.readFileSync(path.join(W,f),'utf8')));
ok(D.length>40&&!boese.length,'kein Aufruf im Code ('+D.length+' Dateien)',boese);
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const seite=async(set,o={})=>{const c=await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block',...o}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.addInitScript(s=>{window.__sprach=[];window.__ton=[];
    // Jeder Zugriff zählt, auch der leise Anstoß und das Abbrechen
    const f=n=>new Proxy(function(){},{get:(t,k)=>{__sprach.push(n+'.'+String(k));return()=>[]},construct:()=>{__sprach.push('new '+n);return{}}});
    for(const n of['speechSynthesis','SpeechSynthesisUtterance']){const v=f(n);Object.defineProperty(window,n,{get:()=>{__sprach.push(n);return v},configurable:true})}
    addEventListener('DOMContentLoaded',()=>{const x=sfx;sfx=function(k){__ton.push(k);return x.apply(this,arguments)}});
    localStorage.setItem('180.settings',JSON.stringify(s));localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))},{voice:true,sfx:true,mini:true,...set});
  await p.goto(process.argv[2]);await p.waitForSelector('#eName');await p.fill('#eName','Tom');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me());await p.waitForTimeout(300);return p};
const TEXTE=['Game on! Tom beginnt','Tom gewinnt','Game shot! Tom','Geschafft','Überworfen','Triple 20','Double 5','Bull','25','7','19','179','Daneben','60','Hundert-achtzig!','No score','Tom, du brauchst 121','Tom, du brauchst 501','Tom','Spiel gewonnen, Tom','Training beendet','Pfeile gezogen?','Wer wirft?','Nichts erkannt','Zieh erst die Pfeile.','Ton an','Bereit','Zeit','Satz für Tom','12 Millimeter','Tom fängt an','Zu knapp, nochmal'];
const alle=p=>p.evaluate(async T=>{for(const t of T){say(t);sayLater(t,0,true);await new Promise(r=>setTimeout(r,15))}for(const n of[0,26,60,100,140,180])callScore(n);hush()},TEXTE);
for(const[n,set,weg]of[['George',{}],['George ohne Dateien',{},1],['Eigene Stimme ohne Aufnahmen',{cv:'own',own:true}],['früher Systemstimme',{cv:'system',vname:'Anna'}]]){
  const p=await seite(set);if(weg)await p.route('**/audio/caller/**',r=>r.abort());
  await p.mouse.click(5,5);await alle(p);
  for(const[m,o]of[['x01',{start:501,out:2,legs:1,bo:0}],['cricket',{}],['atc',{}],['bobs',{}]]){await p.evaluate(([m,o])=>startGame(m,o,MODES[m].multi?[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]:[{kind:'human',name:'Tom'}]),[m,o]);await alle(p);
    await p.evaluate(()=>{for(let i=0;i<3&&G&&human();i++)throwDart({n:20,m:1},'key')})}
  await p.evaluate(()=>{ACT.volPick();ACT.voice();ACT.voice();ACT.tonTest();ACT.callerPick()});await p.waitForTimeout(3000);
  const s=await p.evaluate(()=>[...new Set(__sprach)]);ok(!s.length,n+': Gerätestimme bleibt aus',s);ok(!p.errs.length,n+': keine Seitenfehler',p.errs);await p.context().close()}
// Frage der Kamera: ein Ton, groß auf dem Bildschirm, gemeldet an die Vorlesehilfe
for(const[n,w,h]of[['hoch',393,852],['klein',320,568],['quer',844,390],['breit',1180,820]]){
  const p=await seite({},{viewport:{width:w,height:h}});await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:1,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));await p.waitForTimeout(500);
  await p.evaluate(()=>{throwDart({n:20,m:1},'cam');__ton.length=0;Leer.zeig(1)});await p.waitForTimeout(600);await p.evaluate(()=>Promise.all(document.getElementById('leerFrage').getAnimations({subtree:true}).map(a=>a.finished)));
  const z=await p.evaluate(()=>{const e=document.getElementById('leerFrage'),t=e?.querySelector('b'),r=e?.getBoundingClientRect(),k=[...(e?.querySelectorAll('button')||[])].map(x=>x.getBoundingClientRect());return e&&{ton:__ton.filter(x=>x==='frage').length,gr:parseFloat(getComputedStyle(t).fontSize),rolle:e.getAttribute('role'),live:document.getElementById('toast').getAttribute('aria-live'),drin:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,breit:t.scrollWidth<=t.clientWidth+1,knopf:k.length===2&&k.every(q=>q.height>=44&&q.right<=innerWidth)||k.map(q=>[q.x,q.y,q.width,q.height].map(Math.round))}});
  ok(z&&z.ton===1&&z.gr>=36&&z.drin&&z.breit&&z.knopf===true&&z.rolle==='alert'&&z.live==='polite',n+': Frage mit einem Ton, groß, ganz im Bild, für VoiceOver gemeldet',z);
  if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/frage-${n}.png`});await p.context().close()}
// Die Frage ist zu hören, solange Ansagen oder Geräusche an sind
{const p=await seite({});await p.mouse.click(5,5);await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:1,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));await p.waitForTimeout(500);
  const z=[];for(const[v,g]of[[true,true],[true,false],[false,true],[false,false]])z.push(await p.evaluate(([v,g])=>{SET.voice=v;SET.sfx=g;hush();Leer.weg();if(!G.turn.length)throwDart({n:20,m:1},'cam');let n=0;const c=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){n++;return c.call(this)};Leer.zeig(1);AudioContext.prototype.createOscillator=c;return n},[v,g]));
  ok(z.join()==='2,2,2,0','Frage: Ton bei Ansagen oder Geräuschen an, still nur bei beidem aus',z);await p.context().close()}
// Ausbullen: Bestätigung als Ton, der Sieger steht groß da
{const p=await seite({});await p.evaluate(()=>{startGame('x01',{start:501,out:2,legs:1,bo:0,bull:true},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}])});await p.waitForTimeout(400);
  const da=await p.evaluate(()=>view);if(da!=='bull')await p.evaluate(()=>Bull.starte('x01',{start:501,out:2,legs:1,bo:0},[{kind:'human',name:'Tom'},{kind:'human',name:'Kim'}]));
  await p.evaluate(()=>{__ton.length=0;Bull.on().dart({x:10,y:12});ACT.buOk()});const t=await p.evaluate(()=>__ton.join());await p.evaluate(()=>{Bull.on().dart({x:60,y:12});ACT.buOk()});await p.waitForTimeout(200);
  const z=await p.evaluate(()=>[document.getElementById('buT')?.textContent,parseFloat(getComputedStyle(document.getElementById('buT')).fontSize),document.getElementById('buT').getAttribute('role'),__sprach.length]);
  ok(t==='hit,camda'&&/Tom fängt an/.test(z[0])&&z[1]>=36&&z[2]==='status'&&!z[3],'Ausbullen: Ton statt Vorlesen, Sieger groß und für VoiceOver gemeldet',[t,z]);await p.context().close()}
await b.close();process.exit(fails?1:0)})();
