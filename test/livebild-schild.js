// Livebild und Kameraschild zusammen: Ein zweites Handy ist die Kamera und zeigt den Mitspielern die Scheibe. Schild und „Wird gezeigt“ müssen dabei beide zu sehen sein,
// an beiden Geräten und auf jedem Schirm. Wertet die Kamera nichts aus, sagt das Schild es auch bei laufendem Bild, und es geht nichts raus. Und die Erkennung bleibt so schnell wie ohne Livebild.
// Aufruf: node test/livebild-schild.js http://localhost:8106/ [Bildordner]
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U=process.argv[2]||'http://localhost:8106/',O=process.argv[3];
const netz=require('./online-nachbildung.js')(),kanal=require('./kanal-nachbildung.js')();
const CAM=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1920;c.height=1080;window.__darts=[];let t=0;
  const mal=()=>{t++;x.fillStyle='#ff00ff';x.fillRect(0,0,1920,1080);x.save();const hd=window.__hand?t*.35:0;x.translate(960+(hd?Math.sin(hd)*620:0),540+(hd?Math.cos(hd*1.3)*330:0));x.scale(2,2);x.fillStyle='#96897a';x.beginPath();x.arc(0,0,400,0,7);x.fill();x.fillStyle='#ff00ff';x.fillRect(-480,-270,150,540);x.fillRect(330,-270,150,540);   // lila = Raum, darf nie zu sehen sein
    x.fillStyle='#161412';x.beginPath();x.arc(0,0,225,0,7);x.fill();x.strokeStyle='#bebeb9';
    for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;for(const[r,ring]of[[170,1],[162,0],[107,1],[99,0]]){x.fillStyle=ring?(i%2?'#1e8246':'#c82823'):(i%2?'#ebdcb4':'#191714');x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+Math.PI/10);x.fill();x.stroke()}
      x.fillStyle='#eee';x.font='700 24px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText([20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5][i],197*Math.sin(i*Math.PI/10),-197*Math.cos(i*Math.PI/10))}
    for(const[r,f]of[[15.9,'#1e8246'],[6.35,'#c82823']]){x.fillStyle=f;x.beginPath();x.arc(0,0,r,0,7);x.fill()}
    for(const d of __darts){x.fillStyle='#22d8ff';x.beginPath();x.arc(d[0],-d[1],4,0,7);x.fill()}x.fillStyle=t%2?'#fff':'#ddd';x.fillRect(-2,-222,4,4);x.restore()};mal();setInterval(mal,60);
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>c.captureStream(20),enumerateDevices:async()=>[],addEventListener(){}}})};
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']}),errs=[];
const auf=async(name,vp,url='',nurKam)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block',hasTouch:true});await kanal.anschliessen(c);if(!nurKam)await netz.anschliessen(c);await c.route('**/livebild.json*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"an": true}'}));await c.addInitScript(CAM);
  await c.addInitScript(()=>{window.GegnerEis=[];localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,online:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,nah:false}))});
  const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());p.on('console',m=>{if(/gegner|Content Security/i.test(m.text()))errs.push(name+': '+m.text())});
  await p.goto(U+url);if(!nurKam){await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online&&window.Gegner)}return p};
const kamera=p=>p.evaluate(async()=>{await Cam.start();Cam.pts=Vision.ref.map(([a,b])=>[(960+a*2)*work.width/1920,(540-b*2)*work.height/1080]);const k=Cam.pts.map(q=>q.slice());Cam.arm();Cam.pts=k;if(CamLink.dev)go('camlink')});
const da=(p,f,ms=9000,a)=>p.waitForFunction(f,a,{timeout:ms,polling:100}).then(()=>true,()=>false);
const W=(p,ms)=>p.waitForTimeout(ms),live=(p,ms)=>da(p,()=>$('pRight')?.classList.contains('live'),ms);
const A=await auf('Anna',{width:393,height:852}),B=await auf('Christopher',{width:393,height:852});
await A.evaluate(()=>go('online'));await A.click('[data-act=onCreate]');await A.waitForFunction(()=>Online.state().conn==='on');const code=await A.evaluate(()=>Online.state().code);
await B.evaluate(()=>go('online'));await B.fill('#onCode',code);await B.click('.on-join button');await A.waitForFunction(()=>Online.state().room?.order?.length===2);
for(const[k,v]of[['first','list'],['clock','0'],['start','501']])await A.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);
for(const p of[A,B])await p.evaluate(()=>{SET.onRaum=ON.code;SET.onBild=SET.onLive=SET.onSehen=true;saveS()});
await A.evaluate(()=>CamLink.open());const K=await auf('Kamera',{width:393,height:852},await A.evaluate(()=>'?cam='+CamLink.link().split('?cam=')[1]),true);await K.waitForSelector('[data-act=clDStart]');await kamera(K);ok(await da(A,()=>CamLink.main.st?.armed),'Kamera-Handy ist gekoppelt');
await A.evaluate(()=>go('online'));await A.click('[data-act=onStart]');for(const q of[A,B])await q.waitForFunction(()=>view==='game'&&G?.online);
ok(await live(B,70000),'das Bild läuft beim Mitspieler');ok(await da(K,()=>$('ggKam')?.classList.contains('an')),'das Kamera-Handy sagt: Wird gezeigt');

