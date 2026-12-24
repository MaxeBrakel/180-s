// X01-Regeltest: Out-Varianten, Überworfen, Checkout-Wege, Averages, Legs/Sätze, Anwurf, Vorgabe,
// Zahleneingabe, Zurück über Leg-/Satzgrenzen.
// Aufruf: python3 -m http.server 8103 (im Repo-Wurzelverzeichnis), dann: node test/x01rules.js [url]
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8103/';
let pass=0,fail=0;const fails=[];
function ok(c,msg){if(c)pass++;else{fail++;fails.push(msg);console.log('  FAIL',msg)}}
function eq(a,b,msg){ok(JSON.stringify(a)===JSON.stringify(b),`${msg}: erwartet ${JSON.stringify(b)}, ist ${JSON.stringify(a)}`)}

(async()=>{
  const br=await chromium.launch();const pg=await br.newPage();pg.setDefaultTimeout(180000);const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));pg.on('crash',()=>console.log('  (Seite abgestürzt – Speicher?)'));
  await pg.route(u=>!/^https?:\/\/localhost/.test(u.href),r=>r.abort());
  await pg.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))});
  await pg.goto(URL);await pg.waitForLoadState('networkidle');await pg.waitForTimeout(800);
  await pg.locator('#eName').fill('Tester',{timeout:60000});await pg.click('[data-act=esave]');await pg.waitForTimeout(400);
  // Hilfsfunktionen im Browser (Ergebnisseite mit 3D-Jubel wird übersprungen – spart Speicher, ist nicht Teil der Regeln)
  await pg.evaluate(()=>{const _go=go;go=function(v,a){if(v==='summary')return;return _go(v,a)};window.confetti=()=>{};
    window.tD=s=>{if(s==='M')return{n:0,m:0};if(s==='B'||s==='DB')return{n:25,m:2};if(s==='SB')return{n:25,m:1};
      const m={S:1,D:2,T:3}[s[0]];return m?{n:+s.slice(1),m}:{n:+s,m:1}};
    window.tP=()=>[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:'Gast'}];
    window.tV=(...ss)=>{for(const s of ss)throwDart(tD(s),'pad');if(G.over===null&&G.turn.length&&judge().done)next()};
    window.tS=()=>({cur:G.cur,leg:G.leg,set:G.set||0,over:G.over,turn:G.turn.length,ps:G.ps.map(p=>({rem:p.rem,legs:p.legs,sets:p.sets||0,darts:p.darts,pts:p.pts}))});
  });
  const E=(f,...a)=>pg.evaluate(f,...a);

  console.log('1) Checkout-Wege 2..170 gegen Brute Force');
  const r1=await E(()=>{
    const darts=[{n:0,m:0}];for(let n=1;n<=20;n++)for(let m=1;m<=3;m++)darts.push({n,m});darts.push({n:25,m:1},{n:25,m:2});
    const res=[];
    for(const out of[1,2,3]){
      // erreichbar in genau k Pfeilen (k-1 beliebig ohne vorzeitiges Ende, letzter Pfeil erfüllt Out)
      const can=k=>{const s=new Set();const last=darts.filter(d=>d.m&&outOk(out,d));
        const pre=k===1?[0]:k===2?darts.map(val):darts.flatMap(a=>darts.map(b=>val(a)+val(b)));
        for(const p of pre)for(const l of last)s.add(p+val(l));return s};
      for(let k=1;k<=3;k++){const set=can(k);
        for(let rem=0;rem<=185;rem++){const f=finish(rem,k,out);const exp=rem>=1&&set.has(rem);
          // 2-Pfeil-Restriktion: nach Pfeil 1 darf bei Double/Master nicht 1 übrig bleiben – deckt Brute Force ab, da Rest>=2 nötig
          if(!!f!==exp){res.push(`out${out} k${k} rem${rem}: finish=${f?f.map(lab).join(','):null}, erwartet ${exp?'Weg':'keinen'}`);continue}
          if(f){const j=x01run(G||{},rem,f,out);if(!j.win||f.length>k)res.push(`out${out} k${k} rem${rem}: Weg ${f.map(lab).join(',')} checkt nicht (${JSON.stringify(j)})`)}}}}
    return res});
  r1.slice(0,30).forEach(m=>ok(false,m));ok(r1.length===0,`Checkout-Wege: ${r1.length} Abweichungen`);
  const bog=await E(()=>[159,162,163,165,166,168,169].map(r=>finish(r,3,2)));
  eq(bog,[null,null,null,null,null,null,null],'Bogey-Zahlen ohne Weg');
  eq(await E(()=>[170,167,164,161,160].map(r=>finish(r,3,2)&&finish(r,3,2).map(lab).join(' '))),
     await E(()=>[170,167,164,161,160].map(r=>finish(r,3,2).map(lab).join(' '))),'170/167/164/161/160 checkbar');
  eq(await E(()=>finish(170,3,2).map(lab)),['T20','T20','Bull'],'170 = T20 T20 Bull');
  eq(await E(()=>[[131,3],[130,3],[129,3],[125,3],[121,3],[110,3],[107,3],[101,3],[100,3],[99,3],[90,3],[65,3],[61,3],[101,2],[98,2],[131,2]].map(([r,k])=>{const f=finish(r,k,2);return f?f.map(lab).join(' '):null})),
    ['T20 T13 D16','T20 T18 D8','T19 T16 D12','25 T20 D20','T20 T11 D14','T20 10 D20','T19 10 D20','T20 9 D16','T20 D20','T19 10 D16','T18 D18','25 D20','T15 D8','T17 Bull','T20 D19',null],'Profi-Wege (Double Out)');
  const pro=await E(()=>{const r=[];for(let x=99;x<=170;x++){const f=finish(x,3,2);if(f&&f[0].n!==20&&f[0].n!==19&&!(x<=129))r.push(x+':'+f.map(lab).join(' '))}return r});
  eq(pro,[],'Ab 130 beginnt jeder Weg mit T20/T19');
  eq(await E(()=>[finish(1,3,2),finish(1,3,3),finish(1,1,1)&&finish(1,1,1).length]),[null,null,1],'Rest 1');
  eq(await E(()=>finish(180,3,3).map(lab)),['T20','T20','T20'],'Master Out 180');

  console.log('2) Überworfen-Regeln (x01run)');
  const b=await E(()=>{const r=(rem,ss,out)=>{const j=x01run(null,rem,ss.map(tD),out);return j.win?'win':j.bust?'bust:'+j.rem:'rem:'+j.rem};
    return{s1:r(20,['S20'],1),d1:r(20,['S20'],2),d2:r(20,['D10'],2),d3:r(21,['S20'],2),d4:r(21,['S20'],1),d5:r(20,['T20'],2),
      m1:r(60,['T20'],3),m2:r(21,['S20'],3),m3:r(50,['B'],3),m4:r(25,['SB'],3),m5:r(25,['SB'],1),d6:r(50,['B'],2),d7:r(40,['S20','D10'],2),
      d8:r(32,['S16','S15'],2),d9:r(32,['S16','S16'],2)}});
  eq(b,{s1:'win',d1:'bust:20',d2:'win',d3:'bust:21',d4:'rem:1',d5:'bust:20',m1:'win',m2:'bust:21',m3:'win',m4:'bust:25',m5:'win',d6:'win',d7:'win',d8:'bust:32',d9:'bust:32'},'Bust-Regeln');

  console.log('3) Spielablauf, Bust-Zählung, Averages');
  const g1=await E(()=>{startGame('x01',{start:101,out:2,legs:1},tP());
    tV('T20','S20','S1'); // P0: 101-81=20
    tV('S20','S20','S20'); // P1: 41
    const a=tS();
    tV('S20'); // P0 auf 0 mit Single -> Bust
    const b=tS();
    tV('M','M','M'); // P1
    tV('S10','D5'); // P0 checkt 20 mit 2 Pfeilen
    const c=tS();const st=gameStats(G,0);return{a,b,c,avg:+st.avg.toFixed(2),f9:+st.f9.toFixed(2),darts:st.darts,coA:st.coA,coH:st.coH,hiCo:st.hiCo}});
  eq(g1.a.ps.map(p=>p.rem),[20,41],'Rest nach Aufnahme 1');
  eq([g1.b.ps[0].rem,g1.b.ps[0].darts,g1.b.ps[0].pts,g1.b.cur],[20,6,81,1],'Bust: Rest bleibt, 3 Pfeile, 0 Punkte, Wechsel');
  eq(g1.c.over,0,'Leg/Match gewonnen');
  eq([g1.darts,g1.avg,g1.f9],[8,+(101/8*3).toFixed(2),+(101/8*3).toFixed(2)],'Average und First-9');
  eq([g1.coA,g1.coH,g1.hiCo],[3,1,20],'Checkout-Versuche (Bust-Pfeil auf 20, S10, D5)');
  await pg.waitForTimeout(1000);

  console.log('4) First-9 nur die ersten drei Aufnahmen pro Leg');
  const g2=await E(()=>{startGame('x01',{start:501,out:2,legs:1},[tP()[0]]);
    tV('T20','T20','T20');tV('T20','T20','T20');tV('T20','T19','D12');const st=gameStats(G,0);return{over:G.over,f9:+st.f9.toFixed(2),avg:+st.avg.toFixed(2),darts:st.darts,best:st.best}});
  eq(g2,{over:0,f9:167,avg:167,darts:9,best:9},'Neun-Darter');
  await pg.waitForTimeout(1000);
  const g2b=await E(()=>{startGame('x01',{start:501,out:2,legs:1},[tP()[0]]);
    tV('T20','T20','T20');tV('S1','S1','S1');tV('S20','S20','S20');tV('T20','T20','T20');tV('T18','D12');const st=gameStats(G,0);return{over:G.over,f9:+st.f9.toFixed(2),avg:+st.avg.toFixed(2),darts:st.darts}});
  eq(g2b,{over:0,f9:81,avg:107.36,darts:14},'First-9 nur Aufnahmen 1-3');
  await pg.waitForTimeout(1000);

  console.log('5) Anwurf-Wechsel pro Leg (First to 3, 2 und 3 Spieler)');
  const g3c=await E(()=>{startGame('x01',{start:101,out:2,legs:3},tP());const st=[];
    for(let l=0;l<5&&G.over===null;l++){st.push(G.cur);tV('T20','T7','D10');}return{st,legs:G.ps.map(p=>p.legs),over:G.over,leg:G.leg}});
  eq(g3c,{st:[0,1,0,1,0],legs:[3,2],over:0,leg:4},'Anwurf wechselt, Match bei 3 Legs vorbei');
  await pg.waitForTimeout(1000);
  const g3d=await E(()=>{startGame('x01',{start:101,out:2,legs:2},[...tP(),{kind:'g',name:'Dritter'}]);const st=[];
    for(let l=0;l<4&&G.over===null;l++){st.push(G.cur);tV('T20','T7','D10');}return{st,legs:G.ps.map(p=>p.legs),over:G.over}});
  eq(g3d,{st:[0,1,2,0],legs:[2,1,1],over:0},'3 Spieler: Anwurf rotiert');
  await pg.waitForTimeout(1000);

  console.log('6) Best of 5 / Sätze (WM-Modus)');
  const g4=await E(()=>{startGame('x01',{start:101,out:2,legs:3,bo:5},tP());return{label:MODES.x01.label(G),legs:G.o.legs}});
  ok(/Best of 5/.test(g4.label)&&g4.legs===3,'Best of 5 = First to 3 Legs: '+g4.label);
  await pg.evaluate(()=>{G.over=0;G.rec=true});
  const g5=await E(()=>{startGame('x01',{start:101,out:2,legs:2,sets:2},tP());const st=[];
    // Gewinner = Spieler am Zug checkt sofort
    for(let l=0;l<10&&G.over===null;l++){st.push([G.set||0,G.cur]);tV('T20','T7','D10');}
    return{st,sets:G.ps.map(p=>p.sets||0),legs:G.ps.map(p=>p.legs),over:G.over,setLog:G.setLog}});
  // Satz 0: Leg0 P0 gewinnt, Leg1 P1 gewinnt, Leg2 P0 -> Satz P0. Satz 1 startet P1: P1, P0, P1 -> Satz P1. Satz 2 startet P0 ...
  eq(g5.st.slice(0,6),[[0,0],[0,1],[0,0],[1,1],[1,0],[1,1]],'Sätze: Anwerfer je Satz und Leg');
  eq([g5.sets,g5.over,g5.st.length,g5.st[6]],[[2,1],0,9,[2,0]],'Sätze: FT 2 Sätze, Satz 3 beginnt wieder Spieler 1');
  await pg.waitForTimeout(1000);

  console.log('7) Vorgabe (Handicap)');
  const g6=await E(()=>{const p=tP();p[1].hc=100;startGame('x01',{start:501,out:2,legs:2},p);const a=G.ps.map(q=>q.rem);
    tV('T20','T20','T20');tV('T20','T20','T20');tV('T20','T20','T20');tV('T20','T20','T20');tV('T20','T20','T20');tV('T20','T19','D12'); // P1 checkt 401? 180+180+...
    return{a}});
  eq(g6.a,[501,401],'Vorgabe 100 -> 401');
  const g6b=await E(()=>{const p=tP();p[0].hc=200;startGame('x01',{start:301,out:2,legs:2},p);const a=G.ps.map(q=>q.rem);
    tV('T17','B');return{a,legs:G.ps.map(q=>q.legs),rem:G.ps.map(q=>q.rem),leg:G.leg}});
  eq(g6b,{a:[101,301],legs:[1,0],rem:[101,301],leg:1},'Vorgabe: Minimum 101, neues Leg wieder mit Vorgabe');
  // Revanche behält Vorgabe
  const g6c=await E(()=>{G.over=0;again();return G.ps.map(q=>[q.name,q.hc,q.rem])});
  ok(g6c.some(([n,hc,rem])=>hc===200&&rem===101),'Revanche behält Vorgabe: '+JSON.stringify(g6c));
  await pg.evaluate(()=>{G.over=0;G.rec=true});

  console.log('8) Zurück über Leg- und Satzgrenzen');
  const u1=await E(()=>{startGame('x01',{start:101,out:2,legs:2},tP());tV('T20','T7');const before=tS();throwDart(tD('D10'),'pad');next();const after=tS();
    undo();const u1=tS();undo();const u2=tS();return{before,after,u1,u2}});
  eq([u1.after.leg,u1.after.cur,u1.after.ps.map(p=>p.legs)],[1,1,[1,0]],'Leg gewonnen');
  eq([u1.u1.leg,u1.u1.cur,u1.u1.turn,u1.u1.ps.map(p=>p.legs),u1.u1.ps[0].rem],[0,0,3,[0,0],101],'Zurück 1: vor Weiter, Leg offen');
  eq([u1.u2.turn,u1.u2.ps[0].rem],[2,101],'Zurück 2: Checkout-Pfeil entfernt');
  const u2=await E(()=>{throwDart(tD('D10'),'pad');next();return tS()});
  eq([u2.leg,u2.cur,u2.ps.map(p=>p.legs),u2.ps.map(p=>p.darts)],[1,1,[1,0],[3,0]],'Nach Zurück erneut gecheckt');
  const u3=await E(()=>{startGame('x01',{start:101,out:2,legs:1,sets:2},tP());tV('T20','T7','D10');const a=tS();undo();undo();const b=tS();return{a,b}});
  eq([u3.a.set,u3.a.ps.map(p=>p.sets),u3.a.cur],[1,[1,0],1],'Satz gewonnen');
  eq([u3.b.set,u3.b.ps.map(p=>p.sets),u3.b.cur,u3.b.turn],[0,[0,0],0,2],'Zurück über Satzgrenze');
  await pg.evaluate(()=>{G.over=0;G.rec=true});

  console.log('9) Zahleneingabe (Aufnahme-Summe)');
  const k=await E(()=>{SET.pad=true;startGame('x01',{start:501,out:2,legs:1},tP());const r={};
    for(const v of[163,166,169,172,173,175,176,178,179,181]){ACT.padq({dataset:{v:String(v)}});r[v]=G.turn.length}
    return r});
  ok(Object.values(k).every(n=>n===0),'Unmögliche Summen abgelehnt: '+JSON.stringify(k));
  const k2=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const out={};
    for(const v of[180,177,174,171,170,167,0,1]){startGame('x01',{start:501,out:2,legs:1},tP());ACT.padq({dataset:{v:String(v)}});await w(600);out[v]=[G.ps[0].rem,G.cur,G.ps[0].darts]}
    return out});
  for(const[v,[rem,cur,d]]of Object.entries(k2))eq([rem,cur,d],[501-v,1,3],'Summe '+v);
  // Checkout mit Pfeilanzahl
  const k3=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const out={};
    for(const n of[1,2,3]){startGame('x01',{start:501,out:2,legs:2},tP());G.ps[0].rem=40;ACT.padcheck();await w(50);
      const btns=[...document.querySelectorAll('#modal [data-act=padco]')].map(b=>+b.dataset.n);
      ACT.padco({dataset:{n:String(n)}});await w(600);out[n]={btns,darts:G.ps[0].darts,legs:G.ps[0].legs,ld:G.legLog[0]?.darts}}
    return out});
  eq(k3[1],{btns:[1,2,3],darts:1,legs:1,ld:1},'40 mit 1 Pfeil');
  eq(k3[2],{btns:[1,2,3],darts:2,legs:1,ld:2},'40 mit 2 Pfeilen');
  eq(k3[3],{btns:[1,2,3],darts:3,legs:1,ld:3},'40 mit 3 Pfeilen');
  const k4=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));startGame('x01',{start:501,out:2,legs:2},tP());G.ps[0].rem=100;ACT.padcheck();await w(50);
    const btns=[...document.querySelectorAll('#modal [data-act=padco]')].map(b=>+b.dataset.n);ACT.padco({dataset:{n:'3'}});await w(600);return{btns,darts:G.ps[0].darts,legs:G.ps[0].legs}});
  eq(k4,{btns:[2,3],darts:3,legs:1},'100 mit 3 Pfeilen (2 möglich)');
  // Summe = Rest, aber nicht checkbar (Bogey / >170): Überworfen statt leerem Fenster
  const k5=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const out={};
    for(const rem of[168,171,174,180]){startGame('x01',{start:501,out:2,legs:1},tP());G.ps[0].rem=rem;closeModal();ACT.padq({dataset:{v:String(rem)}});await w(600);
      out[rem]={modal:!document.getElementById('modal').hidden,rem:G.ps[0].rem,cur:G.cur,darts:G.ps[0].darts,pts:G.ps[0].pts}}
    closeModal();return out});
  for(const[rem,o]of Object.entries(k5))eq(o,{modal:false,rem:+rem,cur:1,darts:3,pts:0},'Summe = Rest '+rem+' ohne Finish -> Überworfen');
  // Zu viel geworfen bei Single/Master Out: kein versehentlicher Checkout über Zwischenstand
  const k5b=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const out={};
    for(const[o,rem,v]of[[1,60,100],[3,60,100],[1,20,60],[3,27,66],[2,40,41]]){startGame('x01',{start:501,out:o,legs:2},tP());G.ps[0].rem=rem;closeModal();ACT.padq({dataset:{v:String(v)}});await w(600);
      out[o+'/'+rem+'/'+v]=[G.ps[0].legs,G.ps[0].rem,G.cur,G.ps[0].pts]}
    closeModal();return out});
  for(const[key,v]of Object.entries(k5b)){const rem=+key.split('/')[1];eq(v,[0,rem,1,0],'Überworfen per Summe '+key)}
  // Single Out: 180 als Checkout
  const k6=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));startGame('x01',{start:501,out:1,legs:2},tP());G.ps[0].rem=180;closeModal();ACT.padq({dataset:{v:'180'}});await w(100);
    const m=!document.getElementById('modal').hidden;await w(600);return{m,legs:G.ps[0].legs,darts:G.ps[0].darts}});
  eq(k6,{m:false,legs:1,darts:3},'Single Out 180 Checkout');
  // Master Out
  const k7=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));startGame('x01',{start:501,out:3,legs:2},tP());G.ps[0].rem=57;closeModal();ACT.padcheck();await w(50);
    const btns=[...document.querySelectorAll('#modal [data-act=padco]')].map(b=>+b.dataset.n);closeModal();ACT.padco({dataset:{n:String(btns[0])}});await w(600);
    return{btns,legs:G.ps[0].legs}});
  eq(k7,{btns:[1,2,3],legs:1},'Master Out 57 (T19) in 1 Pfeil');
  await pg.evaluate(()=>{SET.pad=false;G.over=0;G.rec=true});

  console.log('10) Zurück mit Bot überspringt Bot-Pfeile');
  const bt=await E(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));startGame('x01',{start:501,out:2,legs:1},[tP()[0],{kind:'bot',bot:1,name:'Bot'}]);
    tV('T20','T20','T20');for(let i=0;i<200&&G.cur!==0;i++)await w(100);const a=tS();undo();const b=tS();b.jr=judge().rem;return{a,b}});
  eq([bt.a.cur,bt.b.cur,bt.b.turn,bt.b.jr],[0,0,3,321],'Zurück nach Bot-Aufnahme landet beim Menschen');
  await pg.evaluate(()=>{G.over=0;G.rec=true;clearTimeout(botTimer)});

  ok(errs.length===0,'Keine JS-Fehler: '+errs.join(' | '));
  console.log(`\n${pass} ok, ${fail} Fehler`);await br.close();process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
