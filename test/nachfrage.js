// Nachfragen bei verdeckter Spitze (CamFrage): Fragezeichen nur wenn ein früherer Pfeil ganz nah steckt, das Spiel läuft weiter,
// gelernt wird nur aus echten Antworten und nur zwischen den festen Grenzen, mit zweitem Handy lernt das Kamera-Handy.
// Die Pfeile werden direkt an die Kamera-Rückrufe gemeldet, die Verbindung der zwei Handys ist nachgebaut (ohne Netz).
// Aufruf: node test/nachfrage.js [http://localhost:8137/]
const {chromium}=require('playwright');
const kanal=require('./kanal-nachbildung.js')();const URL0=process.argv[2]||'http://localhost:8137/';let bad=0;const ok=(c,m,x)=>{console.log((c?'  ok   ':'  FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)bad++},nap=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await chromium.launch(),errs=[],alle=[];
  const neu=async(name,url)=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());await kanal.anschliessen(c);
    await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false,warm:false}))});
    const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());await p.goto(url);await p.waitForFunction(()=>window.CamFrage&&window.CamLink&&typeof ACT!=='undefined');await nap(700);alle.push({name,p});return p};
  const kamera=p=>p.evaluate(()=>{work.width=960;work.height=540;Cam.stream=Cam.stream||{getTracks:()=>[],getVideoTracks:()=>[]};Cam.pts=Vision.ref.map(([x,y])=>[480+x*1.3,270-y*1.3]);Cam.arm()});
  const m=await neu('Spiel',URL0),E=(f,...a)=>m.evaluate(f,...a);
  await E(()=>{$('eName').value='Max';ACT.esave()});await nap(300);const spiel=()=>E(()=>{G=null;startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name}])}).then(()=>nap(200));
  await spiel();await kamera(m);await E(()=>{window.wurf=(x,y,nah,conf=.99,kurz=1)=>Cam.w.cb.dart({x,y,nah,conf,kurz,img:[480,270],plen:150});window.leer=()=>{store.set('camFrage',null);G.turn=[];sel=null;updPlay()}});
  const zug=()=>E(()=>[...document.querySelectorAll('#turn button')].map(b=>b.textContent));

  console.log('1) Fragen nur bei verdeckter Spitze, das Spiel läuft weiter');
  await E(()=>{wurf(0,103,null);wurf(0,103,.4);wurf(0,130,3.8)});let t=await zug();ok(t.join()==='T20,T20?,20','nur der mittlere Pfeil hat ein Fragezeichen',t);
  ok(await E(()=>judge().sum)===140,'der beste Tipp zählt sofort');
  let z=await E(()=>CamFrage.d.z);ok(z.pfeile===3&&z.verdeckt===1&&z.gefragt===1&&!z.bestaetigt&&!z.korrigiert,'mitgezählt: 3 Pfeile, 1 verdeckt, 1 Nachfrage',z);
  await E(()=>Cam.w.cb.takeout());ok(await E(()=>!G.turn.length&&G.ps[0].rem===361&&$('modal').hidden!==false),'Ziehen: ohne Antwort geht es weiter');
  z=await E(()=>CamFrage.d);ok(!z.z.bestaetigt&&z.l.every(q=>q.ok===null),'ignorierte Nachfrage ist keine Bestätigung',z);
  await E(()=>{wurf(0,103,.4);wurf(3,103,.5)});await m.click('#turn button[data-i="0"]');ok(await E(()=>!!document.querySelector('[data-act=okDart]')),'Antippen fragt nach');
  await m.click('[data-act=okDart]');await m.click('#turn button[data-i="1"]');await m.click('#fixSheet [data-act=altDart]');await nap(100);z=await E(()=>CamFrage.d.z);ok(z.bestaetigt===1&&z.korrigiert===1,'bestätigt und geändert gezählt',z);t=await zug();ok(!/\?/.test(t.join('')),'Fragezeichen sind weg',t);
  await E(()=>recMark(G.turn[0].rec,{n:5,m:1}));z=await E(()=>CamFrage.d.z);ok(z.bestaetigt===0&&z.korrigiert===2,'Antwort später geändert: zählt um, nicht doppelt',z);

  ok(await E(()=>{leer();wurf(0,103,4.5,.99,.5);wurf(0,103,4.5);wurf(0,103,null,.99,.5);return G.turn.map(d=>unsure(d)).join()})==='true,false,false','nur ein Stück zu sehen und ein Pfeil in der Nähe: fragt immer');
  console.log('2) Lernen');
  const lern=l=>E(l=>{leer();const g=[];l.forEach(([n,ja])=>{G.turn=[];wurf(0,103,n);const id=REC[REC.length-1].id;if(ja!=null)recMark(id,ja?{n:20,m:3}:{n:1,m:1});g.push(+CamFrage.grenze().toFixed(2))});return g},l);
  const K=await E(()=>({S:CamFrage.START,U:CamFrage.UNTEN,O:CamFrage.OBEN,M:CamFrage.MIN}));
  let g=await lern(Array(K.M-1).fill([.4,true]));ok(g.every(x=>x===K.S),`unter ${K.M} Antworten bleibt die Startgrenze ${K.S} mm`,g);
  g=await lern(Array(40).fill([.4,null]));ok(g.every(x=>x===K.S),'40 ignorierte Nachfragen ändern nichts',g);
  g=await lern(Array(40).fill([.4,true]));ok(g.at(-1)===K.U&&g.every(x=>x>=K.U),`immer bestätigt: fragt seltener, aber nie unter ${K.U} mm`,g.at(-1));
  ok(await E(()=>{G.turn=[];wurf(0,103,.4);return unsure(G.turn[0])}),'klar verdeckte Spitze wird auch dann noch gefragt');
  g=await lern(Array(40).fill([.4,false]));ok(g.at(-1)===K.O&&g.every(x=>x<=K.O),`immer geändert: fragt häufiger, höchstens bis ${K.O} mm`,g.at(-1));
  g=await lern([...Array(19).fill([.4,true]),[K.S-.2,false]]);ok(g.at(-1)>K.S-.2,'was einmal falsch war, wird weiter gefragt',g.at(-1));
  g=await lern([...Array(4).fill([.4,true]),...Array(12).fill([K.S+1,false])]);ok(g.at(-1)>K.S+1,'Änderungen ohne Nachfrage lehren auch',g.at(-1));
  g=await lern([...Array(29).fill([.4,true]),[3.8,false]]);ok(g.at(-1)<=K.S,'ein einzelner Ausreißer bei 3,8 mm hebt die Grenze nicht',g.at(-1));
  g=await lern([...Array(27).fill([.4,true]),[.6,false],[3.8,false]]);ok(g.at(-1)<=K.S,'auch nicht zusammen mit einer Änderung ganz nah',g.at(-1));
  g=await lern([...Array(27).fill([.4,true]),[2.4,false],[3.8,false]]);ok(g.at(-1)===2.5,'zwei Änderungen: bis zum zweitgrößten Abstand, nicht bis zum größten',g.at(-1));
  // Die KI war unsicher und hat gefragt, nicht CamFrage: „stimmt“ zählt mit, sonst lernte die App dort nur aus Änderungen und fragte immer öfter
  const lernKi=l=>E(l=>{leer();const g=[];l.forEach(([n,ja,c])=>{G.turn=[];wurf(0,103,n,c);if(ja!=null){sel=0;ja?ACT.okDart():recMark(REC[REC.length-1].id,{n:1,m:1})}g.push(+CamFrage.grenze().toFixed(2))});return g},l);
  g=await lernKi([[3,true,.5]]);z=await E(()=>CamFrage.d);ok(z.z.gefragt===1&&z.z.bestaetigt===1&&z.l[0].ok===true,'von der KI gefragt und bestätigt: die Antwort kommt an',z);
  g=await lernKi([...Array(8).fill([4.5,false,.5]),...Array(30).fill([4.5,true,.5])]);ok(g[7]>K.S&&g.at(-1)===K.S,'erst geändert, dann lange bestätigt: die Grenze kommt zurück',[g[7],g.at(-1)]);
  g=await lernKi(Array(40).fill([K.S+1,true,.5]));ok(g.every(x=>x===K.S),'nur solche Bestätigungen: die Grenze bleibt bei START, sinkt nicht',g.at(-1));
  g=await lern(Array(30).fill([K.S+1,true]));ok(await E(()=>CamFrage.d.z.bestaetigt)===0,'Bestätigung ohne Nachfrage zählt nicht');
  ok(await E(()=>{store.set('camFrage',{l:'kaputt'});G.turn=[];wurf(0,103,.4);return unsure(G.turn[0])}),'kaputter Speicher stört nicht');

  // Ein beschädigter Eintrag darf weder den Pfeil verschlucken noch das Fragen abschalten
  for(const l of[[null],[5,'x'],Array(9).fill({i:'a',n:'x',ok:false})])ok(await E(l=>{store.set('camFrage',{z:{pfeile:'x'},l});G.turn=[];try{wurf(0,103,.4)}catch{}return G.turn.length===1&&unsure(G.turn[0])&&Number.isFinite(CamFrage.grenze())&&Number.isFinite(CamFrage.d.z.pfeile)},l),'beschädigte Liste '+JSON.stringify(l).slice(0,30));

  console.log('3) Zweites Handy');
  await E(()=>{Cam.on=false;Cam.stream=null;Cam.w=null;store.set('camFrage',null);CamLink.link()});await spiel();const c=await neu('Kamera',URL0+'?cam='+await E(()=>CamLink.link().split('?cam=')[1]));await kamera(c);await nap(1200);
  const cw=(x,y,nah)=>c.evaluate(([x,y,nah])=>CamLink.devState.w.cb.dart({x,y,nah,conf:.99,img:[480,270],plen:150}),[x,y,nah]);
  const bis=async(p,f)=>{for(let i=0;i<80;i++){if(await p.evaluate(f))return true;await nap(100)}return false};
  await cw(0,103,null);await cw(0,103,.4);await cw(3,103,.5);ok(await bis(m,()=>G.turn.length===3),'drei Pfeile kommen an');t=await zug();ok(t.join()==='T20,T20?,T20?','Fragezeichen auf dem Spielhandy',t);
  ok(await E(()=>CamFrage.d.z.pfeile)===0,'gezählt wird nur auf dem Kamera-Handy');
  await m.click('#turn button[data-i="1"]');await m.click('[data-act=okDart]');ok(await bis(c,()=>CamFrage.d.z.bestaetigt===1),'Bestätigung kommt beim Kamera-Handy an',await c.evaluate(()=>CamFrage.d));
  kanal.loch=true;await m.click('#turn button[data-i="2"]');await m.click('#fixSheet [data-act=altDart]');await nap(500);ok(await c.evaluate(()=>CamFrage.d.z.korrigiert)===0,'Funkloch: noch nichts da');
  kanal.loch=false;ok(await bis(c,()=>CamFrage.d.z.korrigiert===1),'danach kommt die Änderung an, genau einmal',await c.evaluate(()=>CamFrage.d));
  await nap(3500);z=await c.evaluate(()=>CamFrage.d.z);ok(z.pfeile===3&&z.gefragt===2&&z.bestaetigt===1&&z.korrigiert===1,'Zähler bleiben stabil',z);
  // Aufnahme zum Pfeil fehlt (Speicher voll): die Antwort ist unbekannt und lehrt nichts
  await E(()=>{G.turn=[];sel=null;updPlay()});await cw(0,103,.4);await bis(m,()=>G.turn.length===1);await E(()=>{REC.length=0});await m.click('#turn button[data-i="0"]');await m.click('[data-act=okDart]');await nap(1500);
  z=await c.evaluate(()=>CamFrage.d.z);ok(z.bestaetigt===1&&z.korrigiert===1,'Bestätigung ohne Aufnahme zählt nicht als Änderung',z);
  // Kamera-Handy fängt neu an, während eine Änderung noch im Funkloch steckt: sie gehört nicht zum neuen Durchgang
  await E(()=>{G.turn=[];updPlay()});await cw(0,103,.4);await bis(m,()=>G.turn.length===1);kanal.loch=true;await m.click('#turn button[data-i="0"]');await m.click('#fixSheet [data-act=altDart]');
  await c.evaluate(()=>{const D=CamLink.devState;D.cid='neu'+D.cid;D.seq=D.acked=0;D.out=[];D.fixed={};store.set('camFrage',null)});await E(()=>{G.turn=[];updPlay()});
  await E(()=>{window.__fix=[];const L=CamLink.main.link,f=L.send;L.send=q=>{if(q.k==='hb'&&q.fix)__fix.push(q.fix);return f(q)}});kanal.loch=false;for(let i=0;i<5;i++)await cw(0,103,.4);await nap(3000);
  z=[await c.evaluate(()=>CamFrage.d.z),await E(()=>__fix.filter(q=>q.cid.startsWith('neu')))];ok(z[0].korrigiert===0&&!z[1].length,'alte Änderung landet nicht im neuen Durchgang',z);
  ok(!errs.length,'keine Seitenfehler',errs);await br.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
