// Die Karte „Neues Level“ wartet auf Wiederholung und Jubel. Aufruf: node -r ./test/ohne-internet.js test/level-warten.js http://localhost:8099/ [Bildordner]
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U=process.argv[2],O=process.argv[3];
const netz=require('./online-nachbildung.js')();
(async()=>{const b=await chromium.launch(),errs=[];
const auf=async(name,vp)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'});await netz.anschliessen(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));if(!localStorage.getItem('180.settings'))localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
  await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(n=>{$('eName').value=n;ACT.esave();closeModal()},name);await p.waitForFunction(()=>me()&&window.Online&&window.Nah);return p};
// Künstliche Kamera: gemalte Scheibe als Videobild, Eckpunkte wie nach dem Einrichten
const kamera=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d'),mal=()=>{x.fillStyle='#777';x.fillRect(0,0,1920,1080);for(const[r,f]of[[226,'#111'],[170,'#d3262f'],[162,'#efe3c2'],[107,'#17885a'],[99,'#efe3c2'],[16,'#17885a'],[6,'#d3262f']]){x.fillStyle=f;x.beginPath();x.arc(960,540,r*2,0,7);x.fill()}
    for(const d of window.__darts||[]){x.fillStyle='#00f';x.beginPath();x.arc(960+d[0]*2,540-d[1]*2,8,0,7);x.fill()}};mal();setInterval(mal,60);
  // Warten, bis der Pfeil wirklich im Kamerabild zu sehen ist. Eine feste Zeit reicht auf einem ausgelasteten Rechner nicht
  window.imBild=async(a,b)=>{const q=document.createElement('canvas');q.width=q.height=1;const g=q.getContext('2d',{willReadFrequently:true});for(const t=Date.now();Date.now()-t<8000;){g.drawImage(video,960+a*2,540-b*2,1,1,0,0,1,1);const d=g.getImageData(0,0,1,1).data;if(d[2]>170&&d[0]<90)return;await new Promise(r=>setTimeout(r,30))}};
  window.__jubel=[];new MutationObserver(()=>{const e=document.getElementById('cheer'),t=e?.textContent;if(t&&__jubel.at(-1)!==t)__jubel.push(t)}).observe(document.body,{childList:true,subtree:true,characterData:true});
  // Zeiten in der Seite nehmen: Der Testrechner sieht den Jubel unter Last erst Sekunden später
  window.__zeit={};{let da=false;new MutationObserver(()=>{const n=!!document.getElementById('nah');if(da&&!n){__zeit.weg=performance.now();__zeit.jubel=0}da=n;if(!__zeit.jubel&&document.getElementById('cheer'))__zeit.jubel=performance.now()}).observe(document.body,{childList:true,subtree:true})}
  video.srcObject=c.captureStream(20);await video.play();work.width=960;work.height=540;Cam.stream=video.srcObject;Cam.pts=Vision.ref.map(([a,b])=>[480+a,270-b])});
// Zwischen zwei Pfeilen liegen mindestens 150 ms, sonst gehört ein Foto zu keinem Pfeil mehr. Echte Pfeile brauchen länger
const wurf=(p,n,m,dx=0)=>p.evaluate(async([n,m,dx])=>{const O=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],a=O.indexOf(n)*Math.PI/10,r=m===3?103:m===2?166:136,x=r*Math.sin(a)+dx,y=r*Math.cos(a);await new Promise(r=>setTimeout(r,150));(window.__darts=window.__darts||[]).push([x,y]);await imBild(x,y);throwDart({n,m,x,y},'cam')},[n,m,dx]);

