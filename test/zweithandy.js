// Probe für einen echten Abend mit zwei Handys: Fotos der eigenen Scheibe (liegen nur lokal), leichtes Zittern, echte Verbindung.
// Ablauf wie im Leben: koppeln, Kamera einrichten, über die Oberfläche starten, einwerfen, spielen, Funkloch, Kamera-Handy lädt neu.
// Geprüft wird auch, was gelesen wurde: mindestens MIN der 12 Pfeile müssen im richtigen Feld liegen. Bis zu zwei falsche sind erlaubt,
// weil in den Fotos Pfeile knapp am Draht stecken und das Zittern sie um 1 mm verschiebt. Jeder falsche steht mit seinem Abstand zum richtigen Feld in der Ausgabe.
// Aufruf: node test/zweithandy.js http://localhost:8099/ [Ordner für Bilder]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8099/',OUT=process.argv[3],dir=path.join(__dirname,'bench/real');
if(!fs.existsSync(path.join(dir,'runde3.json'))){console.log('ÜBERSPRUNGEN: keine echten Fotos vorhanden, nichts geprüft');process.exit(77)}
const MIN=10,F=[];let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const set=n=>{const j=JSON.parse(fs.readFileSync(path.join(dir,n+'.json')));return{leer:j.leer,p:j.pfeile.map(x=>x.bild),w:j.pfeile.map(x=>x.feld)}};
const CAM=`(()=>{const cv=document.createElement('canvas');cv.width=1080;cv.height=1440;const x=cv.getContext('2d'),I={};let cur=null,hand=0,t=0;
  setInterval(()=>{if(!cur)return;t++;const k=Math.max(1080/cur.width,1440/cur.height),w=cur.width*k,h=cur.height*k;x.drawImage(cur,(1080-w)/2+Math.sin(t/7)*.7,(1440-h)/2+Math.cos(t/9)*.7,w,h);if(hand>Date.now()){x.fillStyle='#8a6a55';x.fillRect(420,500,660,420)}},60);
  window.__cam={async show(n,h){if(!I[n]){const i=new Image;i.src='/test/bench/real/'+n;await i.decode();I[n]=i}hand=Date.now()+(h||0);cur=I[n]}};
  if(!navigator.mediaDevices)Object.defineProperty(navigator,'mediaDevices',{value:{}});navigator.mediaDevices.getUserMedia=async()=>cv.captureStream(15);navigator.mediaDevices.enumerateDevices=async()=>[]})()`;
