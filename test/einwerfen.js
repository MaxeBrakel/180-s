// Einwerfen (js/einwerfen.js): Ablauf richtig, Korrektur über große Flächen, ohne Rückmeldung, Überspringen, Abschalten,
// Zurück-Taste, zwei Spieler, Einlernen mit Zwischenstand, Kamera-Handy (Hauptgerät), Korrektur-Auswahl im Spiel, Breite 360 und 390.
// Die ersten beiden Abläufe gehen über die gerenderte Kamera aus test/camgame.js, der Rest meldet Pfeile direkt an die Kamera-Rückrufe.
// Aufruf: python3 -m http.server 8111 & node test/einwerfen.js [http://localhost:8111/] [Ordner für Screenshots]
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8111/',SHOTS=process.argv[3];
// Szene und künstliche Kamera aus test/camgame.js übernehmen
const cg=fs.readFileSync(path.join(__dirname,'camgame.js'),'utf8'),src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const{scenes,scene,at,truth,MOCK}=new Function('src',cg.slice(cg.indexOf('const V='),cg.indexOf('let fails=0'))+';return{scenes,scene,at,truth,MOCK}')(src);
let fails=0;const ok=(c,m,x)=>{console.log((c?'  ok   ':'  FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
const SLOW=+(process.env.SLOW||2.5);
(async()=>{
  const b=await pw.chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  await ctx.route('**/__f/*',r=>r.fulfill({status:200,body:scenes[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));
  await ctx.route(/supabase\.co|googleapis|gstatic/,r=>r.abort());await ctx.addInitScript(MOCK);
  const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
  const E=(f,...a)=>p.evaluate(f,...a),nap=ms=>p.waitForTimeout(ms);
  const until=async(f,ms=8000)=>{const t0=Date.now();while(Date.now()-t0<ms*SLOW){if(await E(f))return true;await nap(100)}return false};
  const shot=async n=>SHOTS?(await E(()=>{$('toast').style.visibility='hidden'}),await nap(200),await p.screenshot({path:path.join(SHOTS,`einwerfen_${n}.png`)})):0;
  const text=()=>E(()=>$('app').innerText.replace(/\s+/g,' '));
  // Starten wie ein Mensch: echter Tipp auf Anwerfen, dann eine halbe Sekunde. So lange ist dieselbe Stelle gegen Doppeltipps gesperrt.
  // Ein Start ohne Finger (ACT.start) sperrte sonst die zuletzt getippte Stelle, zum Beispiel "15 Pfeile"
  const start=async()=>{await E(()=>go('play'));await nap(200);await p.tap('#app [data-act=start]');await nap(500)};
  const setup=(names=[])=>E(n=>{G=null;saveG();SETUP={...defSetup(),start:301,parts:[{kind:'p',pid:me().id,name:me().name},...n]};go('home')},names).then(()=>nap(400));// der Verlauf springt verzögert zurück
  const dart=(n,m,x={})=>E(([xy,x])=>Cam.w.cb.dart({x:xy[0],y:xy[1],img:[100,100],conf:.95,...x}),[at(n,m),x]);
  const pull=()=>E(()=>Cam.w.cb.takeout());
  const rearm=()=>E(()=>ACT.camera()).then(()=>nap(200)).then(()=>E(()=>ACT.camOk())).then(()=>nap(300));
  const wide=async(w,what)=>{await p.setViewportSize({width:w,height:w===360?740:844});await nap(150);
    const r=await E(()=>({over:document.documentElement.scrollWidth-innerWidth,low:[...document.querySelectorAll('.fx button,.ew .btn-acc,.fx-row button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<55.5).map(e=>e.textContent),
      cut:[...document.querySelectorAll('.fx button,.ew button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)}));
    ok(r.over<=0&&!r.low.length&&!r.cut.length,`Breite ${w}: ${what} passt, Flächen mindestens 56 px`,r)};

  await p.goto(URL);await E(()=>{localStorage.clear();localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  await p.reload();await p.waitForFunction(()=>window.Nav&&Nav.state().ready&&document.getElementById('eName'),null,{timeout:60000});
  await E(()=>{$('eName').value='Maxi';ACT.esave()});await nap(300);

  console.log('1) Ohne Kamera und bei Übungen kein Einwerfen');
  await setup();await start();ok(await E(()=>view==='game'),'ohne Kamera geht es direkt ins Spiel');
  await E(t=>{store.set('cal',{w:960,h:540,pts:t});G=null;saveG();camFrom='home';go('camera')},truth);await E(k=>__cam.show(k),scene([]));
  await p.click('[data-act=camOn]');await nap(1500);await p.click('[data-act=camOk]');await nap(300);ok(await E(()=>Cam.on),'Kamera eingerichtet');
  await E(()=>pracStart('bobs'));ok(await E(()=>view==='game'),'Übung startet direkt');

  console.log('2) Gerenderte Kamera: drei Pfeile richtig, dann ins Spiel');
  await setup();const before=await E(()=>JSON.stringify([me().st,me().coins,me().xp,me().q]));
  await start();ok(await E(()=>view==='einwerfen'&&G===null),'Einwerfen vor dem Spiel, Spiel noch nicht angelegt');
  await wide(360,'Start');await wide(390,'Start');
  ok(await until(()=>Cam.st==='ready'),'Kamera bereit');await p.click('[data-act=ewGo][data-n="3"]');
  const board=[];
  for(const[n,m,da,w]of[[20,3,-4,'T20'],[19,1,2,'19'],[5,1,0,'5']]){board.push(at(n,m,da));await E(k=>__cam.show(k),scene(board));const k=board.length;
    ok(await until(`Einwerfen.state()?.D.length===${k}`),`Pfeil ${k} gesehen`);const t=await E(()=>document.querySelector('.ew-read .ew-big')?.textContent);
    ok(k===3||t===w,`groß angezeigt: ${w}`,t);if(k===1){await shot('1_gelesen');ok(await E(()=>!document.querySelector('.fx-ok')),'keine Bestätigung verlangt')}await nap(300)}
  await nap(200);let t=await text();ok(/3 von 3/.test(t)&&/Pfeile ziehen/.test(t),'Bilanz 3 von 3, Hinweis zum Ziehen',t);
  await E(k=>__cam.show(k),scene([]));ok(await until(()=>view==='game'&&!!G),'Ziehen führt von selbst ins Spiel');
  let r=await E(()=>({ew:me().ew,turn:G.turn.length,log:G.log.length,rec:REC.slice(-3).map(q=>[q.read,q.true,q.status,!!q.img])}));
  ok(r.ew?.n===1&&r.ew.d===3&&r.ew.ok===3&&r.ew.fix===0&&r.ew.pl.length===3&&r.ew.plen>110&&r.ew.plen<190,'am Profil gespeichert',r.ew);
  ok(r.turn===0&&r.log===0,'keine Pfeile im Spiel',r);ok(before===await E(()=>JSON.stringify([me().st,me().coins,me().xp,me().q])),'Statistik, Münzen, XP, Aufgaben unverändert');
  ok(r.rec.every(q=>q[1]===null&&q[2]==='ohne'&&q[3]),'Lernaufnahmen: ohne Änderung nicht als bestätigt vermerkt',r.rec);
  ok(await until(()=>Cam.st==='ready'),'Kamera im Spiel bereit');await E(k=>__cam.show(k),scene([at(20,1)]));ok(await until(()=>G.turn.length===1&&lab(G.turn[0])==='20'),'erster Spielpfeil zählt normal');
  await E(k=>__cam.show(k),scene([]));await nap(2500);
  await setup();await start();ok(await E(()=>view==='game'),'gleicher Aufbau: kein zweites Mal gefragt');

  console.log('2b) Kamera-Datei');
  ok(await E(()=>CamLog.fixes()===0),'ohne Änderung wird nichts gesichert');
  await E(async()=>{const r=REC.filter(q=>q.read==='19').at(-1);recMark(r.id,{n:3,m:1});await CamLog.wait();window.__f=null;navigator.canShare=()=>true;Object.defineProperty(navigator,'share',{configurable:true,value:async o=>{window.__f=o.files[0]}});await CamLog.send()});
  await p.click('[data-act=camLogGo]');const kf=JSON.parse(await E(()=>__f.text()));if(process.env.DATEI)require('fs').writeFileSync(process.env.DATEI,JSON.stringify(kf));
  ok(kf.aufnahmen.length>=1&&kf.aufnahmen[0].d.length===3&&kf.aufnahmen[0].d[1].read==='19'&&kf.aufnahmen[0].d[1].true==='3'&&kf.aufnahmen[0].d[0].true===null&&[kf.aufnahmen[0].leer,...kf.aufnahmen[0].d.map(q=>q.b)].every(u=>/^data:image\/jpeg/.test(u)&&u.length>3000),'Datei: leere Scheibe, drei Bilder, gelesen und richtig',kf.aufnahmen.map(q=>q.d.map(z=>[z.read,z.true,z.b.length])));
  await p.click('[data-act=camLogDel]');await nap(300);ok(await E(()=>CamLog.fixes()===0),'Aufnahmen gelöscht');await E(()=>{const r=REC.filter(q=>q.read==='19').at(-1);r.true=null;r.status='ohne'});

  console.log('3) Korrektur, Pfeillänge, ohne Rückmeldung');
  await setup();await rearm();await start();ok(await E(()=>view==='einwerfen'),'nach neuem Einrichten wieder angeboten');
  await dart(20,3,{plen:150});ok(await E(()=>Einwerfen.state().phase==='throw'),'gleich werfen startet Kurz');
  let a=await E(()=>[...document.querySelectorAll('.fx [data-how=alt]')].map(q=>q.textContent));ok(a.length===4&&['20','D20'].every(q=>a.includes(q)),'vier Vorschläge, Einfach und Doppel derselben Zahl dabei',a);
  await wide(360,'Auswahl');await wide(390,'Auswahl');
  await p.click('.fx [data-how=alt]:text-is("20")');await nap(100);
  await dart(1,1,{plen:152});await p.click('[data-fx=num]');await wide(360,'Zahlen');ok(await E(()=>document.querySelector('.fx [data-n="0"]').getBoundingClientRect().bottom<=innerHeight),'Zahlenauswahl ohne Scrollen');await shot('2_anderes_feld');
  await p.click('.fx [data-n="18"]');await wide(360,'Ring');await p.click('.fx [data-m="2"]');await wide(390,'Bild');
  await dart(7,1,{plen:148,conf:.4});
  ok(await E(()=>Einwerfen.state().phase==='end'),'ohne Eingabe sofort übernommen');
  t=await text();ok(/1 von 3/.test(t)&&!/Rückmeldung/.test(t)&&/Kamera neu einrichten/i.test(t),'Bilanz mit Hinweis',t);await wide(360,'Bilanz');await wide(390,'Bilanz');await shot('3_bilanz');
  r=await E(()=>({ew:me().ew,rec:REC.slice(-3).map(q=>[q.read,q.true,q.status,q.plen])}));
  ok(r.ew.n===2&&r.ew.d===6&&r.ew.ok===4&&r.ew.fix===2&&r.ew.none===0,'gelesen und geändert getrennt',r.ew);
  ok(r.ew.log.length===2&&r.ew.log[0].r==='T20'&&r.ew.log[0].w==='20'&&Math.abs(r.ew.log[0].y-103)<1&&r.ew.log[1].w==='D18','Korrekturen mit Koordinaten',r.ew.log);
  ok(r.ew.pl.length===4&&r.ew.pl[3]===148&&!r.ew.pl.some(v=>v===150||v===152),'Pfeillänge nur aus richtig gelesenen',r.ew.pl);
  ok(JSON.stringify(r.rec)===JSON.stringify([['T20','20','korrigiert',150],['1','D18','korrigiert',152],['7',null,'ohne',148]]),'Lernaufnahmen mit Status',r.rec);
  await p.click('.ew-slots [data-i="2"]');await p.click('.fx [data-how=alt]');ok(await E(()=>me().ew.fix===3&&me().ew.ok===3),'nachträglich ändern in der Bilanz');
  await p.click('[data-act=ewCam]');await nap(300);ok(await E(()=>view==='camera'),'Kamera neu einrichten');await p.click('[data-act=camOk]');await nap(300);
  ok(await E(()=>view==='einwerfen'&&Einwerfen.state().phase==='intro'&&!Einwerfen.state().D.length),'danach neues Einwerfen');
  await dart(3,1);await dart(3,1);ok(await E(()=>Einwerfen.state().D[0].st==='ok'),'Pfeil gilt ohne Bestätigung');
  await p.click('[data-act=ewMiss]');await p.click('.fx [data-n="17"]');await p.click('.fx [data-m="1"]');await nap(100);ok(await E(()=>me().ew.miss===1),'fehlender Pfeil von Hand gemeldet');

  console.log('4) Überspringen mit steckenden Pfeilen');
  await E(()=>{window.__re=0;const f=Cam.rearm;Cam.rearm=function(){window.__re++;return f.apply(this,arguments)}});
  await p.click('[data-act=ewSkip]');await nap(200);ok(await E(()=>view==='game'&&G.turn.length===0&&window.__re===0),'ein Tipp ins Spiel, Erkennung läuft weiter');
  await pull();ok(await E(()=>G.log.length===0&&G.turn.length===0),'Ziehen danach zählt nicht als Aufnahme');

  console.log('5) Zurück-Taste');
  await setup();await rearm();await E(()=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name}]);throwDart({n:20,m:1},'tap');go('home')});await nap(400);await E(()=>go('play'));await nap(200);await p.click('[data-act=start]');await nap(200);
  ok(await E(()=>view==='einwerfen'),'Einwerfen offen');await dart(20,3);
  await p.goBack().catch(()=>{});await nap(500);ok(await E(()=>view==='play'&&!Einwerfen.active()&&G.turn.length===1&&G.o.start===501),'Zurück: Auswahl, altes Spiel unberührt',await E(()=>view));
  await p.goForward().catch(()=>{});await nap(400);ok(await E(()=>view!=='einwerfen'&&!!$('app').innerText),'Vorwärts öffnet kein leeres Einwerfen',await E(()=>view));
  await start();await nap(200);await E(()=>settingsModal());await p.goBack().catch(()=>{});await nap(300);ok(await E(()=>view==='einwerfen'&&$('modal').hidden),'offener Dialog schließt zuerst');
  await p.click('[data-act=camPill]').catch(()=>{});await E(()=>{if(view!=='camera')ACT.camera()});await nap(300);await p.goBack().catch(()=>{});await nap(400);ok(await E(()=>view==='einwerfen'),'Zurück aus der Kamera: Einwerfen');
  await p.click('[data-act=ewSkip]');await nap(400);await p.goBack().catch(()=>{});await nap(400);ok(await E(()=>view==='game'&&!$('modal').hidden),'im Spiel danach: Pausenmenü');await E(()=>closeModal());

  console.log('6) Zwei Spieler, Satzformat bleibt erhalten');
  await setup([{kind:'g',name:'Tom'},{kind:'bot',bot:3,name:'Bot'}]);await rearm();await E(()=>{Object.assign(SETUP,{lm:'ft',ln:3,sets:2})});await start();
  ok(/Maxi/i.test(await text())&&await E(()=>Einwerfen.state().who.length===2),'Maxi zuerst, Bot wirft nicht ein');
  for(let i=0;i<3;i++){await dart(20,1)}ok(/Weiter mit Tom/i.test(await text()),'Knopf zum nächsten Spieler');
  await pull();ok(await until(()=>Einwerfen.state()?.i===1,5000),'nach dem Ziehen ist Tom dran');
  await dart(20,1);await p.click('[data-act=ewSkip]');await nap(200);
  r=await E(()=>({v:view,ps:G.ps.length,sets:G.o.sets,legs:G.o.legs,n:me().ew.n}));ok(r.v==='game'&&r.ps===3&&r.sets===2&&r.legs===3,'Spiel mit allen und richtigem Format',r);

  console.log('6b) Anwerfen antippen, nach einer halben Sekunde 15 Pfeile antippen');
  {const v=p.viewportSize();for(const[w,h]of[[320,568],[390,844],[768,1024],[1180,820]]){await p.setViewportSize({width:w,height:h});await setup();await rearm();await start();const f='[data-act=ewGo][data-n="15"]';await p.locator(f).scrollIntoViewIfNeeded();
    const b=await p.locator(f).boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await nap(150);const z=await E(()=>{const q=Einwerfen.state();return[view,q?.phase,q?.len]});ok(JSON.stringify(z)==='["einwerfen","throw",15]',`${w}x${h}: 15 Pfeile läuft`,z)}
    await p.setViewportSize(v);await E(()=>go('home'));await nap(400)}

  console.log('7) Einlernen mit Zwischenstand');
  await setup();await rearm();await start();const d0=await E(()=>me().ew.d);await until(()=>Cam.st==='ready');await p.click('[data-act=ewGo][data-n="15"]');
  for(let k=0;k<2;k++){for(let i=0;i<3;i++)await dart(20-k,1);ok(/Pfeile ziehen/.test(await text())||await E(()=>$('ewSt').textContent.includes('ziehen')),`Aufnahme ${k+1}: ziehen`);await pull()}
  t=await text();ok(/6 von 15/.test(t)&&/Wirf Pfeil 7/.test(t),'Fortschritt 6 von 15',t);
  await p.goBack().catch(()=>{});await nap(400);ok(await E(d=>me().ew.d===d+6&&me().ew.learn.n===6,d0),'Abbruch: Zwischenstand gespeichert');
  await start();t=await text();ok(/6 von 15/.test(t)&&/noch 9 Pfeile/.test(t)&&await E(()=>document.querySelector('.ew-los').dataset.n==='15'),'Fortsetzen angeboten',t);await p.click('[data-act=ewGo][data-n="15"]');
  for(let i=0;i<9;i++){await dart(20,1);if(i%3===2)await pull()}ok(await E(()=>Einwerfen.state()?.phase==='end'&&document.querySelectorAll('.ew-slots button').length===9),'am Ende alle Pfeile zum Ändern');await shot('5_einlernen');await p.click('[data-act=ewNext]');ok(await until(()=>view==='game',4000),'nach 15 Pfeilen ins Spiel');ok(await E(d=>me().ew.d===d+15&&me().ew.learn.n===15,d0),'15 Pfeile gezählt');

  console.log('7b) Lernen aus Änderungen');
  // Kamera liest immer 3 mm zu weit rechts: zwei Pfeile landen dadurch im falschen Feld und werden geändert
  r=await E(()=>{const k=Date.now()-1;store.set('ewSetup',k);store.set('camShift',null);REC.length=0;const f=(x,y,w)=>{const h=hitAt(x,y),id=recShot({x,y,img:[100,100],conf:.9},h);if(w)recMark(id,w)};REC.forEach(q=>q.t=k+5);
    const t0=Date.now;Date.now=()=>k+10;for(const[a,rr]of[[0,130],[40,135],[90,60],[126,140],[180,130],[216,60],[270,135],[310,60],[340,130],[200,140]])f(rr*Math.sin(a*Math.PI/180)+3,rr*Math.cos(a*Math.PI/180));
    const vor=[...CamLearn.s];f(21.5+0,129.5,{n:20,m:1});const eins=[...CamLearn.s];f(21.8,134,{n:20,m:1});const nach=[...CamLearn.s];const info=CamLearn.info();f(-23,129,{n:20,m:1});const gegen=[...CamLearn.s];store.set('ewSetup',k+99);const neu=[...CamLearn.s];Date.now=t0;return{vor,eins,nach,gegen,neu,info}});
  ok(!r.vor[0]&&!r.eins[0]&&!r.eins[1],'eine Änderung allein verschiebt nichts',r);ok(r.nach[0]<0&&r.nach[0]>=-5,'zwei gleiche Änderungen: Versatz nach links',r);ok(/Gelernt/.test(r.info),'wird angezeigt',r.info);ok(!r.neu[0]&&!r.neu[1],'neu eingerichtet: Versatz weg',r);
  await E(()=>{REC.length=0;store.set('camShift',null)});

  console.log('8) Im Spiel: Kamera-Pfeil antippen');
  await E(()=>{Cam.w.cb.dart({x:0,y:103,img:[100,100],conf:.95})});await p.click('#turn [data-i="0"]');await nap(100);
  ok(await E(()=>!!$('fixSheet')&&$('board').checkVisibility()),'Auswahl und Scheibe zugleich');ok(await E(()=>{const f=$('fixSheet').getBoundingClientRect(),b=$('board').getBoundingClientRect(),t=$('turn').getBoundingClientRect();return f.bottom<=t.top&&(f.bottom<=b.top||f.right<=b.left)}),'Auswahl verdeckt weder Scheibe noch Pfeile');ok(await E(()=>['T20','D20','20'].every(l=>[...document.querySelectorAll('#fixSheet [data-fx=take]')].some(b=>lab({n:+b.dataset.n,m:+b.dataset.m})===l))),'alle Ringe der Zahl');await wide(360,'Auswahl im Spiel');await wide(390,'Auswahl im Spiel');if(process.env.EXTRA)await shot('4_spiel');
  {const q=await E(()=>{const r=$('board').getBoundingClientRect(),[x,y]=aimPoint({n:7,m:3});return[r.left+r.width*(x+226)/452,r.top+r.height*(226-y)/452]});await p.mouse.click(...q)}await nap(100);   // zweiter Tipp: das Feld auf der Scheibe
  ok(await E(()=>lab(G.turn[0])==='T7'&&G.turn[0].src==='fix'&&sel===null&&REC.at(-1).true==='T7'&&REC.at(-1).status==='korrigiert'&&$('board').checkVisibility()),'Feld übernommen, Lernaufnahme korrigiert');
  await E(()=>throwDart({n:20,m:1,x:0,y:130},'tap'));await p.click('#turn [data-i="1"]');ok(await E(()=>!!$('fixSheet')&&$('board').checkVisibility()),'getippter Pfeil: gleiche Auswahl');await p.click('#fixSheet [data-fx=weg]');ok(await E(()=>G.turn.length===1&&lab(G.turn[0])==='T7'&&sel===null),'Kein Pfeil: nur dieser ist weg');await E(()=>throwDart({n:20,m:1,x:0,y:130},'tap'));

  console.log('8b) Nie erkannter Pfeil: zwei Felder nacheinander, es gilt das letzte');
  await setup();await rearm();await start();await until(()=>Cam.st==='ready');await p.click('[data-act=ewGo][data-n="3"]');
  {const nie=()=>E(()=>{Cam.w.cb.blind();Cam.w.note('unklar',{D:1})}),feld=async(i,n)=>{if(await E(()=>Einwerfen.state().foc)!==i)await p.click(`.ew-slots [data-i="${i}"]`);await p.click(`.fx [data-n="${n}"]`);await p.click('.fx [data-m="1"]');await nap(150)},da=()=>E(()=>CamLog.V.flatMap(v=>v.d).filter(q=>q.k==='unklar').slice(-2).map(q=>q.true));
   await nie();await feld(0,17);await nie();await feld(1,3);await feld(0,9);const q=await da();ok(JSON.stringify(q)==='["9","3"]','jedes Feld am richtigen Bild, geändert zählt das letzte',q)}
  await E(()=>go('home'));await nap(300);

  console.log('9) Zweites Handy als Kamera (Hauptgerät)');
  await E(()=>{Cam.stop();let cb,ps;window.supabase={createClient:()=>({removeChannel(){},channel:()=>{const c={on(k,o,f){if(k==='broadcast')cb=f;else ps=f;return c},subscribe(f){setTimeout(()=>f('SUBSCRIBED'));return c},track:async()=>{},presenceState:()=>({x:[{role:'cam'}]}),send:m=>{window.__sent=window.__sent||[];window.__sent.push(m.payload)}};return c}})};
    window.__rx=q=>cb({payload:{from:'cam',cid:'c1',...q}});CamLink.open('123456');setTimeout(()=>ps(),50)});await nap(300);
  await E(()=>__rx({k:'st',seq:0,armed:false,w:'setup'}));await E(()=>__rx({k:'st',seq:0,armed:true,w:'ready'}));
  await setup();await start();ok(await E(()=>view==='einwerfen'),'Einwerfen auch mit dem Kamera-Handy');await nap(500);ok(await E(()=>__sent.some(q=>q.k==='hb'&&q.gate==='play')),'Kamera-Handy wird scharf geschaltet');
  const ev=(seq,e)=>E(([seq,e])=>__rx({k:'ev',seq,e:{at:Date.now(),...e}}),[seq,e]);
  await ev(1,{t:'dart',n:20,m:3,x:0,y:103,plen:160});await ev(1,{t:'dart',n:20,m:3,x:0,y:103,plen:160});ok(await E(()=>Einwerfen.state().D.length===1&&!!document.querySelector('.fx [data-how=alt]')),'Pfeil kommt genau einmal an, Auswahl auf dem Hauptgerät');
  await p.click('.fx [data-how=alt]');await ev(2,{t:'blind'});ok(/Nicht erkannt/.test(await text()),'nicht verorteter Pfeil: Feld wählen');await p.click('.fx [data-n="25"][data-m="1"]');
  await ev(3,{t:'dart',n:1,m:1,x:40,y:130});await ev(4,{t:'pull'});await nap(200);ok(/1 von 3/.test(await text()),'Bilanz',await text());
  r=await E(()=>REC.slice(-2).map(q=>[q.read,q.status,q.img]));ok(r[0][1]==='korrigiert'&&r[1][1]==='ohne'&&r[0][2]===null,'Lernaufnahme ohne Bild',r);

  console.log('10) Dauerhaft abschalten');
  await E(()=>ACT.ewAgain());await p.click('[data-act=ewOff]');await nap(200);ok(await E(()=>view==='game'&&store.get('settings').warm===false),'aus und direkt ins Spiel');
  await E(()=>{CamLink.open('654321')});await nap(300);await E(()=>{__rx({k:'st',seq:0,armed:true,w:'ready'})});await setup();await start();ok(await E(()=>view==='game'),'wird nicht mehr angeboten');
  await E(()=>settingsModal());ok(await E(()=>!!document.querySelector('#modal [data-k=warm]')),'Schalter in den Einstellungen');
  ok(!errs.length,'keine Seitenfehler',errs);
  console.log(fails?`${fails} Prüfungen fehlgeschlagen`:'alles grün');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
