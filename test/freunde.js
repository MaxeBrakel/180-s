// Freunde: hinzufügen, annehmen, vergleichen, Rangliste, Link, beenden, blockieren. Mit zwei Konten und nachgebautem Server.
// Ob der echte Server dichthält, prüft supabase/freunde_test.sql. Aufruf: node test/freunde.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))};
const L='aaaaaaaa-0000-4000-8000-000000000001',T='bbbbbbbb-0000-4000-8000-000000000002',N={[L]:'Lena',[T]:'Tom'};
const S={netz:true,da:true,fr:[],anf:[],block:[],links:{},spiele:[],rufe:[],nr:0,bil:[2,1],kaputt:false};
const W=(x,avg,h,s,w)=>({x,p:avg*30*x,d:90*x,da:x*4,dh:x,v:x>9?3:0,h,s,g:w}),nul=W(0,0,0,0,0);
const kopf=u=>({name:u===T&&S.werte?.name||N[u],av:{skin:1,hair:'kurz',hc:u===L?2:0,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_black'}}),werte=u=>S.werte?{m:S.werte[u],t:S.werte[u]}:u===L?{m:W(64,48.6,116,52,29),t:W(3,51.2,96,12,8)}:{m:W(88,54.1,121,70,41),t:W(2,60,40,2,1)};
const F={
  freunde_liste:u=>S.kaputt?{ich:null,freunde:[{id:'<b>',name:'<img src=x onerror=alert(1)>',av:{skin:'x"'},eq:{shirt:'gibtsnicht'},m:{p:'NaN',d:-4},t:7,bil:'x'},null],ein:7,aus:{},block:null}:{ich:werte(u),freunde:S.fr.filter(r=>r.p.includes(u)).map(r=>{const o=r.p.find(x=>x!==u);return{id:r.id,...kopf(o),...werte(o),bil:u===L?S.bil:[S.bil[1],S.bil[0]]}}),
    ein:S.anf.filter(a=>a.an===u&&!a.nein).map(a=>({id:a.id,...kopf(a.von)})),aus:S.anf.filter(a=>a.von===u).map(a=>({id:a.id,name:a.name})),block:S.block.filter(b=>b.von===u).map(b=>({id:b.id,name:N[b.wen]}))},
  freund_frage:(u,a)=>{if(a.p_name==='voll')return{error:'Für heute sind es genug Anfragen. Morgen geht es weiter.'};const an=Object.keys(N).find(k=>N[k].toLowerCase()===a.p_name.toLowerCase());S.anf.push({id:'q'+ ++S.nr,von:u,an,name:a.p_name,nein:S.block.some(b=>b.von===an&&b.wen===u)});return{ok:true}},
  freund_antwort:(u,a)=>{const q=S.anf.find(x=>x.id===a.p_id&&x.an===u);if(!q)return{error:'Die Anfrage gibt es nicht mehr.'};if(a.p_art==='ja'){S.anf=S.anf.filter(x=>x!==q);S.fr.push({id:'f'+ ++S.nr,p:[u,q.von]})}else q.nein=true;if(a.p_art==='block')S.block.push({id:'b'+ ++S.nr,von:u,wen:q.von});return{ok:true}},
  freund_zurueck:(u,a)=>{S.anf=S.anf.filter(x=>x.id!==a.p_id);return{ok:true}},freund_frei:(u,a)=>{S.block=S.block.filter(x=>x.id!==a.p_id);return{ok:true}},
  freund_ende:(u,a)=>{const r=S.fr.find(x=>x.id===a.p_id);if(!r)return a.p_block?{error:'Die Freundschaft ist schon beendet. Blockiert ist niemand.'}:{ok:true};S.fr=S.fr.filter(x=>x!==r);if(a.p_block)S.block.push({id:'b'+ ++S.nr,von:u,wen:r.p.find(x=>x!==u)});return{ok:true}},
  freund_link:u=>{const c=(++S.nr+'').padStart(64,'a');S.links[c]=u;return{code:c}},freund_link_zeig:(u,a)=>S.links[a.p_code]?kopf(S.links[a.p_code]):{error:'Der Link gilt nicht mehr. Lass dir einen neuen schicken.'},
  freund_link_ja:(u,a)=>{const v=S.links[a.p_code];if(!v)return{error:'Der Link gilt nicht mehr. Lass dir einen neuen schicken.'};delete S.links[a.p_code];S.fr.push({id:'f'+ ++S.nr,p:[u,v]});return{ok:true}},
  get_me:u=>({id:u,username:N[u],...{avatar:kopf(u).av},xp:500,coins:300,ledger:[],has_pin:true}),submit_match:(u,a)=>{S.spiele.push(a.p);return{match:'m',players:[]}},claim_bonus:()=>({error:'erst spielen'})};
const srv=(u,n,a)=>{S.rufe.push(n);if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'},status:0};if(!S.da&&/^freund/.test(n))return{data:null,error:{code:'PGRST202',message:'Could not find the function'},status:404};return{data:F[n]?F[n](u,a||{}):null,error:null,status:200}};
const STUB=`(()=>{const q=()=>{const o=new Proxy(function(){},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve({data:[],error:null}).then(a,b):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>{const u=await window.__wer();return{data:{session:u?{user:{id:u,email:'x@spieler.invalid'}}:null}}},onAuthStateChange(){},signOut:async()=>{}},rpc:(n,a)=>window.__srv(n,a),from:q,channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){},track(){},send(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const start=async(u,o={})=>{const w={u},c=await b.newContext({viewport:o.vp||{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));await c.route(/three\.min\.js/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  await c.exposeFunction('__srv',async(n,a)=>srv(w.u,n,a));await c.exposeFunction('__wer',async()=>w.u);const p=await c.newPage();p.wer=w;p.on('pageerror',e=>err.push(e.message));await p.goto(U+(o.q||''));await p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:20000});await p.waitForTimeout(500);return p};
const txt=p=>p.evaluate(()=>$('app').innerText.replace(/\s+/g,' ')),mod=p=>p.evaluate(()=>$('modal').hidden?'':$('modal').innerText.replace(/\s+/g,' ')),neu=p=>p.evaluate(()=>Freunde.holen(true)),bild=async(p,n)=>{if(O){await p.waitForTimeout(900);await p.screenshot({path:`${O}/${n}.png`})}};
const tipp=async(p,s)=>{await p.locator(s).first().click();await p.waitForTimeout(250)},auf=p=>p.evaluate(()=>{closeModal();go('profile')}).then(()=>tipp(p,'[data-act=frAuf]')),toasts=p=>p.evaluate(()=>$('toast')?.innerText||'');

console.log('Server kennt Freunde noch nicht');
S.da=false;{const p=await start(L);await p.evaluate(()=>go('profile'));await p.waitForTimeout(300);ok(!await p.locator('.fr-ein').count()&&!/Freunde Hinz/.test(await txt(p)),'kein Einstieg im Profil');await p.evaluate(()=>go('home'));await p.waitForTimeout(200);ok(!await p.locator('.fr-karte').count(),'keine Karte auf der Startseite');await p.context().close()}
S.da=true;
console.log('Leer und Anfrage');
const l=await start(L),t=await start(T);
await auf(l);ok(/Wer ist besser\?/i.test(await txt(l))&&await l.locator('.fr-leer [data-act=frNeu]').count()===1,'leere Liste ist freundlich, ein Knopf');
await tipp(l,'.fr-leer [data-act=frNeu]');ok(/Der andere sieht dann deinen Namen und deine Figur/.test(await mod(l))&&/Nie zu sehen sind E-Mail, Training, Coach/.test(await mod(l)),'vorher steht da, was der andere sieht');
await l.fill('#frName','voll');await tipp(l,'#modal form .btn-acc');ok(/genug Anfragen/.test(await mod(l)),'Tagesgrenze steht im Fenster');
for(const n of['Tom','Tmo']){if(!await mod(l))await l.evaluate(()=>ACT.frNeu());await l.fill('#frName',n);await tipp(l,'#modal form .btn-acc');ok(/Anfrage ist raus/.test(await toasts(l))&&!await mod(l),'Anfrage an '+n+': dieselbe Antwort')}
ok(/Wartet auf Antwort.*Tom.*Tmo.*Kommt nichts\? Prüf die Schreibweise oder schick einen Link/i.test(await txt(l)),'beide warten gleich, mit Hinweis zum Vertippen',await txt(l));
await tipp(l,'[data-act=frWeg][data-id=q2]');ok(!/Tmo/.test(await txt(l)),'zurückgezogen');
await neu(t);await t.evaluate(()=>go('home'));await t.waitForTimeout(300);ok(/Lena möchte dein Freund sein/.test(await t.locator('.fr-karte').innerText().then(x=>x.replace(/\s+/g,' '))),'Karte auf der Startseite');
await tipp(t,'.fr-karte');ok(/Nimmst du an, seht ihr voneinander: Name, Figur, Schnitt/.test(await txt(t))&&!/48,6/.test(await txt(t)),'vor dem Ja: was man sieht, aber keine Zahl');await bild(t,'anfrage');
await tipp(t,'[data-act=frJa]');ok(/Rangliste/i.test(await txt(t))&&await t.locator('.fr-rang li').count()===2,'angenommen, Rangliste da');
await neu(l);ok(/54,1/.test(await txt(l)),'Lena sieht Toms Schnitt');

console.log('Rangliste und Vergleich');
const reihen=()=>l.evaluate(()=>[...document.querySelectorAll('.fr-rang li')].map(x=>x.innerText.replace(/\s+/g,' ')));
ok(/^1 Tom 54,1/.test((await reihen())[0])&&/^2 Du 48,6/.test((await reihen())[1]),'nach Schnitt',await reihen());
await tipp(l,'[data-act=frSort][data-v=dq]');ok((await reihen()).every(r=>/^1 .*25 %/.test(r)),'gleiche Doppelquote teilt den Platz',await reihen());
await tipp(l,'[data-act=frSort][data-v=avg]');await tipp(l,'[data-act=frZeit][data-v=t]');ok((await reihen()).every(r=>/^[–-] .*noch zu wenig Spiele/.test(r)),'30 Tage: zu wenig Spiele statt einer Zahl',await reihen());await tipp(l,'[data-act=frZeit][data-v=m]');
await tipp(l,'[data-act=frWer]');let x=await txt(l);ok(/2 ?: ?1/.test(x)&&/Du führst/.test(x)&&/Zählt Spiele, bei denen ihr beide angemeldet wart/.test(x)&&/48,6 Schnitt 54,1/.test(x)&&/116 Höchstes Finish 121/.test(x),'Vergleich nebeneinander',x);await bild(l,'vergleich');
await l.evaluate(()=>history.back());await l.waitForTimeout(500);ok(await l.evaluate(()=>view)==='freunde','Zurück führt vom Vergleich zur Liste');
{const p=await start(L,{vp:{width:1180,height:820}});await auf(p);await tipp(p,'[data-act=frWer]');const r=await p.evaluate(()=>{const s=document.querySelector('.fr-sort').getBoundingClientRect(),v=document.querySelector('.fr-vs').getBoundingClientRect();return{l:!!document.querySelector('.fr-li')?.offsetWidth,ab:[...document.querySelectorAll('.fr-sort button')].filter(b=>b.getBoundingClientRect().right>s.right+1).length,neben:v.left>=s.right,breit:document.documentElement.scrollWidth<=innerWidth}});
 ok(r.l&&!r.ab&&r.neben&&r.breit,'iPad: Liste und Vergleich nebeneinander, die Auswahl bricht um',r);await bild(p,'ipad');await p.context().close()}

console.log('Vergleich auf jeder Größe');
{const p=await start(L),leer={x:0,p:0,d:0,da:0,dh:0,v:0,h:0,s:0,g:0},voll={x:64,p:93312,d:5760,da:310,dh:87,v:3,h:116,s:52,g:29},wenig={x:2,p:2800,d:180,da:4,dh:1,v:0,h:0,s:2,g:1},lang='Wolfgang87654321';let nr=0;
 for(const[w,h]of[[320,568],[360,640],[375,667],[390,664],[393,697],[430,932],[667,375],[820,1180],[1180,820]]){await p.setViewportSize({width:w,height:h});
  for(const[art,a,b,bil,name]of[['leer',leer,leer,[0,0],'Lotte26'],['einseitig',voll,wenig,[0,0],'Lotte26'],['andere Seite',wenig,voll,[0,3],lang],['voll',voll,voll,[27,34],lang]]){
   S.werte={[L]:a,[T]:b,name};S.bil=bil;await neu(p);await p.evaluate(()=>ACT.frAuf());await p.evaluate(()=>document.querySelector('.fr-rang [data-act=frWer]').click());await p.waitForTimeout(60);
   const r=await p.evaluate(()=>{const q=e=>e.getBoundingClientRect(),K=q(document.querySelector('.fr-vs')),n=q($('nav')),f=[...document.querySelectorAll('.fr-duell>i')].map(q),N=[...document.querySelectorAll('.fr-namen b')],B=q(document.querySelector('.fr-bil strong')),m=K.left+K.width/2,Z=[...document.querySelectorAll('.fr-z')];
    return{breit:document.documentElement.scrollWidth-innerWidth,raus:[...document.querySelectorAll('.fr-vs *')].filter(e=>!e.closest('svg')&&(q(e).right>K.right-8||q(e).left<K.left+8)).length,hoch:Math.abs(f[0].top-f[1].top),klemmt:f[0].right>B.left||B.right>f[1].left||q(N[0]).right>q(N[1]).left,umbruch:N.filter(e=>q(e).height>30).length,mitte:Math.max(...Z.map(z=>{const t=q(z.children[1]);return Math.abs(t.left+t.width/2-m)})),zeilen:Math.max(...Z.map(z=>q(z).height))-Math.min(...Z.map(z=>q(z).height)),
     sicht:Z.filter(z=>q(z).bottom<=n.top).length,balken:Z.map(z=>z.children[3].className||'zwei').join(),strich:(document.querySelector('.fr-vs').innerText.match(/ab fünf X01-Spielen/g)||[]).length}});
   ok(r.breit<=0&&!r.raus&&!r.klemmt,`${w}x${h} ${art}: nichts ragt aus der Karte`,r);ok(r.hoch<.5&&!r.umbruch,`${w}x${h} ${art}: Figuren gleich hoch, Namen einzeilig`,r);ok(r.mitte<1&&r.zeilen<1,`${w}x${h} ${art}: Bezeichnung in der Mitte, Zeilen gleich hoch`,r);
   if(h>=660)ok(r.sicht>=3,`${w}x${h} ${art}: Schnitt, Doppelquote und 180er ohne Schieben`,r);
   ok(r.balken==={leer:'leer,leer,leer,leer,leer,leer',einseitig:'links,links,zwei,links,zwei,zwei','andere Seite':'rechts,rechts,zwei,rechts,zwei,zwei',voll:'zwei,zwei,zwei,zwei,zwei,zwei'}[art],`${w}x${h} ${art}: Balken nur für die Seite mit einem Wert`,r.balken);ok(r.strich===(art==='voll'?0:1),`${w}x${h} ${art}: zu wenig Spiele steht einmal da`,r.strich);
   if([320,393,1180].includes(w))await bild(p,`vs-${w}-${++nr%4||4}`)}}
 await p.setViewportSize({width:390,height:664});await p.evaluate(()=>scrollTo(0,99999));ok(await p.evaluate(()=>document.querySelector('.fr-ende').getBoundingClientRect().bottom<=$('nav').getBoundingClientRect().top),'bis ganz unten erreichbar');S.werte=null;S.bil=[2,1];await p.context().close()}

console.log('Eine Zahl: Bilanz vom Server');
// 301 mit 180 und 121, der andere wirft einmal 60. gid: als wäre es ein Online-Spiel
const duell=(p,o,gid)=>p.evaluate(([o,gid])=>{if(gid){const r=recordGame;recordGame=function(g){recordGame=r;g.online={gid,out:[]};try{return r.call(this,g)}finally{delete g.online}}}
  startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},{kind:'g',name:o}]);const zug=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};zug([[20,3],[20,3],[20,3]]);zug([[20,1],[20,1],[20,1]]);zug([[20,3],[11,3],[14,2]])},[o,gid]).then(()=>p.waitForFunction(()=>view==='summary'));
S.bil=[3,1];await duell(l,'Tom');await l.waitForFunction(()=>/3 zu 1/.test(document.querySelector('.bi-z')?.innerText||''),null,{timeout:8000}).catch(()=>{});
ok(/Du führst 3 zu 1/.test(await l.locator('.bi-z').innerText().then(x=>x.replace(/\s+/g,' ')).catch(()=>'')),'im Ergebnis steht nach der Übertragung die Zahl vom Server',await l.locator('.bi-z').innerText().catch(()=>null));
await l.evaluate(()=>{G=null;profTab='hist';go('profile')});ok(/Tom Mit beiden Konten gezählt 3 : 1/.test(await txt(l)),'dieselbe Zahl im Verlauf');await tipp(l,'.bi-r');ok(await l.evaluate(()=>view)==='freund'&&/3 ?: ?1/.test(await txt(l))&&!await mod(l),'ein Tipp öffnet den Vergleich');
await duell(l,'Gast');await l.waitForTimeout(400);ok(await l.evaluate(()=>{const q=Bilanz.gegen(me(),'Gast');return q&&!q.fr&&q.w+q.l===1}),'bei Gästen zählt weiter das Gerät');
{// Alte Spiele auf diesem Gerät: 5 zu 3 gegen ein Profil mit Konto, dazu eins, das der Server schon zählt, und eins nur mit demselben Namen
 const r=await l.evaluate(T=>{const q=newProfile('Tom',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});q.cloud=T;P.push(q);const e=JSON.parse(localStorage.getItem('180.bilanz')),s=e.p[me().id].s,z=(w,x)=>s.push({t:1e12+s.length,n:'Tom',w,...x});
   for(let i=0;i<8;i++)z(i<5?1:0,{k:q.id,...(i%2?{a:0}:{})});z(1,{k:q.id,a:1});z(1,{});localStorage.setItem('180.bilanz',JSON.stringify(e));Bilanz.neu();CL.user.created_at=new Date().toISOString();const v=Bilanz.vorher(me(),'Tom');CL.user.created_at=null;const ohne=Bilanz.vorher(me(),'Tom');CL.user.created_at=new Date().toISOString();ACT.frAuf();return{v,ohne,g:Bilanz.vorher(me(),'Gast')}},T);
 ok(r.v?.w===5&&r.v.l===3&&r.ohne?.w===2&&r.ohne.l===2&&r.g===null,'alte Spiele nur, wenn der Mensch und das Spiel sicher sind',r);
 await tipp(l,'[data-act=frWer]');ok(/beide angemeldet wart\. Vorher auf diesem Gerät: 5 zu 3/.test(await txt(l)),'steht als ruhige Zeile unter dem Duell',await txt(l));await bild(l,'vergleich-vorher');
 await l.evaluate(()=>{const e=JSON.parse(localStorage.getItem('180.bilanz'));e.p[me().id].s=e.p[me().id].s.filter(s=>!s.k);localStorage.setItem('180.bilanz',JSON.stringify(e));Bilanz.neu();P=P.filter(q=>q.name!=='Tom');go('freund')});ok(!/Vorher auf/.test(await txt(l)),'nur gleicher Name: keine Zeile')}
ok(S.spiele.length&&S.spiele.every(p=>!('gid'in p.opts)),'lokale Spiele bekommen keine Raumnummer');
await duell(l,'Gast','raum12345');await l.waitForTimeout(500);ok(S.spiele.at(-1).opts.gid==='raum12345','Online-Spiele melden die gemeinsame Nummer',S.spiele.at(-1).opts);await l.evaluate(()=>{G=null;profTab='stats';go('home')});

console.log('Netz weg');
S.netz=false;await l.evaluate(()=>ACT.frAuf());await neu(l);ok(/Kein Netz. Das ist der letzte Stand/.test(await txt(l))&&/54,1/.test(await txt(l)),'der letzte Stand bleibt stehen');
ok(!/54|48/.test(await l.evaluate(()=>JSON.stringify(store.get('freunde')))),'gemerkt sind nur Namen, keine Zahlen');
{const n=await l.evaluate(()=>{const h=localStorage;return Object.keys(h).filter(k=>/54\.1|146070/.test(h[k]))});ok(!n.length,'fremde Zahlen liegen nirgends auf dem Gerät',n)}
await l.evaluate(()=>ACT.frWer({dataset:{id:document.querySelector('[data-act=frWer]').dataset.id}}));await tipp(l,'[data-act=frEnde]');await tipp(l,'[data-act=frEndeJa]');ok(/Keine Verbindung/.test(await toasts(l))&&S.fr.length===1&&!!await mod(l),'Beenden ohne Netz sagt, dass es nicht ging');S.netz=true;
console.log('Beenden und blockieren');
await tipp(l,'[data-act=closeM]');await tipp(l,'[data-act=frEnde]');ok(/Beenden\?.*seht danach nichts mehr voneinander.*bekommt keine Nachricht/i.test(await mod(l)),'fragt nach',await mod(l));await tipp(l,'[data-act=frEndeJa]');
ok(S.fr.length===0&&!/54,1/.test(await txt(l))&&await l.evaluate(()=>view)==='freunde','bei Lena weg');await neu(t);await t.evaluate(()=>ACT.frAuf());ok(!/48,6/.test(await txt(t)),'bei Tom beim nächsten Abruf weg');
ok(await l.evaluate(()=>{const q=Bilanz.gegen(me(),'Tom');return q&&!q.fr}),'danach zählt wieder das Gerät');

console.log('Link');
await l.evaluate(()=>ACT.frNeu());await tipp(l,'[data-act=frLink]');const url=await l.inputValue('#frUrl');ok(/\?freund=[0-9a-f]{64}$/.test(url)&&/sofort dein Freund.*7 Tage/.test(await mod(l)),'Link mit Erklärung',url);
const q=url.slice(url.indexOf('?')),o=await start(null,{q});ok(!o.url().includes('freund=')&&!await mod(o)&&await o.evaluate(()=>!!store.get('frLink')),'ohne Konto: Der Link wartet, der Code steht nicht mehr in der Adresse');
await o.evaluate(()=>{localStorage.setItem('180.torTest','1')});await o.reload();await o.waitForFunction(()=>window.CL?.ready);ok(/Jemand möchte dein Freund in 180's sein. Melde dich kurz an/.test(await txt(o)),'die Anmeldung sagt, worum es geht',await txt(o));
await o.evaluate(()=>localStorage.removeItem('180.torTest'));o.wer.u=T;await o.reload();await o.waitForFunction(()=>window.CL?.me);await o.waitForTimeout(1500);
ok(/Lena möchte dein Freund sein.*Nimmst du an, seht ihr/i.test(await mod(o))&&S.fr.length===0,'nach der Anmeldung kommt die Anfrage',await mod(o));await bild(o,'link');
{const r=S.rufe.filter(n=>n==='freund_link_zeig').length;await o.evaluate(()=>closeModal());let da=0;for(const v of['play','train','shop','home']){await o.evaluate(v=>go(v),v);await o.waitForTimeout(700);if(await mod(o))da++;await o.evaluate(()=>closeModal())}
 await o.waitForTimeout(1600);await o.evaluate(()=>go('play'));await o.waitForTimeout(700);ok(!da&&!await mod(o)&&S.rufe.filter(n=>n==='freund_link_zeig').length===r,'zugetippt: kommt in dieser Sitzung nicht wieder, auch kein Ruf an den Server',da)}
{const d=await o.evaluate(()=>new Promise(r=>{const alt=URL.createObjectURL;URL.createObjectURL=b=>{b.text().then(r);URL.createObjectURL=alt;return alt.call(URL,b)};ACT.backup()}));ok(/180\.profiles/.test(d)&&!/180\.frLink|180\.freunde/.test(d),'Link und Namen der Freunde stehen nicht in der Sicherungsdatei')}
await o.reload();await o.waitForFunction(()=>window.CL?.me);await o.waitForTimeout(1500);ok(!await mod(o),'auch beim nächsten Start nicht');
await o.evaluate(()=>go('home'));ok(!await o.locator('.fr-karte').count(),'die Startseite bleibt ruhig');await auf(o);ok(/Lena möchte dein Freund sein/.test(await txt(o))&&await o.locator('.fr-an').count()===1&&!await o.locator('[data-act=frBlockAn]').count(),'die Anfrage liegt still unter Freunde',await txt(o));
await tipp(o,'[data-act=frLinkJa]');await o.waitForTimeout(300);ok(S.fr.length===1&&/Rangliste/i.test(await txt(o))&&!await o.evaluate(()=>store.get('frLink')),'zugestimmt: sofort Freunde');
{const p=await start(T,{q});await p.waitForTimeout(1200);ok(!await mod(p)&&/gilt nicht mehr/.test(await toasts(p)),'ein benutzter Link sagt das');await p.context().close()}
{const p=await start(T,{q:'?freund=<script>'});await p.waitForTimeout(600);ok(!await mod(p)&&!await p.evaluate(()=>store.get('frLink'))&&!p.url().includes('freund'),'Quatsch in der Adresse tut nichts');await p.context().close()}
await neu(l);await l.evaluate(()=>{closeModal();ACT.frAuf()});await tipp(l,'[data-act=frWer]');await tipp(l,'[data-act=frBlock]');ok(/blockieren\?/i.test(await mod(l)),'Blockieren fragt nach');await tipp(l,'[data-act=frBlockJa]');ok(S.block.length===1&&/Blockiert Tom/i.test(await txt(l)),'steht unter Blockiert',await txt(l));
await tipp(l,'[data-act=frFrei]');ok(!S.block.length&&!/Blockiert/i.test(await txt(l)),'wieder aufgehoben');

S.fr.push({id:'f98',p:[L,T]});await neu(l);await tipp(l,'[data-act=frWer]');ok(/Alle Zahlen gehen bis gestern, nur eure Bilanz ist sofort da/.test(await txt(l)),'steht dabei: Zahlen bis gestern');await tipp(l,'[data-act=frBlock]');S.fr=[];await tipp(l,'[data-act=frBlockJa]');await l.waitForTimeout(300);ok(/schon beendet. Blockiert ist niemand/.test(await toasts(l))&&!await mod(l)&&/Wer ist besser/i.test(await txt(l)),'hat der andere vorher beendet, sagt Blockieren das ehrlich');

console.log('Einladen, Abmelden, Kaputtes');
S.fr.push({id:'f99',p:[L,T]});await neu(l);await tipp(l,'[data-act=frWer]');await l.evaluate(()=>{navigator.share=d=>{window.__geteilt=d;return Promise.resolve()}});await tipp(l,'[data-act=frSpiel]');const s=await l.evaluate(()=>({v:view,c:Online.state().code,u:window.__geteilt?.url}));ok(s.v==='online'&&s.c&&s.u?.endsWith('?join='+s.c),'Herausfordern öffnet einen Raum und verschickt dessen Link',s);await l.evaluate(()=>Online.leave(true));
S.kaputt=true;await neu(l);await l.evaluate(()=>ACT.frAuf());ok(await l.locator('.fr-rang li').count()===2&&!await l.locator('.fr img[src=x]').count(),'kaputte Antwort zerlegt nichts');S.kaputt=false;
{const n=S.rufe.filter(r=>r==='freunde_liste').length;await l.evaluate(()=>{startGame('scoring',{},[{kind:'p',pid:me().id,name:me().name}]);return Freunde.holen(true)});ok(S.rufe.filter(r=>r==='freunde_liste').length===n,'während eines Spiels wird nichts geholt');await l.evaluate(()=>{G=null;go('home')})}
await l.evaluate(T=>{CL.user={id:T};CL.me={id:T,username:'Tom'};go('freunde')},T);ok(!/54,1|48,6/.test(await txt(l)),'nach einem Kontowechsel ist vom alten nichts zu sehen',await txt(l));
await l.evaluate(()=>{CL.user=null;CL.me=null;localStorage.removeItem('180.auth');go('freunde')});ok(/Melde dich an/i.test(await txt(l))&&await l.locator('.fr-leer [data-act=cloud]').count()===1,'abgemeldet: freundlicher Satz und Knopf');await bild(l,'abgemeldet');
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})();
