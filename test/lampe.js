// Hinweis beim Einrichten: Wo stehen Handy und Lampe? Bild vor dem Start der Kamera (Spielgerät und Kamera-Handy), Knopf beim Schatten im Kamera-Check.
// Sperrt nie, stört kein Spiel. Aufruf: node -r ./test/ohne-internet.js test/lampe.js http://localhost:8099/ [Ordner für Bilder]
const{chromium}=require('playwright'),U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++},nap=ms=>new Promise(r=>setTimeout(r,ms));
// __s: 1 linke Hälfte der Scheibe liegt im Dunkeln, 0 gleichmäßig hell
const CAM=()=>{window.__s=1;const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1280;c.height=960;
  const draw=()=>{x.fillStyle='rgb(150,137,122)';x.fillRect(0,0,1280,960);x.save();x.translate(640,480);x.scale(2,2);x.fillStyle='#282624';x.beginPath();x.arc(0,0,225,0,7);x.fill();
    for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;for(const[r,g]of[[170,1],[162,0],[107,1],[99,0]]){x.fillStyle=g?(i%2?'#1e8246':'#c82823'):(i%2?'#d7c8a5':'#32302c');x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+Math.PI/10);x.fill()}}x.restore();
    if(__s){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(0,0,640,960)}};
  draw();setInterval(draw,80);Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>c.captureStream(15),enumerateDevices:async()=>[],addEventListener(){}}})};
(async()=>{const b=await chromium.launch(),err=[];
 const auf=async(vp,name)=>{const c=await b.newContext({viewport:vp,hasTouch:true,isMobile:true});await c.route(/supabase\.co\//,r=>r.abort());await c.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,cam:1,camera:1})));await c.addInitScript(CAM);
  const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>err.push(e.message));await p.goto(U,{timeout:40000});await p.waitForSelector('#eName',{timeout:30000});await p.evaluate(n=>{$('eName').value=n;ACT.esave();SET.voice=false;SET.sfx=false},name);await nap(500);return p};
 const da=async(p,f,ms=9000)=>{const t=Date.now();while(Date.now()-t<ms){if(await p.evaluate(f).catch(()=>0))return true;await nap(80)}return false};
 const pic=async(p,n)=>{if(O)await p.screenshot({path:O+'/'+n+'.png'})};
 for(const[n,w,h]of[['handy-hoch',390,844],['klein',320,568],['ipad-quer',1180,820],['handy-quer',844,390]]){
  const p=await auf({width:w,height:h},'Max');await p.evaluate(()=>go('camera'));await nap(500);
  const r=await p.evaluate(()=>{const s=document.querySelector('#camHilfe .li-bild'),k=$('cOn').getBoundingClientRect();return{bild:!!s&&s.getBoundingClientRect().width>200,start:k.top>=0&&k.bottom<=innerHeight,breit:document.documentElement.scrollWidth<=innerWidth,t:$('camHilfe').innerText}});
  ok(r.bild,n+': Bild vor dem Start');ok(r.start,'Kamera starten steht ohne Wischen da');ok(r.breit,'nichts läuft seitlich raus');ok(/gut 1 m weg, nicht zu schräg/.test(r.t)&&/nah ans Handy/.test(r.t),'Text zu Handy und Lampe');
  await pic(p,n);
  // Gleich starten geht, der Hinweis macht Platz
  await p.evaluate(()=>window.scrollTo(0,0));await p.tap('#cOn');ok(await da(p,()=>!!Cam.stream&&!$('camBox').hidden),'Kamera startet mit einem Tipp');ok(await p.evaluate(()=>$('camHilfe').offsetParent===null),'danach ist der Hinweis weg');
  if(n==='handy-hoch'||n==='ipad-quer'){
   await p.evaluate(()=>{Cam.pts=null});await da(p,()=>work.width>0);
   const netz=()=>{const k=work.width/1280,l=work.height/960,z=Math.min(k,l),mx=work.width/2,my=work.height/2;Cam.pts=Vision.ref.map(([x,y])=>[mx+x*2*z,my-y*2*z])};
   await p.evaluate(f=>{window.__n=eval(f);__n();setInterval(()=>{if(view==='camera'&&Cam.stream)__n()},100)},'('+netz+')');
   ok(await da(p,()=>{const k=document.querySelector('#camCheck .cc-lampe');return k&&!k.hidden&&/nah ans Handy oder nimm zwei Lampen/.test($('camCheck').innerText)}),'eine Seite dunkel: Rat und Knopf im Kamera-Check');
   ok(await p.evaluate(()=>!document.querySelector('[data-act=camOk]').disabled),'übernehmen geht trotzdem');
   ok(await p.evaluate(async()=>{const k=document.querySelector('#camCheck .cc-lampe');await new Promise(r=>setTimeout(r,1500));return k.isConnected}),'der Knopf bleibt beim Messen derselbe');
   await p.tap('#camCheck .cc-lampe');await nap(500);ok(await p.evaluate(()=>!!document.querySelector('#modal .li-bild')&&/zwei Lampen.*Lichtring/s.test($('modal').innerText)&&!/andere Seite als/.test($('modal').innerText)),'Hilfe mit Bild');await pic(p,n+'-hilfe');
   ok(await p.evaluate(()=>{const k=document.querySelector('#modal [data-act=closeM]');k.scrollIntoView({block:'nearest'});const r=k.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),'Alles klar ist erreichbar');
   await p.evaluate(()=>{closeModal();__s=0});ok(await da(p,()=>document.querySelector('#camCheck .cc-lampe').hidden),'gleichmäßiges Licht: kein Knopf');}
  await p.context().close()}
 // Kamera-Handy
 const m=await auf({width:390,height:844},'Lena');await m.evaluate(()=>CamLink.open());const q=await m.evaluate(()=>'?cam='+CamLink.link().split('?cam=')[1]);
 const k=await(await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();k.on('pageerror',e=>err.push(e.message));await k.goto(U+q,{timeout:40000});await k.waitForSelector('[data-act=clDStart]',{timeout:30000});await nap(500);
 const r=await k.evaluate(()=>({b:!!document.querySelector('.cl-dev-start .li-bild'),u:document.querySelector('[data-act=clDStart]').getBoundingClientRect().bottom<=innerHeight,t:$('app').innerText}));
 ok(r.b&&/gut 1 m weg/.test(r.t),'Kamera-Handy: Bild und Text');ok(r.u,'Kamera-Handy: Kamera starten steht ohne Wischen da');
 for(const[w,h]of[[320,568],[568,320],[667,375],[844,390],[360,640]]){await k.setViewportSize({width:w,height:h});await nap(300);const u=await k.evaluate(()=>{scrollTo(0,0);return[Math.round(document.querySelector('[data-act=clDStart]').getBoundingClientRect().bottom),innerHeight]});ok(u[0]<=u[1],`Kamera-Handy ${w}x${h}: Knopf ohne Wischen da (${u})`);if(w===320||w===568)await pic(k,'kamera-handy-'+w)}await k.setViewportSize({width:390,height:844});await pic(k,'kamera-handy');
 ok(!err.length,'keine Fehler im Browser '+err.slice(0,3).join(' | '));
 await b.close();console.log(bad?bad+' Fehler':'Alles in Ordnung');process.exit(bad?1:0)})();
