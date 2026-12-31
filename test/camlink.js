// Ende-zu-Ende-Test „Kamera-Handy koppeln“ (js/camlink.js): zwei Browser, echtes Supabase Realtime.
// Kamera-Handy: künstliche Kamera wie in test/camgame.js (gerenderte Scheibe als Canvas-Stream), öffnet den Link ?cam=CODE ohne Profil.
// Spielgerät: Profil, Kopplungs-Dialog mit QR-Code, spielt ein ganzes 301-Leg nur über das Kamera-Handy.
// Geprüft: Koppeln per Link, Einrichtung auf dem Kamera-Handy, Pfeile und Ziehen kommen an, Verbindungsabbruch mitten in der
// Aufnahme (auf beiden Seiten) ohne Doppelzählung, Wiederholung alter Nachrichten wird verworfen, Bildschirm-Sperre, Fernauslösen.
// Aufruf: python3 -m http.server 8162 & node test/camlink.js [http://localhost:8162/] [Ordner für Screenshots]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8162/';
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const W=960,H=540;

/* --- Szene rendern (wie test/sim.js) --- */
function camera(angDeg,elevDeg,dist){
  const a=angDeg*Math.PI/180,e=elevDeg*Math.PI/180,C=[dist*Math.sin(a)*Math.cos(e),dist*Math.sin(e),dist*Math.cos(a)*Math.cos(e)];
  const n=Math.hypot(...C),fw=C.map(v=>-v/n),up=[0,1,0];
  let r=[fw[1]*up[2]-fw[2]*up[1],fw[2]*up[0]-fw[0]*up[2],fw[0]*up[1]-fw[1]*up[0]];const rn=Math.hypot(...r);r=r.map(v=>v/rn);
  const u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]],F=W*.95*(dist/1000);
  return{C,F,proj(P){const d=[P[0]-C[0],P[1]-C[1],P[2]-C[2]],z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2];return[W/2+F*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/z,H/2-F*(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/z,z]},
    ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[fw[0]+x*r[0]+y*u[0],fw[1]+x*r[1]+y*u[1],fw[2]+x*r[2]+y*u[2]]}};
}
function boardColor(x,y){const R=V.R,rr=Math.hypot(x,y),wire=w=>Math.abs(rr-w)<.6;
  if(rr>225)return[150,140,125];if(rr>R.d2)return[22,20,18];
  if(wire(R.bull)||wire(R.outer)||wire(R.t1)||wire(R.t2)||wire(R.d1)||wire(R.d2))return[190,190,185];
  if(rr<=R.bull)return[200,40,35];if(rr<=R.outer)return[30,130,70];
  const ang=(Math.atan2(x,y)*180/Math.PI+369)%360,i=Math.floor(ang/18)%20,fr=ang%18;
  if((fr<.5||fr>17.5)&&rr>R.outer)return[190,190,185];
  const dark=i%2===0,ring=(rr>=R.t1&&rr<=R.t2)||rr>=R.d1;
  return ring?(dark?[200,40,35]:[30,130,70]):(dark?[25,23,20]:[235,220,180])}
const cam=camera(35,10,1000);
const base=(()=>{const img=new Float32Array(W*H*3);for(let py=0;py<H;py++)for(let px=0;px<W;px++){const d=cam.ray(px,py),t=-cam.C[2]/d[2],x=cam.C[0]+t*d[0],y=cam.C[1]+t*d[1];
  const c=t>0?boardColor(x,y):[90,90,90],l=.85+.15*Math.cos((x+y)/400),i=(py*W+px)*3;img[i]=c[0]*l;img[i+1]=c[1]*l;img[i+2]=c[2]*l}return img})();
function capsule(img,P,Q,rad,col,shade){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rad/p[2],rq=cam.F*rad/q[2],m=Math.max(rp,rq)+2;
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-m)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+m)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-m)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+m));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const r=rp+(rq-rp)*t,d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy),cov=Math.max(0,Math.min(1,r+.5-d));
    if(cov<=0)continue;const i=(y*W+x)*3,s=shade?1-.5*(d/(r+.5)):1;for(let c=0;c<3;c++)img[i+c]=img[i+c]*(1-cov)+col[c]*s*cov}}
function shadow(img,P,Q,rad,amt){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rad*2/p[2];
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-rp-4)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+rp+4)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-rp-4)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+rp+4));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy);if(d>rp+3)continue;const k=1-amt*Math.max(0,1-d/(rp+3)),i=(y*W+x)*3;img[i]*=k;img[i+1]*=k;img[i+2]*=k}}
function drawDart(img,[x,y],k){let dir=[[.08,.12,1],[-.1,.18,1],[.02,.05,1],[-.05,.1,1]][k%4];const n=Math.hypot(...dir);dir=dir.map(v=>v/n);
  const at=s=>[x+dir[0]*s,y+dir[1]*s,dir[2]*s],sh=s=>{const p=at(s);return[p[0],p[1]-p[2]*.6,0]};
  shadow(img,sh(4),sh(150),3,.35);capsule(img,at(0),at(32),1.1,[170,170,175],true);capsule(img,at(32),at(80),3.4,[60,60,66],true);
  capsule(img,at(80),at(118),2.2,[30,30,32],true);capsule(img,at(112),at(150),9,[[40,180,230],[230,200,40],[240,240,240],[200,40,160]][k%4],false)}
const scenes={};// Schlüssel -> RGBA
function scene(darts){const key=darts.map(d=>d.join(',')).join(';')||'leer';if(!scenes[key]){const img=base.slice();darts.forEach((d,k)=>drawDart(img,d,k));
  const o=Buffer.alloc(W*H*4);for(let i=0,j=0;i<img.length;i+=3,j+=4){o[j]=img[i];o[j+1]=img[i+1];o[j+2]=img[i+2];o[j+3]=255}scenes[key]=o}return key}
// Zielpunkt in mm auf der Scheibe; da = Winkelversatz in Grad innerhalb des Segments
const at=(n,m,da=0)=>{if(n===25)return m===2?[0,0]:[0,11];const a=(V.ORDER.indexOf(n)*18+da)*Math.PI/180,r=m===3?103:m===2?166:m===1?136:200;return[+(r*Math.sin(a)).toFixed(2),+(r*Math.cos(a)).toFixed(2)]};
const truth=V.Vision.ref.map(([x,y])=>cam.proj([x,y,0]).slice(0,2));

