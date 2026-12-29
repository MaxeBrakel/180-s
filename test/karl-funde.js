// Gegenlesen vom Paket: Gast nach abgebrochenem Start, Text im Pausenfenster, Titel beim Koppeln bleibt oben, Kamera verrutscht.
// Aufruf: node -r ./test/ohne-internet.js test/karl-funde.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
// Statt fester Wartezeit: wartet, bis der Zustand da ist. Kommt er in 8 s nicht, ist die Prüfung durchgefallen
// Vorstellung der Spieler wegtippen, erst danach geht es weiter
const ruhig=p=>bis(p,()=>{const e=document.getElementById('pcStage');e?.click();return!e&&!document.body.classList.contains('intro')});
// Tippen, bis der Finger an der Seite ankommt: Chromium schluckt selten einen Tipp gleich nach dem Neuzeichnen, dann kommt dort gar nichts an
const tipp=async(p,q)=>{await p.evaluate(()=>{window.__da=0;addEventListener('click',()=>window.__da=1,{capture:true,once:true})});for(let i=0;i<4;i++){await p.tap(q);if(await p.waitForFunction(()=>window.__da,null,{timeout:700,polling:20}).then(()=>1,()=>0))return}};
const bis=(p,fn)=>p.waitForFunction(fn,null,{timeout:8000,polling:50}).then(()=>true,()=>false);
(async()=>{const b=await chromium.launch();
for(const[w,h]of[[320,568],[393,460],[844,390],[1180,820]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.route(/supabase\.co\//,r=>r.abort());
  await c.addInitScript(()=>localStorage.setItem('180.tips','{"home":1,"play":1,"game":1,"pad":1,"vorgabe":1}'));const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>ok(false,'Seitenfehler '+e.message));console.log(w+'x'+h);
  let ja=false;p.on('dialog',d=>ja?d.accept():d.dismiss());
  await p.goto(U);await p.fill('#eName','Ben');await p.tap('[data-act=esave]');await p.evaluate(()=>{go('play');startGame('x01',{start:501,out:'double',legs:1},[{kind:'p',pid:me().id,name:me().name}]);G.over=null;go('play')});
  // 1. Start abgebrochen: Tom steht in der Liste, das Feld ist leer, der zweite Versuch startet
  await p.fill('#guest','Tom');await tipp(p,'[data-act=start]');
  ok(await bis(p,()=>view==='play'&&$('guest').value===''&&SETUP.parts.some(q=>q.name==='Tom')&&$('app').innerText.includes('Tom')),'abgebrochen: Tom steht in der Liste, das Feld ist frei');
  ja=true;await tipp(p,'[data-act=start]');ok(await bis(p,()=>view==='game'&&G.ps.map(q=>q.name).join()==='Ben,Tom'),'zweiter Versuch: Ben und Tom spielen');await ruhig(p);
  // 2. Zu wenige für K.-o.: Die Meldung bleibt stehen
  await p.evaluate(()=>{G=null;go('play');SETUP.parts=SETUP.parts.slice(0,1);SETUP.mode='x01';SETUP.fmt='ko';go('play')});await p.fill('#guest','Tom');await tipp(p,'[data-act=start]');
  ok(await bis(p,()=>/mindestens drei/.test($('setMsg').textContent)&&$('app').innerText.includes('Tom')),'K.-o. zu zweit: Meldung steht da, Tom in der Liste');
  // 3. Pausenfenster über Zurück
  await p.evaluate(()=>{SETUP.fmt='single';startGame('x01',{start:501,out:'double',legs:1},[{kind:'p',pid:me().id,name:me().name}])});await bis(p,()=>view==='game'&&G?.over===null);await ruhig(p);
  await p.goBack().catch(()=>{});ok(await bis(p,()=>/Spiel unterbrechen/.test($('modal').innerText.replace(/\s+/g,' ').replace(/SPIEL UNTERBRECHEN/i,'Spiel unterbrechen'))&&$('modal').innerText.includes('Dein Spielstand bleibt gespeichert')),'Zurück im Spiel: Titel und Text passen zusammen');
  // 4. Koppeln: Titel bleibt beim Scrollen oben
  await p.evaluate(()=>{closeModal();ACT.clPair()});await bis(p,()=>$('modal').firstElementChild?.querySelector('h2')&&$('modal').querySelector('.mo-x'));
  // Gescrollt und zur Ruhe gekommen: sechs gleiche Messungen hintereinander
  await bis(p,()=>{const d=$('modal').firstElementChild;if(d.scrollTop<200)d.scrollTop=200;const k=[d.scrollTop,d.getBoundingClientRect().top,d.querySelector('h2').getBoundingClientRect().top].join();window.__r=k===window.__k?(window.__r||0)+1:0;window.__k=k;return __r>5});
  const t=await p.evaluate(()=>{const d=$('modal').firstElementChild,a=d.getBoundingClientRect(),h=d.querySelector('h2').getBoundingClientRect(),x=d.querySelector('.mo-x').getBoundingClientRect();return{oben:Math.round(h.top-a.top),h:h.height,frei:h.right<=x.left+1,quer:d.scrollWidth-d.clientWidth,s:d.scrollTop}});
  ok(t.oben>=-1&&t.oben<40&&t.h>0&&t.frei&&t.quer<=0,'Koppeln: Titel und × bleiben oben '+JSON.stringify(t));if(O)await p.screenshot({path:`${O}/${w}-koppeln.png`});await c.close()}
{const p=await b.newPage();await p.goto(U);await p.waitForFunction(()=>window.KamZ);const z=await p.evaluate(()=>{const f=(gate,ms)=>KamZ.handy({armed:true,netz:true,w:'shift',gate,ms});return[f('',3000),f('play',3000),f('',500)]});
  ok(z.join()==='hilfe,hilfe,bereit','Kamera-Handy: verrutscht wird auch ohne Spiel groß gesagt, ein kurzer Ruck nicht '+z);
  // Dasselbe am Bildschirm: was groß auf dem Kamera-Handy steht, Farbe und Satz darunter. Der Zustand wird gesetzt und sofort gezeichnet, ohne echte Kamera
  await p.setViewportSize({width:320,height:568});await p.goto(U+'?cam=123456');await p.waitForFunction(()=>window.CamLink?.dev&&view==='camlink');
  const zeig=o=>p.evaluate(o=>{const D=CamLink.devState,n=Date.now();if(!Cam.stream){Cam.stream=new MediaStream();Cam.on=true}Object.assign(D,{conn:'on',main:true,bye:false,hbT:n,wst:o.w,wstT:n-o.ms,gate:o.gate,w:{lichtSt:{fest:o.licht||0,pegel:.5}}});if(!$('clRun'))go('camlink');CamLink.zeichne();
    const g=$('clDBig'),q=g.getBoundingClientRect(),a=e=>getComputedStyle(e);return{t:g.textContent,sub:$('clDSub').textContent,z:$('clRun').dataset.z,farbe:a($('clRun')).getPropertyValue('--kz').trim(),da:q.width>0&&q.height>0&&q.left>=0&&q.right<=innerWidth&&a(g).visibility==='visible'&&g.scrollWidth<=g.clientWidth+1}},o);
  for(const[o,wort,satz,n]of[[{w:'shift',ms:3000,gate:''},'Kamera braucht Hilfe',/Stell es fest hin/,'verrutscht ohne Spiel'],[{w:'shift',ms:3000,gate:'play'},'Kamera braucht Hilfe',/Stell es fest hin/,'verrutscht im Spiel'],[{w:'shift',ms:500,gate:''},'Kamera bereit',/Starte das Spiel/,'kurzer Ruck'],
    [{w:'ready',ms:0,gate:'play'},'Kamera sieht zu',/Deine Pfeile zählen/,'im Spiel'],[{w:'ready',ms:0,gate:'play',licht:1},'Kamera etwas dunkel',/Lampe/,'wenig Licht'],[{w:'ready',ms:0,gate:'play',licht:2},'Zu dunkel',/Lampe/,'zu dunkel'],[{w:'pull',ms:0,gate:'play',licht:1},'Pfeile ziehen',/Danach/,'Ziehen geht vor']]){const e=await zeig(o);
    ok(e.t===wort&&satz.test(e.sub)&&e.da,`Kamera-Handy, ${n}: „${e.t}“, ${e.sub}`);if(O)await p.screenshot({path:`${O}/handy-${e.z}-${o.gate||'ohne'}.png`})}
  // Die Kamera kommt nicht weiter: Der Knopf muss trotz Sperre zu treffen sein. Ist die Scheibe nicht zu erkennen, wird beim ersten Tippen nicht gelernt
  await p.evaluate(()=>{const D=CamLink.devState,n=Date.now();window.__arm=0;Cam.arm=()=>{__arm++};Cam.pts=Vision.ref.map(([x,y])=>[160+x/2,120-y/2]);work.width=320;work.height=240;Object.assign(D,{hbT:n,wst:'blocked',wstT:n,gate:'play',locked:true,link:{state:'on',send(){}},w:{haengt:()=>true,lichtSt:{fest:0,pegel:1}}});CamLink.zeichne()});if(O)await p.screenshot({path:`${O}/handy-haengt.png`});const k=await p.evaluate(()=>{const D=CamLink.devState,
    b=$('clDNeu'),r=b.getBoundingClientRect(),da=r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;b.click();const eins=__arm;b.click();const zwei=__arm;const sub=$('clDSub').textContent;D.w.haengt=()=>false;CamLink.zeichne();return{da,eins,zwei,sub,weg:b.hidden}});
  ok(k.da&&k.eins===0&&k.zwei===1&&k.weg&&/Neu lernen/.test(k.sub),'Kamera-Handy kommt nicht weiter: Knopf über der Sperre, erst Absage, dann wird gelernt '+JSON.stringify(k))}
await b.close();console.log(f?f+' Fehler':'Alles gut');process.exit(f?1:0)})();
