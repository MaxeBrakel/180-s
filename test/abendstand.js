// Der Abend: ganzer Abend mit vier Leuten, Neuladen, doppelt gewertete Spiele, kaputter und voller Speicher, Uhrzeit, Bots, Turnier, Online.
// Aufruf: node test/abendstand.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/';let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const hilfen=()=>{SET.intro=false;window.ICH={kind:'p',pid:me().id,name:me().name};window.g=n=>({kind:'g',name:n});window.b=()=>({kind:'bot',bot:1,name:'Bot Rudi'});
  window.zug=l=>{for(const[n,m]of l)throwDart({n,m},G.ps[G.cur].kind==='bot'?'bot':'tap');next()};
  // Ein ganzes Spiel über die echten Wege der App: Sieger s wirft seine Aufnahmen, alle anderen dreimal die 1
  window.spiele=(ps,s,wuerfe=[[[20,3],[1,1],[20,2]]],o={})=>{startGame('x01',{start:101,out:1,legs:1,...o.o},ps,o.tag);if(o.vor)o.vor(G);let k=0,n=0;while(G.over===null&&n++<99)zug(G.cur===s?wuerfe[Math.min(k++,wuerfe.length-1)]:(o.rest||[[1,1],[1,1],[1,1]]));return G.t0};
  window.A=()=>Abend.lies();window.St=()=>Abend.stand(A()).map(x=>x.n+' '+x.siege).join(', ')};
(async()=>{const br=await chromium.launch(),c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));await c.route(/supabase/,r=>r.abort());
await p.addInitScript(()=>localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1,pfeil:1,zahlen:1,vorgabe:1})));
const E=(fn,a)=>p.evaluate(fn,a),lade=async()=>{await p.reload();await p.waitForFunction(()=>window.Abend&&me());await E(hilfen)},erg=async()=>{await p.waitForFunction(()=>view==='summary');await p.waitForTimeout(400)};
await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()?.name==='Lena');await E(hilfen);

console.log('Ein Abend mit vier Leuten');
await E(()=>{window.V=[ICH,g('Tom'),g('Mia'),g('Jonas')];spiele(V,0)});await erg();
ok(!await p.$('.ab')&&await E(()=>A().s.length)===1,'nach dem ersten Spiel steht noch nichts da, gezählt ist es');
await E(()=>spiele([ICH,g('Tom'),g('Mia'),g('Jonas')],1,[[[20,3],[1,1],[20,1]],[[20,1]]]));await erg();
ok(/Heute: Lena 1, Tom 1, Mia 0, \+1/.test(await p.textContent('.ab-z')),'ab dem zweiten Spiel: '+await p.textContent('.ab-z'));
ok(await E(()=>{const h=document.querySelector('.hero').getBoundingClientRect(),a=document.querySelector('.ab').getBoundingClientRect();return a.top>=h.bottom&&a.height<60}),'Zeile steht ruhig unter der Siegerkarte');
const offen=()=>E(()=>document.querySelector('.ab-z')?.getAttribute('aria-expanded')==='true'&&!!document.querySelector('.ab-e')?.checkVisibility());
await p.click('.ab-z');await p.waitForTimeout(700);const y0=await E(()=>scrollY);await E(()=>go('summary'));ok(await offen()&&/Heute: 2 Spiele/.test(await p.textContent('.ab-z')),'neu gezeichnetes Ergebnis: aufgeklappt bleibt aufgeklappt');ok(await E(()=>scrollY)===y0,'und die Seite springt nicht');
if(await offen())await p.click('.ab-z');await E(()=>go('summary'));ok(!await offen(),'zugeklappt bleibt zugeklappt');await p.click('.ab-z');
await p.click('[data-act=again]');ok(await E(()=>view)==='game','Revanche startet wie immer');
await E(()=>{while(G.over===null)zug(G.ps[G.cur].name==='Lena'?[[20,3],[1,1],[20,2]]:[[1,1],[1,1],[1,1]])});await erg();ok(await E(()=>St())==='Lena 2, Tom 1, Mia 0, Jonas 0','Revanche zählt mit, gedrehte Reihenfolge stört nicht');ok(!await offen(),'nach dem neuen Spiel ist die Zeile wieder zu');
await lade();ok(await E(()=>St())==='Lena 2, Tom 1, Mia 0, Jonas 0','Neuladen: Stand ist noch da');
await E(()=>{startGame('x01',{start:101,out:1,legs:1},[ICH,g('Tom'),g('Mia'),g('Jonas')]);zug([[20,1],[20,1],[1,1]])});await lade();
ok(await E(()=>!!G&&G.over===null),'Neuladen mitten im Spiel: Spiel läuft weiter');
await E(()=>{if(view!=='game')go('game');while(G.over===null)zug(G.ps[G.cur].name==='Mia'?[[20,3],[1,1],[20,2]]:[[1,1],[1,1],[1,1]])});await erg();
ok(await E(()=>A().s.length)===4&&await E(()=>St())==='Lena 2, Tom 1, Mia 1, Jonas 0','viertes Spiel zählt genau einmal');
await E(()=>{startGame('x01',{start:101,out:1,legs:1},[ICH,g('Tom'),g('Mia'),g('Jonas')]);zug([[20,1],[20,1],[1,1]]);undo();throwDart({n:5,m:1},'tap');undo();next();while(G.over===null)zug(G.cur===0?[[20,1],[1,1],[1,1]]:G.cur===1?[[20,3],[1,1],[20,2]]:[[1,1],[1,1],[1,1]])});await erg();
ok(await E(()=>A().s.length)===5&&await E(()=>St())==='Lena 2, Tom 2, Mia 1, Jonas 0','mit Rückgängig und Korrektur: einmal gezählt');
await E(()=>{undo();finishGame()});ok(await E(()=>A().s.length)===5,'Rückgängig nach dem Ende und doppeltes Werten ändern nichts');
await E(()=>{const k=JSON.parse(JSON.stringify(G));Abend.eintragen(k);Abend.eintragen(k)});ok(await E(()=>A().s.length)===5,'gleicher Spielbeginn ersetzt den Eintrag');
await E(()=>{startGame('cricket',{rounds:3},[ICH,g('Tom'),g('Mia'),g('Jonas')]);let n=0;while(G.over===null&&n++<40)zug(G.cur===3?[[20,3],[19,3],[18,3]]:[[1,1],[1,1],[20,1]])});await erg();
ok(await E(()=>St())==='Lena 2, Tom 2, Mia 1, Jonas 1','Cricket zählt: '+await E(()=>St()));
await E(()=>spiele([ICH,g('Tom'),g('Mia'),g('Jonas')],0,[[[20,1],[20,1],[20,1]],[[20,1],[1,1],[20,1]]]));await erg();
ok(await E(()=>A().s.length)===7&&await E(()=>St())==='Lena 3, Tom 2, Mia 1, Jonas 1','sieben Spiele');

