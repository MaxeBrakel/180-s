// Bot-Test: Namen, Umbenennung alter Spielstände, Average je Stufe, Zielwahl, Cricket, alle Spielarten ohne Hänger,
// Ablauf mit echten Timern (Menü, Jubel, Einlauf, Zurück, Aufgeben, Neuladen, zwei Bots, Turnier).
// Aufruf: python3 -m http.server 8114 (im Repo-Wurzelverzeichnis), dann: node test/bots.js [url] [legs je Stufe]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8114/',LEGS=+(process.argv[3]||800);
let pass=0,fail=0;
const ok=(c,m,x)=>{if(c)pass++;else{fail++;console.log('  FAIL',m,x===undefined?'':JSON.stringify(x))}};
const OLD=['Kneipen-Kalle','Tresen-Trude','Stammtisch-Sepp','Dosen-Doris','Vereins-Vera','Hobby-Holger','Kreisliga-Kurt','Bezirks-Berta','Liga-Lutz','Landes-Lena','Aufsteiger-Ali','Profi-Paula','Tour-Toni','Oche-Olli','Bühnen-Bea','Major-Mia','Finale-Finn','Weltklasse-Wanda','Maestro-Mats','Die Legende'];

(async()=>{
  const br=await chromium.launch(),errs=[];
  async function fresh(speed=1,seed={}){const cx=await br.newContext(),pg=await cx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
    await pg.route(u=>!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.href),r=>r.abort());
    await pg.addInitScript(([sp,seed])=>{const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/sp,...a);
      if(!localStorage.getItem('180.tips')){localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1}));
        localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}));for(const k in seed)localStorage.setItem('180.'+k,JSON.stringify(seed[k]))}},[speed,seed]);
    await pg.goto(URL,{waitUntil:'load'});await pg.waitForFunction(()=>window.Nav||document.readyState==='complete');await pg.waitForTimeout(700);
    if(!await pg.evaluate(()=>!!me())){await pg.fill('#eName','Tester');await pg.click('[data-act=esave]');await pg.waitForFunction(()=>!!me());await pg.waitForTimeout(300)}
    return pg}
  const until=(pg,f,ms=20000,a)=>pg.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false);

  let pg=await fresh();
  console.log('1) Namen');
  const n=await pg.evaluate(()=>{botModal();const t=document.getElementById('modal').textContent;closeModal();return{l:BOTS.slice(1).map(b=>b.n),d:BOTS.slice(1).map(b=>b.d),t,ach:ACH.map(a=>a.d).join()+QPOOL.map(q=>q.t).join(),lvl:BOTS.slice(1).map(b=>+b.a.slice(1))}});
  ok(n.l.length===20&&new Set(n.l).size===20,'20 verschiedene Namen',n.l);
  ok(n.l.every(x=>x.length<=14),'Höchstens 14 Zeichen');
  ok(!OLD.some(o=>(n.t+n.ach+n.l.join()).includes(o)),'Keine alten Namen in Auswahl, Aufgaben, Erfolgen');
  ok(n.d.every(x=>x.length<=60&&!/[–—]/.test(x)),'Eigenart kurz und ohne Gedankenstrich',n.d.filter(x=>x.length>60));

  // Ab hier ohne Anzeige und Speichern: nur Regeln, Zielwahl und Streuung
  await pg.evaluate(()=>{window.go0=go;botTick=()=>{};throwDart=d=>{G.turn.push(d)};updPlay=()=>{};say=()=>{};
    next=()=>{const j=judge(),p=cur();MODES[G.mode].apply(G,p,j);G.turn=[]};
    window.mk=(mode,o,ls,hc)=>{G=newGame(mode,o,ls.map((l,i)=>({...botPart(l),hc:hc?.[i]||0})));MODES[mode].init(G);return G};
    window.run=(max=8000)=>{let n=0;while(G.over===null&&n++<max)botStep();return G.over!==null}});

  console.log(`2) Average je Stufe (${LEGS} Legs 501 Double Out)`);
  const A=[];for(let l=1;l<=20;l++)A.push(await pg.evaluate(([l,N])=>{let p=0,d=0,a=0,h=0,open=0;for(let i=0;i<N;i++){mk('x01',{start:501,out:2,legs:1},[l]);if(!run())open++;p+=G.ps[0].pts;d+=G.ps[0].darts;for(const v of G.visits){a+=v.coA;h+=v.coH}}return{l,avg:p/d*3,co:h/a*100,dl:d/N,open}},[l,LEGS]));
  A.forEach((x,i)=>{const w=n.lvl[i];console.log(`   Stufe ${x.l}: angezeigt ${w}, gemessen ${x.avg.toFixed(1)}, Checkout ${x.co.toFixed(1)} %, ${x.dl.toFixed(1)} Pfeile/Leg`);
    ok(Math.abs(x.avg-w)<Math.max(2,w*.05),`Stufe ${x.l}: Average passt`,[w,x.avg]);ok(!x.open,`Stufe ${x.l}: jedes Leg endet`);
    if(i)ok(x.avg>A[i-1].avg,`Stufe ${x.l} stärker als ${x.l-1}`,[A[i-1].avg,x.avg])});
  ok(A[0].co>2&&A[0].co<12&&A[19].co>40&&A[19].co<60,'Checkout-Quote im üblichen Rahmen',[A[0].co,A[19].co]);

  console.log('3) Zielwahl X01');
  const z=await pg.evaluate(()=>{const bad=[],aim=(r,k,out,l,opp=501)=>{mk('x01',{start:501,out,legs:1},[l,1]);G.ps[0].rem=r;G.ps[1].rem=opp;G.turn=Array.from({length:3-k},()=>({n:0,m:0}));return botAim(G,judge())};
    for(const l of[1,5,10,15,20])for(const out of[1,2,3])for(let r=out===1?1:2;r<=260;r++)for(let k=1;k<=3;k++)for(let i=0;i<3;i++){const t=aim(r,k,out,l),x=r-val(t);
      if(!t||x<0||x===0&&!outOk(out,t)||x===1&&out!==1)bad.push(`Stufe ${l} out ${out} Rest ${r} Pfeile ${k}: ${lab(t)}`)}
    const rnd=Math.random;Math.random=()=>.9;const o={bad,
      r1:[[45,1],[57,1],[41,1],[3,1],[60,1]].map(([r,k])=>{const x=r-val(aim(r,k,2,10));return x<=40&&x%2===0}),
      top:[170,167,160,121,100,61,40,32].map(r=>[r,lab(aim(r,3,2,20)),lab(finish(r,3,2)[0])]),
      lay:lab(aim(50,1,2,5,501)),go:lab(aim(50,1,2,5,40)),
      bog:[180,179,183,186].map(r=>r-val(aim(r,1,2,20))),
      so:lab(aim(20,3,1,10)),mo:lab(aim(60,3,3,20))};Math.random=rnd;return o});
  ok(!z.bad.length,'Nie ein Ziel, das überwirft oder Rest 1 lässt',z.bad.slice(0,8));
  ok(z.r1.every(Boolean),'Letzter Pfeil unter 60 stellt ein Doppel',z.r1);
  ok(z.top.every(x=>x[1]===x[2]),'Starker Bot spielt die üblichen Wege',z.top);
  ok(z.lay!=='Bull'&&z.go==='Bull','Rest 50, ein Pfeil: stellen, wenn Zeit ist; Bull, wenn der Gegner auf Doppel steht',[z.lay,z.go]);
  ok(z.bog.every(r=>![159,162,163,165,166,168,169].includes(r)),'Stellt keine Bogey-Zahl',z.bog);
  ok(z.so==='20'&&z.mo==='T20','Single Out und Master Out',[z.so,z.mo]);

  console.log('4) Cricket');
  const c=await pg.evaluate(()=>{const T=(m0,s0,m1,s1,rounds=0)=>{mk('cricket',{rounds:20},[10,10]);const f=a=>Object.fromEntries(CR.map((n,i)=>[n,a[i]]));Object.assign(G.ps[0],{mk:f(m0),sc:s0,rounds});Object.assign(G.ps[1],{mk:f(m1),sc:s1,rounds});return lab(botAim(G,judge()))};
    return{start:T([0,0,0,0,0,0,0],0,[0,0,0,0,0,0,0],0),lead:T([3,0,0,0,0,0,0],20,[0,0,0,0,0,0,0],0),back:T([3,0,0,0,0,0,0],0,[0,3,0,0,0,0,0],38),
      dead:T([3,1,0,0,0,0,0],20,[3,3,0,0,0,0,0],0),bull:T([3,3,3,3,3,3,1],60,[3,0,0,0,0,0,0],20),pts:T([3,3,3,3,3,3,3],0,[3,3,1,0,0,0,0],50),last:T([3,0,0,0,0,0,0],40,[0,3,0,0,0,0,0],40,19)}});
  ok(c.start==='T20'&&c.lead==='T19','Beginnt auf der 20, in Führung geht es weiter mit Zumachen',c);
  ok(c.back==='T20'&&c.pts==='T18'&&c.last==='T20','Hinten oder am Rundenlimit gleichauf: punkten, wo der Gegner offen ist',c);
  ok(c.dead==='T18'&&c.bull==='Bull','Tote Zahlen zuletzt, am Ende das Bull',c);
  const cw=await pg.evaluate(()=>{const N=botAim,O=(G,j)=>{for(const n of CR)if(j.mk[n]<3)return{n,m:n===25?2:3};const o=CR.find(n=>G.ps.some((q,i)=>i!==G.cur&&q.mk[n]<3));return{n:o??20,m:o===25?2:3}};
    let w=0;for(let i=0;i<600;i++){mk('cricket',{rounds:20},[10,10]);botAim=(G,j)=>(G.cur===i%2?N:O)(G,j);run();if(G.over===i%2)w++}botAim=N;return w/600});
  ok(cw>.53,'Gewinnt öfter als reines Zumachen der Reihe nach',cw);

  console.log('5) Alle Spielarten enden');
  const h=await pg.evaluate(()=>{const r=[];const t=(m,o,l,hc)=>{for(let i=0;i<8;i++){mk(m,o,l,hc);if(!run(40000))r.push([m,o,l])}};
    for(const start of[301,501,701])for(const out of[1,2,3])for(const l of[[1],[1,20],[3,8,14],[2,6,12,18]])t('x01',{start,out,legs:2},l);
    t('x01',{start:501,out:2,legs:2,sets:2},[4,16]);t('x01',{start:501,out:2,legs:3,bo:5,sets:3},[9,10,11]);t('x01',{start:301,out:2,legs:1},[1,20],[200,0]);
    for(const l of[[1,1],[1,20],[5,10,15],[1,7,13,19],[1,2,3,4,5,6,7,8]])for(const rounds of[15,20,25])t('cricket',{rounds},l);return r});
  ok(!h.length,'Kein Spiel bleibt hängen',h);
  await pg.context().close();

  console.log('6) Ablauf mit Timern');
  pg=await fresh(12);
  await pg.evaluate(()=>{window.parts=(...l)=>l.map(x=>x?botPart(x):{kind:'p',pid:me().id,name:me().name});window.st=()=>JSON.stringify([G.cur,G.turn.length,G.visits.length]);startGame('x01',{start:501,out:2,legs:1},parts(3,0))});
  ok(await until(pg,()=>G.cur===1&&G.visits.length===1),'Bot beginnt und gibt ab');
  const freeze=async(on,off,m)=>{await pg.evaluate(()=>{startGame('x01',{start:501,out:2,legs:1},parts(3,0))});await until(pg,()=>G.turn.length===1);await pg.evaluate(on);const a=await pg.evaluate(()=>st());await pg.waitForTimeout(700);const b=await pg.evaluate(()=>st());ok(a===b,m+': Bot wartet',[a,b]);await pg.evaluate(off);ok(await until(pg,()=>G.cur===1),m+': danach geht es weiter')};
  await freeze(()=>openModal('<h2>x</h2>'),()=>closeModal(),'Menü');
  await freeze(()=>{const d=document.createElement('div');d.id='cheer';document.body.append(d)},()=>document.getElementById('cheer').remove(),'Jubel');
  await freeze(()=>document.body.classList.add('intro'),()=>document.body.classList.remove('intro'),'Einlauf');
  await freeze(()=>{const d=document.createElement('div');d.id='pcStage';document.body.append(d)},()=>document.getElementById('pcStage').remove(),'Spielerkarte');
  await freeze(()=>go('home'),()=>go('game'),'Startseite und zurück');
  await pg.evaluate(()=>{for(const d of[1,1,1])throwDart({n:20,m:d},'tap');next()});await until(pg,()=>G.cur===0&&G.turn.length===2);
  const u=await pg.evaluate(()=>{undo();return[G.cur,G.turn.length,G.visits.length]});ok(u[0]===1&&u[1]===3,'Rückgängig im Bot-Zug führt zur eigenen Aufnahme',u);
  await pg.evaluate(()=>{next()});ok(await until(pg,()=>G.cur===1&&G.visits.length===3),'Nach dem Rückgängig wirft der Bot wieder');
  await pg.evaluate(()=>{for(let i=0;i<3;i++)throwDart({n:1,m:1},'tap');next()});await until(pg,()=>G.turn.length===1);
  await pg.evaluate(()=>ACT.abort());await pg.waitForTimeout(400);ok(await pg.evaluate(()=>G===null&&view==='home'),'Aufgeben mitten im Bot-Zug');
  await pg.evaluate(()=>startGame('x01',{start:501,out:2,legs:1},parts(3,0)));await pg.waitForFunction(()=>{if(G.turn.length!==2)return false;openModal('<h2>x</h2>');return true},null,{polling:5});
  // Die Ansicht „Spiel“ öffnet sich nach dem Neuladen von selbst, der Bot darf also sofort weiterwerfen
  const t2=await pg.evaluate(()=>G.turn.map(lab).join());await pg.reload({waitUntil:'load'});await pg.waitForFunction(()=>window.Nav&&G);await pg.evaluate(()=>{if(view!=='game')ACT.resume()});
  ok(await until(pg,()=>G.cur===1&&G.visits.length===1),'Nach dem Neuladen wirft der Bot weiter');
  const t3=await pg.evaluate(()=>G.log.map(lab).join());ok(t3.startsWith(t2)&&t3.split(',').length===3,'Seine Pfeile von vor dem Neuladen zählen weiter',[t2,t3]);
  await pg.evaluate(()=>{startGame('x01',{start:301,out:1,legs:1},[botPart(12),botPart(18)])});
  await until(pg,()=>G.visits.length>=3&&G.turn.length===2);const s2=await pg.evaluate(()=>{const v=G.visits.length;undo();return[v,G.visits.length,G.turn.length]});ok(s2[1]>=s2[0]-1&&s2[2]===0,'Zwei Bots: Rückgängig nimmt eine Aufnahme zurück, nicht das ganze Spiel',s2);
  ok(await until(pg,()=>G.over!==null&&view==='summary',60000),'Zwei Bots spielen bis zum Ergebnis');

  console.log('7) Turnier mit Bots und gleichen Namen');
  const dup=await pg.evaluate(()=>{SETUP={...defSetup(),start:301,out:1,fmt:'ko',lm:'ft',ln:1,sets:0,parts:[{kind:'g',name:BOTS[1].n},botPart(1),botPart(2),botPart(3)]};startSetup();return{p:T.players,k:Object.keys(T.pp).length,b:Object.values(T.pp).filter(q=>q.kind==='bot').length}});
  ok(new Set(dup.p).size===4&&dup.k===4&&dup.b===3,'Gast heißt wie ein Bot: Namen bleiben eindeutig',dup);
  const kt=await pg.evaluate(()=>{SETUP={...SETUP,parts:[botPart(1),botPart(5),botPart(12),botPart(20)]};startSetup();return T.players});ok(kt.length===4,'K.-o.-Turnier nur mit Bots startet',kt);
  for(const t of['0,0','0,1','1,0']){await pg.evaluate(t=>tplay(t),t);ok(await until(pg,()=>G.over!==null&&view==='summary',60000),'Turnierspiel '+t+' endet')}
  ok(await pg.evaluate(()=>!!T.rounds[1][0].w),'Turnier hat einen Sieger');
  await pg.context().close();

  console.log('8) Alte Spielstände');
  const prof={id:'p1',name:'Manni',av:{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},xp:0,coins:0,own:['sh_black','fl_basic','bd_classic'],eq:{shirt:'sh_black',flight:'fl_basic',board:'bd_classic',title:null},hist:[{t:1,mode:'x01',label:'501',res:'Sieg',avg:50,vs:'Liga-Lutz, Anna'}],ach:{},botMax:9,bm20:1};
  const bot=(b)=>({kind:'bot',bot:b,name:OLD[b-1]}),pl=(q,rem)=>({...q,rem,legs:0,pts:501-rem,darts:9,ld:9,lv:3,last:60,hc:0});
  const me={kind:'p',pid:'p1',name:'Manni'},g=tag=>({mode:'x01',o:{start:501,out:2,legs:1},ps:[pl(me,300),pl(bot(1),320)],cur:1,turn:[],over:null,leg:0,log:[],visits:[],legLog:[],tag,t0:5,rec:false,bs:{1:{f:1,z:0,bx:0,by:0,v:-1,pr:{nv:1,hs:.1,sl:.01}}}});
  const store=k=>pg.evaluate(()=>({g:G?.ps.map(p=>p.name),t:T&&{p:T.players,k:Object.keys(T.pp),r:T.rounds.flat().map(m=>[m.a,m.b,m.w])},s:SETUP.parts.map(q=>q.name),h:P[0].hist[0].vs,home:document.getElementById('app').textContent,bm:P[0].botMax}));
  pg=await fresh(12,{profiles:[prof],active:'p1',setup:{mode:'x01',start:501,out:2,legs:1,rounds:20,fmt:'single',parts:[me,bot(9)]}});
  const keys=await pg.evaluate(()=>Object.keys(localStorage));
  let s=await pg.evaluate(()=>P.length&&P[0].id==='p1');ok(s,'Testprofil geladen',keys);
  if(s){s=await store();const nm=await pg.evaluate(()=>BOTS.map(b=>b&&b.n));
    ok(s.s[1]===nm[9]&&!s.home.includes('Liga-Lutz'),'Gespeichertes Setup und Startseite mit neuem Namen',s.s);ok(s.h===nm[9]+', Anna'&&s.bm===9,'Verlauf umbenannt, Bestwert bleibt',s.h);await pg.context().close();
    const T0={mode:'ko',o:{start:501,out:2,legs:1},players:['Manni',OLD[0],OLD[7],OLD[19]],pp:{Manni:me,[OLD[0]]:bot(1),[OLD[7]]:bot(8),[OLD[19]]:bot(20)},rounds:[[{a:'Manni',b:OLD[0],w:null},{a:OLD[7],b:OLD[19],w:OLD[19],sa:0,sb:1}],[{a:null,b:OLD[19],w:null}]]};
    pg=await fresh(12,{profiles:[prof],active:'p1',setup:{mode:'x01',start:501,out:2,legs:1,rounds:20,fmt:'ko',parts:[me,bot(1)]},tour:T0,game:g([0,0])});s=await store();
    ok(s.g&&s.t&&s.g[1]===nm[1]+' (Bot)'&&s.t.p.includes(s.g[1])&&s.t.k.includes(s.g[1])&&s.t.r[0][1]===s.g[1]&&s.t.r[1][2]===nm[20],'Laufendes Turnierspiel samt Plan umbenannt, Spieler heißt zufällig wie der Bot',s);
    await pg.evaluate(()=>{G.ps[1].rem=20;G.o.out=1;ACT.resume()});ok(await until(pg,()=>G.cur===0||G.over!==null),'Altes Spiel läuft weiter');
    await pg.evaluate(()=>{if(G.over===null){G.cur=0;G.turn=[];G.ps[0].rem=20;throwDart({n:20,m:1},'tap');next()}});ok(await until(pg,()=>T.rounds[0][0].w&&T.rounds[1][0].a===T.rounds[0][0].w),'Ergebnis landet im Turnierplan')}
  await pg.context().close();
  ok(!errs.length,'Keine Skriptfehler',errs.slice(0,5));
  await br.close();console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
