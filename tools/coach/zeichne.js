// Zeichnet die Bilder des Coachs nach avatar/coach. Aufruf: python3 -m http.server 8104 &  dann  node tools/coach/zeichne.js [url] [ordner]
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const fs=require('fs'),path=require('path'),URL=process.argv[2]||'http://localhost:8104/',D=process.argv[3]||path.join(__dirname,'../../avatar/coach');
(async()=>{const b=await pw.chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>{console.log('Fehler',e.message);process.exitCode=1});
  await p.goto(URL);await p.waitForFunction(()=>window.A3D_H&&window.avNorm);await p.evaluate(fs.readFileSync(path.join(__dirname,'figur.js'),'utf8'));await p.evaluate(fs.readFileSync(path.join(__dirname,'film.js'),'utf8'));
  const weg=(n,u)=>{const q=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(path.join(D,n+'.webp'),q);return q.length};
  for(const t of['hinnerk','jette'])for(const h of['gruss','nick','schau','huefte']){
    const u=await p.evaluate(async([t,h])=>{const im=new Image();im.src=bildVon(t,h,h==='gruss'?1000:800,900);await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
      // Rand weg: bis zur Figur, der weiche Schatten darf unten etwas überstehen
      const d=x.getImageData(0,0,c.width,c.height).data;let l=1e9,o=1e9,r=0,n=0;for(let i=3,k=0;i<d.length;i+=4,k++)if(d[i]>120){const X=k%c.width,Y=k/c.width|0;l=Math.min(l,X);r=Math.max(r,X);o=Math.min(o,Y);n=Math.max(n,Y)}
      const w=r-l+5,H=n-o+9,z=document.createElement('canvas');z.width=w;z.height=H;z.getContext('2d').drawImage(c,2-l,2-o);return z.toDataURL('image/webp',.9)},[t,h]);
    const q=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(path.join(D,`${t}-${h}.webp`),q);console.log(t,h,q.length)}
  for(const t of['hinnerk','jette'])for(const m of['wurf','stand']){const r=await p.evaluate(([t,m])=>filmBogen(t,m),[t,m]);console.log(t,m,weg(`film-${t}-${m}`,r.bild),JSON.stringify(r.d));weg('pfeil',r.pf)}
  await b.close()})()
