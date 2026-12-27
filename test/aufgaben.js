// Tagesaufgaben mit Konto: Die App zeigt, was der Server führt, und schreibt selbst nichts gut. Server nachgebildet nach _ensure_quests, get_me und
// submit_match aus supabase/. Aufruf: node test/aufgaben.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t,x)=>{console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)f++};
const A='aaaaaaaa-0000-4000-8000-000000000001',B='bbbbbbbb-0000-4000-8000-000000000002';
const tag=(t=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(t);
const woche=()=>{const d=new Date(tag()+'T12:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const j=d.getUTCFullYear();return j+'-'+String(Math.ceil(((d-Date.UTC(j,0,1))/864e5+1)/7)).padStart(2,'0')};
const D=(id,text,metric,goal,coins,kind='day')=>({id,text,metric,goal,coins,kind,progress:0,done:false,period:kind==='day'?'D'+tag():'W'+woche()});
const neueListe=()=>[D('dbl','Triff 15 Doubles','dbl',15,60),D('t140','Wirf eine 140+','v140',1,70),D('cam','Spiele ein Match per Kamera','cam',1,80),D('w_ton','Wirf 20× 100+','v100',20,250,'week'),D('w_darts','Wirf 1.000 Pfeile','darts',1000,250,'week')];
let S;const neu=()=>S={netz:true,wer:A,coins:300,zahl:40,matches:{},q:neueListe(),ledger:[],bonus:[]};
const kern=(n,a)=>{if(n==='get_me')S.holt=(S.holt||0)+1;if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'},status:0};const gut=data=>({data,error:null,status:200});
  if(n==='submit_match'){const p=a.p;if(S.matches[p.client_id])return gut({match:1,dup:true});S.matches[p.client_id]=p;const m=p.players.find(q=>q.player===S.wer);let c=S.zahl;const qd=[];
    if(m)for(const q of S.q){if(q.done)continue;const s=m.summary,v={darts:s.thrown,prac:p.multi?0:1}[q.metric]??s[q.metric]??0;q.progress=Math.min(q.goal,q.progress+v);if(q.progress>=q.goal){q.done=true;c+=q.coins;qd.push({text:q.text,coins:q.coins});S.ledger.push({a:q.coins,r:'Aufgabe: '+q.text,t:Date.now()})}}
    S.coins+=c;return gut({match:1,cam_ratio:0,players:m?[{player:S.wer,coins:c,balance:S.coins,breakdown:{Training:S.zahl},quests:qd,achievements:[],lv0:2,lv1:2,streak:1}]:[]})}
  if(n==='claim_bonus'){if(S.bonusNein)return gut({error:'erst spielen'});if(S.bonus.includes(a.p_key))return gut({ok:false,dup:true});S.bonus.push(a.p_key);S.coins+=100;return gut({ok:true,amount:100})}
  if(n==='get_me')return gut(S.wer?{id:S.wer,username:'Mocker',avatar:{skin:2,hair:'kurz',hc:1,beard:'ohne',eyes:'ohne'},xp:500,coins:S.coins,level:2,ledger:S.ledger,has_pin:true,...(S.ohneListe?{}:{quests:S.q.map(({metric,...q})=>q)})}:null);
  return gut(null)};
const STUB=`(()=>{const u=id=>({user:{id,email:id+'@spieler.invalid'}});let cb=()=>{};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>{const w=await window.__wer();return{data:{session:w?u(w):null}}},onAuthStateChange:c=>{cb=c;window.__cb=c},signOut:async()=>cb('SIGNED_OUT')},
 rpc:(n,a)=>window.__srv(n,a),from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const fertig=p=>p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:15000}),ruhe=async p=>{await p.waitForTimeout(350);await fertig(p);await p.waitForTimeout(60)};
const start=async()=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:O?2:1,serviceWorkers:'block'});
  await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));await c.route(/three\.min\.js/,r=>r.abort());
  await c.exposeFunction('__srv',async(n,a)=>{const r=kern(n,a);await new Promise(r=>setTimeout(r,S.warte||5));return r});await c.exposeFunction('__wer',()=>S.wer);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());await p.goto(U);await fertig(p);return p};
// 30 Pfeile auf ein Feld. Liefert Münzen vorher und nachher, und was die App dabei selbst für Aufgaben gutgeschrieben hat
const spiel=(p,d={n:20,m:3})=>p.evaluate(d=>{const q=me(),vor=q.coins;startGame('scoring',{},[{kind:'p',pid:q.id,name:q.name}]);let n=0;while(G.over===null&&n++<99){for(let k=0;k<3;k++)throwDart(d,'tap');next()}const r=lastRes.find(x=>x.p);return{cid:G.cid,vor,nach:q.coins,selbst:r.qDone.reduce((a,x)=>a+x.c,0),rest:r.brk.reduce((a,x)=>a+x[1],0)+r.newA.filter(a=>a.id!=='plan1').reduce((a,x)=>a+x.paid,0)}},d);
const an=async p=>{S.netz=true;await p.evaluate(()=>dispatchEvent(new Event('online')));await ruhe(p)};
const muenzen=p=>p.evaluate(()=>me().coins),heim=async p=>{await p.evaluate(()=>{closeModal();go('home')});await p.waitForTimeout(150);return p.innerText('.hub-tasks')};
const alt=p=>p.evaluate(()=>{me().q={day:dayKey(),l:[{id:'ton',g:1,v:0,done:false},{id:'prac',v:0,done:false},{id:'win',v:0,done:false}]};saveP()});
const bild=async(p,n)=>{if(O){await p.locator('.hub-tasks').scrollIntoViewIfNeeded();await p.waitForTimeout(400);await p.screenshot({path:O+'/'+n+'.png'})}};
const teil=async(n,fn)=>{console.log(n);neu();try{await fn()}catch(e){ok(false,'Abschnitt bricht ab',e.message.split('\n')[0])}};

await teil('Münzen verschwinden nach dem Abgleich nicht',async()=>{S.q=S.q.filter(q=>q.id!=='t140');const p=await start();await alt(p);S.netz=false;const r=await spiel(p);S.zahl=r.rest;const da=await muenzen(p);await an(p);const dann=await muenzen(p);
  console.log(`         nach dem Spiel ${da}, nach dem Abgleich ${dann}, davon hat die App selbst ${r.selbst} für Aufgaben gutgeschrieben`);
  ok(r.selbst===0,'die App zahlt mit Konto keine Aufgabe selbst',r);ok(dann>=da,'nach dem Abgleich sind es nicht weniger',[da,dann]);ok(dann===S.coins,'Stand wie auf dem Server');await p.context().close()});

await teil('Die Liste kommt vom Server',async()=>{const p=await start();S.zahl=40;let t=await heim(p);
  ok(/Triff 15 Doppel/i.test(t)&&/Wirf 140 oder mehr/i.test(t)&&/Spiele ein Match mit Kamera/i.test(t),'alle drei Aufgaben, in den Worten der App',t);ok(/\+60/.test(t)&&/\+70/.test(t)&&/\+80/.test(t),'mit den Münzen vom Server',t);ok(!/Doubles|140\+|Wochen|1\.000/i.test(t),'nichts vom Wochenteil, keine Serverworte',t);await bild(p,'server');
  await spiel(p,{n:8,m:2});await ruhe(p);await p.waitForFunction(()=>view==='summary');t=await p.innerText('#app');ok((t.match(/Aufgabe: Triff 15 Doppel/g)||[]).length===1&&!/Aufgabe erledigt/.test(t),'auf der Ergebnisseite einmal gefeiert',t);
  ok(!/Aufgabe/.test(await p.evaluate(()=>$('toast').innerText)),'keine zweite Meldung daneben');
  t=await heim(p);ok(/1 von 3 erledigt/.test(t)&&/Erledigt/.test(t),'danach abgehakt',t);await bild(p,'erledigt');const c=await muenzen(p);await p.reload();await ruhe(p);ok(await muenzen(p)===c&&c===S.coins,'nach dem Neuladen derselbe Stand',[c,S.coins]);
  await p.evaluate(()=>ACT.cLedger());ok(/Aufgabe: Triff 15 Doppel/.test(await p.innerText('#modal')),'Münz-Verlauf mit denselben Worten');
  const w=await p.evaluate(()=>window.wochenAufgaben?.(me()).map(q=>[q.t,q.g,q.v]));ok(JSON.stringify(w?.[0])===JSON.stringify(['Wirf 20× 100 oder mehr',20,0])&&w?.length===2,'Wochenaufgaben liegen bereit',w);await p.context().close()});

await teil('Ohne Netz',async()=>{const p=await start();const vor=await heim(p);S.netz=false;S.wer=null;await p.reload();await ruhe(p);let t=await heim(p);ok(t===vor,'die Liste von heute bleibt stehen',t);S.wer=A;
  await spiel(p,{n:8,m:2});await ruhe(p);t=await heim(p);ok(/0 von 3 erledigt/.test(t)&&/1 Spiel ist noch nicht übertragen/.test(t),'nichts versprochen, das wartende Spiel steht dabei',t);await bild(p,'wartet');
  await p.evaluate(()=>{G=null;saveG();localStorage.setItem('180.auth','{}')});await an(p);await p.waitForTimeout(100);t=await heim(p);ok(/1 von 3 erledigt/.test(t)&&!/übertragen/.test(t),'nach dem Verbinden zählt es',t);ok((await p.innerText('#toast')).match(/Triff 15 Doppel/g)?.length===1,'mit einer Meldung, weil die Ergebnisseite zu ist',await p.innerText('#toast'));
  const m=await p.evaluate(()=>me().coins);await an(p);ok(await muenzen(p)===m,'nochmal verbinden ändert nichts');
  S.netz=false;await p.evaluate(()=>{for(const q of me().sq||[])q.period=q.period[0]+'2020-01-01';saveP();go('home')});t=await heim(p);ok(/sobald du verbunden bist/.test(t)&&!/\+\d/.test(t),'Liste von gestern: ehrlicher Satz, keine Münzen',t);await bild(p,'gestern');
  S.ohneListe=true;await an(p);t=await heim(p);ok(!/\+\d|undefined|NaN/.test(t),'Server ohne Liste: nichts erfunden',t);await p.context().close()});

await teil('Über Nacht offen',async()=>{const p=await start();const gestern=()=>p.evaluate(()=>{for(const q of me().sq)q.period=q.period[0]+'2020-01-01';saveP();CL.frisch=0});
  await heim(p);await gestern();await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500);ok(/0 von 3 erledigt/.test(await p.innerText('.hub-tasks')),'App zurückgeholt: die neue Liste kommt von selbst',await p.innerText('.hub-tasks'));
  await p.evaluate(()=>go('shop'));await gestern();await p.evaluate(()=>go('home'));await p.waitForTimeout(500);ok(/0 von 3 erledigt/.test(await p.innerText('.hub-tasks')),'auch beim Öffnen der Startseite');
  S.netz=false;await gestern();S.holt=0;await heim(p);for(let i=0;i<5;i++)await heim(p);ok(S.holt===1,'ohne Netz fragt sie nicht ständig nach',S.holt);await p.context().close()});

await teil('Abgemeldet',async()=>{const p=await start();const gestern=()=>p.evaluate(()=>{for(const q of me().sq||[])q.period=q.period[0]+'2020-01-01';saveP()});
  await p.evaluate(()=>ACT.cOut());S.wer=null;await spiel(p,{n:8,m:2});await p.waitForTimeout(300);let t=await heim(p);ok(/1 Spiel ist noch nicht übertragen/.test(t)&&/Melde dich dafür an/.test(t),'das wartende Spiel nennt das Anmelden',t);await bild(p,'abgemeldet_spiel');await gestern();t=await heim(p);ok(/Melde dich an/.test(t)&&!/verbunden|\+\d/.test(t),'am nächsten Tag steht da, dass er sich anmelden muss',t);await bild(p,'abgemeldet');
  await p.setViewportSize({width:320,height:844});await bild(p,'abgemeldet_320');
  const kn=await p.evaluate(()=>{const b=document.querySelector('.hub-qh button'),r=b?.getBoundingClientRect();return b&&[b.textContent,r.height,document.documentElement.scrollWidth<=innerWidth]});ok(kn?.[0]==='Anmelden'&&kn[1]>=44&&kn[2],'neben dem Satz steht ein Knopf zum Anmelden',JSON.stringify(kn));
  await p.click('.hub-qh button');await p.waitForSelector('#modal form[data-form=login]',{timeout:5000}).catch(()=>{});ok(await p.evaluate(()=>!!document.querySelector('#modal form[data-form=login]')),'der Knopf öffnet die Anmeldung');await p.evaluate(()=>closeModal());await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>localStorage.setItem('180.auth','{}'));t=await heim(p);ok(/sobald du verbunden bist/.test(t)&&!/Melde dich an/.test(t),'mit Anmeldung im Speicher wartet er nur auf das Netz',t);
  S.wer=A;await p.evaluate(()=>window.__cb('SIGNED_IN'));await ruhe(p);t=await heim(p);ok(/1 von 3 erledigt/.test(t)&&!/Melde dich|verbunden|übertragen/.test(t),'nach dem Anmelden ist die Liste da und das Spiel zählt',t);ok(!await p.$('.hub-qh button'),'angemeldet gibt es den Knopf nicht mehr');await p.context().close()});

await teil('Tag des Updates',async()=>{const p=await start();const stelle=()=>p.evaluate(()=>{const q=me();q.q={day:dayKey(),l:[{id:'ton',g:1,v:1,done:true},{id:'prac',v:0,done:false},{id:'win',v:0,done:false}]};q.coins+=60;delete q.sq;saveP();$('toast').innerHTML=''});
  await stelle();const da=await muenzen(p);S.netz=false;await p.reload();await ruhe(p);ok(await muenzen(p)===da,'ohne Netz bleibt der Stand stehen');ok(/sobald du verbunden bist/.test(await heim(p)),'die alte Liste gilt nicht mehr');
  S.netz=true;await p.evaluate(()=>window.__cb('SIGNED_IN'));await ruhe(p);let t=await p.innerText('#toast');ok(/Tagesaufgaben kommen ab jetzt vom Konto/.test(t),'sinkt der Stand, steht dabei warum',t);
  await p.evaluate(()=>{$('toast').innerHTML='';window.__cb('SIGNED_IN')});await ruhe(p);ok(!/Tagesaufgaben/.test(await p.innerText('#toast')),'nur einmal');await p.context().close()});

await teil('Coach-Tagesplan',async()=>{const p=await start();const plan=()=>p.evaluate(()=>{const q=me();coachPlan(q);q.st.coach.plan.paid=false;q.st.coach.plan.items=[{id:'scoring',mode:'scoring',o:{},name:'Scoring 30',why:'x',done:false}];for(const a of ACH)if(a.id!=='plan1')q.ach[a.id]=q.ach[a.id]||1;saveP()});
  await plan();S.netz=false;const r=await spiel(p);S.zahl=r.rest;const da=await muenzen(p);S.netz=true;S.bonusNein=true;await an(p);ok(await muenzen(p)>=da,'Server zahlt den Bonus noch nicht: nichts verschwindet',[da,await muenzen(p)]);
  await p.waitForTimeout(1200);S.bonusNein=false;await an(p);ok(S.bonus.join()==='plan:'+await p.evaluate(()=>dayKey())+',badge:plan1'&&await muenzen(p)===S.coins,'später kommen Plan und Erfolg genau einmal',[S.bonus,await muenzen(p),S.coins]);await p.context().close()});

await teil('Diese Woche',async()=>{S.q.find(q=>q.id==='w_ton').goal=5;const p=await start();const zeile=()=>p.evaluate(()=>{const e=document.querySelector('.hub-woche .klapp');return e&&{n:document.querySelectorAll('.hub-woche').length,offen:e.open,text:e.querySelector('summary').innerText.replace(/\s+/g,' '),h:e.querySelector('summary').getBoundingClientRect().height,in:!!e.closest('.hub-tasks')}});
  await heim(p);let z=await zeile();ok(z?.n===1&&z.in&&!z.offen&&/Diese Woche 0 von 2/i.test(z.text)&&z.h>=44,'eine zugeklappte Zeile unter Heute',z);await bild(p,'woche-zu');
  await p.locator('.hub-woche summary').click();const t=await p.innerText('.hub-woche');ok(/Wirf 20× 100 oder mehr/i.test(t)&&/\+250/.test(t)&&/1\.000 Pfeile/i.test(t),'aufgeklappt stehen die Aufgaben mit Münzen da',t);await bild(p,'woche-auf');await p.waitForTimeout(100);
  await heim(p);ok((await zeile()).offen,'offen bleibt offen');await p.locator('.hub-woche summary').click();await p.waitForTimeout(100);await heim(p);ok(!(await zeile()).offen,'zu bleibt zu');
  await spiel(p);await ruhe(p);await heim(p);z=await zeile();ok(z.offen&&/1 von 2/.test(z.text)&&/Erledigt/i.test(await p.innerText('.hub-woche')),'frisch geschafft: einmal von selbst offen',z);await bild(p,'woche-geschafft');
  if(O)for(const[w,h]of[[320,568],[844,390],[768,1024],[1280,800]]){await p.setViewportSize({width:w,height:h});await heim(p);await bild(p,'woche-'+w)}
  for(const w of[320,390,768,1280]){await p.setViewportSize({width:w,height:844});await heim(p);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.hub-woche *')].every(e=>e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline')),w+': nichts läuft quer')}
  await p.setViewportSize({width:390,height:844});await p.reload();await ruhe(p);await heim(p);ok(!(await zeile()).offen,'beim nächsten Start wieder zu',await zeile());
  await p.evaluate(()=>{for(const q of me().sq)if(q.kind==='week')q.period='W2020-01';saveP()});await heim(p);ok(!await zeile(),'Liste von letzter Woche: keine Zeile');await p.context().close()});

await teil('Diese Woche: Sonderfälle',async()=>{const p=await start(),da=()=>p.locator('.hub-woche').count();await heim(p);const vor=await p.innerText('.hub-woche');
  S.netz=false;S.wer=null;await p.reload();await ruhe(p);await heim(p);ok(await da()===1&&await p.innerText('.hub-woche')===vor,'Konto ohne Verbindung: die Zeile bleibt mit dem letzten Stand');S.wer=A;
  await p.evaluate(()=>{const q=me();q.wo='kaputt';saveP()});await heim(p);ok(await da()===1,'unlesbarer Merker stört nicht');
  await p.evaluate(()=>{const q=me();delete q.sq;delete q.wo;saveP()});await p.reload();await ruhe(p);await heim(p);ok(await da()===0,'alter Speicher ohne Wochenaufgaben: keine Zeile, kein Fehler');
  S.q=S.q.filter(q=>q.kind==='day');S.netz=true;await p.evaluate(()=>window.__cb('SIGNED_IN'));await ruhe(p);const t=await heim(p);ok(/0 von 3 erledigt/.test(t)&&await da()===0,'leere Wochenliste: Heute steht da, sonst nichts',t);await p.context().close()});

await teil('Freund an der Spielstation',async()=>{const p=await start();const t=await p.evaluate(B=>{const q=newProfile('Fred',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},'sh_black');q.cloud=B;q.checked=Date.now()+1e6;P.push(q);active=q.id;saveP();go('home');return document.querySelector('.hub-tasks').innerText},B);ok(!/\+\d/.test(t)&&/eigenen Handy/.test(t),'seine Aufgaben kennt dieses Gerät nicht und sagt es',t);await p.context().close()});

await teil('Ohne Konto bleibt alles wie bisher',async()=>{S.wer=null;const p=await start();await p.evaluate(()=>{const q=newProfile('Lokal',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},'sh_black');P.push(q);active=q.id;saveP();go('home')});await alt(p);const r=await spiel(p);ok(r.selbst===60&&r.nach-r.vor===r.rest+60,'die App zahlt selbst',r);await heim(p);ok(!await p.locator('.hub-woche').count(),'ohne Konto keine Wochenzeile');await p.evaluate(()=>go('summary'));
  await p.waitForFunction(()=>view==='summary');ok(/Aufgabe erledigt/.test(await p.innerText('#app')),'und feiert auf der Ergebnisseite');ok(/1 von 3 erledigt/.test(await heim(p)),'Liste vom Gerät');await p.context().close()});
ok(!err.length,'keine Skriptfehler',err);await b.close();console.log(f?f+' Fehler':'Alles ok');process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
