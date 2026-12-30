process.argv[3]='ohne';process.env.SEED='30';
// Ende-zu-Ende-Test „Kamera wackelfest“: künstliche Kamera wie test/camgame.js, aber das Bild zittert, bekommt Stöße
// mit bleibender Verschiebung und Drehung, einen großen Stoß und eine echte Hand vor der Scheibe.
// Geprüft: schnell „Bereit“, keine Phantompfeile, keine verlorenen Pfeile, Neuausrichtung, ganzes 301-Leg mit Stößen.
// Aufruf: python3 -m http.server 8143 & node test/camshake.js [http://localhost:8143/] [ohne|mit]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8143/';
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const W=960,H=540;

/* --- Szene rendern; T verschiebt/dreht das Bild (wie ein angestoßenes Handy) --- */
function camera(angDeg,elevDeg,dist){
  const a=angDeg*Math.PI/180,e=elevDeg*Math.PI/180,C=[dist*Math.sin(a)*Math.cos(e),dist*Math.sin(e),dist*Math.cos(a)*Math.cos(e)];
  const n=Math.hypot(...C),fw=C.map(v=>-v/n),up=[0,1,0];
  let r=[fw[1]*up[2]-fw[2]*up[1],fw[2]*up[0]-fw[0]*up[2],fw[0]*up[1]-fw[1]*up[0]];const rn=Math.hypot(...r);r=r.map(v=>v/rn);
  const u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]],F=W*.95*(dist/1000);
  return{C,F,proj(P){const d=[P[0]-C[0],P[1]-C[1],P[2]-C[2]],z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2];return[W/2+F*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/z,H/2-F*(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/z,z]},
    ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[fw[0]+x*r[0]+y*u[0],fw[1]+x*r[1]+y*u[1],fw[2]+x*r[2]+y*u[2]]}};
}
const cam0=camera(35,10,1000);
const tmat=(t={})=>{const a=(t.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=W/2,cy=H/2;return[c,-s,cx-c*cx+s*cy+(t.dx||0),s,c,cy-s*cx-c*cy+(t.dy||0)]};
const ap=(M,x,y)=>[M[0]*x+M[1]*y+M[2],M[3]*x+M[4]*y+M[5]];
const inv=M=>{const d=M[0]*M[4]-M[1]*M[3];return[M[4]/d,-M[1]/d,(M[1]*M[5]-M[4]*M[2])/d,-M[3]/d,M[0]/d,(M[3]*M[2]-M[0]*M[5])/d]};
function mkcam(t){const M=tmat(t),Mi=inv(M);return{C:cam0.C,F:cam0.F,proj(P){const p=cam0.proj(P),q=ap(M,p[0],p[1]);return[q[0],q[1],p[2]]},ray(px,py){const q=ap(Mi,px,py);return cam0.ray(q[0],q[1])}}}
function boardColor(x,y){const R=V.R,rr=Math.hypot(x,y),wire=w=>Math.abs(rr-w)<.6;
  if(rr>225)return[150,140,125];if(rr>R.d2)return[22,20,18];
  if(wire(R.bull)||wire(R.outer)||wire(R.t1)||wire(R.t2)||wire(R.d1)||wire(R.d2))return[190,190,185];
  if(rr<=R.bull)return[200,40,35];if(rr<=R.outer)return[30,130,70];
  const ang=(Math.atan2(x,y)*180/Math.PI+369)%360,i=Math.floor(ang/18)%20,fr=ang%18;
  if((fr<.5||fr>17.5)&&rr>R.outer)return[190,190,185];
  const dark=i%2===0,ring=(rr>=R.t1&&rr<=R.t2)||rr>=R.d1;
  return ring?(dark?[200,40,35]:[30,130,70]):(dark?[25,23,20]:[235,220,180])}
const bases={};
function base(t){const k=JSON.stringify(t);if(bases[k])return bases[k];const cam=mkcam(t),img=new Float32Array(W*H*3);
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const d=cam.ray(px,py),s=-cam.C[2]/d[2],x=cam.C[0]+s*d[0],y=cam.C[1]+s*d[1];
    const c=s>0?boardColor(x,y):[90,90,90],l=.85+.15*Math.cos((x+y)/400),i=(py*W+px)*3;img[i]=c[0]*l;img[i+1]=c[1]*l;img[i+2]=c[2]*l}return bases[k]=img}
