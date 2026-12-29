// Langsamere Kamera bei wenig Licht (js/camtakt.js): probiert beim Einrichten 15 Bilder pro Sekunde und behält sie nur bei klarem Gewinn.
// Ob ein echtes Handy dann länger belichtet, kann dieser Test nicht zeigen. Er prüft, dass die App richtig entscheidet und nichts Falsches entsteht.
// Aufruf: python3 -m http.server 8163 & node -r ./test/ohne-internet.js test/camtakt.js http://localhost:8163/
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),URL=process.argv[2]||'http://localhost:8163/';
const cg=fs.readFileSync(path.join(__dirname,'camgame.js'),'utf8'),kopf=cg.slice(cg.indexOf('const src='),cg.indexOf('/* --- künstliche Kamera'));
const{scene,scenes,at,truth,W,H}=new Function('require','__dirname','fs','path',(/const[^;]*\bW=/.test(kopf)?'':'const W=960,H=540;')+kopf+';return{scene,scenes,at,truth,W,H}')(require,__dirname,fs,path);
const leer=scene([]),mit=scene([at(20,1)]);let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++};
// hell: Helligkeit, rau/rau15: Rauschen bei 30 und 15 Bildern, kipp: bei 15 Bildern ändert sich die Auflösung.
// schwarz: Grundhelligkeit. In 27 echten Aufnahmen bei gutem Licht lag das Rauschen bei 0,9 bis 2, aber Schwarz blieb grau (Abstand/hell meist 0,75 bis 0,8). Im Dunkeln läuft es zu (0,88)
const MOCK=({W,H,hell,rau,rau15,kipp,schwarz=0})=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),bild={};let cur=null,rate=30,z=1,hand=0;
  const N=new Float32Array(1<<16);for(let i=0;i<N.length;i++)N[i]=(Math.random()+Math.random()+Math.random()-1.5)*2;
  const paint=()=>{if(!cur)return;const o=cx.createImageData(W,H),s=rate<=15?rau15:rau;let k=Math.random()*65536|0;for(let i=0;i<cur.length;i+=4){const n=N[k++&65535]*s+schwarz;o.data[i]=cur[i]*hell+n;o.data[i+1]=cur[i+1]*hell+n;o.data[i+2]=cur[i+2]*hell+n;o.data[i+3]=255}cx.putImageData(o,0,0);
    if(hand>Date.now()){cx.fillStyle='rgb(150,110,85)';cx.fillRect(W*(.35+.1*Math.sin(Date.now()/120)),H*.3,W*.2,H*.7)}};setInterval(paint,60);
  window.__k={log:[],get rate(){return rate},hand(ms){hand=Date.now()+ms},async show(n){bild[n]=bild[n]||new Uint8ClampedArray(await(await fetch('/__f/'+n)).arrayBuffer());cur=bild[n];paint()}};
  if(!navigator.mediaDevices)Object.defineProperty(navigator,'mediaDevices',{value:{}});
  navigator.mediaDevices.getUserMedia=async()=>{const s=cv.captureStream(20),t=s.getVideoTracks()[0];rate=30;t.getCapabilities=()=>({frameRate:{min:1,max:60},zoom:{min:1,max:5,step:.1}});t.getSettings=()=>({width:kipp&&rate<=15?640:W,height:H,frameRate:rate,zoom:z});
    t.applyConstraints=async c=>{rate=Math.min(30,c.frameRate?.max||c.frameRate?.ideal||30);z=c.zoom??c.advanced?.[0]?.zoom??1;window.__k.log.push([rate,z])};return s};
  navigator.mediaDevices.enumerateDevices=async()=>[]};