/* --- künstliche Kamera im Browser --- */
const MOCK=`(()=>{const cv=document.createElement('canvas');cv.width=${W};cv.height=${H};const cx=cv.getContext('2d');let cur=null,hand=0,rot=false;const cache={};
  cx.fillStyle='#555';cx.fillRect(0,0,cv.width,cv.height);
  function paint(){if(!cur)return;if(rot){if(cv.width!==${H}){cv.width=${H};cv.height=${W}}cx.save();cx.translate(${H},0);cx.rotate(Math.PI/2);cx.putImageData(cur,0,0);cx.restore();cx.drawImage(cv,0,0)}
    else{if(cv.width!==${W}){cv.width=${W};cv.height=${H}}cx.putImageData(cur,0,0)}
    if(hand>Date.now()){cx.fillStyle='rgba(40,30,25,.55)';cx.fillRect(cv.width*.3,cv.height*.2,cv.width*.45,cv.height*.7)}}
  setInterval(paint,60);
  window.__cam={async show(k){if(!cache[k]){const b=await(await fetch('/__f/'+encodeURIComponent(k))).arrayBuffer();cache[k]=new ImageData(new Uint8ClampedArray(b),${W},${H})}hand=Date.now()+350;cur=cache[k];paint()},
    rotate(v){rot=v},streams:[]};
  const gum=async c=>{const s=cv.captureStream(20);window.__cam.streams.push(s);return s};
  if(!navigator.mediaDevices)Object.defineProperty(navigator,'mediaDevices',{value:{}});
  navigator.mediaDevices.getUserMedia=gum;navigator.mediaDevices.enumerateDevices=async()=>[{kind:'videoinput',label:'Rückkamera',deviceId:'mock'}];
})()`;


const SHOTS=process.argv[3]||'';
let fails=0,vision=0;const ok=(c,msg)=>{console.log((c?'  ok   ':'  FAIL ')+msg);if(!c)fails++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const px=process.env.HTTPS_PROXY||process.env.https_proxy;
  const b=await chromium.launch(px?{args:['--proxy-server='+px,'--proxy-bypass-list=localhost;127.0.0.1']}:{});
  const opts={viewport:{width:375,height:812},deviceScaleFactor:2,isMobile:true,hasTouch:true};
  const errs=[];
  const mk=async(name,mock)=>{const ctx=await b.newContext(opts);
    if(mock){await ctx.route('**/__f/*',r=>{const k=decodeURIComponent(r.request().url().split('/__f/')[1]);r.fulfill({status:200,body:scenes[k],contentType:'application/octet-stream'})});await ctx.addInitScript(MOCK)}
    await ctx.addInitScript(()=>{try{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))}catch{}});
    const p=await ctx.newPage();p.on('pageerror',e=>{errs.push(name+': '+e.message);console.log('     Seitenfehler',name+':',e.message)});p.on('dialog',d=>d.accept());return p};
  const SLOW=+(process.env.SLOW||2.5);
  const until=async(p,f,ms=7000,arg)=>{const t0=Date.now();ms*=SLOW;while(Date.now()-t0<ms){if(await p.evaluate(f,arg))return true;await sleep(120)}return false};
  const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};

  /* --- Spielgerät --- */
  const m=await mk('Haupt',false);
  await m.goto(URL);await m.evaluate(()=>localStorage.clear());await m.reload();
  await m.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await m.evaluate(()=>{$('eName').value='Maxi';ACT.esave();SET.sfx=false;SET.voice=false});await sleep(300);
  console.log('1) Koppeln');
  await m.evaluate(()=>{camFrom='home';go('camera')});await sleep(300);
  ok(await m.evaluate(()=>!!$('clCard')&&/Zweites Handy/.test($('clCard').textContent)),'Kamera-Ansicht zeigt „Zweites Handy als Kamera“');
  await m.click('#clCard [data-act=clPair]');await sleep(400);
  const code=await m.evaluate(()=>CamLink.link().split('?cam=')[1]);
  ok(/^\d{6}#k=[\w-]{22}$/.test(code),'der Link trägt das Geheimnis hinter dem #');
  ok(await m.evaluate(()=>!!document.querySelector('#clModal .qr svg')),'QR-Code im Dialog');
  ok(await m.evaluate(()=>{closeModal();CamLink.pair();return!!document.querySelector('#clModal .qr svg')}),'Fenster zu und wieder auf: Der Code ist wieder da');
  ok(await until(m,()=>CamLink.main.conn==='on',10000),'Spielgerät mit dem Raum verbunden');
  ok(await m.evaluate(()=>$('clStat').textContent.includes('Wartet auf das Kamera-Handy')),'Status: wartet auf das Kamera-Handy');
  await m.evaluate(()=>{window.__shared=null;navigator.share=async d=>{window.__shared=d}});await m.click('[data-act=clShare]');await sleep(200);
  ok(await m.evaluate(c=>window.__shared&&window.__shared.url.endsWith('?cam='+c),code),'Link teilen: derselbe wie im QR-Code');
  await shot(m,'1-haupt-qr');

  /* --- Kamera-Handy öffnet den Link, ohne Profil --- */
  const c=await mk('Kamera',true);
  let board=[];const show=async d=>{board=d;await c.evaluate(k=>__cam.show(k),scene(board))};
  const add=async(n,mm,da)=>show([...board,at(n,mm,da)]);
  await c.goto(URL+'?cam='+code);await sleep(800);
  ok(await c.evaluate(()=>view==='camlink'&&CamLink.dev&&!!document.querySelector('[data-act=clDStart]')),'Kamera-Handy startet direkt im Kamera-Modus (ohne Profil)');
  ok(await until(c,()=>CamLink.devState.main,10000),'Kamera-Handy sieht das Spielgerät');
  ok(await until(m,()=>CamLink.main.peer,10000),'Spielgerät sieht das Kamera-Handy');
  await show([]);
  await c.click('[data-act=clDStart]');
  ok(await until(c,()=>view==='camera'&&!!Cam.stream,5000),'Einrichtung läuft auf dem Kamera-Handy');
  // Automatisch finden (camauto) sollte die gerenderte Scheibe treffen; sonst die echten Punkte setzen
  const found=await until(c,()=>/erkannt/.test($('camMsg').textContent),6000);
  if(!found){console.log('     automatische Suche ohne Treffer, setze Punkte');await c.evaluate(t=>{Cam.pts=t;drawCam()},truth)}
  ok(true,'Scheibe '+(found?'automatisch gefunden':'von Hand gesetzt'));
  await sleep(400);await shot(c,'2-kamera-einrichtung');
  await c.click('[data-act=camOk]');await sleep(500);
  ok(await c.evaluate(()=>view==='camlink'&&Cam.on&&!!CamLink.devState.w),'Leere Scheibe übernommen, ruhiger Modus');
  ok(await c.evaluate(()=>document.getElementById('clRun').classList.contains('locked')),'Bildschirm ist gesperrt');
  ok(await until(m,()=>CamLink.main.st&&CamLink.main.st.armed,8000),'Spielgerät: Kamera eingerichtet');
  ok(await m.evaluate(()=>$('clGo').textContent==='Los geht es'),'Spielhandy sagt: Los geht es');
  await shot(m,'2b-haupt-bereit');await m.click('#clGo');await sleep(300);ok(await m.evaluate(()=>view==='play'),'und führt zum Spielstart');
  await m.evaluate(()=>{window.__s=[];const f=sfx;sfx=k=>{__s.push(k);return f(k)}});

  console.log('2) Ganzes 301-Leg nur über das Kamera-Handy');
  await m.evaluate(()=>startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}]));
  const st=()=>m.evaluate(()=>({cur:G.cur,turn:G.turn.map(d=>lab(d)+(d.src==='cam'?'*':'')),rem:G.ps.map(q=>q.rem),over:G.over,log:G.log.length}));
  const ready=()=>until(c,()=>CamLink.devState.wst==='ready'&&CamLink.devState.gate==='play',10000);
  ok(await ready(),'Kamera-Handy: bereit und zählt');
  ok(await until(m,()=>['Kamera bereit','Kamera sieht zu'].includes($('camPill').textContent),5000),'Spielgerät zeigt „Kamera bereit“');
  await sleep(3500);await shot(c,'3-kamera-gesperrt');
  // Geprüft wird die Übertragung: was das Kamera-Handy erkannt hat, kommt genau einmal am Spielgerät an.
  // Liest die Bilderkennung unter Last mal ein falsches Feld (kommt auch in test/camgame.js vor), wird es wie im echten Spiel
  // am Spielgerät korrigiert, damit das Leg weiterläuft.
  const camLast=()=>c.evaluate(()=>CamLink.devState.darts[0]);
  const fix=async(i,n,mm,da,want,seen)=>{if(seen===want)return;console.log(`     Hinweis: Bilderkennung sah ${seen} statt ${want}, korrigiere am Spielgerät`);vision++;
    await m.evaluate(([i,p])=>{ACT.sel({dataset:{i}});throwDart(hitAt(...p),'tap')},[i,at(n,mm,da)])};
  const dart=async(n,mm,da,want)=>{const before=(await st()).turn.length;await add(n,mm,da);const got=await until(m,`G.turn.length>${before}`);await sleep(1200);const s=await st(),seen=await camLast();
    ok(got&&s.turn.length===before+1&&s.turn[before]===seen+'*',`Kamera-Pfeil ${want}: kommt genau einmal an (${s.turn.join(' ')})`);await fix(before,n,mm,da,want,seen);return s};
  const labs=s=>s.turn.map(t=>t.replace('*','')).join(' ');
  const pull=async()=>{const lg=await m.evaluate(()=>G.log.length);await show([]);return until(m,`G.log.length>${lg}||G.over!==null`,10000)};
  await dart(20,3,-4,'T20');await shot(m,'4-haupt-spiel');
  await dart(20,3,0,'T20');await dart(20,3,4,'T20');
  ok(await m.evaluate(()=>/Pfeile ziehen/.test($('hint').textContent)),'Hinweis am Spielgerät: Pfeile ziehen');
  ok(await m.evaluate(()=>G.turn.filter(d=>d.src==='cam').every(d=>d.conf>0)),'Sicherheit der Kamera kommt mit an');
  ok(await pull(),'Ziehen schaltet weiter');ok(await m.evaluate(()=>__s.filter(k=>k==='frei').length===1),'zwei Töne am Spielhandy, sobald die Scheibe frei ist');
