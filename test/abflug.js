// Prüfstand Abflug: wann eine Szene kommt und wann nicht, wer fliegt, Siegfrage, Berichtigen, Rückgängig, nächster Wurf, Cricket, mehrere Spieler, online dieselbe Szene, Abschalten, Revanche, Vorschau.
// Aufruf: node test/abflug.js http://localhost:8135/ [Ordner für Bilder]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const U=process.argv[2]||'http://localhost:8135/',BILD=process.argv[3];let f=0,n=0;
const ok=(c,t,x='')=>{c?n++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===''?'':': '+JSON.stringify(x)))},eq=(a,b,t)=>ok(JSON.stringify(a)===JSON.stringify(b),t,a);
(async()=>{const br=await pw.chromium.launch(),c=await br.newContext({viewport:{width:393,height:852},serviceWorkers:'block'}),p=await c.newPage(),err=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(/Abflug/.test(m.text()))err.push(m.text())});
await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:true,nah:false,intro:false}))});
await p.goto(U);await p.waitForSelector('#eName');await p.fill('#eName','Maxi');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()&&view==='home'&&window.Abflug);
const E=(f,a)=>p.evaluate(f,a),warte=ms=>p.waitForTimeout(ms),bis=(f,ms=15000)=>p.waitForFunction(f,null,{timeout:ms,polling:50}).then(()=>true,()=>false);
const bild=async t=>{if(BILD)await p.screenshot({path:`${BILD}/${t}.png`})};
await E(()=>{for(const[n,av]of[['Tom',{hair:'locken',skin:4,hc:1}],['Lea',{hair:'dutt',skin:2,hc:2}],['Kim',{hair:'cap',skin:0,hc:0}]]){const q=newProfile(n);q.av={...q.av,...av};P.push(q)}saveP();
  window.L=[];const c=window.cheer;window.__echt=c;window.cheer=(...a)=>{L.push({nach:performance.now()-window.__wurf,cap:a[1],sub:a[2],rw:a[5]?.rw?{art:a[5].rw.art,wer:a[5].rw.andere.map(i=>i.name||a[5].spiel.ps[i].name),kurz:!!a[5].rw.kurz}:null});if(window.__zeig)c(...a)};
  // los(Art, Regeln, Leute): Leute als Namen, + davor heißt Gast, * davor heißt Bot
  window.los=(mode,o,leute,t0)=>{jubelAus();closeModal();startGame(mode,mode==='x01'?{start:501,out:2,legs:1,...o}:{rounds:20,...o},leute.map(n=>n[0]==='+'?{kind:'g',name:n.slice(1)}:n[0]==='*'?{kind:'bot',bot:3,name:n.slice(1)}:{kind:'p',pid:P.find(q=>q.name===n).id,name:n}));clearTimeout(botTimer);if(t0)G.t0=t0;L.length=0;updPlay()};
  // Dasselbe ohne Anzeige: rechnet viele Spiele durch. hin() trägt eine Aufnahme ein, bucht() schließt sie ab
  window.leicht=(mode,o,leute,t0)=>{G=newGame(mode,mode==='x01'?{start:501,out:2,legs:1,...o}:{rounds:20,...o},leute.map(n=>({kind:'p',pid:P.find(q=>q.name===n).id,name:n})));MODES[mode].init(G);G.t0=t0;HIST=[];sel=null};
  window.hin=(...d)=>{G.turn=d.map(([n,m])=>({n,m,src:'tap'}));return Abflug.plan(judge())};
  window.bucht=()=>{const j=judge(),g=G,v=g.visits.length;g.turn.slice(0,j.used).forEach(d=>g.log.push({p:g.cur,n:d.n,m:d.m,src:d.src,leg:g.leg}));MODES[g.mode].apply(g,cur(),j);g.turn=[];if(g.visits.length>v)g.visits[v].u=j.used};
  window.rest=(...r)=>{r.forEach((v,i)=>G.ps[i].rem=v);updPlay()};
  window.wurf=(...d)=>{window.__wurf=performance.now();for(const[n,m,conf]of d)throwDart({n,m,...(conf?{conf,x:0,y:0}:{})},conf?'cam':'tap')};
  window.eng=(leute,r,o={},vor)=>{localStorage.removeItem('180.abflug');los('x01',o,leute);vor?.();rest(...r);const j=MODES.x01.run(G,cur(),[{n:20,m:2}]);G.turn=[{n:20,m:2}];const e=Abflug.plan(judge());G.turn=[];return e?e.andere.map(i=>G.ps[i].name).join():null}});

