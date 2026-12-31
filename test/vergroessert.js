// Mit zwei Fingern vergrößert (visualViewport): Wiederholung, Jubel, große Zahl, Konfetti und Leg-Balken sind trotzdem ganz im Bild (js/vergroessert.js).
// Aufruf: node test/vergroessert.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');let g=0,f=0;const ok=(c,t,x)=>{c?g++:f++;console.log((c?'  ok   ':'  FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)))},U=process.argv[2]||'http://localhost:8099/',O=process.argv[3];
(async()=>{const b=await chromium.launch(),err=[];
for(const[w,h]of[[390,844],[1180,820]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>err.push(e.message));const cdp=await c.newCDPSession(p);
 await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1,pfeil:1,zahlen:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false,intro:false}))});
 await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(()=>{$('eName').value='Lena';ACT.esave();closeModal()});await p.waitForFunction(()=>me()&&window.Nah&&window.LegBild);p.setDefaultTimeout(6000);   // Laden darf dauern, danach soll es zügig gehen
 
 await p.evaluate(()=>startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Lena'},{kind:'g',name:'Tom'}]));await p.locator('.pc-skip').click({timeout:1500}).catch(()=>0);await p.waitForTimeout(300);
 await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d');x.fillStyle='#d3262f';x.fillRect(0,0,600,600);
  window.__cam=(n,m)=>{const[x,y]=aimPoint({n,m});throwDart({n,m,x,y},'cam');Nah.neu({d:c.toDataURL('image/jpeg',.8),q:Vision.ref.map(([a,b])=>[.5+a/580,.5-b/580])})};
  window.__fix=(i,n,m)=>{sel=i;const[x,y]=aimPoint({n,m});throwDart({n,m,x,y},'tap')};
  // Deckt die Ebene genau das ab, was man gerade sieht? Abstand der Kanten in Bildpunkten, 0 ist richtig
  window.__lage=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),v=visualViewport;return{links:Math.round(r.left-v.offsetLeft),oben:Math.round(r.top-v.offsetTop),breit:+(r.width/v.width).toFixed(2),hoch:+(r.height/v.height).toFixed(2),scale:+v.scale.toFixed(2)}};
  window.__voll=q=>!!q&&q.scale>1.9&&Math.abs(q.links)<2&&Math.abs(q.oben)<2&&Math.abs(q.breit-1)<.02&&Math.abs(q.hoch-1)<.02});
 // Heranziehen auf die Stelle, an der die Scheibe liegt
 // Vergrößern wie mit zwei Fingern: Der Punkt x, y bleibt stehen, dadurch liegt der sichtbare Teil weiter rechts unten
 const zoom=async(s,x=0,y=0)=>{if(s===1)await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});else await cdp.send('Input.synthesizePinchGesture',{x,y,scaleFactor:s,relativeSpeed:1600});await p.waitForTimeout(250)};
 const da=s=>p.waitForSelector(s,{timeout:4000,state:'attached'}).then(()=>true,()=>false),lage=s=>p.evaluate(s=>[__lage(s),__voll(__lage(s))],s);const n=`${w}x${h} `;
 await p.evaluate(()=>{__cam(20,1);__cam(20,1);__cam(20,1)});await p.waitForTimeout(250);await zoom(2,Math.round(w*.7),Math.round(h*.45));const v=await p.evaluate(()=>[visualViewport.scale,visualViewport.offsetLeft,visualViewport.offsetTop].map(Math.round));ok(v[0]===2&&v[1]>0&&v[2]>0,n+'herangezogen und verschoben',v);
 await p.evaluate(()=>{__fix(0,20,3)});ok(await da('#nah'),n+'auf 100 korrigiert: Wiederholung kommt');let r=await lage('#nah');ok(r[1],n+'Wiederholung füllt das Bild',r[0]);if(O){await p.waitForTimeout(900);await p.screenshot({path:`${O}/vg-nah-${w}.png`})}
 await zoom(1.3,20,20);r=await lage('#nah');ok(r[1],n+'auch wenn man dabei weiter vergrößert',r[0]);
 await p.evaluate(()=>Nah.aus());await p.evaluate(()=>{jubelAus();__fix(1,20,3)});await da('#nah');await p.waitForTimeout(400);await p.evaluate(()=>{Nah.aus();jubelAus();__fix(2,20,3)});await da('#nah');await p.waitForTimeout(400);await p.evaluate(()=>document.getElementById('nah').click());ok(await da('#cheer'),n+'180: Jubel nach der Wiederholung');await p.waitForFunction(()=>__voll(__lage('#cheer')),null,{timeout:3000}).catch(()=>0);if(O)await p.screenshot({path:`${O}/vg-jubel-${w}.png`});r=await lage('#cheer');ok(r[1],n+'Jubel füllt das Bild',r[0]);
 r=await lage('#fx');ok(r[1],n+'Konfetti auch',r[0]);await p.evaluate(()=>{jubelAus();flash('140')});r=await lage('.flash');ok(r[1],n+'große Zahl auch',r[0]);
 // Der Balken ist nicht bildhoch: Er muss mitten im sichtbaren Teil liegen
 await p.evaluate(()=>{next();G.turn=[];G.cur=0;G.ps[0].rem=40;HIST=[];SET.cheer=false;SET.nah=false;updPlay();__cam(20,2)});ok(await da('#legBild'),n+'Leg gewonnen: Balken kommt');await p.waitForTimeout(300);r=await p.evaluate(()=>{const e=document.getElementById('legBild').getBoundingClientRect(),v=visualViewport;return[Math.abs(e.left-v.offsetLeft)<2&&Math.abs(e.width/v.width-1)<.02,Math.abs(e.top+e.height/2-v.offsetTop-v.height/2)<3]});ok(r[0]&&r[1],n+'Balken mitten im Bild',r);
 await zoom(1);await p.waitForTimeout(200);r=await p.evaluate(()=>{const e=document.getElementById('legBild')||$('fx');return[e.style.translate,e.style.scale]});ok(!r[0]&&!r[1],n+'wieder klein: alles wie vorher',r);await c.close()}
ok(!err.length,'keine Fehler auf der Seite',err);await b.close();console.log(`${g} gut, ${f} schlecht`);process.exit(f?1:0)})().catch(e=>{console.error(e);process.exit(2)});
