// Bilanz gegen Freunde: zählt nur Spiele zu zweit gegen Menschen, je Spiel einmal, holt den alten Verlauf einmalig, Schnitt und Doppelquote nachgerechnet, Zeile, Liste und Fenster passen auf kleine Geräte.
// Aufruf: node -r ./test/ohne-internet.js test/bilanz.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];let f=0,n=0;const err=[],ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
(async()=>{const b=await chromium.launch();
const neu=async(w=390,h=844)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(30000);
  p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/^(Bilanz|Abend|Ergebnis|Profil) /.test(m.text()))err.push(m.text())});
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pad:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}));
    addEventListener('DOMContentLoaded',()=>{const A=[[20,3],[20,3],[20,3]],D=[[20,1],[20,1],[20,1]],F=[[20,3],[11,3],[14,2]];window.zug=l=>{for(const[n,m]of l)throwDart({n,m},'tap');next()};
      window.ich=()=>({kind:'p',pid:me().id,name:me().name});window.gast=n=>({kind:'g',name:n});
      // Wer vorn steht, gewinnt: 301 mit 180 und 121, der andere wirft einmal 60
      window.spiel=(a,b,mehr=[])=>{startGame('x01',{start:301,out:2,legs:1},[a,b,...mehr]);G.t0=(window.uhr=(window.uhr||Date.now())+1000);zug(A);zug(D);for(const _ of mehr)zug(D);zug(F)}})});
  await p.goto(U);await p.fill('#eName','Lena');await p.evaluate(()=>ACT.esave());await p.waitForFunction(()=>me()?.name==='Lena');return p};
