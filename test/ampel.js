// Leg-Balken direkt nach dem Siegpfeil und Kamera-Ampel am Spielhandy. Ohne Server, das Kamera-Handy wird nachgestellt.
// Aufruf: node test/ampel.js http://localhost:8099/ [Ordner für Bilder]
const {chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/',OUT=process.argv[3];
let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++},nap=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),err=[];
 await Promise.all([[390,844],[1024,768]].map(async([w,h])=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:OUT?2:1});p.on('pageerror',e=>err.push(e.message));
  await p.route(/supabase\.co/,r=>r.abort());await p.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1})));
  await p.goto(URL);await p.waitForFunction(()=>document.getElementById('eName'));
  await p.evaluate(()=>{$('eName').value='Max';ACT.esave();SET.voice=false;SET.sfx=true;SET.warm=false;window.__s=[];const f=sfx;sfx=k=>{__s.push(k);return f(k)}});await nap(300);
  const pic=async n=>{if(OUT)await p.screenshot({path:`${OUT}/${n}-${w}.png`})},E=(f,a)=>p.evaluate(f,a);
  const spiel=(o,ps)=>E(([o,ps])=>{clearTimeout(botTimer);LegBild.weg(true);startGame('x01',{start:101,out:2,legs:3,...o},ps||[{kind:'p',pid:me().id,name:'Max'},{kind:'g',name:'Tom'}]);document.getElementById('pcStage')?.remove();document.body.classList.remove('intro')},[o,ps]);
  const wirf=(...l)=>E(l=>{for(const[n,m,c]of l)throwDart({n,m,x:0,y:100,...(c?{conf:c}:{})},c?'cam':'tap')},l),da=()=>E(()=>document.querySelector('#legBild .lb-s')?.innerText.replace(/\s+/g,' ')||'');
  const bis=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await E(f))return Date.now()-t+1;await nap(50)}return 0};
  // Misst in der Seite selbst: wie lange nach dem letzten Jubel oder der Nahaufnahme (oder nach dem Start) der Balken kommt. Was ein ausgelasteter Rechner die Seite aufhält, wird abgezogen
  const messe=()=>E(()=>{window.__m=new Promise(r=>{const t0=performance.now();let frei=t0,halt=0,war=t0;const i=setInterval(()=>{const t=performance.now(),da=!!document.getElementById('legBild');halt+=Math.max(0,t-war-40);war=t;
    if(!da&&(document.getElementById('cheer')||document.getElementById('nah')||window.Nah?.laeuft())){frei=t;halt=0}if(da||t-t0>25000){clearInterval(i);r({da,ms:Math.round(t-frei-halt)})}},20)});0}),kam=()=>E(()=>__m);
  // ---- Leg-Balken ----
  await spiel({});await wirf([20,1],[1,1],[20,2]);const t1=await E(()=>judge().rem);await E(()=>next());await wirf([1,1],[1,1],[1,1]);await E(()=>next());ok(t1===40,'Rest 40');
  await messe();await wirf([20,2]);const q=await kam();ok(q.da&&q.ms<1000&&await E(()=>G.turn.length===1&&G.legLog.length===0),`Balken kommt ${q.ms} ms nach dem Siegpfeil, noch vor dem Ziehen`);
  // Protokoll: wann ein Balken kommt und geht und wie lange die Seite am Stück stand
  await E(()=>{const t0=performance.now(),l=window.__balken=[],z=()=>Math.round(performance.now()-t0);let war=t0;window.__steht=0;setInterval(()=>{const t=performance.now();__steht=Math.max(__steht,Math.round(t-war));war=t},20);new MutationObserver(m=>{for(const x of m){for(const n of x.addedNodes)if(n.id==='legBild')l.push('da '+z());for(const n of x.removedNodes)if(n.id==='legBild')l.push('weg '+z())}}).observe(document.body,{childList:true})});
  await nap(900);await pic('leg');ok(/Max.*1.*:.*0.*Tom/i.test(await da()),'Spielstand stimmt schon: '+await da());ok(await E(()=>/Tom wirft an/i.test(document.querySelector('#legBild .lb-a').innerText)),'richtiger Spieler wirft an');
  ok(await E(()=>/mit 4 Pfeilen/i.test(document.getElementById('legBild').innerText)),'Pfeile gezählt');
  await E(()=>next());await nap(300);ok(await E(()=>document.querySelectorAll('#legBild').length===1&&cur().name==='Tom'),'nach dem Ziehen bleibt derselbe Balken stehen, Tom ist dran');
  // Auf langsamen Rechnern steht die Seite bis zu gut einer Sekunde am Stück, dann kommt auch die Uhr des Balkens später. Deshalb: warten, bis er geht, danach darf kein zweiter kommen
  await nap(3500);await bis(()=>!document.getElementById('legBild'),6000);await nap(1700);const bk=await E(()=>[!document.getElementById('legBild'),__balken,'stand höchstens '+__steht]);ok(bk[0]&&bk[1].length===1,'danach ist er weg und kommt nicht noch einmal '+JSON.stringify(bk));
  await E(()=>undo());await nap(1200);ok(!await da(),'Rückgängig zeigt ihn nicht erneut');
  // Korrektur: aus dem Siegpfeil wird eine 20
  await spiel({});await wirf([20,3],[1,1],[20,2]);await nap(200);await E(()=>{sel=2});await wirf([20,1]);await nap(1500);ok(!await da(),'korrigierter Siegpfeil: kein Balken');
  // Unsicherer Siegpfeil: erst nach der Bestätigung
  await spiel({});await wirf([20,3],[1,1],[20,2,.4]);await nap(1200);ok(!await da(),'unsicherer Siegpfeil: Balken wartet');await messe();await E(()=>{sel=2;updPlay();ACT.okDart()});const q2=await kam();ok(q2.da&&q2.ms<1000,`nach dem Bestätigen kommt er, ${q2.ms} ms nach dem Jubel`);
  // Schnell weitergeschaltet: kommt trotzdem
  await spiel({});await messe();await wirf([20,3],[1,1],[20,2]);await E(()=>next());const q3=await kam();ok(q3.da&&q3.ms<1000,`schnell auf Weiter: Balken kommt trotzdem, einmal, ${q3.ms} ms nach dem Jubel`);
  // Sätze
  await spiel({legs:1,sets:2});await wirf([20,1],[1,1],[20,2]);await E(()=>next());await wirf([1,1],[1,1],[1,1]);await E(()=>next());await wirf([20,2]);await bis(()=>!!document.getElementById('legBild'),3000);ok(await E(()=>/Satz für/i.test(document.getElementById('legBild')?.innerText||'')),'Satzgewinn heißt Satz');
  // Letztes Leg: kein Balken, dafür die Auswertung
  await spiel({legs:1});await wirf([20,1],[1,1],[20,2]);await E(()=>next());await wirf([1,1],[1,1],[1,1]);await E(()=>next());await wirf([20,2]);await nap(1500);ok(!await da(),'Matchgewinn: kein Leg-Balken');
  // ---- Kamera-Ampel ----
  await spiel({});const cam=o=>E(o=>{const m=CamLink.main;Object.assign(m,{room:'123456',conn:'on',peer:true,ruf:true,stT:Date.now()+1e7,link:{send(){return true},wake(){},close(){}}},o);CamLicht.takt()},o);
  const S=()=>E(()=>({p:$('camPill').textContent,f:$('camPill').dataset.f,b:document.getElementById('camAlarm')?.innerText.replace(/\s+/g,' ')||''}));
  const st=(w,x)=>({st:{armed:true,lost:false,w,...x}});
  await cam(st('ready'));let s=await S();ok(s.p==='Kamera sieht zu'&&s.f==='gruen'&&!s.b,'grün: '+s.p);await pic('gruen');
  await cam(st('pull'));s=await S();ok(s.p==='Pfeile ziehen'&&!s.b,'gelb: '+s.p);
  await cam(st('blocked'));await nap(1500);s=await S();ok(s.f==='gruen'&&!s.b,'kurz verdeckt: nichts flackert');
  // Seit zwanzig Sekunden kein gutes Bild (hg): Die App sagt es und bietet an, neu zu lernen. Der Knopf fragt das Kamera-Handy, und dessen Absage kommt hier an
  await E(()=>{window.__cmd=[]});await cam(st('blocked',{hg:1}));await E(()=>{CamLink.main.link.send=o=>{__cmd.push(o.c);return true}});await nap(400);await E(()=>CamLicht.takt());s=await S();ok(/kommt nicht weiter/.test(s.b)&&/Neu lernen/i.test(s.b),'Kamera hängt: '+s.b);await pic('haengt');
  ok(await E(()=>{const k=document.querySelector('#camAlarm [data-act=camNeu]'),r=k.getBoundingClientRect(),d=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);k.click();return r.height>=44&&k.contains(d)&&__cmd.join()==='neu'}),'„Neu lernen“ ist zu treffen und geht ans Kamera-Handy');
  await cam(st('ready'));await nap(500);ok(!(await S()).b,'danach ist der Hinweis weg');
  await cam({...st('ready'),peer:false});await nap(1000);ok(!(await S()).b,'kurzer Aussetzer meldet noch nichts');ok(await bis(()=>/nicht da/.test(document.getElementById('camAlarm')?.innerText||''),4000),'weg: Balken');await nap(500);await pic('rot');s=await S();ok(s.f==='rot'&&(await E(()=>__s.filter(k=>k==='camweg').length))===1,'rot mit einem Ton: '+s.b);
  await cam({peer:true});await nap(600);s=await S();ok(/läuft wieder/.test(s.b),'Rückkehr: '+s.b);await pic('wieder');await nap(3000);ok(!(await S()).b,'Balken verschwindet von selbst');
  await cam({stT:Date.now()-12000,auf:0});await nap(500);ok(/antwortet nicht/.test((await S()).b),'verbunden, aber stumm: Balken');
  await cam({...st('ready',{steht:1}),stT:Date.now()+1e7});await nap(500);ok(/steht still/.test((await S()).b),'eingefrorenes Bild: Balken');
  await cam(st('ready',{lost:true}));await nap(1200);ok(/ausgefallen/.test((await S()).b),'Kamera aus: Balken');await p.click('#camAlarm .x');await nap(900);ok(!(await S()).b&&(await S()).f==='rot','geschlossen, Schild bleibt rot');
  await cam(st('ready',{akku:15}));await nap(500);ok(/15 Prozent/.test((await S()).b),'Akku fast leer');await pic('akku');
  // Licht-Check mit Kamera-Handy: ein Hinweis mit Pegel, dann „reicht“, nie im Weg
  await cam(st('ready',{licht:[0,1],dunkel:0}));await nap(500);await cam(st('ready',{licht:[1,.45],dunkel:0}));await nap(900);s=await S();const B=()=>E(()=>Math.round(document.querySelector('#camAlarm .li-b>i')?.getBoundingClientRect().width/document.querySelector('#camAlarm .li-b')?.getBoundingClientRect().width*100)||0);
  ok(/Etwas dunkel/.test(s.b)&&/So geht/.test(s.b)&&s.p==='Kamera etwas dunkel'&&s.f==='gelb','etwas dunkel: '+s.b);let w0=await B();ok(w0>40&&w0<50,'Pegel im Balken: '+w0+' %');await pic('dunkel');
  await wirf([20,1]);ok(await E(()=>G.turn.length)>0,'spielen geht trotzdem');await cam(st('ready',{licht:[1,.8],dunkel:0}));await nap(1100);ok(await B()>w0+25&&await E(()=>document.querySelectorAll('#camAlarm').length)===1,'etwas heller: derselbe Balken steigt auf '+await B()+' %');
  await p.click('#camAlarm [data-act=lichtHilfe]');await nap(400);ok(await E(()=>!!document.querySelector('#modal .li-bild')),'Hilfe mit Bild');await pic('hilfe');await E(()=>closeModal());
  await cam(st('ready',{licht:[0,1],dunkel:0}));await nap(700);s=await S();ok(/Jetzt reicht das Licht/.test(s.b)&&await B()>95,'Lampe an: '+s.b);await pic('reicht');await nap(8500);ok(!(await S()).b,'danach von selbst weg');
  await cam(st('ready',{licht:[1,.6],dunkel:0}));await nap(1200);s=await S();ok(!s.b&&s.f==='gelb','gleich wieder dunkel: nur das Schild, kein zweiter Hinweis');
  await cam(st('ready',{dunkel:0}));await nap(500);ok(!(await S()).b,'Kamera-Handy mit älterer Fassung: kein falscher Hinweis');
  ok(await E(()=>!__s.includes('camlicht')&&__s.filter(k=>k==='camweg').length<4),'ohne Ton');
  await E(()=>go('home'));await nap(200);ok(!(await S()).b,'außerhalb des Spiels kein Balken');
  ok(await E(()=>document.documentElement.scrollWidth<=innerWidth),'nichts ragt hinaus');await p.close()}));
 ok(!err.length,'keine Skriptfehler '+err.slice(0,3).join(' | '));await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