(async()=>{const px=process.env.HTTPS_PROXY,b=await chromium.launch(px?{args:['--proxy-server='+px,'--proxy-bypass-list=localhost;127.0.0.1']}:{}),err=[];
 const mk=async(n,cam)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:OUT?2:1,isMobile:true,hasTouch:true});if(cam)await c.addInitScript(CAM);
  await c.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1})));const p=await c.newPage();p.on('pageerror',e=>err.push(n+': '+e.message));p.on('dialog',d=>d.accept());return p};
 const until=async(p,f,ms=15000,a)=>{const t=Date.now();while(Date.now()-t<ms){if(await p.evaluate(f,a).catch(()=>false))return Date.now()-t+1;await sleep(100)}return 0};
 const pic=async(p,n)=>{if(OUT){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,n+'.png')})}};
 const m=await mk('Spiel'),c=await mk('Kamera',1);
 await m.goto(URL);await m.waitForFunction(()=>document.getElementById('eName'));await m.evaluate(()=>{$('eName').value='Max';ACT.esave();SET.sfx=true;SET.voice=false;window.__s=[];const f=sfx;sfx=k=>{__s.push(k);return f(k)}});await sleep(300);
 await m.evaluate(()=>CamLink.pair());const code=await m.evaluate(()=>CamLink.link().split('?cam=')[1]);
 // Gelesene Felder mit den wahren vergleichen, bei falschen den Abstand zum richtigen Feld messen
 const felder=async(wo,soll,q)=>{for(const[i,w]of soll.entries()){const d=q[i],want=w==='50'?'Bull':w,gut=!!d&&d.l===want;let mm=null;
   if(d&&!gut&&d.x!=null)mm=await m.evaluate(([x,y,want])=>{for(let r=.5;r<60;r+=.5)for(let a=0;a<72;a++)if(lab(hitAt(x+r*Math.sin(a*Math.PI/36),y+r*Math.cos(a*Math.PI/36)))===want)return r;return null},[d.x,d.y,want]);
   F.push({gut,t:`${wo}, Pfeil ${i+1}: ${d?d.l:'nichts'} statt ${want}${mm?`, ${mm} mm daneben`:''}`})}};
 const show=(n,h)=>c.evaluate(([n,h])=>__cam.show(n,h),[n,h]);
 await c.goto(URL+'?cam='+code);const R={e:set('runde1'),a:set('runde3'),b:set('runde4'),d:set('runde1')};await show(R.e.leer);
 await c.waitForSelector('[data-act=clDStart]');await c.click('[data-act=clDStart]');
 const f=await until(c,()=>/Liegt das gelbe Netz/.test($('camMsg')?.textContent||''),25000);ok(f,'Kamera-Handy findet deine Scheibe allein, nach '+(f/1000).toFixed(1)+' s');await pic(c,'1-kamera-findet');
 await c.click('[data-act=camOk]');ok(await until(m,()=>$('clGo')?.textContent==='Los geht es'),'Spielhandy: Los geht es');await pic(m,'2-spielhandy-bereit');await m.click('#clGo');await sleep(300);
 // Starten wie ein Mensch: Modus, dann Anwerfen
 await m.evaluate(()=>{const x=document.querySelector('[data-act=mode],[data-act=setup]');if(!document.querySelector('[data-act=start]')&&x)x.click()});await sleep(400);await pic(m,'3-spielwahl');
 await m.evaluate(()=>document.querySelector('[data-act=start]')?.click());await sleep(500);
 const ew=await m.evaluate(()=>view);ok(ew==='einwerfen','Einwerfen startet auch mit zweitem Handy (Ansicht '+ew+')');
 const gate=()=>until(c,()=>CamLink.devState.gate==='play'&&CamLink.devState.wst==='ready');await gate();await sleep(900);
 for(const[i,n]of R.e.p.entries()){const t=Date.now();await show(n,400);const q=await until(m,`(Einwerfen.state()?.D.length||0)>${i}`);console.log('     Einwerfen, Pfeil',i+1,(q/1000).toFixed(1)+' s')}
 await felder('Einwerfen',R.e.w,await m.evaluate(()=>Einwerfen.state().D.map(q=>q.r?{x:q.r.x,y:q.r.y,l:lab(q.r)}:null)));await pic(m,'4-einwerfen');const D=await m.evaluate(()=>Einwerfen.state().D.map(q=>q.r?lab(q.r):'?'));ok(D.length===3,'Einwerfen: 3 Pfeile da, gelesen '+D.join(' ')+', steckt '+R.e.w.join(' '));
 await show(R.e.leer,500);ok(await until(m,()=>view==='game',15000),'nach dem Ziehen geht das Spiel von selbst los');
 const turn=()=>m.evaluate(()=>G.turn.map(d=>lab(d)));
 const visit=async(r,mid)=>{await gate();await sleep(500);const T=[];for(const[i,n]of r.p.entries()){if(mid)await mid(i);await show(n,400);const q=await until(m,`G.turn.length>${i}`,20000);T.push((q/1000).toFixed(1)+' s')}
  await felder('Aufnahme',r.w,await m.evaluate(()=>G.turn.map(d=>({x:d.x,y:d.y,l:lab(d)}))));const l=await turn();ok(l.length===3,`Aufnahme: ${l.join(' ')} (steckt ${r.w.join(' ')}), Dauer ${T.join(', ')}`);const lg=await m.evaluate(()=>G.log.length),s0=await m.evaluate(()=>__s.filter(k=>k==='frei').length);
  await show(r.leer,500);const q=await until(m,`G.log.length>${lg}||G.cur!==0&&!G.turn.length`,15000);ok(q&&await m.evaluate(s=>__s.filter(k=>k==='frei').length===s+1,s0),'Ziehen erkannt nach '+(q/1000).toFixed(1)+' s, zwei Töne')};
 // Anderes Foto, gleiche Scheibe: die Handyposition weicht ab, deshalb für jede Runde einmal neu einrichten wie nach einem Umstellen
 const setup=async r=>{await show(r.leer);await sleep(300);await c.evaluate(()=>{CamLink.devState.locked=false;CamLink.devState.lockT=Date.now();ACT.clDSetup()});await until(c,()=>view==='camera');await sleep(700);await c.evaluate(()=>CamAuto.find(true));await sleep(500);const q=await until(c,()=>/Liegt das gelbe Netz/.test($('camMsg')?.textContent||''),25000);await c.click('[data-act=camOk]');return q};
 ok(await setup(R.a),'Handy umgestellt, neu eingerichtet mitten im Spiel');ok(await m.evaluate(()=>view==='game'),'Spielhandy bleibt im Spiel');
 await visit(R.a);await pic(m,'5-spiel');
 await setup(R.b);
 // Funkloch von 12 Sekunden mitten in der Aufnahme
 await visit(R.b,async i=>{if(i===1){await c.evaluate(()=>CamLink.devState.link.drop(true));setTimeout(()=>c.evaluate(()=>CamLink.devState.link.drop(false)).catch(()=>{}),12000)}});
 // Kamera-Handy: Browser lädt die Seite neu, Kopplung und Einrichtung müssen überleben
 await c.reload();await c.waitForSelector('[data-act=clDStart]');await show(R.b.leer);await c.click('[data-act=clDStart]');ok(await until(c,()=>/Einrichtung von vorhin passt noch|Liegt das gelbe Netz/.test($('camMsg')?.textContent||''),25000),'nach dem Neuladen: '+await c.evaluate(()=>$('camMsg')?.textContent.slice(0,90)));await sleep(1200);await pic(c,'6-kamera-nach-neuladen');
 await c.click('[data-act=camOk]');await visit(R.b);
 for(const f of F)if(!f.gut)console.log('     falsch gelesen: '+f.t);const g=F.filter(f=>f.gut).length;ok(F.length===12&&g>=MIN,`Felder richtig gelesen: ${g} von ${F.length} (mindestens ${MIN})`);
 ok(!err.length,'keine Skriptfehler '+err.join(' | '));await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