console.log('1) Enges Spielende');
eq(await E(()=>eng(['Maxi','Tom'],[40,32])),'Tom','Der andere stand auf einem Finish');
eq(await E(()=>eng(['Maxi','Tom'],[40,300])),null,'Der andere war weit weg: gewohnter Jubel');
eq(await E(()=>eng(['Maxi','Tom'],[40,169])),null,'169 lässt sich nicht auswerfen: gewohnter Jubel');
eq(await E(()=>eng(['Maxi','Tom'],[40,300],{legs:3},()=>{G.ps[0].legs=2;G.ps[1].legs=2})),'Tom','Entscheidungsleg zählt immer als eng');
eq(await E(()=>eng(['Maxi','Tom'],[40,300],{legs:3},()=>{G.ps[0].legs=2})),null,'3:0 mit Abstand ist nicht eng');
eq(await E(()=>eng(['Maxi','Tom'],[40,32],{legs:3})),null,'Nur ein Leg gewonnen: keine Szene');
eq(await E(()=>[eng(['Maxi','+Gast'],[40,32]),eng(['Maxi','*Bot'],[40,32]),eng(['+Gast','Tom'],[40,32])]),[null,null,null],'Nicht gegen Gäste und Bots');
eq(await E(()=>eng(['Maxi','Tom','Lea','Kim'],[40,300,32,80])),'Lea,Kim,Tom','Zu viert fliegen drei, der kleinste Rest zuerst');
eq(await E(()=>eng(['Maxi','+Gast','*Bot','Tom'],[40,32,32,50])),'Tom','In gemischter Runde fliegt nur das echte Konto');
eq(await E(()=>eng(['Maxi','Tom','Lea'],[40,300,301])),null,'Zu dritt niemand auf einem Finish: gewohnter Jubel');
eq(await E(()=>{los('x01',{},['Maxi','Tom']);rest(170,32);G.turn=[{n:20,m:3},{n:20,m:3},{n:25,m:2}];const r=Abflug.plan(judge());G.turn=[];return r}),null,'170 behält die Angel-Szene');
eq(await E(()=>{const s=[];for(const wer of['Maxi','Tom']){const q=P.find(x=>x.name===wer);q.av={...q.av,ab:0};s.push(eng(['Maxi','Tom'],[40,32]));delete q.av.ab}SET.abflug=false;s.push(eng(['Maxi','Tom'],[40,32]));delete SET.abflug;s.push(eng(['Maxi','Tom'],[40,32]));return s}),[null,null,null,'Tom'],'Macht einer nicht mit oder ist es aus: gewohnter Jubel');

console.log('2) Mitten im Spiel');
// Ganze Spiele durchrechnen: jede Aufnahme mit derselben Summe, ohne Bild
const viele=await E(()=>{const r={};for(const[summe,d]of[[180,[[20,3],[20,3],[20,3]]],[140,[[20,3],[20,3],[20,1]]],[100,[[20,3],[20,1],[20,1]]]]){let erste=0,max=0,neben=0,anders=0,doppelt=0;
  for(let k=0;k<200;k++){leicht('x01',{start:1001,legs:9},['Maxi','Tom'],1e12+k*7919);const s=[];for(let i=0;i<10&&cur().rem>=summe+2;i++){const a=hin(...d);if(a){if(!i)erste++;s.push([i,a.art])}bucht();if(a&&JSON.stringify(Abflug.verlauf(G).raus.at(-1))!==JSON.stringify(a))anders++}
    max=Math.max(max,s.length);for(let i=1;i<s.length;i++){if(s[i][0]-s[i-1][0]<2)neben++;if(s[i][1]===s[i-1][1])doppelt++}}r[summe]={erste:erste/200,max,neben,anders,doppelt}}return r});
