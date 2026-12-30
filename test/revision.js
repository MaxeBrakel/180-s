// Prüfstand Revision: Fehler, die bei der internen Durchsicht gefunden und behoben wurden.
// Lernaufnahmen-Korrektur nach 80 Aufnahmen, Bot wartet bei offenem Menü, Statistik aus Backup/Server nur als Zahl,
// keine Gedankenstriche in sichtbaren Texten, Bot-Auswahl und Bot-Spiel nach dem Entfernen der Altfassungen.
// Aufruf: python3 -m http.server 8141 &  dann  node test/revision.js [http://localhost:8141/index.html]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const URL_=process.argv[2]||'http://localhost:8141/index.html';
let fails=0,passes=0;
const ok=(c,m,x)=>{if(c){passes++;console.log('  ok  ',m)}else{fails++;console.log('  FAIL',m,x!==undefined?JSON.stringify(x):'')}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function fresh(b,ls){
  const ctx=await b.newContext({locale:'de-DE',viewport:{width:390,height:844}});
  const pg=await ctx.newPage();pg.setDefaultTimeout(60000);
  await pg.route(/three\.min\.js|supabase\.js|huggingface|cdn\./,r=>r.abort());
  pg.on('pageerror',e=>{fails++;console.log('  FAIL pageerror',e.message)});
  pg.on('dialog',d=>d.accept());
  await pg.addInitScript(ls=>{if(localStorage.getItem('180.__init'))return;localStorage.setItem('180.__init','1');
    localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));
    for(const[k,v]of Object.entries(ls||{}))localStorage.setItem(k,v)},ls||{});
  await pg.goto(URL_);
  if(!ls){await pg.waitForSelector('#eName');await pg.fill('#eName','Tester');await pg.click('[data-act=esave]')}
  await pg.waitForFunction(()=>typeof me==='function'&&me());
  return pg;
}

