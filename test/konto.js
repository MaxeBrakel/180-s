// Konto und Geräteprofil: Nach dem Anmelden gibt es genau einen aktiven Spieler, das Konto. Aufruf: node test/konto.js [url] [bild]
const{chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8099/';let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)f++};
const STUB=`(()=>{const u=id=>({user:{id,email:id+'@spieler.invalid'}}),me=()=>localStorage.getItem('t.sess'),N={aaaa1111:'Mocker',bbbb2222:'Zweit'};let cb=()=>{};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:me()?u(me()):null}}),onAuthStateChange:c=>{cb=c},signOut:async()=>{localStorage.removeItem('t.sess');cb('SIGNED_OUT')},signInWithPassword:async()=>({error:null})},
 rpc:async n=>({data:n==='get_me'&&me()?{id:me(),username:N[me()],avatar:{skin:2,hair:'kurz',hc:1,beard:'ohne',eyes:'ohne'},xp:500,coins:77,level:2,ledger:[],has_pin:true}:null,error:null}),from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
await p.goto(URL);await p.waitForSelector('#eName');await p.fill('#eName','Test');await p.click('[data-act=esave]');await p.waitForFunction(()=>me()?.name==='Test');
const st=()=>p.evaluate(()=>({n:me()?.name,P:P.map(q=>q.name).join(),s:(SETUP?.parts||[]).map(q=>q.name).join()})),lade=async id=>{await p.evaluate(id=>id?localStorage.setItem('t.sess',id):0,id);await p.reload();await p.waitForFunction(()=>typeof P!=='undefined'&&window.__sb);await p.waitForTimeout(900)};
await p.evaluate(()=>{SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:'Test'}]};store.set('setup',SETUP)});
await lade('aaaa1111');let s=await st();ok(s.n==='Mocker','angemeldet: Mocker ist aktiv '+JSON.stringify(s));ok(s.s==='Mocker','auch in der Spielvorbereitung');ok(s.P==='Test,Mocker','Test ist nicht gelöscht');
await p.evaluate(()=>go('profile'));let t=await p.innerText('#app');ok(/Mocker · online/.test(t)&&!/\bTest\b/.test(t),'Profil zeigt nur Mocker');
await p.evaluate(()=>{const q=P.find(q=>q.name==='Test');ACT.pickprof({dataset:{id:q.id}})});await lade();s=await st();ok(s.n==='Test','bewusst gewählt: Test bleibt nach dem Neuladen');
await p.evaluate(()=>{closeModal();go('profile')});t=await p.innerText('#app');ok(/Angemeldet als Mocker/.test(t)&&/nur auf diesem Gerät/.test(t),'Hinweis erklärt, wer gerade zu sehen ist');if(process.argv[3])await p.screenshot({path:process.argv[3]});
await p.click('[data-act=cEigen]');s=await st();ok(s.n==='Mocker','ein Tipp führt zurück');
await lade('bbbb2222');s=await st();ok(s.n==='Zweit','anderes Konto angemeldet: das ist jetzt aktiv '+s.P);ok(await p.evaluate(()=>P.filter(q=>q.self).length===1),'nur ein eigenes Konto');
ok(!err.length,'keine Fehler '+err.join(' | '));await b.close();process.exit(f?1:0)})()