function capsule(cam,img,P,Q,rad,col,shade){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rad/p[2],rq=cam.F*rad/q[2],m=Math.max(rp,rq)+2;
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-m)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+m)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-m)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+m));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const r=rp+(rq-rp)*t,d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy),cov=Math.max(0,Math.min(1,r+.5-d));
    if(cov<=0)continue;const i=(y*W+x)*3,s=shade?1-.5*(d/(r+.5)):1;for(let c=0;c<3;c++)img[i+c]=img[i+c]*(1-cov)+col[c]*s*cov}}
function shadow(cam,img,P,Q,rad,amt){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rad*2/p[2];
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-rp-4)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+rp+4)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-rp-4)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+rp+4));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy);if(d>rp+3)continue;const k=1-amt*Math.max(0,1-d/(rp+3)),i=(y*W+x)*3;img[i]*=k;img[i+1]*=k;img[i+2]*=k}}
function drawDart(cam,img,[x,y],k){let dir=[[.08,.12,1],[-.1,.18,1],[.02,.05,1],[-.05,.1,1]][k%4];const n=Math.hypot(...dir);dir=dir.map(v=>v/n);
  const at=s=>[x+dir[0]*s,y+dir[1]*s,dir[2]*s],sh=s=>{const p=at(s);return[p[0],p[1]-p[2]*.6,0]};
  shadow(cam,img,sh(4),sh(150),3,.35);capsule(cam,img,at(0),at(32),1.1,[170,170,175],true);capsule(cam,img,at(32),at(80),3.4,[60,60,66],true);
  capsule(cam,img,at(80),at(118),2.2,[30,30,32],true);capsule(cam,img,at(112),at(150),9,[[40,180,230],[230,200,40],[240,240,240],[200,40,160]][k%4],false)}
const scenes={};
function scene(darts,t={}){const key=JSON.stringify([darts,t]);if(!scenes[key]){const cam=mkcam(t),img=base(t).slice();darts.forEach((d,k)=>drawDart(cam,img,d,k));
  const o=Buffer.alloc(W*H*4);for(let i=0,j=0;i<img.length;i+=3,j+=4){o[j]=img[i];o[j+1]=img[i+1];o[j+2]=img[i+2];o[j+3]=255}scenes[key]=o}return key}
const at=(n,m,da=0)=>{if(n===25)return m===2?[0,0]:[0,11];const a=(V.ORDER.indexOf(n)*18+da)*Math.PI/180,r=m===3?103:m===2?166:m===1?136:200;return[+(r*Math.sin(a)).toFixed(2),+(r*Math.cos(a)).toFixed(2)]};
const truth=V.Vision.ref.map(([x,y])=>cam0.proj([x,y,0]).slice(0,2));
let seed=3;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const JIT=[...Array(6)].map(()=>({dx:+((rnd()*2-1)*2).toFixed(2),dy:+((rnd()*2-1)*2).toFixed(2),rot:+((rnd()*2-1)*.05).toFixed(3)}));

