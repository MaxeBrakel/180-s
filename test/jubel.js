// Prüfstand Jubel: jeder startet, endet, lässt sich abbrechen, das Spiel zählt weiter, nichts bleibt liegen. Dazu Wahl je Anlass und Prüfung fremder Daten.
// Aufruf: python3 -m http.server 8135 &  dann  node test/jubel.js [url]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8135/';let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FEHLER ')+m)};
(async()=>{const br=await pw.chromium.launch(),c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await c.newPage(),err=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>err.push(e.message));
await p.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1})));
await p.goto(URL);await p.waitForSelector('#eName');await p.fill('#eName','Maxi');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()&&view==='home');
const E=(f,a)=>p.evaluate(f,a),zu=()=>p.waitForSelector('#cheer',{state:'detached',timeout:15000}).then(()=>true,()=>false);
const spiel=(o={})=>E(o=>{closeModal();SET.sfx=SET.voice=SET.nah=SET.intro=false;SET.cheer=true;saveS();startGame('x01',{start:501,out:2,legs:1,...o},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Gast'}])},o);
await spiel();
const alle=await E(()=>ITEMS.filter(i=>i.t==='cel').map(i=>i.id));ok(alle.length===17&&await E(()=>{const ju=ITEMS.filter(i=>i.t==='cel').map(i=>i.id);return ju.every(id=>cleanAv({ju:id+',,,,'}).ju)})&&await E(()=>ITEMS.filter(i=>i.t==='cel').every(i=>A3D_H.JUBEL[i.id]?.kam&&typeof A3D.POSE[i.id]==='function')),'17 Jubel mit Bewegung und Kamerafahrt');
/* Jede Bewegung über die ganze Zeit: keine ungültigen Zahlen, Figur danach sauber */
ok(await E(()=>{const r=A3D.build(me().av,me().eq),s=[];for(const id in A3D_H.JUBEL){if(!id.startsWith('cel'))continue;for(let t=0;t<A3D_H.JUBEL[id].T;t+=.05){A3D_H.spiel(r,id,t);r.sync();r.root.updateMatrixWorld(true);r.root.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))s.push(id)})}}
  A3D.POSE.idle(r,0);r.sync();return!s.length&&Object.values(r.dinge||{}).every(d=>!d.visible)}),'Bewegungen rechnen sauber, Requisiten verschwinden');
for(const id of alle){const T=await E(id=>{cheer(G.ps[0],'121','Checkout',true,id);window.__t=performance.now();return A3D_H.JUBEL[id].T},id);
  const da=await E(()=>!!document.querySelector('#cheer canvas'));const n=await E(()=>{const v=G.turn.length;throwDart({n:20,m:1},'tap');const r=G.turn.length-v;undo();return r});ok(da&&n===1&&!await p.$('#cheer'),id+' startet, Wurf zählt dabei, Rückgängig beendet ihn')}