ok(viele[180].erste>.4&&viele[180].erste<.6,'180 etwa jedes zweite Mal',viele[180]);ok(viele[140].erste>.17&&viele[140].erste<.33,'140 etwa jedes vierte Mal',viele[140]);ok(viele[100].max===0,'100 bleibt beim gewohnten Jubel');
ok(viele[180].max===2&&viele[140].max<=2,'Höchstens zweimal je Spiel');ok(!viele[180].neben&&!viele[140].neben,'Nie zwei Aufnahmen hintereinander');ok(!viele[180].doppelt,'Nie dieselbe Art zweimal hintereinander');ok(!viele[180].anders&&!viele[140].anders,'Nach dem Buchen steht fest, was gezeigt wurde');
const ziel=await E(()=>{const s=new Set(),z=[],T3=[[20,3],[20,3],[20,3]];for(let k=0;k<60;k++){leicht('x01',{start:1001},['Maxi','Tom','Lea'],2e12+k);G.ps[1].rem=400;G.ps[2].rem=300;const a=hin(...T3);if(a)s.add(G.ps[a.andere[0]].name);
  // Wer vorne liegt, wechselt nicht, trotzdem trifft es beim zweiten Mal den anderen
  leicht('x01',{start:1001},['Maxi','Tom','Lea'],3e12+k);const w=[];for(let i=0;i<12;i++){if(!G.cur&&cur().rem<182)break;const a=G.cur?hin([1,1],[1,1],[1,1]):hin(...T3);if(a)w.push(a.andere[0]);bucht()}if(w.length===2)z.push(w[0]!==w[1])}return{s:[...s],z:z.length>0&&z.every(Boolean)}});
eq(ziel,{s:['Lea'],z:true},'Es fliegt, wer vorne liegt, beim nächsten Mal ein anderer');
const leg=await E(()=>{let n=0,m=0;for(let k=0;k<200;k++){leicht('x01',{legs:3},['Maxi','Tom'],4e12+k);G.ps[0].rem=121;if(hin([20,3],[11,3],[14,2]))n++;G.ps[0].rem=80;if(hin([20,3],[10,2]))m++}return[n/200,m]});ok(leg[0]>.35&&leg[0]<.65&&leg[1]===0,'Hohes Finish zum Leg etwa jedes zweite Mal, kleines nie',leg);

console.log('3) Cricket');
const cr=await E(()=>{const auf=(i,z)=>CR.forEach((n,k)=>G.ps[i].mk[n]=k<z?0:3),s=[];
  for(const z of[2,3]){los('cricket',{},['Maxi','Tom']);auf(0,0);G.ps[0].mk[20]=0;auf(1,z);updPlay();wurf([20,3]);const a=Abflug.plan(judge());s.push(a?G.ps[a.andere[0]].name:null)}
  let n=0,k7=0;for(let k=0;k<200;k++){leicht('cricket',{},['Maxi','Tom'],5e12+k);if(hin([20,3],[19,3],[18,3]))n++;if(hin([20,3],[19,3],[2,1]))k7++}
  los('cricket',{},['Maxi']);const solo=Abflug.plan({done:true,marks:9,sum:9});return{s,n:n/200,k7,solo}});
eq(cr.s,['Tom',null],'Enges Ende: höchstens noch zwei Felder offen');ok(cr.n>.15&&cr.n<.36&&!cr.k7,'Ab sieben Treffern etwa jedes vierte Mal',cr);eq(cr.solo,null,'Allein kommt nichts');
await E(()=>{los('cricket',{rounds:1},['Maxi','Tom']);G.ps.forEach(q=>CR.forEach(n=>q.mk[n]=3));G.ps[1].mk[15]=1;G.ps[0].mk[20]=0;G.ps[0].sc=5;updPlay();wurf([2,1],[2,1],[2,1]);next();L.length=0;wurf([2,1],[2,1],[2,1]);next()});
ok(await E(()=>G.over===0&&L.length===1&&L[0].cap==='Sieg'&&L[0].rw?.wer[0]==='Tom'),'Sieg nach der letzten Runde: Szene nach dem Buchen',await E(()=>[G.over,L]));

