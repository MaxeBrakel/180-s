// Weiter vergessen: Ein Spieler hat erst einen oder zwei Pfeile in der Liste, zieht, und niemand tippt „Weiter“. Der erste Pfeil des Nächsten darf nie still beim Vorigen zählen.
// Ist die Aufnahme sicher vorbei, schaltet die App selbst weiter und bietet die fehlenden Pfeile an. Sonst fragt sie. Abpraller und herausgefallene Pfeile beenden nichts.
// Aufbau, künstliche Scheibe und Verbindung aus test/nicht-erkannt.js. Aufruf: node test/weiter-vergessen.js http://localhost:8102/ [eins|zwei|beide] [Ordner für Bilder]
const fs=require('fs'),path=require('path'),Module=require('module');
const f=path.join(__dirname,'nicht-erkannt.js'),s=fs.readFileSync(f,'utf8'),A='    await spiel();\n',a=s.indexOf(A),b=s.indexOf('    await p.context().close()}',a);
if(a<0||b<0)throw Error('test/nicht-erkannt.js hat sich geändert');
const M=new Module(f,module);M.filename=f;M.paths=Module._nodeModulePaths(__dirname);
M._compile(s.slice(0,a)+'await ('+ablauf+')({p,k,ZWEI,P,MATT,zeig,ruhe,tippe,ist,turn,bereit,until,sleep,ok,bild,J});\n'+s.slice(b),f);

async function ablauf({p,k,ZWEI,P,MATT,zeig:_zeig,ruhe,tippe,ist:_ist,turn,bereit,until,sleep,ok,bild,J}){
  // Steht etwas anderes auf dem Zettel als erwartet, zeigt der Test, was die Kamera zuletzt gesehen hat. tarn: so viele Bildpunkte des übersehenen Pfeils sind gerade abgedeckt
  await k.evaluate(()=>{window.__n=[];const o=Watcher.note;Watcher.note=function(i,w){const{k:was,...r}=i;__n.push([Date.now()%1e6,was,'tarn '+(window.__tarn?.l.length),'bild '+Math.round((window.__zeigT?Date.now()-__zeigT:0))+' ms',JSON.stringify(r)].join(' '));if(__n.length>60)__n.shift();return o.apply(this,arguments)}});
  const zeig=async(l,o)=>{await k.evaluate(n=>{window.__zeigT=Date.now();__n.push('--- Bild mit '+n+' Pfeilen')},l.length);return _zeig(l,o)};
  const ist=async(l,t,ms)=>{const da=await _ist(l,t,ms);if(J(await turn())!==J(l))console.log((await k.evaluate(()=>__n.slice(-25))).map(x=>'       '+x.slice(0,260)).join('\n'));return da};
  const X=P(20,3,MATT),Y=P(18,3,MATT),T19=P(5,3),frage=()=>p.evaluate(()=>document.getElementById('leerFrage')?.textContent||''),karte=()=>p.evaluate(()=>document.getElementById('nachtrag')?.textContent||'');
  const wer=()=>p.evaluate(()=>cur().name),dran=async(n,t)=>{await until(p,n=>cur().name===n,9000,n);const w=await wer();ok(w===n,t+' ('+w+')')};
  const klick=async a=>{const da=await p.evaluate(a=>{const e=document.querySelector(`[data-act=${a}]`);e?.click();return!!e},a);if(!da)ok(false,'Knopf fehlt: '+a)},still=l=>zeig(l,true);
  const start=async(parts,mode='x01',o={start:501,out:2,legs:1})=>{await zeig([]);await p.evaluate(([l,m,o])=>{closeModal();startGame(m,o,l==='allein'?[{kind:'p',pid:me().id,name:me().name}]:l==='bot'?[{kind:'p',pid:me().id,name:me().name},{kind:'bot',bot:3,name:'Bot'}]:[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}])},[parts,mode,o]);await sleep(1500);ok(await bereit(),'– Spiel '+(parts||'zu zweit')+' '+mode);await sleep(4300)};

  console.log(' Eingetragen, gezogen, niemand tippt Weiter');
  await start();await zeig([X]);await ruhe(700);await tippe(20,3);await ist(['T20'],'ein übersehener Pfeil eingetragen');await sleep(1500);await zeig([]);
  await dran('Tom','gezogen: Tom ist von selbst dran');ok(/Nur 1 Pfeil gezählt.*T20.*2. Pfeil eintragen/.test(await karte()),'und es wird gesagt: '+await karte());await bild('zurueck');
  await sleep(2500);await zeig([T19]);await until(p,()=>G.turn.length>0,9000);ok(await wer()==='Tom'&&J(await turn())==='["T5"]','erster Pfeil von Tom zählt für Tom: '+await wer()+' '+J(await turn()));ok(await p.evaluate(()=>document.getElementById('nachtrag')?.classList.contains('kurz')),'Hinweis wird klein, sobald Tom wirft');await bild('kurz');
  await start();await zeig([X]);await ruhe(700);await tippe(20,3);await zeig([X,Y]);await ruhe(700);await tippe(18,3);await ist(['T20','T18'],'zwei übersehene Pfeile eingetragen');await sleep(1500);await k.evaluate(()=>__cam.wink(1200));await zeig([]);await dran('Tom','mit längerer Hand gezogen: Tom ist von selbst dran, ohne Zwischenfrage');
