// Eigener Name im Konto: ein alter Spieler auf dem Gerät mit gleichem Namen darf nicht im Weg stehen. Aufruf: node test/name.js [url]
const{chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/';let f=0;const ok=(c,t,x)=>{console.log((c?'  ok   ':'  FAIL ')+t+(c?'':' '+JSON.stringify(x)));if(!c)f++};
// Nachgebauter Server: ein Konto „Maxe“, der Name „Belegt“ gehört jemand anderem
const STUB=`(()=>{const S=window.__srv=JSON.parse(localStorage.getItem('t.srv')||'null')||{n:'Maxe',calls:[]},sp=()=>localStorage.setItem('t.srv',JSON.stringify(S));
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
const me=()=>localStorage.getItem('t.sess')?{id:'aaaa1111',username:S.n,avatar:S.av||{skin:2,hair:'kurz',hc:1,beard:'ohne',eyes:'ohne'},xp:500,coins:77,level:2,ledger:[],has_pin:true}:null;
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:me()?{user:{id:'aaaa1111',email:'a@spieler.invalid'}}:null}}),onAuthStateChange:()=>{},signOut:async()=>{}},
 rpc:async(n,a)=>{if(n==='create_profile'){S.calls.push(a.p_username);sp();if(a.p_username==='Belegt')return{data:null,error:{message:'Name vergeben'}};S.n=a.p_username;S.av=a.p_avatar;sp();return{data:me(),error:null}}return{data:n==='get_me'?me():null,error:null}},
 from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
await p.goto(URL);await p.waitForSelector('#eName');await p.fill('#eName','Mocker');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()?.name==='Mocker');
await p.evaluate(()=>{me().st.darts=99;saveP();localStorage.setItem('t.sess','1')});const lade=async()=>{await p.reload();await p.waitForFunction(()=>window.__sb&&me()?.cloud);await p.waitForTimeout(700)};await lade();
const st=()=>p.evaluate(()=>({ich:me().name,cloud:!!me().cloud,alle:P.map(q=>q.name+':'+(q.cloud?'konto':q.st.darts)).join(),srv:__srv.n,calls:__srv.calls.join()}));
const nenne=async n=>{await p.evaluate(()=>{ACT.edit()});await p.fill('#eName',n);await p.click('[data-act=esave]');await p.waitForTimeout(500);return p.evaluate(()=>document.getElementById('modal').hidden?'':document.getElementById('eMsg')?.textContent)};
let s=await st();ok(s.ich==='Maxe'&&/Mocker:99/.test(s.alle),'Ausgangslage wie gemeldet: Konto Maxe, alter Spieler Mocker',s);
let m=await nenne('Mocker');s=await st();ok(m===''&&s.ich==='Mocker'&&s.srv==='Mocker','das Konto darf wieder Mocker heißen',[m,s]);
ok(/Mocker 2:99/.test(s.alle),'der alte Spieler bleibt mit allen Werten da, als Mocker 2',s);
m=await nenne('Mocker');ok(m==='','Figur speichern mit unverändertem Namen geht',m);
await lade();s=await st();ok(s.ich==='Mocker'&&s.cloud,'Name bleibt nach dem Neuladen',s);
await nenne('Belegt');await p.waitForTimeout(300);s=await st();ok(s.ich==='Mocker'&&s.srv==='Mocker','fremder Name: der alte bleibt, die Figur wird gespeichert',s);
await p.evaluate(()=>{P.push({...newProfile('Kim',me().av,'sh_black'),cloud:'cccc3333'});saveP()});const v=(await st()).calls;m=await nenne('kim');s=await st();ok(/anderes Konto/.test(m)&&s.calls===v,'Name eines anderen Kontos bleibt gesperrt, nichts wird gesendet',[m,s]);
await p.evaluate(()=>{closeModal();ACT.newprof()});await p.fill('#eName','Mocker');await p.click('[data-act=esave]');ok(/So heißt schon/.test(await p.textContent('#eMsg')),'neuer Spieler ohne Konto bekommt keinen doppelten Namen');
ok(!err.length,'keine Fehler',err);await b.close();process.exit(f?1:0)})()