console.log('4) Sieg, Siegfrage, Berichtigen, Fehler');
await warte(1200);await E(()=>{los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2])});await bis(()=>L.length>0);await warte(900);eq(await E(()=>L.map(x=>[x.cap,x.rw?.wer.join(),x.rw?.kurz])),[['Sieg','Tom',false]],'Sicherer Sieg: Szene statt Jubel, nur einmal');const nach=await E(()=>Math.round(L[0]?.nach));ok(nach<5000,'Sie kommt gleich nach dem Wurf',nach);
await E(()=>next());await warte(200);eq(await E(()=>L.length),1,'Buchen startet sie nicht noch einmal');ok(await E(()=>JSON.stringify(store.get('abflug',{})).includes(P.find(q=>q.name==='Tom').id)),'Gemerkt für die Revanche');
const nur=()=>E(()=>L.map(x=>[x.cap,!!x.rw]));
await warte(1200);await E(()=>{localStorage.removeItem('180.abflug');los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2,.5])});await bis(()=>L.length>0);await warte(900);eq([await nur(),await E(()=>[SiegFrage.eigen(),G.over])],[[['Sieg',false]],[true,null]],'Unsicherer Sieg: sofort der gewohnte Jubel, kein Abflug');const nach2=await E(()=>Math.round(L[0]?.nach));ok(nach2<5000,'Auch er kommt gleich nach dem Wurf',nach2);
await E(()=>next());ok(await bis(()=>G.over===0,12000),'Ohne Widerspruch wird gebucht');await warte(900);eq([await nur(),await E(()=>JSON.stringify(store.get('abflug',{})).includes('"a"'))],[[['Sieg',false]],false],'Danach kommt keine Szene nach und keine ist gemerkt');
await warte(1200);await E(()=>{los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2,.5]);sel=0;updPlay();ACT.okDart()});await warte(1100);eq([(await nur()).filter(x=>x[1]).length,await E(()=>G.over)],[0,null],'„Stimmt“ angetippt: auch dann kein Abflug');
await warte(1200);await E(()=>{localStorage.removeItem('180.abflug');los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2,.5])});await warte(600);await E(()=>{sel=0;updPlay();throwDart({n:20,m:1},'tap')});await warte(1100);eq([(await nur()).filter(x=>x[1]).length,await E(()=>[G.over,G.turn.length,store.get('abflug',null)])],[0,[null,1,null]],'Verlesen und berichtigt: keine Szene, nichts gemerkt');
// Künstlicher Fehler bei der Auswahl: Das Spiel läuft weiter, gebucht wird immer
await warte(1200);const kaputt=await E(()=>{const _k=RAUSWURF.kann,_a=RAUSWURF.ARTEN.filter,_w=console.warn,r=[];let n=0;console.warn=()=>n++;const boese=()=>{throw Error('künstlich')};RAUSWURF.kann=boese;RAUSWURF.ARTEN.filter=boese;
  try{for(const[mode,vor]of[['x01',()=>{rest(40,32);wurf([20,2])}],['cricket',()=>{CR.forEach(z=>{G.ps[0].mk[z]=3;G.ps[1].mk[z]=3});G.ps[0].mk[20]=0;G.ps[1].mk[15]=1;updPlay();wurf([20,3])}],['x01',()=>{wurf([20,3],[20,3],[20,3])}],['cricket',()=>{G.o.rounds=1;G.ps.forEach(q=>CR.forEach(z=>q.mk[z]=3));G.ps[1].mk[15]=1;G.ps[0].mk[20]=0;G.ps[0].sc=5;updPlay();wurf([2,1],[2,1],[2,1]);next();wurf([2,1],[2,1],[2,1])}]]){
    los(mode,{},['Maxi','Tom']);let e='';try{vor();next()}catch(x){e=x.message}r.push([e,G.over,G.visits.length])}}finally{RAUSWURF.kann=_k;delete RAUSWURF.ARTEN.filter;console.warn=_w}return{r,n:n>0}});
