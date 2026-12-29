// Ausbullen (js/bull.js), online und an einer Scheibe. Aufruf: node test/bull.js http://localhost:8099/ [Bildordner]
// WARTE: So lange darf ein Schritt höchstens dauern, vorher geht es weiter, sobald er da ist. Ohne Grafikkarte steht die Seite beim ersten Zeichnen der 3D-Figur
// einige Sekunden, auf einem vollen Testrechner wurden daraus mehr als 8 bis 12. Bleibt ein Schritt ganz aus, wird der Test weiter rot.
const WARTE=30000;
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U=process.argv[2],O=process.argv[3];
const netz=require('./online-nachbildung.js')();
(async()=>{const b=await chromium.launch(),errs=[];
const auf=async(name,vp)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await netz.anschliessen(c);const p=await c.newPage();p.setDefaultTimeout(WARTE);p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false}))});
  await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online&&window.Bull);return p};
const foto=(p,n)=>O&&p.screenshot({path:`${O}/${n}.png`}),cam=(p,x,y)=>p.evaluate(([x,y])=>Einwerfen.on().dart({...hitAt(x,y),conf:.95}),[x,y]),titel=p=>p.textContent('#buT').catch(()=>''),liste=p=>p.textContent('#buL').catch(()=>'');
const bis=(p,f,a,t=WARTE)=>p.waitForFunction(f,a,{timeout:t}).then(()=>true,()=>false);
const tippe=async(p,x,y)=>{const q=await p.evaluate(()=>{const e=$('buB').getBoundingClientRect();return[e.x,e.y,e.width,$('buB').viewBox.baseVal.width/2]});await p.mouse.click(q[0]+(x/q[3]+1)/2*q[2],q[1]+(1-y/q[3])/2*q[2])};
const online=async()=>{
  const A=await auf('Anna',{width:1180,height:820}),B=await auf('Ben',{width:393,height:852});
  await A.evaluate(()=>go('online'));await A.click('[data-act=onCreate]');await bis(A,()=>Online.state().conn==='on');const code=await A.evaluate(()=>Online.state().code);
  await B.evaluate(()=>go('online'));await B.fill('#onCode',code);await B.click('.on-join button');await bis(A,()=>Online.state().room?.order?.length===2);
  await A.click('[data-act=onOpt][data-k=first][data-v=bull]');await A.click('[data-act=onOpt][data-k=start][data-v="301"]');await A.waitForTimeout(400);if(O)await A.screenshot({path:O+'/lobby.png',fullPage:true});await A.click('[data-act=onStart]');
  ok(await bis(A,()=>view==='bull')&&await bis(B,()=>view==='bull'),'beide landen beim Ausbullen');await foto(B,'b0');
  await cam(A,20,10);ok(/22 mm/.test(await titel(A)),'Kamera-Pfeil: Abstand angezeigt');await A.click('[data-act=buOk]');await bis(B,()=>/Hat geworfen/.test($('buL').textContent));
  ok(!/22 mm/.test(await liste(B))&&await B.evaluate(()=>document.querySelectorAll('#buB .marks circle').length===0),'Ben sieht Annas Abstand noch nicht');await foto(B,'b1');
  await cam(A,1,1);ok(await A.evaluate(()=>!Bull.state().mein),'ein zweiter Pfeil zählt nicht');
  await tippe(B,-18,12);ok(/2[12] mm/.test(await titel(B)),'Ben tippt die Stelle an: '+await titel(B));await B.click('[data-act=buOk]');
  ok(await bis(A,()=>/Zu knapp/.test($('buT').textContent))&&await bis(B,()=>/Zu knapp/.test($('buT').textContent)),'zu knapp: beide sehen es');await foto(A,'a_knapp');
  ok(await bis(B,()=>Bull.state().b?.runde===2)&&await bis(A,()=>Bull.state().b?.runde===2),'zweiter Wurf beginnt');
  await B.reload();await bis(B,()=>window.Online?.state().conn==='on');await B.evaluate(()=>view!=='bull'&&go('bull'));ok(await bis(B,()=>view==='bull'&&/Wirf/.test($('buT').textContent)),'neu geladen: Ben ist wieder dabei');
  await cam(B,5,-9);await B.click('[data-act=buOk]');await cam(A,-40,60);await tippe(A,30,40);ok(await A.evaluate(()=>!Bull.state().mein.cam),'falsch gelesene Stelle korrigiert');await foto(A,'a_pfeil');await A.click('[data-act=buOk]');
  ok(await bis(A,()=>/Ben fängt an/.test($('buT').textContent))&&await bis(B,()=>/Du fängst an/.test($('buT').textContent)),'Ben ist näher dran');await foto(A,'a_ende');await foto(B,'b_ende');
  ok(await bis(A,()=>view==='game'&&G?.online)&&await bis(B,()=>view==='game'&&G?.online),'danach startet das Spiel');
  ok(await A.evaluate(()=>cur().name)==='Ben'&&await B.evaluate(()=>Online.state().mine&&G.o.start===301),'Ben wirft zuerst, Einstellungen stimmen');
  await B.evaluate(()=>{throwDart({n:20,m:3},'tap');next()});ok(await bis(A,()=>Online.state().mine&&G.ps[0].rem===241),'Spiel läuft normal weiter');
  // Abbruch und Auslosen
  await A.evaluate(()=>{Online.leave(true);go('online')});await A.click('[data-act=onCreate]');await bis(A,()=>Online.state().conn==='on');const c2=await A.evaluate(()=>Online.state().code);await B.evaluate(c=>{Online.leave(true);Online.join(c)},c2);await bis(A,()=>Online.state().room?.order?.length===2);
  await A.waitForTimeout(400);await A.click('[data-act=onStart]');await bis(B,()=>view==='bull');await A.click('[data-act=buAb]');ok(await bis(B,()=>view==='online'&&Online.state().room.status==='lobby'),'Abbrechen führt alle in den Warteraum');
  await A.waitForTimeout(300);await A.click('[data-act=onStart]');await bis(B,()=>view==='bull');await cam(A,3,3);await A.click('[data-act=buOk]');await A.click('[data-act=buLos]');ok(await bis(B,()=>view==='game')&&await bis(A,()=>view==='game'),'Auslosen startet sofort')};
