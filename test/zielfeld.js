// Zielfeld: Auf der Scheibe bleibt nur das nächste Feld zum Finish hell, passend zum Finish-Weg in der Leiste.
// Aufruf: python3 -m http.server 8107 &  dann  node -r ./test/ohne-internet.js test/zielfeld.js http://localhost:8107/   (BILD=Ordner legt Bilder ab)
const{chromium}=require('playwright');const U=process.argv[2]||'http://localhost:8107/',B=process.env.BILD;let f=0,n=0;const ok=(c,t)=>{n++;console.log((c?'  ok   ':'  FEHLER ')+t);if(!c)f++};
const err=[];
(async()=>{const b=await chromium.launch();
const neu=async(w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,...o});await c.addInitScript(()=>{localStorage.setItem('180.tips','{"home":1,"game":1,"play":1,"shop":1,"train":1,"pad":1}');localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,cheer:false,intro:false}))});
  const p=await c.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>err.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&err.push(m.text()));p.on('dialog',d=>d.accept());await p.goto(U);await p.fill('#eName','Lena');await p.click('[data-act=esave]');await p.waitForFunction(()=>!!me()&&!!window.Weg);return p};
const spiel=(p,rem,o={},gegner)=>p.evaluate(([rem,o,g])=>{startGame('x01',{start:501,out:2,legs:3,...o},[{kind:'p',pid:me().id,name:'Lena'},...(g||['Tom']).map(x=>typeof x==='number'?botPart(x):{kind:'g',name:x})]);G.ps[0].rem=rem;G.ps[0].drin=true;updPlay()},[rem,o,gegner]);
const wirf=(p,...l)=>p.evaluate(l=>{for(const[n,m]of l)throwDart({n,m},'tap')},l);
// Welches Feld ist ausgespart? An echten Punkten der Scheibe gemessen, nicht am Zustand
const hell=p=>p.evaluate(()=>{const z=document.querySelectorAll('#board .zielfeld');if(!z.length)return'';if(z.length>1)return'doppelt';const a=z[0].querySelector('.aus'),s=$('board'),q=[];
  const pt=(r,w)=>{const t=s.createSVGPoint();t.x=r*Math.sin(w);t.y=-r*Math.cos(w);return a.isPointInFill(t)};
  if(!pt(2,0))q.push('Bull');if(!pt(11,.3))q.push('25');ORDER.forEach((n,i)=>{const w=i*18*Math.PI/180+.04;if(!pt(103,w))q.push('T'+n);if(!pt(166,w))q.push('D'+n);if(!pt(60,w))q.push('i'+n);if(!pt(135,w))q.push('a'+n)});return q.join()+(z[0].classList.contains('sieg')?' gelb':'')});
const leiste=p=>p.evaluate(()=>document.querySelector('#hint.fin .wf.jetzt')?.innerText.trim()||'');
const foto=async(p,k)=>{if(B){await p.waitForTimeout(600);await p.screenshot({path:`${B}/${k}.png`})}};

