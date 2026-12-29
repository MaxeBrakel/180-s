// Trefferbild kommt vom Server zurück, wenn das Gerät es nicht hat. Server ist nachgebaut. Aufruf: node test/trefferbild.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/';let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const ID='11111111-1111-4111-8111-111111111111';
const start=async(b,n,vorher,kaputt)=>{const c=await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));let teile=0,kap=0;
 const mp=Array.from({length:n},(_,i)=>({match:'m'+i,idx:i%2,matches:{ended_at:'2026-12-2'+(i%3+1)+'T10:00:0'+i%10}}));
 const wuerfe=mp.flatMap((m,i)=>[0,1].flatMap(idx=>Array.from({length:60},(_,k)=>({id:i*1000+idx*100+k,match:m.match,idx,visit:k/3|0,n:idx===m.idx?20:1,m:1,x:k?idx===m.idx?5:99:null,y:k?120:null}))));
 if(vorher){const x={match:'x0',matches:{mode:'x01',opts:{out:2,start:501},ended_at:'2026-12-24T10:00:00'}};mp.push({...x,idx:0});
  const zwei=[{...x,idx:0,summary:{coa:1,coh:1,legsw:1}},{...x,idx:1,summary:{coa:0,coh:0,legsw:0}}];mp.paar=zwei;let id=9e6;const w=(idx,l)=>l.forEach(([n,m],k)=>wuerfe.push({id:id++,match:'x0',idx,visit:k/3|0,n,m,x:5,y:50}));
  const h=[20,3];w(0,[h,h,h,h,h,h,h,[19,3],[12,2]]);w(1,[h,h,h,h,h,h])}
 const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'},j=(r,d)=>r.fulfill({status:200,headers:H,contentType:'application/json',body:JSON.stringify(d)});
 const me={id:ID,username:'Tom',avatar:{},xp:0,coins:0,inventory:[],loadout:{},stats:{darts:n*60}};
 await c.route(/supabase\.co/,r=>{const u=new URL(r.request().url()),P=u.pathname;if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:{...H,'access-control-allow-methods':'*'}});
  if(P.endsWith('/rpc/get_me'))return j(r,me);if(P.includes('/auth/'))return j(r,{id:ID,email:'t@test.invalid'});if(P.endsWith('/match_players'))return kaputt?(kap++,r.fulfill({status:500,headers:H,body:'{}'})):j(r,u.searchParams.get('match')?mp.paar||[]:mp);
  if(P.endsWith('/throws')){teile++;const ids=u.searchParams.get('match').replace(/^in\.\(|\)$/g,'').split(',').map(x=>x.replace(/"/g,'')),ab=+u.searchParams.get('offset')||0;return j(r,wuerfe.filter(w=>ids.includes(w.match)).slice(ab,ab+1000))}return j(r,[])});
 await p.addInitScript(([ID,v])=>{const t=btoa(JSON.stringify({alg:'none'})),q=btoa(JSON.stringify({sub:ID,exp:4e9}));if(!localStorage.getItem('180.auth'))localStorage.setItem('180.auth',JSON.stringify({access_token:t+'.'+q+'.x',refresh_token:'r',token_type:'bearer',expires_in:9e6,expires_at:4e9,user:{id:ID,email:'t@test.invalid'}}));window.__v=v},[ID,vorher]);
 await p.goto(U);await p.waitForFunction(ID=>CL.ready&&P.some(q=>q.cloud===ID),ID);
 // Warten, bis das Trefferbild wirklich fertig geholt ist. Eine feste Zeit reichte auf einem vollen Testrechner nicht. Beim Serverfehler: bis die Absage da war
 if(kaputt){for(let i=0;i<300&&!kap;i++)await p.waitForTimeout(100);ok(kap>0,'der Serverfehler kam wirklich an');await p.waitForTimeout(500)}else await p.waitForFunction(ID=>P.find(q=>q.cloud===ID)?.tbStand,ID,{timeout:30000}).catch(()=>0);return{p,err,teile:()=>teile,z:()=>p.evaluate(ID=>{const q=P.find(q=>q.cloud===ID);return[q.st.heat.length,q.st.heat.every(h=>h[0]===5),q.st.seg['20']||0,q.tbStand]},ID)}};
(async()=>{const b=await chromium.launch();
let a=await start(b,20);let r=await a.z();ok(r[0]===1180&&r[1]&&r[2]===1200&&r[3]==='d20','20 Spiele: alle eigenen Würfe da, keine vom Gegner '+r);const t=a.teile();
await a.p.evaluate(()=>go('profile'));await a.p.waitForTimeout(300);ok(await a.p.evaluate(()=>{const e=[...document.querySelectorAll('.card')].find(e=>/Trefferbild/i.test(e.textContent));return e&&e.querySelectorAll('g circle').length>=1600&&!/Noch keine Treffer/.test(e.textContent)}),'Profil zeigt die Treffer');
await a.p.reload();await a.p.waitForFunction(()=>CL.ready);await a.p.waitForTimeout(1200);ok(a.teile()===t&&(await a.z())[0]===1180,'nach Neuladen noch da, nichts doppelt geladen');ok(!a.err.length,'keine Fehler '+a.err);
a=await start(b,40);r=await a.z();ok(r[0]===1500&&r[1],'viele Spiele: höchstens die letzten 1500 '+r);
a=await start(b,3,true);r=await a.p.evaluate(ID=>{const q=P.find(q=>q.cloud===ID);active=q.id;go('profile');return[JSON.stringify(q.st.dbl),document.querySelector('.dgrid')?.textContent||'']},ID);ok(r[0]==='{"12":[1,1]}'&&/D12100%1\/1/.test(r[1]),'Doppelquote kommt vom Server und steht im Profil '+r[0]);
a=await start(b,3,0,true);r=await a.z();ok(r[0]===0&&!a.err.length,'Serverfehler: App läuft weiter');
// Doppelquote: Neundarter, einmal passend zu den gespeicherten Zahlen, einmal nicht
r=await a.p.evaluate(()=>{const T=(n,m=1)=>({n,m}),h=[T(20,3),T(20,3),T(20,3)],e=[T(20,3),T(19,3),T(12,2)],V=[[h,h,e],[h,h]],Z=c=>[{coa:c,coh:1,legsw:1},{coa:0,coh:0,legsw:0}];
  return[doppelAus(V,Z(1),501),doppelAus(V,Z(2),501)].map(x=>x&&JSON.stringify(x[0]))});
ok(r[0]==='[[12,1]]','Doppel nachgerechnet '+r[0]);ok(r[1]===null,'passt es nicht genau, wird es weggelassen');
await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER',e.message.slice(0,400));process.exit(1)});