console.log('Siegerehrung');
await p.click('.ab-z');ok(await p.isVisible('.ab-e')&&(await p.$$('#abAuf p')).length===4,'Antippen zeigt alle vier und „Abend beenden“');
await p.waitForTimeout(700);ok(await E(()=>{const r=document.querySelector('.ab-e').getBoundingClientRect(),l=document.querySelector('.sp-los').getBoundingClientRect();return r.height>=44&&r.bottom<=l.top}),'„Abend beenden“ liegt frei über der Leiste');
await E(()=>{document.querySelector('.ab-e').click();document.querySelector('[data-act=abendFertig]').click();document.querySelector('[data-act=abendWeiter]').click()});ok(await E(()=>view==='abend'&&A()?.s.length===7),'schneller zweiter Tipp nach „Abend beenden“ löscht nichts');await p.waitForTimeout(800);
ok(await p.textContent('.eh h1')==='Lena gewinnt den Abend'&&/7 Spiele/.test(await p.textContent('.eh header p')),'Überschrift und Zahl der Spiele');
const T=await E(()=>[...document.querySelectorAll('.eh li')].map(l=>[l.querySelector('b'),l.querySelector('small'),l.querySelector('strong')].map(e=>e.textContent).join(': ')));console.log('       '+T.join(' | '));
ok(T[0]==='Lena: Meiste Siege: 3 von 7'&&new Set(T.map(t=>t.split(': ')[1])).size>=3,'jeder hat einen Titel');
await p.reload();await p.waitForFunction(()=>window.Abend&&me());await p.waitForTimeout(500);await E(hilfen);ok(await E(()=>view)==='abend','Neuladen auf der Siegerehrung bleibt dort');
await p.click('[data-act=abendWeiter]');ok(await E(()=>A().s.length)===7,'Weiterspielen behält den Stand');
await E(()=>spiele([ICH,g('Tom')],1));await erg();ok(await E(()=>A().s.length)===8,'danach geht der Abend weiter');
await p.click('.ab-z');await p.click('.ab-e');await p.waitForTimeout(300);await p.goBack();await p.waitForTimeout(400);ok(await E(()=>view)==='summary','Zurück führt zum Ergebnis');
await E(()=>go('abend'));await p.waitForTimeout(800);const vor=await E(()=>localStorage.getItem('180.abend')),X='#toast [data-act=abendZurueck]',fertig=async()=>{await E(()=>go('abend'));await p.waitForTimeout(800);await p.click('[data-act=abendFertig]')};
await E(()=>{go('abend');document.querySelector('[data-act=abendFertig]').click()});ok(await E(()=>view==='home'&&!A()&&localStorage.getItem('180.abend')===null),'Fertig beendet den Abend beim ersten Tipp, auch wenn die Seite gerade neu gezeichnet wurde');
const x=await p.$(X);ok(!!x&&/Abend beendet\s*Rückgängig/.test(await p.textContent('#toast')),'auf der Startseite steht „Abend beendet“ mit „Rückgängig“');if(!x)throw Error('kein Rückgängig');
await p.waitForTimeout(100);await E(()=>ACT.abendZurueck());ok(await E(()=>view==='home'&&!A()),'zweiter Tipp eines Doppeltipps holt nichts zurück');
await p.waitForTimeout(600);
// Die Meldung wächst beim Erscheinen 0,38 s lang von 90 auf 100 %, der Knopf darin von 39,6 auf 44. Auf einem langsamen Rechner fiel die Messung hinein: erst messen, wenn sie steht
await x.evaluate(e=>Promise.all(e.parentNode.getAnimations().map(a=>a.finished)));ok((await x.boundingBox()).height>=44,'„Rückgängig“ ist groß genug');await p.click(X);ok(await E(()=>view)==='abend'&&await E(()=>localStorage.getItem('180.abend'))===vor&&!await p.$(X),'Rückgängig holt den Abend genau so zurück');
await fertig();await p.reload();await p.waitForFunction(()=>window.Abend&&me());await E(hilfen);ok(!await p.$(X)&&await E(()=>{ACT.abendZurueck();return!A()&&view==='home'}),'nach dem Neuladen ist er beendet, nichts kommt zurück');
await E(v=>{localStorage.setItem('180.abend',v)},vor);await fertig();await p.waitForTimeout(600);await E(()=>{startGame('x01',{start:101,out:1,legs:1},[ICH,g('Tom')])});ok(!await p.$(X)&&await E(()=>{ACT.abendZurueck();return!A()&&view==='game'}),'neues Spiel begonnen: „Rückgängig“ ist weg und holt nichts zurück');
await E(()=>{while(G.over===null)zug(G.cur===0?[[20,3],[1,1],[20,2]]:[[1,1],[1,1],[1,1]])});await erg();ok(await E(()=>{ACT.abendZurueck();return A().s.length===1&&St()==='Lena 1, Tom 0'}),'der neue Abend zählt nur das neue Spiel');await E(()=>localStorage.removeItem('180.abend'));

