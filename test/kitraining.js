// KI trainieren (js/kitraining.js): kein Einfluss auf Spielstände, Prüfen und Berichtigen, geprüft und ungeprüft unterscheidbar in der Sammelbox (nachgestellt),
// Abbruch, Kameraverlust, Spende aus, Speicher voll, kein Netz, zweites Handy, Größen.
// Aufruf: python3 -m http.server 8111 & node -r ./test/ohne-internet.js test/kitraining.js [http://localhost:8111/] [Ordner für Bilder]
const fs=require('fs'),path=require('path');let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8111/',SHOTS=process.argv[3];
const cg=fs.readFileSync(path.join(__dirname,'camgame.js'),'utf8'),src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const{scenes,scene,at,truth,MOCK}=new Function('src',cg.slice(cg.indexOf('const V='),cg.indexOf('let fails=0'))+';return{scenes,scene,at,truth,MOCK}')(src);
let fails=0;const ok=(c,m,x)=>{console.log((c?'  ok   ':'  FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
const nap=ms=>new Promise(r=>setTimeout(r,ms)),SLOW=+(process.env.SLOW||2.5),T='11111111-2222-3333-4444-555555555555';
// Nur diese Speicher darf das Training anfassen: Bilder, Einrichten der Kamera, Zähler der Kopplung, Spende, Verlauf der Seiten. Alles andere muss Zeichen für Zeichen gleich bleiben, auch was die Kamera aus dem Spiel gelernt hat (rec, camShift, camFrage)
const DARF=['camIdx','camVerlauf','sammel','sammelQ','nav','ewSetup','cal','calBy','netz','camFrame','camFrameBox','camlink'];
(async()=>{
  const b=await pw.chromium.launch(),errs=[];
  const neu=async(q='',opt={})=>{const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:SHOTS?2:1,hasTouch:true,isMobile:true,...opt});
    await c.route('**/__f/*',r=>r.fulfill({status:200,body:scenes[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));await c.route(/googleapis|gstatic/,r=>r.abort());await c.addInitScript(MOCK);
    await c.addInitScript(()=>{if(localStorage.getItem('180.tips'))return;localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1,zahlen:1,vorgabe:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
    const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(URL+q);await p.waitForFunction(()=>window.Sammel&&window.CamLog&&window.__sb&&(window.KiTraining||CamLink.dev),null,{timeout:60000});return p};
  const box=p=>p.evaluate(T=>{window.__up=window.__up||[];window.__antwort='ok';const o=__sb.rpc.bind(__sb);__sb.rpc=(f,a)=>{if(!f.startsWith('sammel_'))return o(f,a);if(__antwort==='netz')return Promise.resolve({error:{message:'weg'}});if(f==='sammel_ein')__up.push(a);return Promise.resolve({data:f==='sammel_an'?T:f==='sammel_ein'?__antwort:0})}},T);
  const p=await neu(),E=(f,...a)=>p.evaluate(f,...a);
  const until=async(f,ms=8000,q=p)=>{const t0=Date.now();while(Date.now()-t0<ms*SLOW){if(await q.evaluate(f))return true;await nap(100)}return false};
  const shot=async(n,q=p)=>{if(!SHOTS)return;await q.evaluate(()=>{$('toast').style.visibility='hidden'});await nap(250);await q.screenshot({path:path.join(SHOTS,`kt_${n}.png`)})};
  const text=()=>E(()=>$('app').innerText.replace(/\s+/g,' '));
  const stand=()=>E(D=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!D.includes(k.replace(/^180\./,'')))o[k]=localStorage.getItem(k)}o['*Profile']=JSON.stringify(P);o['*Spiel']=JSON.stringify(G??null);o['*Turnier']=JSON.stringify(T??null);o['*Einstellung']=JSON.stringify(SET);return o},DARF);
  const anders=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
  const dart=(n,m,x={})=>E(([xy,x])=>Cam.w.cb.dart({x:xy[0],y:xy[1],img:[100,100],conf:.95,...x}),[at(n,m),x]),pull=()=>E(()=>Cam.w.cb.takeout()),blind=()=>E(()=>Cam.w.cb.blind());
  const act=(a,x='')=>p.click(`#app [data-act=${a}]${x}`);

  await E(()=>{$('eName').value='Maxi';ACT.esave()});await nap(300);await box(p);
  // Ein volles Profil: Statistik, Verlauf, Münzen, Aufgaben, Turnier und ein laufendes Spiel mitten in der Aufnahme
  await E(()=>{const w=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};startGame('x01',{start:101,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}]);w([[20,1],[20,1],[1,1]]);w([[20,3]]);let i=0;while(G.over===null&&i++<30)w([[1,1],[1,1],[1,1]])});await nap(2500);
  await E(()=>{Object.assign(me(),{coins:777,xp:1234});saveP();T={mode:'ko',o:{start:501,out:2,legs:1},players:['Maxi','Probe'],pp:{Maxi:{kind:'p',pid:me().id,name:'Maxi'},Probe:{kind:'g',name:'Probe'}},rounds:[[{a:'Maxi',b:'Probe',w:null}]]};store.set('tour',T);startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}]);throwDart({n:20,m:3},'tap');go('home')});await nap(500);
  await E(t=>{store.set('cal',{w:960,h:540,pts:t})},truth);

  console.log('1) Einstieg, Kamera noch aus');
  await E(()=>go('train'));await nap(200);await act('kiTraining');await nap(200);let t=await text();
  ok(await E(()=>view==='kitraining')&&/KI trainieren/i.test(t)&&/Zählt für nichts/.test(t),'vom Training aus zu öffnen',t);ok(/Würfe spenden ist aus/.test(t),'Spende aus steht klar da');await shot('1_start_aus');
  const ganzVor=await stand();
  await act('ktLos','[data-id=dunkel]');await nap(300);ok(await E(()=>view==='camera'),'ohne Kamera geht es zuerst zur Einrichtung');
  await E(k=>__cam.show(k),scene([]));await p.click('[data-act=camOn]');await nap(1500);await p.click('[data-act=camOk]');await nap(400);
  ok(await E(()=>view==='kitraining'&&KiTraining.state().phase==='wurf'&&KiTraining.state().ziel==='dunkel'),'danach läuft die gewählte Serie',await E(()=>[view,KiTraining.state()]));

  ok(!anders(ganzVor,await stand()).length,'Einrichten ändert keinen Spielstand',anders(ganzVor,await stand()));
  // Was die Kamera im Spiel gelernt hat, muss das Training überstehen: volle Lernaufnahmen, ein Versatz und Antworten zur Nachfrage
  await E(()=>{const k=store.get('ewSetup',0);REC.length=0;for(let i=0;i<80;i++)REC.push({id:'r'+i,t:k+1+i,x:3,y:130,lab:'20',read:'20',true:null,status:'ohne',img:null});recSave();store.set('camShift',{k,dx:-1.5,dy:.5,n:60,up:2});store.set('camFrage',{z:{pfeile:40,verdeckt:9,gefragt:8,bestaetigt:6,korrigiert:2},l:Array.from({length:80},(_,i)=>({i:'f'+i,n:2,q:1,f:0,ok:i%4>0}))})});
  const lern=()=>E(()=>JSON.stringify([CamLearn.s,CamFrage.grenze(),REC])),lernVor=await lern();let vor=await stand();ok(/-1.5/.test(lernVor)&&vor['180.camFrage']&&vor['180.rec'],'Vergleich kennt Versatz, Nachfrage und Lernaufnahmen');
  console.log('2) Gerenderte Kamera: lesen, bestätigen, ziehen');
  ok(await until(()=>Cam.st==='ready'),'Kamera bereit');ok(await until(()=>$('camPill').textContent.trim()==='Kamera sieht zu',3000),'oben steht „Kamera sieht zu“',await E(()=>$('camPill').textContent));
  const zeig=async l=>{const B=[];for(const[n,m,da]of l){B.push(at(n,m,da||0));await E(k=>__cam.show(k),scene(B));if(!await until(`KiTraining.state().D.length===${B.length}`))return false;await nap(300)}return true};
  ok(await zeig([[20,3,-4],[19,1,2],[5,1]]),'drei Pfeile gesehen',await E(()=>KiTraining.state().D));t=await text();ok(/T20.*19.*5/.test(t)&&/Stimmt alles/.test(t),'gelesen und Frage da',t);await shot('2_pruefen');
  await act('ktOk');await nap(200);t=await text();ok(/Pfeile ziehen/.test(t)&&/T20.*19/.test(t)&&await until(()=>$('camPill').textContent.trim()==='Pfeile ziehen',3000),'nach dem Bestätigen: Pfeile ziehen, auch oben',t);await shot('2_ziehen');
  await E(k=>__cam.show(k),scene([]));ok(await until(()=>KiTraining.state().nr===2),'Ziehen führt von selbst zur nächsten Aufnahme');
  await E(()=>CamLog.wait());let a=await E(async()=>{const i=CamLog.liste().at(-1);const o=await CamLog.hole(i.id);return{ueb:o.ueb,gepr:o.gepr,d:o.d.filter(q=>q.k!=='bild').map(q=>[q.read,q.true,q.ok])}});
  ok(a.ueb==='dunkel'&&a.gepr===1&&JSON.stringify(a.d)==='[["T20",null,true],["19",null,true],["5",null,true]]','Aufnahme trägt: geübt, geprüft, jeder Pfeil stimmt',a);
  ok(await until(()=>Cam.st==='ready'),'Kamera wieder bereit');ok(await zeig([[20,1],[1,1],[18,1]]),'zweite Aufnahme gesehen');
  await act('ktWahl','[data-i="1"]');await shot('2_berichtigen');ok(await E(()=>document.querySelectorAll('.kt-a button').length===4),'vier Vorschläge');
  {const q=await E(()=>{const r=document.querySelector('.kt-b svg').getBoundingClientRect(),[x,y]=aimPoint({n:1,m:3});return[r.left+r.width*(x+226)/452,r.top+r.height*(226-y)/452]});await p.mouse.click(...q)}await nap(150);
  ok(await E(()=>lab(KiTraining.state().D[1].w)==='T1'),'zweiter Tipp auf die Scheibe berichtigt');
  await act('ktWahl','[data-i="2"]');await act('ktKein');await nap(100);ok(await E(()=>KiTraining.state().D.length===2),'kein Pfeil: raus');
  await act('ktDurch');await act('ktOk');await E(k=>__cam.show(k),scene([]));ok(await until(()=>KiTraining.state().nr===3),'dritte Aufnahme');await E(()=>CamLog.wait());
  a=await E(async()=>{const o=await CamLog.hole(CamLog.liste().at(-1).id);return{ueb:o.ueb,gepr:o.gepr,d:o.d.filter(q=>q.k!=='bild').map(q=>[q.read,q.true,q.ok])}});
  ok(a.gepr===1&&JSON.stringify(a.d)==='[["20",null,true],["1","T1",false],["18","kein",false]]','berichtigt und kein Pfeil stehen dabei',a);

  console.log('3) Ziehen ohne Bestätigen, Pfeil fehlt, nicht erkannt');
  ok(await until(()=>Cam.st==='ready'),'Kamera bereit');ok(await zeig([[7,1],[16,1],[8,1]]),'dritte Aufnahme gesehen');await E(k=>__cam.show(k),scene([]));await until(()=>KiTraining.state().gezogen);
  ok(await E(()=>KiTraining.state().schritt==='pruefen'),'gezogen ohne Antwort: Die Frage bleibt stehen');await until(()=>Cam.st==='ready');await E(k=>__cam.show(k),scene([at(20,1)]));ok(await until(()=>KiTraining.state().nr===4&&KiTraining.state().D.length===1),'neuer Pfeil: nächste Aufnahme');await E(()=>CamLog.wait());
  a=await E(async()=>{const l=CamLog.liste();for(const i of l.slice().reverse()){const o=await CamLog.hole(i.id);if(o.d.some(q=>q.read==='16'))return{ueb:o.ueb,gepr:o.gepr??null,ok:o.d.map(q=>q.ok??null)}}});ok(a?.ueb==='dunkel'&&a.gepr===null&&a.ok.every(q=>q===null),'nicht bestätigt: als geübt, aber nicht als geprüft gespeichert',a);
  await act('ktFehlt');await shot('3_fehlt');await E(k=>__cam.show(k),scene([at(20,1)]));{const q=await E(()=>{const r=document.querySelector('.kt-b svg').getBoundingClientRect(),[x,y]=aimPoint({n:16,m:2});return[r.left+r.width*(x+226)/452,r.top+r.height*(226-y)/452]});await p.mouse.click(...q)}await nap(200);
  ok(await E(()=>KiTraining.state().D.length===2&&lab(KiTraining.state().D[1].w)==='D16'),'Pfeil fehlt: zwei Tipps');await blind();await nap(100);t=await text();ok(/Pfeil 3.*Wo steckt er/.test(t)&&await E(()=>KiTraining.state().foc===2),'nicht erkannter Pfeil: gleich nach dem Feld gefragt',t);
  await act('ktKein');await dart(9,1);await act('ktOk');await act('ktZogen');ok(await E(()=>KiTraining.state().nr===5),'Weiter geht auch von Hand, wenn die Kamera das Ziehen nicht meldet');
  await E(()=>CamLog.wait());a=await E(async()=>{for(const i of CamLog.liste().slice().reverse()){const o=await CamLog.hole(i.id),q=o.d.find(q=>q.k==='hand');if(q)return{ueb:o.ueb,t:q.true,ok:q.ok,s:q.sicht}}});ok(a?.t==='D16'&&a.ueb==='dunkel'&&a.ok===false,'das Bild zum fehlenden Pfeil ist dabei',a);
  await E(k=>__cam.show(k),scene([]));await until(()=>Cam.st==='ready');for(const n of[1,2,3])await dart(n,1);await act('ktOk');await pull();await nap(300);t=await text();ok(await E(()=>KiTraining.state().phase==='ende')&&/15 Pfeile/i.test(t)&&/9 richtig gelesen 3 berichtigt 3 nicht bestätigt/.test(t),'Abschluss ehrlich gezählt',t);ok(/bleiben auf (deinem|dem) Handy/.test(t),'Spende aus: Bilder bleiben auf dem Handy',t);await shot('3_ende');

  console.log('4) Kein Einfluss aufs Spiel');
  let nach=await stand(),d=anders(vor,nach);ok(!d.length,'nach einer ganzen Serie sind alle Spielstände gleich ('+Object.keys(vor).length+' verglichen)',d.map(k=>[k,vor[k]?.slice(0,120),nach[k]?.slice(0,120)]));
  ok(await lern()===lernVor,'Versatz, Grenze fürs Nachfragen und Lernaufnahmen gleich: Das Spiel liest genauso weiter');
  ok(['180.profiles','180.game','*Profile','*Spiel','*Turnier'].filter(k=>k in vor).length>=3&&/777/.test(vor['*Profile'])&&/501/.test(vor['*Spiel'])&&/Probe/.test(vor['*Turnier']),'verglichen wurde ein volles Profil mit Spiel und Turnier',Object.keys(vor));
  await act('ktFertig');await nap(200);ok(await E(()=>view==='train'),'Fertig führt zurück');
  // Abbruch mitten drin, auf jedem Weg nach draußen
  for(const[w,f]of[['Aufhören',()=>act('ktEnde')],['Zurück-Taste',()=>p.goBack()],['Startseite',()=>E(()=>go('home'))]]){await E(()=>go('train'));await nap(400);await act('kiTraining');await act('ktLos','[data-id=eng]');await nap(200);await dart(20,1);await dart(5,1);await act('ktWahl','[data-i="0"]');await act('ktFeld');await f();await nap(500);
    nach=await stand();d=anders(vor,nach);ok(!d.length&&await E(()=>!KiTraining.laeuft()),`Abbruch über ${w}: nichts verändert`,d);await pull();await nap(200);d=anders(vor,await stand());ok(!d.length,`${w}: Pfeile danach gezogen, das laufende Spiel merkt nichts`,d)}
  await E(()=>go('train'));await nap(300);await act('kiTraining');await dart(20,1);await pull();d=anders(vor,await stand());ok(!d.length,'Wurf auf der Startseite vom Training: zählt nicht ins laufende Spiel',d)
  await E(()=>go('game'));await nap(300);ok(await E(()=>G.turn.length===1&&G.ps.length===2&&lab(G.turn[0])==='T20'),'das laufende Spiel geht genau da weiter');
  await E(()=>throwDart({n:1,m:1},'tap'));ok(anders(vor,await stand()).length>0,'Gegenprobe: Ein echter Wurf im Spiel fällt dem Vergleich auf');await E(()=>ACT.undo?.());await E(()=>go('home'));await nap(300);vor=await stand();

  console.log('5) Wenig Licht, Kameraverlust');
  await E(()=>go('train'));await nap(300);await act('kiTraining');await E(()=>{window.__li=Cam.licht;Cam.licht=()=>[2,.1]});await act('ktLos','[data-id=dunkel]');await nap(3500);ok(await E(()=>CamLicht.lage().kurz==='zu dunkel'&&$('camPill').textContent.trim()==='Kamera sieht zu'&&!document.querySelector('.kt-hilfe')),'wenig Licht ist hier gewollt: Schild bleibt bei „Kamera sieht zu“',await E(()=>[CamLicht.lage(),$('camPill').textContent]));await act('ktEnde');await act('ktLos','[data-id=doppel]');ok(await until(()=>$('camPill').textContent.trim()==='Zu dunkel',4000),'in anderen Übungen warnt das Schild weiter',await E(()=>$('camPill').textContent));await E(()=>{Cam.licht=__li});await act('ktEnde');
  await E(()=>go('train'));await nap(300);await act('kiTraining');await act('ktLos','[data-id=doppel]');await nap(200);await dart(20,2);await E(()=>Cam.lostStream());ok(await until(()=>$('camPill').textContent.trim()==='Kamera braucht Hilfe'&&!!document.querySelector('.kt-hilfe button'),6000),'oben „Kamera braucht Hilfe“, unten der Knopf dazu',await text());await shot('5_hilfe');
  await p.click('.kt-hilfe button');ok(await until(()=>Cam.on&&!document.querySelector('.kt-hilfe')),'neu gestartet, Hinweis weg');ok(await E(()=>KiTraining.state().D.length===1&&KiTraining.state().nr===1),'die Aufnahme ist noch da');await act('ktEnde');await nap(200);d=anders(vor,await stand());ok(!d.length,'Spielstände gleich',d);

  console.log('6) Sammelbox: geprüft und ungeprüft kommen unterscheidbar an');
  await E(()=>{CL.user={id:'u1'};go('train')});await nap(200);await act('kiTraining');await act('sammel');await nap(200);await E(()=>{CL.user={id:'u1'};document.querySelector('#modal [data-act=saAn]').click()});if(!await until(()=>Sammel.on,3000))console.log('  Einschalten:',await E(()=>[!!CL.user,$('toast').textContent]));await nap(300);ok(await E(()=>Sammel.on&&view==='kitraining')&&!/Würfe spenden ist aus/.test(await text()),'hier einschalten, Hinweis verschwindet',await text());await shot('6_start_an');
  await E(()=>Sammel.jetzt());await E(()=>{__up.length=0});await E(k=>__cam.show(k),scene([]));await E(()=>Cam.rearm());await act('ktLos','[data-id=dunkel]');ok(await until(()=>Cam.st==='ready'),'Kamera bereit');
  await zeig([[20,1],[3,1],[11,1]]);await act('ktOk');await E(k=>__cam.show(k),scene([]));await until(()=>KiTraining.state().nr===2);await until(()=>Cam.st==='ready');await zeig([[17,1],[2,1],[10,1]]);await act('ktEnde');await nap(300);t=await text();ok(/nächsten Training/.test(t)&&/noch nicht sofort/.test(t),'ehrlich: hilft beim nächsten Training',t);
  await nap(3000);await E(()=>CamLog.wait());await E(()=>Sammel.jetzt());a=await E(()=>__up.map(({p_d:o,p_token:k})=>({k,ueb:o.ueb,gepr:o.gepr??null,soll:o.soll.length,d:o.d.filter(q=>q.k!=='bild').map(q=>[q.read,q.ok??null]),name:JSON.stringify(o).includes('Maxi')})));
  const g1=a.find(q=>q.d.some(z=>z[0]==='11')),g2=a.find(q=>q.d.some(z=>z[0]==='17'));ok(g1?.gepr===1&&g1.ueb==='dunkel'&&g1.d.every(z=>z[1]===true)&&g1.k===T,'bestätigt kommt als geprüft an',a);ok(g2&&g2.gepr===null&&g2.ueb==='dunkel'&&g2.d.every(z=>z[1]===null),'nicht bestätigt kommt ohne Prüfzeichen an',a);
  ok(a.every(q=>!q.soll&&!q.name),'ohne Zettel vom Spiel daneben und ohne Namen',a);
  ok(await E(()=>__up.every(u=>Object.keys(u.p_d).every(k=>Sammel.was.some(w=>w[1].split(' ').includes(k))))),'jedes Feld steht unter „Was genau?“',await E(()=>[...new Set(__up.flatMap(u=>Object.keys(u.p_d)))].filter(k=>!Sammel.was.some(w=>w[1].split(' ').includes(k)))));

  console.log('7) Speicher voll, kein Netz');
  for(const[w,re]of[['voll',/Speicher.*voll/],['netz',/[Kk]ein Netz/]]){await E(w=>{__antwort=w;if(w==='netz'){Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false})}},w);await E(()=>go('train'));await nap(200);await act('kiTraining');await E(k=>__cam.show(k),scene([]));await E(()=>Cam.rearm());await act('ktLos','[data-id=frei]');await until(()=>Cam.st==='ready');await zeig([[20,1],[12,1],[14,1]]);await act('ktOk');await nap(3000);await E(()=>CamLog.wait());await act('ktEnde');await nap(300);if(w==='voll'){await E(()=>Sammel.jetzt());await nap(900)}t=await text();
    ok(re.test(t)&&/warten/.test(t)&&await E(()=>Sammel.stand().offen)>0,w==='voll'?'voller Speicher: Bilder warten, steht da':'kein Netz: Bilder warten, steht da',[t,await E(()=>Sammel.stand())]);if(w==='voll'){await E(()=>{__antwort='ok'});await E(()=>Sammel.jetzt())}}
  await E(()=>{delete navigator.onLine;__antwort='ok'});d=anders(vor,await stand());ok(!d.length,'Spielstände immer noch gleich',d);

  console.log('8) Größen');
  const K=[['320x568',320,568],['320x693',320,693],['393',393,852],['ipad',820,1180],['ipadq',1180,820],['quer',852,393],['pc',1440,900]];
  await E(()=>go('train'));await nap(200);await act('kiTraining');for(const[n,w,h]of K){await p.setViewportSize({width:w,height:h});await nap(200);ok(await E(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.kt button')].every(e=>e.offsetHeight>=48&&e.scrollWidth<=e.clientWidth+1)),`${n}: Start passt`);await shot('8_start_'+n)}
  const mass=()=>E(()=>{const r=e=>e.getBoundingClientRect(),B=r(document.querySelector('.kt-b svg'));return{b:Math.round(B.width),breit:document.documentElement.scrollWidth-innerWidth,unten:[...document.querySelectorAll('.kt button,.kt-b svg')].filter(e=>r(e).bottom>innerHeight+1||r(e).top<0).map(e=>e.textContent.slice(0,20)||'Scheibe'),klein:[...document.querySelectorAll('.kt button')].filter(e=>r(e).height<43.5||e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),
    ueber:[...document.querySelectorAll('.kt button')].filter(e=>{const q=r(e);return q.right>B.left+2&&q.left<B.right-2&&q.bottom>B.top+2&&q.top<B.bottom-2}).map(e=>e.textContent)}});
  const MIN={'320x568':180,'320x693':230,393:340,ipad:560,ipadq:560,quer:250,pc:560};
  await p.setViewportSize({width:393,height:852});await act('ktLos','[data-id=dunkel]');await dart(20,3);const S=[];S.push(['werfen',null]);S.push(['pruefen',async()=>{await dart(5,1);await dart(20,1)}]);S.push(['berichtigen',()=>act('ktWahl','[data-i="1"]')]);S.push(['ziehen',async()=>{await act('ktFeld');await act('ktOk')}]);S.push(['ende',()=>act('ktEnde')]);
  for(const[s,f]of S){if(f)await f();for(const[n,w,h]of K){await p.setViewportSize({width:w,height:h});await nap(250);if(s==='ende'){ok(await E(()=>document.documentElement.scrollWidth<=innerWidth&&(!document.querySelector('.kt-dank')||!document.querySelector('.kt-k')||(()=>{const a=document.querySelector('.kt-z2').getBoundingClientRect(),b=document.querySelector('.kt-k').getBoundingClientRect();return a.bottom<=b.top||a.right<=b.left||a.left>=b.right})())&&[...document.querySelectorAll('.kt button')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().bottom<=(($('nav').getBoundingClientRect().top>innerHeight/2)?$('nav').getBoundingClientRect().top:innerHeight)+1)),`${n}: ${s} passt, Knöpfe ganz zu sehen`,await E(()=>[$('nav').getBoundingClientRect().toJSON(),[...document.querySelectorAll('.kt-k button')].map(e=>e.getBoundingClientRect().bottom)]))}else{const m=await mass();ok(m.breit<=0&&!m.unten.length&&!m.klein.length&&!m.ueber.length&&m.b>=MIN[n],`${n}: ${s} ohne Rollen, Scheibe ${m.b}`,m)}await shot(`8_${s}_${n}`)}await p.setViewportSize({width:393,height:852});await nap(100)}

  console.log('9) Zweites Handy als Kamera');
  await E(()=>{Cam.stop();go('train')});await nap(200);await E(()=>CamLink.pair());const code=await E(()=>CamLink.main.room),c=await neu('?cam='+code);await box(c);
  await c.evaluate(t=>{store.set('cal',{w:960,h:540,pts:t})},truth);await c.evaluate(k=>__cam.show(k),scene([]));await c.evaluate(()=>ACT.clDStart());await nap(1500);await c.evaluate(()=>ACT.camOk());
  ok(await until(()=>CamLink.main.st?.armed===true),'Kamera-Handy verbunden und eingerichtet');await E(()=>{closeModal();go('train')});await nap(200);vor=await stand();const cVor=await c.evaluate(()=>[localStorage.getItem('180.camFrage'),localStorage.getItem('180.rec'),localStorage.getItem('180.camShift')].join());await act('kiTraining');await act('ktLos','[data-id=draht]');
  ok(await until(()=>CamLink.devState.gate==='play'&&CamLink.devState.wst==='ready',8000,c),'Kamera-Handy zählt',await c.evaluate(()=>[CamLink.devState.gate,CamLink.devState.wst]));ok(await until(()=>Sammel.on,8000,c),'es spendet unter der Nummer des Spielhandys');await c.evaluate(()=>Sammel.jetzt());await c.evaluate(()=>{__up.length=0});
  const B=[];for(const[n,m]of[[20,1],[4,1],[13,1]]){B.push(at(n,m));await c.evaluate(k=>__cam.show(k),scene(B));ok(await until(`KiTraining.state().D.length===${B.length}`),`Pfeil ${B.length} kommt an`);await nap(300)}
  await act('ktWahl','[data-i="1"]');await act('ktFeld');const wahr=await E(()=>lab(KiTraining.state().D[1].w));await act('ktOk');ok(await until(()=>CamLog.liste().some(x=>x.ok),6000,c),'Bestätigung kommt am Kamera-Handy an');await c.evaluate(k=>__cam.show(k),scene([]));ok(await until(()=>KiTraining.state().nr===2),'Ziehen kommt an');
  await nap(2500);await c.evaluate(()=>CamLog.wait());await c.evaluate(()=>{const g=CamLink.devState.gate;CamLink.devState.gate='idle';return Sammel.jetzt().finally(()=>{CamLink.devState.gate=g})});a=await c.evaluate(()=>__up.map(({p_d:o,p_token:k})=>({k,ueb:o.ueb,gepr:o.gepr??null,dev:o.dev,d:o.d.filter(q=>q.k!=='bild').map(q=>[q.read,q.true,q.ok??null])})));
  ok(a.some(q=>q.k===T&&q.ueb==='draht'&&q.gepr===1&&q.dev===1&&JSON.stringify(q.d)===JSON.stringify([['20',null,true],['4',wahr,false],['13',null,true]])),'kommt vom Kamera-Handy als geprüft in die Sammelbox',a);
  for(const[n,m]of[[20,1],[4,1]]){B.push(at(n,m))}B.splice(0,3);await until(()=>CamLink.devState.wst==='ready',8000,c);for(const k of[1,2]){await c.evaluate(k=>__cam.show(k),scene(B.slice(0,k)));await until(`KiTraining.state().D.length===${k}`)}await act('ktEnde');await act('ktFertig');await c.evaluate(k=>__cam.show(k),scene([]));await nap(4000);d=anders(vor,await stand());ok(!d.length,'Spielstände gleich, auch mit zweitem Handy und Ziehen nach dem Schluss',d);ok(cVor===await c.evaluate(()=>[localStorage.getItem('180.camFrage'),localStorage.getItem('180.rec'),localStorage.getItem('180.camShift')].join()),'das Kamera-Handy hat fürs Spiel nichts dazugelernt');await shot('9_kamerahandy',c);
  await c.evaluate(()=>{Cam.licht=()=>[2,.1]});await E(()=>go('train'));await nap(200);await act('kiTraining');await act('ktLos','[data-id=dunkel]');ok(await until(()=>document.querySelector('.cl-run')?.dataset.z==='sieht',6000,c),'wenig Licht gewollt: auch das Kamera-Handy bleibt bei „Kamera sieht zu“',await c.evaluate(()=>document.querySelector('.cl-run')?.dataset.z));
  await act('ktEnde');await act('ktLos','[data-id=doppel]');ok(await until(()=>document.querySelector('.cl-run')?.dataset.z==='finster',6000,c),'in anderen Übungen warnt es');await act('ktEnde');
  ok(!errs.length,'keine Seitenfehler',errs);console.log(fails?`${fails} Prüfungen fehlgeschlagen`:'alles grün');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
