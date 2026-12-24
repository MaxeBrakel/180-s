// Nahaufnahme und Scheibe des Gegners (js/nah.js). Aufruf: node test/nah.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U=process.argv[2],O=process.argv[3];
const netz=require('./online-nachbildung.js')();
(async()=>{const b=await chromium.launch(),errs=[];
const auf=async(name,vp)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
  await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online&&window.Nah);return p};
// Künstliche Kamera: gemalte Scheibe als Videobild, Eckpunkte wie nach dem Einrichten
const kamera=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d'),mal=()=>{x.fillStyle='#777';x.fillRect(0,0,1920,1080);for(const[r,f]of[[226,'#111'],[170,'#d3262f'],[162,'#efe3c2'],[107,'#17885a'],[99,'#efe3c2'],[16,'#17885a'],[6,'#d3262f']]){x.fillStyle=f;x.beginPath();x.arc(960,540,r*2,0,7);x.fill()}
    for(const d of window.__darts||[]){x.fillStyle='#00f';x.beginPath();x.arc(960+d[0]*2,540-d[1]*2,8,0,7);x.fill()}};mal();setInterval(mal,60);
  video.srcObject=c.captureStream(20);await video.play();work.width=960;work.height=540;Cam.stream=video.srcObject;Cam.pts=Vision.ref.map(([a,b])=>[480+a,270-b])});
const wurf=(p,n,m,dx=0)=>p.evaluate(async([n,m,dx])=>{const O=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],a=O.indexOf(n)*Math.PI/10,r=m===3?103:m===2?166:136,x=r*Math.sin(a)+dx,y=r*Math.cos(a);(window.__darts=window.__darts||[]).push([x,y]);await new Promise(r=>setTimeout(r,250));throwDart({n,m,x,y},'cam')},[n,m,dx]);
// Trifft die Fahrt? Mitte aller Ringe muss auf blauen Punkten liegen
const ringe=p=>p.evaluate(async()=>{const im=document.querySelector('#nah img'),nf=document.querySelector('#nah .nf').getBoundingClientRect();document.getAnimations().forEach(a=>a.finish());await new Promise(r=>requestAnimationFrame(r));const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const q=im.getBoundingClientRect();
  return[...document.querySelectorAll('#nah i')].map(e=>{const r=e.getBoundingClientRect(),mx=r.x+r.width/2,my=r.y+r.height/2,d=x.getImageData((mx-q.x)/q.width*c.width,(my-q.y)/q.height*c.height,1,1).data;return d[2]>170&&d[0]<90&&mx>nf.x&&mx<nf.right&&my>nf.y&&my<nf.bottom})});
