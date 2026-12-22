// Münz-Simulation: spielt Wochen typischer Spieler mit der echten Abrechnung (recordGame, Coach, Aufgaben) durch.
// Kein Prüfstand, nur Zahlen für docs/muenzen.md. Aufruf: node test/coinsim.js [http://localhost:8132/] [Wochen]
const {chromium}=require('playwright');
const URL_=process.argv[2]||'http://localhost:8132/',WEEKS=+process.argv[3]||6,SEEDS=[12345,777,4242];
(async()=>{
  const b=await chromium.launch();
  for(const who of['gelegentlich','taeglich','taeglich mit Kamera','farmer']){const all=[];let r;for(const seed of SEEDS){
    const pg=await b.newPage();pg.setDefaultTimeout(110000);await pg.route(/three\.min\.js|supabase\.js|huggingface|cdn\./,r=>r.abort());
    await pg.addInitScript(seed=>{const RD=Date;window.__now=RD.UTC(2026,0,5,18);window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(window.__now)}static now(){return window.__now}};
      let s=seed;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}))},seed);
    await pg.goto(URL_);await pg.waitForSelector('#eName');await pg.fill('#eName','Sim');await pg.click('[data-act=esave]');await pg.waitForFunction(()=>typeof me==='function'&&me()&&window.coachPlan);
    r=await pg.evaluate(({who,WEEKS})=>{
      go=()=>{};say=()=>{};sayLater=()=>{};sfx=()=>{};toast=()=>{};confetti=()=>{};flash=()=>{};updPlay=()=>{};window.setTimeout=()=>0;store.set=()=>{};SET.voice=false;
      const p=me(),g=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2831853*Math.random());
      const src=who.includes('Kamera')?'cam':'tap',S={gelegentlich:27,taeglich:19,'taeglich mit Kamera':19,farmer:1}[who];
      const aim=()=>{const q=cur(),j=judge(),m=G.mode;if(m==='x01'||m==='co121'||m==='cotrain')return MODES.x01.aim({...G,o:{...G.o,out:G.o.out||2}},q,j);if(MODES[m].aim)return MODES[m].aim(G,q,j);
        if(m==='atc'){const n=SEQ[Math.min(20,j.t)];return{n,m:G.o.v==='dbl'?2:G.o.v==='trp'&&n!==25?3:1}}if(m==='bobs')return{n:q.r<20?q.r+1:25,m:2};return{n:20,m:3}};
      const dart=s=>{let[x,y]=aimPoint(aim());throwDart(hitAt(x+g()*s,y+g()*s),src)};
      const run=()=>{let n=0;while(G.over===null&&n++<900){clearTimeout(botTimer);if(cur().kind==='bot'){while(!judge().done){const[x,y]=aimPoint(MODES.x01.aim(G,cur(),judge()));const s=BOTS[cur().bot].s;throwDart(hitAt(x+g()*s,y+g()*s),'bot')}}else while(!judge().done)dart(S);next();__now+=30000}};
      const solo=(m,o={})=>startGame(m,{...o},[{kind:'p',pid:p.id,name:p.name}]);
      const bot=lv=>startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:p.id,name:p.name},{kind:'bot',bot:lv,name:'Bot'}]);
      const lvFor=()=>{let a=p.st.avgs.slice(-10).map(x=>x[1]);a=a.length?a.reduce((s,x)=>s+x,0)/a.length:25;return Math.max(1,Math.min(20,Math.round(1+(a-25)*19/80)+(Math.random()<.35?1:0)))};
      const plan=()=>{for(const it of coachPlan(p).items)if(it.mode!=='quiz'&&!it.done){solo(it.mode,it.o);run()}};
      const T={n:20,m:3},fake=lv=>{bot(lv);const v=ds=>{ds.forEach(d=>throwDart(d,'tap'));next();clearTimeout(botTimer);while(G.over===null&&cur().kind==='bot'){for(let k=0;k<3;k++)throwDart({n:1,m:1},'bot');next();clearTimeout(botTimer)}__now+=15000};v([T,T,T]);v([T,T,T]);v([T,{n:19,m:3},{n:12,m:2}])};
      const out=[];let c=p.coins,a0=0;const start=__now;
      for(let d=0;d<WEEKS*7;d++){__now=start+d*864e5;
        if(who==='gelegentlich'){if([0,2,4].includes(d%7)){for(let i=0;i<5;i++){bot(lvFor());run()}solo(['scoring','atc','bobs'][d%3],{v:'any'});run()}}
        else if(who!=='farmer'){for(let i=0;i<4;i++){bot(lvFor());run()}plan()}
        else{const pl=coachPlan(p).items;for(const it of pl)if(it.mode!=='quiz'){solo(it.mode,it.o);throwDart({n:20,m:2},'tap');throwDart({n:16,m:2},'tap');let n=0;while(G.over===null&&n++<80)next()}
          // Scoring mit Ø 2 und winzigen Bestwerten
          for(let i=0;i<20;i++){solo('scoring');for(let k=0;k<10;k++){for(let q=0;q<3;q++)throwDart({n:1,m:q<1&&k<=i%10?2:1},'tap');next()}}
          // absichtlich schlecht, später sauber
          for(let i=0;i<3;i++){solo('seg',{n:20});for(let k=0;k<10;k++){for(let q=0;q<3;q++)throwDart(d<1?{n:5,m:1,x:-40,y:90}:{n:20,m:3,x:0,y:103},'tap');next()}}
          for(let i=0;i<60;i++)fake(Math.min(20,1+i+d*3))}
        if(d%7===6){const ach=ACH.reduce((s,a)=>s+(p.ach[a.id]?/^(plan\d|fix|form5|quiz10|seg60)/.test(a.id)?a.c:achPay(a,{cam:src==='cam'}):0),0);out.push({w:d/7+1|0,plus:Math.round(p.coins-c),ach:ach-a0});c=p.coins;a0=ach}}
      const av=p.st.avgs.slice(-20).map(x=>x[1]);
      return{out,lvl:lvl(p.xp).l,avg:av.reduce((s,x)=>s+x,0)/av.length,fixed:Object.keys(p.st.coach?.fixed||{}),shop:ITEMS.reduce((s,i)=>s+(i.p||0),0)}},{who,WEEKS});
    all.push(r);await pg.close()}
    const mean=k=>r.out.map((_,w)=>Math.round(all.reduce((s,x)=>s+x.out[w][k],0)/all.length)),tot=mean('plus'),ach=mean('ach'),sum=l=>l.reduce((a,x)=>a+x,0);
    console.log(who.padEnd(20),'Ø',r.avg.toFixed(1),'Level',r.lvl,'| Münzen je Woche',tot.join(' '),'| davon Erfolge',ach.join(' '),'| Schnitt',Math.round(sum(tot)/WEEKS),'ohne Erfolge',Math.round((sum(tot)-sum(ach))/WEEKS),'| Coach',all.map(x=>x.fixed.join('+')||'keine').join(', '),'| Shop gesamt',r.shop)}
  await b.close();
})();
