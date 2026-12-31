// Leitung zwischen Spielgerät und Kamera-Handy (js/leitung.js), nur die Übertragung: koppeln, Wechsel zum Dauergeheimnis, Neuladen an jeder Stelle, falsche, veränderte,
// wiederholte und alte Nachrichten, zweites Handy, abgelaufener Link, voller Speicher, zwei Tabs, Bild und Pfeil gleichzeitig. Server nur nachgebildet.
// Aufruf: node test/leitung.js http://localhost:8099/
const{chromium}=require('playwright'),kanal=require('./kanal-nachbildung.js')();const U=process.argv[2]||'http://localhost:8099/';
let f=0;const ok=(c,t)=>{console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++},nap=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),err=[];
// Eine leere Seite mit nur dieser Datei. Jeder Kontext ist ein Gerät mit eigenem Speicher
const HTML='<!doctype html><meta charset=utf-8><script src="/vendor/supabase.js"></script><script src="/js/leitung.js"></script>';
const geraet=async()=>{const c=await b.newContext({serviceWorkers:'block'});await kanal.anschliessen(c);await c.route(/\/leer/,r=>r.fulfill({contentType:'text/html',body:HTML}));return c};
const seite=async(c,q='')=>{const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(/leitung/.test(m.text()))err.push(m.text())});await p.goto(new URL('/leer'+q,U).href);return p};
const spiel=p=>p.evaluate(()=>{window.R={msg:[],da:false,neu:0,voll:0,tab:null,alt:null};window.L=Leitung.haupt({msg:p=>R.msg.push(p),da:v=>{R.da=v},status:()=>{},neu:()=>R.neu++,voll:()=>R.voll++,tab:v=>{R.tab=v},altDa:v=>{R.alt=v}})});
const kamera=p=>p.evaluate(()=>{window.R={msg:[],da:false,neu:0,voll:0,lage:''};window.L=Leitung.kamera(Leitung.nimmLink(),{msg:p=>R.msg.push(p),da:v=>{R.da=v},status:()=>{},neu:()=>R.neu++,voll:()=>R.voll++,lage:l=>{R.lage=l}})});
const bis=(p,f,ms=9000,a)=>p.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false),da=(p,ms)=>bis(p,()=>R.da&&L.da,ms),q=l=>'?'+l.split('?')[1];
const rede=async(a,b,t)=>{const x=Math.random();await a.evaluate(x=>L.send({k:'x',x}),x);await b.evaluate(x=>L.send({k:'y',x}),x);return await bis(b,x=>R.msg.some(m=>m.k==='x'&&m.x===x),4000,x)&&await bis(a,x=>R.msg.some(m=>m.k==='y'&&m.x===x),4000,x)};
const paar=async()=>{const A=await geraet(),B=await geraet(),a=await seite(A);await spiel(a);const link=await a.evaluate(()=>L.link()),b=await seite(B,q(link));await kamera(b);return{A,B,a,b,link}};
const speicher=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem('180.'+k)),k);

