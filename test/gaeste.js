// Gäste: jeder sieht anders aus, dieselbe Person immer gleich, nie wie ein mitspielendes Profil oder ein Bot.
// Aufruf: node -r ./test/ohne-internet.js test/gaeste.js http://localhost:8109/ [bild-ordner]
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8109/',O=process.argv[3];let f=0,n=0;const ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++},err=[];
(async()=>{const b=await chromium.launch();
const neu=async(w=390,h=844)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true});await c.addInitScript(()=>{if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings','{"voice":false,"sfx":false,"mini":false,"cheer":false,"warm":false,"intro":false}');localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pad:1,prof:1}))});
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(U);await p.fill('#eName','Lena');await p.evaluate(()=>ACT.esave());await p.waitForTimeout(300);
  await p.evaluate(()=>{window.setz=(N,mehr=[])=>{SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:me().name},...N.map(name=>({kind:'g',name})),...mehr]};saveP();go('play')};window.zeig=()=>Object.fromEntries(SETUP.parts.filter(q=>q.kind==='g').map(q=>{const g=Gaeste.figur(q);return[q.name,g.av.hair+'/'+g.eq.shirt+'/'+g.av.skin+'/'+g.av.hc]}))});return p};
const p=await neu(),V=['Tom','Anna','Christophorus X','Bartholomäus Yy'];
const teile=o=>Object.values(o).map(x=>x.split('/')),versch=(l,i)=>new Set(l.map(x=>x[i])).size===l.length;
const a=await p.evaluate(N=>(setz(N),zeig()),V);console.log('  '+JSON.stringify(a));
ok(versch(teile(a),0),'vier Gäste: vier Frisuren');
// Gleiche Hemden sind erlaubt: Wichen auch sie aus, sähe bei vier Gästen jeder dritte anders aus als allein (Veras Rechnung)
ok(await p.evaluate(()=>{let g=0;for(let k=0;k<200;k++){const n='Gast '+k*37,t=()=>{const x=Gaeste.figur(SETUP.parts.find(q=>q.name===n));return JSON.stringify([x.eq.shirt,x.av.skin,x.av.hc])};setz([n]);const a=t();setz(['Tom','Anna','Jo',n]);if(a!==t())g++}return g})===0,'Hemd, Haut und Haarfarbe bleiben in jeder Runde gleich');
ok(JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(await p.evaluate(N=>(setz(N),zeig()),[...V].reverse())).sort()),'andere Reihenfolge, gleiche Figuren');
const lena=await p.evaluate(()=>[me().av.hair,me().eq.shirt]);ok(teile(a).every(x=>x[0]!==lena[0]),'keiner sieht aus wie das Profil '+lena);
await p.reload();await p.waitForSelector('#nav');await p.evaluate(()=>{window.setz=N=>{SETUP={...defSetup(),parts:[{kind:'p',pid:me().id,name:me().name},...N.map(name=>({kind:'g',name}))]};go('play')}});
const nach=await p.evaluate(N=>{setz(N);return Object.fromEntries(SETUP.parts.filter(q=>q.kind==='g').map(q=>{const g=Gaeste.figur(q);return[q.name,g.av.hair+'/'+g.eq.shirt+'/'+g.av.skin+'/'+g.av.hc]}))},V);
ok(JSON.stringify(nach)===JSON.stringify(a),'nach dem Neuladen gleich');
{const q=await neu();const z=await q.evaluate(N=>(setz(N),zeig()),V);ok(JSON.stringify(z)===JSON.stringify(a),'auf einem anderen Gerät gleich');
 // Viele Zufallsnamen: nie doppelte Frisur, Bots und Profile mitgezählt
 const r=await q.evaluate(()=>{let schlecht=[],teuer=0,bart=0;for(let k=0;k<300;k++){const m=1+k%7,N=Array.from({length:m},(_,i)=>'Gast '+(k*7+i)*37);setz(N,k%3||m>6?[]:[{kind:'bot',bot:1+k%(BOTS.length-1),name:BOTS[1+k%(BOTS.length-1)].n}]);const L=SETUP.parts.map(q=>q.kind==='g'?Gaeste.figur(q):q.kind==='bot'?{av:BOTS[q.bot].av,eq:{shirt:BOTS[q.bot].sh}}:me()),H=L.filter((x,i)=>SETUP.parts[i].kind==='g');
   const h=H.map(x=>x.av.hair);if(new Set(h).size!==h.length||L.some((x,i)=>SETUP.parts[i].kind!=='g'&&h.includes(x.av.hair)))schlecht.push(k);for(const x of H){if(item(x.eq.shirt).p>700)teuer++;if(x.av.beard!=='ohne')bart++}}return{schlecht:schlecht.length,teuer,bart}});
 ok(!r.schlecht,'300 Runden mit bis zu 7 Gästen: nie dieselbe Frisur '+JSON.stringify(r));ok(!r.teuer&&!r.bart,'keine teuren Hemden, kein Bart');await q.context().close()}
for(const[w,h]of[[390,844],[1180,820]]){const q=await neu(w,h);await q.evaluate(N=>setz(N),V);await q.waitForTimeout(1500);if(O){await q.locator('.sp-was').count();await q.evaluate(()=>{const l=document.querySelector('#app .list');l&&scrollTo(0,l.getBoundingClientRect().top+scrollY-120)});await q.waitForTimeout(500);await q.screenshot({path:`${O}/gast-setup-${w}.png`})}
  const vor=await q.evaluate(()=>zeig());await q.evaluate(()=>ACT.start());await q.waitForTimeout(6000);const im=await q.evaluate(()=>[view,Object.fromEntries(G.ps.filter(x=>x.kind==='g').map(x=>{const g=Gaeste.figur(x);return[x.name,g.av.hair+'/'+g.eq.shirt+'/'+g.av.skin+'/'+g.av.hc]})),new Set([...document.querySelectorAll('#scores .pl :is(img,svg)')].map(e=>e.src||e.outerHTML)).size]);
  ok(im[0]==='game'&&JSON.stringify(vor)===JSON.stringify(im[1]),`${w}: im Spiel dieselben Figuren wie in der Aufstellung`);if(O)await q.screenshot({path:`${O}/gast-spiel-${w}.png`});
  await q.evaluate(()=>{G.over=1;go('summary')});await q.waitForTimeout(500);ok(JSON.stringify(await q.evaluate(()=>{const x=G.ps[1],g=Gaeste.figur(x);return g.av.hair+'/'+g.eq.shirt+'/'+g.av.skin+'/'+g.av.hc}))===JSON.stringify(vor[V[0]]),`${w}: beim Ergebnis auch`);await q.context().close()}
ok(!err.length,'keine Seitenfehler '+err.slice(0,3).join(' | '));console.log(`\n${n-f} ok, ${f} Fehler`);await b.close();process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(1)});