(async()=>{
  const b=await pw.chromium.launch();

  // 1) Lernaufnahmen: Korrektur trifft die richtige Aufnahme, auch wenn die Liste schon voll ist (80) und vorne gekürzt wird
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{SET.voice=false;
      REC.length=0;for(let i=0;i<80;i++)REC.push({id:'alt'+i,t:i,x:0,y:0,lab:'1',img:''});
      Cam.cal={area:40000};const t={x:0,y:103,img:[50,50]},h=hitAt(0,103);
      const id=recShot(t,h);
      const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name}]);
      G.turn.push({...h,src:'cam',rec:id});sel=0;throwDart({n:20,m:1,x:0,y:130},'tap');
      const shot=REC.find(q=>q.id===id);
      return{id:typeof id,len:REC.length,fix:shot&&shot.fix,last:REC[REC.length-1].id===id,wrong:REC.filter(q=>q.fix).length}});
    ok(r.id==='string'&&r.len===80&&r.last,'Lernaufnahme bekommt eine feste ID, Liste bleibt bei 80',r);
    ok(r.fix==='20'&&r.wrong===1,'Korrektur landet bei genau dieser Aufnahme',r);
    await pg.context().close()}

  // 2) Bot wirft nicht weiter, solange das Menü (Spiel pausieren) offen ist
  {const pg=await fresh(b);
    await pg.evaluate(()=>{SET.voice=false;const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'bot',bot:5,name:BOTS[5].n},{kind:'p',pid:p.id,name:p.name}]);ACT.quitGame()});
    await wait(3500);
    const a=await pg.evaluate(()=>({turn:G.turn.length,vis:G.visits.length,modal:!$('modal').hidden}));
    ok(a.modal&&a.turn===0&&a.vis===0,'Bot wartet bei offenem Menü',a);
    await pg.evaluate(()=>closeModal());await wait(4500);
    const c=await pg.evaluate(()=>({turn:G.turn.length,vis:G.visits.length}));
    ok(c.turn+c.vis>0,'Nach dem Schließen wirft der Bot weiter',c);
    // Jubel oder Spielerkarten-Einlauf: Bot wartet ebenfalls. Der echte Jubel ist aus: Warf der Bot zufällig 100 oder mehr, räumte er das nachgestellte Fenster weg
    await pg.evaluate(()=>{SET.cheer=false});
    for(const [name,on,off] of [['Jubel',()=>{const d=document.createElement('div');d.id='cheer';document.body.append(d)},()=>document.getElementById('cheer').remove()],
                              ['Einlauf (body.intro)',()=>document.body.classList.add('intro'),()=>document.body.classList.remove('intro')]]){
      await pg.evaluate(()=>{const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'bot',bot:5,name:BOTS[5].n},{kind:'p',pid:p.id,name:p.name}])});
      await pg.evaluate(on);await wait(3000);
      const h=await pg.evaluate(()=>G.turn.length+G.visits.length);ok(h===0,'Bot wartet während '+name,h);
      await pg.evaluate(off);await wait(4500);
      const g=await pg.evaluate(()=>G.turn.length+G.visits.length);ok(g>0,'Bot wirft nach '+name+' weiter',g)}
    // Bot-Auswahl zeigt die 20 Stufen (Altfassung in index.html entfernt)
    await pg.evaluate(()=>{closeModal();botModal()});
    const n=await pg.evaluate(()=>document.querySelectorAll('#modal [data-act=pickbot]').length);
    ok(n===20,'Gegnerwahl zeigt 20 Bots',n);
    await pg.context().close()}

  // 3) Statistik aus Backup/Server: bekannte Felder nur als Zahl, kein HTML aus fremden Daten
  {const evil='<img src=x onerror="window.__pwn=1">';
    const prof={id:'p1',name:'Evil',av:{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},xp:0,coins:5,own:['sh_black'],eq:{shirt:'sh_black'},
      st:{darts:evil,pts:10,v180:evil,v100:'3',hiCo:evil,best:evil,seg:{[evil]:5,T20:4,Bull:1},prac:{[evil]:3,scoring:evil,bobs:120},vb:[1,evil,3],avgs:[[1,evil]],heat:[[evil,2]],cr:{marks:evil,rounds:2},extra:{a:1}},
      hist:[],ach:{},q:null,streak:{d:'x',n:evil},botMax:evil};
    const pg=await fresh(b,{'180.profiles':JSON.stringify([prof]),'180.active':JSON.stringify('p1')});
    const r=await pg.evaluate(()=>{const st=me().st;return{v180:st.v180,v100:st.v100,darts:st.darts,seg:Object.keys(st.seg),prac:st.prac,vb:st.vb,avgs:st.avgs,heat:st.heat,cr:st.cr,co:!!st.extra,streak:me().streak.n,botMax:me().botMax,f9d:st.f9d}});
    ok(r.v180===0&&r.darts===0&&r.v100===3&&r.f9d===0,'Zahlenfelder bereinigt (fehlende ergänzt)',r);
    ok(r.seg.length===2&&r.seg.includes('T20')&&r.seg.includes('Bull'),'Feldnamen nur echte Felder',r.seg);
    ok(Object.keys(r.prac).length===2&&r.prac.scoring===0&&r.prac.bobs===120,'Trainings-Bestwerte nur als Zahl',r.prac);
    ok(r.vb.length===7&&r.vb.every(v=>typeof v==='number')&&r.avgs[0][1]===0&&r.heat[0][0]===0&&r.cr.marks===0,'Listen bereinigt',r);
    ok(r.co,'Unbekannte Felder bleiben erhalten');
    ok(r.streak===0&&r.botMax===0,'Serie und Bot-Bestwert nur als Zahl',r);
    await pg.evaluate(()=>{go('home');profTab='stats';go('profile')});await wait(300);
    ok(!(await pg.evaluate(()=>window.__pwn)),'Kein eingeschleustes HTML beim Anzeigen');
    await pg.context().close()}

  // 4) Sichtbare Texte ohne Gedankenstrich (Markenleitfaden). Ein einzelnes „–“ als Platzhalter für „kein Wert“ zählt nicht.
  {const pg=await fresh(b);
    const bad=await pg.evaluate(async()=>{SET.voice=false;const out=[];const chk=w=>{const t=document.body.innerText;for(const m of t.matchAll(/.{0,30}[^\s·Ø] [–—] [^\s·].{0,30}/g))out.push(w+': '+m[0])};
      for(const v of['home','play','train','shop','profile']){go(v);chk(v)}
      for(const t of['stats','ach','ward','hist']){profTab=t;go('profile');chk('profil/'+t)}
      settingsModal();chk('einstellungen');closeModal();botModal();chk('bots');closeModal();
      go('camera');chk('kamera');
      const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'g',name:'Gast'}]);chk('spiel');
      return out});
    ok(!bad.length,'Keine Gedankenstriche in sichtbaren Texten',bad);
    await pg.context().close()}

  // 6) Ergebnis an den Server: Bot-Stufe auf der 20er-Skala, Pfeile je Aufnahme richtig zugeordnet (auch nach frühem Überworfen)
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{SET.voice=false;const p=me();p.cloud='00000000-test';
      startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'bot',bot:5,name:BOTS[5].n}]);clearTimeout(botTimer);
      const bot=()=>{clearTimeout(botTimer);for(let k=0;k<3;k++)throwDart({n:1,m:1},'bot');next();clearTimeout(botTimer)};
      const D=(n,m)=>({n,m});
      throwDart(D(20,3),'tap');throwDart(D(20,3),'tap');next();bot();          // 120 auf 101: Überworfen nach 2 Pfeilen
      throwDart(D(20,3),'tap');throwDart(D(1,1),'tap');throwDart(D(20,1),'tap');next();bot();  // 81, Rest 20
      throwDart(D(10,2),'tap');next();                                         // Check mit 1 Pfeil
      const job=CL.queue[CL.queue.length-1],me_=job.players[0],b_=job.players[1];
      return{over:G.over,bot:b_.bot,vis:me_.visits.map(v=>v.darts.map(d=>d.n+'x'+d.m).join(' ')),bvis:b_.visits.length}});
    ok(r.over===0&&r.bot===5,'Bot-Stufe 5 wird als 5 gemeldet (nicht als 16)',r);
    ok(JSON.stringify(r.vis)===JSON.stringify(['20x3 20x3','20x3 1x1 20x1','10x2']),'Pfeile je Aufnahme richtig zugeordnet',r.vis);
    await pg.context().close()}

  // 5) Ergebnisseite bei 320 px: Match-Statistik mit 4 Spielern passt in die Breite, Name überlappt die XP-Marke nicht
  {const pg=await fresh(b);await pg.setViewportSize({width:320,height:640});
    await pg.evaluate(()=>{SET.voice=false;const pp=me();pp.name='Maximilian';startGame('x01',{start:101,out:1,legs:1},[{kind:'p',pid:pp.id,name:pp.name},{kind:'g',name:'Gast Nummer Eins'},{kind:'g',name:'Christiane'},{kind:'g',name:'Bernhard'}]);
      for(let k=0;k<12;k++){throwDart({n:20,m:1},'tap');next()}throwDart({n:20,m:2},'tap');throwDart({n:1,m:1},'tap');next()});
    await pg.waitForFunction(()=>view==='summary',null,{timeout:5000});
    const r=await pg.evaluate(()=>{const t=document.querySelector('table.ms'),s=t.closest('section'),nm=[...document.querySelectorAll('#app .card>.row>b.grow')][0];
      return{tw:t.scrollWidth,sw:s.clientWidth,doc:document.documentElement.scrollWidth,ell:nm?getComputedStyle(nm).textOverflow:null}});
    ok(r.tw<=r.sw&&r.doc<=320,'Statistik-Tabelle mit 4 Spielern passt auf 320 px',r);
    ok(r.ell==='ellipsis','Langer Name wird gekürzt statt die XP-Marke zu überdecken',r);
    await pg.context().close()}

  // 7) Einstieg: getippter Name bleibt, wenn die Anmeldung erst danach antwortet (vorher zeichnete sie den Einstieg neu und leerte das Feld)
  {const ctx=await b.newContext({viewport:{width:390,height:844}}),pg=await ctx.newPage();
    await pg.route(/three\.min\.js/,r=>r.abort());
    await pg.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:`window.supabase={createClient:()=>({auth:{getSession:()=>new Promise(r=>{window.__sess=()=>r({data:{session:null}})}),onAuthStateChange(){}},from:()=>({select:async()=>({data:[]})}),rpc:async()=>({data:null})})}`}));
    await pg.goto(URL_);await pg.waitForFunction(()=>window.__sess&&window.Nav);
    await pg.fill('#eName','Anna');await pg.evaluate(()=>{window.__in=document.getElementById('eName');__sess()});await pg.waitForFunction(()=>CL.ready);await wait(100);
    const r=await pg.evaluate(()=>{const same=window.__in.isConnected,n=document.getElementById('eName').value;go('onboard');return{same,n,n2:document.getElementById('eName').value}});
    ok(r.same&&r.n==='Anna'&&r.n2==='Anna','Name im Einstieg bleibt nach später Anmelde-Antwort und Neuzeichnen',r);
    await ctx.close()}

  // 8) Spielerkarten-Einlauf setzt body.intro, Bot wartet, danach wirft er
  {const pg=await fresh(b);
    await pg.evaluate(()=>{SET.voice=false;SET.intro=true;const p=me();startGame('x01',{start:501,out:2,legs:1},[{kind:'bot',bot:5,name:BOTS[5].n},{kind:'p',pid:p.id,name:p.name}]);PlayerCard.close();PlayerCard.intro(G,0)});
    await wait(3000);const a=await pg.evaluate(()=>({on:document.body.classList.contains('intro'),n:G.turn.length+G.visits.length}));
    ok(a.on&&a.n===0,'Bot wartet während des echten Einlaufs',a);
    await pg.evaluate(()=>PlayerCard.close());await wait(4500);
    const c=await pg.evaluate(()=>({on:document.body.classList.contains('intro'),n:G.turn.length+G.visits.length}));ok(!c.on&&c.n>0,'Nach dem Einlauf wirft der Bot',c);
    await pg.evaluate(()=>PlayerCard.showCard(me().id));ok(!(await pg.evaluate(()=>document.body.classList.contains('intro'))),'Großansicht der Karte hält das Spiel nicht an');
    await pg.context().close()}

  // 9) Regeln und Wertung
  {const pg=await fresh(b);
    const r=await pg.evaluate(()=>{SET.voice=false;SET.intro=false;SET.cheer=false;const o={},p=me(),me_={kind:'p',pid:p.id,name:p.name},D=(n,m)=>({n,m});
      startGame('x01',{start:101,out:1,legs:1},[me_,{kind:'g',name:'Gast'}]);throwDart(D(20,3),'tap');throwDart(D(20,2),'tap');throwDart(D(1,1),'tap');next();
      o.single=[G.over,p.st.coA,p.st.coH,p.st.hiCo];
      startGame('x01',{start:101,out:2,legs:1},[me_,{kind:'g',name:'Gast'}]);throwDart(D(17,3),'tap');throwDart(D(25,2),'tap');next();o.dbl=[G.over,p.st.coA,p.st.coH];
      startGame('scoring',{},[me_]);const d0=p.st.darts;throwDart(D(20,1),'tap');next();for(let k=0;k<9;k++)next();o.farm=[p.st.darts-d0,lastRes[0].xp];
      startGame('scoring',{},[me_]);for(let k=0;k<10;k++){throwDart(D(20,1),'tap');next()}o.fair=[lastRes[0].s.thrown,lastRes[0].xp>=70];
      // Erfolg mit gekürzter Auszahlung zeigt den gezahlten Betrag
      const big=ACH.find(a=>a.id==='nine');lastRes=[{pt:me_,p:p.id,s:{},xp:0,coins:0,lv0:1,lv1:1,newA:[{...big,paid:50}],qDone:[]}];o.ach=/class="chip gold">\+50</.test(vSummary())&&!/class="chip gold">\+10000</.test(vSummary());
      G=null;
      SETUP={...defSetup(),fmt:'ko',parts:Array.from({length:17},(_,i)=>({kind:'g',name:'G'+i}))};startSetup();o.ko=[T.rounds.length,/undefined/.test(vTour()),/Runde 1/.test(vTour())];T=null;
      SETUP={...defSetup(),lm:'bo',ln:5,parts:['A','B','C'].map(name=>({kind:'g',name}))};const h=vPlay();o.bo=[SETUP.lm,SETUP.ln,/data-v="bo"/.test(h)];
      SETUP={...defSetup(),lm:'bo',ln:5,parts:['A','B'].map(name=>({kind:'g',name}))};o.bo2=[/data-v="bo"/.test(vPlay()),SETUP.lm];
      return o});
    ok(JSON.stringify(r.single)==='[0,0,0,101]','Single Out: kein Treffer ohne Checkout-Versuch in der Quote',r.single);
    ok(JSON.stringify(r.dbl)==='[0,1,1]','Double Out: Versuch und Treffer gezählt',r.dbl);
    ok(r.farm[0]===3&&r.farm[1]<=10,'Leeres „Weiter“ zählt weder als geworfen noch für den Trainingsbonus',r.farm);
    ok(r.fair[0]===30&&r.fair[1],'Ehrliches Training zählt voll',r.fair);
    ok(r.ach,'Ergebnis zeigt die gezahlten Münzen eines Erfolgs');
    ok(r.ko[0]===5&&!r.ko[1]&&r.ko[2],'K.-o. mit 17 Teilnehmern ohne „undefined“',r.ko);
    ok(r.bo[0]==='ft'&&r.bo[1]===3&&!r.bo[2]&&r.bo2[0]&&r.bo2[1]==='bo','Best of nur im Duell',[r.bo,r.bo2]);
    // Speicher voll: Hinweis einmal, Lernaufnahmen werden gekürzt gespeichert
    const f=await pg.evaluate(async()=>{const n=[],t=toast;toast=m=>n.push(m);const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k==='180.rec'?v.length>2000:true)throw new DOMException('voll','QuotaExceededError');return set.call(this,k,v)};
      REC.length=0;for(let i=0;i<40;i++)REC.push({id:'r'+i,img:'x'.repeat(100)});
      try{saveG();saveG();recSave();await new Promise(r=>setTimeout(r,50))}finally{Storage.prototype.setItem=set;toast=t}
      const s=JSON.parse(localStorage.getItem('180.rec')||'[]');return{n:n.length,s:s.length,last:s.at(-1)?.id}});
    ok(f.n===1&&f.s>0&&f.last==='r39','Voller Speicher wird einmal gemeldet, neueste Lernaufnahmen bleiben',f);
    await pg.context().close()}

  // 9b) Checkout-Quiz: jeder Rest von 2 bis 170 bekommt vier verschiedene Antworten, genau eine ist richtig (170 und 167 hängten die App auf)
  {const pg=await fresh(b);
    const r=await Promise.race([pg.evaluate(()=>{const R=Math.random,val=s=>s.trim().split(' · ').reduce((a,t)=>a+(t==='Bull'?50:t==='25'?25:t[0]==='T'?3*t.slice(1):t[0]==='D'?2*t.slice(1):+t),0),bad=[];let n=0,s=7;
      try{for(let rem=2;rem<=170;rem++){if(!finish(rem,3,2)||BOGEY.includes(rem))continue;
        const q=rem<41?[.1,(rem-1.5)/39]:[.5,(rem-40.5)/130];Math.random=()=>q.length?q.shift():(s=(s*16807)%2147483647)/2147483647;
        ACT.quiz();const o=[...document.querySelectorAll('.qopt')].map(b=>b.textContent),w=+document.querySelector('.qrem').textContent;n++;
        if(w!==rem||o.length!==4||new Set(o).size!==4||o.filter(x=>val(x)===rem).length!==1)bad.push([rem,w,o])}}finally{Math.random=R;closeModal()}
      return{n,bad:bad.slice(0,3)}}),wait(30000).then(()=>({hang:true}))]);
    ok(r.n>150&&!r.bad.length,'Checkout-Quiz hängt bei keinem Rest und hat genau eine richtige Antwort',r);
    if(!r.hang)await pg.context().close()}

  // 10) Online ohne Server (Attrappe für den Kanal): Aufgabe im Cricket, Rückgängig, Neuaufbau aus dem Protokoll
  {const pg=await fresh(b);
    const r=await pg.evaluate(async()=>{SET.voice=false;SET.cheer=false;const o={},w=ms=>new Promise(r=>setTimeout(r,ms)),D=(n,m)=>({n,m}),B='bbbbbbbbbb',C='cccccccccc';let H;CL.sb={};
      window.OnlineTransport={open:(c,h)=>{H=h;return{send(){},track(){},close(){}}}};
      const begin=async opts=>{store.set('onO',{first:'list',clock:0,...opts});Online.create();H.status('SUBSCRIBED');H.pres({[B]:[{name:'Ben'}],[C]:[{name:'Cem'}]});H.msg({t:'hello',from:B,meta:{name:'Ben'}});H.msg({t:'hello',from:C,meta:{name:'Cem'}});ACT.onStart()};
      let k=0;const prop=(by,e)=>H.msg({t:'prop',from:by,gid:ON.room.gid,base:ON.log.length,e:{by,pid:'pppppppp'+(++k),...e}});
      // Cricket: Ben führt und gibt auf, Rundenlimit: Sieger muss ein verbliebener Spieler sein
      await begin({mode:'cricket',rounds:15});
      throwDart(D(1,1),'tap');next();prop(B,{k:'v',d:[D(20,3),D(20,3),D(20,3)]});prop(C,{k:'v',d:[D(19,1)]});
      o.benSc=G.ps[1].sc;prop(B,{k:'r'});
      const m=MODES.cricket.run(G,G.ps[0],[D(20,3),D(20,3)]);o.ghostPts=m.sc; // Cem hat die 20 noch offen: zählt
      for(let i=0;i<40&&G.over===null;i++){if(G.cur===0){throwDart(D(1,1),'tap');next()}else prop(C,{k:'v',d:[D(1,1)]})}
      o.crOver=G.over;
      // Alles zu, aber weniger Punkte als der Ausgestiegene: gewonnen
      const g2={cur:0,online:{seats:['a','b','c'],out:['b']},ps:[{mk:Object.fromEntries(CR.map(n=>[n,n===25?2:3])),sc:0},{mk:Object.fromEntries(CR.map(n=>[n,0])),sc:300},{mk:Object.fromEntries(CR.map(n=>[n,0])),sc:0}]};
      o.win=!!MODES.cricket.run(g2,g2.ps[0],[D(25,1)]).win;g2.online=null;o.noWin=!!MODES.cricket.run(g2,g2.ps[0],[D(25,1)]).win;
      await w(1100);Online.leave(true);
      // X01: Rückgängig nimmt den Doppel-Versuch mit zurück, Neuaufbau behält Quote und Aufnahme-Zuordnung
      await begin({mode:'x01',start:301,out:2,legs:2});
      const others=()=>{prop(B,{k:'v',d:[]});prop(C,{k:'v',d:[]})};
      for(const v of[[D(20,3),D(20,3),D(20,3)],[D(20,3),D(20,1),D(1,1)]]){v.forEach(d=>throwDart(d,'tap'));next();others()} // Rest 40
      throwDart(D(1,1),'tap');undo();o.afterUndo=JSON.stringify(G.dbl?.[0]?.[20]||[0,0]);o.turn=G.turn.length;
      throwDart(D(20,3),'tap');next();others(); // überworfen nach einem Pfeil
      o.dbl=JSON.stringify(G.dbl?.[0]?.[20]);o.u=G.visits.filter(v=>v.p===0).map(v=>v.u);
      const st=store.get('online'),live=JSON.stringify(G.ps);
      H.msg({t:'state',from:B,room:{...ON.room,ver:ON.room.ver+1},log:ON.log}); // gleicher Stand
      window.__live=live;o.saved=!!st&&ON.log.length;return o});
    ok(r.benSc===120&&r.ghostPts===60&&r.crOver!==1&&r.crOver!==null,'Cricket online: wer aufgibt, gewinnt nicht am Rundenlimit',r);
    ok(r.win&&!r.noWin,'Cricket online: Punkte des Ausgestiegenen blockieren den Sieg nicht',r);
    ok(r.afterUndo==='[0,0]'&&r.turn===0&&r.dbl==='[1,0]','Online-Rückgängig nimmt den Doppel-Versuch zurück',r);
    await pg.addInitScript(()=>{window.OnlineTransport={open:()=>({send(){},track(){},close(){}})}});
    const ps=await pg.evaluate(()=>__live);await pg.reload();await pg.waitForFunction(()=>window.Online&&G&&G.online);
    const q=await pg.evaluate(()=>({ps:JSON.stringify(G.ps),dbl:JSON.stringify(G.dbl?.[0]?.[20]),u:G.visits.filter(v=>v.p===0).map(v=>v.u)}));
    ok(q.ps===ps&&JSON.stringify(q.u)==='[3,3,1]'&&q.dbl==='[1,0]','Neuladen im Online-Spiel: gleicher Stand, Pfeile je Aufnahme und Doppelquote erhalten',{...q,r});
    await pg.context().close()}

  await b.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