console.log('1) Kamera-Handy: Schild und „Wird gezeigt“ sind beide ganz zu sehen');
// Auch mit dem längsten Text zur Verbindung. Ganz flache Bildschirme zeigen den zweiten Satz absichtlich nicht (css/camlink.css)
const PASST=l=>{const f=[],r={};for(const k of l){const e=document.querySelector(k);if(!e?.checkVisibility()||!e.textContent.trim()&&!e.querySelector('svg')){f.push(k+' fehlt');continue}const g=document.createRange();g.selectNodeContents(e);const q=e.children.length||e.id==='ggKam'||e.id==='ggAn'?e.getBoundingClientRect():g.getBoundingClientRect();r[k]=q;
  if(q.left<-.5||q.top<-.5||q.right>innerWidth+.5||q.bottom>innerHeight+.5)f.push(k+' ragt hinaus');if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')f.push(k+' abgeschnitten')}
  const n=Object.keys(r);for(let i=0;i<n.length;i++)for(let j=i+1;j<n.length;j++){const a=r[n[i]],b=r[n[j]];if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)f.push(n[i]+' auf '+n[j])}return f};
await K.evaluate(()=>{window.__h=KamZ.handy;KamZ.handy=()=>window.__z});
for(const[w,h]of[[320,568],[393,852],[740,360],[844,390],[768,1024]]){await K.setViewportSize({width:w,height:h});const f=[];for(const z of[['sieht'],['dunkel'],['zieh'],['achtung','move'],['achtung','blocked'],['hilfe','shift'],['hilfe','init'],['hilfe','netz']]){
  await K.evaluate(z=>{window.__z=z;CamLink.zeichne()},z);await W(K,60);const r=await K.evaluate(PASST,['#clDZ','#clDBig',...(h>360?['#clDSub']:[]),'#ggKam','#clDConn']);if(r.length)f.push(z.join(' ')+': '+r);if(O&&z[1]==='move')await K.screenshot({path:`${O}/kamera-${w}.png`})}
  ok(!f.length,`${w} x ${h}: ${f.slice(0,3).join(' | ')}`)}
await K.evaluate(()=>{KamZ.handy=__h;CamLink.zeichne()});await K.setViewportSize({width:393,height:852});

