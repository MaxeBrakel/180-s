// Dauertest mit echten Fotos (test/bench/real/*.json): viele Aufnahmen hintereinander mit Zittern, Drift, Belichtung, Schatten.
// TEIL=0/3 rechnet nur jeden dritten Fotosatz (für parallele Läufe).
// Prüft, dass die Kamera nie in einem Zustand hängen bleibt und jede Aufnahme zählt. Aufruf: node test/soak.js [index.html] [Aufnahmen] [Seeds]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const file=process.argv[2]||path.join(__dirname,'..','index.html'),N=+(process.argv[3]||8),SEEDS=(process.argv[4]||'1,2,3').split(',').map(Number);
const src=fs.readFileSync(file,'utf8'),a=src.indexOf('/* ---------- Scheibe'),b=src.indexOf('/* ---------- ENDE ERKENNUNG');
const dir=path.join(__dirname,'bench/real');if(!fs.existsSync(dir)){console.log('ÜBERSPRUNGEN: keine echten Fotos vorhanden, nichts geprüft');process.exit(77)}
const sets=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>{const j=JSON.parse(fs.readFileSync(path.join(dir,f)));const u=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(dir,n)).toString('base64');return{id:f,imgs:[j.leer,...j.pfeile.map(p=>p.bild)].map(u),soll:j.pfeile.map(p=>p.feld)}});
(async()=>{const br=await chromium.launch();let bad=0,laeufe=0;
 const T=(process.env.TEIL||'0/1').split('/').map(Number);for(const[si,set]of sets.entries())if(si%T[1]===T[0])for(const seed of SEEDS)for(const mode of (process.env.MODUS||'ruhig,zittern,licht,schatten,alles').split(',')){
  laeufe++;const pg=await br.newPage();pg.on('pageerror',e=>console.log('ERR',e.message));await pg.setContent('<canvas id=c></canvas>');await pg.addScriptTag({content:src.slice(a,b)+'\nwindow.X={Vision,Watcher,hitAt}'});
  const r=await pg.evaluate(async({set,seed,mode,N,LS})=>{window.LS=LS;
   const{Vision,Watcher,hitAt}=X;let s=seed*7919;const R=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296},gs=()=>(R()+R()+R()+R()-2)*1.7;
   const im=[];for(const u of set.imgs){const i=new Image;i.src=u;await i.decode();im.push(i)}
   const k=(+window.LS||1280)/Math.max(im[0].width,im[0].height),W=Math.round(im[0].width*k),H=Math.round(im[0].height*k),c=document.getElementById('c');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
   const jit=mode==='zittern'||mode==='alles'?.5:mode==='ruhig'?0:.1,li=mode==='licht'||mode==='alles',sh=mode==='schatten'||mode==='alles';let dx=0,dy=0,t=0,now=1e6,light=1,shade=0,visit=0;
   const frame=(i,hand)=>{t++;now+=90;if(jit){dx=dx*.97+gs()*jit*.35;dy=dy*.97+gs()*jit*.35}
     const g=light*(li?1+.04*Math.sin(t/23):1);x.filter=`brightness(${g.toFixed(3)})`;x.drawImage(im[i],dx,dy,W,H);x.filter='none';
     if(sh&&shade){const q=x.createLinearGradient(0,0,W,0);q.addColorStop(0,`rgba(0,0,0,${shade})`);q.addColorStop(.55,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,W,H)}
     if(hand){x.fillStyle='#b98a6d';x.fillRect(W*.45+hand*20,H*.45+hand*12,W*.5,H*.16)}
     const d=x.getImageData(0,0,W,H);for(let j=0;j<d.data.length;j+=4){const n=(R()-.5)*7;d.data[j]+=n;d.data[j+1]+=n;d.data[j+2]+=n}return d.data};
   const e0=frame(0);let P=Vision.auto(e0,W,H);if(!P.ok)return{err:P.why};P=P.pts;for(let q=0;q<4;q++){const r=Vision.refine(P,e0,W,H);if(!r||!r.ok)break;P=r.pts}
   let ev=[],st='';const w=new Watcher(Vision.calibrate(P,W,H),{state:v=>st=v,dart:t=>{const h=hitAt(t.x,t.y);ev.push((h.m===3?'T':h.m===2?'D':'')+h.n)},takeout:()=>ev.push('zieh'),blind:()=>ev.push('blind')});
   const run=(i,n)=>{for(let q=0;q<n;q++)w.feed(frame(i),null,now)},hand=i=>{for(let q=1;q<5;q++)w.feed(frame(i,q),null,now)};
   run(0,12);const out=[];
   for(visit=0;visit<N;visit++){ev=[];if(li)light=1-.06*(visit%4);shade=sh?[0,.18,.32,.1][visit%4]:0;if(li||sh)run(0,8);
     for(let i=1;i<im.length;i++){w.feed(frame(i,0),null,now);run(i,16)}
     const nach=st;for(let i=im.length-2;i>=0;i--){hand(i);run(i,i?6:14)}
     out.push({ev:ev.join(' '),st:nach+'>'+st})}
   return{out,W,H}},{set,seed,mode,N,LS:+process.env.LS||1920});await pg.close();
  if(r.err){console.log(set.id,mode,r.err);bad++;continue}
  const soll=set.soll.map(f=>({50:'D25',25:'25'}[f]||f)).join(' ')+' zieh',ok=r.out.filter(o=>o.ev===soll).length,hang=r.out.filter(o=>!/zieh/.test(o.ev)||!/>ready$/.test(o.st)).length;if(ok<N||hang)bad++;
  console.log(`${set.id} Seed ${seed} ${mode.padEnd(9)} ${ok}/${N} Aufnahmen richtig, hängt ${hang}`+(ok<N?'   z. B. '+r.out.map(o=>o.ev+' ['+o.st+']').filter(o=>!o.startsWith(soll+' [')).slice(0,3).join(' | '):''))}
 await br.close();if(!laeufe)console.log('FEHLER: kein Fotosatz geprüft');process.exit(bad||!laeufe?1:0)})();
