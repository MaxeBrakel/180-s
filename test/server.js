// App gegen Server: Bonus erst nach der Übertragung, Warteschlange ohne Verlust, Einchecken nur nach Rückfrage. Server nachgebildet, mit den Regeln
// aus supabase/migrations/20270101080000_coach_bonus.sql. Aufruf: node test/server.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t,x)=>{console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)f++};
const A='aaaaaaaa-0000-4000-8000-000000000001',B='bbbbbbbb-0000-4000-8000-000000000002',F='cccccccc-0000-4000-8000-000000000003';
let S;const neu=()=>S={netz:true,wer:A,matches:{},ledger:{[A]:[],[B]:[]},log:[],fehler:[],info:true,verschluckt:0,eingecheckt:[]};
const NAME={[A]:'Mocker',[B]:'Zweit'};
const kern=(n,a)=>{const u=S.wer;S.log.push(n+(a?.p_key?' '+a.p_key:''));
  if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'},status:0};
  if(n==='submit_match'){if(S.fehler.length){const e=S.fehler.shift();return{data:null,error:e,status:e.status||400}}
    const p=a.p;if(p.konto!==undefined||p.mal!==undefined)return{data:null,error:{message:'fremde Felder'},status:400};
    if(S.matches[p.client_id])return S.verschluckt?{data:null,error:{message:'TypeError: Failed to fetch'},status:0}:{data:{match:1,dup:true,players:[]},error:null,status:200};
    const fremd=p.players.find(q=>q.player&&q.player!==u);if(fremd)return{data:null,error:{message:`Spieler ${fremd.name} ist nicht eingecheckt`,code:'P0001'},status:400};
    S.matches[p.client_id]={u,p};S.ledger[u].push(['Match',10]);
    if(S.verschluckt){S.verschluckt--;return{data:null,error:{message:'TypeError: Failed to fetch'},status:0}}
    return{data:{match:1,players:p.players.filter(q=>q.player).map(q=>({player:u,coins:10,balance:stand(u),breakdown:{Training:10},lv0:1,lv1:1,streak:1})),cam_ratio:0},error:null,status:200}}
  if(n==='claim_bonus'){const g=Object.values(S.matches).filter(m=>m.u===u).length,k=a.p_key;
    if(k!=='badge:quiz10'&&!g)return{data:{error:k.startsWith('plan')?'erst spielen':'noch nicht erreicht'},error:null,status:200};
    if(S.ledger[u].some(l=>l[0]===k))return{data:{ok:false,dup:true},error:null,status:200};
    S.ledger[u].push([k,k.startsWith('plan:')?100:150]);if(S.verschluckt){S.verschluckt--;return{data:null,error:{message:'TypeError: Failed to fetch'},status:0}}return{data:{ok:true},error:null,status:200}}
  if(n==='get_me')return{data:u?{id:u,username:NAME[u],avatar:{skin:2,hair:'kurz',hc:1,beard:'ohne',eyes:'ohne'},xp:500,coins:stand(u),level:2,ledger:[],has_pin:true}:null,error:null,status:200};
  if(n==='checkin_token_info'){if(!S.info)return{data:null,error:{code:'PGRST202',message:'Could not find the function public.checkin_token_info(p_token) in the schema cache'},status:404};
    return a.p_token==='ALT00000'?{data:null,error:{message:'Code abgelaufen oder ungültig'},status:400}:{data:{station:'Keller <i>',owner:'Olli'},error:null,status:200}}
  if(n==='checkin_token_use'){S.eingecheckt.push(a.p_token);return{data:{station:'s',owner:'Olli'},error:null,status:200}}
  return{data:null,error:null,status:200}};
