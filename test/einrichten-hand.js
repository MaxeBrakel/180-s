// Leere Scheibe übernehmen mit einem Unterarm vor der Scheibe. An seinen geraden Kanten rastete der Feinabgleich ein: Das Netz verrutschte, und nach dem
// Wegnehmen hieß es weiter „Es stecken noch Pfeile“. Kamera 35 Grad seitlich, ohne Zoom. Aufruf: node test/einrichten-hand.js http://localhost:8099/
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'autocal.js'),'utf8'),a=src.indexOf('function camera('),b=src.indexOf('const cases=[]');
const W=960,H=540,R={bull:6.35,outer:15.9,t1:99,t2:107,d1:162,d2:170};let seed=7;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},gauss=()=>(rnd()+rnd()+rnd()-1.5)*2;
const {camera,render}=new Function('V','W','H','gauss',src.slice(a,b)+';return{camera,render}')({R},W,H,gauss);
const URL0=process.argv[2]||'http://localhost:8099/';let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++};
const cam=camera(35,10,1000,0,.968),raw=Buffer.from(render(cam,1,2,[],0).buffer);
const MOCK=({W,H})=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),s=document.createElement('canvas');s.width=W;s.height=H;const M=window.__k={amp:0,arm:null,pfeile:[]};
  M.lage=n=>{const t=n/1000;return[M.amp*(Math.sin(t*13.8)+.4*Math.sin(t*23)),M.amp*.4*Math.sin(t*18)]};
  const malen=()=>{const[x,y]=M.lage(performance.now());cx.fillStyle='rgb(150,140,125)';cx.fillRect(0,0,W,H);cx.drawImage(s,x,y);
    for(const[px,py]of M.pfeile){cx.save();cx.translate(px+x,py+y);cx.rotate(.35);cx.fillStyle='rgb(60,75,190)';cx.fillRect(-2.5,0,5,55);cx.fillRect(-12,42,24,32);cx.restore()}
    if(M.arm){cx.fillStyle='rgb(150,105,80)';cx.save();cx.translate(M.arm[0],M.arm[1]);cx.rotate(M.arm[4]||0);cx.fillRect(0,0,M.arm[2],M.arm[3]);cx.restore()}};
  window.__load=async()=>{s.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(await(await fetch('/__b')).arrayBuffer()),W,H),0,0)};setInterval(malen,50);
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>cv.captureStream(20),enumerateDevices:async()=>[]}})};
(async()=>{const br=await chromium.launch(),err=[];let P=null;
 const auf=async()=>{const c=await br.newContext({viewport:{width:402,height:714},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.route('**/__b',r=>r.fulfill({body:raw,contentType:'application/octet-stream'}));await p.addInitScript(MOCK,{W,H});await p.goto(URL0);
  await p.waitForFunction(()=>typeof Cam!=='undefined'&&window.CamAuto);await p.evaluate(()=>__load());P=P||(await p.evaluate(()=>Vision.ref)).map(([x,y])=>cam.proj([x,y,0]));await p.evaluate(()=>{camFrom='home';go('camera');ACT.camOn()});await p.waitForFunction(()=>/Scheibe .*erkannt/.test($('camMsg')?.textContent||''),null,{timeout:20000});await p.waitForTimeout(2000);return p};
 const ab=p=>p.evaluate(P=>{const l=__k.lage(performance.now());return Math.max(...Cam.pts.map((q,i)=>Math.hypot(q[0]-P[i][0]-l[0],q[1]-P[i][1]-l[1])))},P),stelle=(p,o)=>p.evaluate(o=>Object.assign(__k,o),o),tipp=p=>p.evaluate(()=>{document.querySelector('[data-act=camOk]').click()});
 // Der Arm muss auch im gelesenen Bild sein, sonst prüft der Test auf langsamen Rechnern die leere Scheibe
 const da=(p,arm)=>p.waitForFunction(([x,y,w])=>{const i=wx.getImageData(Math.round(x+w/2),Math.round(y+40),1,1).data;return Math.abs(i[0]-150)<14&&Math.abs(i[1]-105)<14&&Math.abs(i[2]-80)<14},arm,{polling:50});

 console.log('Unterarm davor, dann weg');
 for(const[arm,amp]of[[[384,189,240,351],0],[[430,130,234,700],0],[[447,106,221,700,.16],0],[[359,177,283,700],0],[[384,189,240,351],2],[[447,106,221,700,.16],2],[[430,130,234,700],4]]){const p=await auf(),n=`Arm bei ${arm[0]}, Schwung ${amp}: `;await stelle(p,{amp});await stelle(p,{arm});await da(p,arm);await p.waitForTimeout(400);await tipp(p);await p.waitForTimeout(4500);
  const m=await ab(p),an=await p.evaluate(()=>Cam.on);ok(!an,n+'mit Arm nicht übernommen');if(!amp&&arm[0]!==359)ok(m<2,n+`Netz bleibt liegen (${m.toFixed(1)})`);   // Bei 359 ist fast alles verdeckt, da fängt sich das Netz erst danach
  await stelle(p,{arm:null});await p.waitForFunction(()=>Cam.on,null,{timeout:12000}).catch(()=>{});const s=await p.evaluate(()=>[Cam.on,$('camMsg')?.textContent.slice(0,40)]),z=await ab(p);ok(s[0]&&z<2+amp*2,n+`danach von selbst übernommen, Netz ${z.toFixed(1)} daneben${s[0]?'':': '+s[1]}`);await p.context().close()}

 console.log('Arm weg, aber ein Pfeil steckt');
 for(const[pf,amp]of[[[430,250],0],[[540,330],0],[[480,180],2],[[500,400],2]]){const p=await auf(),arm=[384,189,240,351],n=`Pfeil ${pf}, Schwung ${amp}: `;await stelle(p,{amp,arm,pfeile:[pf]});await da(p,arm);await p.waitForTimeout(400);await tipp(p);await p.waitForTimeout(2500);await stelle(p,{arm:null});await p.waitForTimeout(6500);
  ok(await p.evaluate(()=>!Cam.on&&!!Cam.waitT),n+'nicht übernommen, wartet weiter');await stelle(p,{pfeile:[]});await p.waitForFunction(()=>Cam.on,null,{timeout:12000}).catch(()=>{});ok(await p.evaluate(()=>Cam.on),n+'gezogen, von selbst übernommen');await p.context().close()}
 ok(!err.length,'keine Skriptfehler '+(err[0]||''));await br.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