console.log('1) Koppeln und reden');let G=await paar(),{A,B,a,link}=G,k=G.b;
ok(/\?cam=\d{6}#k=[\w-]{22}$/.test(link),'der Link trägt das Geheimnis hinter dem #');ok(await k.evaluate(()=>location.hash===''&&/\?cam=\d{6}$/.test(location.href)),'am Kamera-Handy ist es sofort aus der Adresse, die Zahl bleibt');
const t0=Date.now();ok(await da(a)&&await da(k),`beide verbunden nach ${Date.now()-t0} ms`);ok(await rede(a,k),'Nachrichten in beide Richtungen');
let P=await speicher(a,'kamPaar'),D=await speicher(k,'kamGeraet');ok(P.a&&P.a===D.d&&P.a.length===43&&!P.l.length&&!P.w.length&&!D.l&&!D.n.length,'beide haben dasselbe Dauergeheimnis, der Link ist verbraucht');ok(!link.includes(P.a),'es steht nicht im Link');
await a.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d');for(let i=0;i<4000;i++){x.fillStyle=`hsl(${i*7} 80% 50%)`;x.fillRect(i*37%640,i*53%640,30,30)}window.gross=c.toDataURL('image/jpeg',.9)});const gr=await a.evaluate(()=>gross);
await k.evaluate(g=>{L.send({k:'brett',d:g,q:[1]});L.send({k:'ev',seq:7})},gr);ok(await bis(a,()=>R.msg.some(m=>m.k==='ev'&&m.seq===7)),'ein Pfeil direkt nach einem großen Bild kommt an');
ok(await a.evaluate(g=>{const i=R.msg.findIndex(m=>m.k==='brett'),j=R.msg.findIndex(m=>m.seq===7);return i>=0&&i<j&&R.msg[i].d===g&&R.msg[i].q[0]===1},gr),`und das Bild davor unverändert (${Math.round(gr.length/1024)} KB)`);

console.log('2) Was über den Server geht');
// Mithören: alles, was über den Kanal läuft
const hoer=(p,s)=>p.evaluate(s=>{window.H=[];const alt=__kanalRuf;window.__kanalRuf=(art,...x)=>{if(art==='send'||art==='open'||art==='track')H.push([art,...x]);return alt(art,...x)}},s);
await hoer(k);await k.evaluate(g=>{L.send({k:'geheim',wort:'Hallo Scheibe'});L.send({k:'brett',d:g})},gr);await nap(500);const H=await k.evaluate(()=>H),roh=JSON.stringify(H);
// „jpeg“ allein steht rein zufällig in etwa jedem hundertsten verschlüsselten Bild
ok(!/Hallo|geheim|brett|data:image|image\/jpeg/.test(roh)&&!roh.includes(P.a),'kein Klartext und kein Geheimnis');ok(!roh.includes(link.match(/cam=(\d+)/)[1]),'die Zahl aus dem Link kommt nicht vor');const gn=JSON.stringify(H.find(h=>JSON.stringify(h).length>9e4)||'').length;ok(gn>0&&gn<gr.length*1.02,`ein Bild wird nicht größer: ${Math.round(gr.length/1024)} KB, verschickt ${Math.round(gn/1024)} KB`);
// Wiederholen, verändern, falsch verschlüsseln
const fr=H.find(h=>h[0]==='send'&&h[3]?.d&&JSON.stringify(h).length<2000)[3],n0=await a.evaluate(()=>R.msg.length),rein=(p,m)=>p.evaluate(m=>L.test.akt.test.lies(m),m);
await rein(a,fr);ok(await a.evaluate(()=>R.msg.length)===n0,'wiederholt: verworfen');
await rein(a,{...fr,n:fr.n+500});ok(await a.evaluate(()=>R.msg.length)===n0,'andere Nummer: verworfen');await rein(a,{...fr,n:fr.n+1,d:fr.d.slice(0,10)+(fr.d[10]==='A'?'B':'A')+fr.d.slice(11)});ok(await a.evaluate(()=>R.msg.length)===n0,'verändert: verworfen');
for(const m of[{},{a:1},{a:fr.a,n:-1,d:''},{a:fr.a,n:1e9,d:'###'},{g:'AAAA'},{g:5},{k:'hb',gate:'play'},{k:'ev',seq:1,e:{t:'dart'}}])await rein(a,m);ok(await a.evaluate(()=>R.msg.length)===n0&&await rede(a,k),'Unsinn und alte unverschlüsselte Nachrichten: verworfen, die Verbindung bleibt');
ok(await a.evaluate(async()=>{const P=L.test.akt.test.P;return P.sah.size<=64&&P.max>0}),'nur die letzten 64 Nummern werden gemerkt');
// Reihenfolge vertauscht: kommt trotzdem genau einmal an
{const v=await k.evaluate(async()=>{const x=[];const z=L.test.akt.test,s=z.kan.send;z.kan.send=p=>{x.push(p);return true};L.send({k:'v',i:1});L.send({k:'v',i:2});L.send({k:'v',i:3});await L.test.akt.fertig();z.kan.send=s;return x});for(const i of[2,0,1,0])await rein(a,v[i]);ok(await a.evaluate(()=>R.msg.filter(m=>m.k==='v').map(m=>m.i).join())==='3,1,2','vertauscht angekommen: jede genau einmal')}

console.log('3) Neu laden');const altG=await k.evaluate(async()=>{const x=[];const z=L.test.akt.test,s=z.kan.send;return new Promise(r=>{const o=z.kan.send;z.kan.send=p=>{x.push(p);return o(p)};setTimeout(()=>r(x),200);L.send({k:'altes'})})});
for(const[p,st,n]of[[a,spiel,'Spielgerät'],[k,kamera,'Kamera-Handy']])for(let i=0;i<2;i++){await p.reload();await st(p);const t=Date.now();ok(await da(a)&&await da(k)&&await rede(a,k),`${n} neu geladen: wieder verbunden nach ${Date.now()-t} ms`)}
for(const p of[a,k]){await p.evaluate(()=>L.drop(true));await nap(300);await p.evaluate(()=>L.drop(false));ok(await da(a)&&await da(k)&&await rede(a,k),'Netz weg und wieder da')}
{const n=await a.evaluate(()=>R.msg.length);for(const m of[...altG,fr])await rein(a,m);ok(await a.evaluate(()=>R.msg.length)===n&&await rede(a,k),'Nachrichten aus einer früheren Sitzung: verworfen')}
ok(await a.evaluate(()=>!Object.keys(sessionStorage).length)&&await k.evaluate(()=>!Object.keys(sessionStorage).length&&!JSON.stringify(localStorage).includes(L.test.akt.test.ich)),'die Sitzungsnummer steht nirgends im Speicher');

console.log('4) Link: ein Handy, zehn Minuten');
{const X=await geraet(),x=await seite(X,q(link));await kamera(x);ok(await bis(x,()=>R.lage==='stumm',20000)&&!await x.evaluate(()=>L.da),'ein zweites Handy mit benutztem Link kommt nicht rein und erfährt es');ok(await rede(a,k),'die Kopplung davor läuft weiter');await X.close()}
{const X=await geraet(),x=await seite(X,'?cam=482913');await kamera(x);ok(await bis(x,()=>R.lage==='ohne',3000),'Link ohne Geheimnis (alte Fassung, verlorener Zusatz): sagt es sofort');await X.close()}
{const X=await geraet(),Y=await geraet(),x=await seite(X);await spiel(x);const l=await x.evaluate(()=>L.link());ok(await x.evaluate(()=>L.link())===l,'derselbe Link, solange er frisch ist');
  await x.evaluate(()=>{const D=Date.now;Date.now=()=>D()+9*6e4});const l2=await x.evaluate(()=>L.link());ok(l2!==l,'kurz vor dem Ablauf kommt ein neuer');ok(await x.evaluate(()=>L.test.L.size)===2,'der vorige gilt noch zu Ende');
  await x.evaluate(()=>{const D=Date.now;Date.now=()=>D()+2*6e4});await nap(5500);ok(await x.evaluate(()=>L.test.L.size)===1,'danach nicht mehr');const y=await seite(Y,q(l));await kamera(y);ok(await bis(y,()=>R.lage==='stumm',20000)&&!await x.evaluate(()=>L.da),'abgelaufener Link koppelt nicht');await X.close();await Y.close()}

// Kamera-Handy bleibt nach dem Neuladen Kamera, die Ablage hat einen eigenen Namen, ein verdoppelter Tab bekommt eine eigene Sitzung
ok(await k.evaluate(()=>Leitung.zahl.length===6&&Leitung.nimmLink()===null&&!localStorage.getItem('180.camlink')&&!!localStorage.getItem('180.kamGeraet')),'nach dem Neuladen ohne Geheimnis in der Adresse weiter Kamera, eigener Name im Speicher');
{const ich=await k.evaluate(()=>L.test.akt.test.ich),d=await k.context().newPage();await d.goto(k.url());await kamera(d);ok(await da(d)&&await rede(a,d)&&await d.evaluate(i=>L.test.akt.test.ich!==i,ich),'verdoppelter Tab am Kamera-Handy: eigene Sitzung, eigener Schlüssel');ok(await bis(k,()=>R.lage==='tab',4000)&&!await k.evaluate(()=>L.da),'der erste Tab ist still');await d.close();await k.evaluate(()=>L.hol());ok(await da(k)&&await rede(a,k),'zurück im ersten Tab')}
{const X=await geraet(),x=await seite(X);await spiel(x);const l=await x.evaluate(()=>L.link()),h=[];for(let i=0;i<2;i++){const Y=await geraet(),y=await seite(Y,q(l));h.push(y)}await Promise.all(h.map(kamera));await bis(x,()=>R.neu===1);ok(await bis(h[0],()=>R.lage==='stumm'||L.da,20000)&&await bis(h[1],()=>R.lage==='stumm'||L.da,20000),'zwei Handys scannen gleichzeitig');await nap(1500);const n=await Promise.all(h.map(y=>y.evaluate(()=>L.da)));ok(n.filter(Boolean).length===1&&await x.evaluate(()=>R.neu)===1,'genau eins wird die Kamera '+n);for(const y of h)await y.context().close();await X.close()}
// Handys, die nach der Antwort verschwinden, dürfen den Platz nicht verstopfen. Ein wartendes gilt auch nach Ablauf des Links noch
{const X=await geraet(),x=await seite(X);await spiel(x);const l=await x.evaluate(()=>L.link()),h=[];for(let i=0;i<5;i++){const Y=await geraet(),y=await seite(Y,q(l));await y.evaluate(()=>{const r=window.__kanalRuf;let n=0;const zu=new Set;window.__kanalRuf=(a,t,k,...m)=>{if(a==='open'&&++n>1)zu.add(k);return zu.has(k)?Promise.resolve():r(a,t,k,...m)}});await kamera(y);await bis(y,()=>JSON.parse(localStorage.getItem('180.kamGeraet')||'{}').n?.length>0);h.push(y)}
  ok((await speicher(x,'kamPaar')).w.length===3,'fünf unfertige Versuche: höchstens drei warten');await x.evaluate(()=>{const D=Date.now;Date.now=()=>D()+20*6e4});await nap(5500);ok(await x.evaluate(()=>!L.test.L.size&&L.test.W.size===3),'der Link ist abgelaufen, die Wartenden nicht');
  await h[4].reload();await kamera(h[4]);ok(await da(h[4],15000)&&await rede(x,h[4]),'ein wartendes Handy lädt neu und ist verbunden');const s=await speicher(x,'kamPaar');ok(!s.w.length&&!s.l.length&&s.a===(await speicher(h[4],'kamGeraet')).d,'die übrigen sind weg');for(const y of h)await y.context().close();await X.close()}

console.log('5) Neuladen mitten im Wechsel');
// An jeder Stelle: Das Gerät lädt neu, sobald sein Speicher so aussieht
for(const[n,wer,wann]of[['Spielgerät, gleich nach dem Ablegen','a',()=>JSON.parse(localStorage.getItem('180.kamPaar')||'{}').w?.length>0],['Kamera-Handy, bevor eine Antwort da ist','k',()=>JSON.parse(localStorage.getItem('180.kamGeraet')||'{}').l],['Kamera-Handy, gleich nach dem Ablegen','k',()=>JSON.parse(localStorage.getItem('180.kamGeraet')||'{}').n?.length>0]]){
  const g=await paar(),p=wer==='a'?g.a:g.b;await p.evaluate(w=>{const f=eval(w);return new Promise(r=>{const alt=Storage.prototype.setItem;Storage.prototype.setItem=function(){alt.apply(this,arguments);if(f()){L.test.akt;window.__kanal={};window.__kanalRuf=()=>{};r()}};if(f()){window.__kanal={};window.__kanalRuf=()=>{};r()}setTimeout(r,3000)})},'('+wann+')');
  await p.reload();await(wer==='a'?spiel:kamera)(p);const t=Date.now();ok(await da(g.a,25000)&&await da(g.b,25000)&&await rede(g.a,g.b),`${n}: verbunden nach ${Date.now()-t} ms`);const x=await speicher(g.a,'kamPaar'),y=await speicher(g.b,'kamGeraet');ok(x.a===y.d&&!x.w.length&&!y.n.length&&!y.l,'  und beide mit demselben Geheimnis');await g.A.close();await g.B.close()}
// Bestätigung geht verloren: Das Kamera-Handy ist schon fertig, das Spielgerät noch nicht
{const g=await paar();await da(g.b);await g.a.reload();await spiel(g.a);ok(await da(g.a,15000)&&await da(g.b,15000)&&await rede(g.a,g.b),'Spielgerät lädt direkt nach der Bestätigung neu');await g.A.close();await g.B.close()}

console.log('6) Neu koppeln, während die Kamera läuft');const l3=await a.evaluate(()=>L.link(true));
{const X=await geraet(),x=await seite(X,q(l3));ok(await rede(a,k),'neuer Code gezeigt: die Kamera läuft weiter');await x.close();const y=await seite(X,'?cam=1');await y.close();
  const m=await seite(X,q(l3));await kamera(m);ok(await da(m)&&await rede(a,m),'das andere Handy übernimmt');ok(await bis(k,()=>R.lage==='getrennt',6000)&&await k.evaluate(()=>!localStorage.getItem('180.kamGeraet')),'das vorige weiß es und hat nichts mehr gespeichert');await X.close()}
{const l=await a.evaluate(()=>L.link(true)),n=await seite(B,q(l));await kamera(n);ok(await bis(n,()=>R.neu===1)&&await da(n)&&await rede(a,n),'dasselbe Handy scannt neu, in einem neuen Tab');const l4=await a.evaluate(()=>L.link(true)),m=await seite(B,q(l4));await kamera(m);ok(await bis(m,()=>R.neu===1)&&await da(m)&&await rede(a,m),'und gleich noch einmal, obwohl es noch gekoppelt war');ok(await bis(n,()=>R.lage==='tab',4000),'der alte Tab sagt, dass ein anderer führt');k=m}

ok((await speicher(a,'kamPaar')).a===(await speicher(k,'kamGeraet')).d,'beide mit demselben Geheimnis');console.log('7) Zwei Tabs, voller Speicher, trennen');
{const a2=await seite(A);await spiel(a2);ok(await da(a2)&&await rede(a2,k)&&await a.evaluate(()=>!L.da&&R.tab===false),'zweiter Tab am Spielgerät: nur er führt');await a.evaluate(()=>L.hol());ok(await da(a)&&await rede(a,k)&&await a2.evaluate(()=>!L.da),'zurückgeholt: der erste führt wieder');await a2.close()}
{const X=await geraet(),Y=await geraet(),x=await seite(X);await x.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('voll','QuotaExceededError')}});await spiel(x);const y=await seite(Y,q(await x.evaluate(()=>L.link())));await kamera(y);ok(await da(x)&&await rede(x,y)&&await x.evaluate(()=>R.voll>0),'voller Speicher: koppelt trotzdem und sagt Bescheid');await X.close();await Y.close()}
{const X=await geraet(),x=await seite(X);await x.evaluate(()=>{Object.defineProperty(navigator,'locks',{value:undefined})});await spiel(x);const Y=await geraet(),y=await seite(Y,q(await x.evaluate(()=>L.link())));await y.evaluate(()=>{Object.defineProperty(navigator,'locks',{value:undefined})});await kamera(y);ok(await da(x)&&await rede(x,y),'ältere Browser ohne Tab-Absprache: geht auch');await X.close();await Y.close()}
await a.evaluate(()=>L.trennen());ok(await bis(k,()=>R.lage==='getrennt',5000)&&await k.evaluate(()=>!localStorage.getItem('180.kamGeraet'))&&await a.evaluate(()=>!localStorage.getItem('180.kamPaar')),'Trennen am Spielgerät löscht auf beiden Seiten');
{const g=await paar();await da(g.a);await da(g.b);await g.b.evaluate(()=>L.trennen());ok(await bis(g.a,()=>R.msg.some(m=>m.k==='los'),4000)&&await bis(g.b,()=>R.lage==='getrennt',4000),'Beenden am Kamera-Handy kommt am Spielgerät an')
  ;await g.A.close();await g.B.close()}
