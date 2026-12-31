// Licht-Check im echten Ablauf mit künstlicher Kamera: dunkel einrichten, Lampe an, spielen, Lampe aus, Lampe an. Mit einem und mit zwei Geräten.
// Aufruf: NACHBILDUNG=1 node -r ./test/ohne-internet.js test/lichtweg.js http://localhost:8099/ [1|2] [Ordner für Bilder] [film]
const{chromium}=require('playwright'),fs=require('fs'),U=process.argv[2]||'http://localhost:8099/',NUR=process.argv[3]||'12',O=process.argv[4],FILM=process.argv[5];
let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FEHLER ')+t);if(!c)bad++},nap=ms=>new Promise(r=>setTimeout(r,ms));
// __l: 1 gutes Licht, 0 dunkler Raum. Die Automatik hält das Bild hell, aber Schwarz läuft zu und es rauscht (Werte vom dunklen Abend)
const CAM=()=>{window.__l=0;const c=document.createElement('canvas'),x=c.getContext('2d'),N=[0,1,2,3].map(()=>{const n=document.createElement('canvas');n.width=n.height=600;const g=n.getContext('2d'),d=g.createImageData(600,600);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=(Math.random()+Math.random())*128;d.data[i+3]=255}g.putImageData(d,0,0);return n});let k=0,L=0;
  const M=(a,b)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*L))+')';
  const draw=()=>{L+=(__l-L)*.25;const p=innerHeight>innerWidth,w=p?1080:1440,h=p?1440:1080;if(c.width!==w){c.width=w;c.height=h}
    x.globalAlpha=1;x.globalCompositeOperation='source-over';x.fillStyle=M([70,58,44],[150,137,122]);x.fillRect(0,0,w,h);x.save();x.translate(w/2,h/2);const s=Math.min(w,h)*.47/225;x.scale(s,s);
    x.fillStyle=M([12,10,8],[40,38,36]);x.beginPath();x.arc(0,0,225,0,7);x.fill();x.strokeStyle=M([140,130,110],[190,190,185]);
    for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;for(const[r,ring]of[[170,1],[162,0],[107,1],[99,0]]){
      x.fillStyle=ring?(i%2?M([16,88,40],[30,130,70]):M([150,24,18],[200,40,35])):(i%2?M([176,158,124],[215,200,165]):M([16,13,10],[50,48,44]));x.beginPath();x.moveTo(0,0);x.arc(0,0,r,a,a+Math.PI/10);x.fill();x.stroke()}}
    for(const[r,f]of[[15.9,M([16,88,40],[30,130,70])],[6.35,M([150,24,18],[200,40,35])]]){x.fillStyle=f;x.beginPath();x.arc(0,0,r,0,7);x.fill()}x.restore();
    x.globalCompositeOperation='lighter';x.globalAlpha=.006+.024*(1-L);x.imageSmoothingEnabled=false;const n=N[k++%4],o=Math.random()*200;x.drawImage(n,o,o,400,400,0,0,Math.max(w,h),Math.max(w,h))};
  draw();setInterval(draw,70);Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>c.captureStream(15),enumerateDevices:async()=>[],addEventListener(){}}})};
