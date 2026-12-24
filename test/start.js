// Einlass: ohne eigenes Konto kommt niemand in die App. Server nachgebildet. Aufruf: node test/start.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const K={},prof={};let nr=0;   // Konten auf dem nachgebildeten Server
const srv=(n,a,uid)=>{a=a||{};const n2=Object.values(K).find(k=>k.name.toLowerCase()===String(a.p_username||a.email||'').toLowerCase()||k.email===a.email);
  if(n==='signin')return n2&&n2.pw===a.password?{data:{user:{id:n2.id,email:n2.email}}}:{error:{message:'Invalid login credentials'}};
  if(n==='register_account'){if(n2)return{data:{error:'Den Namen gibt es schon.'}};const id='konto00'+(++nr);K[id]={id,name:a.p_username,pw:a.p_password,email:a.p_email||a.p_username.toLowerCase()+'@spieler.invalid'};return{data:{email:K[id].email}}}
  if(n==='login_email')return{data:n2?.email||'x@spieler.invalid'};
  if(n==='create_profile'){prof[uid]={...(prof[uid]||{xp:0,coins:300,level:1,ledger:[],loadout:{shirt:a.p_shirt||'sh_black'}}),id:uid,username:a.p_username,avatar:a.p_avatar,has_pin:!!a.p_pin};return{data:prof[uid]}}
  if(n==='get_me')return{data:prof[uid]||null};return{data:null}};
