// Ende-zu-Ende-Test: ganze X01-Legs nur über die Kamera spielen.
// Eine künstliche Kamera (Canvas-Stream statt getUserMedia) zeigt eine in Perspektive gerenderte Scheibe,
// Pfeile stecken nacheinander und werden wieder gezogen. Geprüft wird das Zusammenspiel Kamera <-> Spiel:
// Punkte, Weiterschalten beim Ziehen, Bot-Aufnahmen, zwei Menschen am selben Handy, Doppelzählung bei
// Antippen + Kamera, Korrekturmodus, Kamera-Abbruch, Drehen des Handys, Wechsel zur Kamera-Seite.
// Aufruf: python3 -m http.server 8102 & node test/camgame.js [http://localhost:8102/]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8102/';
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
const MOCK=`(()=>{const cv=document.createElement('canvas');cv.width=${W};cv.height=${H};const cx=cv.getContext('2d');let cur=null,hand=0,wink=0,rot=false;const cache={};
  cx.fillStyle='#555';cx.fillRect(0,0,cv.width,cv.height);
  function paint(){if(!cur)return;if(rot){if(cv.width!==${H}){cv.width=${H};cv.height=${W}}cx.save();cx.translate(${H},0);cx.rotate(Math.PI/2);cx.putImageData(cur,0,0);cx.restore();cx.drawImage(cv,0,0)}
    else{if(cv.width!==${W}){cv.width=${W};cv.height=${H}}cx.putImageData(cur,0,0)}
    if(hand>Date.now()){cx.fillStyle='rgba(40,30,25,.55)';cx.fillRect(cv.width*.3,cv.height*.2,cv.width*.45,cv.height*.7)}
    if(wink>Date.now()){cx.fillStyle='rgb(170,120,90)';cx.fillRect(cv.width*(.42+.12*Math.sin(Date.now()/130)),cv.height*(.3+.1*Math.cos(Date.now()/170)),cv.width*.14,cv.height*.7)}}
  setInterval(paint,60);
  window.__cam={async show(k,ohne){if(!cache[k]){const b=await(await fetch('/__f/'+encodeURIComponent(k))).arrayBuffer();cache[k]=new ImageData(new Uint8ClampedArray(b),${W},${H})}if(!ohne)hand=Date.now()+350;cur=cache[k];paint()},
    rotate(v){rot=v},wink(ms){wink=Date.now()+ms},streams:[]};
  const gum=async c=>{const s=cv.captureStream(20);window.__cam.streams.push(s);return s};
  if(!navigator.mediaDevices)Object.defineProperty(navigator,'mediaDevices',{value:{}});
  navigator.mediaDevices.getUserMedia=gum;navigator.mediaDevices.enumerateDevices=async()=>[{kind:'videoinput',label:'Rückkamera',deviceId:'mock'}];
})()`;