console.log('Was nicht zählt');
await E(()=>spiele([ICH,b()],0));ok(!await E(()=>A()),'allein gegen den Bot');
await E(()=>{spiele([ICH,g('Tom'),b()],2)});ok(await E(()=>A().s.length===1&&A().s[0].w===null&&A().s[0].p.length===2),'Bot gewinnt eine Runde: Spiel zählt, niemand bekommt den Sieg');
await E(()=>{startGame('x01',{start:101,out:1,legs:1},[ICH,g('Tom')]);zug([[1,1],[1,1],[1,1]]);G=null;saveG()});ok(await E(()=>A().s.length)===1,'abgebrochenes Spiel');
await E(()=>Abend.eintragen({...G,mode:'x01',online:{},over:0,ps:[ICH,g('Tom')],t0:5}));ok(await E(()=>A().s.length)===1,'Online');
await E(()=>{const p2={kind:'g',name:ICH.pid};spiele([ICH,p2],1)});ok(await E(()=>{const e=A().s.at(-1);return e.p.length===2&&e.w.startsWith('g:')}),'Gast heißt wie eine Profil-Nummer: bleiben zwei Personen');
await E(()=>localStorage.removeItem('180.abend'));await E(()=>{const n=[];for(let i=0;i<8;i++)n.push([[20,3],[20,3],[20,3]]);spiele([{...ICH,hc:200},g('Tom')],0,[[[20,3],[20,3],[20,3]],[[20,3],[20,3],[1,1]]],{o:{start:501}})});ok(await E(()=>A().s[0].p.every(q=>!q.l)),'mit Vorgabe gibt es kein bestes 501-Leg');

