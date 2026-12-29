// Der Coach auf zwei Geräten: Übungen kommen aus dem Konto dazu, nichts zählt doppelt, Münzen und Werte bleiben gleich. Server nachgebaut, mit der Leseregel aus
// supabase/spiele_sperre.sql (die echte Regel prüft spiele_sperre_test.sql). Aufruf: node test/coachkonto.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/';let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))};
const A='aaaaaaaa-0000-4000-8000-000000000001',B='bbbbbbbb-0000-4000-8000-000000000002';
const S={netz:true,spiele:[],schreib:[],lesen:0};
const rpc=(u,n,a)=>{if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'},status:0};
  if(n==='submit_match'){const p=a.p;S.schreib.push(p.client_id);if(!S.spiele.some(m=>m.client_id===p.client_id))S.spiele.push({id:'s'+S.spiele.length,ended:Date.now(),...p});return{data:{match:1,players:[]},error:null,status:200}}
  if(n==='get_me')return{data:{id:u,username:u===A?'Probe':'Fremd',avatar:{skin:2,hair:'kurz',hc:1,beard:'ohne',eyes:'ohne'},xp:500,coins:300,ledger:[],has_pin:true},error:null,status:200};
  if(n==='claim_bonus')return{data:{error:'erst spielen'},error:null,status:200};return{data:null,error:null,status:200}};
const lies=(u,t,q)=>{if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'}};const mein=S.spiele.filter(m=>m.players.some(p=>p.player===u));
  const iso=t=>new Date(t).toISOString();
  if(t==='match_players'){S.lesen++;return{data:mein.filter(m=>!q.gte||iso(m.ended)>=q.gte[1]).flatMap(m=>m.players.map((p,idx)=>({match:m.id,idx,player:p.player,summary:p.summary,matches:{client_id:m.client_id,mode:m.mode,opts:m.opts,started_at:iso(m.started),ended_at:iso(m.ended)}}))).filter(z=>!q.eq||z[q.eq[0]]===q.eq[1]),error:null}}
  if(t==='throws'){let id=0;return{data:mein.filter(m=>q.in[1].includes(m.id)).flatMap(m=>m.players.flatMap((p,idx)=>p.visits.flatMap((v,visit)=>v.darts.map(d=>({id:id++,match:m.id,idx,visit,n:d.n,m:d.m,src:d.src}))))).slice(q.range[0],q.range[1]+1),error:null}}
  return{data:[],error:null}};
