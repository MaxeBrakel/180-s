// Servicemodus: Würfe mit Bild kommen verschlüsselt an, auch über das zweite Handy, nach einer Pause der Gegenstelle und mit Korrektur.
// Aufruf: node test/dienst.js http://localhost:8099/
const {chromium}=require('playwright'),crypto=require('crypto');const URL=process.argv[2]||'http://localhost:8099/',K=crypto.randomBytes(16).toString('hex');
let bad=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++},sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const px=process.env.HTTPS_PROXY,b=await chromium.launch(px?{args:['--proxy-server='+px,'--proxy-bypass-list=localhost;127.0.0.1']}:{}),err=[];
 const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sleep(150)}return false};
 const mk=async(q='')=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(URL+q);await p.waitForFunction(()=>window.Dienst&&window.CamLog);return p};
 const got=[],hoer=async()=>{const p=await(await b.newContext()).newPage();await p.exposeFunction('empfangen',(k,d)=>{got.push([k,Buffer.from(d,'base64')])});await p.goto(URL+'test/dienst-empfang.html');
   const s=require('fs').readFileSync(__dirname+'/../js/dienst.js','utf8');await p.evaluate(([K,u,k])=>hoeren(K,u,k),[K,s.match(/URL_='([^']+)'/)[1],s.match(/KEY='([^']+)'/)[1]]);return p};
 // Wurf nachstellen: eine Aufnahme mit gezeichnetem Bild durch den echten Weg in camlog.js
 const wurf=(p,n)=>p.evaluate(n=>{work.width=900;work.height=900;const x=wx;for(let i=0;i<4000;i++){x.fillStyle=`hsl(${i*37%360} 60% 50%)`;x.fillRect(Math.random()*900,Math.random()*900,30,30)}
   const w=window.__w=window.__w||{empty:x.getImageData(0,0,900,900).data,cal:{roi:[50,50,850,850],w:900,h:900,H:Vision.homog(Vision.ref,[[450,100],[800,450],[450,800],[100,450]])}};
   const t={x:0,y:103,img:[450,200],conf:.9};window.CamLink?.dev&&(CamLink.devState.seq=n);if(!Cam.cal)Cam.cal={area:90000};recShot(t,{n:20,m:3});Watcher.note({k:'pfeil',...t},w)},n);
 const a=await mk('?dienst='+K);await a.evaluate(()=>{if(document.getElementById('eName')){$('eName').value='Max';ACT.esave()}});await a.goto(URL+'?dienst='+K);await a.waitForFunction(()=>window.Dienst);await a.waitForSelector('[data-act=dienstAn]');ok(await a.evaluate(()=>!Dienst.on),'erst nach dem Einschalten aktiv');ok(!(await a.evaluate(()=>location.href)).includes(K),'Schlüssel steht nicht mehr in der Adresse');
 await a.click('[data-act=dienstAn]');await wurf(a,1);await wurf(a,2);ok(await until(()=>a.evaluate(()=>Dienst.state.n===3)),'ohne Gegenstelle bleibt alles liegen');
 await a.reload();await a.waitForFunction(()=>window.Dienst?.on);const h=await hoer();const t=Date.now();
 ok(await until(()=>got.length>=3),'kommt nach dem Neuladen an, '+((Date.now()-t)/1000).toFixed(1)+' s');ok(got.map(g=>g[0].a).join()==='leer,wurf,wurf','Reihenfolge '+got.map(g=>g[0].a));
 ok(got.every(g=>g[1].length>20000&&g[1][0]===255&&g[1][1]===216),'Bilder vollständig: '+got.map(g=>Math.round(g[1].length/1024)+' KB').join(', '));ok(got[1]&&got[1][0].read==='T20'&&got[0][0].pts.length===4,'Feld und Netzlage dabei');
 ok(await until(()=>a.evaluate(()=>Dienst.state.n===0)),'Ablage danach leer');
 const t2=Date.now();await wurf(a,3);ok(await until(()=>got.length>=5),'live: Wurf ist nach '+((Date.now()-t2)/1000).toFixed(1)+' s da');
 await a.evaluate(()=>recMark(REC[REC.length-1].id,{n:1,m:3}));ok(await until(()=>got.some(g=>g[0].a==='richtig'&&g[0].true==='T1')),'Korrektur kommt an');
 const n5=got.length;await a.evaluate(()=>startGame('x01',{start:501,out:'double',legs:1,sets:1},[{kind:'p',pid:me().id,name:me().name}]));await a.evaluate(()=>{if(G)throwDart({n:5,m:1,x:-30,y:95},'cam')});
 ok(await until(()=>got.some(g=>g[0].a==='ziel'&&g[0].ziel==='T20'&&g[0].quer<0&&g[0].p===0)),'Ziel und Abweichung kommen an '+JSON.stringify(got.filter(g=>g[0].a==='ziel').map(g=>g[0])));
 const bk=await a.evaluate(async()=>{localStorage.setItem('180.kamPaar','{}');localStorage.setItem('180.kamGeraet','{}');let b;const o=URL.createObjectURL;URL.createObjectURL=x=>{b=x;return o.call(URL,x)};try{(ACT.backup||CLOUD?.backup)()}catch(e){return'Fehler '+e.message}URL.createObjectURL=o;localStorage.removeItem('180.kamPaar');localStorage.removeItem('180.kamGeraet');return b?b.text():'nichts'});ok(bk.includes('180.active')&&!bk.includes('180.dienst')&&!/180\.kam(Paar|Geraet)|180\.camlink/.test(bk)&&!bk.includes(K),'Sicherung enthält den Schlüssel nicht'+(bk.includes('180.active')?'':' '+bk.slice(0,120)));
await a.evaluate(()=>{G=null;settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});ok(await a.evaluate(()=>!!document.querySelector('[data-act=dienstAus]')),'in den Einstellungen sichtbar');await a.click('[data-act=dienstAus]');const n0=got.length;await wurf(a,4);await sleep(2500);ok(got.length===n0&&await a.evaluate(()=>!Dienst.on&&!Dienst.state.n),'ausgeschaltet: nichts geht mehr raus');
 // Ein Schlüssel aus einer früheren Fassung wird verworfen
 await a.evaluate(k=>localStorage.setItem('180.dienst',JSON.stringify({k,bis:Date.now()+1e7})),K);await a.reload();await a.waitForFunction(()=>window.Dienst);ok(await a.evaluate(()=>!Dienst.on&&!JSON.parse(localStorage.getItem('180.dienst'))),'Schlüssel aus einer früheren Fassung gilt nicht mehr');
 // Zweites Handy: Das Spielhandy schaltet das Kamera-Handy mit ein und wieder aus
 await a.evaluate(k=>{Dienst.set(k,Date.now()+1e7,true);CamLink.pair()},K);const code=await a.evaluate(()=>CamLink.link().split('?cam=')[1]),c=await mk('?cam='+code);
 ok(await until(()=>c.evaluate(()=>Dienst.on)),'Kamera-Handy übernimmt den Servicemodus');const n1=got.length;await wurf(c,7);ok(await until(()=>got.length>=n1+2),'Bilder vom Kamera-Handy kommen an');
 await a.evaluate(()=>Dienst.set(null,0,true));ok(await until(()=>c.evaluate(()=>!Dienst.on)),'und wird mit ausgeschaltet');
 ok(!err.length,'keine Skriptfehler '+err.join(' | '));await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(2)});
