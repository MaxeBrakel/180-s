// Schnellstart, kurze Seite Spielen und Tipps im Seitenfluss.
// Aufruf: python3 -m http.server 8107 &  dann  node -r ./test/ohne-internet.js test/schnell.js http://localhost:8107/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8107/';let f=0,n=0;const ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const err=[];
(async()=>{const b=await chromium.launch();
const neu=async(w,h,tips)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});await c.addInitScript(t=>{if(localStorage.getItem('180.settings'))return;localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":false,"cheer":false,"intro":false}');if(t)localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1}))},tips);
  const p=await c.newPage();p.setDefaultTimeout(30000);p.fragen=[];p.ja=true;p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>{p.fragen.push(d.message());p.ja?d.accept():d.dismiss()});await p.goto(U);await p.fill('#eName','Lena');await p.tap('[data-act=esave]');await p.waitForFunction(()=>view==='home');return p};
const bis=async(p,q,ms=6000)=>p.waitForFunction(q,null,{timeout:ms}).then(()=>true,()=>false);
const karte=p=>p.evaluate(()=>{const e=document.querySelector('.hub-lead');return e?e.innerText.replace(/\s+/g,' ')+(document.querySelector('.hub-anp')?' [Anpassen]':''):''});
const ende=async p=>{await p.waitForTimeout(500);await p.evaluate(()=>{G=null;saveG();go('home')})};   // so lange ist nach einem Schnellstart Tippruhe
const zaehl=p=>p.evaluate(()=>{window.__s=[];const o=startGame;startGame=function(m,o2,q){__s.push(q.map(x=>x.name));return o.apply(this,arguments)}});

