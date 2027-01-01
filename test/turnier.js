// Turnier-Test: jede Vorlage mit 3, 5 und 8 Spielern und allein komplett bis zum Sieger, Neuladen mittendrin, Bot-Namen eindeutig und stabil,
// Legs je Runde, Endspiel, Double In, Rückgängig, Einstellungen, alte Turniere, Bot-Namen im Einzelspiel und in der Revanche, Knopfgrößen.
// Aufruf: python3 -m http.server 8105 (im Repo-Wurzelverzeichnis), dann: node test/turnier.js [url] [Ordner für Bilder]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8105/',BILD=process.argv[3]||null;
let pass=0,fail=0;const ok=(c,m,x)=>{if(c)pass++;else{fail++;console.log('  FAIL',m,x===undefined?'':JSON.stringify(x))}};
(async()=>{
  const br=await chromium.launch(),errs=[];
  async function helfer(pg){
    await pg.waitForFunction(()=>window.Nav?.state().ready&&window.Turnier&&!!me(),null,{timeout:60000});
    await pg.evaluate(()=>{
      // Wer gewinnen soll, wirft T20 und checkt, die anderen treffen nur die 1. Bots werfen ihre echten Pfeile
      window.wurf=sieg=>{const j=judge();if(j.done)return next();
        if(cur().kind==='bot')return throwDart(botWurf(G,j),'bot');
        if(j.zu)return throwDart(G.cur===sieg||G.turn.length===2?{n:20,m:2}:{n:1,m:1},'tap');
        if(G.cur!==sieg)return throwDart(j.rem>60?{n:1,m:1}:{n:0,m:0},'tap');
        const f=finish(j.rem,3-G.turn.length,G.o.out);throwDart(f?f[0]:j.rem>180?{n:20,m:3}:{n:1,m:1},'tap')};
      window.spieleBis=(sieg,stopp)=>{let n=0;while(G.over===null&&n++<30000){wurf(sieg);if(stopp&&G.visits.length>=stopp&&G.turn.length===1)return}};
      window.stand=()=>({n:T.players.slice(),pp:Object.entries(T.pp).map(([k,q])=>[k,q.name,q.kind,q.bot]),L:T.mode==='ko'?T.rounds.flat():T.games})})}
  async function neu(seed={},vp={width:390,height:844}){
    const cx=await br.newContext({viewport:vp}),pg=await cx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
    await pg.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());
    await pg.addInitScript(seed=>{const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/15,...a);const set=(k,v)=>localStorage.setItem('180.'+k,JSON.stringify(v));
      if(localStorage.getItem('180.tips'))return;
      set('tips',{home:1,game:1,play:1,shop:1,train:1,pad:1});set('settings',{voice:false,sfx:false,mini:false,cheer:false,intro:false});
      set('profiles',[{id:'p1',name:'Manni',av:{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},xp:0,coins:0,own:['sh_black','fl_basic','bd_classic'],eq:{shirt:'sh_black',flight:'fl_basic',board:'bd_classic',title:null},hist:[],ach:{},botMax:4,bm20:1}]);set('active','p1');
      for(const k in seed)set(k,seed[k])},seed);
    await pg.goto(URL,{waitUntil:'load'});await helfer(pg);return pg}
  const warte=(pg,f,a,ms=60000)=>pg.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false);
  const eind=n=>new Set(n.map(x=>x.toLowerCase())).size===n.length,J=JSON.stringify;

  async function durch(pg,id,was){
    await pg.evaluate(()=>{T=null;G=null;saveG();go('turniere')});await pg.click(`[data-act=tuStart][data-v=${id}]`);
    if(!await warte(pg,()=>view==='tour'&&!!T))return ok(false,was+': startet mit einem Tipp');
    const a=await pg.evaluate(()=>stand());
    ok(eind(a.n)&&a.pp.every(([k,n])=>k===n),was+': Namen eindeutig',a.n);
    ok(a.pp.filter(q=>q[2]==='bot').every(q=>!/\d|\(/.test(q[1])),was+': Bots haben richtige Namen',a.n);
    let k=0;for(;k<60;k++){
      if(!await warte(pg,()=>!!Turnier.sieger()||!Turnier.busy()&&!!document.querySelector('.tu-next [data-act=tplay]')))break;
      if(await pg.evaluate(()=>!!Turnier.sieger()))break;
      await pg.click('.tu-next [data-act=tplay]');await warte(pg,()=>view==='game'&&G?.over===null);
      if(k===(id==='liga'?2:0)){
        await pg.evaluate(()=>spieleBis(0,2));  // nach zwei Aufnahmen kann auch 301 noch nicht aus sein
        const f=()=>({n:G.ps.map(p=>[p.name,p.bot]),s:stand().n,g:G.visits.length,txt:document.getElementById('scores')?.textContent});const v=await pg.evaluate(f);
        await pg.reload({waitUntil:'load'});await helfer(pg);await pg.evaluate(()=>{if(view!=='game')ACT.resume()});const n=await pg.evaluate(f);
        ok(J([v.n,v.s])===J([n.n,n.s])&&n.g>=v.g&&n.n.every(x=>n.txt.includes(x[0])),was+': Neuladen mitten im Spiel behält Stand und Namen',[v,n])}
      const fm=await pg.evaluate(()=>{const f=Turnier.fmtVon(G.tag);return[f.legs,f.sets||0,G.o.legs,G.o.sets||0]});ok(fm[0]===fm[2]&&fm[1]===fm[3],was+': Spiel hat das Format der Runde',fm);
      await pg.evaluate(()=>spieleBis(Math.random()*2|0));
      if(!await warte(pg,()=>view==='summary'))return ok(false,was+': Spiel endet',await pg.evaluate(()=>[view,G?.over,G?.o]));
      await pg.click('#app [data-act=tour]')}
    await warte(pg,()=>!Turnier.busy());
    const z=await pg.evaluate(()=>({s:Turnier.sieger(),...stand(),txt:document.querySelector('.tu-sieg h2')?.textContent,plan:T.plan,r:T.rounds}));
    ok(z.s?.length===1&&z.txt===z.s[0]&&z.n.includes(z.s[0]),was+': hat genau einen Sieger',[z.s,z.txt]);
    ok(J([a.n,a.pp])===J([z.n,z.pp]),was+': Namen bleiben das ganze Turnier gleich');
    ok(z.L.every(g=>g.w&&[g.a,g.b].includes(g.w)&&(g.bye||z.n.includes(g.a)&&z.n.includes(g.b))),was+': alle Spiele entschieden');
    if(z.r)ok(z.r.every((r,i)=>r.every(g=>{const f=z.plan[Math.min(z.r.length-1-i,z.plan.length-1)],soll=f.sets||f.legs;return g.bye||Math.max(g.sa,g.sb)===soll&&Math.min(g.sa,g.sb)<soll})),was+': Ergebnisse passen zur Länge der Runde');
    else{const n=z.n.length;ok(z.L.length===n*(n-1)/2+1&&z.L[z.L.length-1].fin,was+': jeder gegen jeden plus Endspiel',z.L.length);
      ok(await pg.evaluate(()=>rrTable(T).every(r=>r.g===T.players.length-1)&&[T.games.at(-1).a,T.games.at(-1).b].join()===rrTable(T).slice(0,2).map(r=>r.n).join()),was+': die ersten zwei im Endspiel');
      ok(await pg.evaluate(()=>{const t=rrTable(T),L=T.games.filter(g=>g.w&&!g.fin),z=[...document.querySelectorAll('.tu-tab tr')].slice(1).map(r=>r.cells[4].textContent);return t.reduce((x,r)=>x+r.f,0)===L.reduce((x,g)=>x+g.sa+g.sb,0)&&t.every(r=>r.f-r.a===r.d)&&(!z.length||z.join()===t.map(r=>r.f+':'+r.a).join())}),was+': Legs in der Tabelle stimmen')}
    return{gen:k,...z}}

  console.log('1) Vorlagen bis zum Sieger');
  let pg=await neu();const G8=['Anna','Ben','Cem','Dora','Emil','Fee','Gustav'];
  const ids=await pg.evaluate(()=>Turnier.V.map(v=>v.id));
  for(const n of[1,3,5,8]){
    await pg.evaluate(l=>localStorage.setItem('180.turnLeute',JSON.stringify([{kind:'p',pid:'p1',name:'Manni'},...l.map(name=>({kind:'g',name}))])),G8.slice(0,n-1));
    await pg.reload({waitUntil:'load'});await helfer(pg);
    for(const id of ids){if(id==='solo'&&n!==1)continue;const r=await durch(pg,id,`${id} mit ${n}`);
      if(r){const soll=n>1?n:id==='liga'?5:8;ok(r.n.length===soll,`${id} mit ${n}: Feld`,r.n.length);console.log(`   ${id}: ${n===1?'1 Mensch':n+' Menschen'}, Feld ${r.n.length}, selbst gespielt ${r.gen}, Sieger ${r.s}`)}
      if(BILD&&n===1&&id==='solo')await pg.screenshot({path:BILD+'/sieger.png',fullPage:true})}}

  console.log('2) Bot-Namen');
  const nm=await pg.evaluate(()=>{const o={};o.n=BOTS.slice(1).flatMap(b=>b.namen);
    const l=[];for(let i=0;i<8;i++){SETUP={...defSetup(),parts:[{kind:'p',pid:'p1',name:'Manni'},{kind:'g',name:'gabi'},botPart(1),botPart(2),botPart(3)]};startSetup();l.push(G.ps.map(p=>p.name))}o.l=l;
    SETUP.parts=[SETUP.parts[0],botPart(7)];const v=[];for(let i=0;i<6;i++){startSetup();v.push(G.ps[1].name);if(SETUP.parts[1].name===G.ps[1].name)v.push('gleich','gleich')}o.v=v;
    const x=G.ps[1].name;const f=[];for(let i=0;i<3;i++){G.over=0;again();f.push(G.ps.find(p=>p.kind==='bot').name)}o.f=f.every(n=>n===x);
    SETUP.parts=[SETUP.parts[0],{kind:'bot',bot:5,name:'Kerstin'},{kind:'g',name:'Kerstin'}];go('play');o.gast=SETUP.parts.map(q=>q.name);return o});
  ok(nm.n.length===200&&eind(nm.n)&&nm.n.every(x=>x.length<=14),'200 verschiedene Namen, höchstens 14 Zeichen');
  ok(nm.l.every(eind)&&nm.l.every(l=>!l.slice(2).some(n=>['manni','gabi'].includes(n.toLowerCase()))),'Bots heißen nie wie Mitspieler oder andere Bots',nm.l);
  ok(eind(nm.v),'Sechs Spiele hintereinander, sechs Namen',nm.v);ok(nm.f,'Revanche: der Name bleibt');
  ok(nm.gast[1]!=='Kerstin'&&nm.gast[2]==='Kerstin','Kommt ein Gast mit dem Namen dazu, weicht der Bot aus',nm.gast);
  await pg.evaluate(()=>{T=null;G=null;saveG();go('home')});await pg.click('[data-act=botmatch]');
  const w=await pg.evaluate(()=>[...document.querySelectorAll('#modal [data-act=pickbot]')].map(b=>[+b.dataset.l,b.querySelector('b').textContent.trim(),b.dataset.n,b.textContent]));
  ok(w.length===20&&w.every(([l,t,n,x])=>t===n&&x.includes('Stufe '+l+' ')),'Auswahl zeigt 20 Stufen mit Namen');
  await pg.click('#modal [data-act=pickbot][data-l="6"]');await warte(pg,()=>view==='game');
  ok(await pg.evaluate(n=>G.ps[1].name===n&&G.ps[1].bot===6,w[5][2]),'Wer angetippt wird, spielt auch');
  const fr=await pg.evaluate(()=>{clearTimeout(botTimer);while(G.cur!==0)wurf(0);const v=me().botMax=4;spieleBis(0);return{v,over:G.over,b:me().botMax,vs:me().hist[0]?.vs,n:G.ps[1].name}});
  ok(fr.over===0?fr.b===6&&fr.vs===fr.n:fr.b===fr.v,'Freischaltung hängt an der Stufe, im Verlauf steht der gespielte Name',fr);
  await pg.context().close();

  console.log('3) Double In');
  pg=await neu();const di=await pg.evaluate(()=>{startGame('x01',{start:301,out:2,legs:2,in:2},[{kind:'g',name:'A'},{kind:'g',name:'B'}]);const o={};
    const t=(...d)=>{for(const[n,m]of d)throwDart({n,m},'tap');const j=judge();return[j.sum,j.rem,!!j.done,!!j.zu]};
    o.label=MODES.x01.label(G);o.a=t([20,3],[20,3],[20,1]);next();o.r=G.ps[0].rem;o.b=t([20,1],[16,2],[20,3]);next();o.rb=G.ps[1].rem;
    o.c=t([25,2],[20,3],[20,3]);next();o.rc=G.ps[0].rem;t([20,3]);next();o.rd=G.ps[1].rem;
    G.ps[0].rem=40;throwDart({n:20,m:2},'tap');o.win=judge().win;next();o.leg=[G.leg,G.ps.map(p=>[p.rem,!!p.drin])];
    SET.pad=true;updPlay();o.pad=!!document.getElementById('pad');o.brett=document.getElementById('board').style.display;G.ps[G.cur].drin=true;updPlay();o.pad2=!!document.getElementById('pad');G.ps[G.cur].drin=false;SET.pad=false;updPlay();
    undo();undo();o.un=[G.leg,G.ps[0].drin,G.ps[0].rem];return o});
  ok(/Double In/.test(di.label),'Regel steht in der Anzeige',di.label);ok(J([di.a,di.r])==='[[0,301,true,true],301]','Ohne Doppel zählt nichts',di.a);
  ok(di.b[0]===92&&di.rb===209,'Ab dem ersten Doppel zählt alles',di.b);ok(di.c[0]===170&&di.rc===131,'Bull öffnet auch',di.c);ok(di.rd===149,'Danach zählt jeder Pfeil',di.rd);
  ok(di.win&&di.leg[0]===1&&di.leg[1].every(x=>x[0]===301&&!x[1]),'Neues Leg: wieder erst ein Doppel',di.leg);ok(!di.pad&&!di.brett&&di.pad2,'Zahlenfeld erst, wenn das Doppel da ist',[di.pad,di.brett,di.pad2]);
  ok(di.un[0]===0&&di.un[1]===true,'Rückgängig stellt auch das Doppel wieder her',di.un);
  // Zahlenfeld gewählt, aber noch kein Doppel: Tippen auf der Tastatur bucht nichts und blendet das Brett nicht aus
  await pg.evaluate(()=>{G=null;SET.pad=true;startGame('x01',{start:301,out:2,legs:2,in:2},[{kind:'g',name:'A'},{kind:'g',name:'B'}])});await pg.keyboard.type('60');await pg.keyboard.press('Enter');await pg.waitForTimeout(300);
  const ta=await pg.evaluate(()=>{const o=[G.cur,G.log.length,G.turn.length,!!document.getElementById('pad'),document.getElementById('board').style.display];SET.pad=false;return o});ok(J(ta)==='[0,0,0,false,""]','Tastatur vor dem ersten Doppel zählt nichts',ta);
  // Der Server rechnet aus den Pfeilen: drei T20 vor dem Doppel dürfen dort keine 180 sein
  const sv=await pg.evaluate(()=>{const p=me();p.cloud='00000000-0000-4000-8000-000000000001';startGame('x01',{start:301,out:2,legs:1,in:2},[{kind:'p',pid:p.id,name:p.name},{kind:'g',name:'B'}]);
    const t=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};t([[20,3],[20,3],[20,3]]);t([[1,1],[1,1],[1,1]]);t([[20,2],[20,3],[20,3]]);t([[1,1],[1,1],[1,1]]);G.ps[0].rem=40;t([[20,2]]);
    const j=JSON.parse(localStorage.getItem('180.cq')||'[]').at(-1);p.cloud=null;return j&&[j.players[0].summary.v180,j.players[0].visits.map(v=>[v.bust,v.co])]});
  ok(J(sv)==='[0,[[true,0],[false,0],[false,40]]]','Übertragen: Aufnahme ohne Doppel zählt auch beim Server nicht',sv);
  const bi=await pg.evaluate(async()=>{const r=[];for(const b of[1,10,20]){T={mode:'ko',o:{start:301,out:2,legs:1,in:2},players:['X','Y'],pp:{X:{kind:'bot',bot:b,name:'X'},Y:{kind:'bot',bot:b,name:'Y'}},rounds:[[{a:'X',b:'Y',w:null}]]};r.push((await Turnier.simuliere(T,[0,0])).over!==null)}T=null;return r});
  ok(bi.every(Boolean),'Bots kommen mit Double In zurecht',bi);
  // Ohne Anzeige ausgespielte Spiele: gleicher Schnitt wie dieselben Duelle am Brett
  const si=await pg.evaluate(async()=>{const r=[],ps=b=>['X','Y'].map(name=>({kind:'bot',bot:b,name})),sch=l=>l.reduce((a,q)=>a+q.pts,0)/l.reduce((a,q)=>a+q.darts,0)*3;
    for(const b of[2,10,18]){const A=[],B=[];for(let i=0;i<60;i++){T={mode:'ko',o:{start:501,out:2,legs:1},players:['X','Y'],pp:{X:ps(b)[0],Y:ps(b)[1]},rounds:[[{a:'X',b:'Y',w:null}]]};A.push(...(await Turnier.simuliere(T,[0,0])).ps);
        T=null;startGame('x01',{start:501,out:2,legs:1},ps(b));clearTimeout(botTimer);spieleBis(0);B.push(...G.ps)}r.push([b,+sch(A).toFixed(1),+sch(B).toFixed(1)])}G=null;return r});
  ok(si.every(([,a,b])=>Math.abs(a-b)<b*.1),'Ausgespielte Bot-Spiele sind so stark wie am Brett',si);

  console.log('4) Ändern, Rückgängig, Zuschauen, Nochmal');
  await pg.evaluate(()=>{G=null;saveG();go('turniere')});await pg.click('[data-act=tuEdit][data-v=runde]');
  ok(await pg.evaluate(()=>view==='play'&&SETUP.fmt==='ko'&&SETUP.parts.length===8&&document.querySelectorAll('.tu-step').length===3),'Anpassen öffnet die Einstellungen');
  await pg.click('[data-act=tuPlan][data-d="0"][data-k=legs][data-s="1"]');await pg.click('[data-act=start]');await warte(pg,()=>view==='tour'&&!Turnier.busy());
  ok(await pg.evaluate(()=>T.plan[0].legs===4&&T.name==='Runde für Runde'),'Geänderte Finallänge gilt');
  await pg.click('[data-act=tuEin]');await pg.click('#modal [data-act=tuLang][data-d="0"][data-k=sets][data-s="1"]');await pg.click('#modal .btn-acc[data-act=closeM]');
  ok(await pg.evaluate(()=>T.plan[0].sets===2),'Finale lässt sich im laufenden Turnier noch ändern');
  const un=await pg.evaluate(async()=>{ACT.tplay(document.querySelector('.tu-next [data-act=tplay]'));clearTimeout(botTimer);const ich=G.ps.findIndex(p=>p.kind!=='bot'),b=1-ich;G.cur=b;Object.assign(G.ps[b],{rem:2,legs:G.o.legs-1});G.turn=[];throwDart({n:1,m:2},'bot');next();go('tour');
    while(Turnier.busy()||!Turnier.sieger())await new Promise(r=>setTimeout(r,50));const vor=Turnier.sieger();tourUndo(G);return{vor,r:T.rounds.map(r=>r.map(g=>!!g.w)),g:Turnier.sieger()}});
  ok(un.vor&&!un.g&&un.r[0].filter(x=>!x).length===1&&un.r[1].filter(x=>x).length===1&&!un.r[2][0],'Rückgängig nimmt auch spätere Bot-Spiele zurück',un);
  const alt=await pg.evaluate(()=>{G=null;const l=T.players.slice();ACT.tuNochmal();return l});await warte(pg,()=>view==='tour'&&!Turnier.busy());
  const neuN=await pg.evaluate(()=>T.players.slice());ok(eind(neuN)&&neuN.length===8&&neuN.filter(n=>alt.includes(n)).length===1,'Neues Turnier, neue Bot-Namen',[alt,neuN]);
  await pg.evaluate(()=>{T=null;SETUP={...defSetup(),start:301,fmt:'rr',end:1,plan:[{legs:2}],parts:[3,8,15,20].map(b=>botPart(b))};startSetup()});await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>T.games.every(g=>!g.w)),'Nur Bots: es wird nicht ungefragt gespielt');
  await pg.click('[data-act=tuBots]');ok(await warte(pg,()=>T.games.length===7&&T.games.slice(0,6).every(g=>g.w)&&!Turnier.busy()),'Bot-Spiele austragen');
  await pg.click('.tu-next [data-act=tplay]');ok(await warte(pg,()=>view==='summary',null,120000),'Zuschauen beim Endspiel');await pg.click('#app [data-act=tour]');ok(await pg.evaluate(()=>!!Turnier.sieger()),'Liga nur mit Bots hat einen Sieger');
  const se=await pg.evaluate(()=>{const f=(setz,parts)=>{Turnier.los({...defSetup(),start:301,out:2,fmt:'ko',lj:'plan',plan:[{legs:1}],setz,parts});return T.rounds[0].map(g=>[g.a,g.b].map(n=>T.pp[n].bot||0))};
    return[f('setz',[20,18,15,12,9,6,3,1].map(b=>botPart(b))),f('weg',[{kind:'p',pid:'p1',name:'Manni'},...[2,4,6,8,10,12,14].map(b=>botPart(b))])]});
  ok(J(se[0].map(m=>m.slice().sort((a,b)=>b-a)))==='[[20,1],[12,9],[18,3],[15,6]]','Setzliste: Stark gegen Schwach, die zwei Stärksten in verschiedenen Hälften',se[0]);
  ok(J(se[1])==='[[0,2],[4,6],[8,10],[12,14]]','Allein: die Gegner werden mit jeder Runde stärker',se[1]);
  const gl=await pg.evaluate(()=>{const f=g=>{T={mode:'rr',o:{start:501,out:2,legs:1},players:['A','B','C'],pp:{},games:g};return Turnier.sieger()};
    return[f([{a:'A',b:'B',w:'A',sa:1,sb:0,av:[40,50]},{a:'B',b:'C',w:'B',sa:1,sb:0,av:[60,40]},{a:'A',b:'C',w:'C',sa:0,sb:1,av:[45,50]}]),f([{a:'A',b:'B',w:'A',sa:1,sb:0},{a:'B',b:'C',w:'B',sa:1,sb:0},{a:'A',b:'C',w:'C',sa:0,sb:1}])]});
  ok(J(gl)==='[["B"],["A","B","C"]]','Dreifacher Gleichstand: der Schnitt entscheidet, ohne Schnitt teilen sie sich den Sieg',gl);
  // Liga über Sätze, Endspiel ohne Sätze: Das Ergebnis des Endspiels sind Legs
  const es=await pg.evaluate(()=>{const q=n=>({kind:'g',name:n});T={mode:'rr',end:true,o:{start:301,out:2,legs:1,sets:2,bo:0},plan:[{legs:2,sets:0}],players:['A','B'],pp:{A:q('A'),B:q('B')},games:[{a:'A',b:'B',w:'A',sa:2,sb:0},{a:'A',b:'B',w:null,fin:true}]};
    startGame('x01',Turnier.optsVon([1]),[q('A'),q('B')],[1]);for(let i=0;i<2;i++){G.cur=0;G.ps[0].rem=40;throwDart({n:20,m:2},'tap');next()}const g=T.games[1],r=[g.w,g.sa,g.sb];T=null;G=null;return r});
  ok(J(es)==='["A",2,0]','Liga mit Sätzen, Endspiel nach Legs: Ergebnis stimmt',es);
  await pg.context().close();

  console.log('5) Turniere aus der alten Version');
  const ich={kind:'p',pid:'p1',name:'Manni'},b=n=>({kind:'bot',bot:n,name:['','Manni (Bot)','Gabi','Rolf'][n]}),pl=(q,rem)=>({...q,rem,legs:0,pts:501-rem,darts:9,ld:9,lv:3,last:60,hc:0});
  const alteT={mode:'ko',o:{start:501,out:2,legs:2,sets:0,bo:3},players:['Manni','Manni (Bot)','Gabi','Rolf'],pp:{Manni:ich,'Manni (Bot)':b(1),Gabi:b(2),Rolf:b(3)},rounds:[[{a:'Manni',b:'Manni (Bot)',w:null},{a:'Gabi',b:'Rolf',w:'Rolf',sa:1,sb:2}],[{a:null,b:'Rolf',w:null}]]};
  const alteG={mode:'x01',o:{start:501,out:2,legs:2,sets:0,bo:3},ps:[pl(ich,300),pl(b(1),320)],cur:0,turn:[{n:20,m:1,src:'tap'}],over:null,leg:0,log:[],visits:[],legLog:[],tag:[0,0],t0:5,rec:false};
  pg=await neu({tour:alteT,game:alteG,setup:{mode:'x01',start:501,out:2,legs:1,rounds:20,fmt:'single',parts:[ich,{kind:'bot',bot:9,name:'Jens'}]}});
  let a=await pg.evaluate(()=>{go('tour');return{t:document.getElementById('app').textContent,n:T.players,g:G.ps.map(p=>p.name)}});
  ok(/Best of 3/.test(a.t)&&/Weiterspielen/.test(a.t)&&J([a.n,a.g])===J([alteT.players,['Manni','Manni (Bot)']]),'Altes K.-o.-Turnier: Stand, Format und Namen unverändert',a);
  const spiel=async()=>{await pg.click('.tu-next [data-act=tplay]');const o=await pg.evaluate(()=>{clearTimeout(botTimer);const o=G.o;spieleBis(0);return o});await warte(pg,()=>view==='summary');await pg.click('#app [data-act=tour]');return o};
  await spiel();const o2=await spiel();ok(o2.bo===3&&o2.legs===2,'Finale mit altem Format',o2);ok(await pg.evaluate(()=>!!Turnier.sieger()&&!document.querySelector('[data-act=tuNochmal]')),'Altes Turnier läuft bis zum Sieger');await pg.context().close();
  pg=await neu({tour:{mode:'rr',o:{start:501,out:1,legs:2,sets:2,bo:0},players:['Manni','Gabi','Rolf'],pp:{Manni:ich,Gabi:b(2),Rolf:b(3)},games:[{a:'Gabi',b:'Rolf',w:'Rolf',sa:0,sb:2},{a:'Manni',b:'Gabi',w:'Gabi',sa:1,sb:2},{a:'Manni',b:'Rolf',w:null}]}});
  a=await pg.evaluate(()=>{go('tour');return document.getElementById('app').textContent});ok(/First to 2 Sätze/.test(a)&&!/Endspiel/.test(a),'Alte Liga mit Sätzen, ohne Endspiel',a);
  const o3=await spiel();ok(o3.sets===2&&await pg.evaluate(()=>Turnier.sieger()?.length>=1),'Alte Liga: Sätze gelten, am Ende steht ein Sieger',o3);await pg.context().close();

  console.log('6) Niemand bleibt hängen, Startseite, schmales Handy');
  pg=await neu({},{width:320,height:640});
  const start3=()=>pg.evaluate(()=>{T=null;G=null;Turnier.los({...defSetup(),start:301,out:1,fmt:'ko',parts:['Anna','Ben','Cem'].map(name=>({kind:'g',name}))})});
  await start3();await pg.click('.tu-next [data-act=tplay]');await pg.evaluate(()=>spieleBis(0));
  ok(await pg.evaluate(()=>view==='game'&&G.over===0),'Spiel ist aus, das Ergebnis kommt erst gleich');
  await pg.reload({waitUntil:'load'});await helfer(pg);ok(await warte(pg,()=>view==='summary'),'Neuladen direkt nach dem Sieg: Ergebnis');
  ok(await pg.evaluate(()=>T.rounds.flat().filter(g=>g.w&&!g.bye).length===1),'Das Spiel zählt genau einmal');
  await pg.evaluate(()=>go('game'));ok(await warte(pg,()=>view==='summary'),'Ein beendetes Spiel führt immer zum Ergebnis');
  await start3();await pg.click('.tu-next [data-act=tplay]');const n0=errs.length;
  await pg.evaluate(()=>{const r=recordGame;recordGame=()=>{recordGame=r;throw new Error('Probe')};try{spieleBis(0)}catch{}});
  ok(await warte(pg,()=>view==='summary'),'Auch nach einem Fehler beim Werten geht es weiter',errs.slice(n0));
  // Neues Turnier, während die Bots des alten noch spielen. Der Mensch hat Freilos und wartet auf die Bots
  await pg.evaluate(()=>{const m=me(),mk=l=>({...defSetup(),start:501,out:2,legs:3,fmt:'ko',parts:[{kind:'p',pid:m.id,name:m.name},...l.map(b=>({kind:'bot',bot:b,name:'Bot'+b}))]});G=null;
    Turnier.los(mk([1,2,3,4,5,6,7]));const sh=shuffled;shuffled=l=>[...l].sort((a,b)=>(b.name||b)==='Manni'?1:-1);try{for(let i=0;i<60;i++){Turnier.los(mk([8,9]));if(T.rounds[0].some(g=>g.bye&&[g.a,g.b].includes(m.name)))break}}finally{shuffled=sh}});
  ok(await pg.evaluate(()=>T.players.length===3&&T.rounds[0].some(g=>g.bye&&[g.a,g.b].includes(me().name))),'Mensch hat Freilos');
  ok(await pg.waitForFunction(()=>T.rounds[0].every(g=>g.w),null,{timeout:60000}).then(()=>true,()=>false),'Neues Turnier: Bots spielen los, obwohl die alten noch dran waren');
  // Startseite: läuft, beendet, nichts geht verloren
  const kachel=()=>pg.evaluate(()=>{go('home');return document.querySelector('.hub-row[data-act=tour]')?.textContent});
  await start3();ok(/Laufendes Turnier/.test(await kachel()),'Startseite: Turnier läuft');await pg.evaluate(()=>go('tour'));
  for(let i=0;i<2;i++)await spiel();const k=await kachel();ok(/Turnier beendet/.test(k)&&/Sieg für/.test(k)&&!/Laufend/.test(k),'Startseite: beendet mit Sieger',k);
  await pg.evaluate(()=>{G=null;saveG()});await pg.reload({waitUntil:'load'});await helfer(pg);ok(/Turnier beendet/.test(await pg.textContent('.hub-row[data-act=tour]')),'Startseite nach Neuladen: beendet');
  if(BILD)await pg.screenshot({path:BILD+'/schmal-Start.png'});
  await pg.click('.hub-row[data-act=tour]');ok(await pg.evaluate(()=>view==='tour'&&!!document.querySelector('.tu-sieg')&&T.rounds.flat().every(g=>g.w)),'Ergebnisse sind noch da');
  // Schmales Handy: alle Runden sichtbar benannt, ein Tipp führt zum Finale
  await pg.evaluate(()=>{T=null;G=null;Turnier.los({...defSetup(),fmt:'ko',parts:[...'ABCDEFGH'].map(name=>({kind:'g',name}))});document.getElementById('rounds').scrollIntoView({block:'center'})});
  const sp=()=>pg.evaluate(()=>{const b=document.getElementById('rounds').getBoundingClientRect(),f=document.getElementById('rounds').lastElementChild.getBoundingClientRect(),c=[...document.querySelectorAll('.tu-sprung button')].map(e=>{const r=e.getBoundingClientRect();return[e.textContent,e.getAttribute('aria-pressed'),r.right<=innerWidth&&r.height>=44]});return{c,fin:f.left>=b.left-1&&f.right<=b.right+1,breit:document.documentElement.scrollWidth}});
  let q=await sp();ok(q.c.length===3&&q.c.every(x=>x[2])&&q.c[0][1]==='true'&&q.c[2][1]==='false'&&q.breit<=320,'320 px: Runden stehen über dem Plan',q);
  if(BILD)await pg.screenshot({path:BILD+'/schmal-Plan1.png'});await pg.click('.tu-sprung button:last-child');await pg.waitForTimeout(1200);
  q=await sp();ok(q.fin&&q.c[2][1]==='true','320 px: Finale ganz zu sehen',q);await pg.evaluate(()=>go('tour'));/* Die Knöpfe folgen dem Rollen, das meldet der Browser erst mit dem nächsten Bild */await pg.waitForTimeout(300);q=await sp();ok(q.fin&&q.c[2][1]==='true','320 px: Neuzeichnen springt nicht zurück',q);if(BILD)await pg.screenshot({path:BILD+'/schmal-Plan2.png'});
  await pg.setViewportSize({width:1024,height:768});/* Die Leiste geht mit dem Größenwechsel weg. Der kommt auf vollen Rechnern später als nach festen 300 ms */ok(await warte(pg,()=>innerWidth===1024&&document.querySelector('.tu-sprung').hidden,null,5000),'Tablet: alles passt, keine Leiste');await pg.context().close();

  console.log('7) Aussehen');
  for(const[n,vp]of[['handy',{width:390,height:844}],['klein',{width:360,height:640}],['tablet',{width:1024,height:768}]]){
    pg=await neu({turnLeute:[ich,...G8.slice(0,4).map(name=>({kind:'g',name}))]},vp);
    const mess=async was=>{await pg.waitForTimeout(250);const r=await pg.evaluate(()=>({b:document.documentElement.scrollWidth-innerWidth,
        k:[...document.querySelectorAll('#app .tu button,#app .tu-opt button,#modal button')].filter(b=>{const q=b.getBoundingClientRect();return q.width&&(q.height<43.5||q.width<43.5)}).map(b=>b.textContent.slice(0,20)),
        t:/undefined|NaN|\[object|[–—]/.exec([...document.querySelectorAll('.tu,.tu-opt,#modal')].map(e=>e.innerText).join())?.[0]}));
      ok(r.b<=0&&!r.k.length&&!r.t,`${n}: ${was} passt`,r);if(BILD)await pg.screenshot({path:`${BILD}/${n}-${was}.png`,fullPage:was!=='Einstellungen'})};
    await pg.evaluate(()=>go('turniere'));await mess('Vorlagen');await pg.click('[data-act=tuStart][data-v=liga]');await mess('Liga');
    await pg.evaluate(()=>go('turniere'));await pg.click('[data-act=tuFeld][data-n="16"]');await pg.click('[data-act=tuStart][data-v=buehne]');await warte(pg,()=>!Turnier.busy());await mess('Buehne16');
    await pg.click('[data-act=tuEin]');await mess('Einstellungen');await pg.evaluate(()=>{closeModal();SETUP={...T.setup};go('play')});await mess('Anpassen');await pg.evaluate(()=>go('home'));await mess('Start');await pg.context().close()}
  ok(!errs.length,'Keine Skriptfehler',errs.slice(0,5));
  await br.close();console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
