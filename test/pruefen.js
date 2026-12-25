// Testmodus: ganze Aufnahmen speichern, stumme Bilder, Prüfen am Foto, Datei. Mit echten Fotos (nur lokal). Aufruf: node test/pruefen.js URL [datei.json]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/',R=path.join(__dirname,'bench/real/zoom/');
if(!fs.existsSync(R+'a3leer.jpg')){console.log('ÜBERSPRUNGEN: keine echten Fotos vorhanden, nichts geprüft');process.exit(77)}
let bad=0;const ok=(b,t)=>{console.log(b?'  ok  ':'  FEHLER',t);if(!b)bad++};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});p.on('pageerror',e=>{console.log('Seitenfehler',e.message);bad++});await p.goto(URL);await p.waitForFunction(()=>window.Pruefen&&window.CamLog);
 const us=['a3leer','a3p0','a3p1','a3p2'].map(n=>'data:image/jpeg;base64,'+fs.readFileSync(R+n+'.jpg').toString('base64'));
 const r=await p.evaluate(async us=>{const im=[];for(const u of us){const i=new Image;i.src=u;await i.decode();im.push(i)}work.width=1920;work.height=1440;Cam.stream={getVideoTracks:()=>[],getTracks:()=>[]};
  const bild=(n,s)=>{wx.fillStyle='#223';wx.fillRect(0,0,1920,1440);wx.drawImage(im[n],554+s,s*.7);return wx.getImageData(0,0,1920,1440).data};const a=Vision.auto(bild(0,0),1920,1440);Cam.pts=a.pts;const ev=[];let t=1e6;
  const w=new Watcher(Vision.calibrate(a.pts,1920,1440),{state(){},dart:h=>ev.push(lab(hitAt(h.x,h.y))),takeout(){ev.push('Z')},blind(){}});const f=(n,m,s=0)=>{for(let i=0;i<m;i++){w.feed(bild(n,s),null,t);t+=140}};
  f(0,8);f(1,10);f(2,10);f(3,10);f(0,16);
  const e0=w.empty;w.clear();ev.push(e0===w.empty?'gleiches Leerbild':'');f(1,10,2);const _d=Vision.diff;Vision.diff=function(ref){const q=_d.apply(this,arguments);return ref===w.refI&&ref!==w.empty?{...q,n:0}:q};f(2,14,2);Vision.diff=_d;f(0,30,2);
  // zweite Erkennung verschluckt den Pfeil still: das Bild muss trotzdem da sein
  await CamLog.sichern();const l=CamLog.liste(),v=[];for(const x of l)v.push(await CamLog.hole(x.id));return{ev,l,v:v.map(q=>({n:q.d.length,k:q.d.map(z=>z.k+(z.read?' '+z.read:'')+' '+JSON.stringify(z.bx)+' '+Math.round(z.b.length/1366)+'KB'),leer:Math.round(q.leer.length/1366)})),er:(store.get('camVerlauf',[]).length)}},us);
 console.log(JSON.stringify(r,null,1).slice(0,2600));
 ok(r.l.length===2&&r.v[0].n>=3,'beide Aufnahmen gespeichert');ok(r.v[1].n>=2,'Pfeil ohne Meldung liegt trotzdem als Bild vor');
 await p.evaluate(()=>{closeModal();ACT.prfStart()});await p.waitForSelector('#prfC');await p.waitForTimeout(400);const S=process.env.BILD;if(S)await p.screenshot({path:S+'1.png'});
 // Pfeil 1 steckt im Triple 20: wählen, zweimal tippen. Liest ihn die App schon richtig, bleibt true leer
 const tip=[1312,445];const tap=async()=>{const q=await p.evaluate(t=>{const s=Pruefen.s,b=document.getElementById('prfC').getBoundingClientRect(),v=s.v.box;return[b.left+(t[0]-v[0]-s.r[0])/s.r[2]*b.width,b.top+(t[1]-v[1]-s.r[1])/s.r[3]*b.height]},tip);await p.mouse.click(...q)};
 await p.click('[data-act=prfSel]');await tap();await p.waitForTimeout(200);if(S)await p.screenshot({path:S+'2.png'});await tap();await p.waitForTimeout(200);if(S)await p.screenshot({path:S+'3.png'});
 ok(await p.evaluate(()=>(d=>(d.true||d.read)==='T20')(Pruefen.s.v.d[0])),'Tipp auf die Spitze ergibt T20');
 await p.click('[data-act=prfOk]');await p.waitForFunction(()=>Pruefen.s?.i===1);await p.click('[data-act=prfNeu]');await tap();await tap();ok(await p.evaluate(()=>Pruefen.s.v.fehlt.length===1),'fehlenden Pfeil nachgetragen');
 await p.click('[data-act=prfOk]');await p.waitForSelector('[data-act=camLog]');await p.evaluate(()=>{window.__f=null;window.__a=[];const o=File;window.File=function(a,n,x){const f=new o(a,n,x);__a.push(f);return window.__f=__f||f}});await p.click('#modal [data-act=camLog]');await p.waitForSelector('[data-act=camLogGo]');
 const txt=await p.evaluate(()=>window.__f.text()),o=JSON.parse(txt);console.log('Datei',(txt.length/1048576).toFixed(2)+' MB für',o.aufnahmen.length,'Aufnahmen');
 ok(o.aufnahmen.length===2&&o.aufnahmen.every(a=>a.gepr)&&(o.aufnahmen[0].d[0].true||o.aufnahmen[0].d[0].read)==='T20'&&o.aufnahmen[1].fehlt.length===1,'Datei enthält Bilder und Wahrheit');ok(o.ereignisse.length>4,'Ablauf liegt bei: '+o.ereignisse.length+' Einträge');ok(await p.evaluate(()=>CamLog.offen())===0,'nichts mehr offen');
 // Kleine Grenze: mehrere Teile, zusammen vollständig
 const T=await p.evaluate(async()=>{__a.length=0;CamLog.grenze(1000);await CamLog.send();const l=[];for(const f of __a)l.push(JSON.parse(await f.text()).aufnahmen.length);return[l,document.querySelectorAll('[data-act=camLogGo]').length]});ok(T[0].join()==='1,1'&&T[1]===2,'große Datei wird geteilt: '+JSON.stringify(T));
 const KE=await p.evaluate(async()=>{const alt=Cam.stream;Cam.stream={};try{Watcher.note({k:'pfeil',x:0,y:103,conf:.5,img:[1,1],ki:{l:'T20',p:.9,alt:'20'},kms:99},{darts:1})}catch(e){}Cam.stream=alt;__a.length=0;await CamLog.send();const o=JSON.parse(await __a[0].text());return o.ereignisse?.at(-1)||Object.keys(o)});ok(KE.ki?.l==='T20'&&KE.kms===99,'KI-Angaben stehen in der Datei: '+JSON.stringify(KE));
 // Teilen in einem Rutsch, danach aufräumen
 const Z=await p.evaluate(async()=>{let n=0;navigator.canShare=()=>true;navigator.share=async o=>{n=o.files.length};await CamLog.send();const b=document.querySelectorAll('[data-act=camLogGo]');const k=b.length;b[0].click();await new Promise(r=>setTimeout(r,300));const f=!!document.querySelector('#modal [data-act=camLogDel]');document.querySelector('#modal [data-act=camLogDel]')?.click();await new Promise(r=>setTimeout(r,500));return[k,n,f,CamLog.liste().length]});ok(Z.join()==='1,2,true,0','ein Knopf teilt alle Dateien, danach leer: '+Z);
 if(process.argv[3])fs.writeFileSync(process.argv[3],txt);await b.close();process.exit(bad?1:0)})();
