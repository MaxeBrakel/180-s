// Spielt eine Kamera-Datei aus der App nach: was wurde gelesen, was war richtig, was liest der heutige Stand?
// Aufruf: U=http://localhost:8099/ node test/korrektur.js datei.json [--bilder ordner]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
if(!process.argv[2]||/^https?:/.test(process.argv[2])){console.log('ÜBERSPRUNGEN: keine Kamera-Datei angegeben, nichts geprüft');process.exit(77)}
(async()=>{const o=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),k=process.argv.indexOf('--bilder'),dir=k>0?process.argv[k+1]:null;
 if(!o||o.art!=='180s-kamera'||!Array.isArray(o.aufnahmen))throw Error('keine Kamera-Datei');
 console.log(`Stand ${o.build||'?'}, Bild ${o.bild?.join('x')||'?'}, ${o.aufnahmen.length} Aufnahmen`);
 const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('Fehler',e.message));await p.goto(process.env.U||'http://localhost:8099/');await p.waitForFunction(()=>typeof Watcher!=='undefined');let n=0,alt=0,neu=0;const Z={},WORT={doppelt:'zweimal gezählt',kein:'kein Pfeil',feld:'falsches Feld',fehlt:'nicht gelesen'};
 const art=q=>q.art&&q.art!=='gleich'?q.art:(q.true==='kein'?'kein':q.k!=='pfeil'?q.true?'fehlt':null:q.true!=null&&q.true!==q.read?'feld':null);
 for(const[i,a]of o.aufnahmen.entries()){
  if(dir){fs.mkdirSync(dir,{recursive:true});[a.leer,...a.d.map(q=>q.b)].forEach((u,j)=>fs.writeFileSync(path.join(dir,`a${i+1}_${j}.jpg`),Buffer.from(u.split(',')[1],'base64')))}
  const r=await p.evaluate(async a=>{const out=[];let j=0;const im=[];for(const u of[a.leer,...a.d.map(q=>q.b)]){const m=new Image;m.src=u;await m.decode();const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const x=c.getContext('2d');const bx=im.length&&a.d[im.length-1].bx;if(bx)x.putImageData(new ImageData(im[im.length-1].slice(),a.w,a.h),0,0);x.drawImage(m,a.box[0]+(bx?bx[0]:0),a.box[1]+(bx?bx[1]:0));im.push(x.getImageData(0,0,a.w,a.h).data)}
   const w=new Watcher(Vision.calibrate(a.pts,a.w,a.h),{state(){},dart:t=>(out[j]=out[j]||[]).push([lab(hitAt(t.x,t.y)),+t.x.toFixed(1),+t.y.toFixed(1),+t.conf.toFixed(2)]),takeout(){},blind:()=>(out[j]=out[j]||[]).push(['unklar'])});let t=1e6;
   for(j=0;j<im.length;j++)for(let q=0;q<8;q++)w.feed(im[j].slice(),null,t+=140);return out},a);
  a.d.forEach((q,j)=>{if(q.k==='bild'||q.zurueck)return;const soll=q.true||q.read;if(!soll)return;const F=art(q),z=F&&(Z[F]=Z[F]||[0,0]);
   // Zu viel gezählt: Richtig ist, dass hier gar nichts gemeldet wird
   if(soll==='kein'){const l=(r[j+1]||[]).filter(e=>e[0]!=='unklar');n++;z[1]++;if(!l.length){z[0]++;neu++}console.log(`${i+1}.${j+1} ZU VIEL  ${WORT[F]}${q.dop!=null?` (wie ${i+1}.${q.dop+1}, ${q.dt} ms danach)`:''} damals ${String(q.read).padEnd(5)} jetzt ${l.map(e=>e[0]).join(',')||'nichts, gut'}`);return}
   const h=(r[j+1]||[])[0]||['nichts'];if(z){z[1]++;z[0]+=h[0]===soll}n++;alt+=q.read===soll;neu+=h[0]===soll;console.log(`${i+1}.${j+1} ${q.true?'GEÄNDERT':'        '} richtig ${String(soll).padEnd(5)} damals ${String(q.read).padEnd(5)} jetzt ${h.join(' ')}`)})}
 for(const[i,a]of o.aufnahmen.entries())for(const f of a.fehlt||[])console.log(`${i+1} FEHLTE   ${f.l} bei ${f.tip}`);for(const k in Z)console.log(`${WORT[k]}: ${Z[k][0]} von ${Z[k][1]} jetzt richtig`);console.log(`richtig: damals ${alt} von ${n}, jetzt ${neu} von ${n}`);await b.close()})().catch(e=>{console.error(e.message);process.exit(2)});
