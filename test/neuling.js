// Neuling: zum ersten Mal in der App, vom Einlass bis zum ersten Spiel. Server nachgebildet. Aufruf: node test/neuling.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
// __fehler: englische Meldung, die der nachgebildete Server als Nächstes liefert
const STUB=`(()=>{const A='180.auth',s=()=>{try{return JSON.parse(localStorage.getItem(A))}catch{return null}};let cb=()=>{},prof=null;
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o},e=()=>({data:{},error:window.__fehler?{message:window.__fehler}:null});
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:s()}}),onAuthStateChange:c=>{cb=c},signOut:async()=>{localStorage.removeItem(A);cb('SIGNED_OUT')},resetPasswordForEmail:async()=>e(),updateUser:async()=>e(),
 signInWithPassword:async a=>{if(window.__fehler)return e();localStorage.setItem(A,JSON.stringify({user:{id:'neu00001',email:a.email}}));cb('SIGNED_IN');return{data:{},error:null}}},
 rpc:async(n,a)=>{if(n==='register_account')return{data:{email:a.p_email},error:null};if(n==='create_profile')prof={id:'neu00001',username:a.p_username,avatar:a.p_avatar,xp:0,coins:300,level:1,ledger:[],loadout:{shirt:'sh_black'}};if(n==='create_profile')await new Promise(r=>setTimeout(r,300)); // Antwort braucht unterwegs Zeit, der Abgleich ist dann schneller
  return{data:n==='create_profile'||n==='get_me'?prof:n==='checkin_token_create'?'ABC234':n==='station_players'?[]:n==='submit_match'?{players:[{player:'neu00001',coins:95,balance:395,breakdown:{'Matchsieg':40},lv0:1,lv1:1,streak:1}],cam_ratio:0}:null,error:null}},from:()=>q(),channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const geraet=async vp=>{const c=await b.newContext({viewport:vp,deviceScaleFactor:O?2:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.route(/supabase\.co\//,r=>r.abort());await c.route(/supabase[^/]*\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));
  await c.addInitScript(()=>localStorage.setItem('180.torTest','1'));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>err.push(e.message));p.on('dialog',d=>d.accept());return p};
const bis=(p,fn,a)=>p.waitForFunction(fn,a,{timeout:8000}).then(()=>true,()=>false),foto=(p,n)=>O&&p.screenshot({path:`${O}/${n}.png`});
const breit=async(p,t)=>ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),t+' passt in die Breite');
const tipp=async(p,k)=>{const da=await bis(p,k=>document.getElementById('coach')?.dataset.k===k,k),t=da?await p.innerText('#coach'):'';if(da){await p.tap('[data-act=tipok]');await bis(p,()=>!document.getElementById('coach'))}return t};
for(const[name,vp]of[['Handy',{width:390,height:844}],['Tablet',{width:1024,height:768}]]){const p=await geraet(vp);await p.goto(U);await p.waitForSelector('.st');console.log(name);await breit(p,'Einlass');
  // Falscher Reiter: das Getippte bleibt
  await p.fill('#uName','Lena');await p.fill('#uMail','lena@example.com');await p.tap('[data-act=stTab][data-v=in]');ok(await p.inputValue('#lName')==='lena@example.com','E-Mail kommt mit zum Anmelden');
  await p.tap('[data-act=stTab][data-v=reset]');ok(await p.inputValue('#rMail')==='lena@example.com','und zu Passwort vergessen');
  // Englische Meldungen des Servers
  const senden=async m=>{await p.evaluate(m=>{window.__fehler=m;$('aMsg').textContent=''},m);await p.tap('.st-form .btn-acc');await bis(p,()=>$('aMsg').textContent);return p.textContent('#aMsg')};
  let t=await senden('For security purposes, you can only request this after 52 seconds.');ok(/Warte noch 52 Sekunden/.test(t),'zu schnell nochmal: '+t);
  t=await senden('Unable to validate email address: invalid format');ok(/stimmt so nicht/.test(t),'falsche E-Mail: '+t);t=await senden('');ok(/kommt gleich ein Link/.test(t)&&/Spam/.test(t),'Link verschickt: '+t);
  await p.tap('[data-act=stTab][data-v=in]');await p.fill('#lPw','falsch1');t=await senden('Invalid login credentials');ok(t==='E-Mail oder Passwort falsch','falsches Passwort: '+t);await p.evaluate(()=>{window.__fehler=''});
  await p.tap('[data-act=stTab][data-v=up]');ok(await p.inputValue('#uName')==='Lena'&&await p.inputValue('#uMail')==='lena@example.com','zurück bei Neu hier ist alles noch da');
  await p.fill('#uPw','geheim1');await p.tap('.st-form .btn-acc');await p.waitForSelector('[data-act=esave]');await breit(p,'Figur');await foto(p,name+'-figur');await p.tap('[data-act=esave]');ok(await bis(p,()=>view==='home'),'drin');
  // Der erste Tipp stimmt mit dem überein, was die große Karte wirklich macht
  t=await tipp(p,'home');await breit(p,'Start');await p.tap('.hub-lead');const v=await p.evaluate(()=>view);ok(v==='play'&&!/sofort ein 501/.test(t),'große Karte führt zu '+v+', der Tipp sagt nichts anderes');
  await tipp(p,'play');await p.fill('#guest','Ben');await p.tap('[data-form=guest] button');await breit(p,'Spielen');await p.tap('[data-act=start]');await bis(p,()=>view==='game');await tipp(p,'game');await bis(p,()=>!document.body.classList.contains('intro'));
  // Zahlen eintippen und statt OK das große Weiter drücken
  await p.tap('#padTog');await tipp(p,'pad');for(const k of'45')await p.tap(`[data-act=padk][data-v="${k}"]`);await foto(p,name+'-zahlen');await p.tap('#bNext');await bis(p,()=>G.cur===1&&!G.turn.length);
  let s=await p.evaluate(()=>({r:G.ps[0].rem,c:G.cur,z:document.querySelector('#pad .num').textContent}));ok(s.r===456&&s.c===1&&s.z==='0','45 und Weiter: Rest 456, Ben ist dran, Feld ist leer '+JSON.stringify(s));
  await p.tap('#bNext');await p.waitForTimeout(600);s=await p.evaluate(()=>({r:G.ps[1].rem,c:G.cur}));ok(s.r===501&&s.c===0,'ohne Zahl bleibt Weiter eine Aufnahme ohne Treffer');
  await p.evaluate(()=>{G.ps[0].rem=40;updPlay()});for(const k of'40')await p.tap(`[data-act=padk][data-v="${k}"]`);await p.tap('#bNext');ok(await bis(p,()=>/Mit wie vielen Pfeilen/.test($('modal').innerText)),'Finish mit Weiter: fragt nach den Pfeilen');await p.tap('[data-act=padco]');await p.waitForTimeout(700);if(await p.evaluate(()=>view==='game'))await p.tap('#bNext');ok(await bis(p,()=>view==='summary'),'Spiel zu Ende, Ergebnis ist da');ok(await bis(p,()=>/Abrechnung/.test($('app').innerText)),'Abrechnung mit Münzen erscheint');await breit(p,'Ergebnis');
  // Einchecken bei einem Freund: die Wege, die dort stehen, gibt es wirklich
  await p.evaluate(()=>{go('profile');CL.station={id:'s1',name:'Lenas Scheibe'};ACT.cStation()});await bis(p,()=>$('sPin'));t=await p.innerText('#stBody');ok(/Noch keine PIN/.test(t)&&/PIN festlegen/.test(t),'Einchecken erklärt, woher die PIN kommt');
  await p.tap('[data-act=cTab][data-v=qr]');await bis(p,()=>/ABC234/.test($('stBody').innerText));t=await p.innerText('#stBody');ok(/im Profil auf „Code“/.test(t),'QR-Code: richtiger Weg zur Eingabe');await p.evaluate(()=>closeModal());ok(await p.innerText('#app [data-act=cCode]')==='Code','den Knopf „Code“ gibt es im Profil');
  await p.close()}
// Abgelaufener Link aus der Passwort-Mail
const p=await geraet({width:390,height:844});await p.goto(U+'#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');await p.waitForSelector('.st');ok(await p.$('#rMail')&&/gilt nicht mehr/.test(await p.textContent('#aMsg')),'alter Link: klare Meldung und gleich ein neuer');ok(await p.evaluate(()=>!location.hash),'Adresse ist aufgeräumt');await foto(p,'alter-link');
await p.reload();await p.waitForSelector('.st');ok(!!await p.$('#uName'),'nach dem Neuladen wieder normal');
// Einladungslink und noch kein Konto: erst in Ruhe die Figur, dann in den Raum
const q=await geraet({width:390,height:844});await q.goto(U+'?join=ABCDEF');await q.waitForSelector('.st');await q.evaluate(()=>{window.__w=[];const g=go;go=function(v){__w.push(v);return g.apply(this,arguments)}});
await q.fill('#uName','Mia');await q.fill('#uPw','geheim1');await q.fill('#uMail','mia@example.com');await q.tap('.st-form .btn-acc');await q.waitForSelector('[data-act=esave]');await q.waitForTimeout(2000);const w=await q.evaluate(()=>__w.join());ok(await q.evaluate(()=>view==='onboard'&&!!EDIT?.id)&&!/home|online/.test(w),'Einladung: die Figur bleibt stehen, bis sie fertig ist ('+w+')');
await q.tap('[data-act=esave]');ok(await bis(q,()=>view==='online'&&Online.state().code==='ABCDEF'),'danach direkt in den Raum');
ok(!err.length,'keine Seitenfehler '+err.slice(0,3).join(' | '));await b.close();process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch',e.message.slice(0,400));process.exit(1)});
