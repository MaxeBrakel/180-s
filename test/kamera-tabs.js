// Zwei Tabs, Hintergrund, Sperre und Neuladen bei gekoppelter Kamera (js/camlink.js, js/leitung.js) mit der ganzen App, zwei nachgebildete Geräte.
// Geprüft: Es führt der Tab, den man sieht. Zurück im ersten kommen die nächsten Meldungen an, jede genau einmal, ohne neues Koppeln.
// Aufruf: node -r ./test/ohne-internet.js test/kamera-tabs.js http://localhost:PORT/
const{chromium}=require('playwright'),kanal=require('./kanal-nachbildung.js')(),U=process.argv[2]||'http://localhost:8123/';
const nap=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const ok=(c,t,z='')=>{console.log((c?'  ok   ':'  FAIL ')+t+(c||z===''?'':'  '+JSON.stringify(z)));if(!c)bad++;return c};
const until=async(f,ms=15000)=>{const t=Date.now();let r;while(Date.now()-t<ms){r=await f().catch(()=>null);if(r)return r;await nap(120)}return false};
(async()=>{const b=await chromium.launch(),err=[];
 const geraet=async()=>{const c=await b.newContext({serviceWorkers:'block',viewport:{width:393,height:852}});await kanal.anschliessen(c);
  // Sichtbarkeit wie am Handy: Immer nur ein Tab ist zu sehen
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));let zu=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>zu});window.__sicht=v=>{zu=!v;document.dispatchEvent(new Event('visibilitychange'))}});return c};
 const horch=p=>p.evaluate(()=>{window.X=JSON.parse(sessionStorage.getItem('X')||'[]');Fehlt.vomKameraHandy=e=>{X.push(e.nr);sessionStorage.setItem('X',JSON.stringify(X))}});
 const auf=async(c,u,ss)=>{const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));if(ss)await p.addInitScript(s=>{if(!sessionStorage.getItem('180.camlink.dev'))sessionStorage.setItem('180.camlink.dev',s)},ss);await p.goto(u);await p.waitForFunction(()=>window.CamLink&&window.Fehlt);await horch(p);return p};
 const paar=async()=>{const A=await geraet(),B=await geraet(),a=await auf(A,U),k=await auf(B,await a.evaluate(()=>CamLink.link()));await a.waitForFunction(()=>CamLink.main.peer,null,{timeout:20000});return{A,B,a,k,zu:()=>Promise.all([A.close(),B.close()])}};
 let z=0;const wirf=async(k,n)=>{const l=[];for(let i=0;i<n;i++){l.push(++z);await k.evaluate(i=>CamLink.tipp({nr:i}),z);await nap(60)}return l},X=p=>p.evaluate(()=>X.join());
 const da=async(p,l,t)=>{await until(async()=>(await X(p)).endsWith(l.join()),9000);await nap(400);const x=await X(p);ok(x===l.join(),t,{soll:l.join(),ist:x})};
 const tipp=(p,w,ms)=>until(()=>p.evaluate(w==='main'?()=>CamLink.main.peer:()=>CamLink.devState.main),ms);
 const offen=k=>until(()=>k.evaluate(()=>!CamLink.devState.out.length),9000);
 const sicht=(p,v)=>p.evaluate(v=>__sicht(v),v);

 console.log('1) Zweiter Tab am Spielgerät und zurück');
 {const g=await paar();const l=await wirf(g.k,3);await da(g.a,l,'erster Tab bekommt die ersten drei');await sicht(g.a,false);const a2=await auf(g.A,U);await tipp(a2,'main');
  ok(await until(()=>g.a.evaluate(()=>!CamLink.main.peer&&(drawPill(),/Anderer Tab offen/.test($('camPill').textContent)))),'der erste sagt, dass ein anderer Tab offen ist, und zeigt nicht „verbunden“');
  const m=await wirf(g.k,2);await da(a2,m,'der zweite, sichtbare Tab bekommt die nächsten');ok(await X(g.a)===l.join(),'der erste bekommt nichts');
  await sicht(a2,false);await sicht(g.a,true);ok(await tipp(g.a,'main'),'zurück im ersten: er führt von selbst wieder');const n=await wirf(g.k,2);await da(g.a,[...l,...n],'und bekommt die nächsten, jede genau einmal');ok(await offen(g.k),'am Kamera-Handy bleibt nichts liegen');
  ok(await until(()=>a2.evaluate(()=>!CamLink.main.peer&&(drawPill(),/Anderer Tab offen/.test($('camPill').textContent)))),'der zweite sagt es jetzt auch');
  await a2.close();const o=await wirf(g.k,1);await da(g.a,[...l,...n,...o],'zweiter Tab zu: Es geht weiter');await g.zu()}

 for(const art of['verdoppelt','neu geöffnet']){console.log('2) Zweiter Tab am Kamera-Handy, '+art);
  const g=await paar(),l=await wirf(g.k,3);await da(g.a,l,'die ersten drei');await offen(g.k);
  // Eine Meldung ist beim Verdoppeln noch nicht bestätigt: Sie darf weder verloren gehen noch doppelt zählen
  kanal.loch=true;const v=await wirf(g.k,1);const ss=art==='verdoppelt'?await g.k.evaluate(()=>sessionStorage.getItem('180.camlink.dev')):null;kanal.loch=false;await sicht(g.k,false);
  const k2=await auf(g.B,g.k.url(),ss);ok(await tipp(k2,'dev'),'der neue Tab führt');if(ss)await da(g.a,[...l,...v],'die offene Meldung kommt einmal an');
  ok(await until(()=>g.k.evaluate(()=>CamLink.devState.lage==='tab'&&!CamLink.devState.main&&/anderen Tab offen/.test($('clDStumm')?.textContent||$('clDConn')?.textContent))),'der erste sagt es und zeigt nicht „verbunden“');
  const vor=await X(g.a),m=await wirf(k2,2);await da(g.a,[...vor.split(',').map(Number),...m],'der neue Tab meldet weiter');
  await sicht(k2,false);await sicht(g.k,true);ok(await tipp(g.k,'dev'),'zurück im ersten: er führt wieder');const n=await wirf(g.k,2);await offen(g.k);const x=(await X(g.a)).split(',').map(Number);
  ok(x.length===new Set(x).size&&[...l,...v,...m,...n].every(i=>x.includes(i)),'alles ist da, jedes genau einmal',x);
  await sicht(g.k,false);await sicht(k2,true);await tipp(k2,'dev');const o=await wirf(k2,1);await offen(k2);ok((await X(g.a)).endsWith(','+o[0]),'und noch einmal hin: geht auch');
  // Der stille Tab lädt neu, während der andere zu ist
  await k2.close();await g.k.reload();await g.k.waitForFunction(()=>window.CamLink);await tipp(g.k,'dev');const p=await wirf(g.k,2);await offen(g.k);ok((await X(g.a)).endsWith(','+p.join()),'der erste lädt neu und meldet weiter',await X(g.a));await g.zu()}

 console.log('3) Hintergrund, Sperre und Neuladen');
 {const g=await paar();let l=await wirf(g.k,2);await da(g.a,l,'die ersten zwei');
  const weg=async(c,p,ms)=>{await sicht(p,false);await c.setOffline(true);kanal.loch=true;await p.evaluate(()=>Object.values(__kanal).forEach(k=>k.status('CLOSED')));await nap(ms);kanal.loch=false;await c.setOffline(false);await sicht(p,true)};
  await weg(g.A,g.a,1500);ok(await tipp(g.a,'main'),'Spielgerät kurz im Hintergrund: verbindet sich wieder');l=[...l,...await wirf(g.k,2)];await da(g.a,l,'Pfeile kommen an');
  const w=weg(g.A,g.a,14000);await nap(700);l=[...l,...await wirf(g.k,2)];await w;await tipp(g.a,'main');await da(g.a,l,'Bildschirm gesperrt, währenddessen geworfen: danach alles einmal da');
  await weg(g.B,g.k,14000);ok(await tipp(g.k,'dev',20000),'Kamera-Handy gesperrt und zurück: verbunden');l=[...l,...await wirf(g.k,2)];await da(g.a,l,'Pfeile kommen an');
  // Neu geladen mitten im Spiel, je einmal auf beiden Seiten, mit einer unbestätigten Meldung
  await g.a.evaluate(()=>{if($('eName')){$('eName').value='Tab';ACT.esave()}startGame('x01',{start:501,out:'double',legs:1,sets:1},[{kind:'p',pid:me().id,name:me().name}])});
  await g.a.reload();await g.a.waitForFunction(()=>window.CamLink&&window.Fehlt);await horch(g.a);await tipp(g.a,'main');l=[...l,...await wirf(g.k,2)];await da(g.a,l,'Spielgerät neu geladen: weiter ohne neues Koppeln, nichts doppelt');
  kanal.loch=true;l=[...l,...await wirf(g.k,1)];kanal.loch=false;await g.k.reload();await g.k.waitForFunction(()=>window.CamLink);await tipp(g.k,'dev');l=[...l,...await wirf(g.k,2)];await da(g.a,l,'Kamera-Handy neu geladen: die offene Meldung kommt noch, nichts doppelt');
  // Eingefroren: Ein anderer Tab hat übernommen, der erste erfährt es erst nach dem Zurückkommen
  await sicht(g.a,false);const a2=await auf(g.A,U);await tipp(a2,'main');await g.a.evaluate(()=>{});await sicht(a2,false);await sicht(g.a,true);ok(await tipp(g.a,'main'),'ein im Hintergrund geöffneter Tab nimmt nichts weg');
  const a3=await g.A.newPage();await a3.addInitScript(()=>__sicht(false));await a3.goto(U);await a3.waitForFunction(()=>window.CamLink);await nap(2000);ok(await g.a.evaluate(()=>CamLink.main.peer)&&await a3.evaluate(()=>!CamLink.main.peer),'im Hintergrund geöffnet: Der sichtbare Tab führt weiter');
  await sicht(g.a,false);await sicht(a3,true);ok(await tipp(a3,'main'),'angesehen: jetzt führt er');await g.zu()}
 // Hat ein Tab das Zurückkommen verpasst, reicht ein Tipp irgendwohin, am Kamera-Handy auch auf den gesperrten Bildschirm
 console.log('4) Still geblieben: ein Tipp genügt');
 for(const w of['main','dev']){const g=await paar(),C=w==='main'?g.A:g.B,p=w==='main'?g.a:g.k,q=await auf(C,w==='main'?U:g.k.url());await tipp(q,w);
  ok(await until(()=>p.evaluate(w=>w==='main'?!!CamLink.main.tab:CamLink.devState.lage==='tab',w)),(w==='main'?'Spielgerät':'Kamera-Handy')+': beide Tabs sichtbar, der erste ist still');
  await nap(2000);await p.mouse.click(196,800);ok(await tipp(p,w),'angetippt: er führt wieder');const l=await wirf(w==='main'?g.k:p,2);await until(async()=>(await X(g.a)).endsWith(l.join()),9000);ok((await X(g.a)).endsWith(l.join()),'und die Pfeile kommen an',await X(g.a));await g.zu()}
 ok(!err.length,'keine Skriptfehler',err);await b.close();console.log(bad?bad+' Fehler':'alles ok');process.exit(bad?1:0)})().catch(e=>{console.error('FEHLER',e);process.exit(2)});
