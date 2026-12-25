// Legstand auf der Tafel: springt mit dem letzten Pfeil um, gebucht wird erst mit „Weiter“. Rückgängig oder Ändern nimmt ihn sofort zurück,
// nach „Weiter“ zählt das Leg genau einmal, auch nach dem Neuladen, mit Sätzen und online beim Gegner. Das Kamera-Handy zeigt keinen Legstand.
// Aufruf: node test/legstand.js http://localhost:8099/
const{chromium}=require('playwright'),netz=require('./online-nachbildung.js')();const U=process.argv[2]||'http://localhost:8099/';
let f=0,n=0;const eq=(a,b,t)=>{const g=JSON.stringify(a)===JSON.stringify(b);g?n++:f++;console.log((g?'  ok   ':'  FEHLER ')+t+(g?'':`: ist ${JSON.stringify(a)}, soll ${JSON.stringify(b)}`))};
(async()=>{const b=await chromium.launch(),errs=[];
  const seite=async(name,w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));p.on('dialog',d=>d.accept());
    await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false}))});
    await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online);return p};
  // Was auf der Tafel steht, je Spieler [Sätze, Legs], und was wirklich gebucht ist
  const tafel=p=>p.evaluate(()=>[...document.querySelectorAll('#scores .ps')].map(e=>[...e.querySelectorAll('.lg')].map(x=>+x.querySelector('b').textContent)));
  const buch=p=>p.evaluate(()=>[G.ps.map(q=>[...(G.o.sets?[q.sets||0]:[]),q.legs]),(G.legLog||[]).length]);
  const wurf=(p,...d)=>p.evaluate(d=>{for(const[n,m]of d)throwDart({n,m},'tap')},d);
  const aendern=(p,i,n,m)=>p.evaluate(([i,n,m])=>{sel=i;throwDart({n,m},'tap')},[i,n,m]);
  const F=[[20,3],[11,3],[14,2]],ruhe=p=>p.waitForTimeout(700);
  // Wartet bis zu 4 s, ob alle Seiten den Stand zeigen
  const alle=async(ps,t,g,was)=>{for(const[i,p]of ps.entries()){let r;for(const z=Date.now();Date.now()-z<4000;){r=[await tafel(p),await buch(p)];if(JSON.stringify(r)===JSON.stringify([t,g]))break;await p.waitForTimeout(80)}eq(r,[t,g],was+(ps.length>1?i?' (Gegner)':' (selbst)':''))}};
  const rest=(p,i,r)=>p.evaluate(([i,r])=>{G.ps[i].rem=r;updPlay();saveG()},[i,r]);
  // Ein Leg für den, der dran ist, mit allen Rückwegen. v: Stand vorher, z: Tafel mit dem letzten Pfeil, d: Stand danach
  const leg=async(ps,p,v,z,d,l,was)=>{
    await wurf(p,...F.slice(0,2));await alle(ps,v,[v,l],was+': zwei Pfeile, Stand bleibt');
    await wurf(p,F[2]);await alle(ps,z,[v,l],was+': letzter Pfeil, Tafel springt, gebucht ist nichts');
    await ruhe(p);await p.click('#bUndo');await alle(ps,v,[v,l],was+': Rückgängig, sofort zurück');
    await wurf(p,F[2]);await alle(ps,z,[v,l],was+': noch einmal getroffen');
    await aendern(p,2,14,1);await alle(ps,v,[v,l],was+': letzter Pfeil geändert, kein Finish mehr');
    await aendern(p,2,14,2);await alle(ps,z,[v,l],was+': zurückgeändert, wieder Finish');
    await aendern(p,0,1,1);await alle(ps,v,[v,l],was+': erster Pfeil geändert, kein Finish mehr');
    await aendern(p,0,20,3);await alle(ps,z,[v,l],was+': wieder Finish');
    if(ps.length<2){await p.reload();await p.waitForFunction(()=>typeof G!=='undefined'&&document.querySelector('[data-act=resume],#bNext'));if(await p.locator('[data-act=resume]').count())await p.click('[data-act=resume]');await p.waitForFunction(()=>view==='game');await alle(ps,z,[v,l],was+': neu geladen vor Weiter')}
    await ruhe(p);await p.dblclick('#bNext');await alle(ps,d,[d,l+1],was+': Doppeltipp auf Weiter, zählt genau einmal');
    for(const q of ps){await q.reload();await q.waitForFunction(()=>typeof G!=='undefined'&&window.Online&&(view==='game'||document.querySelector('[data-act=resume]')),null,{timeout:15000});if(await q.locator('[data-act=resume]').count())await q.click('[data-act=resume]');await q.waitForFunction(()=>view==='game')}
    await alle(ps,d,[d,l+1],was+': danach neu geladen')};
  const p=await seite('Maxi',390,844);
  const los=o=>p.evaluate(o=>startGame('x01',{start:501,out:2,...o},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]),o);
  console.log('1) Legs');await los({legs:3});await rest(p,0,121);await leg([p],p,[[0],[0]],[[1],[0]],[[1],[0]],0,'erstes Leg');
  await rest(p,1,121);await leg([p],p,[[1],[0]],[[1],[1]],[[1],[1]],1,'zweites Leg, Tom');
  await ruhe(p);await p.click('#bUndo');await alle([p],[[1],[1]],[[[1],[0]],1],'Weiter zurückgenommen: das Leg ist wieder offen');
  await p.click('#bUndo');await alle([p],[[1],[0]],[[[1],[0]],1],'noch einmal Rückgängig nimmt die letzte Änderung zurück, kein Finish');
  await aendern(p,0,20,3);await ruhe(p);await p.click('#bNext');await alle([p],[[1],[1]],[[[1],[1]],2],'erneut gewonnen: zählt einmal');
  console.log('2) Sätze');await los({legs:2,sets:2});await p.evaluate(()=>{G.ps[0].legs=1;G.legLog.push({p:0,darts:9,start:501})});await rest(p,0,121);
  await leg([p],p,[[0,1],[0,0]],[[0,2],[0,0]],[[1,0],[0,0]],1,'Satzgewinn');
  console.log('3) Mit der Trefferzahl überworfen');await los({legs:3});await rest(p,0,40);await wurf(p,[20,1],[20,1]);await alle([p],[[0],[0]],[[[0],[0]],0],'Null ohne Doppel ist kein Leg');
  console.log('4) Online, der Gegner sieht dasselbe');const a=await seite('Anna',390,844),c=await seite('Ben',1180,820);
  for(const sets of[0,2]){await a.evaluate(()=>go('online'));
    if(!sets){await a.click('[data-act=onCreate]');await a.waitForFunction(()=>Online.state().conn==='on');const code=await a.evaluate(()=>Online.state().code);await c.goto(U+'?join='+code);await a.waitForFunction(()=>Online.state().room.order.length===2,null,{timeout:15000})}
    else{for(const q of[a,c]){await q.evaluate(()=>{ACT.onLeave?.()});await q.waitForTimeout(500)}
      for(const q of[a,c]){await q.goto(U);await q.waitForFunction(()=>window.Online&&me())}await a.evaluate(()=>go('online'));await a.click('[data-act=onCreate]');await a.waitForFunction(()=>Online.state().conn==='on');const code=await a.evaluate(()=>Online.state().code);await c.goto(U+'?join='+code);await a.waitForFunction(()=>Online.state().room.order.length===2,null,{timeout:15000})}
    for(const[k,v]of[['start','301'],['first','list'],['clock','0'],['legs','2'],...(sets?[['sets','2']]:[])])await a.click(`[data-act=onOpt][data-k=${k}][data-v="${v}"]`);
    await a.click('[data-act=onStart]');for(const q of[a,c])await q.waitForFunction(()=>view==='game'&&G?.online);
    const auf=async(q,...d)=>{await q.waitForFunction(()=>Online.state().mine,null,{timeout:10000});await wurf(q,...d);await ruhe(q);await q.click('#bNext')},N=sets?[[0,0],[0,0]]:[[0],[0]],E=sets?[[0,1],[0,0]]:[[1],[0]];
    await auf(a,[20,3],[20,3],[20,3]);await auf(c,[1,1],[1,1],[1,1]);await a.waitForFunction(()=>Online.state().mine);
    await leg([a,c],a,N,E,E,0,sets?'online mit Sätzen':'online')}
  eq(errs,[],'keine Seitenfehler');console.log(`${n} ok, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,600));process.exit(1)});