const stand=u=>300+S.ledger[u].reduce((a,l)=>a+l[1],0);
const STUB=`(()=>{const u=id=>({user:{id,email:id+'@spieler.invalid'}});let cb=()=>{};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>{const w=await window.__wer();return{data:{session:w?u(w):null}}},onAuthStateChange:c=>{cb=c;window.__cb=c},signOut:async()=>cb('SIGNED_OUT')},
 rpc:(n,a)=>window.__srv(n,a),from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const start=async(pfad='')=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:O?2:1,serviceWorkers:'block'});
  await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));await c.route(/three\.min\.js/,r=>r.abort());
  await c.exposeFunction('__srv',async(n,a)=>{const r=kern(n,a);await new Promise(r=>setTimeout(r,S.warte||5));return r});await c.exposeFunction('__wer',()=>S.wer);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());await p.goto(U+pfad);await fertig(p);return p};
const fertig=p=>p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:15000}),ruhe=async p=>{await p.waitForTimeout(350);await fertig(p);await p.waitForTimeout(60)};
const plan=p=>p.evaluate(()=>{const q=me();coachPlan(q);q.st.coach.plan.items=[{id:'scoring',mode:'scoring',o:{},name:'Scoring 30',why:'x',done:false}];saveP()});
const spiel=(p,extra=[])=>p.evaluate(extra=>{const q=me();startGame('scoring',{},[{kind:'p',pid:q.id,name:q.name},...extra]);let n=0;while(G.over===null&&n++<99){for(let k=0;k<3;k++)throwDart({n:20,m:3},'tap');next()}return G.cid},extra);
const lad=(p,k)=>p.evaluate(k=>store.get(k,[]),k),toasts=p=>p.evaluate(()=>$('toast').innerText);
const bon=u=>S.ledger[u].filter(l=>l[0]!=='Match').map(l=>l[0]);
const heute=p=>p.evaluate(()=>dayKey());

console.log('Bonus nach der Übertragung');neu();
{const p=await start();await plan(p);S.warte=120;await spiel(p);await p.waitForTimeout(900);await ruhe(p);S.warte=0;
 const l=S.log.filter(x=>/submit|claim/.test(x));ok(l[0]==='submit_match'&&l.filter(x=>x==='submit_match').length===1&&l.length>=3,'erst das Spiel, dann die Boni',l);
 ok(bon(A).includes('plan:'+await heute(p))&&bon(A).includes('badge:plan1'),'Tagesplan und Erfolg bezahlt',bon(A));ok((await lad(p,'boni')).length===0,'nichts mehr gemerkt');
 ok(await p.evaluate(()=>me().coins)===stand(A),'Kontostand auf dem Handy stimmt',[await p.evaluate(()=>me().coins),stand(A)]);await p.context().close()}

console.log('Ohne Netz');neu();
{const p=await start();await plan(p);S.netz=false;await spiel(p);await ruhe(p);
 ok((await lad(p,'cq')).length===1&&(await lad(p,'boni')).length>=2&&!bon(A).length,'Spiel und Boni warten');ok(!S.log.some(x=>x.startsWith('claim')),'ohne Übertragung kein Abholen');
 S.wer=null;await p.reload();await fertig(p);ok((await lad(p,'cq')).length===1,'Neuladen ohne Netz: alles noch da');
 S.wer=A;S.netz=true;await p.evaluate(()=>{localStorage.setItem('180.auth','{}');dispatchEvent(new Event('online'))});await p.waitForTimeout(400);await ruhe(p);
 ok(Object.keys(S.matches).length===1&&(await lad(p,'cq')).length===0,'Netz wieder da: Spiel übertragen, auch wenn die App ohne Netz gestartet ist');ok(bon(A).length===2&&(await lad(p,'boni')).length===0,'Boni genau einmal',bon(A));
 await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p);await p.reload();await ruhe(p);ok(bon(A).length===2,'kein zweites Mal');await p.context().close()}

console.log('Antwort geht verloren');neu();
{const p=await start();await plan(p);S.verschluckt=9;await spiel(p);await ruhe(p);ok((await lad(p,'cq')).length===1&&Object.keys(S.matches).length===1,'Server hat das Spiel, die App weiß es nicht');
 S.verschluckt=0;await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p);
 ok((await lad(p,'cq')).length===0&&S.ledger[A].filter(l=>l[0]==='Match').length===1,'zweites Senden: „schon da“ räumt auf, Münzen nur einmal');ok(await p.evaluate(()=>me().coins)===stand(A),'Kontostand geholt');
 await p.waitForFunction(()=>view==='summary',null,{timeout:20000});{const t=await p.innerText('#app');ok(/ist übertragen/.test(t),'Ergebnis sagt, dass es übertragen ist',[t.slice(0,400),await p.evaluate(()=>[view,CL.res])])}ok(bon(A).length===2,'Boni trotzdem da',bon(A));
 S.verschluckt=1;S.ledger[A]=S.ledger[A].filter(l=>l[0]==='Match');await p.evaluate(()=>bonusMerken(me(),'badge:seg60'));await ruhe(p);await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p);
 ok(bon(A).length===1&&(await lad(p,'boni')).length===0,'Bonus-Antwort verloren: einmal bezahlt, dann abgehakt',bon(A));await p.context().close()}

console.log('Ablehnung und überlasteter Server');neu();
{const p=await start();S.fehler=[{message:'Ungültiges Ergebnis',code:'P0001'}];const c1=await spiel(p);await ruhe(p);
 ok((await lad(p,'cq')).length===0&&(await lad(p,'cqWeg')).length===1,'abgelehnt: aus der Schlange, aber aufgehoben');ok(/Konto/.test(await toasts(p)),'Meldung sagt, wo es liegt',await toasts(p));
 await spiel(p);await ruhe(p);ok(Object.keys(S.matches).length===1,'das nächste Spiel kommt durch');
 await p.evaluate(()=>{ACT.cloud()});ok(/Nicht übertragen/.test(await p.innerText('#modal')),'Eintrag im Konto');await p.click('[data-act=cWeg]');if(O)await p.screenshot({path:O+'/nicht-uebertragen.png'});
 ok(/Ungültiges Ergebnis/.test(await p.innerText('#modal')),'mit Grund');await p.click('[data-act=cWegNeu]');await ruhe(p);ok(!!S.matches[c1]&&(await lad(p,'cqWeg')).length===0,'nochmal gesendet und angekommen');
 await p.evaluate(()=>closeModal());S.fehler=[{message:'canceling statement due to statement timeout',code:'57014',status:500}];await spiel(p);await ruhe(p);
 ok((await lad(p,'cq')).length===1&&(await lad(p,'cqWeg')).length===0,'Server überlastet: bleibt in der Schlange');await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p);ok((await lad(p,'cq')).length===0,'und geht beim nächsten Mal durch');
 S.fehler=Array(20).fill({message:'interner Fehler',code:'XX000',status:500});await spiel(p);for(let i=0;i<9;i++){await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p)}
 ok((await lad(p,'cq')).length===0&&(await lad(p,'cqWeg')).length===1,'immer derselbe Fehler: nach acht Versuchen aus der Schlange, aber aufgehoben');
 S.fehler=[{message:'Zu viele Spiele auf einmal, Verbindung bitte später erneut versuchen',code:'P0001'}];await spiel(p);await ruhe(p);ok((await lad(p,'cq')).length===1,'zu viele Spiele: wartet');await p.context().close()}

console.log('Korrektur während der Übertragung');neu();
{const p=await start();S.netz=false;await spiel(p);await ruhe(p);S.netz=true;S.warte=250;
 await p.evaluate(()=>{dispatchEvent(new Event('online'));setTimeout(()=>{const j=structuredClone(CL.queue[0]);CL.queue=[j,{...j,client_id:'zweites-spiel'}];store.set('cq',CL.queue)},60)});await p.waitForTimeout(1200);await ruhe(p);
 ok(!!S.matches['zweites-spiel']&&(await lad(p,'cq')).length===0,'kein falscher Eintrag gelöscht',Object.keys(S.matches));await p.context().close()}

console.log('Zwei Konten, Freund nicht mehr eingecheckt');neu();
{const p=await start();S.netz=false;const c=await spiel(p);await ruhe(p);await p.evaluate(()=>bonusMerken(me(),'badge:plan1'));S.netz=true;S.wer=B;await p.evaluate(()=>window.__cb('SIGNED_IN'));await p.waitForTimeout(500);await ruhe(p);
 ok(!S.matches[c]&&(await lad(p,'cq')).length===1&&(await lad(p,'cqWeg')).length===0&&!bon(B).length,'anderes Konto angemeldet: Spiel und Bonus warten auf ihren Besitzer');
 S.wer=A;await p.evaluate(()=>window.__cb('SIGNED_IN'));await p.waitForTimeout(500);await ruhe(p);ok(S.matches[c]?.u===A&&bon(A).includes('badge:plan1'),'zurück beim ersten Konto: alles kommt an');
 const c2=await p.evaluate(F=>{const q=newProfile('Fred',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},'sh_black');q.cloud=F;q.checked=Date.now()+1e6;P.push(q);startGame('x01',{start:301,out:1,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'p',pid:q.id,name:'Fred'}]);
   const v=l=>{l.forEach(d=>throwDart(d,'tap'));next()},T={n:20,m:3},E={n:1,m:1};v([T,T,T]);v([E,E,E]);v([T,E,{n:20,m:1}]);v([E,E,E]);v([{n:20,m:2}]);return G.cid},F);await ruhe(p);
 const m=S.matches[c2]?.p;ok(m&&m.players[0].player===A&&m.players[1].player===null&&m.players[1].kind==='g','abgelaufener Freund zählt als Gast, das Spiel bleibt',m?.players.map(q=>[q.name,q.kind]));ok(/Fred/.test(await toasts(p)),'mit Hinweis');await p.context().close()}

console.log('Einchecken per Link');neu();
{let p=await start('?checkin=ab12cd34');await p.waitForSelector('[data-act=cEinJa]');const t=await p.innerText('#modal');ok(!S.eingecheckt.length,'nichts passiert ohne Antwort');
 ok(/Mocker/.test(t)&&/Olli/.test(t)&&/Keller <i>/.test(t),'zeigt wer und wo, Name bleibt Text',t);if(O)await p.screenshot({path:O+'/einchecken.png'});
 await p.click('[data-act=cEinNein]');await p.evaluate(()=>go('profile'));await p.waitForTimeout(500);await p.reload();await ruhe(p);ok(!S.eingecheckt.length&&await p.evaluate(()=>$('modal').hidden),'Nein heißt nein, auch nach dem Neuladen');
 await p.goto(U+'?checkin=ab12cd34');await p.click('[data-act=cEinJa]');await p.waitForTimeout(300);ok(S.eingecheckt.join()==='AB12CD34','Ja checkt genau einmal ein',S.eingecheckt);ok(/Eingecheckt bei Olli/.test(await toasts(p)),'mit Meldung');
 S.info=false;await p.goto(U+'?checkin=ab12cd34');await p.waitForSelector('[data-act=cEinJa]');ok(/AB12CD34/.test(await p.innerText('#modal'))&&S.eingecheckt.length===1,'Server kennt die Auskunft noch nicht: fragt trotzdem');
 S.info=true;await p.goto(U+'?checkin=ALT00000');await p.waitForTimeout(700);ok(/abgelaufen/.test(await toasts(p))&&await p.evaluate(()=>$('modal').hidden),'alter Code: klare Meldung');
 await p.evaluate(()=>ACT.cCode());await p.fill('#cCode','ef56ab78');await p.click('#modal .btn-acc');await p.waitForTimeout(300);ok(S.eingecheckt.at(-1)==='EF56AB78','selbst eingetippt: checkt direkt ein');
 S.wer=null;await p.context().close();p=await start('?checkin=ab12cd34');ok(/anmeld/i.test(await p.innerText('#modal')),'ohne Anmeldung kommt erst das Konto');S.wer=A;await p.evaluate(()=>window.__cb('SIGNED_IN'));await p.waitForSelector('[data-act=cEinJa]');ok(true,'nach dem Anmelden kommt die Frage');await p.context().close()}
ok(!err.length,'keine Skriptfehler',err);await b.close();console.log(f?f+' Fehler':'Alles ok');process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