const STUB=`(()=>{const A='180.auth',s=()=>{try{return JSON.parse(localStorage.getItem(A))}catch{return null}};let cb=()=>{};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:s()}}),onAuthStateChange:c=>{cb=c},signOut:async()=>{localStorage.removeItem(A);cb('SIGNED_OUT')},
 signInWithPassword:async a=>{const r=await __srv('signin',a);if(r.error)return r;localStorage.setItem(A,JSON.stringify({user:r.data.user}));cb('SIGNED_IN');return{data:r.data,error:null}}},
 rpc:async(n,a)=>{const r=await __srv(n,a,s()?.user?.id);return{data:null,error:null,...r}},from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const geraet=async(vp={width:393,height:852})=>{const c=await b.newContext({viewport:vp,deviceScaleFactor:O?2:1,serviceWorkers:'block'});await c.exposeFunction('__srv',srv);await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
  await c.addInitScript(()=>{localStorage.setItem('180.torTest','1');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,prof:1}))});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());return p};
const bis=(p,fn,a)=>p.waitForFunction(fn,a,{timeout:8000}).then(()=>true,()=>false),foto=(p,n)=>O&&p.screenshot({path:`${O}/${n}.png`});
const p=await geraet();await p.goto(U);await p.waitForSelector('.st');ok(await p.$('#uName')&&!await p.$('#eName')&&!await p.isVisible('#nav button'),'neues Gerät: nur Registrieren oder Anmelden');await p.waitForTimeout(500);await foto(p,'neu');
for(const v of['home','play','online','profile','game','shop'])await p.evaluate(v=>go(v),v);ok(await p.$('.st')&&await p.evaluate(()=>view==='onboard'),'kein Weg daran vorbei');
await p.fill('#uName','Tom');await p.fill('#uPw','geheim1');await p.click('.st-form .btn-acc');ok(await bis(p,()=>!!document.querySelector('#eName')),'Konto erstellt, jetzt die Figur');ok(await p.evaluate(()=>EDIT.name==='Tom'&&$('eName').readOnly&&$('modal').hidden),'Name steht fest');await p.waitForTimeout(900);await foto(p,'figur');ok(!!await p.$('#eName'),'der Abgleich im Hintergrund stört nicht');
await p.click('[data-act=esave]');ok(await bis(p,()=>view==='home'&&me()?.name==='Tom'&&isOwnCloud(me())),'danach in der App als Tom');
await p.reload();ok(await bis(p,()=>view==='home'&&me()?.name==='Tom'),'nach dem Neuladen weiter angemeldet');
await p.evaluate(()=>{settingsModal()});ok(!await p.$('#modal [data-act=delprof]'),'eigenes Konto lässt sich nicht aus Versehen löschen');await p.evaluate(()=>closeModal());
await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:'Tom'},{kind:'g',name:'Gast'}]));await p.evaluate(()=>{localStorage.removeItem('180.auth');throwDart({n:20,m:3},'tap');go('game')});ok(await p.evaluate(()=>view==='game'&&G.turn.length===1),'laufendes Spiel wird nicht unterbrochen');await p.evaluate(()=>localStorage.setItem('180.auth',JSON.stringify({user:{id:me().cloud}})));
await p.evaluate(()=>{go('home');return ACT.cOut()});ok(await bis(p,()=>!!document.querySelector('.st #lName')),'abgemeldet: wieder die Anmeldung');ok(await p.inputValue('#lName')==='Tom','Name ist vorausgefüllt');await foto(p,'wieder');
await p.fill('#lPw','falsch99');await p.click('.st-form .btn-acc');ok(await bis(p,()=>/falsch/.test($('aMsg').textContent)),'falsches Passwort: klare Meldung');ok(await p.inputValue('#lName')==='Tom','Eingabe bleibt stehen');
// anderes Konto auf demselben Gerät
await p.click('[data-act=stTab][data-v=up]');ok(await p.inputValue('#uName')===''&&!await p.$('#uImp'),'fremder Fortschritt wird nicht angeboten');await p.fill('#uName','tom');await p.fill('#uPw','anderes1');await p.click('.st-form .btn-acc');ok(await bis(p,()=>/gibt es schon/.test($('aMsg').textContent)),'vergebener Name wird abgelehnt');
await p.fill('#uName','Kim');await p.click('.st-form .btn-acc');await bis(p,()=>EDIT?.name==='Kim');await p.click('[data-act=esave]');await bis(p,()=>view==='home'&&me()?.name==='Kim');
ok(await p.evaluate(()=>P.map(q=>q.name).join()==='Kim'&&G===null),'Kim sieht weder Toms Profil noch sein Spiel');
await p.evaluate(()=>ACT.cOut());await bis(p,()=>!!$('lName'));await p.fill('#lName','Tom');await p.fill('#lPw','geheim1');await p.click('.st-form .btn-acc');ok(await bis(p,()=>view==='home'&&me()?.name==='Tom'&&P.length===1),'Tom kommt mit seinem Passwort zurück, ohne Kim');
// Einladungslink auf neuem Gerät, vorhandenes Konto
const q=await geraet({width:1180,height:820});await q.goto(U+'?join=ABCDEF');await q.waitForSelector('.st');ok(/eingeladen/.test(await q.textContent('.st')),'Einladung: erst anmelden');await q.waitForTimeout(400);await foto(q,'einladung');await q.evaluate(()=>{window.__j=Online.state().code});ok(!await q.evaluate(()=>__j),'vorher kein Beitritt');
await q.click('[data-act=stTab][data-v=in]');await q.fill('#lName','Tom');await q.fill('#lPw','geheim1');await q.click('.st-form .btn-acc');ok(await bis(q,()=>Online.state().code==='ABCDEF'&&me()?.name==='Tom'),'nach dem Anmelden direkt in den Raum');
// bisheriger Spieler ohne Konto, Kamera-Handy
const r=await geraet();await r.addInitScript(()=>{if(!localStorage.getItem('180.alt')){localStorage.setItem('180.alt','1');localStorage.removeItem('180.torTest')}});await r.goto(U);await r.fill('#eName','Olli');await r.click('[data-act=esave]');await bis(r,()=>me()?.name==='Olli');await r.evaluate(()=>{me().xp=700;saveP()});await r.reload();
ok(await bis(r,()=>!!document.querySelector('.st #uName'))&&await r.inputValue('#uName')==='Olli'&&await r.isChecked('#uImp'),'alter Spieler ohne Konto: Fortschritt wird übernommen');await r.fill('#uPw','ollis1');await r.click('.st-form .btn-acc');await bis(r,()=>!!EDIT?.id);await r.click('[data-act=esave]');ok(await bis(r,()=>view==='home'&&P.length===1&&isOwnCloud(me())),'genau ein Profil danach');
const k=await geraet();await k.goto(U+'?cam=123456');await k.waitForTimeout(700);ok(!await k.$('.st')&&await k.evaluate(()=>view==='camlink'),'Kamera-Handy braucht kein Konto');
ok(!err.length,'keine Seitenfehler '+err.slice(0,3).join(' | '));await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,400));process.exit(1)});