let fails=0;const ok=(c,msg)=>{console.log((c?'  ok   ':'  FAIL ')+msg);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/__f/*',r=>{const k=decodeURIComponent(r.request().url().split('/__f/')[1]);r.fulfill({status:200,body:scenes[k],contentType:'application/octet-stream'})});
  await ctx.addInitScript(MOCK);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('     Seitenfehler:',e.message)});p.on('dialog',d=>d.accept());
  await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  await p.reload();await p.waitForTimeout(400);await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.evaluate(()=>{$('eName').value='Maxi';ACT.esave()});await p.waitForTimeout(300);
  await p.evaluate(t=>{localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}));SET.sfx=false;SET.voice=false},truth);
  let board=[];const show=async d=>{board=d;await p.evaluate(k=>__cam.show(k),scene(board))};
  const add=async (n,m,da)=>show([...board,at(n,m,da)]);
  const st=()=>p.evaluate(()=>({cur:G.cur,turn:G.turn.map(d=>lab(d)+(d.src==='cam'?'*':'')),rem:G.ps.map(q=>q.rem),over:G.over,on:Cam.on,st:Cam.st,pill:$('camPill').textContent,sel}));
  const SLOW=+(process.env.SLOW||2.5);// Zeitreserve für langsame Rechner
  const until=async(f,ms=7000)=>{const t0=Date.now();ms*=SLOW;while(Date.now()-t0<ms){if(await p.evaluate(f))return true;await p.waitForTimeout(100)}return false};
  const ready=()=>until(()=>Cam.on&&Cam.st==='ready',8000);
  const dart=async(n,m,da,want)=>{const before=(await st()).turn.length;await add(n,m,da);const got=await until(`G.turn.length>${before}`);await p.waitForTimeout(1200);const s=await st();
    ok(got&&s.turn.length===before+1&&s.turn[before]===want+'*',`Kamera-Pfeil ${want}: Aufnahme ${s.turn.join(' ')}`);return s};
  const pull=async()=>{const c=(await st()).cur,lg=await p.evaluate(()=>G.log.length);await show([]);return until(`G.log.length>${lg}||G.over!==null`,8000)};

  await show([]);
  await p.evaluate(()=>{camFrom='home';go('camera')});await p.waitForTimeout(300);await p.click('[data-act=camOn]');await p.waitForTimeout(1500);
  await p.click('[data-act=camOk]');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>Cam.on&&!!Cam.cal),'Kamera eingerichtet');

  console.log('1) Zwei Menschen am selben Handy, 301 Double Out');
  await p.evaluate(()=>startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}]));
  ok(await ready(),'Kamera meldet „Bereit“');
  await dart(20,3,-4,'T20');await dart(20,3,0,'T20');await dart(20,3,4,'T20');
  ok(await pull(),'Ziehen schaltet weiter');let s=await st();ok(s.cur===1&&s.rem[0]===121,`Maxi Rest 121, Tom am Zug (${s.rem} cur ${s.cur})`);
  await ready();
  // Tom tippt den ersten Pfeil selbst ein, bevor die Kamera ihn meldet: darf nicht doppelt zählen
  // Erst steckt er und die Kamera sieht die Bewegung, dann wird getippt. Fliegt ein Pfeil erst nach dem Tippen, ist es ein neuer (test/nicht-erkannt.js)
  await p.waitForFunction(()=>Cam.st==='ready');await add(19,1,2);ok(await p.waitForFunction(()=>Cam.st!=='ready'||G.turn.length,null,{polling:20,timeout:20000}).then(()=>true,()=>false),'Kamera sieht den Pfeil kommen');await p.evaluate(a=>throwDart(hitAt(a[0]+1.5,a[1]-1),'tap'),at(19,1,2));await p.waitForTimeout(2500);s=await st();ok(s.turn.length===1&&s.turn[0]==='19',`Antippen + Kamera zählt einmal (${s.turn.join(' ')})`);
  await dart(5,1,0,'5');
  await p.evaluate(()=>ACT.miss());s=await st();ok(s.turn.join(' ')==='19 5* 0',`Daneben-Knopf (${s.turn.join(' ')})`);
  ok(await pull(),'Ziehen schaltet weiter');s=await st();ok(s.cur===0&&s.rem[1]===277,`Tom Rest 277 (${s.rem})`);
  await ready();
  // Maxi: Korrekturmodus offen, während der nächste Pfeil kommt -> Pfeil darf nicht verloren gehen
  await dart(20,3,0,'T20');
  await p.evaluate(()=>ACT.sel({dataset:{i:0}}));
  await dart(17,3,0,'T17');
  await p.evaluate(()=>{if(sel!==null)ACT.sel({dataset:{i:sel}})});
  await dart(5,2,0,'D5');
  // Gemalte Bilder: Ist die KI bei einem Pfeil der Siegaufnahme unsicher, steht „Stimmt nicht?“ da, und gebucht wird erst drei Sekunden nach dem Jubel (test/siegfrage.js)
  await p.waitForTimeout(1500);{const[f,u]=await p.evaluate(()=>[!!document.querySelector('#sgJ,#sgN'),G.turn.some(unsure)]);ok(f===u,`Knopf „Stimmt nicht?“ nur bei einem unsicheren Pfeil (${u?'unsicher, Knopf da':'alle sicher, kein Knopf'})`)}
  ok(await pull(),'Ziehen nach dem Checkout');await until(()=>G.over!==null,15000);s=await st();ok(s.over===0,`Leg gewonnen (over=${s.over}, Rest ${s.rem})`);
  await p.waitForTimeout(800);

  console.log('2) Gegen Bot: Bot-Aufnahmen verbrauchen keine Kamera-Pfeile');
  await p.evaluate(()=>{go('home');startGame('x01',{start:501,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name},botPart(3)])});
  ok(await ready(),'Bereit');
  await dart(20,1,0,'20');await dart(1,1,0,'1');await dart(18,1,0,'18');
  ok(await pull(),'Ziehen -> Bot am Zug');
  // Pfeil, der schon während der Bot-Aufnahme steckt, gehört zur nächsten eigenen Aufnahme
  await add(20,3,0);
  ok(await until(()=>G.cur===0&&!G.turn.some(d=>d.src==='bot'),15000),'Bot fertig, wieder Maxi');
  ok(await until(()=>G.turn.length===1,8000),'Pfeil aus der Bot-Zeit zählt für Maxi');
  s=await st();ok(s.turn[0]==='T20*'&&(await p.evaluate(()=>G.log.filter(l=>l.p===1).every(l=>l.src==='bot'))),`Bot-Pfeile nur vom Bot (${s.turn})`);

  // Das Spiel wird nicht angehalten, aber groß gesagt und lässt sich nachtragen (js/nachtrag.js)
  console.log('2b) Wurf gesehen, aber nicht verortet: Ziehen darf ihn nicht still als Daneben werten');
  const lg=await p.evaluate(()=>G.log.length),r0=await p.evaluate(()=>G.ps[0].rem);await p.evaluate(()=>Cam.w.cb.blind());await show([]);ok(await until(`G.log.length>=${lg}+3`),'gezogen: es geht weiter');
  const nk=await p.evaluate(()=>document.getElementById('nachtrag')?.textContent||'');ok(/Nur 1 Pfeil gezählt.*2. Pfeil eintragen/.test(nk),'und es wird gesagt: '+nk);
  await p.evaluate(()=>document.querySelector('[data-act=ntRein]').click());await p.evaluate(a=>throwDart(hitAt(...a),'tap'),at(20,3,0));ok(await p.evaluate(([n,r])=>lab(G.log[n+1])==='T20'&&G.log[n+1].p===0&&G.ps[0].rem===r-120,[lg,r0]),'von Hand nachgetragen, zählt für Maxi');
  ok(await until(()=>G.cur===0&&G.turn.length===0&&G.log.filter(l=>l.p===1).length>=6,15000*1),'Bot -> wieder Maxi');
  ok(await ready(),'Bereit');
  console.log('3) Wechsel zur Kamera-Seite mitten in der Aufnahme und zurück');
  await p.evaluate(()=>ACT.camera());await p.waitForTimeout(800);await p.evaluate(()=>go('game'));await p.waitForTimeout(300);
  await dart(19,1,0,'19');
  s=await st();ok(s.on&&s.turn.length===1,`Kamera zählt nach Rückkehr weiter (${s.turn})`);

  console.log('3b) Kamerabild klein, groß und aus: die Erkennung läuft immer weiter');
  const bild=()=>p.evaluate(()=>({klein:$('camMini').checkVisibility(),gross:!!document.getElementById('miniG'),fd:Cam.dbg.fd}));let bi=await bild();ok(bi.klein&&!bi.gross,'im Spiel ist das kleine Bild da');
  await p.click('#camMini');await p.waitForTimeout(300);bi=await bild();ok(bi.gross,'Antippen macht es groß');await dart(18,1,0,'18');ok((await bild()).fd>bi.fd,'Erkennung lief bei großem Bild weiter');
  await p.click('.cam-g');ok(!(await bild()).gross,'nochmal tippen schließt es');
  await p.evaluate(()=>{SET.mini=false;updPlay()});bi=await bild();ok(!bi.klein,'Bild ausgeschaltet');/* nicht die 5: neben 19 und 18 liest die Erkennung sie hier als 20, mit und ohne Bild */await dart(17,3,0,'T17');ok((await bild()).fd>bi.fd,'Erkennung lief ohne Bild weiter');await p.evaluate(()=>{SET.mini=true;updPlay()});
  ok(await pull(),'Ziehen -> Bot');ok(await until(()=>G.cur===0&&!G.turn.length,15000),'wieder Maxi');await ready();await dart(19,1,0,'19');

  console.log('4) Handy gedreht (Bildformat ändert sich) und zurück');
  await p.evaluate(()=>__cam.rotate(true));await p.waitForTimeout(1500);
  s=await st();console.log('     hoch:',s.pill,'on',s.on);
  await p.evaluate(()=>__cam.rotate(false));await p.waitForTimeout(2500);
  s=await st();ok(s.on,`Nach Zurückdrehen wieder scharf (${s.pill})`);
  ok(await ready(),'wieder bereit');
  if(s.on)await dart(18,1,0,'18');
  s=await st();ok(s.turn.join(' ')==='19* 18*',`Aufnahme nach dem Drehen (${s.turn})`);

  console.log('5) Kamera bricht ab (Spur beendet)');
  await show([]);await p.waitForTimeout(1500);
  await p.evaluate(()=>Cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));await p.waitForTimeout(500);
  s=await st();const toastTxt=await p.evaluate(()=>$('toast').textContent);console.log('     nach Abbruch:',s.pill,'|',toastTxt);
  await p.evaluate(()=>ACT.camera());await p.waitForTimeout(2500);
  s=await st();ok(s.on&&(await p.evaluate(()=>view))==='game',`Antippen startet Kamera neu, bleibt im Spiel (${s.pill})`);
  ok(await ready(),'wieder bereit nach Neustart');

  console.log('6) Alle Pfeile unbemerkt daneben: Hand an der Scheibe, danach frei. Nie still weiterschalten, aber fragen');
  const frage=()=>p.evaluate(()=>document.querySelector('#leerFrage')?.textContent||''),tipp=a=>p.click(`#leerFrage [data-act=${a}]`),hand=async ms=>{await p.evaluate(m=>__cam.wink(m),ms);await p.waitForTimeout(ms+300)};
  await p.evaluate(()=>{go('home');startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}])});
  ok(await ready(),'Bereit');await p.waitForTimeout(4500);
  await hand(300);await p.waitForTimeout(2500);ok(!await frage(),'kurze Bewegung: keine Frage');
  await hand(1800);ok(await until(()=>!!document.querySelector('#leerFrage'),5000),'Hand an der Scheibe, kein Pfeil erkannt: Frage erscheint');
  s=await st();ok(s.cur===0&&!s.turn.length,`nicht still weitergeschaltet (cur ${s.cur})`);
  if(process.env.BILD)await p.screenshot({path:process.env.BILD+'1.png'});
  if(await frage()){await tipp('leerJa');s=await st();ok(s.cur===1&&s.rem[0]===301&&!await frage(),`Weiter: Tom ist dran, Maxi hat drei Pfeile daneben (cur ${s.cur}, ${s.rem})`);
    await hand(1500);await p.waitForTimeout(2000);ok(!await frage(),'gleich nach dem Wechsel wird nicht noch einmal gefragt');
    await p.waitForTimeout(3000);await hand(1800);ok(await until(()=>!!document.querySelector('#leerFrage'),5000),'Tom: Frage erscheint');
    await tipp('leerNein');s=await st();ok(s.cur===1&&!await frage(),'„Ich werfe noch“ lässt Tom dran');
    await hand(1800);ok(await until(()=>!!document.querySelector('#leerFrage'),5000),'nächste Hand fragt wieder');
    // Maxi wirft schon, obwohl die Frage noch offen ist: der Pfeil lässt sich mitnehmen
    await dart(20,3,0,'T20');ok(/Wirft schon/.test(await frage()),'Pfeil bei offener Frage: gehört er dem Nächsten?');if(process.env.BILD)await p.screenshot({path:process.env.BILD+'2.png'});
    await tipp('leerJa');s=await st();ok(s.cur===0&&s.turn.join()==='T20*'&&s.rem[1]===301,`Pfeil zählt für Maxi, Tom ohne Punkte (cur ${s.cur}, ${s.turn}, ${s.rem})`);
    ok(await pull(),'Ziehen schaltet wie immer weiter');s=await st();ok(s.cur===1&&s.rem[0]===241,`Maxi Rest 241 (${s.rem})`)}

  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  console.log(fails?`${fails} Prüfungen fehlgeschlagen`:'alles grün');await b.close();process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