(async()=>{const b=await chromium.launch(),err=[];
 const geraet=async(vp,cam)=>{const c=await b.newContext({viewport:vp,deviceScaleFactor:1,hasTouch:true,isMobile:true});await c.route(/supabase\.co\//,r=>r.abort());await c.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,cam:1,camera:1})));if(cam)await c.addInitScript(CAM);const p=await c.newPage();p.setDefaultTimeout(9000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>err.push(e.message));return p};
 const start=async p=>{await p.goto(U,{timeout:40000});await p.waitForSelector('#eName',{timeout:30000});await p.evaluate(()=>{$('eName').value='Max';ACT.esave();SET.voice=false;SET.sfx=false;SET.warm=false});await nap(500)};
 const bis=async(p,f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await p.evaluate(f).catch(()=>0))return(Date.now()-t)/1000||.1;await nap(80)}return 0};
 const pic=async(p,n)=>{if(O&&!FILM)await p.screenshot({path:O+'/'+n+'.png'})};
 const zeile=p=>p.evaluate(()=>{const e=document.getElementById('camLicht');return e&&!e.hidden?e.innerText.replace(/\s+/g,' '):''}),mess=p=>p.evaluate(()=>{const w=CamLink.dev?CamLink.devState.w:Cam.w,l=w?.lichtSt;return l&&`hell ${l.hell.toFixed(0)}, Schwarz ${(l.hell-l.abstand).toFixed(0)}, Rauschen ${(w.liR||0).toFixed(2)}, Stufe ${l.fest}`});
 // Bilder für den Film, mit echter Zeit
 let an=0,F=[];const film=async p=>{an=1;const t0=Date.now();while(an){const t=Date.now()-t0,n=`f${String(F.length).padStart(4,'0')}.jpg`;await p.screenshot({path:O+'/'+n,type:'jpeg',quality:88});F.push([n,t]);await nap(20)}fs.writeFileSync(O+'/zeiten.json',JSON.stringify(F))};
 const einrichten=async(k,wo)=>{
  let t=await bis(k,()=>/^Etwas dunkel/.test(document.getElementById('camLicht')?.innerText||''),15000);ok(t,`${wo}, Einrichten im Dunkeln: Hinweis nach ${t.toFixed(1)} s: ${await zeile(k)}`);await pic(k,wo+'-1-einrichten');if(FILM)await nap(2500);
  ok(await k.evaluate(()=>!document.querySelector('[data-act=camOk]').disabled),'übernehmen geht trotzdem');ok(await k.evaluate(()=>{const r=$('camView').getBoundingClientRect(),c=$('cTools').getBoundingClientRect();return Cam.pts.every(p=>r.top+p[1]/$('camView').height*r.height<c.top)}),'alle vier Punkte bleiben frei');
  await k.tap('#camLicht button');await nap(500);ok(await k.evaluate(()=>!!document.querySelector('#modal .li-bild')),'Hilfe geht auf');await pic(k,wo+'-2-hilfe');if(FILM)await nap(3500);await k.evaluate(()=>closeModal());await nap(700);
  await k.evaluate(()=>{__l=1});t=await bis(k,()=>/Jetzt reicht das Licht/.test(document.getElementById('camLicht')?.innerText||''),12000);ok(t,`Lampe an: bestätigt nach ${t.toFixed(1)} s`);await pic(k,wo+'-3-hell');
  t=await bis(k,()=>document.getElementById('camLicht').hidden,9000);ok(t,'danach ist die Zeile weg');await k.tap('[data-act=camOk]')};
 const spiel=async(p,k,wo)=>{
  await p.evaluate(()=>{startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:'Max'},{kind:'g',name:'Tom'}]);document.getElementById('pcStage')?.remove();document.body.classList.remove('intro')});
  const D=()=>/Etwas dunkel/.test(document.getElementById('camAlarm')?.innerText||'');await nap(9000);ok(!await p.evaluate(D),`${wo}, Spiel bei gutem Licht: kein Hinweis (${await mess(k)})`);
  await k.evaluate(()=>{__l=0});let t=await bis(p,D,25000);ok(t,`Lampe aus: Hinweis nach ${t.toFixed(1)} s (${await mess(k)})`);await nap(400);await pic(p,wo+'-4-spiel-dunkel');if(FILM)await nap(3000);
  await p.evaluate(()=>throwDart({n:20,m:1,x:0,y:130},'tap'));ok(await p.evaluate(()=>G.turn.length>0),'eintragen geht weiter');
  await k.evaluate(()=>{__l=1});t=await bis(p,()=>/Jetzt reicht/.test(document.getElementById('camAlarm')?.innerText||''),15000);ok(t,`Lampe an: „Jetzt reicht das Licht“ nach ${t.toFixed(1)} s`);await nap(500);await pic(p,wo+'-5-spiel-hell');
  t=await bis(p,()=>!document.getElementById('camAlarm'),12000);ok(t,'geht von selbst weg');if(FILM)await nap(800);
  if(!FILM){await k.evaluate(()=>{__l=0});await nap(12000);ok(!await p.evaluate(D)&&await p.evaluate(()=>/dunkel/.test($('camPill').textContent)),'gleich wieder dunkel: nur das Schild')}};
 if(NUR.includes('1')){const p=await geraet({width:393,height:852},1);await start(p);if(FILM)film(p);await p.evaluate(()=>go('camera'));await nap(400);await p.evaluate(()=>ACT.camOn());await einrichten(p,'Ein Gerät');await nap(1500);await spiel(p,p,'Ein Gerät');if(FILM){an=0;await nap(400)}await p.close()}
 if(NUR.includes('2')){const p=await geraet({width:1024,height:768}),k=await geraet({width:393,height:852},1);await start(p);await p.evaluate(()=>go('camera'));await nap(300);await p.evaluate(()=>ACT.clPair());await nap(500);const c=await p.evaluate(()=>CamLink.link().split('?cam=')[1]);
  await k.goto(U+'?cam='+c,{timeout:40000});await k.waitForSelector('[data-act=clDStart]');await nap(700);await k.tap('[data-act=clDStart]');await einrichten(k,'Zwei Geräte');await nap(1500);await p.evaluate(()=>closeModal());await spiel(p,k,'Zwei Geräte');await p.close();await k.close()}
 ok(!err.length,'keine Skriptfehler '+err.slice(0,3).join(' | '));await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