console.log('Schnellstart');
{const p=await neu(390,844,1);await zaehl(p);let k=await karte(p);ok(/Schnellstart/i.test(k)&&!/Nochmal|Anpassen/i.test(k),'ohne letztes Spiel wie bisher: '+k);await p.evaluate(()=>{SETUP=null});await p.tap('.hub-lead');ok(await p.evaluate(()=>view==='play'),'und führt ohne Einstellung zur Seite Spielen');
await p.fill('#guest','Tom');await p.tap('[data-form=guest] button');await p.evaluate(()=>{Object.assign(SETUP,{start:301,out:1,din:1,lm:'bo',ln:5,first:'bull'});SETUP.parts[1].hc=50;go('play')});
ok(/Nochmal/i.test(await(async()=>{await p.evaluate(()=>go('home'));return karte(p)})())===false,'nur eingestellt, noch nicht gestartet: kein Nochmal');await p.evaluate(()=>go('play'));await p.tap('[data-act=start]');ok(await bis(p,()=>view==='bull'),'Ausbullen startet');
await p.evaluate(()=>{startGame('x01',{start:301,out:1,legs:3,bo:5,in:2},SETUP.parts);go('home')});k=await karte(p);ok(/Läuft gerade/i.test(k)&&!/Nochmal/i.test(k),'laufendes Spiel hat Vorrang: '+k);
await ende(p);k=await karte(p);ok(/Nochmal 301 gegen Tom Best of 5 · Single Out · Double In · Ausbullen · mit Vorgabe/i.test(k)&&/Anpassen/.test(k),'danach: '+k);ok(await p.evaluate(()=>document.querySelectorAll('.hub-fig i :is(svg,img)').length)===2,'mit zwei Figuren');
await p.tap('.hub-lead');ok(await bis(p,()=>view==='bull'),'ein Tipp: wieder mit Ausbullen');await p.evaluate(()=>{SETUP.first='list';store.set('setup',SETUP)});await ende(p);
await p.evaluate(()=>{SETUP.start=701;SETUP.parts.push({kind:'g',name:'Kim'});go('play');go('home')});ok(/301 gegen Tom Best of 5/i.test(await karte(p)),'Umstellen ohne Start ändert das Nochmal nicht');
await p.reload();await p.waitForSelector('.hub-lead');await zaehl(p);ok(/Nochmal 301 gegen Tom/i.test(await karte(p)),'nach dem Neuladen noch da');
// Doppeltipp: zwei schnelle Tipps auf dieselbe Stelle
const q=await p.evaluate(()=>{const r=document.querySelector('.hub-lead .hub-go').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.touchscreen.tap(...q);await p.touchscreen.tap(...q);await p.waitForTimeout(700);
let g=await p.evaluate(()=>({n:__s.length,t:G.turn.length,h:HIST.length,m:G.mode,o:G.o,hc:G.ps.map(q=>q.hc),r:G.ps.map(q=>q.rem),v:view}));ok(g.n===1&&g.t===0&&g.h===0&&g.v==='game'&&!p.fragen.length,'Doppeltipp: ein Start, kein Pfeil auf der Scheibe '+JSON.stringify([g.n,g.t]));
ok(g.o.start===301&&g.o.out===1&&g.o.bo===5&&g.o.legs===3&&g.o.in===2&&g.hc[1]===50&&g.r[1]===251,'gleiche Regeln, Länge und Vorgabe');await p.tap('#bMiss');ok(await p.evaluate(()=>G.turn.length)===1,'danach zählt jeder Tipp wieder');
await ende(p);await p.tap('.hub-anp');ok(await p.evaluate(()=>view==='play'&&SETUP.start===301&&SETUP.parts.length===2&&!G),'Anpassen öffnet Spielen mit dem letzten Spiel, ohne zu starten');
// Bot: Stufe bleibt, Name wechselt
await p.evaluate(()=>{SETUP={...defSetup(),parts:[SETUP.parts[0],botPart(4)]};startSetup()});const b1=await p.evaluate(()=>G.ps[1]);await ende(p);k=await karte(p);await p.tap('.hub-lead');await bis(p,()=>view==='game');const b2=await p.evaluate(()=>G.ps[1]);
ok(b2.bot===4&&b1.name!==b2.name&&k.includes(b2.name)&&/Bot Stufe 4/.test(k),`Bot: Stufe 4 bleibt, ${b1.name} wird ${b2.name}, die Karte nennt schon den neuen`);
// Mehr Spieler, Cricket
await p.evaluate(()=>{G=null;SETUP={...defSetup(),mode:'cricket',rounds:15,parts:[SETUP.parts[0],{kind:'g',name:'Ben'},{kind:'g',name:'Kim'},{kind:'g',name:'Tom'},{kind:'g',name:'Uwe'}]};startSetup()});await ende(p);k=await karte(p);ok(/Cricket \+2 gegen Ben, Kim, Tom und Uwe 15 Runden/i.test(k),'Cricket zu fünft: '+k);
await p.tap('.hub-lead');await bis(p,()=>view==='game');ok(await p.evaluate(()=>G.mode==='cricket'&&G.ps.length===5&&G.o.rounds===15),'startet Cricket mit allen fünf');await p.evaluate(()=>{G=null;saveG()});
// Allein
await p.evaluate(()=>{SETUP=defSetup();startSetup()});await ende(p);ok(/Nochmal 501 Allein an der Scheibe/i.test(await karte(p)),'allein gespielt: '+await karte(p));
// Turnier über die Seite Spielen
await p.evaluate(()=>{SETUP={...defSetup(),fmt:'ko',parts:[SETUP.parts[0],{kind:'g',name:'Ben'},{kind:'g',name:'Kim'},{kind:'g',name:'Tom'}]};startSetup()});await bis(p,()=>view==='tour');await p.evaluate(()=>{T=null;G=null;saveG();go('home')});k=await karte(p);ok(/Nochmal 501 K.-o.-Turnier.*4 Spieler/i.test(k),'Turnier: '+k);await p.tap('.hub-lead');ok(await bis(p,()=>view==='tour'&&T.players.length===4),'startet ein neues Turnier');
p.ja=false;await p.evaluate(()=>{T.rounds[0][0].w=T.rounds[0][0].a;window.__t=T;go('home')});await p.waitForTimeout(500);await p.tap('.hub-lead');ok(p.fragen.length>0&&await p.evaluate(()=>T===__t&&view==='home'),'laufendes Turnier wird nur nach Rückfrage ersetzt');p.ja=true;await p.evaluate(()=>{T=null;G=null;saveG()});
// Gelöschtes Profil
await p.evaluate(()=>{const x=newProfile('Mia',me().av);P.push(x);saveP();SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:'Lena'},{kind:'p',pid:x.id,name:'Mia'}]};startSetup();x.name='Mira'});await ende(p);ok(/gegen Mira/.test(await karte(p)),'umbenanntes Profil steht mit neuem Namen da');
await p.evaluate(()=>{P=P.filter(x=>x.name!=='Mira');saveP();go('home')});k=await karte(p);ok(!/Nochmal|Mira|Anpassen/i.test(k),'gelöschtes Profil: kein Nochmal '+k);await p.tap('.hub-lead');ok(await p.evaluate(()=>view==='play'&&SETUP.parts.length===1),'führt zu Spielen, ohne den Gelöschten');await p.context().close()}