const STUB=u=>`(()=>{const q=t=>{const m={},o=new Proxy(function(){},{get:(_,k)=>k==='then'?(a,b)=>window.__lies(t,m).then(a,b):(...a)=>{m[k]=a;return o}});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'${u}',email:'x@spieler.invalid'}}}}),onAuthStateChange(){},signOut:async()=>{}},rpc:(n,a)=>window.__srv(n,a),from:q,channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const start=async(u=A,st)=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',storageState:st});await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB(u)}));await c.route(/three\.min\.js/,r=>r.abort());
  await c.exposeFunction('__srv',async(n,a)=>rpc(u,n,a));await c.exposeFunction('__lies',async(t,q)=>lies(u,t,q));const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(U);await fertig(p);return p};
const fertig=async p=>{await p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:15000});await p.waitForTimeout(300)};
const spiel=(p,m,o,wurf)=>p.evaluate(([m,o,wurf])=>{const q=me();startGame(m,o,[{kind:'p',pid:q.id,name:q.name}]);let n=0;while(G.over===null&&n++<99){for(let k=0;k<3;k++)throwDart(wurf,'tap');next()}return G.cid},[m,o,wurf]);
const holen=p=>p.evaluate(()=>{go('train');return window.coachHolen?.()});
const buch=p=>p.evaluate(()=>{const t=Schritt.tag(me());return{l:t.l.map(e=>[Schritt.key(e),e.w,e.h,e.f]),erst:t.erst,erstW:t.erstW}});
// Alles am Spieler außer dem Tagebuch
const rest=p=>p.evaluate(()=>{const q=JSON.parse(JSON.stringify(me()));delete q.st.coach.fern;delete q.st.coach.tag;delete q.tbStand;return JSON.stringify(q)});
const D20={n:20,m:2},E20={n:20,m:1};

console.log('Zwei Geräte');
const ipad=await start(),handy=await start();
await spiel(ipad,'dfocus',{n:20},E20);await fertig(ipad);const eins=await buch(ipad);ok(eins.l.length===1&&eins.l[0][3]===eins.l[0][1],'iPad hat die Übung',eins);
const vor=await rest(handy);await holen(handy);ok(JSON.stringify((await buch(handy)).l)===JSON.stringify(eins.l),'Handy kennt sie mit denselben Zahlen',await buch(handy));
ok(await rest(handy)===vor,'Münzen, Werte und Tagesplan sind auf dem Handy unverändert');
ok(await handy.evaluate(()=>Schritt.naechster(me())?.name)===await ipad.evaluate(()=>Schritt.naechster(me())?.name),'beide schlagen dasselbe vor');
await holen(handy);await holen(handy);await holen(ipad);ok((await buch(handy)).l.length===1&&(await buch(ipad)).l.length===1,'Mehrfach geholt zählt nur einmal');
ok(await handy.evaluate(()=>Schritt.amStueck(me()))===eins.l[0][1],'Pfeile am Stück zählen über beide Geräte');
await spiel(handy,'dfocus',{n:20},D20);await fertig(handy);await holen(handy);await holen(ipad);
ok((await buch(handy)).l.length===2&&JSON.stringify((await buch(handy)).l)===JSON.stringify((await buch(ipad)).l),'Vereinigung auf beiden, in derselben Reihenfolge',[await buch(handy),await buch(ipad)]);

console.log('Altes Tagebuch ohne Kennung');
await ipad.evaluate(()=>{for(const e of me().st.coach.tag.l)delete e.id;saveP()});ok((await buch(ipad)).l.length===2,'wird übernommen und nicht doppelt gezählt',await buch(ipad));

console.log('Ohne Netz');
S.netz=false;await spiel(handy,'scoring',{},{n:20,m:3});await handy.waitForTimeout(300);await holen(handy);ok((await buch(handy)).l.length===3,'Übung zählt sofort auf dem Gerät');await holen(ipad);ok((await buch(ipad)).l.length===2,'das andere behält, was es wusste');
S.netz=true;await handy.evaluate(()=>dispatchEvent(new Event('online')));await fertig(handy);await holen(ipad);ok((await buch(ipad)).l.length===3,'mit Netz kommt sie nach');

console.log('Fremdes Konto');
const fremd=await start(B);await holen(fremd);ok((await buch(fremd)).l.length===0,'sieht keine einzige Übung');
ok(await handy.evaluate(B=>{const q=me(),u=q.cloud;q.cloud=B;const n=Schritt.fern(q).length;q.cloud=u;return n},B)===0,'Gemerktes gilt nur für das Konto, von dem es kam');

{const w=await start(),r=await w.evaluate(async B=>{go('home');await window.coachHolen?.();const alt=__sb.from,frage=[];let los;const halt=new Promise(r=>los=r);
  __sb.from=t=>{const o=new Proxy(function(){},{get:(_,k)=>k==='then'?(a,b)=>halt.then(()=>({data:[],error:null})).then(a,b):(...a)=>{if(k==='eq')frage.push(a[1]);return o}});return o};
  const A=CL.user.id,eins=window.coachHolen?.(),p=newProfile('Fremd',{},'sh_black');p.cloud=B;P.push(p);CL.user={id:B};CL.me={id:B};const zwei=window.coachHolen?.(false),drei=window.coachHolen?.(false);
  const n=frage.length;los();await Promise.all([eins,zwei,drei]);await window.coachHolen?.(false);__sb.from=alt;return{A,frage,n}},B);
 ok(r.frage.length===2&&r.n===2&&r.frage[0]===r.A&&r.frage[1]===B,'Kontowechsel während des Holens: das neue Konto wird sofort geholt, danach gilt wieder die Pause',r);await w.context().close()}

console.log('Grenzen');
{const n0=S.spiele.length,mach=(i,t,o={})=>({id:'g'+i,client_id:'grenze-'+i,started:t-6e4,ended:t,mode:'dfocus',opts:{n:16},players:[{player:A,summary:{res:{txt:'<img src=x onerror=alert(1)>'.repeat(9)}},visits:[{darts:[{n:16,m:2,src:'tap'},{n:16,m:1,src:'tap'},{n:8,m:1,src:'tap'}]}]}],...o});
 const j=Date.now(),T=864e5;for(let i=0;i<150;i++)S.spiele.push(mach(i,j-T*2+i*1000));S.spiele.push(mach('alt',j-20*T),mach('feld',j-3000,{opts:{n:99}}),mach('art',j-2000,{mode:'constructor'}),mach('null',j-1000,{opts:null}));
 const neu=await start();await holen(neu);const r=await neu.evaluate(()=>{const l=me().st.coach.fern.l;return{n:l.length,alt:l.some(e=>Date.now()-e.t>14*864e5),x:Math.max(...l.map(e=>e.x.length)),k:l.some(e=>['grenze-feld','grenze-art','grenze-null','grenze-alt'].includes(e.id)),b:JSON.stringify(me().st.coach.fern).length}});
 ok(r.n>100&&r.n<=120&&!r.alt&&r.x<=80&&!r.k,'höchstens 120 Übungen aus 14 Tagen, Kaputtes fällt raus',r);ok(r.b<40000,'kleiner als 40 KB',r.b);
 ok((await buch(neu)).l.length===3,'neues Gerät: heute zählt nur heute',await buch(neu));await neu.context().close();S.spiele.length=n0}

console.log('Doppel vom letzten Mal');
{for(const i of[1,2])S.spiele.push({id:'v'+i,client_id:'vortag-'+i,started:Date.now()-864e5+i*1e3,ended:Date.now()-864e5+i*1e3+500,mode:'dfocus',opts:{n:16},players:[{player:A,summary:{},visits:[{darts:[{n:16,m:1,src:'tap'},{n:8,m:1,src:'tap'},{n:7,m:1,src:'auto'}]}]}]});
 const neu=await start();await holen(neu);const t=await buch(neu);ok(t.erst===16&&t.erstW===4,'kommt auch vom anderen Gerät, aufgefüllte Pfeile zählen nicht',t);await neu.context().close()}

console.log('Rücksicht auf die Erkennung');
{const n=S.lesen;await handy.evaluate(async()=>{const q=me();startGame('scoring',{},[{kind:'p',pid:q.id,name:q.name}]);await window.coachHolen?.()});ok(S.lesen===n,'während eines Spiels wird nichts geholt');ok(S.schreib.length===new Set(S.schreib).size,'der Abgleich schreibt nichts am Server')}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})();