eq(kaputt,{r:[['',0,1],['',0,1],['',null,1],['',0,2]],n:true},'Fehler bei der Auswahl: Sieg und Aufnahme werden trotzdem gebucht');
await warte(1200);await E(()=>{window.__d=RAUSWURF.dauer;window.__w=console.warn;console.warn=()=>{};RAUSWURF.dauer=()=>{throw Error('künstlich')};window.__zeig=true;los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2])});ok(await bis(()=>!!document.querySelector('#cheer:not(.rw)'),4000),'Fehler beim Start der Szene: gewohnter Jubel');await E(()=>{RAUSWURF.dauer=__d;console.warn=__w;window.__zeig=false;jubelAus()});

console.log('5) Revanche und Wechsel');
const rev=await E(()=>{localStorage.removeItem('180.abflug');const alle=RAUSWURF.ARTEN,spiel=(t0,sieger)=>{los('x01',{},['Maxi','Tom'],t0);if(sieger){wurf([1,1],[1,1],[1,1]);next()}rest(...(sieger?[32,40]:[40,32]));wurf([20,2]);const e=Abflug.plan(judge());next();return e.art};
  let gut=0,wechsel=0;for(let k=0;k<4;k++){localStorage.removeItem('180.abflug');const a=spiel(6e12+k,0),b=spiel(7e12+k,1);if(a===b)gut++;const c=spiel(8e12+k,1);if(c!==b)wechsel++}
  return{gut,wechsel}});
eq(rev,{gut:4,wechsel:4},'Revanche mit der eigenen Szene, sonst nie zweimal dieselbe');

console.log('6) Online sehen beide dasselbe');
const on=await E(()=>{const M=P.find(q=>q.name==='Maxi'),T=P.find(q=>q.name==='Tom'),_l=OnBild.look;OnBild.look=pt=>pt.kind==='net'?{av:{skin:1,...(window.__aus?{ab:0}:{})},eq:{}}:null;let gleich=0,da=0;
  for(let k=0;k<80;k++){const s=[0,1].map(ich=>{leicht('x01',{start:1001},['Maxi','Tom'],1e12+ich*5000);const g=G;g.online={gid:'spiel'+k,seats:['a','b'],me:ich?'b':'a',out:[]};g.ps[1-ich]={...g.ps[1-ich],kind:'net',pid:undefined};const l=[];for(let i=0;i<8;i++){g.turn=[1,2,3].map(()=>({n:20,m:3}));const a=Abflug.plan(judge());l.push(a);if(a)da++;bucht();if(cur().rem<182)break}return JSON.stringify(l)});if(s[0]===s[1])gleich++}
  los('x01',{},['Maxi','Tom']);G.ps[1]={...G.ps[1],kind:'net'};rest(40,32);G.turn=[{n:20,m:2}];const mit=!!Abflug.plan(judge());window.__aus=1;const ohne=!!Abflug.plan(judge());delete window.__aus;G.turn=[];OnBild.look=_l;return{gleich,da:da>40,mit,ohne}});
eq(on,{gleich:80,da:true,mit:true,ohne:false},'Gleiche Szenen auf beiden Handys, wer nicht mitmacht, bleibt auch dort außen vor');
eq(await E(()=>[cleanAv({ab:0}).ab,'ab'in cleanAv({ab:1}),'ab'in cleanAv({ab:'0'}),Trikot.zusammen({ab:0},{skin:1}).ab,'ab'in Trikot.zusammen({skin:1},{ab:0},true)]),[0,false,false,0,false],'Der Schalter reist mit der Figur und wird geprüft');

