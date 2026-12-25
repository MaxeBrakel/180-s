// Prüfstand Statistik: gescriptete Spiele mit von Hand gerechneten Erwartungswerten,
// Zurück nach Spielende, abgebrochene Spiele, Gäste, mehrere Profile, kaputte/alte Speicherstände.
// Aufruf: node test/stats.js   (startet selbst einen Webserver; PORT=8109 überschreibbar)
const {chromium}=require('playwright');
const {spawn}=require('child_process');
const path=require('path');
const PORT=+(process.env.PORT||8109),URL=`http://localhost:${PORT}/index.html`;
const TIPS={home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1};
let fails=0,passes=0;
const eq=(name,got,exp)=>{const ok=JSON.stringify(got)===JSON.stringify(exp);if(ok)passes++;else{fails++;console.log(`FEHLER ${name}: erwartet ${JSON.stringify(exp)}, bekommen ${JSON.stringify(got)}`)}};
const truthy=(name,v)=>eq(name,!!v,true);

async function fresh(browser,init){
  const ctx=await browser.newContext({viewport:{width:1100,height:900},serviceWorkers:'block'});
  await ctx.addInitScript(([tips,init])=>{if(sessionStorage.getItem('__seeded'))return;sessionStorage.setItem('__seeded','1');localStorage.clear();localStorage.setItem('180.tips',JSON.stringify(tips));
    if(init)for(const[k,v]of Object.entries(init))localStorage.setItem(k,v)},[TIPS,init||null]);
  const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(String(e.stack||e).split('\n').slice(0,3).join(' | ')));
  page.on('dialog',d=>d.accept());
  await page.route(u=>!u.href.startsWith(`http://localhost:${PORT}/`),r=>r.abort());
  await page.goto(URL,{waitUntil:'domcontentloaded'});
  try{await page.waitForFunction(()=>typeof startGame==='function',null,{polling:100})}catch(e){console.log('Seite lädt nicht',errors,await page.evaluate(()=>typeof startGame+' '+document.readyState+' '+location.href));throw e}
  return{ctx,page,errors};
}
async function onboard(page,name){
  await page.fill('#eName',name);await page.evaluate(()=>document.querySelector('[data-act=esave]').click());await page.waitForFunction(()=>typeof me==='function'&&me(),null,{polling:100});
}
// Hilfsfunktionen im Browser
const HELP=()=>{
  window.__d=(n,m)=>{if(!m)return throwDart({n:0,m:0},'tap');const[x,y]=aimPoint({n,m});throwDart({...hitAt(x,y)},'tap')};
  window.__v=(...ds)=>{for(const[n,m]of ds)__d(n,m);next()};
  window.__tiles=()=>Object.fromEntries([...document.querySelectorAll('.tiles .tile')].map(t=>[t.querySelector('.label').textContent,[t.querySelector('.num').textContent,t.querySelector('small')?.textContent||'']]));
  window.__finish=()=>{if(G&&G.over!==null&&!G.rec)finishGame()};
};

