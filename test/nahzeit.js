// nahzeit.js NAME=URL … : wie lange die Wiederholung wirklich dauert, abwechselnd je Stand
const{chromium}=require('playwright');(async()=>{const L=process.argv.slice(2).map(a=>a.split(/=(.*)/)),R={};
const kamera=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d'),mal=()=>{x.fillStyle='#777';x.fillRect(0,0,1920,1080);for(const[r,f]of[[226,'#111'],[170,'#d3262f'],[162,'#efe3c2'],[107,'#17885a'],[99,'#efe3c2'],[16,'#17885a'],[6,'#d3262f']]){x.fillStyle=f;x.beginPath();x.arc(960,540,r*2,0,7);x.fill()}
    for(const d of window.__darts||[]){x.fillStyle='#00f';x.beginPath();x.arc(960+d[0]*2,540-d[1]*2,8,0,7);x.fill()}};mal();setInterval(mal,60);
  // Warten, bis der Pfeil wirklich im Kamerabild zu sehen ist. Eine feste Zeit reicht auf einem ausgelasteten Rechner nicht
  window.imBild=async(a,b)=>{const q=document.createElement('canvas');q.width=q.height=1;const g=q.getContext('2d',{willReadFrequently:true});for(const t=Date.now();Date.now()-t<8000;){g.drawImage(video,960+a*2,540-b*2,1,1,0,0,1,1);const d=g.getImageData(0,0,1,1).data;if(d[2]>170&&d[0]<90)return;await new Promise(r=>setTimeout(r,30))}};
  window.__jubel=[];new MutationObserver(()=>{const e=document.getElementById('cheer'),t=e?.textContent;if(t&&__jubel.at(-1)!==t)__jubel.push(t)}).observe(document.body,{childList:true,subtree:true,characterData:true});
  // Zeiten in der Seite nehmen: Der Testrechner sieht den Jubel unter Last erst Sekunden später
  window.__zeit={};{let da=false;new MutationObserver(()=>{const n=!!document.getElementById('nah');if(da&&!n){__zeit.weg=performance.now();__zeit.jubel=0}da=n;if(!__zeit.jubel&&document.getElementById('cheer'))__zeit.jubel=performance.now()}).observe(document.body,{childList:true,subtree:true})}
  video.srcObject=c.captureStream(20);await video.play();work.width=960;work.height=540;Cam.stream=video.srcObject;Cam.pts=Vision.ref.map(([a,b])=>[480+a,270-b])});

for(let i=0;i<6;i++)for(const eilig of[1,0])for(const[n,url]of L){const b=await chromium.launch(),c=await b.newContext({viewport:{width:1180,height:820},serviceWorkers:'block'}),p=await c.newPage();try{
 await p.addInitScript(()=>{localStorage.setItem('180.tips',JSON.stringify({home:1,game:1,play:1}));localStorage.setItem('180.settings',JSON.stringify({voice:false,sfx:false,mini:false}))});
 await p.goto(url.replace('#ohne',''));await p.waitForSelector('#eName');await p.evaluate(()=>{$('eName').value='Maxi';ACT.esave();closeModal()});await p.waitForFunction(()=>me()&&window.Nah);await kamera(p);
 const r=await p.evaluate(async([ohne,eilig])=>{const nap=ms=>new Promise(f=>setTimeout(f,ms));let laeuft=0,ende=0;const w=A3D.vorwaermen;A3D.vorwaermen=(...x)=>{if(ohne)return Promise.resolve();laeuft++;const t=performance.now();return w(...x).then(()=>{laeuft--;if(performance.now()-t>50)ende=performance.now()})};
  const Z={};const mo=new MutationObserver(()=>{const e=document.getElementById('nah');if(e&&!Z.da)Z.da=performance.now();if(!e&&Z.da&&!Z.weg)Z.weg=performance.now();if(document.getElementById('cheer')&&!Z.jubel)Z.jubel=performance.now()});mo.observe(document.body,{childList:true,subtree:true});
  const B=[];let v=performance.now();const f=()=>{const j=performance.now();B.push([v,j-v]);v=j;requestAnimationFrame(f)};requestAnimationFrame(f);
  startGame('x01',{start:501,out:2,legs:3},[{kind:'p',pid:me().id,name:'Maxi'},{kind:'g',name:'Tom'}]);const s0=performance.now();if(!eilig)await nap(1500);
  for(const dx of[0,8,-8]){await nap(eilig?150:700);(window.__darts=window.__darts||[]).push([dx,103]);await imBild(dx,103);throwDart({n:20,m:3,x:dx,y:103},'cam')}
  const t3=performance.now(),warm=laeuft>0;let uhr=0;while(!Z.weg&&performance.now()-t3<16000){await nap(15);const e=document.getElementById('nah');if(e&&!uhr){const a=e.getAnimations().find(a=>!a.effect.getKeyframes().length);if(a&&a.currentTime>0)uhr=performance.now()-a.currentTime}}
  await nap(2500);const lg=B.filter(x=>x[0]>=Z.da&&x[0]<Z.weg).map(x=>Math.round(x[1])).sort((a,b)=>b-a);
  return{d3:Math.round(t3-s0),da:Math.round(Z.da-t3),dauer:Math.round(Z.weg-Z.da),uhr:Math.round(uhr-Z.da),gesamt:Math.round(Z.weg-t3),jubel:Math.round((Z.jubel||0)-Z.weg),warm,fertig:Math.round(ende-s0),luecken:lg.slice(0,4)}},[url.includes('#ohne'),!!eilig]);
 console.log('NAH',eilig?'eilig':'ruhig',n.padEnd(8),JSON.stringify(r));((R[(eilig?'eilig ':'ruhig ')+n]??=[]).push(r))}catch(e){console.log('NAH Abbruch',n,e.message.slice(0,200))}await b.close()}
const m=l=>[...l].sort((a,b)=>a-b)[l.length>>1];for(const k in R)console.log('MITTE',k,'dauer',m(R[k].map(r=>r.dauer)),'gesamt',m(R[k].map(r=>r.gesamt)),'jubel danach',m(R[k].map(r=>r.jubel)),'alle',R[k].map(r=>r.gesamt).join(' '))})();
