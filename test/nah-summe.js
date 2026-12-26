// Wiederholung (js/nah.js): Felder und Summe laufen auf derselben Uhr, auch wenn das Handy hakt. Aufruf: node test/nah-summe.js http://localhost:8099/
const{chromium}=require('playwright');let fails=0;const ok=(c,t)=>{if(!c)fails++;console.log(c?'  ok   ':'  FEHLER ',t)},U=process.argv[2],V=process.argv[3];
(async()=>{const b=await chromium.launch(),errs=[];
const auf=async(o={})=>{const c=await b.newContext({viewport:{width:393,height:852},serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
  await p.goto(U);await p.waitForSelector('#eName');await p.evaluate(()=>{$('eName').value='Maxi';ACT.esave();closeModal()});await p.waitForFunction(()=>me()&&window.Nah);
  await p.evaluate(()=>{startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]);SET.cheer=false});
  // Vorstellung „Maxi gegen Tom“ erst wegtippen, sie läge über der Wiederholung
  await p.locator('.pc-skip').click({timeout:3000}).catch(()=>0);await p.waitForSelector('.pc-skip',{state:'detached'});
  await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d'),k=600/580;x.fillStyle='#777';x.fillRect(0,0,600,600);for(const[r,f]of[[226,'#111'],[170,'#d3262f'],[162,'#efe3c2'],[107,'#17885a'],[99,'#efe3c2'],[16,'#17885a']]){x.fillStyle=f;x.beginPath();x.arc(300,300,r*k,0,7);x.fill()}
    window.__foto=()=>Nah.neu({d:c.toDataURL('image/jpeg',.8),q:Vision.ref.map(([a,b])=>[.5+a/580,.5-b/580])});
    window.__wirf=(n,m)=>{const[x,y]=aimPoint({n,m});throwDart({n,m,x,y},'cam');__foto()};
    window.__neu=rem=>{jubelAus();document.getElementById('nah')?.click();HIST=[];G.turn=[];G.cur=0;G.over=null;G.ps[0].rem=rem;sel=null;updPlay()};
    // Was gerade zu sehen ist. zahl: sichtbarer Zwischenstand
    window.__sieht=()=>{const e=document.getElementById('nah');if(!e)return null;const s=e.querySelector('.ns strong'),l=[...s.children].filter(x=>+getComputedStyle(x).opacity>.5);
      return{felder:[...e.querySelectorAll('.np div')].filter(d=>+getComputedStyle(d).opacity>.001).length,zahl:s.children.length?l.map(x=>x.textContent).join('+'):s.textContent,gelb:e.classList.contains('fertig')}};
    window.__lauf=async(w,stau,dauer=1500)=>{const t0=performance.now();let da,auf;const wo=new Promise(r=>auf=r),mo=new MutationObserver(()=>{const e=document.getElementById('nah');if(e&&!da){da=e;auf()}});mo.observe(document.body,{childList:true});
      for(const d of w)__wirf(...d);await wo;const e=da,an=performance.now(),zeit=[],alt=[],bilder=[],summen=[0];let gelb=0;
      const st=e.querySelector('.ns strong');new MutationObserver(()=>{if(!st.children.length&&!gelb)alt.push(performance.now())}).observe(st,{childList:true,subtree:true,characterData:true});
      new MutationObserver(()=>{if(!gelb&&e.classList.contains('fertig'))gelb=performance.now()}).observe(e,{attributes:true});
      // 0: hakt schon vor dem ersten Bild der Wiederholung
      const haken=()=>{const s=performance.now();while(performance.now()-s<dauer);};if(stau===0)haken();else if(stau)setTimeout(haken,stau);
      let F,Z;await new Promise(r=>{const f=()=>{if(!e.isConnected)return r();const b=__sieht();if(b)bilder.push(b);
        const uhr=q=>q.map(x=>{const a=x.getAnimations()[0];if(a?.startTime==null)return null;const t=getComputedStyle(x).getPropertyValue('--t');return a.startTime+(t?parseFloat(t):a.effect.getKeyframes().find(k=>+k.opacity===1).offset*a.effect.getTiming().duration)});
        if(!F||F.includes(null))F=uhr([...e.querySelectorAll('.np div')]);const s=[...st.children].slice(1);if(s.length&&(!Z||Z.includes(null)))Z=uhr(s);requestAnimationFrame(f)};f()});
      const weg=performance.now(),k=[...e.querySelectorAll('.np small')].reduce((a,x)=>[...a,a.at(-1)+ +x.textContent],[0]);const S=Z||alt.slice(0,w.length);mo.disconnect();
      // passt: Die Summe gehört zu den Feldern, die zu sehen sind. Gewollt kommt sie 100 ms nach ihrem Feld, so lange darf noch der Stand davor stehen
      const falsch=bilder.filter(b=>b.zahl!==String(k[b.felder])&&b.zahl!==String(k[Math.max(0,b.felder-1)])||b.gelb&&b.felder<w.length);
      return{felder:F.map(t=>Math.round(t-an)),versatz:S.map((t,i)=>Math.round(t-F[i])),gelb:Math.round(gelb-F.at(-1)),weg:Math.round(weg-an),n:bilder.length,falsch:falsch.slice(0,2),nf:falsch.length,ende:bilder.at(-1)?.zahl}}});return p};