let s=await st();ok(s.cur===1&&s.rem[0]===121,`Maxi Rest 121, Tom am Zug (${s.rem} cur ${s.cur})`);
  await ready();

  console.log('3) Verbindungsabbruch am Kamera-Handy mitten in der Aufnahme');
  await dart(19,1,2,'19');
  await c.evaluate(()=>CamLink.devState.link.drop(true));await sleep(300);
  ok(await until(m,()=>!CamLink.main.peer,10000),'Spielgerät merkt die Trennung');
  ok(await until(m,()=>$('camPill').dataset.z==='hilfe',5000),'Anzeige: Kamera braucht Hilfe');
  await add(5,1,0);await sleep(2500);
  ok(await c.evaluate(()=>CamLink.devState.out.length===1),'Pfeil wartet auf dem Kamera-Handy');
  s=await st();ok(s.turn.length===1,'Spielgerät hat ihn noch nicht ('+s.turn.join(' ')+')');
  await c.evaluate(()=>CamLink.devState.link.drop(false));
  ok(await until(m,()=>G.turn.length===2,10000),'nach Wiederverbinden nachgeliefert');await sleep(2500);
  s=await st();let seen=await camLast();ok(s.turn.length===2&&s.turn[1]===seen+'*',`genau einmal gezählt (${s.turn.join(' ')})`);await fix(1,5,1,0,'5',seen);
  // Alte Nachricht noch einmal einspielen: darf nicht doppelt zählen
  await c.evaluate(()=>{const D=CamLink.devState;D.link.send({k:'ev',cid:D.cid,seq:D.seq,e:{t:'dart',n:5,m:1,x:0,y:150,at:Date.now()}});D.link.send({k:'ev',cid:D.cid,seq:D.seq-1,e:{t:'dart',n:19,m:1,x:0,y:-150,at:Date.now()}})});
  await sleep(1500);s=await st();ok(labs(s)==='19 5',`wiederholte Nachrichten verworfen (${s.turn.join(' ')})`);

  console.log('4) Verbindungsabbruch am Spielgerät');
  await m.evaluate(()=>CamLink.main.link.drop(true));await sleep(500);
  await add(1,1,0);await sleep(2500);
  s=await st();ok(s.turn.length===2,'während der Trennung nichts angekommen');
  await m.evaluate(()=>CamLink.main.link.drop(false));
  ok(await until(m,()=>G.turn.length===3,10000),'nach Wiederverbinden angekommen');await sleep(2000);
  s=await st();seen=await camLast();ok(s.turn.length===3&&s.turn[2]===seen+'*',`genau einmal gezählt (${s.turn.join(' ')})`);await fix(2,1,1,0,'1',seen);s=await st();ok(labs(s)==='19 5 1',`Aufnahme Tom ${labs(s)}`);
  ok(await c.evaluate(()=>CamLink.devState.out.length===0),'alles bestätigt (ack)');
  ok(await pull(),'Ziehen schaltet weiter');s=await st();ok(s.cur===0&&s.rem[1]===276,`Tom Rest 276 (${s.rem})`);
  await ready();

  console.log('5) Korrektur am Spielgerät, Checkout');
  await dart(20,3,0,'T20');
  await m.evaluate(()=>ACT.sel({dataset:{i:0}}));
  await dart(17,3,0,'T17');
  await m.evaluate(()=>{if(sel!==null)ACT.sel({dataset:{i:sel}})});
  await dart(5,2,0,'D5');
  // Gemalte Bilder: Ist die KI bei einem Pfeil der Siegaufnahme unsicher, steht „Stimmt nicht?“ da, und gebucht wird erst drei Sekunden nach dem Jubel (test/siegfrage.js)
  await sleep(1500);{const[f,u]=await m.evaluate(()=>[!!document.querySelector('#sgJ,#sgN'),G.turn.some(unsure)]);ok(f===u,`Knopf „Stimmt nicht?“ nur bei einem unsicheren Pfeil (${u?'unsicher, Knopf da':'alle sicher, kein Knopf'})`)}
  ok(await pull(),'Ziehen nach dem Checkout');await until(m,()=>G.over!==null,15000);s=await st();ok(s.over===0,`Leg gewonnen (over=${s.over}, Rest ${s.rem})`);
  ok(await until(c,()=>CamLink.devState.gate==='idle',5000),'Kamera-Handy wartet nach Spielende');

  console.log('6) Bildschirm-Sperre');
  const box=await c.evaluate(()=>{const r=document.querySelector('[data-act=clDLock]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
  await c.mouse.click(...box);await sleep(300);
  ok(await c.evaluate(()=>$('clRun').classList.contains('locked')),'kurzes Tippen: bleibt gesperrt');
  await c.mouse.move(187,400);await c.mouse.down();await sleep(700);await c.mouse.up();await sleep(200);
  ok(await c.evaluate(()=>$('clRun').classList.contains('locked')),'0,7 s drücken: bleibt gesperrt');
  await c.mouse.down();await sleep(1800);await c.mouse.up();await sleep(200);
  ok(await c.evaluate(()=>!$('clRun').classList.contains('locked')),'1,5 s drücken: entsperrt');
  await c.click('[data-act=clDLock]');await sleep(200);
  ok(await c.evaluate(()=>$('clRun').classList.contains('locked')),'„Sperren“ sperrt wieder');

  console.log('7) Fernauslösen vom Spielgerät');
  await m.evaluate(()=>{go('home');ACT.camera()});await sleep(300);
  ok(await m.evaluate(()=>!!$('clModal')&&!$('clRemote').hidden),'Pill öffnet den Kopplungs-Dialog mit Fernsteuerung');
  ok(await until(m,()=>!$('clImg').hidden&&$('clImg').src.startsWith('data:image/jpeg'),12000),'kleines Standbild vom Kamera-Handy');
  const sz=await m.evaluate(()=>$('clImg').src.length);ok(sz<20000,'Standbild klein ('+sz+' Zeichen)');
  await c.evaluate(()=>{window.__w0=CamLink.devState.w;window.__s0=Cam.stream});
  await m.click('[data-act=clCmd][data-c=rearm]');
  ok(await until(c,()=>CamLink.devState.w&&CamLink.devState.w!==window.__w0&&Cam.on,6000),'„Leere Scheibe übernehmen“ ausgelöst');
  await m.click('[data-act=clCmd][data-c=restart]');
  ok(await until(c,()=>Cam.stream&&Cam.stream!==window.__s0&&Cam.on&&CamLink.devState.w,8000),'„Kamera neu starten“ ausgelöst');
  ok(await until(m,()=>CamLink.main.st&&CamLink.main.st.armed,8000),'Spielgerät: Kamera wieder eingerichtet');

  console.log('7a) Aus der Einrichtung heraus, übernommen vom Spielgerät');
  {await m.evaluate(()=>{const t=toast;window.__t=[];toast=(x,...r)=>{__t.push(String(x));return t(x,...r)}});
   const sagt=(re,ms=9000)=>until(m,r=>window.__t.some(x=>new RegExp(r).test(x)),ms,re),leer=()=>m.evaluate(()=>{window.__t.length=0}),fern=()=>m.click('[data-act=clCmd][data-c=rearm]');
   const ein=async()=>{await c.evaluate(()=>{ACT.clDSetup();CamAuto.find(true)});ok(await until(c,()=>view==='camera'&&CamAuto.da()&&/erkannt/.test($('camMsg').textContent),9000),'Einrichtung offen, Scheibe erkannt')};
   await ein();ok(/am Spielgerät/.test(await c.evaluate(()=>$('camMsg').textContent)),'Kamera-Handy sagt, dass es auch am Spielgerät geht');
   await leer();await fern();ok(await sagt('^Leere Scheibe übernommen'),'Spielgerät: übernommen');ok(await c.evaluate(()=>view==='camlink'&&Cam.on&&!!CamLink.devState.w),'Kamera-Handy hat die Einrichtung verlassen und zählt');
   ok(await until(m,()=>CamLink.main.st?.armed,8000),'Spielgerät: Kamera eingerichtet');
   await ein();await c.evaluate(()=>{Cam.pts=Cam.pts.map(([x,y])=>[x+work.width*.12,y]);const V=Watcher.relocate;window.__V=V;Watcher.relocate=()=>null;window.__R=Vision.refine;Vision.refine=()=>null});
   await leer();await fern();await sleep(700);await fern();ok(await sagt('^Das Kamera-Handy wartet'),'Spielgerät: Kamera-Handy wartet auf ein ruhiges Bild');ok(await sagt('^Nicht übernommen',14000),'Netz daneben, zweimal getippt: nicht übernommen, Spielgerät sagt es');ok(await c.evaluate(()=>!Cam.on&&view==='camera'),'Kamera-Handy bleibt in der Einrichtung');
   await c.evaluate(()=>{Watcher.relocate=__V;Vision.refine=__R});await ein();
   await leer();await c.evaluate(()=>{const l=CamLink.devState.link,s=l.send;window.__s=()=>{l.send=s};l.send=function(x){return x?.k==='ueb'?false:s.apply(this,arguments)};const f=ACT.camOk;window.__f=f;ACT.camOk=async()=>{}});
   await fern();ok(await sagt('^Keine Antwort vom Kamera-Handy',6000),'ältere Fassung antwortet nicht: Spielgerät sagt, was zu tun ist');await c.evaluate(()=>{__s();ACT.camOk=__f});
   await c.evaluate(()=>{ACT.camOk()});ok(await until(c,()=>view==='camlink'&&Cam.on&&CamLink.devState.w,9000),'am Kamera-Handy übernommen');
   await leer();await m.evaluate(()=>CamLink.main.link.send({k:'cmd',c:'rearm'}));await c.evaluate(()=>{window.__w0=CamLink.devState.w});ok(await until(m,()=>CamLink.main.st?.armed,8000)&&!(await m.evaluate(()=>__t.some(x=>/übernommen/.test(x)))),'älteres Spielgerät: Kamera übernimmt wie bisher, schickt nichts Neues');

   // Steckt noch ein Pfeil, heißt ein zweiter Tipp vom Spielgerät nie „wirklich leer“. Das sagt nur der eigene Knopf
   const ja=()=>m.evaluate(()=>!$('clLeer').hidden),lage=()=>c.evaluate(()=>({view,on:Cam.on,sure:!!Cam.sure,wsure:!!CamLink.devState.w?.sure,wart:!!Cam.waitT,voll:!!CamLink.devState.voll}));
   await c.evaluate(()=>{const l=CamLink.devState.link,s=l.send;window.__st=[];l.send=function(x){if(x?.k==='st')__st.push(!!x.armed);return s.apply(this,arguments)}});
   await ein();ok(!await ja(),'ohne Hinweis kein Knopf „Scheibe ist wirklich leer“');await add(20,1,0);await sleep(900);await leer();await c.evaluate(()=>{__st.length=0});
   await fern();ok(await sagt('^Es stecken noch Pfeile'),'Einrichtung, Pfeil steckt: Hinweis am Spielgerät');ok(!await c.evaluate(()=>__st.includes(true)),'vorher nicht „bereit“ gemeldet');ok(await until(m,()=>!$('clLeer').hidden,3000),'eigener Knopf ist da');
   await leer();await fern();ok(await sagt('^Es stecken noch Pfeile'),'zweiter Tipp: derselbe Hinweis');await sleep(1200);let l=await lage();ok(l.view==='camera'&&!l.on&&l.wart&&!l.sure&&!await m.evaluate(()=>__t.some(x=>/^Leere Scheibe übernommen/.test(x))),'zweiter Tipp übernimmt den Pfeil nicht '+JSON.stringify(l));
   await leer();await m.click('#clLeer');ok(await sagt('^Leere Scheibe übernommen'),'„Scheibe ist wirklich leer“: übernommen');l=await lage();ok(l.on&&l.sure&&l.view==='camlink','gilt als leer '+JSON.stringify(l));ok(await until(m,()=>$('clLeer').hidden,4000),'Knopf ist wieder weg');
   await show([]);await sleep(900);await leer();await fern();ok(await sagt('^Leere Scheibe übernommen'),'leere Scheibe ohne Einrichtung übernommen');ok(!(await lage()).sure,'das „wirklich leer“ von vorhin gilt nicht weiter');
   await add(20,1,0);await sleep(900);for(const n of['erster','zweiter']){await leer();await fern();ok(await sagt('^Es stecken noch Pfeile'),`ohne Einrichtung, ${n} Tipp: Hinweis`);l=await lage();ok(l.voll&&!l.sure&&!l.wsure,`${n} Tipp übernimmt den Pfeil nicht `+JSON.stringify(l))}
   // An beiden Geräten zugleich: Der Tipp am Kamera-Handy kommt, bevor dort jemand den Hinweis lesen konnte
   await c.evaluate(()=>{window.__z=setInterval(()=>{if(CamLink.devState.w!==__w1){clearInterval(__z);ACT.clDRearm();__z=0}},5);window.__w1=CamLink.devState.w});await fern();ok(await until(c,()=>__z===0,5000),'zugleich am Kamera-Handy getippt');await sleep(300);l=await lage();ok(l.voll&&!l.sure,'zugleich getippt übernimmt den Pfeil nicht '+JSON.stringify(l));
   await sleep(900);await c.evaluate(()=>ACT.clDRearm());l=await lage();ok(l.sure&&!l.voll,'später noch einmal am Kamera-Handy: gilt wie bisher als leer');await show([]);await sleep(900);

   // Nach „wartet“ kommt immer, was daraus wurde
   const schief=()=>c.evaluate(()=>{Cam.pts=Cam.pts.map(([x,y])=>[x+work.width*.12,y]);window.__V=Watcher.relocate;Watcher.relocate=()=>null;window.__R=Vision.refine;Vision.refine=()=>null}),gerade=()=>c.evaluate(()=>{Watcher.relocate=__V;Vision.refine=__R});
   await ein();await schief();await leer();await c.evaluate(()=>{ACT.camOk()});ok(await c.evaluate(()=>CamAuto.wartet()),'am Kamera-Handy getippt, es wartet');await fern();ok(await sagt('^Das Kamera-Handy wartet'),'zugleich am Spielgerät: wartet');await gerade();ok(await sagt('^Leere Scheibe übernommen'),'und danach das Ergebnis');
   await ein();await schief();await leer();await c.evaluate(()=>{ACT.camOk()});await fern();ok(await sagt('^Nicht übernommen, das Bild wird nicht ruhig',14000),'zugleich, Bild bleibt unruhig: Spielgerät sagt es');await gerade();
   await ein();await schief();await leer();await fern();ok(await sagt('^Das Kamera-Handy wartet'),'wartet');await c.evaluate(()=>go('camlink'));ok(await sagt('^Nicht übernommen. Schau kurz',3000)&&!await m.evaluate(()=>__t.some(x=>/ruhig wird|nicht ruhig|falsch/.test(x))),'Einrichtung beim Warten verlassen: nicht übernommen, kein falscher Grund '+JSON.stringify(await m.evaluate(()=>__t)));await gerade();
   await ein();await schief();await leer();await fern();ok(await sagt('^Das Kamera-Handy wartet'),'wartet');await c.evaluate(()=>{const l=CamLink.devState.link,s=l.send;window.__s=()=>{l.send=s};l.send=function(x){return x?.k==='ueb'?false:s.apply(this,arguments)}});const t0=Date.now();ok(await sagt('^Das Kamera-Handy antwortet nicht mehr',15000),`Antwort kommt nicht an: Spielgerät sagt nach ${((Date.now()-t0)/1000).toFixed(0)} s, wo man nachsieht`);await c.evaluate(()=>__s());await gerade();
   await ein();await leer();await fern();ok(await sagt('^Leere Scheibe übernommen'),'danach wieder normal übernommen');ok(await until(m,()=>CamLink.main.st?.armed,8000),'Spielgerät: Kamera eingerichtet');
   await sleep(1500)}

  console.log('7b) Leere Scheibe übernehmen, obwohl noch ein Pfeil steckt');
  await add(20,1,0);await sleep(900);await m.click('[data-act=clCmd][data-c=rearm]');
  ok(await until(c,()=>CamLink.devState.voll===true,6000),'Kamera-Handy bemerkt den Pfeil');
  ok(await m.evaluate(()=>{const M=CamLink.main,f=M.fix,r=M.room;M.fix=null;startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}]);CamLink.inject({t:'blind'});Leer.t=0;wurfT=0;CamLink.inject({t:'prall'});Prall.seit=0;ACT.prallJa();const n=JSON.stringify(M.fix),g=G.turn.length;M.fix=f;return g===1&&n==='null'}),'Abpraller „zählt 0“ beschriftet nicht den vorher unlesbaren Pfeil');
  console.log('8) Zweites Leg nach Neuladen des Spielgeräts: keine alten Pfeile');
  await m.evaluate(()=>{closeModal();startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}])});
  ok(await until(c,()=>CamLink.devState.wst==='voll',8000)&&await until(m,()=>$('camPill').textContent.includes('ziehen'),5000),'Pfeil steckt: nicht übernommen, Spielgerät zeigt „ziehen“');
  // Mitten im Spiel zweimal vom Spielgerät: Der Pfeil bleibt ein Pfeil
  for(let i=0;i<2;i++){await c.evaluate(()=>{window.__w0=CamLink.devState.w});await m.evaluate(()=>ACT.clCmd({dataset:{c:'rearm'}}));ok(await until(c,()=>CamLink.devState.w!==__w0&&CamLink.devState.wst==='voll',9000)&&await c.evaluate(()=>!Cam.sure&&!CamLink.devState.w.sure&&!CamLink.devState.w.empty),`im Spiel, Tipp ${i+1} vom Spielgerät: Pfeil landet nicht im Leerbild`)}
  await sleep(1100);
  // „Scheibe ist leer“ am Kamera-Handy, das Bild ist noch unruhig, und bis es ruhig ist, steckt ein Pfeil mehr
  await c.evaluate(()=>{const f=CamAuto.sitzt;CamAuto.sitzt=()=>false;ACT.clDRearm();CamAuto.sitzt=f});ok(await c.evaluate(()=>CamAuto.wartet()),'Kamera-Handy wartet auf ein ruhiges Bild');
  await add(3,1,0);ok(await until(c,()=>!CamAuto.wartet(),9000)&&await c.evaluate(()=>CamLink.devState.voll===true&&!Cam.sure),'inzwischen geworfener Pfeil gilt nicht als leere Scheibe');
  await show([]);ok(await ready(),'gezogen: von selbst übernommen');
  console.log('7c) Netz auf dem Kamera-Handy verzogen, Scheibe leer: Rückfrage auf dem Spielhandy');
  const schief=()=>c.evaluate(()=>{const w=CamLink.devState.w,k=w.cal;w.sure=false;w.cal=Vision.calibrate(Vision.ref.map(([x,y],i)=>{const q=Vision.map(k.H,x,y);return[q[0]+(i%2?5:-5),q[1]+(i<2?5:-5)]}),k.w,k.h);w.merk(false);w.reset()});
  await schief();ok(await until(m,()=>Frei.offen(),20000),'Spielhandy fragt „Ist die Scheibe leer?“');
  await m.click('#modal [data-act=closeM]');await sleep(4000);ok(!await m.evaluate(()=>Frei.offen())&&await c.evaluate(()=>CamLink.devState.w.voll),'Nein: Kamera wartet, keine zweite Frage');
  await c.evaluate(()=>CamLink.devState.w.reset());await sleep(3000);await schief();ok(await until(m,()=>Frei.offen(),20000),'neuer Anlass: neue Frage');
  await m.click('#modal [data-c=leer]');ok(await until(c,()=>CamLink.devState.wst==='ready',8000)&&await until(m,()=>!Frei.offen(),4000),'Ja am Spielhandy: Kamera-Handy ist bereit');
  await schief();await c.evaluate(()=>{CamLink.devState.locked=false;CamLink.devState.lockT=Date.now()+60000});ok(await until(c,()=>Frei.offen(),20000),'entsperrtes Kamera-Handy fragt auch');
  await c.click('#modal [data-act=camLeer]');ok(await until(c,()=>CamLink.devState.wst==='ready',8000)&&await until(m,()=>!Frei.offen(),4000),'Ja am Kamera-Handy: bereit, Frage am Spielhandy geht zu');
  await c.evaluate(()=>{CamLink.devState.w.sure=Cam.sure=false;CamLink.devState.locked=true});
  await dart(20,1,0,'20');
  await m.reload();await sleep(1500);
  ok(await until(m,()=>CamLink.main.peer&&CamLink.main.conn==='on',10000),'nach Neuladen wieder verbunden');
  await m.evaluate(()=>go('game'));await sleep(1500);
  s=await st();ok(s.turn.length===1,`kein Pfeil doppelt (${s.turn.join(' ')})`);
  await ready();await dart(1,1,0,'1');
  await shot(m,'4b-haupt-spiel-verbunden');
  const fx0=await c.evaluate(()=>CamLog.fixes());
  await m.evaluate(p=>{ACT.sel({dataset:{i:1}});throwDart(hitAt(...p),'tap')},at(18,3,0));
  ok(await until(c,`CamLog.fixes()===${fx0+1}`,8000),'Änderung kommt am Kamera-Handy an, Bilder sind gesichert');
  // Beide Handys zeigen dasselbe, auch nach einer Änderung und mit gelerntem Versatz
  const beide=async was=>{let a,b;for(let i=0;i<30;i++){a=await m.evaluate(()=>G.turn.map(d=>lab(d)).join());b=await c.evaluate(()=>[...document.querySelectorAll('#clDDarts .has')].map(x=>x.textContent).join());if(a===b&&a)break;await sleep(150)}ok(a&&a===b,`${was}: Spiel ${a}, Kamera ${b}`)};
  await beide('gleiche Anzeige nach Änderung');
  await m.evaluate(()=>{store.set('camShift',{k:store.get('ewSetup',0),dx:1,dy:-1,n:12,up:2})});
  ok(await until(c,"String(CamLink.versatz())==='1,-1'",5000),'Versatz kommt für die Datei am Kamera-Handy an');await m.evaluate(()=>store.set('camShift',null));
  ok(await until(m,()=>!Object.keys(CamLink.main.fix||{}).length,8000),'und ist bestätigt');
  const v=await c.evaluate(async()=>{const d=await new Promise(r=>{const o=indexedDB.open('180kamera',1);o.onsuccess=()=>r(o.result)}),l=await new Promise(r=>{const q=d.transaction('v').objectStore('v').getAll();q.onsuccess=()=>r(q.result)});return l.sort((a,b)=>b.t-a.t)[0].d.map(q=>[q.read,q.true,(q.b||'').slice(0,15)])});
  ok(v[v.length-1][1]==='T18'&&v[v.length-1][2].startsWith('data:image'),'richtiger Pfeil markiert: '+JSON.stringify(v));
  await c.evaluate(()=>{CamLink.devState.locked=false;CamLink.devState.lockT=Date.now();go('camlink')});await sleep(500);
  ok(await c.evaluate(()=>!$('clDLog').hidden),'Kamera-Datei lässt sich am Kamera-Handy erstellen');
  await c.evaluate(()=>document.getElementById('clDLog').click());await c.waitForSelector('[data-act=camLogGo]');
  ok(await c.evaluate(()=>{const b=document.querySelector('[data-act=camLogGo]'),r=b.getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return o===b||b.contains(o)}),'Fenster mit der Kamera-Datei liegt sichtbar über dem Kamerabild');await c.evaluate(()=>closeModal());await shot(c,'5-kamera-datei');
  // Gelernter Versatz gilt auch für das zweite Handy: 6 mm nach rechts macht aus einem Rand-Treffer der 20 eine 1
  ok(await m.evaluate(p=>{const M=CamLink.main,n=G.turn.length;store.set('camShift',{k:store.get('ewSetup',0),dx:4,dy:0,n:12,up:2});const want=lab(hitAt(p[0]+4,p[1])),raw=lab(hitAt(...p));M.link=M.link;CamLink.inject({t:'dart',x:p[0],y:p[1],conf:.9,at:Date.now()});store.set('camShift',null);return raw!==want&&G.turn.length===n+1&&lab(G.turn[n])===want},at(20,1,8)),'gelernter Versatz wirkt');

  console.log('8a) Gezogen, dann zurück, Pfeil geändert und weiter: Das Kamera-Handy zeigt nicht die alte Aufnahme');
  {const punkte=()=>c.evaluate(()=>[...document.querySelectorAll('#clDDarts .has')].map(x=>x.textContent).join()),g=()=>m.evaluate(()=>[G.log.length,G.cur]+'');const g0=await g();
  await c.evaluate(()=>{CamLink.devState.locked=true});await m.evaluate(()=>go('game'));await show([]);ok(await until(m,`[G.log.length,G.cur]+''!=='${g0}'`,12000),'gezogen: der Nächste ist dran');await sleep(3600);
  await m.evaluate(()=>undo());const drei=await m.evaluate(()=>G.turn.map(d=>lab(d)).join());ok(await until(c,`[...document.querySelectorAll('#clDDarts .has')].map(x=>x.textContent).join()==='${drei}'`,6000),'zurück: Kamera zeigt wieder '+drei);
  await m.evaluate(p=>{ACT.sel({dataset:{i:1}});throwDart(hitAt(...p),'tap');next()},at(7,1,0));let l='x';for(let i=0;i<30&&l;i++){await sleep(200);l=await punkte()}ok(!l,'weiter: Kamera zeigt eine leere Aufnahme ('+l+')')
  // Dasselbe gegen den Bot (zurück, während er wirft) und nach dem Neuladen des Spielhandys
  for(const neu of[false,true]){const wie=neu?'Bot, Spielhandy neu geladen':'Bot';await m.evaluate(()=>{closeModal();clearTimeout(botTimer);startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},botPart(1)])});await show([]);await ready();
    for(const[n,d]of[[20,0],[5,0],[1,0]])await dart(n,1,d,String(n));await show([]);ok(await until(m,()=>G.cur===1||G.log.length>=3,12000),wie+': gezogen, der Bot ist dran');await sleep(1200);
    if(neu){await m.reload();await until(m,()=>window.CamLink?.main.peer&&CamLink.main.conn==='on',15000);await m.evaluate(()=>go('game'));await sleep(800)}
    await m.evaluate(()=>undo());ok(await m.evaluate(()=>G.cur===0&&G.turn.length===3),wie+': zurück in der eigenen Aufnahme');await sleep(3500);await m.evaluate(p=>{ACT.sel({dataset:{i:1}});throwDart(hitAt(...p),'tap');next()},at(7,1,0));
    let l='x';for(let i=0;i<20&&l;i++){await sleep(200);l=await punkte()}ok(!l,wie+': während der Bot wirft, keine alten Pfeile ('+l+')');await until(m,()=>G.cur===0&&!G.turn.length,40000);await sleep(1500);l=await punkte();ok(!l,wie+': nach dem Bot eine leere Aufnahme ('+l+')')}
  await m.evaluate(()=>{clearTimeout(botTimer);startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}])});await sleep(1500)}
  // Lerndaten: Auf dem Kamera-Handy steht dasselbe Feld, das im Spiel gezählt hat, auch mit gelerntem Versatz. Sonst lernt die KI ein falsches Feld, und Berichtigungen fehlen
  {const lern=async(p,neu,fix)=>{await m.evaluate(()=>{startGame('x01',{start:501,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}]);store.set('camShift',{k:store.get('ewSetup',0),dx:-3,dy:-2.5,n:12,up:2})});await until(c,"String(CamLink.versatz())==='-3,-2.5'",6000);
    // so, wie der Wächter einen Pfeil meldet: erst ans Spiel, dann an die Kamera-Datei
    const ev=await c.evaluate(([x,y,neu])=>{const w=CamLink.devState.w,ki=neu?{l:'T20',p:.95,neu:1}:undefined;w.cb.dart({x,y,conf:.9,img:[9,9],...(ki?{ki}:{})});w.note('pfeil',{x,y,conf:.9,img:[9,9],...(ki?{ki}:{})});return CamLink.devState.seq},[...p,neu]);
    await until(m,()=>G.turn.length===1,6000);const spiel=await m.evaluate(()=>lab(G.turn[0]));if(fix)await m.evaluate(q=>{ACT.sel({dataset:{i:0}});throwDart(hitAt(...q),'tap')},p);await sleep(700);
    const q=await c.evaluate(async ev=>{await CamLog.sichern();for(const x of CamLog.liste()){const v=await CamLog.hole(x.id),q=v?.d.find(q=>q.ev===ev);if(q)return[q.read,q.true]}},ev);return[spiel,...(q||['fehlt'])].join()};
  let l=await lern([5.3,100.5],0,1);ok(l==='20,20,T20','Berichtigung kommt in die Lerndaten, wenn der Versatz schuld war: Spiel, gelesen, richtig = '+l);
  l=await lern([5.3,109],0,0);ok(l==='T20,T20,','Versatz macht den Pfeil richtig: Lerndaten haben das gezählte Feld: '+l);
  l=await lern([5.3,100.5],1,0);ok(l==='T20,T20,','von der KI verortet: ohne Versatz, wie im Spiel: '+l);
  await m.evaluate(()=>{store.set('camShift',null);startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}])});await until(c,"String(CamLink.versatz())==='0,0'",6000);await sleep(1500)}

  console.log('8b) Hand an der Scheibe, nichts erkannt: Frage kommt auf dem Spielhandy an');
  await m.evaluate(()=>{go('game');next();if(!human())next()});await sleep(4300);const cur0=await m.evaluate(()=>G.cur);
  await c.evaluate(()=>CamLink.devState.w.cb.hand());
  ok(await until(m,()=>!!document.querySelector('#leerFrage'),5000),'Frage erscheint auf dem Spielhandy');
  ok(await m.evaluate(k=>G.cur===k&&!G.turn.length,cur0),'nicht still weitergeschaltet');
  await m.click('#leerFrage [data-act=leerNein]');ok(await m.evaluate(()=>!document.querySelector('#leerFrage')),'Antwort schließt die Frage');

  console.log('8c) Abpraller: Frage kommt auf dem Spielhandy an und trägt nichts von selbst ein');
  await m.evaluate(()=>{Leer.t=0;wurfT=0});const vor=await m.evaluate(()=>G.turn.length);await c.evaluate(()=>CamLink.devState.w.cb.prall());
  ok(await until(m,()=>!!document.querySelector('#prallFrage'),5000),'Frage erscheint auf dem Spielhandy');ok(await m.evaluate(v=>G.turn.length===v,vor),'nichts eingetragen');
  await m.waitForTimeout(450);await m.click('[data-act=prallJa]');ok(await m.evaluate(v=>G.turn.length===v+1&&G.turn[v].m===0,vor),'Ja: ein Pfeil zählt 0');

  console.log('8d) Zwei Kamera-Tabs eingerichtet, mitten in der Aufnahme gewechselt: kein Pfeil doppelt');
  await show([]);await m.evaluate(()=>{document.querySelector('#prallFrage')?.remove();startGame('x01',{start:501,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name}])});ok(await ready(),'erster Tab zählt');
  const c2=await c.context().newPage();c2.on('pageerror',e=>errs.push('Kamera 2: '+e.message));await c2.goto(c.url());await c2.waitForFunction(()=>window.CamLink);
  const zeig2=async d=>{board=d;for(const p of[c,c2])await p.evaluate(k=>__cam.show(k),scene(board))},wechsel=async p=>{await p.evaluate(()=>dispatchEvent(new Event('pointerdown')));return until(p,()=>CamLink.devState.main&&Cam.on&&!!CamLink.devState.w&&!CamLink.devState.lage,9000)};
  const zahl=()=>m.evaluate(()=>G.turn.length),steht=async(n,t,ms=3500)=>{await sleep(ms);const z=await zahl();ok(z===n,t+' ('+z+')')},kommt=async(n,t)=>{const da=await until(m,`G.turn.length>=${n}`,9000);await sleep(1200);const z=await zahl();ok(da&&z===n,t+' ('+z+')')};
  await zeig2([]);ok(await until(c2,()=>CamLink.devState.main,9000)&&await until(c,()=>!Cam.stream&&CamLink.devState.lage==='tab',5000),'zweiter Tab führt, der erste gibt die Kamera frei');
  await c2.evaluate(()=>ACT.clDStart());await until(c2,()=>view==='camera'&&!!Cam.stream,6000);await sleep(1500);await c2.evaluate(t=>{Cam.pts=t;drawCam();ACT.camOk()},truth);ok(await until(c2,()=>CamLink.devState.wst==='ready',9000),'und ist eingerichtet');
  ok(await wechsel(c)&&await ready(),'zurück: Der erste startet die Kamera von selbst und zählt');
  await zeig2([at(20,3)]);await kommt(1,'erster Pfeil zählt');
  ok(await wechsel(c2),'hin');await steht(1,'der zweite Tab zählt den steckenden Pfeil nicht noch einmal');ok(await c2.evaluate(()=>CamLink.devState.wst==='voll'),'er wartet, bis die Scheibe leer ist');
  ok(await wechsel(c),'her');await sleep(1500);await zeig2([at(20,3),at(19,3)]);await kommt(2,'der erste kennt den Pfeil noch, der nächste zählt sofort');
  ok(await wechsel(c2),'wieder hin');await zeig2([]);ok(await until(c2,()=>CamLink.devState.wst==='ready',9000),'leer: der zweite ist bereit');await zeig2([at(18,3)]);await kommt(3,'und zählt den dritten');
  await m.evaluate(()=>{if(G.turn.length)undo()});await steht(2,'einer zurückgenommen',800);
  ok(await wechsel(c),'wieder her');await steht(2,'andere Pfeile als der erste kennt: nichts doppelt');
  await zeig2([]);await sleep(1500);await m.evaluate(()=>next());ok(await ready(),'leer: es geht normal weiter');await zeig2([at(20,1)]);await kommt(1,'der nächste Pfeil zählt');
  // Das Spielgerät schweigt länger als das Warten: Der alte Stand sagt dann nichts, der Pfeil des anderen Tabs darf nicht noch einmal zählen
  ok(await wechsel(c2),'hin');await zeig2([]);await until(c2,()=>CamLink.devState.wst==='ready',9000);await zeig2([at(5,1)]);await kommt(2,'der zweite zählt weiter');
  await m.evaluate(()=>{const l=CamLink.main.link;l.__s=l.send;l.send=()=>{}});await c.evaluate(()=>dispatchEvent(new Event('pointerdown')));ok(await until(c,()=>Cam.on&&!!CamLink.devState.w,20000),'Spielgerät schweigt: Der erste startet nach einer Weile trotzdem');
  await m.evaluate(()=>{const l=CamLink.main.link;l.send=l.__s});await until(c,()=>CamLink.devState.main,9000);await steht(2,'es meldet sich wieder: nichts doppelt',5000);
  await c2.close();await show([]);await sleep(1500);await m.evaluate(()=>next());ok(await ready(),'leer: es geht normal weiter');await show([at(20,1)]);await kommt(1,'der nächste Pfeil zählt');

  console.log('9) Trennen');
  await m.evaluate(()=>{ACT.clPair();ACT.clEnd()});
  ok(await until(c,()=>CamLink.devState.lage==='getrennt'&&!Cam.stream&&/Kopplung ist beendet/i.test(document.body.innerText),6000),'Kamera-Handy erfährt das Ende der Kopplung');
  ok(await m.evaluate(()=>!CamLink.main.room&&!JSON.parse(localStorage.getItem('180.camlink'))&&!localStorage.getItem('180.kamPaar')),'Spielgerät vergisst den Raum');

  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  if(vision)console.log(`     ${vision} Pfeil(e) von der Bilderkennung falsch gelesen und korrigiert (keine Übertragungsfehler)`);
  console.log(fails?`${fails} Prüfungen fehlgeschlagen`:'alles grün');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
