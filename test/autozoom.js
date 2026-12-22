// Automatischer Zoom: nachgebaute Kamera mit Zoom 1 bis 8, Scheibe unterschiedlich weit weg. Aufruf: node test/autozoom.js http://localhost:8099/
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),a=src.indexOf('function camera('),b=src.indexOf('const cases=[]');
const W=2880,H=2160,R={bull:6.35,outer:15.9,t1:99,t2:107,d1:162,d2:170};let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const {camera,render}=new Function('V','W','H','gauss',src.slice(a,b)+';return{camera,render}')({R},W,H,gauss);
let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++};
const URL0=process.argv[2]||'http://localhost:8099/';
// [Name, Abstand mm, Winkel, seitlicher Versatz in Bildpunkten, erwartete Meldung, Zoom möglich]
const CASES=[['1,5 m',1500,20,0,/Liegt das gelbe Netz/,1],['0,8 m',800,25,0,/Liegt das gelbe Netz/,1],['2,4 m',2400,15,0,/Liegt das gelbe Netz/,1],['1,5 m, Scheibe weit links',1500,20,-900,/zu weit links/,1],['2,4 m ohne Zoom',2400,15,0,/klein im Bild|Ich finde/,0],['keine Scheibe',0,0,0,/Ich finde die Scheibe noch nicht/,1],
 ['links abgeschnitten, ohne Zoom',800,20,-1100,/links abgeschnitten.*nach links/,0],['zu nah, ohne Zoom',310,20,0,/abgeschnitten.*weiter weg/,0],['zu nah gezoomt',1000,20,0,/Liegt das gelbe Netz/,1,3.4]];