console.log('7) Echt auf der Bühne');
await warte(1200);   // Nach „Rückgängig“ ist der Jubel kurz gesperrt (js/nah.js)
await E(()=>{Object.defineProperty(RAUSWURF,'grenze',{value:3,writable:true});window.__zeig=1;los('x01',{legs:3},['Maxi','Tom']);let k=1e13;do leicht('x01',{legs:3},['Maxi','Tom'],++k);while(!hin([20,3],[20,3],[20,3]));los('x01',{legs:3},['Maxi','Tom'],k);
  // Gefragt und weitergeworfen in dem Moment, in dem die Szene steht, in der Seite selbst: Steht ein langsamer Rechner sekundenlang, ist sie sonst schon vorbei, bevor der Test hinsieht
  window.__sz=new Promise(r=>{const o=new MutationObserver(()=>{const d=document.querySelector('#cheer.rw');if(!d?.querySelector('canvas'))return;o.disconnect();clearTimeout(u);const frei=getComputedStyle(d).pointerEvents==='none'&&!d.querySelector('.mit');next();const c=G.cur;throwDart({n:5,m:1},'cam');r({frei,danach:[c,G.turn.length,$('cheer')===d]})}),u=setTimeout(()=>{o.disconnect();r(null)},9000);o.observe(document.body,{childList:true,subtree:true})});wurf([20,3],[20,3],[20,3])});
const sz=await E(()=>__sz);ok(sz,'180: kurze Szene steht');ok(sz?.frei,'Sie nimmt keinen Tipp weg');
eq(sz?.danach,[1,1,true],'Der nächste Wurf zählt sofort, die Szene läuft dabei weiter');await E(()=>undo());ok(!await E(()=>$('cheer')),'Rückgängig beendet sie');await warte(1100);
await E(()=>{los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2])});ok(await bis(()=>!!document.querySelector('#cheer.rw.big canvas'),6000),'Enges Ende: lange Szene steht');
await E(()=>{sel=0;throwDart({n:5,m:1},'tap')});ok(!await E(()=>$('cheer')||jubelKommt()),'Berichtigen beendet sie sauber');
await E(()=>{los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2])});await bis(()=>!!document.querySelector('#cheer.rw.big canvas'),6000);await p.mouse.click(190,400);ok(await E(()=>{const d=$('cheer');return!d||d.style.opacity==='0'}),'Antippen beendet sofort');await bis(()=>!$('cheer'));
await E(()=>next());ok(await bis(()=>view==='summary'),'Danach das Ergebnis');
eq(await E(()=>{const s=[];for(const art of RAUSWURF.ARTEN)for(const kurz of[0,2.2]){los('x01',{},['Maxi','Tom']);wurf([20,1]);rauswurf(G.ps[0],[G.ps[1]],'Sieg','Maxi',art,kurz,3);if(!$('cheer'))s.push([art,'fehlt']);sel=0;throwDart({n:5,m:1},'tap');if($('cheer')||G.turn[0].n!==5)s.push([art,kurz])}return s}),[],'Berichtigen beendet jede Art, kurz und lang');
/* Viele Durchläufe: keine neuen 3D-Flächen, kein Speicher */
const cdp=await c.newCDPSession(p),mb=async()=>{for(let i=0;i<3;i++)await cdp.send('HeapProfiler.collectGarbage');return(await cdp.send('Runtime.getHeapUsage')).usedSize/1048576};
await E(()=>{window.__gl=0;const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){if(!this.__k&&/webgl/.test(t)){this.__k=1;window.__gl++}return g.apply(this,arguments)};los('x01',{},['Maxi','Tom','Lea','Kim'])});
const lauf=k=>E(async k=>{for(let i=0;i<k;i++){rauswurf(G.ps[0],G.ps.slice(1),'Sieg','Maxi',RAUSWURF.ARTEN[i%RAUSWURF.ARTEN.length],i%2?2.2:0,3);await new Promise(r=>setTimeout(r,300));jubelAus();await new Promise(r=>setTimeout(r,30))}},k);
await lauf(12);const m1=await mb(),g1=await E(()=>__gl);await lauf(16);const m2=await mb(),g2=await E(()=>__gl);ok(m2-m1<5,`Speicher nach 16 Szenen zu viert: ${m1.toFixed(1)} auf ${m2.toFixed(1)} MB`);ok(g2-g1<=1&&!await p.$('#cheer'),`Keine neuen 3D-Flächen: ${g1}, dann ${g2}`);
/* Jede Art, jede Fassung, ein bis drei andere: keine ungültigen Zahlen, nichts bleibt liegen */
eq(await E(()=>{const s=[];for(const art of RAUSWURF.ARTEN)for(const kurz of[0,2.2])for(const n of[1,3])for(const ruhig of[false,true]){const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,.8,.1,99),r=A3D.build(me().av,me().eq),an=Array.from({length:n},(_,i)=>A3D.build(P[1+i].av,P[1+i].eq));for(const q of[r,...an])sc.add(q.root);const k=sc.children.length,z=ZAHLEN.start(r,sc,cam,{art:'rw_'+art,kurz,ruhig,andere:an,jubel_(){},ende_(){}});
  for(let t=0;t<z.T;t+=.05){z.vor(t);for(const q of[r,...an])q.sync();z.nach(t);z.bild(393,852,t);sc.updateMatrixWorld(true);cam.updateMatrixWorld();let schlecht=!cam.matrixWorld.elements.every(Number.isFinite);sc.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))schlecht=true});if(schlecht){s.push([art,kurz,n,t]);break}}
  if(z.T>4.55||kurz&&z.T>2.21)s.push([art,'zu lang',z.T]);for(const q of an)if(q.weg)s.push([art,kurz,n,'schaut am Ende nicht herein']);z.ende();if(sc.children.length!==k)s.push([art,'Reste'])}return s}),[],'Alle Arten rechnen sauber, enden rechtzeitig, am Ende schauen alle wieder herein');

