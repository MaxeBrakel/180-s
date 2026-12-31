// Kamera einrichten ohne Unruhe: Die gefundene Lage übersteht Antippen und Wackeln, gesucht wird nur, wenn die Scheibe wirklich woanders steht.
// Nachgebaute Kamera mit Zoom, hochkant wie am iPhone. Aufruf: node test/einrichten.js http://localhost:8099/ [Ordner für Bilder]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),a=src.indexOf('function camera('),b=src.indexOf('const cases=[]');
const W=2880,H=2160,R={bull:6.35,outer:15.9,t1:99,t2:107,d1:162,d2:170};let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const {camera,render}=new Function('V','W','H','gauss',src.slice(a,b)+';return{camera,render}')({R},W,H,gauss);
const URL0=process.argv[2]||'http://localhost:8099/',OUT=process.argv[3];let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++};
const cam=camera(20,6,1500,0,.74),raw=Buffer.from(render(cam,1,2,[],0).buffer);
const MOCK=({W,H,off})=>{const cw=1080,ch=1440,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const cx=cv.getContext('2d'),src=document.createElement('canvas');src.width=W;src.height=H;let z=1;
  // Alle Wege in Bildpunkten bei Zoom 2.4, dort füllt die Scheibe das Bild
  const M=window.__k={off,amp:0,bis:0,dauer:1,a:0,dx:0,dy:0,hand:0,zoom:0,such:0,txt:0,pfeil:0};
  M.lage=n=>{const t=n/1000;let x=M.dx+M.amp*(Math.sin(t*13.8)+.4*Math.sin(t*23)),y=M.dy+M.amp*.4*Math.sin(t*18);if(n<M.bis){const r=M.a*(M.bis-n)/M.dauer;x+=r*Math.sin(t*19.5);y+=r*.8*Math.sin(t*27)}return[x,y]};
  M.auf=(X,Y)=>{const[x,y]=M.lage(performance.now()),k=.625,w=H*.75/z,h=H/z;return[(X-(W-w)/2+M.off+x*k)/w*cw,(Y-(H-h)/2+y*k)/h*ch]};
  const malen=()=>{const n=performance.now(),k=.625,w=H*.75/z,h=H/z;for(let i=0;i<4;i++){const[x,y]=M.lage(n-i*8);cx.globalAlpha=1/(i+1);cx.fillStyle='rgb(150,140,125)';cx.fillRect(0,0,cw,ch);cx.drawImage(src,(W-w)/2-M.off-x*k,(H-h)/2-y*k,w,h,0,0,cw,ch)}cx.globalAlpha=1;
    if(M.hand){cx.fillStyle='rgb(150,105,80)';cx.beginPath();cx.ellipse(560,760,300,190,.5,0,7);cx.fill();cx.fillRect(640,760,330,700)}
    // Pfeile in Bildpunkten der Kamera, dunkler Schaft und breiter Flight
    for(const[px,py]of M.pfeile||[]){cx.save();cx.translate(px,py);cx.rotate(.35);cx.fillStyle='rgb(60,75,190)';cx.fillRect(-9,0,18,190);cx.fillRect(-42,150,84,110);cx.restore()}
    if(M.dunkel){cx.fillStyle='rgba(0,0,0,.93)';cx.fillRect(0,0,cw,ch)}};
  window.__load=async()=>{src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(await(await fetch('/__b')).arrayBuffer()),W,H),0,0)};setInterval(malen,50);
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{const s=cv.captureStream(20),t=s.getVideoTracks()[0];t.getCapabilities=()=>({zoom:{min:1,max:8,step:.1}});t.getSettings=()=>({width:cw,height:ch,zoom:z});t.applyConstraints=async q=>{const v=q.zoom??q.advanced?.[0]?.zoom;if(v&&v!==z){z=v;M.zoom++;malen()}};return s},enumerateDevices:async()=>[]}})};
(async()=>{const br=await chromium.launch(),err=[];
 const auf=async({off=0,w=402,h=714}={})=>{const c=await br.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>err.push(e.message));
  await p.route('**/__b',r=>r.fulfill({body:raw,contentType:'application/octet-stream'}));await p.addInitScript(MOCK,{W,H,off});await p.goto(URL0);await p.waitForFunction(()=>typeof Cam!=='undefined'&&window.CamAuto);await p.evaluate(()=>__load());
  await p.evaluate(()=>{let l='';setInterval(()=>{const t=$('camMsg')?.textContent||l;if(t!==l){l=t;__k.txt++}},30);const f=drawCam;window.__leiste=[];camFrom='home';go('camera');ACT.camOn()});return p};
 const da=(p,re=/Scheibe erkannt/)=>p.waitForFunction(r=>new RegExp(r).test($('camMsg')?.textContent||''),re.source,{timeout:20000});
 const P=await(async()=>{const p=await auf(),r=await p.evaluate(()=>Vision.ref);await p.context().close();return r.map(([x,y])=>cam.proj([x,y,0]))})();
 // Abstand zwischen Netz und wahrer Scheibe in Bildpunkten, im selben Bild
 const st=p=>p.evaluate(P=>{const q=P.map(([x,y])=>__k.auf(x,y));return{on:Cam.on,view,zoom:__k.zoom,txt:__k.txt,ab:Math.max(...Cam.pts.map((c,i)=>Math.hypot(c[0]-q[i][0]*work.width/1080,c[1]-q[i][1]*work.height/1440))),msg:$('camMsg')?.textContent||''}},P);
 const ruck=(p,a,ms,dx=0,dy=0)=>p.evaluate(([a,ms,dx,dy])=>Object.assign(__k,{a,dauer:ms,bis:performance.now()+ms,dx,dy}),[a,ms,dx,dy]);
 // Ist das Netz im Augenblick des Tippens zufällig genau, geht es sofort weiter. Geprüft wird das Warten: tippen, wenn es gerade daneben liegt
 const tippDaneben=p=>p.evaluate(()=>new Promise(r=>{const t=setInterval(()=>{if(CamAuto.sitzt())return;clearInterval(t);document.querySelector('[data-act=camOk]').click();r()},15)}));
 const tipp=p=>p.evaluate(()=>{document.querySelector('[data-act=camOk]').click()});

 console.log('Gefunden, tippen, Bild ruckelt, kommt fast zurück');
 {const p=await auf();await da(p);await p.waitForTimeout(2600);const v=await st(p);ok(v.ab<6,`Netz sitzt, ${v.ab.toFixed(1)} Bildpunkte daneben`);
  await ruck(p,70,1600,4,3);await p.waitForTimeout(130);await tipp(p);await p.waitForTimeout(150);const w=await st(p);
  if(!w.on)ok(/Lass das Handy ruhig stehen/.test(w.msg),'sagt sofort, dass es wartet: '+w.msg);
  const vorher=await p.evaluate(()=>{const t=__k.bis;return performance.now()<t});await p.waitForFunction(()=>Cam.on,null,{timeout:9000}).catch(()=>{});const s=await st(p);
  ok(vorher&&s.on&&s.view!=='camera','übernommen');ok(s.ab<6,`Einrichtung steht noch, Netz ${s.ab.toFixed(1)} Bildpunkte daneben`);ok(s.zoom===v.zoom,'Zoom nicht verstellt');await p.context().close()}

 console.log('Gefunden, Handy wackelt ohne Tippen');
 {const p=await auf();await da(p);await p.waitForTimeout(2600);const v=await st(p);await ruck(p,70,2000,2,2);await p.waitForTimeout(6000);const s=await st(p);
  ok(s.txt===v.txt&&s.zoom===v.zoom&&s.ab<6,`kein neuer Hinweis (${s.txt-v.txt}), kein Zoom (${s.zoom-v.zoom}), Netz ${s.ab.toFixed(1)} daneben`);
  // Gegenprobe: jetzt steht das Handy wirklich anders
  await ruck(p,60,700,330,-60);await p.waitForTimeout(500);const m=await p.evaluate(()=>new Promise(r=>{const l=[];const i=setInterval(()=>l.push($('camMsg').textContent),30);setTimeout(()=>{clearInterval(i);r([...new Set(l)])},9000)}));const q=await st(p);
  ok(q.ab<6,`Handy verschoben: neu gefunden, Netz ${q.ab.toFixed(1)} daneben`);ok(m.some(t=>/^Suche|nicht frei|Zoom ein/.test(t)),'und „Scheibe erkannt“ steht nicht weiter da: '+m.map(t=>t.slice(0,28)).join(' | '));
  if(OUT)await p.screenshot({path:path.join(OUT,'verschoben.png')});await p.context().close()}

 console.log('Verschoben und gleich getippt');
 {const p=await auf();await da(p);await p.waitForTimeout(2600);await ruck(p,60,900,170,30);await p.waitForTimeout(150);await tipp(p);await p.waitForFunction(()=>Cam.on,null,{timeout:10000}).catch(()=>{});const s=await st(p);ok(s.on&&s.ab<6,`übernommen, Netz liegt auf der neuen Stelle, ${s.ab.toFixed(1)} daneben`);await p.context().close()}

 console.log('Hand vor der Scheibe beim Tippen');
 {const p=await auf();await da(p);await p.waitForTimeout(2600);const v=await st(p);await p.evaluate(()=>{__k.hand=1});
  // Auf langsamen Geräten kommt das Bild später an. Getippt wird erst, wenn die Hand auch im gelesenen Bild ist
  const hand=()=>{const i=wx.getImageData(Math.round(560*work.width/1080),Math.round(760*work.height/1440),1,1).data;return Math.abs(i[0]-150)<12&&Math.abs(i[1]-105)<12&&Math.abs(i[2]-80)<12};
  await p.waitForFunction(hand,null,{polling:50});await tipp(p);await p.waitForTimeout(2500);const w=await st(p);ok(!w.on&&await p.evaluate(hand),'mit Hand davor nicht übernommen: '+w.msg.slice(0,50));
  await p.evaluate(()=>{__k.hand=0});await p.waitForFunction(()=>Cam.on,null,{timeout:9000}).catch(()=>{});const s=await st(p);ok(s.on&&s.ab<6&&s.zoom===v.zoom,`danach von selbst übernommen, Netz ${s.ab.toFixed(1)} daneben`);await p.context().close()}

 console.log('Pfeil fliegt, während auf ein ruhiges Bild gewartet wird');
 for(const zweiter of[true,false]){const p=await auf();await da(p);await p.waitForTimeout(2600);await p.evaluate(()=>{__k.pfeile=[[470,560]]});await p.waitForTimeout(900);await tipp(p);await p.waitForFunction(()=>!!Cam.waitT||Cam.on,null,{timeout:9000});ok(await p.evaluate(()=>!Cam.on&&!!Cam.waitT),'Pfeil steckt: Hinweis');await p.waitForTimeout(300);
  await ruck(p,70,1600);await p.waitForTimeout(130);if(zweiter)await p.evaluate(()=>setTimeout(()=>{__k.pfeile=[[470,560],[700,800]]},700));await tippDaneben(p);await p.waitForTimeout(150);ok(await p.evaluate(()=>CamAuto.wartet()),'„Scheibe ist leer“ wartet auf ein ruhiges Bild');
  await p.waitForFunction(()=>!CamAuto.wartet(),null,{timeout:12000});await p.waitForTimeout(400);const s=await st(p);ok(zweiter?!s.on&&/stecken noch Pfeile/.test(s.msg):s.on,zweiter?'neuer Pfeil dazugekommen: nicht übernommen, '+s.msg.slice(0,40):'nichts dazugekommen: wie gesagt übernommen'+(s.on?'':', stattdessen: '+s.msg.slice(0,60)));await p.context().close()}

 console.log('Kamera läuft schon, neu eingerichtet mit Wackeln');
 {const p=await auf();await p.evaluate(()=>{const v=view;go('onboard');$('eName').value='Lena';ACT.esave();closeModal();camFrom='home';go(v)});await da(p);await p.waitForTimeout(2600);await tipp(p);await p.waitForFunction(()=>Cam.on,null,{timeout:9000});
  const neu=()=>p.evaluate(()=>{store.set('ewSetup',1);window.__w=Cam.w;camFrom='home';go('camera')}),lage=()=>p.evaluate(()=>({alt:Cam.w===__w,on:Cam.on,ew:store.get('ewSetup',0),wartet:CamAuto.wartet()}));
  await neu();await p.waitForTimeout(600);await ruck(p,70,1600);await p.waitForTimeout(130);await tippDaneben(p);await p.waitForTimeout(150);let l=await lage();ok(l.wartet&&l.on&&l.alt&&l.ew===1,'solange gewartet wird, gilt nichts als neu eingerichtet '+JSON.stringify(l));
  await p.waitForFunction(()=>Cam.on&&Cam.w&&Cam.w!==__w,null,{timeout:12000});await p.waitForTimeout(100);l=await lage();ok(l.on&&l.ew>1,'übernommen: erst jetzt als neue Einrichtung vermerkt');
  await neu();await p.waitForTimeout(600);await ruck(p,70,1600);await p.waitForTimeout(130);await tippDaneben(p);await p.waitForTimeout(200);await p.evaluate(()=>go('home'));await p.waitForTimeout(3000);l=await lage();ok(l.alt&&l.ew===1&&!l.wartet,'Seite verlassen: nichts übernommen, nichts vermerkt '+JSON.stringify(l));
  // Mitten in einer Serie von „KI trainieren“: Die alte Aufnahme bleibt, bis wirklich neu übernommen ist, dann beginnt eine frische
  await p.evaluate(()=>{ACT.kiTraining()});await p.waitForTimeout(400);await p.evaluate(()=>ACT.ktLos({dataset:{id:'dunkel'}}));await p.waitForTimeout(400);const serie=()=>p.evaluate(()=>{const S=KiTraining.state();return[S.phase,S.t0]});
  ok((await serie())[0]==='wurf','KI trainieren läuft');await p.evaluate(()=>{KiTraining.state().t0=1;window.__w=Cam.w;camFrom='kitraining';go('camera')});await p.waitForTimeout(600);await ruck(p,70,1600);await p.waitForTimeout(130);await tippDaneben(p);await p.waitForTimeout(150);l=await lage();let q=await serie();ok(l.wartet&&q[1]===1,'solange gewartet wird, bleibt die Aufnahme '+JSON.stringify([l,q]));
  await p.waitForFunction(()=>Cam.on&&Cam.w&&Cam.w!==__w,null,{timeout:12000});await p.waitForTimeout(100);q=await serie();ok(q[0]==='wurf'&&q[1]>1&&await p.evaluate(()=>view==='kitraining'),'übernommen: neue Aufnahme '+JSON.stringify(q));await p.context().close()}

 console.log('Kameraseite verlassen und wieder geöffnet, während die Kamera startet');
 {const p=await auf(),n=err.length;const r=await p.evaluate(async()=>{Cam.stop();Cam.pts=null;Cam.stream={getTracks:()=>[],getVideoTracks:()=>[]};let f='';try{go('home');go('camera')}catch(e){f=e.message}Cam.stream=null;return f});ok(!r&&err.length===n,'kein Skriptfehler '+r);await p.context().close()}

 console.log('Kameraseite während der Suche verlassen');
 {const p=await auf();await da(p);const n=err.length,r=await p.evaluate(async()=>{const V=Vision.auto,Z=CamZoom.scan;Vision.auto=()=>({ok:false,why:'Ellipse'});CamZoom.scan=async()=>{go('home');return true};let f='';try{await CamAuto.find(true)}catch(e){f=e.message}go('camera');CamZoom.scan=async()=>{go('home');return false};try{await CamAuto.find(true)}catch(e){f+=e.message}Vision.auto=V;CamZoom.scan=Z;return f});ok(!r&&err.length===n,'keine Zeichnung auf der verlassenen Seite '+r);await p.context().close()}

 console.log('Stativ schwingt dauernd');
 {const p=await auf();await p.evaluate(()=>{__k.amp=16});await da(p);await p.waitForTimeout(2600);const v=await st(p);await p.waitForTimeout(12000);const w=await st(p);ok(w.txt===v.txt&&w.zoom===v.zoom,`Hinweis und Zoom bleiben stehen (${w.txt-v.txt}, ${w.zoom-v.zoom})`);
  const t0=Date.now();await tipp(p);await p.waitForFunction(()=>Cam.on,null,{timeout:11000}).catch(()=>{});const s=await st(p);ok(s.on,`wartet nicht ewig: nach ${((Date.now()-t0)/1000).toFixed(1)} s übernommen`);await p.context().close()}

 console.log('Scheibe zu weit links: sagen, was hilft, dann Ruhe');
 {const p=await auf({off:-330});await da(p,/zu weit links/);await p.waitForTimeout(500);const n=await p.evaluate(()=>{const f=Vision.auto;Vision.auto=function(){__k.such++;return f.apply(this,arguments)};return __k.txt});await p.waitForTimeout(12000);const s=await p.evaluate(()=>[__k.such,__k.txt]);ok(s[0]===0&&s[1]===n,`in 12 s ${s[0]} neue Suchen, ${s[1]-n} neue Hinweise`);
  await p.evaluate(()=>{__k.off=0});await da(p,/Liegt das gelbe Netz/);ok(true,'Handy gedreht: von selbst neu gefunden');await p.context().close()}

 console.log('Licht aus');
 {const p=await auf();await da(p);await p.waitForTimeout(2600);const v=await st(p);await p.evaluate(()=>{__k.dunkel=1});await da(p,/zu dunkel/);ok(true,'sagt, dass es zu dunkel ist');await p.waitForTimeout(500);await p.evaluate(()=>{__k.dunkel=0});await da(p,/Liegt das gelbe Netz/);const s=await st(p);ok(s.zoom===v.zoom&&s.ab<6,'Licht wieder an: alte Lage gilt weiter');await p.context().close()}

 console.log('Knopf und Finger');
 for(const[w,h]of[[402,874],[402,714],[402,670],[320,568],[390,844],[440,956]]){const p=await auf({w,h});const k=`${w}x${h}`;
  const o=()=>p.evaluate(()=>{const b=document.querySelector('[data-act=camOk]').getBoundingClientRect(),c=$('camBox').getBoundingClientRect(),t=$('cTools').getBoundingClientRect(),e=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return{frei:!!e?.closest('[data-act=camOk]')&&b.top>=0&&b.bottom<=innerHeight,ueber:c.bottom-t.top,oben:c.top,hoch:c.height}});
  await p.waitForTimeout(700);const m=await o();await da(p);await p.waitForTimeout(2600);const n=await o();ok(n.frei,k+': „Leere Scheibe übernehmen“ ohne Scrollen');ok(n.ueber<=1,k+`: verdeckt kein Bild (${n.ueber.toFixed(0)})`);ok(Math.abs(n.oben-m.oben)<2&&Math.abs(n.hoch-m.hoch)<6,k+`: nichts springt vom Suchen bis zum Finden (${(n.oben-m.oben).toFixed(0)}, ${(n.hoch-m.hoch).toFixed(0)})`);
  if(OUT){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,k+'-gefunden.png')})}
  if(w===402&&h===714){const cdp=await p.context().newCDPSession(p),T=(type,l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y],id)=>({x,y,id}))}),zieh=async l=>{await T('touchStart',l[0]);for(const q of l.slice(1)){await T('touchMove',q);await p.waitForTimeout(16)}await T('touchEnd',[])};
   const r=await p.evaluate(()=>{const b=$('camView').getBoundingClientRect();return[b.left,b.top,b.width,b.height,...Cam.pts[0].map(v=>v*b.width/work.width)]}),pts=()=>p.evaluate(()=>JSON.stringify(Cam.pts)),v=await pts(),mx=r[0]+r[2]*.5,my=r[1]+r[3]*.55;
   await zieh([...Array(11)].map((_,i)=>[[mx,my-i*20]]));await p.waitForTimeout(200);ok(await p.evaluate(()=>scrollY)>60&&await pts()===v,'Wischen auf dem Bild scrollt, das Netz bleibt liegen');ok((await o()).frei,'Knopf auch nach dem Scrollen da');await p.evaluate(()=>scrollTo(0,0));
   // Safari fährt seine Leiste ein: das Fenster wird höher, das Bild bleibt gleich groß
   const g0=await o();await p.setViewportSize({width:402,height:800});await p.waitForTimeout(300);const g1=await o();ok(g1.frei&&Math.abs(g1.hoch-g0.hoch)<2&&Math.abs(g1.oben-g0.oben)<2,'Leiste von Safari fährt ein: Bild und Knopf springen nicht');await p.setViewportSize({width:402,height:714});await p.waitForTimeout(300);
   await zieh([...Array(13)].map((_,i)=>[[170-i*8,150],[230+i*8,150]]));await p.waitForTimeout(200);ok(await p.evaluate(()=>visualViewport.scale)===1,'zwei Finger neben dem Bild vergrößern die Seite nicht');
   const px=r[0]+r[4],py=r[1]+r[5];await zieh([...Array(6)].map((_,i)=>[[px+i*3,py+i*3]]));const n1=JSON.parse(await pts()),n0=JSON.parse(v);ok(Math.hypot(n1[0][0]-n0[0][0],n1[0][1]-n0[0][1])>20&&n1.slice(1).every((q,i)=>Math.hypot(q[0]-n0[i+1][0],q[1]-n0[i+1][1])<1)&&await p.evaluate(()=>scrollY)===0,'Punkt am Kreis lässt sich mit dem Finger ziehen')}
  await p.context().close()}
 ok(!err.length,'keine Skriptfehler '+(err[0]||''));await br.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
