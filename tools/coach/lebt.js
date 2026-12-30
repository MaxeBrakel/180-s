// Zeichnet die Bilder für den bewegten Coach (js/trainer-lebt.js) nach avatar/coach/lebt: je Typ ruhige Bilder und zwei Bögen.
// Haltungen stehen in posen.js. Aufruf: python3 -m http.server 8104 &  dann  node tools/coach/lebt.js [url] [ordner]. Die letzte Zeile ist MASSE für js/trainer-lebt.js
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const fs=require('fs'),path=require('path'),URL=process.argv[2]||'http://localhost:8104/',D=process.argv[3]||path.join(__dirname,'../../avatar/coach/lebt');fs.mkdirSync(D,{recursive:true});
(async()=>{const b=await pw.chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});try{const p=await b.newPage();p.on('pageerror',e=>{console.log('Fehler',e.message);process.exitCode=1});
await p.goto(URL);await p.waitForFunction(()=>window.A3D_H&&window.avNorm);for(const f of['figur','posen'])await p.evaluate(fs.readFileSync(path.join(__dirname,f+'.js'),'utf8'));
await p.evaluate(()=>{const W=1100;window.hol=async(t,l)=>{const r=[];for(const[n,k]of l){const i=new Image();i.src=zeich(t,n,k||0,0,W);await i.decode();const c=document.createElement('canvas');c.width=c.height=W;c.getContext('2d').drawImage(i,0,0);r.push(c)}return r};
 const punkte=(c,s,f)=>{const d=c.getContext('2d').getImageData(0,0,W,W).data;for(let k=3,n=0;k<d.length;k+=4,n++)if(d[k]>s)f(n%W,n/W|0)};
 window.rand=(C,s=40)=>{let l=W,o=W,r=0,u=0;for(const c of C)punkte(c,s,(X,Y)=>{if(X<l)l=X;if(X>r)r=X;if(Y<o)o=Y;if(Y>u)u=Y});return[l,o,r-l+1,u-o+1]};
 const f4=v=>+(v/W).toFixed(4);
 // Rahmen der Figur ohne weichen Schatten und Fingerspitze, beides in Anteilen der ganzen Zeichenfläche
 window.koerper=async(t,n)=>(rand(await hol(t,[[n]]),120)).map(f4);
 window.finger=async(t,n,a,b)=>{const[c]=await hol(t,[[n]]);let m=-1e9,P;punkte(c,120,(x,y)=>{if(x>W*.66&&a*x-b*y>m){m=a*x-b*y;P=[x,y]}});return P.map(f4)};
 // hoch: Höhe der ganzen Zeichenfläche in Bildpunkten, sp: Bilder je Zeile
 window.bogen=async(t,l,hoch,sp,q)=>{const C=await hol(t,l);let[x,y,w,h]=rand(C);x-=3;y-=3;w+=6;h+=6;const s=hoch/W,cw=Math.ceil(w*s),ch=Math.ceil(h*s),z=Math.ceil(C.length/sp),c=document.createElement('canvas');c.width=cw*sp;c.height=ch*z;const g=c.getContext('2d');g.imageSmoothingQuality='high';C.forEach((b,i)=>g.drawImage(b,x,y,cw/s,ch/s,i%sp*cw,(i/sp|0)*ch,cw,ch));return{u:c.toDataURL('image/webp',q),m:[f4(x),f4(y),+(cw/hoch).toFixed(4),+(ch/hoch).toFixed(4)]}}});
const R=(n,k)=>Array.from({length:k},(_,i)=>[n,i/(k-1)]),K=(n,k)=>Array.from({length:k},(_,i)=>[n,i/k]),Z=n=>[[n,.33],[n,.66]];
const alle={};for(const t of['hinnerk','jette']){let sum=0;const o={};
 const L={...Object.fromEntries(['schau','steh','autsch','faust','zeig','zeigh','zeigo'].map(n=>[n,[[[n]],1100,1,.82]])),jubel:[[...R('sprung',10),['klatsch',1],['klatsch',.5],['klatsch',0]],600,5,.72],gang:[[...K('wink',6),...Z('hebt'),...Z('hebth'),...Z('hebto'),...Z('dreh'),...K('geh',8)],480,6,.72]};
 for(const n in L){const e=await p.evaluate(([t,a])=>bogen(t,...a),[t,L[n]]),q=Buffer.from(e.u.split(',')[1],'base64');fs.writeFileSync(path.join(D,`${t}-${n}.webp`),q);o[n]=e.m;sum+=q.length}
 o.k=await p.evaluate(t=>koerper(t,'schau'),t);o.kz=await p.evaluate(t=>koerper(t,'zeig'),t);o.f={};for(const[n,a,b]of[['zeig',1,0],['zeigh',1,1],['zeigo',.6,1]])o.f[n]=await p.evaluate(a=>finger(...a),[t,n,a,b]);alle[t]=o;console.log(t,Math.round(sum/1024)+' KB')}
console.log(JSON.stringify(alle))}finally{await b.close()}})();