const NUR=process.env.NUR;if(NUR)CASES.splice(0,CASES.length,...CASES.filter(c=>c[0].includes(NUR)));// nur Fälle mit diesem Text im Namen
(async()=>{const br=await chromium.launch();
 const run=async([name,dist,ang,off,want,zoom,z0],i)=>{
  const raw=dist?render(camera(ang,6,dist,0,.74),1,3,[],0):new Uint8ClampedArray(W*H*4).fill(120).map((v,i)=>i%4===3?255:v+gauss()*3);
  const ctx=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await ctx.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  await p.route('**/__b',r=>r.fulfill({body:Buffer.from(raw.buffer),contentType:'application/octet-stream'}));
  await p.addInitScript(({W,H,off,zoom,z0})=>{if(z0)localStorage.setItem('180.camZoom',z0);const cv=document.createElement('canvas');cv.width=1440;cv.height=1080;const cx=cv.getContext('2d'),src=document.createElement('canvas');src.width=W;src.height=H;let z=1;window.__z=[];
    const paint=()=>{cx.fillStyle='#969';cx.fillStyle='rgb(150,140,125)';cx.fillRect(0,0,1440,1080);const w=W/z,h=H/z;cx.drawImage(src,(W-w)/2-off,(H-h)/2,w,h,0,0,1440,1080);
      if(window.__dart){const P=([x,y])=>[(x-(W-w)/2+off)/w*1440,(y-(H-h)/2)/h*1080],[a,b,c]=window.__dart.map(P);cx.lineWidth=Math.hypot(c[0]-b[0],c[1]-b[1])*.35;cx.strokeStyle='#8a8a90';cx.beginPath();cx.moveTo(...a);cx.lineTo(...b);cx.stroke();cx.lineWidth*=3;cx.strokeStyle='#2a6fd0';cx.beginPath();cx.moveTo(...b);cx.lineTo(...c);cx.stroke()}};
    window.__load=async()=>{const b=new Uint8ClampedArray(await(await fetch('/__b')).arrayBuffer());src.getContext('2d').putImageData(new ImageData(b,W,H),0,0)};
    setInterval(paint,60);const md={getUserMedia:async()=>{const s=cv.captureStream(15),t=s.getVideoTracks()[0];
      t.getCapabilities=()=>zoom?{zoom:{min:1,max:8,step:.1}}:{};t.getSettings=()=>({width:1440,height:1080,...(zoom?{zoom:z}:{})});
      t.applyConstraints=async c=>{const v=c.zoom??c.advanced?.[0]?.zoom;if(zoom&&v){z=v;window.__z.push(+v.toFixed(2));paint()}};return s},enumerateDevices:async()=>[]};
    Object.defineProperty(navigator,'mediaDevices',{value:md})},{W,H,off,zoom,z0});
  await p.goto(URL0);await p.waitForFunction(()=>typeof Cam!=='undefined'&&window.CamAuto);await p.evaluate(()=>__load());
  await p.evaluate(()=>{camFrom='home';go('camera')});await p.waitForTimeout(300);
  await p.evaluate(()=>{ACT.camOn?.()});let msg='';const t0=Date.now();
  while(Date.now()-t0<45000){await p.waitForTimeout(400);msg=await p.evaluate(()=>$('camMsg')?.textContent||'');if(want.test(msg))break}
  const r=await p.evaluate(()=>{const x=Cam.pts.map(q=>q[1]);return{z:CamZoom.cur(),h:(Math.max(...x)-Math.min(...x))/work.height,zs:__z}});
  ok(want.test(msg),`${name}: ${((Date.now()-t0)/1000).toFixed(1)} s, Zoom ${r.z.toFixed(1)}, Verlauf ${r.zs.join(' ')}, Meldung: ${msg.slice(0,70)}`);
  if(/Liegt/.test(want.source))ok(r.h>.65&&r.h<.95,`${name}: Scheibe füllt ${Math.round(r.h*100)} % der Bildhöhe`);
  if(i===0&&!NUR){await p.evaluate(()=>CamZoom.set(2));await p.waitForTimeout(6000);const z=await p.evaluate(()=>CamZoom.cur());ok(Math.abs(z-2)<.06,'von Hand gewählter Zoom bleibt: '+z);
    await p.evaluate(()=>CamAuto.find(true));await p.waitForTimeout(7000);const y=await p.evaluate(()=>CamZoom.cur());ok(Math.abs(y-r.z)<.4,'„Automatisch finden“ stellt den Zoom wieder selbst: '+y.toFixed(1));
    // Gespeicherte Einrichtung, bei der die Scheibe oben aus dem Bild ragt: beim nächsten Start wieder herauszoomen
    await p.evaluate(async()=>{const k=1.3,z=CamZoom.cur()*k,w=work.width,h=work.height,pts=Cam.pts.map(([x,y])=>[w/2+(x-w/2)*k,h/2+(y-h/2)*k]);Cam.stop();store.set('camZoom',z);store.set('cal',{w,h,pts});await Cam.start()});
    await p.waitForTimeout(9000);const q=await p.evaluate(()=>({z:CamZoom.cur(),y:Math.min(...Cam.pts.map(v=>v[1])),h:Math.max(...Cam.pts.map(v=>v[1]))-work.height}));ok(q.z<y*1.1&&q.y>0&&q.h<0,'zu nah gespeichert: zoomt von selbst wieder heraus auf '+q.z.toFixed(1));
    // Übernehmen mit steckendem Pfeil: nicht übernehmen, Hinweis, nach dem Ziehen von selbst. Zweites Tippen heißt: die Scheibe ist leer
    await p.evaluate(()=>CamAuto.find(true));await p.waitForTimeout(6000);const cam=camera(ang,6,dist,0,.74),D=[[20,60,0],[34,40,55],[42,28,85]].map(v=>cam.proj(v));
    const st=()=>p.evaluate(()=>({on:Cam.on,view,msg:$('camMsg')?.textContent||'',b:document.querySelector('[data-act=camOk]')?.textContent||''}));
    await p.evaluate(d=>{__dart=d},D);await p.waitForTimeout(500);await p.click('[data-act=camOk]');await p.waitForTimeout(2500);let s=await st();
    ok(!s.on&&s.view==='camera'&&/stecken noch Pfeile/.test(s.msg)&&/Scheibe ist leer/.test(s.b),'Pfeil steckt: nicht übernommen, Meldung: '+s.msg.slice(0,60));if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png','-voll.png')});
    await p.evaluate(()=>{__dart=null});await p.waitForTimeout(3500);s=await st();ok(s.on&&s.view!=='camera','gezogen: von selbst übernommen');
    await p.evaluate(d=>{__dart=d;camFrom='home';go('camera')},D);await p.waitForTimeout(700);await p.click('[data-act=camOk]');await p.waitForTimeout(900);await p.click('[data-act=camOk]');await p.waitForTimeout(500);s=await st();ok(s.on&&s.view!=='camera','zweites Tippen übernimmt trotzdem');
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT})}
  ok(!err.length,`${name}: keine Skriptfehler ${err[0]||''}`);await ctx.close()};
 for(let i=0;i<CASES.length;i+=2)await Promise.all(CASES.slice(i,i+2).map((c,k)=>run(c,i+k)));
 await br.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})();