const p=await auf(V?{recordVideo:{dir:V,size:{width:393,height:852}}}:{});
const A={hundert:[501,[[20,1],[20,3],[20,1]],'100'],180:[501,[[20,3],[20,3],[20,3]],'180'],finish:[121,[[20,3],[11,3],[14,2]],'121']};
for(const[art,stau,dauer]of V?[['180',1000,2000]]:[['hundert'],['180'],['finish'],['180',0],['180',900],['180',1700],['hundert',2500],['finish',1300]]){
  await p.evaluate(r=>__neu(r),A[art][0]);const r=await p.evaluate(([w,s,d])=>__lauf(w,s,d),[A[art][1],stau??null,dauer]);
  ok(!r.nf&&r.versatz.length===3&&r.versatz.every(v=>Math.abs(v-100)<=(stau==null?60:20))&&r.gelb>300&&r.ende===A[art][2],`${art}, ${stau==null?'ohne Haken':'hakt '+(dauer||1500)+' ms ab '+stau}: ${JSON.stringify(r)}`)}
if(!V){
// Was steht wirklich auf dem Schirm, während die Seite hakt? Die Bilder kommen vom Browser, nicht aus der Seite. Gezählt werden helle Felder und die Breite der Zahl
{await p.evaluate(()=>__neu(501));const cdp=await p.context().newCDPSession(p),l=[];cdp.on('Page.screencastFrame',f=>{l.push([f.metadata.timestamp,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>0)});await cdp.send('Page.startScreencast',{format:'png'});
await p.evaluate(()=>{for(let i=0;i<3;i++)__wirf(20,3)});await p.waitForSelector('#nah');
const m=await p.evaluate(async()=>{await new Promise(r=>setTimeout(r,500));const s=Date.now();while(Date.now()-s<2600);const r=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height]};return{von:s/1e3+.1,bis:Date.now()/1e3,F:[...document.querySelectorAll('#nah .np>span')].map(r),S:r(document.querySelector('#nah .ns')),w:innerWidth}});
await p.waitForSelector('#nah',{state:'detached'});await cdp.send('Page.stopScreencast');
const z=await p.evaluate(async([l,m])=>{const o=[];for(const d of l){const i=new Image();i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d'),k=i.width/m.w;x.drawImage(i,0,0);
  const weiss=(a,b)=>{const d=x.getImageData(a*k,b*k,1,1).data;return d[0]>235&&d[1]>235&&d[2]>235},f=m.F.filter(q=>weiss(q[0]+q[2]/2,q[1]+6)).length;let li=1e9;for(let a=m.S[0]+m.S[2]*.45;a<m.S[0]+m.S[2]-4;a++)for(let b=m.S[1]+m.S[3]*.25;b<m.S[1]+m.S[3]*.75;b+=2)if(weiss(a,b)){li=Math.min(li,a)}o.push(f+':'+Math.round(m.S[0]+m.S[2]-li))}return o},[l.filter(x=>x[0]>=m.von&&x[0]<=m.bis).map(x=>x[1]),m]);
const satz=[...new Set(z)],w=f=>z.filter(x=>x[0]===f).map(x=>+x.slice(2)).at(-1);ok(w('1')>w('0')+15&&w('2')>w('1')+3&&w('3')>=w('2'),`auf dem Schirm, während die Seite hakt (${z.length} Bilder, Felder:Breite der Zahl): ${satz.join(' ')}`)}
// Korrektur mitten in der Wiederholung: aus 140 wird 180, die neue zeigt nur ihre eigenen Zahlen
const bild=()=>p.evaluate(()=>__sieht());await p.evaluate(()=>__neu(501));await p.evaluate(()=>{__wirf(20,3);__wirf(20,3);__wirf(20,1)});await p.waitForFunction(()=>__sieht()?.felder===2,null,{timeout:6000});
await p.evaluate(()=>{sel=2;const[x,y]=aimPoint({n:20,m:3});throwDart({n:20,m:3,x,y},'tap')});await p.waitForFunction(()=>/180/.test(document.querySelector('#nah .ns')?.dataset.soll),null,{timeout:6000});ok((await bild()).felder<2&&await p.evaluate(()=>document.querySelectorAll('#nah').length===1),'Korrektur mittendrin: beginnt neu');
await p.waitForFunction(()=>__sieht()?.gelb,null,{timeout:6000});ok((await bild()).zahl==='180','und endet bei 180');
// Abbruch durch Rückgängig und den nächsten Wurf. Von der alten Uhr kommt nichts mehr
await p.evaluate(()=>__neu(501));await p.evaluate(()=>{for(let i=0;i<3;i++)__wirf(20,3)});await p.waitForFunction(()=>__sieht()?.felder===1);await p.evaluate(()=>{undo();__wirf(20,2)});await p.waitForFunction(()=>/160/.test(document.querySelector('#nah .ns')?.dataset.soll),null,{timeout:6000});
await p.waitForFunction(()=>__sieht()?.gelb);ok((await bild()).zahl==='160','Abbruch und nächster Wurf: neue Wiederholung endet bei 160');await p.evaluate(()=>document.getElementById('nah').click());ok(!await bild(),'Antippen beendet sie');await p.waitForTimeout(600);ok(!await bild()&&await p.evaluate(()=>!Nah.laeuft()),'nichts läuft nach');
// Weniger Bewegung: alles steht sofort da
const q=await auf({reducedMotion:'reduce'});await q.evaluate(()=>{for(let i=0;i<3;i++)__wirf(20,3)});await q.waitForSelector('#nah');const r=await q.evaluate(()=>__sieht());ok(r.felder===3&&r.zahl==='180','weniger Bewegung: sofort drei Felder und 180 '+JSON.stringify(r));const t=Date.now();await q.waitForSelector('#nah',{state:'detached'});ok(Date.now()-t>1500&&Date.now()-t<3200,'und nach rund 2,6 s vorbei: '+(Date.now()-t)+' ms')}
ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3));if(V){const v=p.video();await p.context().close();console.log(await v.path())}await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('  FEHLER  Abbruch',e.message.slice(0,300));process.exit(1)});