console.log('Weg zum Finish');
{const p=await neu(390,844);await spiel(p,96);ok(await hell(p)==='T20'&&await leiste(p)==='T20','96: T20 hell, weiß, gleich wie die Leiste: '+await hell(p));await foto(p,'ziel96');
await wirf(p,[20,3]);ok(await hell(p)==='D18 gelb','nach T20: D18 gelb: '+await hell(p));
await p.tap('#bUndo');ok(await hell(p)==='T20','Rückgängig: wieder T20');
await wirf(p,[20,1]);ok(await hell(p)===await leiste(p)&&await hell(p)!=='','einfache 20 (76): '+await hell(p));
await p.tap('#turn button');ok(await hell(p)==='','Pfeil wird korrigiert: Scheibe normal');await wirf(p,[20,3]);ok(await hell(p)==='D18 gelb','nach der Korrektur auf T20: D18');
// Tippen geht überall, auch auf dem hellen und dem gedämpften Feld
const tipp=async(r,i)=>{const q=await p.evaluate(([r,i])=>{const s=$('board').getBoundingClientRect(),w=i*18*Math.PI/180;return[s.left+(226+r*Math.sin(w))/452*s.width,s.top+(226-r*Math.cos(w))/452*s.height]},[r,i]);await p.touchscreen.tap(...q);await p.waitForTimeout(80)};
await tipp(135,10);ok(await p.evaluate(()=>G.turn.length===2&&G.turn[1].n===3&&G.turn[1].m===1),'Tippen auf ein gedämpftes Feld zählt');ok(await p.evaluate(()=>{const z=document.querySelector('#board .zielfeld'),m=document.querySelector('.marks');return z?!!(z.compareDocumentPosition(m)&4):true}),'Pfeilpunkte liegen über der Abdunklung');
await p.tap('#bUndo');await tipp(166,2-1+1);ok(await p.evaluate(()=>judge().win),'Tippen auf das helle D18 checkt');ok(await hell(p)==='','gewonnen: Scheibe normal');
await p.tap('#bNext');await p.waitForTimeout(100);ok(await hell(p)==='','nächster Spieler mit 501: Scheibe normal');
await spiel(p,60);await wirf(p,[20,3]);ok(await hell(p)==='','überworfen: Scheibe normal');
for(const r of [169,501,1,200]){await spiel(p,r);ok(await hell(p)==='',`Rest ${r}: kein Finish, Scheibe normal`)}
await spiel(p,170);ok(await hell(p)==='T20','170: T20');await wirf(p,[20,3],[20,3]);ok(await hell(p)==='Bull gelb','Rest 50, letzter Pfeil: Bull gelb: '+await hell(p));await foto(p,'zielbull');
await spiel(p,96);await wirf(p,[1,1],[1,1]);ok(await hell(p)==='','ein Pfeil, Rest 94: normal');
let falsch=[];for(const out of[1,2,3])for(let r=2;r<=180;r++){await spiel(p,r,{out});const x=await p.evaluate(()=>{const w=Weg.jetzt();return{z:!!document.querySelector('#board .zielfeld'),f:!!finish(judge().rem,3,G.o.out)&&judge().rem<=(G.o.out===2?170:180),d:w?.ziel?lab(w.ziel):'',l:document.querySelector('#hint.fin .wf.jetzt')?.innerText.trim()||''}});if(x.z!==x.f||x.d!==x.l)falsch.push([out,r,x])}
ok(!falsch.length,'Single, Double und Master Out, Rest 2 bis 180: immer wie die Leiste '+JSON.stringify(falsch.slice(0,3)));
await spiel(p,25,{out:1});ok(await hell(p)==='25 gelb','Single Out 25: nur der Ring ums Bull: '+await hell(p));
await spiel(p,20,{out:1});ok(await hell(p)==='i20,a20 gelb','Single Out 20: beide einfachen Flächen: '+await hell(p));await foto(p,'zielsingle');
await spiel(p,57,{out:3});ok(/^T19 gelb/.test(await hell(p)),'Master Out 57: T19 gelb: '+await hell(p));
await spiel(p,40,{in:2});await p.evaluate(()=>{G.ps[0].drin=false;updPlay()});ok(await hell(p)===''||await p.evaluate(()=>!judge().zu),'Double In noch nicht getroffen: normal');
await p.evaluate(()=>{startGame('cricket',{rounds:20},[{kind:'g',name:'A'},{kind:'g',name:'B'}])});ok(await hell(p)==='','Cricket: normal');
await spiel(p,96);await p.evaluate(()=>{go('home');go('game')});ok(await hell(p)==='T20','Spielansicht neu geöffnet: noch da');
await p.tap('#padTog');await p.tap('#padTog');ok(await hell(p)==='T20','über das Zahlenfeld und zurück: noch da');await p.context().close()}

