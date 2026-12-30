// Freunde: hinzufügen, annehmen, vergleichen, Rangliste, Link, beenden, blockieren. Mit zwei Konten und nachgebautem Server.
// Ob der echte Server dichthält, prüft supabase/freunde_test.sql. Aufruf: node test/freunde.js http://localhost:8099/
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))};
const L='aaaaaaaa-0000-4000-8000-000000000001',T='bbbbbbbb-0000-4000-8000-000000000002',N={[L]:'Lena',[T]:'Tom'};
const S={netz:true,da:true,fr:[],anf:[],block:[],links:{},spiele:[],rufe:[],nr:0,bil:[2,1],kaputt:false,neu:false,zeig:{},du:null,prof:null};
const W=(x,avg,h,s,w)=>({x,p:avg*30*x,d:90*x,da:x*4,dh:x,v:x>9?3:0,h,s,g:w}),nul=W(0,0,0,0,0);
const kopf=u=>({name:u===T&&S.werte?.name||N[u],av:{skin:1,hair:'kurz',hc:u===L?2:0,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_black'}}),werte=u=>S.werte?{m:S.werte[u],t:S.werte[u]}:u===L?{m:W(64,48.6,116,52,29),t:W(3,51.2,96,12,8)}:{m:W(88,54.1,121,70,41),t:W(2,60,40,2,1)};
const F={
  freunde_liste:u=>S.kaputt?{ich:null,freunde:[{id:'<b>',name:'<img src=x onerror=alert(1)>',av:{skin:'x"'},eq:{shirt:'gibtsnicht'},m:{p:'NaN',d:-4},t:7,bil:'x'},null],ein:7,aus:{},block:null}:{ich:werte(u),freunde:S.fr.filter(r=>r.p.includes(u)).map(r=>{const o=r.p.find(x=>x!==u);return{id:r.id,...kopf(o),...werte(o),bil:u===L?S.bil:[S.bil[1],S.bil[0]],...(S.neu?{zeigt:S.zeig[o]===true,du:S.du&&(u===L?S.du:{...S.du,ich:S.du.er,er:S.du.ich})}:{})}}),...(S.neu?{zeig:S.zeig[u]??null}:{}),
    ein:S.anf.filter(a=>a.an===u&&!a.nein).map(a=>({id:a.id,...kopf(a.von)})),aus:S.anf.filter(a=>a.von===u).map(a=>({id:a.id,name:a.name})),block:S.block.filter(b=>b.von===u).map(b=>({id:b.id,name:N[b.wen]}))},
  freund_frage:(u,a)=>{if(a.p_name==='voll')return{error:'Für heute sind es genug Anfragen. Morgen geht es weiter.'};const an=Object.keys(N).find(k=>N[k].toLowerCase()===a.p_name.toLowerCase());S.anf.push({id:'q'+ ++S.nr,von:u,an,name:a.p_name,nein:S.block.some(b=>b.von===an&&b.wen===u)});return{ok:true}},
  freund_antwort:(u,a)=>{const q=S.anf.find(x=>x.id===a.p_id&&x.an===u);if(!q)return{error:'Die Anfrage gibt es nicht mehr.'};if(a.p_art==='ja'){S.anf=S.anf.filter(x=>x!==q);S.fr.push({id:'f'+ ++S.nr,p:[u,q.von]})}else q.nein=true;if(a.p_art==='block')S.block.push({id:'b'+ ++S.nr,von:u,wen:q.von});return{ok:true}},
  freund_zurueck:(u,a)=>{S.anf=S.anf.filter(x=>x.id!==a.p_id);return{ok:true}},freund_frei:(u,a)=>{S.block=S.block.filter(x=>x.id!==a.p_id);return{ok:true}},
  freund_ende:(u,a)=>{const r=S.fr.find(x=>x.id===a.p_id);if(!r)return a.p_block?{error:'Die Freundschaft ist schon beendet. Blockiert ist niemand.'}:{ok:true};S.fr=S.fr.filter(x=>x!==r);if(a.p_block)S.block.push({id:'b'+ ++S.nr,von:u,wen:r.p.find(x=>x!==u)});return{ok:true}},
  freund_link:u=>{const c=(++S.nr+'').padStart(64,'a');S.links[c]=u;return{code:c}},freund_link_zeig:(u,a)=>S.links[a.p_code]?kopf(S.links[a.p_code]):{error:'Der Link gilt nicht mehr. Lass dir einen neuen schicken.'},
  freund_link_ja:(u,a)=>{const v=S.links[a.p_code];if(!v)return{error:'Der Link gilt nicht mehr. Lass dir einen neuen schicken.'};delete S.links[a.p_code];S.fr.push({id:'f'+ ++S.nr,p:[u,v]});return{ok:true}},
  freund_zeigen:(u,a)=>{S.zeig[u]=a.p_an;return{ok:true}},freund_profil:(u,a)=>{const r=S.fr.find(z=>z.id===a.p_id&&z.p.includes(u));if(!r)return{error:'Die Freundschaft gibt es nicht mehr.'};return S.zeig[r.p.find(z=>z!==u)]===true?S.prof:{zu:true}},
  get_me:u=>({id:u,username:N[u],...{avatar:kopf(u).av},xp:500,coins:300,ledger:[],has_pin:true}),submit_match:(u,a)=>{S.spiele.push(a.p);return{match:'m',players:[]}},claim_bonus:()=>({error:'erst spielen'})};
const srv=(u,n,a)=>{S.rufe.push(n);if(!S.netz)return{data:null,error:{message:'TypeError: Load failed'},status:0};if(!S.da&&/^freund/.test(n))return{data:null,error:{code:'PGRST202',message:'Could not find the function'},status:404};return{data:F[n]?F[n](u,a||{}):null,error:null,status:200}};
const STUB=`(()=>{const q=()=>{const o=new Proxy(function(){},{get:(_,k)=>k==='then'?(a,b)=>Promise.resolve({data:[],error:null}).then(a,b):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>{const u=await window.__wer();return{data:{session:u?{user:{id:u,email:'x@spieler.invalid'}}:null}}},onAuthStateChange(){},signOut:async()=>{}},rpc:(n,a)=>window.__srv(n,a),from:q,channel:()=>({on(){return this},subscribe(){return this},unsubscribe(){},track(){},send(){}}),removeChannel(){}})}})()`;
(async()=>{const b=await chromium.launch(),err=[];
const start=async(u,o={})=>{const w={u},c=await b.newContext({viewport:o.vp||{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});await c.route(/supabase\.co\//,r=>r.abort());await c.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:STUB}));await c.route(/three\.min\.js/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,shop:1,train:1,pad:1,prof:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  await c.exposeFunction('__srv',async(n,a)=>srv(w.u,n,a));await c.exposeFunction('__wer',async()=>w.u);const p=await c.newPage();p.wer=w;p.on('pageerror',e=>err.push(e.message));await p.goto(U+(o.q||''),{timeout:90000});await p.waitForFunction(()=>window.CL?.ready&&!CL.busy,null,{timeout:20000});await p.waitForTimeout(500);return p};
const txt=p=>p.evaluate(()=>$('app').innerText.replace(/\s+/g,' ')),mod=p=>p.evaluate(()=>$('modal').hidden?'':$('modal').innerText.replace(/\s+/g,' ')),neu=p=>p.evaluate(()=>Freunde.holen(true)),bild=async(p,n)=>{if(O){await p.waitForTimeout(900);await p.screenshot({path:`${O}/${n}.png`})}};
const tipp=async(p,s)=>{await p.locator(s).first().click();await p.waitForTimeout(250)},auf=p=>p.evaluate(()=>{closeModal();go('home')}).then(()=>tipp(p,'#nav [data-v=freunde]')),toasts=p=>p.evaluate(()=>$('toast')?.innerText||'');

console.log('Server kennt Freunde noch nicht');
S.da=false;{const p=await start(L);await p.evaluate(()=>go('profile'));await p.waitForTimeout(300);await tipp(p,'#nav [data-v=freunde]');ok(/nicht erreichbar/i.test(await txt(p)),'der Reiter bleibt ruhig',await txt(p));await p.evaluate(()=>go('home'));await p.waitForTimeout(200);ok(!await p.locator('.fr-karte').count(),'keine Karte auf der Startseite');await p.context().close()}
S.da=true;
console.log('Leer und Anfrage');
const l=await start(L),t=await start(T);
await auf(l);ok(/Wer ist besser\?/i.test(await txt(l))&&await l.locator('.fr-leer [data-act=frNeu]').count()===1,'leere Liste ist freundlich, ein Knopf');
await tipp(l,'.fr-leer [data-act=frNeu]');ok(/Der andere sieht dann deinen Namen und deine Figur/.test(await mod(l))&&/Nie zu sehen sind E-Mail, Training, Coach/.test(await mod(l)),'vorher steht da, was der andere sieht');
await l.fill('#frName','voll');await tipp(l,'#modal form .btn-acc');ok(/genug Anfragen/.test(await mod(l)),'Tagesgrenze steht im Fenster');
for(const n of['Tom','Tmo']){if(!await mod(l))await l.evaluate(()=>ACT.frNeu());await l.fill('#frName',n);await tipp(l,'#modal form .btn-acc');ok(/Anfrage ist raus/.test(await toasts(l))&&!await mod(l),'Anfrage an '+n+': dieselbe Antwort')}
ok(/Wartet auf Antwort.*Tom.*Tmo.*Kommt nichts\? Prüf die Schreibweise oder schick einen Link/i.test(await txt(l)),'beide warten gleich, mit Hinweis zum Vertippen',await txt(l));
await tipp(l,'[data-act=frWeg][data-id=q2]');ok(!/Tmo/.test(await txt(l)),'zurückgezogen');
await neu(t);await t.evaluate(()=>go('home'));await t.waitForTimeout(300);ok(await t.locator('#nav [data-v=freunde] .nav-p').innerText()===', 1 Anfrage','Punkt am Reiter');ok(/Lena möchte dein Freund sein/.test(await t.locator('.fr-karte').innerText().then(x=>x.replace(/\s+/g,' '))),'Karte auf der Startseite');
await tipp(t,'.fr-karte');ok(/Nimmst du an, seht ihr voneinander: Name, Figur, Schnitt/.test(await txt(t))&&!/48,6/.test(await txt(t)),'vor dem Ja: was man sieht, aber keine Zahl');await bild(t,'anfrage');
await tipp(t,'[data-act=frJa]');ok(/Rangliste/i.test(await txt(t))&&await t.locator('.fr-rang li').count()===2,'angenommen, Rangliste da');ok(!await t.locator('.nav-p').count(),'der Punkt ist weg');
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
{const p=await start(L),leer={x:0,p:0,d:0,da:0,dh:0,v:0,h:0,s:0,g:0},voll={x:64,p:93312,d:5760,da:310,dh:87,v:3,h:116,s:52,g:29},wenig={x:2,p:2800,d:180,da:4,dh:1,v:0,h:0,s:2,g:1},lang='Wolfgang87654321';
 for(const[w,h]of[[320,568],[360,640],[375,667],[390,664],[393,697],[430,932],[667,375],[820,1180],[1180,820]]){await p.setViewportSize({width:w,height:h});
  for(const[art,a,b,bil,name]of[['leer',leer,leer,[0,0],'Lotte26'],['einseitig',voll,wenig,[0,0],'Lotte26'],['andere Seite',wenig,voll,[0,3],lang],['voll',voll,voll,[27,34],lang],['hundert',voll,voll,[100,108],lang]]){
   S.werte={[L]:a,[T]:b,name};S.bil=bil;await neu(p);await p.evaluate(()=>ACT.frAuf());await p.evaluate(()=>document.querySelector('.fr-rang [data-act=frWer]').click());await p.waitForTimeout(60);
   const r=await p.evaluate(()=>{const q=e=>e.getBoundingClientRect(),K=q(document.querySelector('.fr-vs')),n=q($('nav')),f=[...document.querySelectorAll('.fr-duell>i')].map(q),N=[...document.querySelectorAll('.fr-namen b')],B=q(document.querySelector('.fr-bil strong')),m=K.left+K.width/2,Z=[...document.querySelectorAll('.fr-z')];
    return{breit:document.documentElement.scrollWidth-innerWidth,raus:[...document.querySelectorAll('.fr-vs *')].filter(e=>!e.closest('svg')&&(q(e).right>K.right-8||q(e).left<K.left+8)).length,hoch:Math.abs(f[0].top-f[1].top),klemmt:f[0].right>B.left||B.right>f[1].left||document.querySelector('.fr-bil strong').scrollWidth>document.querySelector('.fr-bil').clientWidth||q(N[0]).right>q(N[1]).left,umbruch:N.filter(e=>q(e).height>30).length,mitte:Math.max(...Z.map(z=>{const t=q(z.children[1]);return Math.abs(t.left+t.width/2-m)})),zeilen:Math.max(...Z.map(z=>q(z).height))-Math.min(...Z.map(z=>q(z).height)),
     sicht:Z.filter(z=>q(z).bottom<=n.top).length,balken:Z.map(z=>z.children[3].className||'zwei').join(),strich:(document.querySelector('.fr-vs').innerText.match(/ab fünf X01-Spielen/g)||[]).length}});
   ok(r.breit<=0&&!r.raus&&!r.klemmt,`${w}x${h} ${art}: nichts ragt aus der Karte`,r);ok(r.hoch<.5&&!r.umbruch,`${w}x${h} ${art}: Figuren gleich hoch, Namen einzeilig`,r);ok(r.mitte<1&&r.zeilen<1,`${w}x${h} ${art}: Bezeichnung in der Mitte, Zeilen gleich hoch`,r);
   if(h>=660)ok(r.sicht>=3,`${w}x${h} ${art}: Schnitt, Doppelquote und 180er ohne Schieben`,r);
   ok(r.balken==={leer:'leer,leer,leer,leer,leer,leer',einseitig:'links,links,zwei,links,zwei,zwei','andere Seite':'rechts,rechts,zwei,rechts,zwei,zwei',voll:'zwei,zwei,zwei,zwei,zwei,zwei',hundert:'zwei,zwei,zwei,zwei,zwei,zwei'}[art],`${w}x${h} ${art}: Balken nur für die Seite mit einem Wert`,r.balken);ok(r.strich===(['voll','hundert'].includes(art)?0:1),`${w}x${h} ${art}: zu wenig Spiele steht einmal da`,r.strich);
   if([320,393,1180].includes(w))await bild(p,`vs-${w}-${art.replace(' ','')}`)}}
 // Nur gegen Bots gespielt: Der Schnitt steht da, die Spiele sind 0. Darum sagt die Zeile, welche Spiele sie zählt
 {const bots={x:12,p:18000,d:1080,da:60,dh:12,v:0,h:80,s:0,g:0},viel={...voll,s:1234,g:1100};S.werte={[L]:bots,[T]:viel,name:lang};S.bil=[0,0];await p.setViewportSize({width:320,height:568});await neu(p);await p.evaluate(()=>{ACT.frAuf();document.querySelector('.fr-rang [data-act=frWer]').click();document.querySelector('[data-act=frVs][data-v=m]')?.click()});
  const t=await txt(p),z=await p.evaluate(()=>[...document.querySelectorAll('.fr-z>span')].filter(e=>/Mitspieler/.test(e.textContent)).map(e=>{const r=document.createRange();r.selectNodeContents(e);return[r.getClientRects().length,document.documentElement.scrollWidth-innerWidth]}));
  ok(/0 Spiele gegen Mitspieler 1234/.test(t)&&/50,0 Schnitt/.test(t)&&/Bots und Training nie/.test(t),'nur gegen Bots gespielt: die Zeile sagt, welche Spiele zählen',t);ok(z.length===1&&z[0][0]===1&&z[0][1]<=0,'320: „Spiele gegen Mitspieler“ steht in einer Zeile, auch bei vier Stellen',z);await bild(p,'mitspieler')}
 await p.setViewportSize({width:390,height:664});await p.evaluate(()=>scrollTo(0,99999));ok(await p.evaluate(()=>document.querySelector('.fr-ende').getBoundingClientRect().bottom<=$('nav').getBoundingClientRect().top),'bis ganz unten erreichbar');S.werte=null;S.bil=[2,1];await p.context().close()}

console.log('Eine Zahl: Bilanz vom Server');
// 301 mit 180 und 121, der andere wirft einmal 60. gid: als wäre es ein Online-Spiel
const duell=(p,o,gid,mitKonto)=>p.evaluate(([o,gid,mitKonto])=>{if(gid){const r=recordGame;recordGame=function(g){recordGame=r;g.online={gid,out:[]};try{return r.call(this,g)}finally{delete g.online}}}
  startGame('x01',{start:301,out:2,legs:1},[{kind:'p',pid:me().id,name:me().name},mitKonto?{kind:'p',pid:P.find(q=>q.name===o&&q.cloud).id,name:o}:{kind:'g',name:o}]);const zug=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};zug([[20,3],[20,3],[20,3]]);zug([[20,1],[20,1],[20,1]]);zug([[20,3],[11,3],[14,2]])},[o,gid,mitKonto]).then(()=>p.waitForFunction(()=>view==='summary'));
const zeile=()=>l.locator('.bi-z').innerText().then(x=>x.replace(/\s+/g,' ')).catch(()=>'');
await duell(l,'Tom');await l.waitForTimeout(300);ok(/Bilanz gegen Tom \(Gast\) Du führst 1 zu 0/.test(await zeile()),'ein Gast mit dem Namen eines Freundes hat seine eigene Bilanz',await zeile());
await l.evaluate(T=>{const q=newProfile('Tom',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});q.cloud=T;P.push(q)},T);
S.bil=[3,1];await duell(l,'Tom','',true);await l.waitForFunction(()=>/3 zu 1/.test(document.querySelector('.bi-z')?.innerText||''),null,{timeout:8000}).catch(()=>{});
ok(/Bilanz gegen Tom Du führst 3 zu 1/.test(await zeile()),'im Ergebnis steht nach der Übertragung die Zahl vom Server',await zeile());
await l.evaluate(()=>{G=null;profTab='hist';go('profile')});ok(/Tom Mit beiden Konten gezählt 3 : 1/.test(await txt(l))&&/Tom \(Gast\) 1 Spiel zu zweit 1 : 0/.test(await txt(l)),'im Verlauf dieselbe Zahl, der Gast steht für sich',await txt(l));
await tipp(l,'.bi-r[data-g]');ok(/Bilanz gegen Tom \(Gast\)/i.test(await mod(l))&&/1 : 0/.test(await mod(l)),'ein Tipp auf den Gast zeigt nur seine Spiele');await l.evaluate(()=>closeModal());
await tipp(l,'.bi-r:not([data-g])');ok(await l.evaluate(()=>view)==='freund'&&/3 ?: ?1/.test(await txt(l))&&!await mod(l),'ein Tipp öffnet den Vergleich');
await duell(l,'Gast');await l.waitForTimeout(400);ok(await l.evaluate(()=>{const q=Bilanz.gegen(me(),'Gast');return q&&!q.fr&&q.w+q.l===1}),'bei Gästen zählt weiter das Gerät');
console.log('Ältere Spiele unter demselben Namen');
{const setz=L=>l.evaluate(L=>{const e=JSON.parse(localStorage.getItem('180.bilanz'));e.p[me().id].s=L.map((s,i)=>({t:1e12+i,n:'Tom',...s}));localStorage.setItem('180.bilanz',JSON.stringify(e));Bilanz.neu();CL.user.created_at='2026-01-01T00:00:00Z';ACT.frAuf()},L),
 v=()=>l.evaluate(()=>{const v=Bilanz.vorher(me(),'Tom'),z=q=>q?q.w+':'+q.l:null;return z(v.da)+' '+z(v.offen)}),gast=()=>l.evaluate(()=>{const g=Bilanz.gegen(me(),'Tom',true);return g?g.w+':'+g.l:null}),k=await l.evaluate(()=>P.find(q=>q.cloud&&q.name==='Tom').id),nun=Date.UTC(2026,11,31);
 await setz([{w:1,k},{w:1,k,a:1,t:nun},{w:1,k,a:0,t:nun},{w:1,k,t:nun},{w:1,o:1},{w:1,t:nun}]);ok(await v()==='2:0 null','eingecheckt ist sicher, und nichts, was der Server schon zählt oder zählen könnte',await v());
 await setz([...[1,1,1,1,1,0,0,0].map((w,i)=>({w,...(i%2?{o:0}:{})})),{w:1,o:1}]);ok(await v()==='null 5:3','bloß derselbe Name: offen, bis der Spieler es sagt',await v());
 {const r=await l.evaluate(T=>{const alt=P,hist=me().hist,tag=Date.UTC(2026,11,20),konto=Date.UTC(2026,11,1),e=()=>JSON.parse(localStorage.getItem('180.bilanz')),z=q=>q?q.w+':'+q.l:null,
   neu=(mit,t,s)=>{const o=e();o.p[me().id]=s?{alt:1,s}:{alt:0,s:[]};localStorage.setItem('180.bilanz',JSON.stringify(o));P=mit?alt:alt.filter(q=>q.cloud!==T);me().hist=s?[]:[{t,mode:'x01',vs:'Tom',res:'Sieg'}];Bilanz.neu();const v=Bilanz.vorher(me(),'Tom');return z(v.da)+' '+z(v.offen)};
   CL.user.created_at=new Date(konto).toISOString();const w=[9,9,1,2],r={eingecheckt:neu(true,tag),fort:neu(false,tag),vorKonto:neu(false,konto-864e5),gast:neu(false,0,[{t:tag,n:'Tom',w:1,i:w,g:w}])};
   const x=alt.find(q=>q.cloud===T),ich=me().id,fr=confirm;neu(true,0,[{t:tag,n:'Tom',w:1,k:x.id,i:w,g:w},{t:tag+1,n:'Tom',w:1,k:x.id,a:0,i:w,g:w}]);window.confirm=()=>true;active=x.id;ACT.delprof();window.confirm=fr;active=ich;Bilanz.neu();const v=Bilanz.vorher(me(),'Tom');r.geloescht=z(v.da)+' '+z(v.offen);
   P=alt;active=ich;me().hist=hist;saveP();return r},T);
  ok(r.eingecheckt==='null null'&&r.fort==='null null','alter Verlauf: was der Server schon zählen könnte, wird nicht angeboten, auch wenn der Freund hier nicht mehr eingecheckt ist',r);ok(r.vorKonto==='null 1:0','vor dem eigenen Konto kann es der Server nicht kennen: die Frage bleibt',r);ok(r.gast==='null 1:0','ein echter Gast mit dem Namen: die Frage bleibt',r);ok(r.geloescht==='null 1:0','Freund vom Gerät gelöscht: nur das Spiel ohne beide Konten wird angeboten',r);
  await setz([1,1,1,1,1,0,0,0].map(w=>({w})));await tipp(l,'[data-act=frWer]')}
 ok(/8 ältere Spiele gefunden Gegen Tom oder jemand anderen/.test(await txt(l))&&!/Vorher auf/.test(await txt(l)),'im Vergleich steht die Frage',await txt(l));await bild(l,'alte-frage');
 await tipp(l,'[data-act=frAlt]');ok(/Waren das Spiele gegen Tom\?/i.test(await mod(l))&&/5 ?: ?3/.test(await mod(l))&&/Das siehst nur du/.test(await mod(l)),'das Fenster zeigt, worum es geht',await mod(l));{const r=await l.evaluate(()=>{const F=[...document.querySelectorAll('#modal .fr-duell>i')].map(e=>({k:e.getBoundingClientRect(),b:e.firstElementChild?.getBoundingClientRect()}));return{n:F.length,gross:F.every(q=>q.k.width===72&&q.b?.width>=72),hoch:F[0]?.k.top===F[1]?.k.top,stand:parseFloat(getComputedStyle(document.querySelector('#modal .fr-bil strong')).fontSize)}});ok(r.n===2&&r.gross&&r.hoch&&r.stand>=40,'im Fenster stehen beide Figuren und der große Stand',r)}await bild(l,'alte-fenster');
 await l.evaluate(()=>closeModal());ok(await v()==='null 5:3'&&await l.locator('[data-act=frAlt]').count()===1,'nur geschlossen ist keine Antwort');
 await tipp(l,'[data-act=frAlt]');await tipp(l,'[data-act=frAltJa]');ok(/Vorher auf diesem Gerät: 5 zu 3/.test(await txt(l))&&!/gefunden/.test(await txt(l))&&await gast()===null,'nach Ja steht es beim Freund und nicht mehr beim Gast',await txt(l));await bild(l,'alte-ja');
 await duell(l,'Tom');ok(await gast()==='1:0'&&(await v()).startsWith('5:3'),'ein neuer Gast mit dem Namen zählt für sich',[await gast(),await v()]);await l.evaluate(()=>{G=null;ACT.frAuf()});await tipp(l,'[data-act=frWer]');ok(!/gefunden/.test(await txt(l)),'es wird nicht noch einmal gefragt');
 await tipp(l,'[data-act=frAlt]');await tipp(l,'[data-act=frAltNein]');ok(/Ältere Spiele auf diesem Gerät zählen nicht/.test(await txt(l))&&(await v()).startsWith('null')&&await gast()==='6:3','rückgängig: alles wieder beim Gast',[await v(),await gast()]);
 await neu(l);ok(await l.evaluate(()=>store.get('frAlt').a.tom.j===0),'die Antwort bleibt');await l.evaluate(()=>{P=P.filter(q=>!(q.cloud&&q.name==='Tom'))})}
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
{const d=await o.evaluate(()=>new Promise(r=>{const alt=URL.createObjectURL;URL.createObjectURL=b=>{b.text().then(r);URL.createObjectURL=alt;return alt.call(URL,b)};ACT.backup()}));ok(/180\.profiles/.test(d)&&!/180\.frLink|180\.freunde|180\.frAlt/.test(d),'Link und Namen der Freunde stehen nicht in der Sicherungsdatei')}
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

console.log('Profil und Duelle');
{S.neu=true;S.fr=[];S.anf=[{id:'n1',von:L,an:T,name:'Tom'}];S.block=[];S.bil=[7,4];S.zeig={};S.werte=null;S.du=null;S.netz=true;S.kaputt=false;S.da=true;
 const d=(x,p,d,da,dh,v,h,l)=>({x,p,d,da,dh,v,h,l}),t=await start(T),l=await start(L);
 await auf(t);ok(!/Level/.test(await txt(t))&&!await t.locator('.fp-frage').count(),'vor dem ersten Freund: keine Frage, und beim Annehmen steht nichts von Level',await txt(t));
 await tipp(t,'[data-act=frJa]');await t.waitForTimeout(300);ok(!(T in S.zeig)&&!S.rufe.includes('freund_zeigen'),'Annehmen schaltet nichts mit ein');
 ok(await t.locator('.fp-frage').count()===1&&await t.locator('.fp-an').count()===0,'mit dem ersten Freund kommt die Frage');await bild(t,'pf-frage');await neu(l);await auf(l);ok(await l.locator('.fp-frage').count()===1&&!(L in S.zeig),'auch wer gefragt hat, wird erst gefragt');
 await t.evaluate(()=>ACT.frNeu());ok(!/auch Level/.test(await mod(t)),'beim Hinzufügen stimmt niemand nebenbei zu');await t.evaluate(()=>closeModal());
 const oeffne=async p=>{await neu(p);await auf(p);await tipp(p,'.fr-rang .fr-fig');await p.waitForTimeout(350)};
 S.prof={level:12,eq:{cel:'cel_fist'},ach:['first'],own:[]};await oeffne(l);let x=await txt(l);const nie=x;
 ok(/Tom zeigt noch nicht mehr/.test(x)&&/sobald Tom das einschaltet/.test(x)&&!/Level 12/.test(x)&&!S.rufe.includes('freund_profil'),'ohne Ja: neutral, die App fragt gar nicht erst',x);await bild(l,'pf-zu');
 await tipp(t,'[data-act=frZeigen][data-v="0"]');await oeffne(l);ok(await txt(l)===nie&&S.zeig[T]===false,'abgelehnt sieht genauso aus wie nie gefragt',await txt(l));
 ok(!await t.locator('.fp-frage').count()&&/bleiben für dich/.test(await toasts(t))&&/sehen sie nicht Aus/.test(await txt(t)),'danach steht ein Schalter da, die Frage kommt nicht wieder',await txt(t));
 await tipp(t,'.fp-an');ok(S.zeig[T]===true&&await t.locator('.fp-an[aria-checked=true]').count()===1,'später eingeschaltet');
 const I=await l.evaluate(()=>{const f=ITEMS.filter(i=>i.p>0&&i.t!=='title'&&!me().own.includes(i.id));return{auf:f.filter(i=>collOpen(i.c)).map(i=>i.id),zu:f.filter(i=>!collOpen(i.c)).map(i=>i.id),ach:ACH.map(a=>a.id),schwer:[...ACH].sort((a,b)=>b.c-a.c).map(a=>a.n)}});
 const meins=I.auf[0];await l.evaluate(i=>{me().own.push(i)},meins);
 S.prof={level:12,eq:{cel:'cel_fist',board:'gibtsnicht'},ach:[...I.ach,'<img>'],own:[meins,...I.auf.slice(1,8),...I.zu.slice(0,1),'<b>x</b>']};await oeffne(l);x=await txt(l);
 ok(/Level 12/.test(x)&&/Du führst 7 zu 4/.test(x)&&/Tom zeigt Freunden Level, Erfolge und Skins/.test(x)&&!/<img>|<b>x/.test(x),'nach dem Ja: Level, Erfolge, Skins',x);await bild(l,'pf-voll');
 const E=await l.evaluate(()=>[...document.querySelectorAll('.fp-e b')].map(b=>b.textContent));ok(E.length===4&&E.join()===I.schwer.slice(0,4).join(),'die schwersten Erfolge zuerst',E);
 await tipp(l,'[data-act=frAlleE]');ok(await l.locator('.fp-e>div').count()===I.ach.length,'alle Erfolge auf Wunsch');
 if(await l.locator('[data-act=frAlleS]').count())await tipp(l,'[data-act=frAlleS]');
 ok(/Hast du auch/.test(await l.locator('.fp-s').innerText())&&/Im Shop/.test(await l.locator('.fp-s').innerText())&&(!I.zu.length||/Gerade nicht im Shop/.test(await l.locator('.fp-s').innerText())),'Skins: eigene, im Shop, gerade nicht im Shop');
 await tipp(l,'.fp-s button.fp-t');ok(!!await mod(l),'ein Skin aus dem Shop öffnet ihn dort');await l.evaluate(()=>closeModal());
 ok(await l.locator('.fp-s button.fp-t').evaluateAll(a=>a.length>0)&&!/Münzen/.test(await l.locator('.fp').innerText()),'von Toms Münzen steht nichts da');
 await tipp(l,'.fr-zur');ok(await l.evaluate(()=>view)==='freunde','zurück zur Rangliste, wenn man von dort kam');
 S.zeig[T]=false;await oeffne(l);ok(await txt(l)===nie,'abgeschaltet: beim nächsten Blick ist alles wieder zu',await txt(l));S.zeig[T]=true;

 // Der Freund ändert etwas, während die eigene Liste noch alt ist
 const zahl=()=>S.rufe.filter(r=>r==='freund_profil').length,alteListe=async p=>{await neu(p);await auf(p)};
 await alteListe(l);S.zeig[T]=false;{const n=zahl();await tipp(l,'.fr-rang .fr-fig');await l.waitForTimeout(2000);ok(zahl()-n===1&&await txt(l)===nie,'gerade abgeschaltet, Liste noch alt: eine Frage an den Server, dann ist alles zu',zahl()-n)}S.zeig[T]=true;
 for(const[art,tut,auch]of[['beendet',()=>{const r=S.fr;S.fr=[];return()=>{S.fr=r}},'Wer ist besser'],['Störung am Server',()=>{const r=F.freund_profil;F.freund_profil=()=>({error:'Das geht gerade nicht.'});return()=>{F.freund_profil=r}},'Gerade nicht erreichbar']]){
  await oeffne(l);ok(/Level 12/.test(await txt(l)),art+': vorher war das Profil offen');await tipp(l,'.fr-zur');const n=zahl(),zurueck=tut();await l.evaluate(()=>document.querySelector('.fr-rang .fr-fig').click());await l.waitForTimeout(2000);const y=await txt(l);
  ok(!/Level 12|geschafft/.test(y)&&new RegExp(auch,'i').test(y)&&zahl()-n===1,art+': vom alten Profil bleibt nichts stehen',[zahl()-n,y]);zurueck()}
 await oeffne(l);await tipp(l,'.fr-zur');S.netz=false;await l.evaluate(()=>document.querySelector('.fr-rang .fr-fig').click());await l.waitForTimeout(1200);ok(/Level 12/.test(await txt(l)),'nur das Netz ist weg: der letzte Stand bleibt');S.netz=true;

 await neu(l);await auf(l);await tipp(l,'[data-act=frWer]');x=await txt(l);ok(await l.locator('[data-act=frVs][aria-pressed=true]').getAttribute('data-v')==='m','ohne gemeinsame Werte beginnt der Vergleich mit Gesamt');
 await tipp(l,'[data-act=frVs][data-v=d]');ok(/Spielt eine Runde/.test(await txt(l))&&/Online herausfordern/i.test(await txt(l)),'Duelle leer: ein freundlicher Satz und der Knopf');
 S.du={n:11,c:2,ich:d(9,15000,900,42,11,2,96,18),er:d(9,16000,900,30,12,0,0,14)};await neu(l);await auf(l);await tipp(l,'[data-act=frWer]');x=await txt(l);
 ok(/50,0 Schnitt 53,3/.test(x)&&/11 von 42 12 von 30/.test(x)&&/18 Legs 14/.test(x)&&/7 Siege 4/.test(x)&&/Aus 11 Spielen gegeneinander/.test(x)&&/Davon 2 Cricket/.test(x)&&/2 180er 0/.test(x),'Duelle ist die erste Ansicht, mit Anzahl und Cricket',x);await bild(l,'pf-duelle');
 S.du={n:1,c:0,ich:d(1,301,18,0,0,0,0,null),er:d(1,200,18,0,0,0,0,null)};await neu(l);x=await txt(l);ok(!/Legs/.test(x)&&/Aus 1 Spiel gegeneinander/.test(x)&&!/ab fünf X01/.test(x),'ein altes Spiel: Schnitt ja, Legs ohne Zahlen gar nicht',x);
 S.du={n:2,c:2,ich:d(0,0,0,0,0,0,0,4),er:d(0,0,0,0,0,0,0,2)};await neu(l);x=await txt(l);ok(!/Doppelquote \d|180er/.test(x)&&/4 Legs 2/.test(x)&&/Alles Cricket, darum ohne Schnitt/.test(x),'nur Cricket: Legs und Siege',x);
 ok(await l.evaluate(()=>document.querySelectorAll('.fr-vs .fr-duell i>img,.fr-vs .fr-duell i>svg').length)===2,'genau zwei Figuren in der Karte');
 await tipp(l,'.fr-prof');await l.waitForTimeout(500);ok(await l.evaluate(()=>view)==='freundprofil','Tipp auf Toms Figur im Vergleich öffnet sein Profil');await tipp(l,'.fr-zur');ok(await l.evaluate(()=>view)==='freund'&&await l.locator('.fr-vs').count()===1,'und zurück führt zum Vergleich');

 S.netz=false;await l.evaluate(()=>{ACT.frAuf()});await l.waitForTimeout(200);await l.evaluate(()=>document.querySelector('.fr-rang .fr-fig')?.click());await l.waitForTimeout(400);ok(!!await txt(l),'ohne Netz bleibt das Profil ruhig');S.netz=true;

 console.log('Profil und Duelle auf jeder Größe');
 const lang='Wolfgang87654321',leer=d(0,0,0,0,0,0,0,null),voll=d(99,500000,30000,1240,387,103,170,297);
 for(const[w,h]of[[320,568],[375,667],[390,664],[430,932],[667,375],[820,1180],[1180,820]]){await l.setViewportSize({width:w,height:h});
  for(const[art,prof,du,bil,W_]of[['leer',{level:1,eq:{},ach:[],own:[]},null,[0,0],W(0,0,0,0,0)],['einseitig',{level:3,eq:{},ach:['first'],own:[]},{n:1,c:0,ich:d(1,301,18,3,1,1,96,3),er:leer},[1,0],W(2,40,0,2,1)],['voll',{level:105,eq:{},ach:I.ach,own:[...I.auf,...I.zu]},{n:208,c:20,ich:voll,er:voll},[100,108],W(140,88.8,170,208,108)]]){
   S.werte={[L]:W_,[T]:W_,name:lang};S.prof=prof;S.du=du;S.bil=bil;await neu(l);await l.evaluate(()=>{me().coins=98765;ACT.frAuf()});await l.evaluate(()=>document.querySelector('.fr-rang [data-act=frWer]').click());
   if(await l.locator('[data-act=frVs][data-v=d][aria-pressed=false]').count())await l.evaluate(()=>document.querySelector('[data-act=frVs][data-v=d]').click());
   const mess=(k)=>l.evaluate(k=>{const q=e=>e.getBoundingClientRect(),K=q(document.querySelector(k));return{breit:document.documentElement.scrollWidth-innerWidth,raus:[...document.querySelectorAll(k+' *')].filter(e=>!e.closest('svg')&&!e.closest('.fp-held>i')&&q(e).width&&(q(e).right>K.right+1||q(e).left<K.left-1)).map(e=>e.className||e.tagName).slice(0,4),zeit:[...document.querySelectorAll('.fr-zeit button')].filter(b=>b.scrollWidth>b.clientWidth+1||q(b).height>60).length,klein:[...document.querySelectorAll(k+' *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<14&&!e.closest('svg')).length,abge:[...document.querySelectorAll('.fp-w b,.fp-lv,.fr-z b')].filter(e=>e.scrollWidth>e.clientWidth+1).length}},k);
   let r=await mess('.fr-vs');ok(r.breit<=0&&!r.raus.length&&!r.zeit&&!r.klein&&!r.abge,`${w}x${h} ${art}: Duelle passt`,r);if([320,390,1180].includes(w))await bild(l,`du-${w}-${art}`);
   await l.evaluate(()=>{ACT.frAuf();document.querySelector('.fr-rang .fr-fig').click()});await l.waitForFunction(v=>document.querySelector('.fp-lv')?.textContent==='Level '+v,prof.level,{timeout:4000}).catch(()=>{});ok(await l.evaluate(()=>document.querySelector('.fp-lv')?.textContent)==='Level '+prof.level,`${w}x${h} ${art}: frische Antwort`);await l.evaluate(()=>{const b=document.querySelector('[data-act=frAlleS]');b?.click()});await l.waitForTimeout(100);
   r=await mess('.fp');ok(r.breit<=0&&!r.raus.length&&!r.klein&&!r.abge,`${w}x${h} ${art}: Profil passt`,r);if([320,390,1180].includes(w))await bild(l,`pr-${w}-${art}`)}}
 S.werte=null;S.neu=false;await l.context().close();await t.context().close()}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})();