(async()=>{
  const srv=spawn('python3',['-m','http.server',String(PORT)],{cwd:path.join(__dirname,'..'),stdio:'ignore'});
  for(let k=0;k<100;k++){const ok=await new Promise(r=>require('http').get(URL,res=>{res.resume();r(res.statusCode===200)}).on('error',()=>r(false)));if(ok)break;await new Promise(r=>setTimeout(r,200))}
  const browser=await chromium.launch({args:['--no-proxy-server']});
  try{
  /* ---------- 1. X01 zwei Profile, Bust, Zurück nach Spielende ---------- */
  {const{ctx,page,errors}=await fresh(browser);
    await onboard(page,'Anna');
    await page.evaluate(HELP);
    // zweites Profil anlegen
    await page.evaluate(()=>{const p=newProfile('Ben',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});P.push(p);saveP()});
    const ids=await page.evaluate(()=>P.map(p=>p.id));
    await page.evaluate(([a,b])=>startGame('x01',{start:301,out:2,legs:2},[{kind:'p',pid:a,name:'Anna'},{kind:'p',pid:b,name:'Ben'}]),ids);
    await page.evaluate(()=>{
      // Leg 1 – Anna beginnt
      __v([20,3],[20,3],[20,3]);   // A 180 -> 121
      __v([20,1],[20,1],[20,1]);   // B 60 -> 241
      __v([20,3],[20,1],[1,1]);    // A 81 -> 40
      __v([20,1],[20,1],[20,1]);   // B 60 -> 181
      __v([10,2],[19,1]);          // A D10 (20), S19 (1) -> Bust
      __v([20,1],[20,1],[20,1]);   // B 60 -> 121
      __v([20,2]);                 // A D20 Leg
      // Leg 2 – Ben beginnt
      __v([20,3],[20,3],[20,3]);   // B 180 -> 121
      next();                      // A drückt ohne Pfeile: 3x daneben
      __v([20,3],[11,3],[14,2]);   // B 121 Leg
      // Leg 3 – Anna beginnt
      __v([20,3],[20,3],[20,3]);   // A 180 -> 121
      __v([1,1],[1,1],[1,1]);      // B 3
      __d(17,3);__d(10,3);__d(20,2); // A 121 Match
    });
    await page.evaluate(()=>next()); // zählt Spiel (finishGame)
    eq('Match vorbei',await page.evaluate(()=>[G.over,G.ps[0].legs,G.ps[1].legs,G.rec]),[0,2,1,true]);
    const after1=await page.evaluate(()=>JSON.stringify(P));
    // Zurück nach gewertetem Spielende ist gesperrt; weder Zurück noch erneutes Weiter darf doppelt zählen
    await page.evaluate(()=>{go('game');undo()});
    eq('nach Zurück bleibt Spiel gewertet',await page.evaluate(()=>[G.over,G.rec]),[0,true]);
    await page.evaluate(()=>{__d(20,2);finishGame();next()});
    await page.waitForTimeout(1100);
    const st=await page.evaluate(()=>P.map(p=>({...p.st,heat:p.st.heat.length,co:undefined,coach:undefined})));
    const A=st[0],B=st[1];
    /* 18 gewertete, davon 3 ohne Wurf (weiter gedrückt): Als geworfen zählen nur echte Pfeile */eq('A Pfeile (geworfen)',A.darts,15);eq('A X01-Pfeile',A.xd,19);eq('A Punkte',A.pts,602);
    eq('A F9',[A.f9p,A.f9d],[562,18]);eq('A Checkout',[A.coH,A.coA],[2,4]);eq('A hiCo',A.hiCo,121);
    eq('A Aufnahmen',[A.v100,A.v140,A.v180,A.hiV],[3,2,2,180]);eq('A vb',A.vb,[2,1,0,1,1,0,2]);
    eq('A Legs',[A.legs,A.legsW],[3,2]);eq('A Matches',[A.m,A.w],[1,1]);eq('A best (301 zählt nicht)',A.best,0);
    eq('A Heat (ohne Auto-Pfeile)',A.heat,15);eq('A avgs',A.avgs.map(a=>a[1]),[95.1]);eq('A Doppel',A.dbl,{10:[1,0],20:[3,2]});
    eq('A seg T20',A.seg.T20,7);eq('A seg 0',A.seg['0'],3);
    eq('B Pfeile',B.darts,18);eq('B X01-Pfeile',B.xd,18);eq('B Punkte',B.pts,484);eq('B Checkout',[B.coH,B.coA],[1,1]);
    eq('B Aufnahmen',[B.v100,B.v140,B.v180,B.hiV],[2,1,1,180]);eq('B Matches',[B.m,B.w],[1,0]);eq('B Legs',[B.legs,B.legsW],[3,1]);eq('B Doppel',B.dbl,{14:[1,1]});
    eq('nach Zurück + erneutem Sieg identisch wie erste Wertung',JSON.parse(after1).map(p=>[p.st.darts,p.st.pts,p.st.m,p.st.w,p.st.coA,p.hist.length]),await page.evaluate(()=>P.map(p=>[p.st.darts,p.st.pts,p.st.m,p.st.w,p.st.coA,p.hist.length])));
    eq('A Verlauf',await page.evaluate(()=>{const h=P[0].hist[0];return[P[0].hist.length,h.res,h.avg,h.vs]}),[1,'Sieg',95.1,'Ben']);
    // Profil-Kacheln
    await page.evaluate(()=>{profTab='stats';go('profile')});
    const t=await page.evaluate(()=>__tiles());
    eq('Kachel Ø',t['Schnitt'][0],'95,1');eq('Kachel F9',t['Erste 9 Pfeile'][0],'93,7');eq('Kachel Checkout',t['Checkout'],['50,0\u00a0%','2 von 4']);
    eq('Kachel hiCo',t['Höchstes Finish'][0],'121');eq('Kachel bestes Leg',t['Bestes Leg'][0],'–');eq('Kachel hiV',t['Höchste Aufnahme'][0],'180');
    eq('Kachel 180',t['180er'][0],'2');eq('Kachel 140',t['140+'][0],'2');eq('Kachel 100',t['100+'][0],'3');
    eq('Kachel Matches',t['Matches'],['1','100\u00a0% Siege']);eq('Kachel Pfeile',t['Pfeile'][0],'15');eq('Kachel MPR',t['Cricket'][0],'–');eq('Kachel Trainings',t['Trainings'][0],'0');
    eq('Chart braucht 2 Spiele',await page.evaluate(()=>!!document.querySelector('svg.chart')),false);
    eq('Heat-Punkte',await page.evaluate(()=>document.querySelectorAll('circle[fill="#ffc93c"]').length),15);
    eq('Doppelgitter D20',await page.evaluate(()=>[...document.querySelectorAll('.dgrid > div')].find(d=>d.querySelector('b').textContent==='D20')?.textContent),'D2067%2/3');
    // Profil wechseln: Ben sehen
    await page.evaluate(()=>{active=P[1].id;saveP();go('profile')});
    const tb=await page.evaluate(()=>__tiles());
    eq('Ben Ø',tb['Schnitt'][0],'80,7');eq('Ben Matches',tb['Matches'],['1','0\u00a0% Siege']);eq('Ben Checkout',tb['Checkout'],['100,0\u00a0%','1 von 1']);
    await page.evaluate(()=>{active=P[0].id;saveP()});

    /* ---------- 2. 501 Neun-Darter gegen Gast ---------- */
    const before=await page.evaluate(()=>P.length);
    await page.evaluate(()=>startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'g',name:'Gast'}]));
    await page.evaluate(()=>{__v([20,3],[20,3],[20,3]);__v([20,1],[5,1],[1,1]);__v([20,3],[20,3],[20,3]);__v([20,1],[5,1],[1,1]);__d(20,3);__d(19,3);__d(12,2);next()});
    await page.waitForTimeout(1100);
    const a2=await page.evaluate(()=>P[0].st);
    eq('Gast legt kein Profil an',await page.evaluate(()=>[P.length,P.some(p=>p.name==='Gast')]),[before,false]);
    eq('9-Darter bestes Leg',a2.best,9);eq('9-Darter Pfeile',a2.xd,28);eq('9-Darter Punkte',a2.pts,1103);eq('hiCo 141',a2.hiCo,141);
    eq('avgs',a2.avgs.map(a=>a[1]),[95.1,167]);eq('Matches',[a2.m,a2.w],[2,2]);eq('vb',a2.vb,[2,1,0,1,1,1,4]);
    await page.evaluate(()=>go('profile'));
    eq('Chart da',await page.evaluate(()=>document.querySelectorAll('svg.chart circle').length),2);
    eq('Kachel bestes Leg',(await page.evaluate(()=>__tiles()))['Bestes Leg'][0],'9 Pfeile');

    /* ---------- 3. Cricket ---------- */
    await page.evaluate(()=>startGame('cricket',{rounds:20},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'g',name:'Gast'}]));
    await page.evaluate(()=>{__v([20,3],[19,3],[18,3]);next();__v([17,3],[16,3],[15,3]);next();__d(25,2);__d(25,2);next()});
    await page.waitForTimeout(1100);
    eq('Cricket MPR-Daten',await page.evaluate(()=>P[0].st.cr),{marks:22,rounds:3});
    eq('Cricket zählt nicht in X01-Ø',await page.evaluate(()=>[P[0].st.xd,P[0].st.darts]),[28,15+9+8]);
    await page.evaluate(()=>go('profile'));
    eq('Kachel MPR',(await page.evaluate(()=>__tiles()))['Cricket'][0],'7,33');

    /* ---------- 4. Training Scoring ---------- */
    await page.evaluate(()=>startGame('scoring',{},[{kind:'p',pid:P[0].id,name:'Anna'}]));
    await page.evaluate(()=>{for(let i=0;i<10;i++)__v([20,1],[20,1],[20,1])});
    await page.waitForTimeout(1100);
    eq('Training',await page.evaluate(()=>[P[0].st.prN,P[0].st.prac.scoring,P[0].st.xd,P[0].st.m]),[1,60,28,3]);
    await page.evaluate(()=>go('profile'));
    const t4=await page.evaluate(()=>__tiles());
    eq('Kachel Trainings',t4['Trainings'][0],'1');eq('Kachel Ø unverändert',t4['Schnitt'][0],dec3(1103/28*3));
    eq('Bestwert Scoring',await page.evaluate(()=>[...document.querySelectorAll('.kv span')].map(s=>s.textContent).join('|').includes('Scoring 30|Ø 60,0')),true);

    /* ---------- 5. Abgebrochenes Spiel zählt nicht ---------- */
    const snap=await page.evaluate(()=>JSON.stringify(P.map(p=>p.st)));
    await page.evaluate(()=>{startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'p',pid:P[1].id,name:'Ben'}]);__v([20,3],[20,3],[20,3]);__v([20,3],[20,3],[20,3]);
      startGame('cricket',{rounds:20},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'g',name:'Gast'}]);__v([20,3],[20,3],[20,3]);G=null;saveG();go('home')});
    eq('abgebrochen ohne Wertung',await page.evaluate(()=>JSON.stringify(P.map(p=>p.st))),snap);

    /* ---------- 6. Solo-X01 ist kein Match-Sieg ---------- */
    await page.evaluate(()=>startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'}]));
    await page.evaluate(()=>{__d(20,3);__d(1,1);__d(20,2);next()});
    await page.waitForTimeout(1100);
    eq('Solo: Matches/Siege unverändert, als Training gezählt',await page.evaluate(()=>[P[0].st.m,P[0].st.w,P[0].st.prN,P[0].hist[0].res]),[3,3,2,'Gecheckt']);

    /* ---------- 7. Bot schlagen ---------- */
    await page.evaluate(()=>startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'},botPart(3)]));
    await page.evaluate(()=>{__v([1,1],[1,1],[1,1]);clearTimeout(botTimer);for(let k=0;k<3;k++)throwDart({n:1,m:1},'bot');next();clearTimeout(botTimer);__d(20,3);__d(19,2);next()});
    await page.waitForTimeout(1100);
    eq('Bot-Sieg',await page.evaluate(()=>[P[0].st.m,P[0].st.w,P[0].botMax>=3]),[4,4,true]);
    eq('Bot nicht im Profil',await page.evaluate(()=>P.length),2);

    /* ---------- 8. Korrigierter Pfeil: Doppelquote ---------- */
    const dq0=await page.evaluate(()=>JSON.stringify(P[0].st.dbl));
    await page.evaluate(()=>{startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'g',name:'Gast'}]);
      __d(20,3);__d(9,1);__d(8,2);   // 101-60-9=32, D8 auf Rest 32 (Ziel D16) = 16 Rest
      sel=2;__d(16,2);next()});      // Korrektur: war doch D16 -> Checkout
    await page.waitForTimeout(1100);
    eq('Korrektur zählt als Doppeltreffer',await page.evaluate(()=>[G.over,P[0].st.dbl[16]]),[0,[...(JSON.parse(dq0)[16]||[0,0])].map(x=>x+1)]);
    // Korrektur nimmt Folgepfeile weg: D8 auf 32 (Versuch D16), D8 auf 16 (Treffer D8), dann 1. Pfeil zu D16 korrigiert -> D8-Versuch fällt weg, D16 getroffen
    await page.evaluate(()=>{startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:P[0].id,name:'Anna'},{kind:'g',name:'Gast'}]);
      __v([20,3],[9,1],[0,0]);__v([1,1],[1,1],[1,1]);__d(8,2);__d(8,2)});
    eq('vor Korrektur',await page.evaluate(()=>G.dbl[0]),{8:[1,1],16:[2,0]});  // auch der Fehlpfeil auf Rest 32 ist ein Versuch
    await page.evaluate(()=>{sel=0;__d(16,2)});
    eq('nach Korrektur',await page.evaluate(()=>[G.turn.length,G.dbl[0]]),[1,{8:[0,0],16:[2,1]}]);
    await page.evaluate(()=>{G=null;saveG()});

    eq('keine JS-Fehler (Spiele)',errors,[]);
    await ctx.close();
  }

  /* ---------- 8. Alte/kaputte Speicherstände ---------- */
  const AV=JSON.stringify({skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});
  const cases={
    'altes Profil ohne st/hist/ach':{'180.profiles':`[{"id":"a1","name":"Alt","av":${AV},"xp":12,"coins":7}]`,'180.active':'"a1"'},
    'st mit Lücken und NaN':{'180.profiles':`[{"id":"a2","name":"Kaputt","av":${AV},"xp":"x","coins":null,"own":null,"eq":null,"hist":[null,{"t":1}],"ach":null,"streak":null,
      "st":{"darts":5,"pts":"abc","xd":null,"vb":[1,2],"seg":null,"heat":"x","avgs":[[1,null],"q",[2,55.5]],"cr":null,"prac":null,"dbl":{"20":[null,1],"x":5},"co":5,"coach":7}}]`,'180.active':'"zzz"'},
    'profiles ist kein Array':{'180.profiles':'{"a":1}'},
    'profiles kaputtes JSON':{'180.profiles':'[{"id":'},
    'Profil ohne Avatar und Namen':{'180.profiles':'[null,5,{"id":"a3"}]'},
    'kaputtes laufendes Spiel':{'180.profiles':`[{"id":"a4","name":"Spieler","av":${AV}}]`,'180.game':'{"mode":"nope","ps":5}'},
    'laufendes Spiel ohne Felder':{'180.profiles':`[{"id":"a5","name":"Spieler","av":${AV}}]`,'180.game':'{"mode":"x01","ps":[{"kind":"p","pid":"a5","name":"Spieler"}]}'},
  };
  /* ---------- 9. Laufendes Training aus js/coach.js übersteht Neuladen ---------- */
  {const{ctx,page,errors}=await fresh(browser);await onboard(page,'Lena');await page.evaluate(HELP);
    await page.evaluate(()=>{startGame('seg',{n:20},[{kind:'p',pid:me().id,name:'Lena'}]);__v([20,3],[20,1],[5,1])});
    await page.reload();await page.waitForFunction(()=>typeof startGame==='function',null,{polling:100});await page.waitForTimeout(500);
    // Neuladen führt seit js/nav.js direkt zurück ins laufende Training; sonst steht auf der Startseite "Weiterspielen"
    eq('Training nach Neuladen fortsetzbar',await page.evaluate(()=>[G&&G.mode,view==='game'||!!document.querySelector('[data-act=resume]')]),['seg',true]);
    eq('Neuladen ohne JS-Fehler',errors,[]);await ctx.close()}

  for(const[name,init]of Object.entries(cases)){
    const{ctx,page,errors}=await fresh(browser,init);
    await page.evaluate(HELP);
    try{
      if(!await page.evaluate(()=>!!me()))await onboard(page,'Neu');
      await page.evaluate(()=>{go('home');profTab='stats';go('profile');profTab='hist';go('profile');profTab='ach';go('profile');profTab='stats';go('profile');go('play');go('train')});
      const t=await page.evaluate(()=>__tiles&&(go('profile'),__tiles()));
      truthy(`${name}: keine NaN-Kacheln`,!JSON.stringify(t).includes('NaN')&&!JSON.stringify(t).includes('undefined'));
      await page.evaluate(()=>{if(G&&G.over===null){go('game');G=null;saveG()}startGame('x01',{start:101,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Gast'}]);__d(20,3);__d(1,1);__d(20,2);next()});
      await page.waitForTimeout(1100);
      eq(`${name}: Spiel gezählt`,await page.evaluate(()=>[me().st.m,me().st.w,Number.isFinite(me().st.pts),Number.isFinite(me().xp),Number.isFinite(me().coins)]),[1,1,true,true,true]);
      await page.evaluate(()=>go('profile'));
      const t2=await page.evaluate(()=>__tiles());
      truthy(`${name}: Kacheln danach ohne NaN`,!JSON.stringify(t2).includes('NaN'));
      await page.reload();await page.waitForFunction(()=>typeof startGame==='function',null,{polling:100});await page.evaluate(()=>go('profile'));
    }catch(e){fails++;console.log(`FEHLER ${name}: ${String(e).split('\n')[0]}`)}
    eq(`${name}: keine JS-Fehler`,errors,[]);
    await ctx.close();
  }
  }finally{await browser.close();srv.kill()}
  console.log(`${passes} ok, ${fails} Fehler`);process.exit(fails?1:0);
})();
function dec3(v){return v.toFixed(1).replace('.',',')}