console.log('8) Einstellungen und Vorschau');
await E(()=>{window.__zeig=1;G=null;go('home');settingsModal()});ok(await p.locator('#modal [data-act=abflug]').count()===1,'Eintrag in den Einstellungen');await E(()=>ACT.abflug());await warte(300);await bild('abflug');
ok(await E(()=>/Nur Spaß, das Spiel geht normal weiter/.test($('modal').textContent)&&document.querySelectorAll('.ab-wahl button').length===RAUSWURF.ARTEN.length),'Hinweis und alle Arten zum Ansehen');
await p.click('[data-act=abflugMit]');eq(await E(()=>[me().av.ab,store.get('profiles',P).find?.(q=>q.name==='Maxi')?.av?.ab??me().av.ab]),[0,0],'Meine Figur macht nicht mit');await p.click('[data-act=abflugMit]');ok(await E(()=>!('ab'in me().av)),'Wieder dabei');
await p.click('[data-act=abflugAn]');ok(await E(()=>SET.abflug===false),'Abschalten');await p.click('.ab-wahl button');ok(await bis(()=>!!document.querySelector('#cheer.rw canvas'),6000),'Vorschau geht trotzdem');await E(()=>jubelAus());await p.click('[data-act=abflugAn]');ok(await E(()=>SET.abflug===true),'Wieder an');
await E(()=>{closeModal();shopCat='cel';go('shop')});ok(await p.locator('.ab-tafel').count()===1,'Knopf bei den Jubel-Anlässen');await warte(400);await bild('laden');