// Im Turnier zählt ein Spiel mit, der Weg zurück zum Turnier bleibt der Hauptknopf
await E(()=>{localStorage.removeItem('180.abend');spiele([ICH,g('Tom')],0);const q=n=>g(n);T={mode:'rr',o:{start:101,out:1,legs:1},players:['Tom','Mia'],pp:{Tom:g('Tom'),Mia:g('Mia')},games:[{a:'Tom',b:'Mia',w:null},{a:'Mia',b:'Tom',w:null}]};spiele([g('Tom'),g('Mia')],0,undefined,{tag:[0]})});await erg();
ok(await E(()=>A().s.length===2&&T.games[0].w==='Tom'&&!!document.querySelector('.ab')&&/Zum Turnier/.test(document.querySelector('.btn-acc[data-act=tour]')?.textContent||'')),'Turnierspiel zählt mit, „Zum Turnier“ bleibt');await E(()=>{T=null;localStorage.removeItem('180.abend')});

console.log('Uhrzeit');
await E(()=>spiele([ICH,g('Tom')],0));
const uhr=(min)=>E(m=>{const o=JSON.parse(localStorage.getItem('180.abend'));o.z=Date.now()-m*6e4;localStorage.setItem('180.abend',JSON.stringify(o));return!!A()},min);
ok(await uhr(359)&&!await uhr(361),'nach sechs Stunden ist der Abend vorbei');await E(()=>spiele([ICH,g('Tom')],0));ok(await E(()=>A().s.length)===1,'das nächste Spiel beginnt einen neuen Abend');
// Mitternacht mit falscher Uhr für die ganze App: Der Abend läuft weiter, die Tagesaufgaben wechseln trotzdem auf den neuen Tag
const n=await E(()=>{const echt=Date;let z=new echt(2026,0,2,23,50).getTime();const r={};Date=class extends echt{constructor(...a){a.length?super(...a):super(z)}static now(){return z}};
  try{Abend.lies();localStorage.removeItem('180.abend');spiele([ICH,g('Tom')],0);quests(me());r.tag1=[dayKey(),me().q.day];z+=30*6e4;spiele([ICH,g('Tom')],1);quests(me());r.tag2=[dayKey(),me().q.day];r.n=A().s.length;z-=2*36e5;r.zurueck=!!A()}finally{Date=echt}localStorage.removeItem('180.abend');return r});
ok(n.n===2,'Spiel nach Mitternacht zählt dazu');ok(n.tag1.join()==='2026-01-02,2026-01-02'&&n.tag2.join()==='2026-01-03,2026-01-03','Tagesaufgaben wechseln um Mitternacht wie immer '+JSON.stringify([n.tag1,n.tag2]));ok(n.zurueck,'Uhr zwei Stunden zurück: Abend bleibt');

console.log('Speicher');
for(const[n,v]of[['kein JSON','{kaputt'],['Liste','[]'],['Text','"x"'],['null','null'],['halbe Einträge','{"v":1,"z":'+Date.now()+',"s":[null,{"t":1},{"t":2,"p":[{"k":5}]}]}'],['fremde Fassung','{"v":9,"z":'+Date.now()+',"s":[]}']]){await E(v=>localStorage.setItem('180.abend',v),v);const r=await E(()=>{const n=A();spiele([ICH,g('Tom')],0);return[n,A().s.length,G.rec]});ok(r[0]===null&&r[1]===1&&r[2],n+': fängt leer an, Spiel läuft')}
await E(()=>localStorage.setItem('180.abend',JSON.stringify({v:1,z:Date.now(),s:[1,2].map(t=>({t,w:'g:x',p:[{k:'g:x',n:'<img src=x onerror=window.BOESE=1>'},{k:'g:y',n:'Mia'}]})),f:{'g:x':{av:{skin:'"><img src=x onerror=window.BOESE=1>',hair:'kurz',hc:'#111111'},eq:{shirt:'sh_red'}}}})));await E(()=>go('abend'));await p.waitForTimeout(400);ok(!await E(()=>window.BOESE)&&await E(()=>!!document.querySelector('.eh')),'Code im Namen oder Aussehen läuft nicht');
await E(()=>{localStorage.removeItem('180.abend');spiele([ICH,g('Tom')],0);localStorage.setItem('180.zurueck','"merk"');window._si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='180.abend')throw new DOMException('voll','QuotaExceededError');return _si.call(this,k,v)};spiele([ICH,g('Tom')],1)});await erg();
ok(await E(()=>A().s.length===2&&G.rec&&!store.full),'voller Speicher: Spiel gewertet, Abend zählt bis zum Neuladen, keine Meldung');
await E(()=>{Storage.prototype.setItem=_si});
await E(()=>{const alt=gameStats;gameStats=function(){if(/abend\.js/.test(Error().stack)){window.TRAF=1;throw Error('test')}return alt.apply(this,arguments)};try{spiele([ICH,g('Tom')],0)}catch(e){window.WURF=1}gameStats=alt});ok(await E(()=>window.TRAF&&!window.WURF&&G.rec),'Fehler beim Zählen erreicht das Spiel nicht');