(async()=>{const b=await chromium.launch();
  const auf=async o=>{const x=await b.newContext({viewport:{width:390,height:844}}),p=await x.newPage();p.fehler=[];p.on('pageerror',e=>p.fehler.push(e.message));p.on('dialog',d=>d.accept());
    await x.route('**/__f/*',r=>r.fulfill({status:200,body:scenes[r.request().url().endsWith('leer')?leer:mit],contentType:'application/octet-stream'}));
    await x.addInitScript(MOCK,{W,H,...o});await x.addInitScript(t=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}))},truth);
    await p.goto(URL);await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.evaluate(()=>{$('eName').value='Test';ACT.esave()});await p.evaluate(()=>{SET.sfx=SET.voice=false});
    await p.evaluate(()=>__k.show('leer'));await p.evaluate(()=>{window.CamAuto&&(CamAuto.soon=()=>{});camFrom='home';go('camera')});await p.waitForTimeout(300);await p.click('[data-act=camOn]');await p.waitForTimeout(500);await p.evaluate(t=>{Cam.pts=t.map(q=>q.slice())},truth);return p};
  const bis=async(p,f,ms=40000)=>{try{await p.waitForFunction(f,null,{timeout:ms,polling:100});return true}catch{return false}};
  const spiel=async p=>{await p.evaluate(()=>{if(!Cam.on)ACT.camOk()});await p.evaluate(()=>{const L=window.__L=[];Cam.w.cb.dart=t=>L.push(lab(hitAt(t.x,t.y)));Cam.w.cb.takeout=()=>L.push('GEZOGEN');Cam.w.cb.blind=()=>L.push('UNKLAR');Cam.w.cb.hand=()=>{};window.human=()=>true;view='bull';setInterval(()=>{view='bull'},50)});   // Die App springt nach dem Übernehmen von selbst nach Hause, dort zählt die Kamera nicht
    const r=await bis(p,()=>Cam.w?.empty&&Cam.st==='ready');await p.waitForTimeout(1500);const vor=await p.evaluate(()=>__L.join(' '));await p.evaluate(()=>{__k.hand(400);__k.show('mit')});await bis(p,()=>__L.length>0,20000);await p.waitForTimeout(1500);return[r,vor,await p.evaluate(()=>__L.join(' '))]};
  {const p=await auf({hell:.42,rau:4,rau15:1.8});ok(await bis(p,()=>CamTakt.wert),'dunkel: die langsame Rate wird probiert');const v=await p.evaluate(()=>({w:CamTakt.wert,r:__k.rate}));ok(v.w?.an===1&&v.r===15,'weniger Rauschen: 15 Bilder bleiben '+JSON.stringify(v));
    await p.evaluate(()=>CamZoom.set(1.2));ok(await p.evaluate(()=>__k.rate===15),'Zoomen ändert die Rate nicht');await p.evaluate(()=>CamZoom.set(1));await p.evaluate(t=>{Cam.pts=t.map(q=>q.slice())},truth);
    const s=await spiel(p);ok(s[0]&&!s[1]&&s[2]==='20','danach zählt die Kamera: '+JSON.stringify(s));ok(await p.evaluate(()=>CamLog.licht(Cam.w)?.takt?.rauV>0),'die Messwerte stehen in der Aufnahme');ok(!p.fehler.length,'keine Fehler '+p.fehler);await p.context().close()}
  {const p=await auf({hell:.42,rau:4,rau15:3.9});await bis(p,()=>CamTakt.wert);await p.waitForTimeout(1500);const v=await p.evaluate(()=>({w:CamTakt.wert,r:__k.rate}));ok(v.w?.an===0&&v.r===30,'kein Gewinn: zurück auf 30 '+JSON.stringify(v));await p.waitForTimeout(4000);ok(await p.evaluate(()=>__k.log.length===2),'und kein zweiter Versuch');await p.context().close()}
  {const p=await auf({hell:.8,schwarz:30,rau:2,rau15:1});await p.waitForTimeout(8000);ok(await p.evaluate(()=>__k.log.every(l=>l[0]===30)&&!CamTakt.wert),'gutes Licht: Kamera bleibt unberührt');await p.context().close()}
  {const p=await auf({hell:.42,rau:4,rau15:1.8,kipp:1});await bis(p,()=>__k.log.length>1);await p.waitForTimeout(500);ok(await p.evaluate(()=>__k.rate===30&&!CamTakt.wert?.an),'Auflösung kippt: zurück auf 30');await p.context().close()}
  {const p=await auf({hell:.42,rau:4,rau15:1.8});await bis(p,()=>__k.rate===15);await p.evaluate(()=>__k.hand(4500));await bis(p,()=>__k.rate===30,12000);ok(await p.evaluate(()=>__k.rate===30&&!CamTakt.wert),'Hand vor der Scheibe: gilt nicht als Messung');await p.context().close()}
  {const p=await auf({hell:.42,rau:4,rau15:1.8});await bis(p,()=>__k.rate===15);const s=await spiel(p);ok(s[0]&&!s[1]&&s[2]==='20'&&await p.evaluate(()=>__k.rate===30),'mitten in der Messung übernommen: abgebrochen, der Pfeil zählt einmal '+JSON.stringify(s));await p.context().close()}
  await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})();
