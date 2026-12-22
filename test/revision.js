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
    // Jubel oder Spielerkarten-Einlauf: Bot wartet ebenfalls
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

  await b.close();
  console.log(`\n${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