console.log('Titel');
const ti=await E(()=>{const m=(k,siege,o={})=>({k,n:k,siege,spiele:5,f:0,h:0,l:0,m:0,r:0,...o}),r=(L,n)=>{L.sort((a,b)=>b.siege-a.siege);L.forEach(x=>x.platz=1+L.filter(y=>y.siege>x.siege).length);const T=Abend.titel(L,n);return L.map(x=>x.k+': '+T.get(x.k).join(' ')).join(' | ')+' # '+Abend.ueberschrift(L)};
  return[r([m('A',4,{f:120,h:180}),m('B',2,{f:64,h:100}),m('C',1,{h:140}),m('D',0)],7),r([m('A',3,{f:40,h:60}),m('B',3,{f:80,h:100}),m('C',1,{f:20,h:85})],7),r([m('A',2,{f:40}),m('B',2,{f:80,h:90})],4),r([m('A',0),m('B',0)],2),r([m('A',2,{h:60}),m('B',2,{h:60}),m('C',2,{h:50}),m('D',0,{h:100})],6)]});
ti.forEach(t=>console.log('       '+t));
ok(/B: Höchstes eigenes Finish 64/.test(ti[0])&&!/Höchstes Finish|Höchste Aufnahme/.test(ti[0]),'der Beste ist versorgt: der Nächste hat nur seine eigene Zahl');ok(/A: Meiste Siege.*B: Meiste Siege.*# A und B gewinnen den Abend/.test(ti[1]),'zwei teilen sich den Sieg');ok(/unentschieden/.test(ti[2])&&!/Meiste/.test(ti[2]),'alle gleich');ok(/Das war euer Abend/.test(ti[3])&&/Spiele dabei 5/.test(ti[3]),'niemand hat gewonnen');ok(/3 teilen sich/.test(ti[4]),'drei an der Spitze');

console.log('Größen, acht Spieler, lange Namen');
await E(()=>{localStorage.removeItem('180.abend');const N=['Maximilian-Alexander von Hohenstein','Konstantin Feldmann','Tom','Mia','Jonas','Franziska Oberländer','Ben'].map(g);N.unshift(ICH);for(let i=0;i<5;i++)spiele(N,[1,1,2,6,1][i])});await erg();
for(const[w,h]of[[320,568],[390,844],[768,1024],[844,390],[1180,820]]){await p.setViewportSize({width:w,height:h});await E(()=>go('summary'));await p.waitForTimeout(350);
  const z=await E(()=>{const e=document.querySelector('.ab-z>span');return[e.textContent,e.scrollWidth<=e.clientWidth,document.documentElement.scrollWidth<=innerWidth]});ok(z[1]&&z[2]&&/\+\d|Spiele/.test(z[0]),w+'x'+h+' Zeile: '+z[0]);
  await E(()=>go('abend'));await p.waitForTimeout(700);const a=await E(()=>{const k=[...document.querySelectorAll('.eh-k button')].map(b=>b.getBoundingClientRect());return[document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.eh-b>div>div')].every(s=>s.scrollHeight<=s.clientHeight+1)&&(innerWidth<innerHeight||document.querySelector('.eh-b').getBoundingClientRect().bottom<=document.getElementById('nav').getBoundingClientRect().top),Math.min(...k.map(r=>r.height)),Math.max(...k.map(r=>r.bottom))<=innerHeight]});ok(a[0]&&a[1]>=44&&a[2],w+'x'+h+' Siegerehrung passt, Knöpfe sichtbar '+JSON.stringify(a))}
const s=await E(()=>{const k={};const _c=URL.createObjectURL;let t='';URL.createObjectURL=b=>{window.BL=b;return _c.call(URL,b)};const cl=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=()=>{};try{ACT.backup()}catch(e){}HTMLAnchorElement.prototype.click=cl;URL.createObjectURL=_c;return window.BL?BL.text().then(t=>[t.includes('180.abend'),t.includes('180.')]):null});ok(s&&!s[0]&&s[1],'Sicherung nimmt den Abend nicht mit '+JSON.stringify(s));
ok(!err.length,'keine Seitenfehler '+err.join(' | '));await br.close();console.log(f?f+' FEHLER':'alles gut');process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,500));process.exit(1)});