const lokal=async()=>{const p=await auf('Maxi',{width:820,height:1180});
  const start=()=>p.evaluate(()=>{SETUP={mode:'x01',start:501,out:2,legs:1,rounds:20,fmt:'single',first:'bull',parts:[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'},{kind:'g',name:'Kim'}]};G=null;go('play')});
  await start();ok(await p.$('[data-k=first][data-v=bull][aria-pressed=true]'),'Auswahl auf der Spielen-Seite');await p.click('[data-act=start]');ok(await bis(p,()=>view==='bull'),'Ausbullen an einer Scheibe');
  ok(/Maxi wirft/.test(await titel(p)),'der Erste wirft');await cam(p,60,80);await p.click('[data-act=buOk]');await cam(p,0,14);await p.click('[data-act=buOk]');ok(/14 mm/.test(await liste(p))&&/Kim wirft/.test(await titel(p)),'der Nächste ist dran, Abstand sichtbar');await foto(p,'l1');await p.click('[data-act=buWeg]');await p.click('[data-act=buOk]');
  ok(await bis(p,()=>/Tom fängt an/.test($('buT').textContent)),'Tom fängt an');await foto(p,'l2');ok(await bis(p,()=>view==='game'),'Spiel startet');ok((await p.evaluate(()=>G.ps.map(q=>q.name).join()))==='Tom,Maxi,Kim','Reihenfolge nach Abstand');ok(await p.evaluate(()=>!('bull'in G.o)),'Spieloptionen sauber');
  await start();await p.evaluate(()=>{SETUP.parts=[SETUP.parts[0],{kind:'bot',bot:5,name:BOTS[5].n}];go('play')});await p.click('[data-act=start]');await p.click('[data-act=buWeg]');ok(/Daneben/.test(await titel(p)),'Scheibe verfehlt');await p.click('[data-act=buOk]');ok(await bis(p,()=>/fängt an/.test($('buT').textContent)),'der Bot wirft mit');
  await p.evaluate(()=>go('play'));await p.waitForTimeout(4600);ok(await p.evaluate(()=>view==='play'&&!Bull.aktiv()),'Verlassen bricht ab');
  // Kamera-Pfeil wird von selbst übernommen
  await p.click('[data-act=start]');await p.evaluate(()=>{window.__z=[];const t0=performance.now(),z=n=>__z.push(Math.round(performance.now()-t0)+' '+n);window.__zz=z;const g=go;go=function(v){z('go '+v+' '+(new Error().stack||'').split('\n').slice(2,5).map(x=>x.trim().split('/').pop()).join('<'));return g.apply(this,arguments)};new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>150)z('block '+Math.round(e.duration))}).observe({type:'longtask'});let v=performance.now();const r=()=>{const j=performance.now();if(j-v>250)z('ohne Bild '+Math.round(j-v));v=j;requestAnimationFrame(r)};requestAnimationFrame(r);const iv=setInterval(()=>{if(Bull.state().b?.w['0']){z('GILT');clearInterval(iv)}},20);window.addEventListener('a3d-ready',()=>z('a3d-ready'));z('start')});
  await cam(p,2,2);await p.evaluate(()=>__zz('pfeil gesetzt '+JSON.stringify(Bull.state().mein)));const g6=await bis(p,()=>Bull.state().b?.w['0'],null,6000);await p.evaluate(g=>__zz('nach 6 s: '+g),g6);const g30=g6||await bis(p,()=>Bull.state().b?.w['0'],null,24000);console.log('MESSUNG',g6,g30,JSON.stringify(await p.evaluate(()=>__z)));ok(g6,'Kamera-Pfeil gilt nach kurzer Zeit von selbst');
  // Mitten in der Wartezeit zeichnet die App neu (Konto geladen, Figuren nachgeladen): der Pfeil gilt trotzdem
  await start();await p.click('[data-act=start]');await cam(p,2,2);await p.waitForTimeout(1000);await p.evaluate(()=>go(view));ok(await bis(p,()=>Bull.state().b.w['0'],null,9000),'Kamera-Pfeil gilt auch, wenn die Seite dazwischen neu gezeichnet wird');
  ok(await p.evaluate(()=>{const g=(w,d=Object.keys(w))=>Bull.werte({order:d,dran:d,w});return g({a:{x:5,y:0},b:{x:0,y:1}}).art==='stechen'&&g({a:{weg:1},b:{weg:1}}).art==='stechen'&&g({a:{x:30,y:0},b:{x:0,y:34.5}}).ids[0]==='a'&&g({a:{x:30,y:0},b:{x:0,y:20},c:{x:21,y:0}}).order.join()==='b,c,a'}),'Regeln: Gleichstand, beide im Bull, beide daneben')};
await Promise.all([online(),lokal()]);ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3));await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.message.slice(0,400));process.exit(1)});
