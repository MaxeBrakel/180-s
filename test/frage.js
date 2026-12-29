// Rückfrage „Ist die Scheibe leer?“: Netz liegt daneben, Scheibe ist leer, die App fragt genau einmal und schaltet nie von selbst weiter. Szene aus test/camshake.js
// Aufruf: node test/frage.js [http://localhost:8143/]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const zf=fs.readFileSync(path.join(__dirname,'camshake.js'),'utf8'),URL=process.argv[2]||'http://localhost:8143/';
const kopf=zf.slice(zf.indexOf('const src='),zf.indexOf('let fails=0'));
const{scene,scenes,at,truth,MOCK}=new Function('require','__dirname','fs','path',kopf+';return{scene,scenes,at,truth,MOCK}')(require,__dirname,fs,path);
let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++};
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844}});
 await ctx.route(/supabase\.co/,r=>r.abort());await ctx.route('**/__f/*',r=>r.fulfill({status:200,body:scenes[decodeURIComponent(r.request().url().split('/__f/')[1])],contentType:'application/octet-stream'}));await ctx.addInitScript(MOCK);
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});await p.reload();await p.waitForFunction(()=>document.getElementById('eName'),null,{timeout:60000});await p.evaluate(()=>{$('eName').value='Maxi';ACT.esave()});
 await p.evaluate(t=>{localStorage.setItem('180.cal',JSON.stringify({w:960,h:540,pts:t}));SET.sfx=false;SET.voice=false;SET.intro=false},truth);
 const show=k=>p.evaluate(k=>__cam.show(k),k),st=()=>p.evaluate(()=>({st:Cam.st,frag:!!Cam.w?.frag,offen:Frei.offen(),turn:G?.turn.length}));
 await show(scene([]));await p.evaluate(()=>{camFrom='home';go('camera')});await p.waitForTimeout(300);await p.click('[data-act=camOn]');await p.waitForTimeout(1500);await p.click('[data-act=camOk]');await p.waitForTimeout(300);
 await p.evaluate(()=>startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}]));await p.waitForTimeout(1500);
 // Netz um 4 px verziehen, wie es im Betrieb passiert war
 const schief=()=>p.evaluate(()=>{const w=Cam.w,c=w.cal,q=Vision.ref.map(([x,y],i)=>{const m=Vision.map(c.H,x,y);return[m[0]+(i%2?5:-5),m[1]+(i<2?5:-5)]});w.cal=Vision.calibrate(q,c.w,c.h);w.merk(false);w.reset();Cam.st='init'});
 const bis=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(f(await st()))return true;await p.waitForTimeout(150)}return false};
 await p.evaluate(()=>{SET.voice=SET.sfx=true;window.__ton=[];window.__sprach=[];const s=sfx;sfx=k=>{__ton.push(k);s(k)};if(window.speechSynthesis)speechSynthesis.speak=u=>{if(u.text.trim())__sprach.push(u.text)}});
 await schief();ok(await bis(s=>s.offen,25000),'leer, Netz schief: Frage erscheint '+JSON.stringify(await st()));
 await p.click('#modal [data-act=closeM]');await p.waitForTimeout(6000);ok(await p.evaluate(()=>__ton.filter(k=>k==='frage').length===1&&!__sprach.length),'genau ein Ton, keine Computerstimme '+await p.evaluate(()=>JSON.stringify([__ton,__sprach])));await p.evaluate(()=>{SET.voice=SET.sfx=false});let s=await st();ok(!s.offen&&s.st==='voll','Nein: wartet, fragt nicht noch einmal '+JSON.stringify(s));
 ok(await p.evaluate(()=>{camDiag();return /Scheibe ist leer/.test($('modal').textContent)}),'Leiste oben bietet „Scheibe ist leer“ weiter an');
 await p.evaluate(()=>Promise.all(document.querySelector('#modal [role=dialog]').getAnimations().map(a=>a.finished)));
 // War auf GitHub einmal rot, Ursache offen. Getrennt geprüft, damit man sieht, ob der Tipp nicht ankam oder die Kamera nicht bereit wurde
 await p.evaluate(()=>{const l=ACT.camLeer;window.__ja=0;ACT.camLeer=function(){__ja++;return l.apply(this,arguments)}});await p.click('#modal [data-act=camLeer]');ok(await p.evaluate(()=>__ja===1&&$('modal').hidden),'Ja: Tipp kommt an, Fenster zu');
 ok(await bis(s=>s.st==='ready',8000),'Ja: Kamera ist bereit '+await p.evaluate(()=>JSON.stringify({st:Cam.st,sure:Cam.w?.sure,leer:!!Cam.w?.empty,frag:!!Cam.w?.frag,ruhig:Cam.w?.quiet,bilder:Cam.dbg?.fr,steht:Cam.dbg?.stall,fehler:Cam.dbg?.err})));
 // Das Ja gilt nur für diesen einen Anlass: Nach einem Neustart der Kamera wird wieder auf steckende Pfeile geprüft
 ok(await p.evaluate(()=>!Cam.sure&&!Cam.w.sure),'Ja gilt nur einmal');await show(scene([at(20,3)]));await p.waitForTimeout(500);await p.evaluate(()=>{Cam.arm()});ok(!await bis(s=>s.st==='ready',5000),'Kamera neu gestartet, Pfeil steckt: wartet '+JSON.stringify(await st()));
 await p.evaluate(()=>{Cam.sure=Cam.w.sure=false});await show(scene([]));await p.evaluate(()=>Cam.arm());await bis(s=>s.st==='ready',8000);
 await show(scene([at(20,2)]));await schief();await p.waitForTimeout(14000);s=await st();ok(s.st==='voll','Pfeil im Double-Rand: wartet weiter '+JSON.stringify(s));
 await p.evaluate(()=>__cam.hand(1500));await p.waitForTimeout(1500);await show(scene([]));ok(await bis(s=>s.st==='ready'&&!s.offen,9000),'gezogen: von selbst bereit, keine Frage offen '+JSON.stringify(await st()));
 ok(!errs.length,'keine Seitenfehler '+errs.join('|'));await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