ok(/Nur 2 Pfeile gezählt.*T20, T18/.test(await karte()),'groß gesagt: '+await karte());
  await zeig([T19]);await ist(['T5'],'Tom hat schon geworfen');const vor=await k.evaluate(()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').length);
  await p.click('[data-act=ntRein]');await p.waitForSelector('#fehltT');await bild('nachtrag');ok(/Maxi: Wo steckte Pfeil 3/.test(await p.textContent('#fehltT')),'Frage nennt Maxi: '+await p.textContent('#fehltT'));await tippe(1,1);
  ok(await until(p,()=>G.ps[0].rem===501-60-54-1,3000),'zwei Tipps: Pfeil 3 zählt für Maxi');ok(await wer()==='Tom'&&J(await turn())==='["T5"]','Tom ist dran und behält seinen Pfeil '+J(await turn()));ok(!await karte(),'Hinweis ist weg');
  ok(await until(k,n=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='hand').length>n,6000,vor),'das Bild von damals kommt mit');ok(await p.evaluate(()=>G.log.length===3&&G.visits.length===1&&G.visits[0].sum===115),'eine Aufnahme mit 115 im Verlauf');
  await zeig([T19,P(3,3)]);await ist(['T5','T3'],'und wirft normal weiter');
  await p.click('#bUndo');await p.click('#bUndo');await p.click('#bUndo');await dran('Maxi','dreimal Rückgängig führt zurück zu Maxi');await ist(['T20','T18','1'],'mit allen drei Pfeilen');

  console.log(' Einer gelesen, einer nicht');
  await start();await zeig([T19]);await ist(['T5'],'Kamera liest T5');await sleep(1200);await zeig([]);await dran('Tom','gezogen: Tom ist dran');ok(/Nur 1 Pfeil gezählt/.test(await karte()),'mit Hinweis');await klick('ntPasst');ok(!await karte(),'„Stimmt so“ schließt ihn');
  await start();await zeig([T19]);await ist(['T5'],'noch einmal: nur einer gezählt');await sleep(1200);await zeig([]);await dran('Tom','gezogen: Tom ist dran');
  await klick('ntRein');await tippe(20,3);ok(await until(p,()=>/Nur 2 Pfeile gezählt.*3. Pfeil/.test(document.getElementById('nachtrag')?.textContent),3000),'einen nachgetragen, der dritte wird angeboten: '+await karte());await klick('ntRein');await tippe(20,3);ok(await until(p,()=>G.ps[0].rem===501-135&&!document.getElementById('nachtrag'),3000),'auch den nachgetragen, alles zählt');ok(await p.evaluate(()=>G.log.length===3),'immer noch eine Aufnahme');
  await tippe(1,1);ok(await wer()==='Tom'&&J(await turn())==='["1"]','danach gehört ein Tipp wieder Tom');await tippe(1,1);await tippe(1,1);await p.click('#bNext');await dran('Maxi','und das Spiel läuft weiter');
  console.log(' Nach einem Pfeil gezogen, der Nächste wirft schon, dann nachgetragen');
  await start();await zeig([T19]);await ist(['T5'],'Kamera liest einen');await sleep(1200);await zeig([]);await dran('Tom','gezogen: Tom ist sofort dran');ok(await until(p,()=>{const e=document.getElementById('nachtrag'),r=e?.getBoundingClientRect();return!!r&&!e.hidden&&r.height>60&&r.top>=0&&r.bottom<=innerHeight&&/Nur 1 Pfeil gezählt.*2. Pfeil eintragen/.test(e.textContent)},1500),'sofort groß im Bild: '+await karte());ok(!await frage(),'keine Zwischenfrage');
  await zeig([P(3,3)]);await ist(['T3'],'Tom wirft');await zeig([P(3,3),P(18,3)]);await ist(['T3','T18'],'und noch einen');const punkte=()=>p.evaluate(()=>JSON.stringify([G.cur,G.ps.map(q=>q.rem),G.turn.map(lab),G.log.map(d=>[d.p,lab(d)]),G.visits.map(v=>[v.p,v.sum])]));
  await klick('ntRein');await tippe(20,3);await until(p,()=>G.ps[0].rem===426,3000);await klick('ntRein');await tippe(1,1);await until(p,()=>G.ps[0].rem===425,3000);
  ok(await punkte()===J([1,[425,501],['T3','T18'],[[0,'T5'],[0,'T20'],[0,'1']],[[0,76]]]),'beide nachgetragen: Punkte und Reihenfolge stimmen, Toms Pfeile bleiben '+await punkte());
  await zeig([P(3,3),P(18,3),P(17,3)]);await ist(['T3','T18','T17'],'Tom wirft zu Ende');await sleep(1200);await zeig([]);await dran('Maxi','Tom zieht: Maxi ist dran');ok(await punkte()===J([0,[425,387],[],[[0,'T5'],[0,'T20'],[0,'1'],[1,'T3'],[1,'T18'],[1,'T17']],[[0,76],[1,114]]]),'am Ende steht alles richtig '+await punkte());ok(!await karte(),'kein Hinweis bei drei Pfeilen');
  console.log(' Nachgetragener Siegpfeil: gewinnt wirklich, mit Statistik und Jubel');
  // fest: Den Pfeil davor hat die Kamera sicher gelesen (1) oder unsicher (.5), dann steht wie bei jedem Sieg „Stimmt nicht?“ da, und gebucht wird drei Sekunden nach dem Jubel
  const sieg=async(rest,legs,fest)=>{await start(undefined,'x01',{start:501,out:2,legs});
    await p.evaluate(r=>{SET.cheer=true;window.__jubel=[];if(!window.__jo){window.__jo=window.cheer;window.cheer=function(q,t){__jubel.push(q.name+' '+t);return __jo.apply(this,arguments)}}G.ps[0].rem=r;G.ps[1].rem=40;saveG();updPlay();const s=me().st;window.__st=[s.m,s.w,s.legsW,s.coH]},rest);
    await zeig([T19]);await ist(['T5'],`Rest ${rest}, ${legs} Leg${legs>1?'s':''}, Lesung ${fest===1?'sicher':'unsicher'}`);await sleep(1200);await zeig([]);await dran('Tom','gezogen: Tom ist dran');await zeig([P(3,3)]);await ist(['T3'],'Tom wirft schon');
    await p.evaluate(c=>{HIST=HIST.map(h=>{const g=JSON.parse(h);for(const d of g.turn)if(d.src==='cam')d.conf=c;return JSON.stringify(g)})},fest);await klick('ntRein');await tippe(20,2)};
  const jub=()=>p.evaluate(()=>__jubel),zahlen=()=>p.evaluate(()=>{const s=me().st;return[s.m,s.w,s.legsW,s.coH].map((v,i)=>v-__st[i])});
  const schluss=async t=>{ok(await until(p,()=>G.over===0&&G.rec&&view==='summary',9000),t+': Maxi hat gewonnen, Ergebnis steht da '+J(await p.evaluate(()=>[G.over,view])));
    ok(J(await p.evaluate(()=>G.log.map(d=>[d.p,lab(d)])))==='[[0,"T5"],[0,"D20"]]','im Verlauf nur T5 und D20 von Maxi, nichts von Tom '+J(await p.evaluate(()=>G.log.map(d=>[d.p,lab(d)]))));
    ok(J(await p.evaluate(()=>G.visits.map(v=>[v.p,v.sum])))==='[[0,55]]','eine Aufnahme mit 55');ok(J(await zahlen())==='[1,1,1,1]','Statistik: ein Match, ein Sieg, ein Leg, ein Checkout '+J(await zahlen()));ok(J(await jub())==='["Maxi Sieg"]','Jubel genau einmal, für Maxi '+J(await jub()));
    if(ZWEI)ok(await until(k,()=>CamLink.devState.gate!=='play',6000),'Kamera-Handy weiß, dass Schluss ist')};
  await sieg(55,1,1);await bild('sieg');await schluss('sicher gelesen');
  await sieg(55,1,.5);ok(await until(p,()=>__jubel.length===1&&!!document.querySelector('#sgJ,#sgN'),4000),'unsicher: Jubel läuft sofort, der Knopf steht da');await sleep(1500);ok(await p.evaluate(()=>G.over===null),'solange der Knopf steht, ist nichts gebucht');{const t=Date.now();ok(await until(p,()=>G.over===0,25000),'danach von selbst gebucht, nach '+((Date.now()-t)/1000).toFixed(1)+' s')};await schluss('unsicher, niemand widerspricht');
  await sieg(55,2,1);ok(await until(p,()=>G.ps[0].legs===1&&G.leg===1&&G.over===null,9000),'zwei Legs: das erste gehört Maxi');ok(await wer()==='Tom'&&!(await turn()).length&&J(await p.evaluate(()=>G.ps.map(q=>q.rem)))==='[501,501]','neues Leg, Tom beginnt frisch '+J(await p.evaluate(()=>[G.cur,G.turn.length,G.ps.map(q=>q.rem)])));
  await zeig([]);await sleep(3500);ok(await wer()==='Tom','Pfeile vom alten Leg gezogen: Tom bleibt dran');await zeig([T19]);await ist(['T5'],'und wirft los');await p.evaluate(()=>{SET.cheer=false});
  console.log(' Nachgetragener Pfeil überwirft');
  {await start();await p.evaluate(()=>{G.ps[0].rem=30;saveG();updPlay()});await zeig([T19]);await ist(['T5'],'Rest 30');await sleep(1200);await zeig([]);await dran('Tom','gezogen: Tom ist dran');await zeig([P(3,3)]);await ist(['T3'],'Tom wirft');await klick('ntRein');await tippe(20,1);
    ok(await until(p,()=>G.ps[0].rem===30&&G.visits[0]?.sum!==15,3000),'überworfen: Maxi bleibt auf 30');await ist(['T3'],'Tom behält seinen Pfeil')}

  console.log(' Unsicher: Kamera hat die Pfeile nie gesehen');
  await start();await tippe(20,3);await sleep(7000);await zeig([T19]);await ist(['T20','T5'],'gezählt');ok(await until(p,()=>/Wirft schon der Nächste/.test(document.getElementById('leerFrage')?.textContent),2000),'und gefragt: '+await frage());await bild('frage');
  await klick('leerJa');await dran('Tom','Ja: Tom ist dran');await ist(['T5'],'und hat den Pfeil');ok(await p.evaluate(()=>G.ps[0].rem===441),'Maxi hat nur seinen');
  await start();await tippe(20,3);await tippe(1,1);await sleep(7000);await zeig([T19]);await ist(['T20','1','T5'],'dritter Pfeil macht die Liste voll');await sleep(1500);ok(/Wirft schon der Nächste/.test(await frage()),'die Frage bleibt trotzdem stehen');
  await zeig([T19,P(3,3)]);await until(p,()=>cur().name==='Tom'&&G.turn.length>1,9000);ok(await wer()==='Tom'&&J(await turn())==='["T5","T3"]','noch einer kommt: beide gehören Tom '+await wer()+' '+J(await turn()));
  await start();await tippe(20,3);await sleep(7000);await zeig([T19]);await until(p,()=>!!document.getElementById('leerFrage'),9000);await klick('leerNein');await sleep(7000);await zeig([T19,P(3,3)]);await ist(['T20','T5','T3'],'Nein: alle drei zählen für Maxi');ok(!await frage(),'und es wird nicht noch einmal gefragt');

  console.log(' Nichts zu früh beenden');
  await start();await tippe(20,3);await sleep(900);await zeig([T19]);await ist(['T20','T5'],'gleich der nächste Pfeil');await sleep(400);ok(!await frage(),'keine Frage');
  await start();await zeig([X]);await ruhe(700);await tippe(20,3);await sleep(8000);await zeig([X,T19]);await ist(['T20','T5'],'lange gewartet, der eingetragene steckt noch');await sleep(400);ok(!await frage()&&await wer()==='Maxi','keine Frage '+await frage());
  await start();await zeig([T19]);await ist(['T5'],'ein Pfeil steckt');await sleep(1500);await k.evaluate(()=>__cam.wink(300));await sleep(3500);ok(await wer()==='Maxi','Abpraller beendet nichts');await zeig([T19,P(3,3)]);await ist(['T5','T3'],'der nächste zählt weiter für Maxi');
  await sleep(1200);await zeig([T19]);await sleep(2500);ok(await wer()==='Maxi'&&(await turn()).length===2,'einen von zweien gezogen: Aufnahme läuft weiter');await zeig([T19,P(20,3)]);await until(p,()=>G.turn.length>2,9000);ok(await wer()==='Maxi'&&J(await turn())==='["T5","T3","T20"]','und der dritte zählt für Maxi '+await wer()+' '+J(await turn()));
  await start();await zeig([T19]);await ist(['T5'],'ein Pfeil steckt');await sleep(1500);await still([]);ok(await until(p,()=>/Sind die Pfeile gezogen/.test(document.getElementById('leerFrage')?.textContent),9000),'fällt heraus, keine Hand: Frage '+await frage());ok(await wer()==='Maxi','nicht weitergeschaltet');await bild('gezogen');
  await klick('leerNein');await sleep(800);await zeig([P(3,3)]);await ist(['T5','T3'],'Ich werfe noch: zählt für Maxi');
  await start();await zeig([X]);await ruhe(700);await p.click('#bNext');await dran('Tom','Weiter getippt, der übersehene Pfeil steckt noch');await sleep(1500);await tippe(20,1);await sleep(900);await zeig([]);await sleep(3500);ok(await wer()==='Tom','jetzt erst gezogen: Tom bleibt dran');

  console.log(' Drei gelesen, Weiter getippt, erst viel später gezogen');
  await start();await zeig([T19]);await ist(['T5'],'erster');await zeig([T19,P(3,3)]);await ist(['T5','T3'],'zweiter');await zeig([T19,P(3,3),P(17,3)]);await ist(['T5','T3','T17'],'dritter');await p.click('#bNext');await dran('Tom','Weiter getippt, alle drei stecken noch');
  await sleep(6500);await zeig([]);ok(!await until(p,()=>!!document.getElementById('leerFrage'),5000),'jetzt erst gezogen: Tom wird nichts gefragt '+await frage());ok(await wer()==='Tom'&&!(await turn()).length&&await p.evaluate(()=>G.log.length===3),'und seine Aufnahme ist unberührt');
  await zeig([X]);await ruhe(700);await sleep(4500);await zeig([]);ok(await until(p,()=>/Nichts erkannt, daneben/.test(document.getElementById('leerFrage')?.textContent),9000),'Toms Pfeil wurde wirklich nicht erkannt: Dann kommt die Frage '+await frage());ok(await wer()==='Tom','und Tom bleibt dran');
  // Dieselbe Meldung, wie js/camlog.js sie gibt, wenn in dieser Aufnahme etwas Ungelesenes steckte und weg ist
  await start();await sleep(3000);await p.evaluate(()=>Cam.gezogen({n:0,hand:0,rest:false,bild:true}));ok(/Nichts erkannt, daneben/.test(await frage()),'Auf den Bildern steckte etwas, gelesen wurde nichts: Auch dann kommt die Frage '+await frage());

  console.log(' Allein und Training');
  await start('allein');await zeig([T19]);await ist(['T5'],'ein Pfeil');await sleep(1200);await zeig([]);ok(await until(p,()=>G.log.length===3,9000),'allein, einen gezogen: ohne Zwischenfrage weiter');ok(!await frage()&&/Nur 1 Pfeil gezählt/.test(await karte()),'mit Hinweis '+await karte());
  await sleep(1500);await zeig([P(3,3)]);await ist(['T3'],'der nächste Pfeil gehört zur neuen Aufnahme');ok(!await frage(),'keine Frage');
  await start('allein');await zeig([T19]);await ist(['T5'],'erster');await zeig([T19,P(3,3)]);await ist(['T5','T3'],'zweiter');await sleep(1200);await zeig([]);ok(await until(p,()=>G.log.length===3,9000),'allein, zwei gezogen: von selbst weiter');ok(/Nur 2 Pfeile gezählt/.test(await karte()),'mit Hinweis '+await karte());
  for(const[m,o]of await p.evaluate(()=>Object.keys(MODES).filter(m=>m!=='x01'&&!MODES[m].multi).slice(0,3).map(m=>[m,{}]))){await start('allein',m,o);await zeig([X]);await ruhe(700);await tippe(20,3);const n=await p.evaluate(()=>G.turn.length);await sleep(1200);await zeig([]);ok(await until(p,()=>G.log.length>0,9000),`Training ${m}: gezogen, es geht weiter (${n} eingetragen)`)}

  console.log(' Gegen den Bot');
  await start('bot');await zeig([X]);await ruhe(700);await tippe(20,3);await sleep(1200);await zeig([]);ok(await until(p,()=>G.log.length>=3,9000),'gezogen: der Bot ist dran');ok(await until(p,()=>G.log.length>=6&&cur().kind!=='bot',20000),'Bot hat geworfen, Maxi ist wieder dran');
  ok(!!await karte(),'Hinweis steht noch, wenn der Bot fertig ist');const b0=await p.evaluate(()=>JSON.stringify([G.ps[1].rem,G.log.slice(3)]));await klick('ntRein');await tippe(20,3);await until(p,()=>G.ps[0].rem===381,3000);ok(await p.evaluate(()=>G.ps[0].rem===381),'zweiter Pfeil nachgetragen');ok(await p.evaluate(()=>JSON.stringify([G.ps[1].rem,G.log.slice(3)]))===b0&&await wer()==='Maxi','die Aufnahme vom Bot ist unverändert, Maxi ist dran');

  console.log(' Beim Suchen und Berichtigen nicht dazwischenfunken');
  await start();await zeig([T19]);await ist(['T5'],'ein Pfeil');await p.click('#fehltK');await sleep(300);await zeig([]);await sleep(3500);ok(await wer()==='Maxi','gezogen, während das Feld gesucht wird: noch nicht weiter');await tippe(20,3);await dran('Tom','eingetragen, dann weiter');ok(/Nur 2 Pfeile/.test(await karte()),'und der dritte wird angeboten');ok(await p.evaluate(()=>G.ps[0].rem===501-15-60),'der Pfeil zählt für Maxi');
}
