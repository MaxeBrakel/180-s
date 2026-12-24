// Sammelbox: einschalten, spielen, hochladen, korrigieren, ohne Netz, voll, über das zweite Handy, ausschalten. Der Server ist nachgestellt, es wird nichts echtes hochgeladen.
// Aufruf: node test/sammel.js http://localhost:8099/ [Bild]
const {chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/';
let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++},sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const px=process.env.HTTPS_PROXY,b=await chromium.launch(px?{args:['--proxy-server='+px,'--proxy-bypass-list=localhost;127.0.0.1']}:{}),err=[],T='11111111-2222-3333-4444-555555555555';
 const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sleep(150)}return false};
 const falsch=p=>p.evaluate(T=>{window.__up=[];window.__antwort='ok';const o=__sb.rpc.bind(__sb);__sb.rpc=(f,a)=>{if(!f.startsWith('sammel_'))return o(f,a);__up.push([f,a]);if(__antwort==='netz')return Promise.resolve({error:{message:'weg'}});return Promise.resolve({data:f==='sammel_an'?T:f==='sammel_ein'?__antwort:0})}},T);
 const mk=async(q='')=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());await p.goto(URL+q);await p.waitForFunction(()=>window.Sammel&&window.CamLog&&window.__sb);await falsch(p);return p};
 const wurf=(p,n,runde)=>p.evaluate(([n,runde])=>{work.width=900;work.height=900;const x=wx;if(!window.__w){x.fillStyle='#567';x.fillRect(0,0,900,900);window.__w={runde:0,empty:x.getImageData(0,0,900,900).data,cal:{roi:[50,50,850,850],w:900,h:900,H:Vision.homog(Vision.ref,[[450,100],[800,450],[450,800],[100,450]])}}}
   if(runde!==__w.runde){x.fillStyle='#567';x.fillRect(0,0,900,900);__w.runde=runde}x.fillStyle='#fc2';x.fillRect(380+n*30,220,14,90);
   const t={x:0,y:103,img:[450,200],conf:.9};if(window.CamLink?.dev)CamLink.devState.seq=n;if(!Cam.cal)Cam.cal={area:90000};recShot(t,{n:20,m:3});Watcher.note({k:'pfeil',...t},__w)},[n,runde]);
 const ein=p=>p.evaluate(()=>__up.filter(u=>u[0]==='sammel_ein').map(([,a])=>({tok:a.p_token,key:a.p_key,gr:JSON.stringify(a.p_d).length,n:a.p_d.d.length,ganz:!a.p_d.lbx,s:a.p_d.schlecht,wahr:a.p_d.d.map(q=>q.true),name:JSON.stringify(a.p_d).includes('Maxtest')})));
 let roh;
 const a=await mk();await a.evaluate(()=>{if($('eName')){$('eName').value='Maxtest';ACT.esave()}});await sleep(500);
 await wurf(a,1,1);await sleep(3200);ok(await a.evaluate(()=>Sammel.stand().offen)===0,'ausgeschaltet wird nichts gesammelt');
 await a.evaluate(()=>{CL.user={id:'u1'};settingsModal()});await a.click('[data-act=sammel]');if(process.argv[3])await a.screenshot({path:process.argv[3]});await a.click('[data-act=saAn]');ok(await until(()=>a.evaluate(()=>Sammel.on)),'einschalten');
 ok(await a.evaluate(()=>Sammel.stand().offen)===1,'die Aufnahme von vorher wird nachgereicht');await a.evaluate(()=>Sammel.jetzt());ok((await ein(a))[0]?.ganz&&await a.evaluate(()=>Sammel.stand().offen)===0,'und mit ganzer Scheibe hochgeladen');await a.evaluate(()=>{__up.length=0;const s=store.get('sammel');s.n=0});
 await wurf(a,1,2);await wurf(a,2,2);ok(await until(()=>a.evaluate(()=>Sammel.stand().offen===1)),'eine Aufnahme mit zwei Pfeilen wartet');await sleep(3500);ok((await ein(a)).length===0,'wartet erst auf Korrekturen');
 await a.evaluate(()=>Sammel.jetzt());let u=await ein(a);ok(u.length===1&&u[0].n===2&&!u[0].s&&u[0].tok===T,'hochgeladen: '+JSON.stringify(u[0]));ok(u[0]&&!u[0].name&&u[0].gr<15e5,'ohne Namen und klein genug');
 await wurf(a,3,3);await until(()=>a.evaluate(()=>Sammel.stand().offen===1));await a.evaluate(()=>Sammel.jetzt());u=await ein(a);ok(u.length===2&&!u[1].ganz&&u[1].gr<u[0].gr,'zweite Aufnahme nur als Ausschnitt: '+Math.round(u[1]?.gr/1024)+' statt '+Math.round(u[0]?.gr/1024)+' KB');
 await a.evaluate(()=>recMark(REC[REC.length-1].id,{n:1,m:3}));await until(()=>a.evaluate(()=>Sammel.stand().offen===1));await a.evaluate(()=>Sammel.jetzt());u=await ein(a);ok(u.length===3&&u[2].key===u[1].key&&u[2].s&&u[2].wahr[0]==='T1','Korrektur ersetzt die Aufnahme');ok(await a.evaluate(()=>Sammel.stand().n)===3,'zählt nicht doppelt');
 roh=await a.evaluate(()=>__up.filter(u=>u[0]==='sammel_ein').map(u=>u[1]));
 await a.evaluate(()=>{__antwort='netz'});await wurf(a,4,4);await until(()=>a.evaluate(()=>Sammel.stand().offen===1));await a.evaluate(()=>Sammel.jetzt());ok(await a.evaluate(()=>Sammel.stand().offen)===1,'ohne Netz bleibt sie liegen');
 await a.reload();await a.waitForFunction(()=>window.Sammel&&window.__sb);await falsch(a);await a.evaluate(()=>{CL.user={id:'u1'};return Sammel.jetzt()});ok((await ein(a)).length===1&&await a.evaluate(()=>Sammel.stand().offen)===0,'geht nach dem Neustart raus');
 await a.evaluate(()=>{__antwort='voll'});await wurf(a,5,5);await until(()=>a.evaluate(()=>Sammel.stand().offen===1));await a.evaluate(()=>Sammel.jetzt());ok(await a.evaluate(()=>Sammel.stand().offen===1&&Sammel.stand().voll),'voller Speicher: nichts geht verloren');
 // zweites Handy
 await a.evaluate(()=>CamLink.pair());const code=await a.evaluate(()=>CamLink.main.room),c=await mk('?cam='+code);
 ok(await until(()=>c.evaluate(()=>Sammel.on)),'Kamera-Handy spendet für das Spielhandy');await wurf(c,7,1);await until(()=>c.evaluate(()=>Sammel.stand().offen===1));await c.evaluate(()=>Sammel.jetzt());ok((await ein(c))[0]?.tok===T,'lädt unter der Nummer des Spielhandys hoch');
 // Im laufenden Spiel warten korrigierte Aufnahmen, leichte gehen raus
 ok(await c.evaluate(async()=>{Cam.stream=Cam.stream||{getTracks:()=>[]};CamLink.devState.gate='on';const s=CamLog.liste;CamLog.liste=()=>[{id:'schwer',bad:true},{id:'leicht'}];const h=CamLog.hole;CamLog.hole=async()=>null;const D=Date.now;const n=k=>{Sammel.neu(k)};n('schwer');n('leicht');Date.now=()=>D()+1e6;await new Promise(r=>setTimeout(r,3500));const l=Sammel.stand().offen;CamLink.devState.gate='idle';Cam.stream=null;Date.now=()=>D()+3e6;await new Promise(r=>setTimeout(r,3500));Date.now=D;CamLog.liste=s;CamLog.hole=h;return l===1&&Sammel.stand().offen===0}),'im Spiel warten korrigierte Aufnahmen, danach gehen sie raus');
 await a.evaluate(()=>{ACT.saAus();closeModal()});ok(await until(()=>c.evaluate(()=>!Sammel.on)),'Ausschalten gilt auch für das Kamera-Handy');const n=(await ein(c)).length;await wurf(c,8,2);await sleep(3500);ok(await c.evaluate(()=>Sammel.stand().offen)===0&&(await ein(c)).length===n,'danach geht nichts mehr raus');
 // Eigene Spende ruht, während man für jemanden filmt, der nicht spendet
 ok(await c.evaluate(()=>{store.set('x',1);return Sammel.key()===null}),'keine Spende ohne Zustimmung des Spielers');
 if(process.env.ABLAGE)require('fs').writeFileSync(process.env.ABLAGE,JSON.stringify(roh));
 ok(!err.length,'keine Skriptfehler '+err.join(' | '));await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
