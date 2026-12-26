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
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,2));await b.close();process.exit(fails?1:0)})();
