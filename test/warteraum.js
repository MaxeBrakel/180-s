// Warteraum und Wiederverbinden im Online-Spiel (js/online.js): Es darf nie passieren, dass alle auf den Start warten oder ein
// Spiel hängt, und nach jeder Störung haben alle denselben Stand. Läuft nur über die Nachbildung, nichts geht an den echten Server.
// Aufruf: python3 -m http.server 8101 &  dann  node test/warteraum.js http://localhost:8101/ [Teil des Fallnamens]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL=process.argv[2]||'http://localhost:8101/',NUR=process.argv[3]||'';
const netz=require('./online-nachbildung.js')();
let fails=0,passes=0;
const ok=(c,m)=>{if(c)passes++;else{fails++;console.log('  FEHLER:',m)}return!!c};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),`${m}: erwartet ${JSON.stringify(b)}, bekommen ${JSON.stringify(a)}`);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const br=await pw.chromium.launch(),errs=[];let ctxs=[];
  const start=async(c,name,url)=>{const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());
    await p.goto(url||URL);if(await p.$('#eName'))await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);
    await p.waitForFunction(()=>typeof me==='function'&&me()&&window.Online);p.name=name;return p};
  const kontext=async()=>{const c=await br.newContext({viewport:{width:375,height:812},serviceWorkers:'block'});ctxs.push(c);
    await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));
      window.D=s=>{s=String(s);if(s==='0')return{n:0,m:0};const m=s[0]==='T'?3:s[0]==='D'?2:1;return{n:+(m>1?s.slice(1):s),m}};
      if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false}))});return c};
  const auf=async name=>{const c=await kontext();await netz.anschliessen(c);return start(c,name)};
  const bis=async(p,f,a,ms,was)=>p.waitForFunction(f,a,{timeout:ms,polling:100}).then(()=>true,()=>ok(false,`${p.name}, Zeit abgelaufen: ${was}`));
  const code=p=>p.evaluate(()=>Online.state().code);
  const leute=(p,n,ms=10000)=>bis(p,n=>Online.state().room?.order.length>=n&&document.querySelectorAll('.on-p:not(.off)').length===n,n,ms,n+' Spieler im Warteraum');
  const dazu=async(p,c)=>{await p.evaluate(c=>{go('online');Online.join(c)},c);return bis(p,()=>Online.state().room,null,8500,'im Raum angekommen')};
  let OPT={};const raum=async(...namen)=>{const P=[];for(const n of namen)P.push(await auf(n));await P[0].evaluate(o=>{store.set('onO',{start:501,legs:3,clock:0,first:'list',...o});go('online');Online.create()},OPT);
    await bis(P[0],()=>Online.state().conn==='on',null,8000,'verbunden');const c=await code(P[0]);for(const p of P.slice(1))await dazu(p,c);for(const p of P)await leute(p,P.length);return P};
  // Wer kann starten? Genau einer soll es sein, und alle anderen warten auf genau diesen
  const starter=async P=>{const l=[];for(const p of P)if(await p.evaluate(()=>{const b=document.querySelector('[data-act=onStart]');return!!b&&!b.disabled}))l.push(p);return l};
  const einer=async(P,ms,was)=>{const t=Date.now();let l;do{l=await starter(P);if(l.length===1)return ok(true),l[0];await sleep(200)}while(Date.now()-t<ms);
    ok(false,`${was}: ${l.length} Spieler können starten. `+(await Promise.all(P.map(p=>p.evaluate(()=>document.querySelector('.on-wait')?.textContent||'Startknopf')))).join(' | '));return l[0]||null};
  const stand=p=>p.evaluate(()=>G&&G.online?JSON.stringify({gid:G.online.gid,cur:G.cur,over:G.over,ps:G.ps.map(q=>[q.name,q.rem,q.legs]),n:G.log.length,out:G.online.out,log:Online.state().log}):'kein Spiel');
  const gleich=async(P,was,ms=14000)=>{const t=Date.now();let a;do{a=await Promise.all(P.map(stand));const offen=await Promise.all(P.map(p=>p.evaluate(()=>Online.state().pend)));if(!offen.some(Boolean)&&a[0]!=='kein Spiel'&&a.every(x=>x===a[0])){ok(true);return JSON.parse(a[0])}await sleep(150)}while(Date.now()-t<ms);
    ok(false,`${was}: Stände weichen ab\n    `+a.join('\n    '));return JSON.parse(a[0]==='kein Spiel'?'{"ps":[]}':a[0])};
  const los=async P=>{const s=await einer(P,9000,'Start');if(!s)return;await s.click('[data-act=onStart]');for(const p of P)await bis(p,()=>view==='game'&&G?.online&&G.over===null,null,8000,'im Spiel');return gleich(P,'Anwurf')};
  const wurf=async(p,ds,ms=12000)=>{if(!await bis(p,()=>Online.state().mine,null,ms,'eigener Zug'))return;await p.evaluate(ds=>{for(const s of ds)throwDart(D(s),'tap');next()},ds)};
  const rest=(g,n)=>g.ps.find(q=>q[0]===n)?.[1];
  const fall=async(name,fn)=>{if(NUR&&!name.includes(NUR))return;const f0=fails,t=Date.now();netz.filter=null;OPT={};try{await Promise.race([fn(),sleep(100000).then(()=>{throw Error('Fall hängt seit 100 s')})])}catch(e){fails++;console.log('  AUSNAHME:',e.message.split('\n')[0])}
    console.log((fails===f0?'ok   ':'FAIL ')+name+` (${Math.round((Date.now()-t)/1000)} s)`);for(const c of ctxs)await c.close().catch(()=>{});ctxs=[]};

  await fall('Leitung: ein Abbruch führt zu einem neuen Kanal, nicht zu einer Endlosschleife',async()=>{
    // Echte supabase.js gegen einen nachgebauten Server im Test
    const c=await kontext();let joins=0;const offen=[];await c.route(u=>/supabase\.co$/.test(u.hostname),r=>r.abort());
    await c.routeWebSocket(/supabase\.co/,ws=>{offen.push(ws);ws.onMessage(m=>{if(typeof m!=='string')return;const a=JSON.parse(m),v2=Array.isArray(a),[jr,ref,topic,ev]=v2?a:[a.join_ref,a.ref,a.topic,a.event];
      const antwort=(event,payload,r)=>ws.send(JSON.stringify(v2?[jr,r,topic,event,payload]:{join_ref:jr,ref:r,topic,event,payload}));
      if(ev==='phx_join'&&/d180/.test(topic)){joins++;antwort('phx_reply',{status:'ok',response:{postgres_changes:[]}},ref);antwort('presence_state',{},null)}else antwort('phx_reply',{status:'ok',response:{}},ref)})});
    const p=await start(c,'Anna');await p.evaluate(()=>{go('online');Online.create()});await bis(p,()=>Online.state().conn==='on',null,8000,'verbunden');eq(joins,1,'ein Kanal');
    offen[offen.length-1].close();await bis(p,()=>Online.state().conn!=='on',null,5000,'Abbruch bemerkt');await bis(p,()=>Online.state().conn==='on',null,12000,'wieder verbunden');
    await sleep(5000);const j=joins;await sleep(9000);eq(joins-j,0,'Kanal bleibt nach dem Neuverbinden bestehen, neue Anmeldungen in 9 s');eq(await p.evaluate(()=>Online.state().conn),'on','verbunden')});
  await fall('Warteraum: Gastgeber verlässt den Raum und kommt über den Code zurück',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P,c=await code(A);
    await A.evaluate(()=>Online.leave());await leute(B,2);await leute(C,2);
    await dazu(A,c);for(const p of P)await leute(p,3);
    const s=await einer(P,9000,'Gastgeber zurück');const h=await Promise.all(P.map(p=>p.evaluate(()=>Online.state().room?.host)));ok(h[0]&&h.every(x=>x===h[0]),'alle kennen denselben Gastgeber');
    if(s)ok(await s.evaluate(()=>!document.querySelector('[data-act=onOpt][data-k=start]').disabled),'Wer startet, darf auch einstellen');await los(P)});
  await fall('Warteraum: Gastgeber kurz weg, inzwischen kommt jemand dazu',async()=>{
    const[A,B]=await raum('Anna','Ben'),C=await auf('Cem');netz.trenne(A);netz.vergiss(A);await dazu(C,await code(B));await leute(B,2);
    await B.waitForTimeout(500);await netz.verbinde(A);for(const p of[A,B,C])await leute(p,3,12000);await los([A,B,C])});
  await fall('Warteraum: Handy des Gastgebers schläft, steht aber noch als verbunden da',async()=>{
    const[A,B]=await raum('Anna','Ben'),C=await auf('Cem'),c=await code(A);netz.trenne(A);await dazu(C,c);
    await einer([B,C],34000,'Gastgeber schläft');const g=await los([B,C]);eq(g?.ps.length>=2,true,'Spiel läuft');
    await netz.verbinde(A,{still:true});await bis(A,()=>G?.online&&Online.state().room?.status==='game',null,14000,'Anna wacht im laufenden Spiel auf')});
  await fall('Warteraum: Gastgeber lädt neu, zweimal schnell',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A]=P;await A.reload();await A.waitForTimeout(700);await A.reload();await A.waitForFunction(()=>window.Online);await A.evaluate(()=>go('online'));
    for(const p of P)await leute(p,3);const s=await einer(P,9000,'neu geladen');ok(s===A,'Anna bleibt Gastgeberin');await los(P)});
  await fall('Warteraum: zwei Tabs beim Gastgeber, einer verlässt den Raum',async()=>{
    const[A,B]=await raum('Anna','Ben'),c=await code(A),A2=await start(A.context(),'Anna 2');await A2.evaluate(()=>go('online'));await leute(A2,2);
    await A2.evaluate(()=>Online.leave());await sleep(1500);
    eq(await code(A),null,'erster Tab ist auch draußen');await dazu(A,c);await leute(A,2);await leute(B,2);await los([A,B])});
  await fall('Warteraum: zwei Tabs beim Gastgeber, Start in einem',async()=>{
    const[A,B]=await raum('Anna','Ben'),A2=await start(A.context(),'Anna 2');await A2.evaluate(()=>go('online'));await leute(A2,2);
    await A2.click('[data-act=onStart]');for(const p of[A,A2,B])await bis(p,()=>view==='game'&&G?.online,null,12000,'im Spiel');await gleich([A,A2,B],'zwei Tabs');
    await wurf(A,['T20','20','5']);await gleich([A,A2,B],'nach Anna');await wurf(B,['20','20','20']);const g=await gleich([A,A2,B],'nach Ben');eq([rest(g,'Anna'),rest(g,'Ben')],[416,441],'Reste')});
  await fall('Beitreten: falscher Code meldet sich, auch nach dem Neuladen und ohne Netz',async()=>{
    const X=await auf('Xaver'),frei=(was,re)=>bis(X,re=>!Online.state().code&&!!$('onCode')&&new RegExp(re).test(document.querySelector('[role=status]')?.textContent||''),re,19000,was);
    await X.evaluate(()=>{go('online');Online.join('ZZZZZZ')});await frei('Meldung nach falschem Code','Kein Raum mit dem Code ZZZZZZ');
    await X.evaluate(()=>Online.join('YYYYYY'));await sleep(700);await X.reload();await X.waitForFunction(()=>window.Online);await X.evaluate(()=>go('online'));await frei('Meldung nach dem Neuladen','Kein Raum mit dem Code YYYYYY');
    netz.trenne(X);await X.evaluate(()=>Online.join('XXXXXX'));await frei('Meldung ohne Netz','Keine Verbindung')});
  await fall('Spiel: Schiedsrichter kurz weg, die anderen werfen weiter',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);await wurf(A,['T20','T20','T20']);await gleich(P,'Aufnahme 1');
    netz.trenne(A);netz.vergiss(A);await wurf(B,['T19','19','19']);await wurf(C,['20','20','20']);await gleich([B,C],'ohne Anna');
    await netz.verbinde(A);let g=await gleich(P,'Anna zurück');eq([rest(g,'Anna'),rest(g,'Ben'),rest(g,'Cem')],[321,406,441],'nichts verloren');
    await wurf(A,['20','20','20']);await wurf(B,['20','20','20']);g=await gleich(P,'weiter');eq([rest(g,'Anna'),rest(g,'Ben')],[261,346],'einmal gezählt')});
  await fall('Spiel: Schiedsrichter wirft ohne Netz',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);netz.trenne(A);netz.vergiss(A);
    await wurf(A,['T20','20','20']);await sleep(1500);await netz.verbinde(A);let g=await gleich(P,'Anna zurück');eq(rest(g,'Anna'),401,'Aufnahme ohne Netz zählt genau einmal');
    await wurf(B,['20','20','20']);await wurf(C,['20','20','20']);await wurf(A,['20']);g=await gleich(P,'weiter');eq([rest(g,'Anna'),g.log],[381,4],'vier Aufnahmen')});
  await fall('Spiel: beide Seiten vergeben dieselbe Nummer',async()=>{
    // Anna ist weg, ohne es zu merken, und zählt ihre Aufnahme. Die anderen überspringen sie und spielen weiter.
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);netz.trenne(A);netz.vergiss(A);
    await wurf(A,['T20','T20','T20']);await bis(B,()=>document.querySelector('[data-act=onSkip]'),null,26000,'Überspringen');await B.click('[data-act=onSkip]');await wurf(B,['T20','20','20']);await gleich([B,C],'ohne Anna');
    await netz.verbinde(A,{still:true});let g=await gleich(P,'Anna zurück');eq([rest(g,'Ben'),g.log],[401,2],'Bens Aufnahme bleibt');await wurf(C,['20']);await wurf(A,['19']);g=await gleich(P,'weiter');eq([rest(g,'Anna'),rest(g,'Cem')],[482,481],'Spiel läuft weiter')});
  await fall('Spiel: Bestätigung geht verloren, es geht trotzdem weiter',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);await wurf(A,['20','20','20']);await gleich(P,'Anna');
    netz.filter=(m,v,an)=>an!==B;await wurf(B,['T20','T20','T20']);await wurf(C,['20','20','20']);await gleich([A,C],'ohne Ben');netz.filter=null;
    let g=await gleich(P,'Ben holt auf');eq(rest(g,'Ben'),321,'Bens Aufnahme zählt genau einmal');await wurf(A,['20']);await wurf(B,['20']);g=await gleich(P,'Ben ist nicht blockiert');eq(rest(g,'Ben'),301,'Ben')});
  await fall('Spiel: eine verlorene Nachricht heilt von selbst',async()=>{
    const P=await raum('Anna','Ben'),[A,B]=P;await los(P);netz.filter=(m,v,an)=>!(m.t==='commit'&&an===B);await wurf(A,['20','20','20']);await sleep(500);netz.filter=null;
    await gleich(P,'Ben bekommt den Stand nach');await wurf(B,['20']);await gleich(P,'weiter')});
  await fall('Spiel: Aufgeben des einen kreuzt die Aufnahme des anderen',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);await wurf(A,['20']);await gleich(P,'Anna');
    netz.filter=(m,v)=>!(m.t==='prop'&&v===B);await wurf(B,['T20','20','20']);await C.evaluate(()=>ACT.onResign());await sleep(400);netz.filter=null;await bis(B,()=>!Online.state().pend&&G.online.out.length===1,null,9000,'Aufnahme bestätigt');
    const g=await gleich(P,'beides da');eq([rest(g,'Ben'),g.out.length,g.cur],[401,1,0],'Bens Aufnahme zählt ohne neues Drücken')});
  await fall('Spiel: Werfender lädt neu, angefangene Aufnahme bleibt',async()=>{
    const P=await raum('Anna','Ben'),[A,B]=P;await los(P);await wurf(A,['20']);await gleich(P,'Anna');await B.evaluate(()=>{throwDart(D('T20'),'tap');throwDart(D('T20'),'tap')});await sleep(300);
    await B.reload();await B.waitForFunction(()=>window.Online&&G?.online);await bis(B,()=>Online.state().mine&&Online.state().conn==='on',null,9000,'Ben am Zug');eq(await B.evaluate(()=>G.turn.length),2,'zwei Pfeile noch da');
    await wurf(B,['T20']);const g=await gleich(P,'nach Ben');eq(rest(g,'Ben'),321,'180 einmal gezählt')});
  await fall('Spiel: verlassen heißt aufgeben, Rückkehr zum Zuschauen',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P,c=await code(A);await los(P);await A.evaluate(()=>{go('online');ACT.onLeave()});
    await bis(A,()=>!Online.state().code,null,5000,'Anna ist draußen');let g=await gleich([B,C],'ohne Anna');eq([g.out.length,g.cur],[1,1],'Anna raus, Ben ist dran');await wurf(B,['20']);await gleich([B,C],'Ben');
    await dazu(A,c);g=await gleich(P,'Anna schaut zu');ok(await A.evaluate(()=>!Online.state().mine),'Anna wirft nicht mehr');await wurf(C,['20']);g=await gleich(P,'Cem');eq(g.cur,1,'Anna wird übersprungen')});
  await fall('Spiel: Gastgeber geht ganz, Spiel läuft zu Ende, Revanche geht',async()=>{
    OPT={start:301,legs:1};const P=await raum('Anna','Ben','Cem'),[A,B,C]=P;await los(P);await wurf(A,['20']);await wurf(B,['T20','T20','T20']);await wurf(C,['20']);await wurf(A,['20']);await gleich(P,'vor dem Ende');
    await A.close();await wurf(B,['T20','T11','D14']);const g=await gleich([B,C],'Ende');eq(g.over,1,'Ben gewinnt');for(const p of[B,C])await p.evaluate(()=>go('online'));
    const s=await einer([B,C],14000,'Revanche');await bis(s,()=>!document.querySelector('[data-act=onOpt][data-k=start]').disabled,null,14000,'wer übernimmt, darf auch einstellen');await los([B,C])});
  // Cem verschickt von Hand gebaute Nachrichten unter seiner eigenen Kennung
  const funk=(p,m)=>p.evaluate(m=>{const id=store.get('onId'),r=Online.state().room;for(const x of m)__netzRuf('send',r.code,Object.keys(__netz)[0],{from:id,gid:r.gid,...x})},m);
  const ids=p=>p.evaluate(()=>{const r=Online.state().room;return Object.fromEntries(Object.entries(r.names).map(([i,n])=>[n,i]))});
  const e=(k,by,s,x)=>({k,by,s,pid:'gefaelscht'+Math.random().toString(36).slice(2,9),a:by,d:[{n:20,m:3},{n:20,m:3},{n:20,m:3}],...x});
  const angriff=async(C,by,n,wer)=>{const raum=await C.evaluate(()=>Online.state().room),L=await C.evaluate(()=>store.get('online').log);
    await funk(C,[{t:'commit',e:e('v',by,n)},{t:'commit',e:e('r',by,n)},{t:'prop',base:n,e:e('v',by,n)},{t:'prop',base:n,e:e('skip',by,n)},{t:'prop',base:n,e:e('r',by,n,{kick:1})},{t:'prop',base:n,e:e('r',by,n)},
      {t:'state',room:raum,log:[...L,e('v',by,n)]},{t:'state',room:{...raum,nr:raum.nr+1,ver:raum.ver+9,von:wer,gid:'gefaelscht0001'},log:[]},{t:'state',room:{...raum,ver:raum.ver+9,host:wer,von:wer},log:[]},{t:'live',s:n,d:[{n:20,m:3}]}])};
  await fall('Schutz: Mitspieler gibt sich als Schiedsrichter aus',async()=>{
    const P=await raum('Anna','Ben','Cem'),[A,B,C]=P,I=await ids(A);
    // Warteraum: Start und Gastgeberwechsel durch Cem
    await funk(C,await C.evaluate(()=>{const r=Online.state().room,id=store.get('onId');return[{t:'state',room:{...r,host:id,von:id,ver:r.ver+5},log:[]},{t:'state',room:{...r,status:'game',gid:'gefaelscht0002',seats:r.order,nr:1,ver:r.ver+6,von:id},log:[]}]}));
    await sleep(1500);for(const p of[A,B])eq(await p.evaluate(()=>[Online.state().room.host,Online.state().room.status,view]),[I.Anna,'lobby','online'],p.name+' bleibt im Warteraum bei Anna');
    let g=await los(P);await angriff(C,I.Anna,0,I.Cem);await sleep(1500);let n=await gleich(P,'nach dem Angriff');eq([n.gid,n.log,n.out,n.cur],[g.gid,0,[],0],'nichts davon zählt');eq(await A.evaluate(()=>G.turn.length),0,'keine fremden Pfeile');
    await wurf(A,['20']);await gleich(P,'Anna');await angriff(C,I.Ben,1,I.Cem);await sleep(1500);n=await gleich(P,'zweiter Angriff');eq([n.log,n.out,n.cur],[1,[],1],'Ben wird nicht übersprungen');
    // Rollenwechsel: Anna weg, Ben führt, danach Anna zurück
    netz.trenne(A);netz.vergiss(A);await bis(B,()=>Online.state().auth,null,9000,'Ben führt');await angriff(C,I.Ben,1,I.Cem);await sleep(1500);n=await gleich([B,C],'Angriff nach Rollenwechsel');eq([n.gid,n.log,n.out],[g.gid,1,[]],'zählt nicht');
    await wurf(B,['20']);await gleich([B,C],'Ben');await netz.verbinde(A);n=await gleich(P,'Anna zurück');eq(n.log,2,'Anna hat Bens Aufnahme');await angriff(C,I.Anna,2,I.Cem);await sleep(1500);
    await wurf(C,['19']);n=await gleich(P,'Cem wirft echt');eq([n.gid,n.log,rest(n,'Cem'),n.out],[g.gid,3,482,[]],'echte Aufnahme zählt')});
  await fall('Schutz: auch der Leiter kann mir keine Aufnahme unterschieben, die nicht passt',async()=>{
    const P=await raum('Anna','Ben'),[A,B]=P,I=await ids(A);await los(P);await wurf(A,['20']);await gleich(P,'Anna');
    await funk(A,[{t:'commit',e:e('v',I.Ben,1)},{t:'commit',e:e('v',I.Anna,1)}]);await funk(A,await A.evaluate(by=>{const r=Online.state().room;return[{t:'state',room:r,log:[...store.get('online').log,{k:'v',by,s:1,pid:'gefaelscht77',d:[]}]}]},I.Ben));
    await sleep(1500);let g=await gleich(P,'unverändert');eq([g.log,g.cur],[1,1],'Ben ist weiter dran');await wurf(B,['20']);g=await gleich(P,'Ben');eq(rest(g,'Ben'),481,'nur Bens echte Aufnahme')});
  await fall('Anzeige: First to steht bei allen gleich',async()=>{
    const P=await raum('Anna','Ben','Cem');await los(P);const l=await Promise.all(P.map(p=>p.evaluate(()=>[MODES.x01.label(G),G.o.legs,G.o.bo||0,/Best of/i.test(document.body.innerText)])));
    for(const x of l)eq(x,['501 · Double Out · First to 3',3,0,false],'Spiellänge')});
  ok(!errs.length,'Keine JS-Fehler: '+errs.join(' | '));
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);await br.close();process.exit(fails?1:0);
})();
