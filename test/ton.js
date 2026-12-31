// Ton (js/ton.js): Stumm-Modus umgehen, Aufwecken, Testknopf und echter Pegel. Aufruf: node test/ton.js http://localhost:8099/
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)};
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const s=window.__s={type:'auto'};Object.defineProperty(navigator,'audioSession',{value:s,configurable:true});localStorage.setItem('180.tips',JSON.stringify({home:1,game:1}));
  const c=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode){const x=this.context;if(!x.__an){x.__an=x.createAnalyser();c.call(x.__an,d);window.__an=x.__an}return c.call(this,x.__an)}return c.call(this,d,...a)}});
await p.goto(process.argv[2]);await p.waitForSelector('#eName');await p.fill('#eName','Test');await p.click('[data-act=esave]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>__s.type)==='playback','als Wiedergabe angemeldet');
await p.evaluate(()=>{SET.voice=false;saveS();settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});await p.click('[data-act=tonTest]');
const pg=await p.evaluate(async()=>{let x=0;const t=performance.now();while(performance.now()-t<3500){if(window.__an){const d=new Float32Array(2048);__an.getFloatTimeDomainData(d);for(const v of d)x=Math.max(x,Math.abs(v))}await new Promise(r=>setTimeout(r,20))}return x});
await p.waitForFunction(()=>/^Nichts gehört/.test($('tonS').textContent),null,{timeout:5000}).catch(()=>{});
ok(pg>.05,'Testknopf schaltet die Ansage ein und es kommt Ton: Pegel '+pg.toFixed(2));ok(/^Nichts gehört/.test(await p.textContent('#tonS')),'Hinweis steht da');
await p.click('[data-act=tonLaut]');ok(await p.evaluate(()=>__s.type)==='auto','lässt sich abschalten');await p.click('[data-act=tonLaut]');ok(await p.evaluate(()=>__s.type)==='playback','und wieder an');
await p.evaluate(()=>AC.suspend());await p.evaluate(()=>sfx('tap'));await p.waitForTimeout(400);ok(await p.evaluate(()=>AC.state)==='running','wacht nach Unterbrechung auf');
// App in den Hintergrund und zurück. Der Kanal meldet danach „läuft", bleibt aber stehen, wie auf dem iPhone
const weg=h=>p.evaluate(h=>{Object.defineProperty(document,'hidden',{value:h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},h);
const pegel=ms=>p.evaluate(async ms=>{let x=0;const t=performance.now();while(performance.now()-t<ms){if(window.__an){const d=new Float32Array(2048);__an.getFloatTimeDomainData(d);for(const v of d)x=Math.max(x,Math.abs(v))}await new Promise(r=>setTimeout(r,20))}return x},ms);
await p.evaluate(()=>{closeModal();SET.voice=SET.sfx=true;saveS();window.__alt=AC;sfx('tap')});await p.waitForTimeout(300);
await p.mouse.click(5,5);ok(await p.evaluate(()=>AC===__alt),'ohne Wechsel bleibt der Kanal derselbe');
await weg(true);await p.evaluate(()=>{const t=AC.currentTime;AC.suspend();Object.defineProperty(AC,'state',{get:()=>'running'});Object.defineProperty(AC,'currentTime',{get:()=>t});AC.resume=()=>Promise.resolve()});await weg(false);
ok(await p.evaluate(()=>__s.type)==='playback','zurück in der App: wieder als Wiedergabe angemeldet');
await p.evaluate(()=>say('Hundert-achtzig!',.95,1.15));
ok(!await p.evaluate(()=>$('tonStreif')),'außerhalb eines Spiels kein Streifen (im Spiel: test/ton-zurueck.js)');
await p.evaluate(()=>document.body.dispatchEvent(new Event('touchend',{bubbles:true})));ok(await p.evaluate(()=>AC===__alt),'bloßes Wischen baut nichts neu');
await p.mouse.click(5,5);ok(await p.evaluate(()=>TonWeg.an&&AC===null),'nach einem Tipp läuft der Ton über den Ersatzweg');
await p.evaluate(()=>{SET.tonWeg='kanal'});await weg(true);await weg(false);await p.mouse.click(5,5);ok(await p.evaluate(()=>!TonWeg.an&&AC&&AC!==__alt&&AC.state!=='closed'),'hat zuletzt der AudioContext geholfen, gibt es gleich einen neuen');
await p.evaluate(()=>say('Hundert-achtzig!',.95,1.15));const pn=await pegel(2500);ok(pn>.05,'und die Ansage ist wieder zu hören: Pegel '+pn.toFixed(2));
await p.evaluate(()=>{window.__neu=AC});await p.mouse.click(5,5);ok(await p.evaluate(()=>AC===__neu),'danach bleibt er');
// Alles in Ordnung nach dem Wechsel: kein Hinweis, Ton auch ohne Tipp
await weg(true);await weg(false);
await p.evaluate(()=>say('Hundert-achtzig!',.95,1.15));ok(await pegel(2000)>.05,'Ansage auch ohne Tipp');
// Ohne Ansagen und Geräusche stört nichts
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,2));await b.close();process.exit(fails?1:0)})();