console.log('Seite Spielen');
for(const[w,h]of[[320,568],[390,844],[844,390],[768,1024],[1180,820]]){const p=await neu(w,h,1);await p.evaluate(()=>{SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Tom'}]};go('play')});await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const b=document.querySelector('[data-act=start]'),q=b.getBoundingClientRect(),n=$('nav').getBoundingClientRect(),o=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return{frei:o===b&&q.bottom<=n.top&&q.top>0,breit:document.documentElement.scrollWidth-innerWidth,was:document.querySelector('.sp-was').innerText.replace(/\s+/g,' ')}});
  ok(r.frei&&r.breit<=0,`${w}x${h}: Anwerfen ohne Scrollen erreichbar`);
  if(w===390){ok(/501 · Lena gegen Tom 1 Leg · Double Out/.test(r.was),'Zusammenfassung: '+r.was);
    const da=()=>p.evaluate(()=>{const z=k=>[...document.querySelectorAll(`#app [data-act=setopt][data-k=${k}]`)].map(e=>e.dataset.v).join();return{start:z('start'),out:z('out'),din:z('din'),lm:z('lm'),ln:z('ln'),sets:z('sets'),fmt:z('fmt'),first:z('first'),rest:['fmtpre','hcp','rmpart','shuffle','addbot','newprof','checkin','onOpen','turniere','start'].filter(a=>!document.querySelector(`#app [data-act=${a}]`)).join()}});
    const d=await da();ok(d.start==='301,501,701'&&d.out==='2,1,3'&&d.din==='0,1'&&d.lm==='ft,bo'&&d.ln.split(',').length===11&&d.sets.split(',').length===7&&d.fmt==='single,ko,rr'&&d.first==='list,bull'&&!d.rest,'nichts fehlt '+d.rest);
    await p.tap('.klapp[data-k=regeln] summary');await p.tap('[data-k=out][data-v="1"]');ok(await p.evaluate(()=>document.querySelector('.klapp[data-k=regeln]').open&&/Single Out/.test(document.querySelector('.klapp[data-k=regeln] summary').innerText)),'aufgeklappt bleibt offen, die Zeile zeigt die Wahl');
    await p.evaluate(()=>{SETUP.parts=[];go('play')});await p.tap('[data-act=start]');ok(/mindestens einen/.test(await p.innerText('#setMsg')),'Meldung steht direkt am Knopf');
    await p.evaluate(()=>{SETUP={...defSetup(),fmt:'ko',lj:'plan',parts:['A','B','C','D'].map(n=>({kind:'g',name:n}))};go('play')});ok(await p.evaluate(()=>!!document.querySelector('.tu-opt [data-act=tuPlan]')&&!document.querySelector('.klapp[data-k=laenge]').checkVisibility()),'Turnier: Länge je Runde ist einstellbar')}
  await p.context().close()}

console.log('Doppeltipp beim Start');
// Der zweite Tipp fiel auf die Scheibe oder auf „Daneben“ im neuen Spiel
for(const[w,h]of[[320,568],[390,844],[768,1024],[1180,820]]){const p=await neu(w,h,1),g=`${w}x${h} `;
  const doppelt=async s=>{const e=p.locator(s).first();await e.scrollIntoViewIfNeeded();await p.waitForTimeout(300);const r=await e.boundingBox(),q=[r.x+r.width/2,r.y+r.height/2];await p.touchscreen.tap(...q);await p.waitForTimeout(40);await p.touchscreen.tap(...q);await p.waitForTimeout(700);return p.evaluate(()=>[view,G?.turn.length,G?.cur,G?.visits.length,HIST.length])};
  await p.evaluate(()=>{SETUP={...defSetup(),parts:[...defSetup().parts,{kind:'g',name:'Tom'}]};go('play')});let r=await doppelt('[data-act=start]');ok(JSON.stringify(r)==='["game",0,0,0,0]','Anwerfen '+g+'kein Pfeil im neuen Spiel '+JSON.stringify(r));
  await p.tap('#bMiss');ok(await p.evaluate(()=>G.turn.length)===1,g+'danach zählt jeder Tipp');await p.evaluate(()=>{G=null;saveG();go('home');botModal()});r=await doppelt('#modal [data-act=pickbot]');ok(r[0]==='game'&&!r[1]&&!r[2]&&!r[3]&&!r[4],'Gegen Bot '+g+'kein Pfeil im neuen Spiel '+JSON.stringify(r));
  await p.evaluate(()=>{G=null;saveG();SETUP={...defSetup(),parts:[]};go('play')});const e=p.locator('[data-act=start]');await e.tap();ok(await p.evaluate(()=>view==='play'&&performance.now()>=ruhe&&!!$('setMsg').textContent),g+'ohne Spieler: Meldung, nichts gesperrt');
  // Seite steht direkt nach dem Start 600 ms, also länger als die Sperre: Der zweite Tipp kommt erst danach an und zählt trotzdem nicht
  await p.evaluate(()=>{SETUP={...defSetup(),parts:[...defSetup().parts,{kind:'g',name:'Tom'}]};go('play');const o=window.startSetup;window.__alt=o;startSetup=function(){const r=o.apply(this,arguments);setTimeout(()=>{const t=performance.now();while(performance.now()-t<600);},0);return r}});await p.waitForTimeout(300);
  {const b=await e.boundingBox(),q=[b.x+b.width/2,b.y+b.height/2];await Promise.all([p.touchscreen.tap(...q),p.waitForTimeout(80).then(()=>p.touchscreen.tap(...q))]);await p.waitForTimeout(900);const r=await p.evaluate(()=>[view,G?.turn.length,HIST.length]);ok(JSON.stringify(r)==='["game",0,0]',g+'Seite steht 600 ms: kein Pfeil '+JSON.stringify(r))}
  // Die Uhr der Tipps geht 60 s nach: Nach 1,5 s reagiert dieselbe Stelle trotzdem wieder
  if(w===390){await p.evaluate(()=>{startSetup=__alt;G=null;saveG();go('play')});await p.waitForTimeout(300);const b=await e.boundingBox(),q=[b.x+b.width/2,b.y+b.height/2];
    await p.evaluate(()=>{const d=Object.getOwnPropertyDescriptor(Event.prototype,'timeStamp');window.__ts=d;Object.defineProperty(Event.prototype,'timeStamp',{configurable:true,get(){return d.get.call(this)-60000}})});
    await p.touchscreen.tap(...q);await p.waitForTimeout(1700);await p.touchscreen.tap(...q);await p.waitForTimeout(300);const n=await p.evaluate(()=>{Object.defineProperty(Event.prototype,'timeStamp',__ts);return[view,G?.turn.length]});ok(JSON.stringify(n)==='["game",1]',g+'Uhr der Tipps 60 s zurück: Stelle nach 1,5 s wieder frei '+JSON.stringify(n))}
  // Ein anderer Knopf ist sofort dran
  if(w===1180){await p.evaluate(()=>{startSetup=__alt;G=null;saveG();go('play')});await p.waitForTimeout(300);const b=await e.boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await p.waitForFunction(()=>document.getElementById('bMiss'));const m=await p.evaluate(()=>{const r=$('bMiss').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,performance.now()<ruhe]});await p.touchscreen.tap(m[0],m[1]);await p.waitForTimeout(300);ok(m[2]&&await p.evaluate(()=>G.turn.length)===1,g+'anderer Knopf zählt sofort, auch während der Sperre '+m[2])}
  await p.context().close()}
console.log('Tipps');
const frei=p=>p.evaluate(()=>{const c=$('coach'),l=document.querySelectorAll('#coach').length;if(!c)return null;const q=c.getBoundingClientRect(),pos=getComputedStyle(c).position,tr=[...document.querySelectorAll('#app button,#app #scores .ps,#app #board,#app #turn,#app h1,#app .li')].filter(e=>!c.contains(e)&&!e.contains(c)&&e.checkVisibility()&&!e.closest('.sp-los')).filter(e=>{const r=e.getBoundingClientRect();return r.left<q.right-1&&r.right>q.left+1&&r.top<q.bottom-1&&r.bottom>q.top+1}).map(e=>e.dataset.act||e.id||e.className);return{k:c.dataset.k,l,pos,tr:tr.join(),raus:q.right>innerWidth||q.left<0}});
for(const[w,h]of[[320,568],[390,844],[844,390],[768,1024],[1180,820]]){const p=await neu(w,h),g=`${w}x${h} `;const gut=async k=>{const t=await frei(p);ok(t&&t.k===k&&t.l===1&&t.pos==='relative'&&!t.tr&&!t.raus,g+k+': einer, verdeckt nichts '+(t?t.tr:'fehlt'))};
  await gut('home');await p.tap('[data-act=tipok]');ok(!await p.$('#coach'),g+'Verstanden: weg');await p.evaluate(()=>go('shop'));await gut('shop');await p.evaluate(()=>go('train'));await gut('train');await p.evaluate(()=>go('play'));await gut('play');await p.tap('[data-act=tipok]');
  await p.evaluate(()=>{SETUP.parts.push({kind:'g',name:'Tom'});go('play')});await gut('vorgabe');await p.tap('[data-act=tipok]');await p.evaluate(()=>go('home'));ok(!await p.$('#coach'),g+'kommt nicht wieder');
  await p.evaluate(()=>startSetup());await p.waitForTimeout(300);await gut('game');const t1=()=>p.evaluate(()=>throwDart({n:20,m:1,x:0,y:136},'tap'));await t1();await gut('pfeil');await t1();await t1();
  ok(await p.evaluate(()=>!$('coach')&&/Weiter/.test($('hint').innerText)&&$('hint').checkVisibility()),g+'nach drei Pfeilen steht der Hinweis auf Weiter frei');await p.evaluate(()=>{next()});await gut('zahlen');await p.tap('#padTog');await gut('pad');
  ok(await p.evaluate(()=>{const s=$('app').scrollHeight,b=$('bNext').getBoundingClientRect();return b.bottom<=innerHeight+1}),g+'Weiter bleibt im Bild');await p.tap('[data-act=tipok]');await p.tap('#padTog');
  if(w===390){await p.reload();await p.waitForFunction(()=>window.Nav);for(const v of['home','play','game']){await p.evaluate(v=>go(v),v);await p.waitForTimeout(150);ok(!await p.$('#coach'),'nach dem Neuladen auf '+v+' kein Tipp mehr')}
    await p.evaluate(()=>{G=null;saveG();go('home');settingsModal();document.querySelectorAll('.fa-set details').forEach(d=>d.open=true)});ok(/Tipps noch einmal zeigen/.test(await p.innerText('#modal')),'Einstellungen: Tipps noch einmal zeigen');await p.evaluate(()=>{document.querySelector('[data-act=tipreset]').click();closeModal()});await gut('home')}
  await p.context().close()}
ok(!err.length,'keine Seitenfehler '+err.slice(0,3).join(' | '));console.log(n-f+' ok, '+f+' Fehler');await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,500));process.exit(1)});