const text=(p,s)=>p.evaluate(s=>document.querySelector(s)?.innerText.replace(/\s+/g,' ').trim()??null,s),stand=(p,n)=>p.evaluate(n=>{const b=Bilanz.gegen(me(),n);return b&&[b.w,b.l,b.z]},n);
const p=await neu();
console.log('Alter Verlauf');
await p.evaluate(()=>{const t=Date.now(),h=(k,vs,res,mode='x01')=>({t:t-k*864e5,mode,label:'501',res,avg:50,vs});me().hist=[h(1,'Kim','Sieg'),h(2,'kim ','Niederlage'),h(3,'Kim','Sieg','cricket'),h(4,BOTS[3].n,'Sieg'),h(5,'Kim, Ali','Sieg'),h(6,null,'12 Treffer','atc'),h(7,'Ali','Niederlage')];saveP();go('profile');ACT.proftab({dataset:{v:'hist'}})});
ok((await stand(p,'Kim')).join()==='2,1,0','drei alte Spiele gegen Kim übernommen, Groß und Klein egal');ok((await stand(p,'Ali')).join()==='0,1,0','Runde zu dritt zählt nicht mit');
ok(await p.evaluate(()=>Bilanz.alle(me()).length)===2,'Bots und Training stehen nicht in der Liste');
ok(/Kim 3 Spiele zu zweit 2 : 1/.test(await text(p,'.bi-l')),'Liste im Verlauf: '+await text(p,'.bi-l'));
console.log('Spielen');
await p.evaluate(()=>spiel(ich(),gast('Kim')));await p.waitForFunction(()=>view==='summary');
ok((await stand(p,'Kim')).join()==='3,1,1','neues Spiel zählt genau einmal, nicht noch einmal aus dem Verlauf');ok(await text(p,'.bi-z')==='Bilanz gegen Kim Du führst 3 zu 1','Zeile im Ergebnis: '+await text(p,'.bi-z'));
if(O)await p.screenshot({path:O+'/ergebnis.png'});
await p.evaluate(()=>spiel(gast('KIM'),ich()));await p.waitForFunction(()=>view==='summary'&&/3 zu 2/.test(document.querySelector('.bi-z')?.innerText||''));ok(true,'Niederlage zählt für Kim, andere Schreibweise bleibt derselbe Freund');
// Ich: 301 mit 6 und 60 mit 3 Pfeilen = 120,3. Kim: gespiegelt gleich. Doppel: je 1 von 1
let r=await p.evaluate(()=>{const b=Bilanz.gegen(me(),'Kim');return[b.i,b.g,b.z]});ok(JSON.stringify(r)==='[[361,9,1,1],[361,9,1,1],2]','Punkte, Pfeile und Doppel stimmen mit der Rechnung von Hand '+JSON.stringify(r));
await p.evaluate(()=>{spiel(gast('Kim'),ich())});await p.waitForFunction(()=>view==='summary'&&/unentschieden/.test(document.querySelector('.bi-z')?.innerText||''));ok(await text(p,'.bi-z')==='Bilanz gegen Kim 3 zu 3, unentschieden','Gleichstand');
await p.evaluate(()=>spiel(gast('Kim'),ich()));await p.waitForFunction(()=>view==='summary'&&/führt/.test(document.querySelector('.bi-z')?.innerText||''));ok(await text(p,'.bi-z')==='Bilanz gegen Kim Kim führt 4 zu 3','Kim führt, die höhere Zahl steht vorn');
await p.tap('.bi-z');await p.waitForSelector('#modal .bi-k');const m=await text(p,'#modal');ok(/3 : 4/.test(m)&&/Schnitt/.test(m)&&/Doppelquote/.test(m)&&/aus 4 Spielen/.test(m)&&/Die letzten 5 Spiele/.test(m)&&/Kim gewinnt/.test(m)&&/Du gewinnst/.test(m),'Fenster: '+m);
if(O)await p.screenshot({path:O+'/fenster.png'});await p.evaluate(()=>closeModal());
console.log('Zählt nicht');
const vor=await p.evaluate(()=>JSON.stringify(Bilanz.alle(me()).map(b=>[b.n,b.s.length])));
for(const[t,c]of[['zu dritt',()=>spiel(ich(),gast('Kim'),[gast('Ali')])],['gegen Bot',()=>spiel(ich(),{kind:'bot',bot:1,name:'Uwe'})],['gleicher Name',()=>spiel(ich(),gast('Lena'))]]){await p.evaluate(c);await p.waitForFunction(()=>view==='summary');ok(!await p.$('.bi-z')&&await p.evaluate(()=>JSON.stringify(Bilanz.alle(me()).map(b=>[b.n,b.s.length])))===vor,t)}
r=await p.evaluate(()=>{const g={mode:'x01',over:0,o:{legs:3},ps:[{kind:'p',name:'Lena',legs:1},{kind:'net',name:'Kim',legs:0}],log:[{p:0,m:1},{p:1,m:1}],online:{out:['x']}},a=Bilanz.zaehlt(g);g.ps[0].legs=3;const b=Bilanz.zaehlt(g);g.log.pop();return[a,b,Bilanz.zaehlt(g)]});ok(r.join()==='false,true,false','online: aufgegeben zählt nicht, zu Ende gespielt schon, ohne einen Treffer des Gegners nicht');
console.log('Speicher');
await p.reload();await p.waitForFunction(()=>window.Bilanz&&me());ok((await stand(p,'Kim')).join()==='3,4,4','nach dem Neuladen alles da, der alte Verlauf kommt nicht doppelt');
await p.evaluate(()=>{localStorage.setItem('180.bilanz','{"v":1,"p":{"x":{"s":[null,{"t":"a"},{"t":1,"n":"<img src=x onerror=alert(1)>"}]},"y":3}}')});await p.reload();await p.waitForFunction(()=>window.Bilanz&&me());ok(await p.evaluate(()=>{Bilanz.alle(me());return true}),'kaputter Speicher stört nicht');
r=await p.evaluate(()=>{spiel(ich(),gast('<b>Bo</b> & Co'));return new Promise(r=>setTimeout(()=>{go('summary');r([!!document.querySelector('.bi-z b b'),document.querySelector('.bi-z').innerText])},300))});ok(!r[0]&&r[1].includes('<b>Bo</b> & Co'),'Name mit Sonderzeichen bleibt Text');
console.log('Zwei Profile an einem Gerät');
r=await p.evaluate(()=>{const q=newProfile('Max',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});P.push(q);saveP();spiel({kind:'p',pid:q.id,name:'Max'},ich());return[Bilanz.gegen(q,'Lena'),Bilanz.gegen(me(),'Max')].map(b=>b.w+':'+b.l)});ok(r.join()==='1:0,0:1','beide Seiten bekommen das Spiel '+r);
console.log('Namen');
{const q=await neu();r=await q.evaluate(()=>{const p=me(),t=Date.now(),B=n=>BOTS[n].namen;window.B=B;const alt=p.hist;P.push(Object.assign(newProfile(B(3)[1],{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'})));
   p.hist=[B(2)[0],B(3)[1],B(4)[2],B(5)[0]].map((vs,i)=>({t:t-(i+1)*1e6,mode:'x01',label:'501',res:'Sieg',avg:50,vs}));store.set('botNamen',{5:[B(5)[0]]});saveP();const z=()=>[2,3,4,5].map(l=>Bilanz.gegen(p,B(l)[{2:0,3:1,4:2,5:0}[l]])?.w||0);const a=z();spiel(ich(),gast(B(2)[0]));spiel(ich(),gast(B(5)[0]));return[a.join(),z().join()]});
 ok(r[0]==='0,1,0,0','heißt wie ein Bot: nur wer ein Profil hat, zählt sofort '+r[0]);ok(r[1]==='2,1,0,1','nach dem ersten Spiel mit dem Menschen zählen seine alten mit, außer ein Bot hieß kürzlich so '+r[1]);
 r=await q.evaluate(()=>{const m=newProfile('Moritz',{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'});P.push(m);const s=()=>spiel({kind:'p',pid:me().id,name:me().name},{kind:'p',pid:m.id,name:m.name});s();m.name='Mo';saveP();s();const a=Bilanz.gegen(me(),'Mo'),b=Bilanz.gegen(me(),'Moritz');me().name='Leni';const c=Bilanz.alle(m).map(x=>x.n+x.s.length);const id=me().id;window.confirm=()=>true;ACT.delprof();const weg=!!JSON.parse(localStorage.getItem('180.bilanz')).p[id];active=m.id;return[a.w,b,c.join(),weg,Bilanz.alle(m).map(x=>x.n+x.s.length).join()]});
 ok(r[0]===2&&r[1]===null&&r[2]==='Leni2','umbenannt: eine Bilanz unter dem neuen Namen, auf beiden Seiten '+JSON.stringify(r));ok(r[3]===false,'gelöschter Spieler nimmt seine Bilanz mit');ok(r[4]==='Leni2','bei den anderen bleibt er unter seinem letzten Namen eine Person '+r[4]);await q.context().close()}
console.log('Kleine und große Geräte');
for(const[w,h]of[[320,568],[390,844],[844,390],[1180,820]]){const q=await neu(w,h);await q.evaluate(()=>{spiel(ich(),gast('Maximiliane Wolkenstein'));});await q.waitForFunction(()=>view==='summary'&&document.querySelector('.bi-z'));await q.evaluate(()=>{spiel(ich(),gast('Maximiliane Wolkenstein'))});await q.waitForFunction(()=>/2 zu 0/.test(document.querySelector('.bi-z')?.innerText||''));await q.waitForTimeout(500);
  const pruef=s=>q.evaluate(s=>{const raus=[...document.querySelectorAll(s)].filter(e=>e.scrollWidth>e.clientWidth+1).length,B=document.querySelector('.bi-z')?.getBoundingClientRect();return[raus,document.documentElement.scrollWidth<=innerWidth,B?B.height>=44:true]},s);
  let z=await pruef('.bi-z,.bi-z *');if(O)await q.screenshot({path:`${O}/erg-${w}.png`});await q.evaluate(()=>document.querySelector('.bi-z').click());await q.waitForTimeout(200);const y=await pruef('#modal .bi-k,#modal .bi-k *:not(svg *),#modal .bi-t td,#modal .li');if(O)await q.screenshot({path:`${O}/fen-${w}.png`});
  await q.evaluate(()=>{closeModal();go('profile');ACT.proftab({dataset:{v:'hist'}})});await q.waitForTimeout(200);const x=await pruef('.bi-l .li,.bi-l .li *:not(svg *)');if(O){await q.evaluate(()=>document.querySelector('.bi-l').scrollIntoView({block:'center'}));await q.screenshot({path:`${O}/liste-${w}.png`})}
  ok([z,y,x].every(a=>!a[0]&&a[1]&&a[2]),`${w}x${h}: nichts abgeschnitten, nichts ragt hinaus ${JSON.stringify([z,y,x])}`);await q.context().close()}
ok(!err.length,'keine Seitenfehler '+[...new Set(err)].slice(0,4).join(' | '));
await b.close();console.log(f?`${f} von ${n} Prüfungen fehlgeschlagen`:`Alle ${n} Prüfungen bestanden`);process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