console.log('Bot, Gegner online, Kamera');
{const p=await neu(390,844);await p.evaluate(()=>{botTick=()=>{}});await spiel(p,501,{},[5]);await p.evaluate(()=>{G.ps[1].rem=96;G.cur=1;updPlay()});ok(await leiste(p)!==''&&await hell(p)==='','Bot am Wurf: Leiste zeigt den Weg, Scheibe bleibt normal');
await spiel(p,96);await p.evaluate(()=>{window.__d=OnBild.dran;OnBild.dran=()=>false;G.online={seats:['a','b']};updPlay()});ok(await hell(p)==='','Gegner online am Wurf: normal');await p.evaluate(()=>{OnBild.dran=()=>true;updPlay()});ok(await hell(p)==='T20','selbst online am Wurf: hell');await p.evaluate(()=>{OnBild.dran=__d;G.online=undefined});
// Kamera: Punkte bleiben oben, die Wiederholung liegt über der Scheibe
await spiel(p,220);await p.evaluate(()=>{const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');x.fillStyle='#543';x.fillRect(0,0,960,540);const d=c.toDataURL('image/jpeg',.6),q=Vision.ref.map(([a,b])=>[+(.5+a/600).toFixed(3),+(.5-b/600).toFixed(3)]);window.__bild={d,q};
  Cam.on=true;SET.mini=true;throwDart({n:20,m:3,x:2,y:103},'cam');throwDart({n:1,m:1,x:40,y:125},'cam')});ok(await hell(p)==='','Rest 159, ein Pfeil: kein Finish');
await spiel(p,156);await p.evaluate(()=>{Cam.on=true;throwDart({n:20,m:3,x:2,y:103},'cam');updPlay()});ok(await hell(p)==='T20'&&await p.evaluate(()=>{const c=document.querySelector('.marks circle'),r=c.getBoundingClientRect();return c.parentNode===document.querySelector('#board .zielfeld').nextElementSibling&&r.width>5}),'Kamerapfeil auf dem Ziel bleibt sichtbar');await foto(p,'zielkamera');
const z=await p.evaluate(async()=>{const e=document.createElement('div');e.id='nah';document.body.append(e);const r=$('board').getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height*.27),a=o===e||e.contains(o);e.remove();return a});ok(z,'Wiederholung liegt über dem Zielfeld');await p.context().close()}

console.log('Scheiben-Designs, Bewegung');
{const p=await neu(390,844);for(const id of await p.evaluate(()=>ITEMS.filter(i=>i.t==='board').map(i=>i.id))){await p.evaluate(id=>{me().own.push(id);me().eq.board=id},id);await spiel(p,96);const a=await hell(p);await wirf(p,[20,3]);ok(a==='T20'&&await hell(p)==='D18 gelb',id);await foto(p,'design-'+id)}await p.context().close();
const q=await neu(390,844);await spiel(q,96);ok(await hell(q)==='T20'&&await q.evaluate(()=>document.getAnimations().filter(a=>a.effect?.target?.closest?.('#board .zielfeld')).length===0),'das Feld wechselt still, auch ohne „weniger Bewegung“');await q.context().close()}

console.log('Größen');
for(const[w,h]of[[320,568],[390,844],[844,390],[768,1024],[1180,820]]){const p=await neu(w,h);await spiel(p,501);const r=()=>p.evaluate(()=>{const s=$('board').getBoundingClientRect();return[s.x,s.width,s.height].map(Math.round).join()});await spiel(p,96);const a=await r();await p.evaluate(()=>document.querySelector('#board .zielfeld').remove());const c=await r();await p.evaluate(()=>updPlay());ok(a===c&&await hell(p)==='T20',`${w}x${h}: hell, Scheibe bleibt gleich groß`);await foto(p,`ziel-${w}`);await p.context().close()}
ok(!err.length,'keine Fehler auf der Seite '+err.slice(0,2).join(' | '));
await b.close();console.log(f?`${f} von ${n} FEHLER`:`alles ok (${n})`);process.exit(f?1:0)})().catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