const p=await auf('Maxi',{width:1180,height:820});await kamera(p);
await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]));
await wurf(p,20,3);await wurf(p,20,3,8);ok(!await p.$('#nah'),'nach zwei Pfeilen noch keine Nahaufnahme');await wurf(p,20,3,-8);
await p.waitForSelector('#nah');ok(!await p.$('#cheer'),'Jubel wartet auf die Nahaufnahme');let r=await ringe(p);ok(r.length===3&&r.every(Boolean),'180: alle drei Ringe sitzen auf den Pfeilen '+JSON.stringify(r));
if(O)await p.screenshot({path:O+'/nah_180.png'});await p.waitForSelector('#nah',{state:'detached',timeout:6000});ok(!!await p.waitForSelector('#cheer',{timeout:3000}).catch(()=>0),'danach kommt der Jubel');
await p.evaluate(()=>{document.getElementById('cheer')?.remove();window.__darts=[];next();G.cur=0;G.turn=[];G.ps[0].rem=121;updPlay()});await wurf(p,20,3);await wurf(p,11,3);await wurf(p,14,2);await p.waitForSelector('#nah');r=await ringe(p);ok(r.length===3&&r.every(Boolean),'Finish 121: Ringe sitzen, alles im Bild '+JSON.stringify(r));ok(/Checkout 121/.test(await p.textContent('#nah')),'Beschriftung Checkout 121');if(O)await p.screenshot({path:O+'/nah_121.png'});
await p.evaluate(()=>undo());ok(!await p.$('#nah'),'Rückgängig beendet die Nahaufnahme');await p.waitForTimeout(900);ok(!await p.$('#cheer'),'und es kommt kein Jubel mehr');
await p.evaluate(()=>{SET.nah=false;window.__darts=[];G.turn=[];G.ps[0].rem=501;G.cur=0;updPlay()});for(let i=0;i<3;i++)await wurf(p,20,3);await p.waitForTimeout(400);ok(!await p.$('#nah'),'abschaltbar');
// Online: Anna zeigt ihre Scheibe, Ben sieht sie
const A=await auf('Anna',{width:1180,height:820}),B=await auf('Ben',{width:393,height:852});await kamera(A);
await A.evaluate(()=>go('online'));await A.click('[data-act=onCreate]');await A.waitForFunction(()=>Online.state().conn==='on');const code=await A.evaluate(()=>Online.state().code);
await B.evaluate(()=>go('online'));await B.fill('#onCode',code);await B.click('.on-join button');await A.waitForFunction(()=>Online.state().room?.order?.length===2);
await A.click('[data-act=onOpt][data-k=first][data-v=list]');await A.waitForTimeout(400);await A.click('[data-act=onStart]');for(const q of[A,B])await q.waitForFunction(()=>view==='game'&&G?.online);await A.waitForTimeout(3500);
await wurf(A,20,1);await A.waitForTimeout(900);ok(!await B.$('#gegner'),'ohne Zustimmung geht kein Bild raus');
await A.evaluate(()=>{SET.onBild=true});await wurf(A,19,3);await B.waitForSelector('#gegner',{timeout:5000}).catch(()=>{});const g=await B.evaluate(()=>{const i=document.querySelector('#gegner img');return i&&[i.naturalWidth,i.alt,getComputedStyle($('board')).display,G.turn.length,Math.round(i.getBoundingClientRect().height),i.src.length]});ok(g&&g[0]===480&&g[2]==='none'&&g[4]>200,'Ben sieht die Scheibe: '+JSON.stringify(g));
if(O)await B.screenshot({path:O+'/gegner.png'});ok(!await A.$('#gegner'),'Anna sieht weiter ihre eigene Ansicht');
await wurf(A,20,3);await A.evaluate(()=>next());await B.waitForFunction(()=>Online.state().mine);await B.waitForTimeout(300);ok(!await B.$('#gegner')&&await B.evaluate(()=>getComputedStyle($('board')).display!=='none'),'Bens Zug: seine Scheibe ist wieder da');
await B.evaluate(()=>{for(const n of[20,5,1])throwDart({n,m:1},'tap');next()});await A.waitForFunction(()=>Online.state().mine);await B.waitForTimeout(500);ok(!await B.$('#gegner'),'neue Aufnahme: keine alten Pfeile im Bild');
await A.evaluate(()=>{SET.cheer=true;window.__darts=[]});await B.evaluate(()=>{SET.cheer=true;const c=cheer;window.__fl=[];const f=flash;flash=function(t){__fl.push([t,!!document.getElementById('nah')]);return f.apply(this,arguments)};});
await wurf(A,20,3);await wurf(A,20,3,8);await wurf(A,20,1);const nb=await B.waitForSelector('#nah',{timeout:4000}).catch(()=>0);r=nb?await ringe(B):[];ok(r.length===3&&r.every(Boolean),'140: Ben sieht dieselbe Nahaufnahme '+JSON.stringify(r));if(O)await B.screenshot({path:O+'/nah_ben.png'});
ok(await B.evaluate(()=>OnBild.look(G.ps[0])?.av!=null),'Ben kennt Annas Figur');ok(await A.evaluate(()=>!!document.getElementById('nah')&&!document.getElementById('cheer')),'auch bei Anna läuft erst die Nahaufnahme');
ok(await B.evaluate(()=>{const v=Nah.bild;Nah.fremd({d:'javascript:alert(1)',q:[[0,0],[1,0],[1,1],[0,1]]},'x');Nah.neu({d:'data:text/html;base64,AAAA',q:[]});return Nah.bild===v}),'fremde Daten ohne gültiges Bild werden verworfen');
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3));await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.message.slice(0,300));process.exit(1)});