console.log('2) Wackelt das Kamera-Handy, sagt es das Schild, und kein Bild geht raus');
const zk=()=>K.evaluate(()=>({z:$('clRun').dataset.z,t:$('clDBig').textContent,u:$('clDSub').textContent,b:$('ggKam')?.textContent||'',n:Gegner.mess.bilder})),za=()=>A.evaluate(()=>({f:$('camPill').dataset.f,t:$('camPill').textContent.trim(),an:$('ggAn')?.checkVisibility()&&$('ggAn').textContent}));
let k=await zk(),a=await za();ok(k.z==='sieht'&&a.f==='gruen','vorher grün an beiden Geräten '+JSON.stringify([k.t,a.t]));
await K.evaluate(()=>{window.__hand=1});await W(K,900);const n0=(await zk()).n;ok(await da(K,()=>/Einen Moment/.test($('clDSub').textContent),6000),'nach etwa zwei Sekunden verspricht es nichts mehr');
ok(await da(K,()=>['achtung','hilfe'].includes($('clRun').dataset.z),16000)&&await da(A,()=>['gelb','rot'].includes($('camPill').dataset.f),6000),'dann steht es auf beiden Schildern');k=await zk();a=await za();
ok(k.t===a.t&&/unruhig|verdeckt|verrutscht/.test(k.t),'mit demselben Grund '+JSON.stringify([k.t,a.t]));ok(!!k.b&&!!a.an,'„Wird gezeigt“ steht weiter an beiden '+JSON.stringify([k.b,a.an]));ok(k.n===n0,`und kein Bild ging raus (${k.n-n0})`);
for(const[w,h]of[[320,568],[393,852],[740,360],[768,1024],[1180,820]]){await A.setViewportSize({width:w,height:h});/* Der Balken baut seinen Text beim Erscheinen: für jede Größe neu */await A.evaluate(()=>{const e=$('camAlarm');if(e)e.dataset.z=''});await W(A,1500);// Auf kleinen Schirmen ist das Schild nur ein Zeichen, dann nennt der Balken den Grund
  const kl=await A.evaluate(()=>!$('camPill').checkVisibility()),r=await A.evaluate(PASST,[kl?'#kamKl':'#camPill','#ggAn','#camAlarm']);if(kl&&!await A.evaluate(()=>/unruhig|verdeckt|verrutscht/.test($('camAlarm')?.textContent)))r.push('Grund fehlt im Balken');const t=await A.evaluate(()=>{const q=$('ggAn').getBoundingClientRect();return!!document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.closest('#ggAn')});ok(!r.length&&t,`Spielgerät ${w} x ${h}: Schild, Balken und Ausschalter frei ${r}${t?'':' Ausschalter verdeckt'}`);if(O)await A.screenshot({path:`${O}/spiel-${w}.png`})}
await A.setViewportSize({width:393,height:852});await K.evaluate(()=>{window.__hand=0});ok(await live(B,25000)&&await da(K,()=>$('clRun').dataset.z==='sieht',10000)&&await da(A,()=>$('camPill').dataset.f==='gruen',6000),'steht es wieder: Bild zurück, beide Schilder grün');

console.log('3) Die Erkennung ist mit Livebild so schnell wie ohne');
// Abwechselnd gemessen, damit ein langsamer Moment des Rechners beide trifft. Verglichen wird die Mitte
{const cd=await K.context().newCDPSession(K),mitte=v=>v.slice().sort((x,y)=>x-y)[v.length>>1];await K.evaluate(()=>{window.__an=Gegner.geber.an});
for(const x of[1,4]){await cd.send('Emulation.setCPUThrottlingRate',{rate:x});await W(K,4000);const e={mit:[],ohne:[]},b=[];
  // Erst zehn Paare, bei knappem Ergebnis noch einmal zehn: Ein einzelner Ausreißer soll nicht entscheiden
  const gut=()=>mitte(e.mit)>=mitte(e.ohne)*.85;for(let i=0;i<20&&(i<10||i>10||!gut());i++)for(const w of i%2?['ohne','mit']:['mit','ohne']){await K.evaluate(w=>{if(w==='ohne'){Gegner.geber.an=()=>{};__an(false)}else Gegner.geber.an=__an},w);await W(K,1500);const z=()=>K.evaluate(()=>[Cam.dbg.fr,performance.now(),Gegner.mess.bilder]),p=await z();await W(K,4000);const q=await z(),s=(q[1]-p[1])/1000;e[w].push(+((q[0]-p[0])/s).toFixed(1));if(w==='mit')b.push(+((q[2]-p[2])/s).toFixed(1))}
  const m=mitte(e.mit),o=mitte(e.ohne);console.log(`  MESSUNG Kamera-Handy ${x>1?x+'-fach gebremst':'normal'}: Blicke der Erkennung je Sekunde mit ${e.mit.join(' ')}, ohne ${e.ohne.join(' ')}, Livebilder je Sekunde ${b.join(' ')}, Last ${require('os').loadavg()[0].toFixed(1)}`);ok(gut(),`${x>1?'langsames Handy':'normal'}: mit ${m}, ohne ${o} Blicke je Sekunde`)}
await cd.send('Emulation.setCPUThrottlingRate',{rate:1});await K.evaluate(()=>{Gegner.geber.an=__an})}
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3));await b.close();console.log(fails?`${fails} Fehler`:'alles in Ordnung');process.exit(fails?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.message.slice(0,600));process.exit(1)});