console.log('9) Langsames Gerät und weniger Bewegung');
const wenig=await E(async()=>{los('x01',{},['Maxi','Tom','Lea','Kim']);const s=[],m=A3D.mount;A3D.mount=(c,o)=>{s.push([o.szene.andere?.length??o.andere.length,!!o.szene.ruhig]);return{stop(){}}};for(const g of[3,2,1,0]){RAUSWURF.grenze=g;rauswurf(G.ps[0],G.ps.slice(1),'Sieg','Maxi','tritt',0,3);jubelAus()}A3D.mount=m;RAUSWURF.grenze=3;return s});
eq(wenig,[[3,false],[2,false],[1,false],[1,true]],'Ruckelt es: weniger Figuren, zuletzt ein ruhiges Bild');
// Wie viele verschiedene Bilder zeichnet die Bühne? Gezählt wird im Browser gleich nach dem Zeichnen, damit es nicht davon abhängt, wie lange ein Foto dauert
await E(()=>{window.__bilder=new Set();const t=document.createElement('canvas');t.width=60;t.height=130;const x=t.getContext('2d',{willReadFrequently:true});let da=false;for(const K of[window.WebGLRenderingContext,window.WebGL2RenderingContext])for(const n of['drawElements','drawArrays']){const _d=K.prototype[n];K.prototype[n]=function(...a){const c=this.canvas;if(!da&&c.closest?.('#cheer')){da=true;queueMicrotask(()=>{da=false;x.clearRect(0,0,60,130);x.drawImage(c,0,0,60,130);const d=x.getImageData(0,0,60,130).data;let h=0,voll=0;for(let i=0;i<d.length;i++){h=(h*31+d[i])|0;voll|=d[i]}if(voll)__bilder.add(h)})}return _d.apply(this,a)}}});
// Dazu in jedem Takt: läuft etwas in der Szene, fällt Konfetti, steht der Titel?
const bilder=async()=>{await E(()=>{jubelAus();los('x01',{},['Maxi','Tom']);__bilder.clear();const m=window.__m={lauf:0,konf:0,titel:false};rauswurf(G.ps[0],[G.ps[1]],'Sieg','Maxi',RAUSWURF.ARTEN[0],0,3);
  const c=$('fx'),takt=()=>{const d=document.querySelector('#cheer');if(!d)return;if(d.querySelector('.cap'))m.titel=true;m.lauf+=d.getAnimations({subtree:true}).filter(a=>a.playState==='running').length;if(c.width&&c.height&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean))m.konf++;requestAnimationFrame(takt)};takt()});
  const zu=await bis(()=>!document.querySelector('#cheer'),25000);return E(zu=>({n:__bilder.size,...__m,zu}),zu)};
// Erst muss altes Konfetti von vorher weg sein. Neues darf bei weniger Bewegung nicht kommen
await p.emulateMedia({reducedMotion:'reduce'});await E(()=>jubelAus());ok(await bis(()=>{const c=$('fx');return!c.width||!c.height||!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)}),'Altes Konfetti ist weg');
eq(await bilder(),{n:1,lauf:0,konf:0,titel:true,zu:true},'Weniger Bewegung: ein einziges Bild, nichts läuft, kein Konfetti');await p.emulateMedia({reducedMotion:'no-preference'});await E(()=>jubelAus());const viel=await bilder();ok(viel.n>2&&viel.lauf>0&&viel.titel&&viel.zu,'Sonst bewegt sich die Szene',viel);await E(()=>jubelAus());
// Sehr langsames Gerät: Der Sieg wird immer gefeiert, genau einmal, und lässt sich buchen
const lahm=[];await cdp.send('Emulation.setCPUThrottlingRate',{rate:16});
for(const[conf,szene]of[[0,true],[.5,false]]){await warte(1200);await E(conf=>{localStorage.removeItem('180.abflug');los('x01',{},['Maxi','Tom']);rest(40,32);wurf([20,2,conf])},conf);await bis(()=>L.length>0);await warte(1500);const l=await nur();await E(()=>next());lahm.push(JSON.stringify(l)===JSON.stringify([['Sieg',szene]])&&await bis(()=>G.over===0))}
await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});eq(lahm,[true,true],'Sechzehnmal langsamer: jeder Sieg wird genau einmal gefeiert und gebucht');
eq(err,[],'Keine Fehler');await br.close();console.log(`\n${n} ok, ${f} Fehler`);process.exit(f?1:0)})();