/* --- künstliche Kamera im Browser: zeigt ein Bild, auf Wunsch zitternd (wechselnde Bilder) und mit bewegter Hand --- */
const MOCK=`(()=>{const cv=document.createElement('canvas');cv.width=${W};cv.height=${H};const cx=cv.getContext('2d');let cur=null,set=null,hand=0,handUntil=0;const cache={};
  cx.fillStyle='#555';cx.fillRect(0,0,cv.width,cv.height);
  const load=async k=>{if(!cache[k]){const b=await(await fetch('/__f/'+encodeURIComponent(k))).arrayBuffer();cache[k]=new ImageData(new Uint8ClampedArray(b),${W},${H})}return cache[k]};
  function paint(){if(set&&set.length)cur=set[Math.floor(Math.random()*set.length)];if(!cur)return;cx.putImageData(cur,0,0);
    if(handUntil>Date.now()){hand++;const x=${W}*.25+Math.sin(hand*.7)*120,y=${H}*.15+Math.cos(hand*.5)*40;cx.fillStyle='#c08a6a';cx.fillRect(x,y,${W}*.25,${H}*.6);cx.fillStyle='#8a5a40';cx.fillRect(x+30,y+20,40,${H}*.5)}}
  setInterval(paint,60);
  window.__cam={async show(k){cur=await load(k);set=null;paint()},async jitter(ks){const a=[];for(const k of ks)a.push(await load(k));set=a},hand(ms){handUntil=Date.now()+ms}};
  const gum=async c=>cv.captureStream(20);
  if(!navigator.mediaDevices)Object.defineProperty(navigator,'mediaDevices',{value:{}});
  navigator.mediaDevices.getUserMedia=gum;navigator.mediaDevices.enumerateDevices=async()=>[{kind:'videoinput',label:'Rückkamera',deviceId:'mock'}];
})()`;