await p.waitForTimeout(2500);// Nach Rückgängig ist der Jubel kurz gesperrt (js/nah.js)
/* Ende von selbst und Höchstdauer */
for(const[art,ruf,max]of[['kurz',()=>cheer(G.ps[0],'100','Maxi',false),2.2],['groß',()=>cheer(G.ps[0],'121','Checkout',true,'cel_pokal'),3.2]]){await E(()=>{jubelAus();window.__e=0;window.__da=0;const t=performance.now();new MutationObserver((_,o)=>{const da=!!document.getElementById('cheer');if(da)window.__da=1;else if(window.__da){window.__e=performance.now()-t;o.disconnect()}}).observe(document.body,{childList:true})});await E(ruf);ok(await E(()=>!!document.getElementById('cheer'))&&await zu(),art+' endet von selbst');const d=await E(()=>window.__e/1000);ok(d>max-.5&&d<max+1.6,art+' hält die Höchstdauer ein: '+d.toFixed(2)+' s')}
/* Antippen */
await E(()=>cheer(G.ps[0],'121','Checkout',true,'cel_tanz'));const t0=Date.now();await p.mouse.click(195,300);ok(await E(()=>{const d=document.getElementById('cheer');return!d||d.style.opacity==='0'}),'Antippen beendet großen Jubel sofort');await zu();ok(await E(()=>G.turn.length)===0,'Antippen löst darunter nichts aus');
await E(()=>{jubelAus();cheer(G.ps[0],'100','Maxi',false)});await p.mouse.click(195,20);ok(!await p.$('#cheer'),'Antippen beendet kurzen Jubel sofort');
await E(()=>{jubelAus();cheer(G.ps[0],'121','Checkout',true,'cel_fist')});await E(()=>{const b=document.querySelector('#cheer .mit');for(let i=0;i<4;i++)b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});ok(await E(()=>document.querySelector('#cheer .mit b')?.textContent)==='4','Mitjubeln zählt und bricht nicht ab');ok(await E(()=>{const b=document.querySelector('#cheer .mit'),r=b.getBoundingClientRect();return b.offsetHeight>=44&&r.bottom<=innerHeight})&&await zu(),'Mitjubeln verlängert nicht, Knopf groß genug');
ok(await E(()=>{cheer(G.ps[0],'121','',true,'cel_fist');go('home');return!document.getElementById('cheer')}),'Verlassen beendet den Jubel');
/* 20 Jubel hintereinander: kein Fenster, keine WebGL-Fläche, kein Speicher bleibt */
await spiel();const lauf=n=>E(async n=>{const l=ITEMS.filter(i=>i.t==='cel').map(i=>i.id);for(let i=0;i<n;i++){cheer(G.ps[0],'121','',true,l[i%l.length]);await new Promise(r=>setTimeout(r,250));jubelAus();await new Promise(r=>setTimeout(r,30))}},n);
await E(()=>{window.__gl=0;const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){const neu=!this.__k&&/webgl/.test(t);if(neu){this.__k=1;window.__gl++}return g.apply(this,arguments)}});
const cdp=await c.newCDPSession(p),mb=async()=>{await cdp.send('HeapProfiler.collectGarbage');await cdp.send('HeapProfiler.collectGarbage');return(await cdp.send('Runtime.getHeapUsage')).usedSize/1048576};
await lauf(17);const m1=await mb(),g1=await E(()=>window.__gl);await lauf(20);const m2=await mb(),g2=await E(()=>window.__gl);ok(m2-m1<4,`Speicher nach 20 Jubeln: ${m1.toFixed(1)} auf ${m2.toFixed(1)} MB`);ok(g2-g1<=1&&!await p.$('#cheer'),'keine neuen 3D-Flächen: '+g1+' dann '+g2);
/* Auslöser */
const ausl=f=>E(async f=>{jubelAus();const l=[],alt=window.cheer;window.cheer=(...a)=>l.push([a[1],a[2],a[3],a[6]??'']);eval(f);await new Promise(r=>setTimeout(r,600));window.cheer=alt;return l.map(x=>x.join('/')).join(' ')},f);
await spiel();let r=await ausl("G.ps[G.cur].rem=40;updPlay();throwDart({n:20,m:2},'tap');next()");ok(r.startsWith('Sieg/')&&r.endsWith('/3'),'Matchgewinn mit kleinem Finish jubelt: '+r);
await spiel({legs:3});r=await ausl("G.ps[G.cur].rem=40;updPlay();throwDart({n:20,m:2},'tap');next()");ok(r==='','Leggewinn mit kleinem Finish bleibt still '+r);
await spiel({legs:3});r=await ausl("G.ps[G.cur].rem=100;updPlay();for(const m of[1,1,1])0;throwDart({n:20,m:3},'tap');throwDart({n:20,m:2},'tap');next()");ok(r==='100/Checkout/true/2','Hohes Finish: '+r);
/* Wahl je Anlass */
await E(()=>{G=null;saveG?.();shopCat='cel';go('shop')});ok(await p.locator('.ju-tafel button').count()===4,'Vier Kacheln für die Anlässe');await p.click('.ju-tafel [data-i="1"]');await p.click('.ju-wahl [data-id=cel_ritt]');ok(await E(()=>me().av.ju===',cel_ritt,,,'&&document.querySelector('.ju-tafel [data-i="1"] small').textContent==='Pfeilritt'),'Eigener Jubel für 180 gespeichert');
await E(()=>ACT.equip({dataset:{id:'cel_prost'}}));ok(await E(()=>me().eq.cel==='cel_prost'&&me().av.ju==='cel_prost,cel_ritt,,,'),'Neuer Jubel lässt sich ohne Server anlegen');
await p.reload();await p.waitForFunction(()=>me()&&window.JubelFarbe);ok(await E(()=>me().eq.cel==='cel_prost'&&me().own.includes('cel_pokal')),'Nach dem Neuladen noch da');
r=await E(()=>{const q=me();q.own=q.own.filter(x=>!x.startsWith('cel_'));q.eq.cel='cel_fist';celNach(q);return[q.eq.cel,q.own.includes('cel_pokal'),q.av.ju].join(' ')});ok(r==='cel_prost true cel_prost,cel_ritt,,,','Antwort vom Server nimmt neue Jubel nicht weg: '+r);
ok(await E(()=>['<img>,,,,','cel_fist','cel_fist,x','cel_fist,'.repeat(9),7,null,{},',,,,'].every(ju=>!('ju'in cleanAv({ju})))&&cleanAv({ju:'cel_gibtsnicht,cel_ritt,sh_red,__proto__,cel_ice'}).ju===',cel_ritt,,,cel_ice'),'Fremde Jubelwahl wird geprüft');
await E(()=>itemModal('cel_ritt'));await p.waitForTimeout(500);ok(await E(()=>{const l=[...document.querySelectorAll('#modal .ju-fuer button,#modal .ju-knopf button')];return l.length===7&&l.every(b=>b.getBoundingClientRect().height>=44)}),'Vorschau mit Anlässen und Zeitlupe, Knöpfe groß genug');await p.click('#modal [data-act=celFuer][data-i="3"]');ok(await E(()=>me().av.ju.split(',')[3]==='cel_ritt'),'Aus der Vorschau für den Sieg gewählt');await p.click('[data-act=celTempo]');
/* Weniger Bewegung */
await E(()=>closeModal());await p.emulateMedia({reducedMotion:'reduce'});await spiel();await E(()=>cheer(G.ps[0],'121','',true,'cel_fire'));await p.waitForTimeout(300);ok(await E(()=>getComputedStyle(document.querySelector('#cheer .volk g')).animationName)==='none'&&await zu(),'Weniger Bewegung: ruhiges Bild, endet');
ok(!err.length,'keine Seitenfehler '+err.slice(0,3));await br.close();console.log(fails?fails+' Fehler':'alles grün');process.exit(fails?1:0)})();