const lauf=async(vp,jubel,frueh)=>{const p=await auf('Lena',vp);await kamera(p);const W=vp.width+(jubel?' mit Jubel':' ohne Jubel');
  await p.evaluate(j=>{SET.cheer=j;let v=0;while(lvl(v+1).l<3)v++;me().xp=v;startGame('x01',{start:501,out:2,legs:1},[{kind:'p',pid:me().id,name:'Lena'},{kind:'g',name:'Tom'}]);G.ps[0].rem=121;updPlay();
    window.L={frei:0,zu:0,nah:0,cheer:0,karte:0};let v0=performance.now();const f=()=>{const t=performance.now(),d=t-v0,k=document.querySelector('#lvKarte:not(.zu)'),a=document.getElementById('nah'),c=document.getElementById('cheer');v0=t;if(a)L.nah+=d;if(c)L.cheer+=d;if(k){L.karte++;if(a||c)L.zu+=d;else L.frei+=d}requestAnimationFrame(f)};f()},jubel);
  await wurf(p,20,3);await wurf(p,11,3);await wurf(p,14,2);await p.waitForTimeout(frueh);await p.evaluate(()=>{if(G.over===null||view!=='summary')next()});await p.waitForFunction(()=>view==='summary');
  await p.waitForFunction(()=>L.karte>0,null,{timeout:25000}).catch(()=>0);if(O){await p.waitForTimeout(2200);await p.screenshot({path:`${O}/level-${vp.width}-${jubel?1:0}.png`})}
  await p.waitForFunction(()=>L.karte>0&&!document.getElementById('lvKarte'),null,{timeout:9000}).catch(()=>0);const m=await p.evaluate(()=>Object.fromEntries(Object.entries(L).map(([k,v])=>[k,Math.round(v)])));
  ok(m.nah>500&&(!jubel||m.cheer>500),W+': Wiederholung'+(jubel?' und Jubel':'')+' liefen wirklich '+JSON.stringify(m));ok(m.zu===0,W+': die Karte liegt nie darunter, '+m.zu+' ms');ok(m.frei>=4500,W+': die Karte ist ganz zu sehen, '+m.frei+' ms');await p.context().close()};
await Promise.all([lauf({width:393,height:852},true,900),lauf({width:1180,height:820},false,900)]);
{const p=await auf('Lena',{width:393,height:852});await p.evaluate(()=>{SET.cheer=false;let v=0;while(lvl(v+1).l<3)v++;me().xp=v;startGame('x01',{start:101,out:1,legs:1},[{kind:'p',pid:me().id,name:'Lena'},{kind:'g',name:'Tom'}]);G.ps[0].rem=20;updPlay();throwDart({n:20,m:1},'tap');next();
  // Gemessen wird in der Seite, wann die Karte wirklich kommt. Steht der volle Testrechner still (Bildabstand über 100 ms), zählt das nicht als Warten der App. Nach unten gilt die wirklich vergangene Zeit, denn die App wartet nach der echten Uhr
  const T0=performance.now();let v0=T0,still=0;window.LK=-1;const f=t=>{if(t-v0>100)still+=t-v0-16;v0=Math.max(v0,t);if(document.getElementById('lvKarte')){LK=Math.round(performance.now()-T0-still);window.STILL=Math.round(still);return}requestAnimationFrame(f)};requestAnimationFrame(f)});
  await p.waitForFunction(()=>LK>=0,null,{timeout:20000}).catch(()=>0);const[t,still]=await p.evaluate(()=>[LK,window.STILL]);ok(t+still>=600&&t<2500,'ohne Kamera und Jubel kommt sie gleich: '+t+' ms, dazu Stillstand des Rechners '+still+' ms');
  await p.evaluate(()=>document.querySelector('#nav button,#nav [data-act]').click());await p.waitForFunction(()=>view!=='summary',null,{timeout:4000}).catch(()=>0);await p.waitForTimeout(500);ok(await p.evaluate(()=>view!=='summary'&&!document.getElementById('lvKarte')),'wer weggeht, nimmt sie nicht mit');await p.context().close()}
ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));await b.close();console.log(fails?fails+' Fehler':'Alles in Ordnung');process.exit(fails?1:0)})();