// Zwei Durchgänge. Ohne KI: Die Messung selbst muss jeden Pfeil treffen. Mit KI: Sie hat an echten Fotos gelernt, bei gezeichneten Pfeilen macht sie aus T1, T19 und T16 jedes Mal 1, 19 und 16
// (gemessen am 29.12.2026 in 12 von 12 Läufen, alte und neue Fassung). An 389 echten Pfeilen berichtigt sie 39 und verdirbt 2. Mehr als diese drei falschen darf es nicht geben.
// Dauerzittern: Das Bild springt alle 60 ms um bis zu 2 Punkte, ohne Pause. Dort ist mal einer, mal sind zwei von drei Pfeilen falsch, mit und ohne KI (15 Läufe). Drei falsche wären neu und sind rot.
// Falsche stehen immer in der Ausgabe. Der Stand im Spiel muss in jedem Fall zu dem passen, was gelesen wurde.
const GRENZE={ruhig:{ohne:0,mit:3},zittern:2};
let fails=0;const res={};const ok=(c,msg,key)=>{console.log((c?'  ok   ':'  FAIL ')+msg);if(!c)fails++;if(key)res[key]=(res[key]??true)&&!!c};
const MIT=process.argv[3]==='mit';
(async()=>{
  // Beide Durchgänge nacheinander, jeder für sich
  if(!process.argv[3]){let c=0;for(const w of['ohne','mit'])c|=await new Promise(f=>require('child_process').spawn(process.execPath,[...process.execArgv,__filename,URL,w],{stdio:'inherit'}).on('close',c=>f(c?1:0)));process.exit(c)}
  console.log(`===== ${MIT?'mit':'ohne'} KI =====`);
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/__f/*',r=>{const k=decodeURIComponent(r.request().url().split('/__f/')[1]);r.fulfill({status:200,body:scenes[k],contentType:'application/octet-stream'})});
  await ctx.addInitScript(`{let a=${+process.env.SEED||1};Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}`);
  await ctx.addInitScript(MOCK);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('     Seitenfehler:',e.message)});p.on('dialog',d=>d.accept());
  await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  if(+process.env.BREMSE>1){const cd=await ctx.newCDPSession(p);await cd.send('Emulation.setCPUThrottlingRate',{rate:+process.env.BREMSE})}
  await p.reload();await p.waitForTimeout(400);await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.evaluate(()=>{$('eName').value='Maxi';ACT.esave()});await p.waitForTimeout(300);
  await p.evaluate(t=>{localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}));SET.sfx=false;SET.voice=false},truth);
  ok(await p.evaluate(mit=>{const da=typeof KI!=='undefined'&&!!KI.pruef;if(!mit&&da)KI.pruef=()=>{};return da},MIT),'KI ist geladen'+(MIT?'':' und für diesen Durchgang aus'));
  const falsch={ruhig:[],zittern:[]};let pf=0,rem=[301,301],tu=[];
  const wert=l=>{l=l.replace('*','');if(l==='Bull')return 50;const m=/^([DT]?)(\d+)$/.exec(l);return m?m[2]*({D:2,T:3}[m[1]]||1):0};
  const stand=async(cur,was,key)=>{rem[cur]-=tu.reduce((a,x)=>a+x,0);tu=[];const s=await st();ok(s.rem[cur]===rem[cur],`${was} Rest ${s.rem[cur]}, passend zu den gelesenen Pfeilen (${rem[cur]})`,key);return s};
  const SLOW=+(process.env.SLOW||2);
  let board=[],T={};
  const show=async(d=board,t=T)=>{board=d;T=t;await p.evaluate(k=>__cam.show(k),scene(board,T))};
  const jitter=async(d=board,c={})=>{board=d;await p.evaluate(ks=>__cam.jitter(ks),JIT.map(j=>scene(board,{dx:(c.dx||0)+j.dx,dy:(c.dy||0)+j.dy,rot:(c.rot||0)+j.rot})))};
  const st=()=>p.evaluate(()=>({cur:G.cur,turn:G.turn.map(d=>lab(d)+(d.src==='cam'?'*':'')),rem:G.ps.map(q=>q.rem),over:G.over,st:Cam.st,pill:$('camPill').textContent,toast:$('toast').textContent}));
  const until=async(f,ms=7000)=>{const t0=Date.now();ms*=SLOW;while(Date.now()-t0<ms){if(await p.evaluate(f))return Date.now()-t0;await p.waitForTimeout(100)}return false};
  const ready=(ms=8000)=>until(()=>Cam.on&&Cam.st==='ready',ms);
  const throwAt=async(n,m,da,want,key,mode)=>{const before=(await st()).turn.length;const d=[...board,at(n,m,da)];if(mode)await jitter(d,mode);else await show(d);
    const got=await until(`G.turn.length>${before}`);await p.waitForTimeout(1500);const s=await st();
    pf++;const g=s.turn[before],stimmt=g===want+'*';if(g)tu.push(wert(g));if(!stimmt){falsch[mode?'zittern':'ruhig'].push(want+' als '+g);console.log(`  falsch ${want}: Aufnahme ${s.turn.join(' ')}`)}
    ok(got&&s.turn.length===before+1,`ein Wurf, ein Pfeil (${want}: ${s.turn.join(' ')})`,key);return s};
  const pull=async(mode)=>{const lg=await p.evaluate(()=>G.log.length);if(mode)await jitter([],mode);else await show([]);return until(`G.log.length>${lg}||G.over!==null`,9000)};
  const newGame=async()=>{await p.evaluate(()=>{go('home');startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}])})};
  const restartCam=async()=>{await show([],{});await p.waitForTimeout(1000);await p.evaluate(t=>{localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}))},truth);
    await p.evaluate(()=>{Cam.pts=JSON.parse(localStorage.getItem('180.cal')).pts;Cam.arm()})};

  await show([]);
  await p.evaluate(()=>{camFrom='home';go('camera')});await p.waitForTimeout(300);await p.click('[data-act=camOn]');await p.waitForTimeout(1500);
  await p.click('[data-act=camOk]');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>Cam.on&&!!Cam.cal),'Kamera eingerichtet');

  console.log('a) Dauerzittern 1 bis 2 px');
  await newGame();await jitter([]);await p.evaluate(()=>Cam.rearm());
  const tr=await ready(2000/SLOW*1.0+2000);console.log('     Bereit nach',tr,'ms');ok(tr!==false&&tr<=2600,'unter Zittern schnell „Bereit“',"a");
  {const q=[];for(let i=0;i<15;i++){await p.waitForTimeout(200);q.push(await p.evaluate(()=>Cam.st+'/'+JSON.stringify(Cam.w.last)))}ok(q.every(x=>x.startsWith('ready')),'bleibt „Bereit“ '+q.join(' '),'a')}
  if(process.env.ONLY_A)process.exit(fails?1:0);
  await throwAt(20,3,-4,'T20','a',{});await throwAt(20,3,0,'T20','a',{});await throwAt(5,1,0,'5','a',{});
  ok(await pull({}),'Ziehen unter Zittern schaltet weiter','a');let s=await stand(0,'Maxi','a');ok(s.cur===1,'Tom ist dran','a');

  console.log('b) Stoß mit bleibender Verschiebung (leer und mit Pfeilen)');
  await show([],{});await ready();
  await throwAt(19,1,0,'19','b');await show(board,{dx:5,dy:-3,rot:.5});await p.waitForTimeout(2500);
  s=await st();ok(s.turn.length===1,`Stoß mit steckendem Pfeil: kein Phantompfeil (${s.turn})`,'b');
  const vor=await p.evaluate(t=>[+Cam.w.stab.disp.toFixed(2),+Math.hypot(Cam.pts[0][0]-t[0][0],Cam.pts[0][1]-t[0][1]).toFixed(2),Cam.dbg?.fr,Cam.w.stab.ok,Cam.st],truth);await throwAt(7,3,0,'T7','b');{const q=await p.evaluate(()=>{const d=G.turn[1];return d?[lab(d),+Math.hypot(d.x,d.y).toFixed(2),+(d.x).toFixed(1),+(d.y).toFixed(1),'disp',+Cam.w.stab.disp.toFixed(2),Cam.dbg?.fr]:null});const gut=q&&q[0]==='T7';console.log((gut?'':'FEHLER ')+'T7MESS',process.env.SEED,process.env.BREMSE||1,JSON.stringify(q),'vor',JSON.stringify(vor));await b.close();process.exit(gut?0:1)}await throwAt(16,1,0,'16','b');
  ok(await pull(),'Ziehen nach dem Stoß','b');s=await stand(1,'Tom','b');ok(s.cur===0,'Maxi ist dran','b');
  ok(await until(()=>Cam.pts&&Math.abs(Cam.pts[0][0]-JSON.parse(localStorage.getItem('180.cal')).pts[0][0])<.01,3000)!==false,'gespeicherte Punkte nachgeführt','b');
  const moved=await p.evaluate(t=>Math.hypot(Cam.pts[0][0]-t[0][0],Cam.pts[0][1]-t[0][1]),truth);console.log('     Punkte verschoben um',moved.toFixed(1),'px');ok(moved>3,'Punkte folgen der Kamera','b');
  await ready();
  // Stoß bei leerer Scheibe: 8 px, Drehung
  await show([],{dx:-3,dy:5,rot:-.5});await p.waitForTimeout(2500);ok(await ready(),'leerer Stoß: bleibt bereit','b');
  await throwAt(20,1,0,'20','b');await throwAt(1,3,0,'T1','b');await throwAt(18,1,0,'18','b');
  ok(await pull(),'weiter','b');s=await stand(0,'Maxi','b');

  console.log('c) Großer Stoß 30 px');
  await show([],{dx:27,dy:-12,rot:1.2});
  const tc=await ready(9000);await p.waitForTimeout(1500);s=await st();ok(tc!==false,`wieder bereit nach ${tc} ms`,'c');
  ok(/neu ausgerichtet/.test(s.toast),`Hinweis „Kamera neu ausgerichtet“ (${s.toast.slice(-60)})`,'c');
  await throwAt(17,1,0,'17','c');await throwAt(3,2,0,'D3','c');await p.evaluate(()=>ACT.miss());
  ok(await pull(),'weiter','c');s=await stand(1,'Tom','c');
  // sehr großer Stoß: Scheibe automatisch neu suchen
  await ready();await show([],{dx:-110,dy:25,rot:3});const tl=await until(`Math.hypot(Cam.pts[0][0]-${truth[0][0]},Cam.pts[0][1]-${truth[0][1]})>60`,15000);console.log('     neu gefunden nach',tl,'ms');const tg=await ready(15000);s=await st();ok(tg!==false,`nach sehr großem Stoß wieder bereit (${tg} ms, ${s.pill})`,'c');
  await throwAt(20,3,0,'T20','c');await throwAt(20,1,0,'20','c');await throwAt(12,1,0,'12','c');
  ok(await pull(),'weiter','c');s=await stand(0,'Maxi','c');

  console.log('d) Echte Hand vor der Scheibe');
  await ready();await p.evaluate(()=>__cam.hand(3000));await p.waitForTimeout(700);
  const sts=[];for(let i=0;i<10;i++){sts.push(await p.evaluate(()=>Cam.st));await p.waitForTimeout(200)}console.log('     Zustände',sts.join(' '));
  ok(sts.filter(x=>x==='move'||x==='blocked').length>=8,'Hand: Bewegung oder Sicht verdeckt','d');
  await p.waitForTimeout(1500);ok(await ready(),'nach der Hand wieder bereit','d');s=await st();ok(s.turn.length===0,`keine Phantompfeile (${s.turn})`,'d');

  console.log('e) Ganzes 301-Leg mit Stößen');
  await newGame();rem=[301,301];tu=[];await restartCam();ok(await ready(),'Bereit','e');
  const P=[{dx:0,dy:0,rot:0},{dx:4,dy:2,rot:.3},{dx:-2,dy:6,rot:-.4},{dx:7,dy:-4,rot:.5},{dx:1,dy:1,rot:0}];let k=0;
  const turns=[[[20,3,-3,'T20'],[20,3,3,'T20'],[20,3,0,'T20']],[[19,1,0,'19'],[3,1,0,'3'],[17,1,0,'17']],[[19,3,0,'T19'],[16,3,0,'T16'],[8,2,0,'D8']],[[1,1,0,'1'],[2,1,0,'2'],[20,1,0,'20']]];
  // Maxi: 180, Tom 39, Maxi 121 = T19 T16 D8 -> aus
  let wer=0;for(const au of turns.slice(0,3)){for(const [n,m,da,w] of au){await throwAt(n,m,da,w,'e');if(k%2===0){await show(board,P[(++k)%P.length]);await p.waitForTimeout(1800)}else k++}
    // Auf null, aber ein Pfeil der Aufnahme ist unsicher gelesen: Dann fragt die App, und erst die Antwort beendet das Leg (js/siegfrage.js)
    const f=await p.evaluate(()=>[SiegFrage.offen(),G.turn.some(d=>d.src==='cam'&&(d.conf??1)<UNSURE)]);if(f[0]){ok(f[1],'Siegfrage nur bei einem unsicheren Pfeil','e');await p.click('[data-act=sfJa]')}
    ok(await pull(),'Ziehen','e');if(rem[wer]-tu.reduce((a,x)=>a+x,0)>0)await stand(wer,'Ganzes Leg','e');wer=1-wer}
  s=await st();const aus=rem[0]-tu.reduce((a,x)=>a+x,0)===0;ok(MIT&&!aus&&falsch.ruhig.length||s.over===0,`Leg gewonnen (over=${s.over}, Rest ${s.rem})${aus?'':', nicht auf null wegen falsch gelesener Pfeile'}`,'e');

  const gz=GRENZE.ruhig[MIT?'mit':'ohne'];ok(falsch.ruhig.length<=gz,`ruhig und nach Stößen: ${falsch.ruhig.length} von ${pf-3} falsch, erlaubt ${gz} (${falsch.ruhig.join(', ')})`,'Pfeile');
  ok(falsch.zittern.length<=GRENZE.zittern,`unter Dauerzittern: ${falsch.zittern.length} von 3 falsch, erlaubt ${GRENZE.zittern} (${falsch.zittern.join(', ')})`,'Pfeile');
  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  console.log('Szenarien:',Object.entries(res).map(([k,v])=>k+(v?' ok':' FAIL')).join(', '));
  console.log(fails?`${fails} Prüfungen fehlgeschlagen`:'alles grün');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