// Spielgerät kennt die Kopplung nicht mehr (Speicher geleert)
{const g=await paar();await da(g.b);await g.a.evaluate(()=>localStorage.clear());await g.a.reload();await spiel(g.a);ok(await bis(g.b,()=>R.lage==='stumm',22000),'Spielgerät hat alles vergessen: das Kamera-Handy sagt nach kurzer Zeit Bescheid');
  const y=await seite(g.B,q(await g.a.evaluate(()=>L.link())));await kamera(y);ok(await da(y)&&await rede(g.a,y),'neu gescannt: geht wieder');await g.A.close();await g.B.close()}
// Altes Gerät unter der Zahl im Link
{const X=await geraet(),x=await seite(X);await spiel(x);const l=await x.evaluate(()=>{const l=L.link();L.schau(true);return l}),Y=await geraet(),y=await seite(Y);await y.evaluate(z=>{const c=supabase.createClient().channel('camlink:'+z,{});c.on('broadcast',{},()=>{window.kam=true}).on('presence',{},()=>{}).subscribe(()=>c.track({role:'cam',id:'alt'}))},l.match(/cam=(\d+)/)[1]);
  ok(await bis(x,()=>R.alt===true,4000),'Handy mit alter Fassung wird bemerkt');await nap(800);ok(await y.evaluate(()=>!window.kam)&&await x.evaluate(()=>!L.da),'es bekommt nichts und koppelt nicht');await X.close();await Y.close()}
// Gemerkte Kopplung von früher: Das alte, noch offene Kamera-Handy erfährt nur, dass sie vorbei ist
{const X=await geraet(),x=await seite(X),Y=await geraet(),y=await seite(Y);await y.evaluate(()=>{window.H=[];const c=supabase.createClient().channel('camlink:482913',{});c.on('broadcast',{},({payload:p})=>H.push(p)).on('presence',{},()=>{}).subscribe(()=>c.track({role:'cam',id:'alt'}))});await x.evaluate(()=>{window.n=0;Leitung.altEnde('482913',()=>n++)});await nap(4600);
  ok(await x.evaluate(()=>n)===1&&await y.evaluate(()=>H.length>0&&H.every(p=>JSON.stringify(p)==='{"k":"bye"}')),'altes Kamera-Handy ist noch offen: Es bekommt nur das Ende gesagt');await X.close();await Y.close()}
ok(!err.length,'keine Fehler '+err.slice(0,3));await b.close();console.log(f?f+' Fehler':'alles ok');process.exit(f?1:0)})().catch(e=>{console.log('  FEHLER Abbruch '+e.message.slice(0,500));process.exit(1)});
