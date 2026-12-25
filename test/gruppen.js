// Enge Gruppen aus echten Pfeilen: schneidet Pfeile aus eigenen Fotos, setzt sie mit bekannter Spitze auf echte leere
// Scheiben derselben Kameralage und spielt die Bilder im echten Watcher ab. Misst falsche Lesungen, wie sicher sich die
// Erkennung dabei war, und wie oft eine Nachfrage nötig oder unnötig wäre.
// Die Fotos (test/bench/real) sind privat und nicht im Repo. Ohne sie endet das Skript mit einem Hinweis.
// Aufruf: node test/gruppen.js http://localhost:8137/ [--n 120] [--korn 180] [--jobs 2] [--out datei.json] [--vergleich alt.json] [--bilder n] [--nur id]
//   --gross n    lange Bildseite in Bildpunkten (Standard 1440, die App bittet die Kamera um 1920). Kleiner heißt mehr Fehler
//   --echt       nur die echten Runden (runde*.json) unverändert abspielen: was wird gelesen, wie nah liegt ein früherer Pfeil an der gemeldeten Spitze
//   --bilder n   Bilder der ersten n Fälle und Ausschnitte aller Fehler nach test/bench/real/gruppen (von git ausgeschlossen)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),{chromium}=require('playwright');
const A=process.argv.slice(2),arg=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A[i+1]};
const URL0=A[0]&&!A[0].startsWith('--')?A[0]:'http://localhost:8137/',N=+arg('n',120),KORN=+arg('korn',180),JOBS=+arg('jobs',2),BILD=+arg('bilder',0),NUR=arg('nur',null),GROSS=+arg('gross',1440);
const REAL=path.join(__dirname,'bench/real'),ZIEL=path.join(REAL,'gruppen'),OUT=arg('out',path.join(ZIEL,'letzter.json'));

// Von Hand vermessen, in Bildpunkten des aufrecht gedrehten Fotos: Spitze, Ansatz der Nadel am Barrel, Ende des Schafts, Umriss des Flights
const u=(ox,oy,l)=>l.map(([x,y])=>[ox+.84*x,oy+.84*y]);
const PFEILE=[
  {lage:'schraeg',bild:'r2p1.jpg',leer:'r2leer.jpg',spitze:[699,1459],nase:[735,1461],schaft:[919,1470],flight:u(650,1250,[[308,218],[340,220],[390,182],[458,182],[462,270],[484,302],[440,306],[395,346],[340,344],[320,265],[312,245]])},
  {lage:'schraeg',bild:'r2p2.jpg',leer:'r2leer.jpg',spitze:[651,392],nase:[683,391],schaft:[873,385],flight:u(600,220,[[322,190],[345,168],[372,95],[430,93],[455,180],[498,188],[498,196],[452,198],[425,290],[370,288],[345,215],[322,202]])},
  {lage:'schraeg',bild:'r4p1.jpg',leer:'r4leer.jpg',spitze:[551,1191.5],nase:[575,1185],schaft:[751,1160],flight:u(520,1000,[[255,148],[310,145],[355,108],[408,100],[408,182],[442,212],[436,228],[388,218],[335,270],[292,272],[275,215],[262,190]])},
  {lage:'schraeg',bild:'r5p2.jpg',leer:'r5leer.jpg',spitze:[175,1184],nase:[209,1187],schaft:[389,1209],flight:u(150,1020,[[250,212],[310,210],[360,145],[400,145],[405,240],[448,268],[440,272],[398,258],[358,338],[318,336],[285,245],[270,232]])},
  {lage:'schraeg',bild:'r3p3.jpg',leer:'r3leer.jpg',spitze:[627,856],nase:[649,853],schaft:[839,845],flight:u(600,680,[[265,162],[330,165],[378,103],[415,103],[418,185],[455,215],[450,224],[410,218],[375,278],[310,278],[290,215],[275,198]])},
  {lage:'schraeg',bild:'r5p3.jpg',leer:'r5p2.jpg',spitze:[182,1158],nase:[212,1150],schaft:[395,1117],flight:u(160,980,[[263,118],[325,115],[378,62],[415,65],[418,145],[455,172],[455,186],[410,188],[360,242],[308,240],[285,175],[270,155]])},
  {lage:'steil',bild:'r8p2.jpg',leer:'r8leer.jpg',spitze:[856,365],nase:[875,355],schaft:[1065,277],flight:[[1055,285],[1062,265],[1070,170],[1110,155],[1160,165],[1230,225],[1225,250],[1180,330],[1170,332],[1085,295]]},
  {lage:'steil',bild:'r8p2.jpg',leer:'r8leer.jpg',spitze:[780,436],nase:[804,437],schaft:[1020,435],flight:u(760,250,[[303,165],[370,170],[430,135],[472,135],[475,222],[498,270],[470,275],[415,305],[345,305],[318,232],[305,232]])}];
const LEER={schraeg:['r2leer.jpg','r3leer.jpg','r4leer.jpg','r5leer.jpg'],steil:['r8leer.jpg']};

function imBrowser(){
  const rng=seed=>{let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
  const MAX=window.__max,cache={};
  // MAX: lange Seite des Kamerabilds. Die App bittet um 1920, manche Handys liefern weniger
  const leinwand=(w,h)=>{const c=new OffscreenCanvas(w,h);return[c,c.getContext('2d',{willReadFrequently:true})]};
  async function foto(f){return cache[f]=cache[f]||(async()=>{const bm=await createImageBitmap(await(await fetch('/__foto/'+f)).blob()),k=Math.min(1,MAX/Math.max(bm.width,bm.height)),w=Math.round(bm.width*k),h=Math.round(bm.height*k),[c,g]=leinwand(w,h);
    g.drawImage(bm,0,0,w,h);const d=g.getImageData(0,0,w,h).data,r=Vision.auto(d,w,h);if(!r.ok)throw Error(f+': Scheibe nicht gefunden');let p=r.pts;for(let i=0;i<4;i++){const q=Vision.refine(p,d,w,h);if(!q.ok)break;p=q.pts}
    const cal=Vision.calibrate(p,w,h);return{c,w,h,k,d,cal,kam:kamera(cal)}})()}
  // Kamera aus dem Netz: Punkt x,y auf der Scheibe, z mm davor -> Bildpunkt und Entfernung
  function kamera(cal){const{H,w,h}=cal,cx=w/2,cy=h/2,L=Math.max(w,h),c=j=>[H[j]-cx*H[6+j],H[3+j]-cy*H[6+j],H[6+j]],a=c(0),b=c(1),t=c(2);let f=Math.sqrt(-(a[0]*b[0]+a[1]*b[1])/(a[2]*b[2]));if(!(f>.5*L&&f<4.5*L))f=.8*L;
    const k=v=>[v[0]/f,v[1]/f,v[2]],n=v=>Math.hypot(...v);let X=k(a),Y=k(b),T=k(t);const s=(T[2]<0?-1:1)*2/(n(X)+n(Y));[X,Y,T]=[X,Y,T].map(v=>v.map(q=>q*s));
    let Z=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];if(Z[0]*T[0]+Z[1]*T[1]+Z[2]*T[2]>0)Z=Z.map(v=>-v);
    return(x,y,z)=>{const p=[0,1,2].map(i=>X[i]*x+Y[i]*y+Z[i]*z+T[i]);return[f*p[0]/p[2]+cx,f*p[1]/p[2]+cy,n(p)]}}
  const innen=(P,x,y)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r};
  const strecke=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return[Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy),t]};
  // Pfeil freistellen: nur innerhalb des vermessenen Umrisses, und dort nur, was sich vom Bild ohne diesen Pfeil unterscheidet
  const teile={};
  async function pfeil(o,i){return teile[i]=teile[i]||(async()=>{const F=await foto(o.bild),E=await foto(o.leer),k=F.k,sp=o.spitze.map(v=>v*k),na=o.nase.map(v=>v*k),sc=o.schaft.map(v=>v*k),fl=o.flight.map(p=>p.map(v=>v*k));
    const al=[sp,na,sc,...fl],x0=Math.floor(Math.min(...al.map(p=>p[0]))-16),y0=Math.floor(Math.min(...al.map(p=>p[1]))-16),w=Math.ceil(Math.max(...al.map(p=>p[0]))+16)-x0,h=Math.ceil(Math.max(...al.map(p=>p[1]))+16)-y0;
    const pmm=Math.sqrt(F.cal.area/90792),Q=[0,1,2,3].map(j=>[170*Math.cos(j*1.5708),170*Math.sin(j*1.5708)]),M=Vision.homog(Q.map(q=>Vision.map(F.cal.H,...q)),Q.map(q=>Vision.map(E.cal.H,...q)));
    const m=new Uint8Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+x0,Y=y+y0;if(X<0||Y<0||X>=F.w||Y>=F.h)continue;const[d1]=strecke(sp,na,X,Y);if(d1<1.05*pmm){m[y*w+x]=1;continue}
      const[d2,t2]=strecke(na,sc,X,Y),fern=Math.min(...fl.map((p,j)=>strecke(p,fl[(j+1)%fl.length],X,Y)[0])),drin=innen(fl,X,Y);
      if(!(drin||fern<4||d2<(t2>.72?3.2:5.2)*pmm&&t2>0))continue;if(drin&&fern>6||d2<(t2>.15&&t2<.7?2.6:1.6)*pmm&&t2>.03){m[y*w+x]=1;continue}
      const z=M[6]*X+M[7]*Y+M[8],ex=Math.round((M[0]*X+M[1]*Y+M[2])/z),ey=Math.round((M[3]*X+M[4]*Y+M[5])/z),a=(Y*F.w+X)*4;let g=1e9;
      for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const e=((ey+b)*E.w+ex+c)*4;g=Math.min(g,Math.max(Math.abs(F.d[a]-E.d[e]),Math.abs(F.d[a+1]-E.d[e+1]),Math.abs(F.d[a+2]-E.d[e+2])))}
      if(g>26)m[y*w+x]=1}
    // glätten: Löcher zu, Krümel weg, Rand weich
    const m2=new Uint8Array(w*h);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){let n=0;for(let b=-2;b<3;b++)for(let c=-2;c<3;c++)n+=m[(y+b)*w+x+c];m2[y*w+x]=n>=13||strecke(sp,na,x+x0,y+y0)[0]<1.05*pmm?1:0}
    const[c,g]=leinwand(w,h),im=g.createImageData(w,h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const q=(y*w+x)*4,a=((y+y0)*F.w+x+x0)*4;let n=0;for(let b=-1;b<2;b++)for(let e=-1;e<2;e++)n+=m2[(y+b)*w+x+e];im.data[q]=F.d[a];im.data[q+1]=F.d[a+1];im.data[q+2]=F.d[a+2];im.data[q+3]=n*255/9}
    g.putImageData(im,0,0);const S=Vision.map(F.cal.inv,...sp);return{c,x0,y0,sp,q0:F.kam(S[0],S[1],120)}})()}
  // Ähnlichkeitsabbildung, die Spitze und Pfeilrichtung in die Perspektive des Zielorts bringt
  function lage(P,B,d){const a=B.kam(d.x,d.y,0),b=B.kam(d.x,d.y,120),v=[P.q0[0]-P.sp[0],P.q0[1]-P.sp[1]],w=[b[0]-a[0],b[1]-a[1]],n=v[0]*v[0]+v[1]*v[1],c=(v[0]*w[0]+v[1]*w[1])/n,s=(v[0]*w[1]-v[1]*w[0])/n;
    const r=d.dreh*Math.PI/180,C=c*Math.cos(r)-s*Math.sin(r),S=c*Math.sin(r)+s*Math.cos(r);return{m:[C,S,-S,C,a[0]-C*P.sp[0]+S*P.sp[1],a[1]-S*P.sp[0]-C*P.sp[1]],p:a,weit:B.kam(d.x,d.y,60)[2]}}
  const jpg=async c=>{const b=new Uint8Array(await(await c.convertToBlob({type:'image/jpeg',quality:.9})).arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(s)};
  // Spitzen auswürfeln: die Hälfte der weiteren Pfeile steckt aus Sicht der Kamera hinter einem früheren, die übrigen irgendwo daneben
  function stelle(fall,cal,R){const pf=[],[Mx,My]=fall.mitte;
    for(let v=0;pf.length<3&&v<20000;v++){let x,y,art='frei';const z=pf.length?pf[R()*pf.length|0]:{x:Mx,y:My};
      if(pf.length&&fall.hinter[pf.length]){art='hinter';const dx=z.x-cal.foot[0],dy=z.y-cal.foot[1],n=Math.hypot(dx,dy),l=5+R()*35,q=(R()-.5)*12;x=z.x+(dx*l-dy*q)/n;y=z.y+(dy*l+dx*q)/n}
      else{const w=R()*2*Math.PI,r=pf.length?6+R()*20:R()*8;x=z.x+r*Math.sin(w);y=z.y+r*Math.cos(w)}
      // Die Sollfelder stimmen auf etwa einen Millimeter: Spitzen näher am Draht wären nicht eindeutig
      if(edgeDist(x,y)<1.2||Math.hypot(x,y)>168||pf.some(p=>Math.hypot(p.x-x,p.y-y)<5))continue;pf.push({x,y,art,dreh:(R()-.5)*8,teil:fall.teile[R()*fall.teile.length|0]})}
    return pf}
  // Abstand der gemeldeten Spitze zum nächsten Bildpunkt eines früheren Pfeils (mm)
  function naehe(vor,t,c){let nah=99;if(vor&&t.img){const[x0,y0,x1]=c.roi,w=x1-x0,pm=Math.sqrt(c.area/90792),r=Math.ceil(16*pm),X=Math.round(t.img[0]-x0),Y=Math.round(t.img[1]-y0);
      for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(X+a>=0&&X+a<w&&vor[(Y+b)*w+X+a]===2){const z=Math.hypot(a,b)/pm;if(z<nah)nah=z}}return nah}
  window.echt=async(leer,L)=>{const B=await foto(leer),{w:W,h:Hh}=B,[,g]=leinwand(W,Hh),aus=[];let e=null,vor=null;const wa=new Watcher(B.cal,{state(){},takeout(){},blind(){},dart(t){e={ist:lab(hitAt(t.x,t.y)),conf:t.conf,guess:!!t.guess,nah:naehe(vor,t,wa.cal),kurz:t.kurz}}});
    wa.sure=true;const zeig=d=>{const b=d.map(v=>v+1);e=null;for(let i=0;i<14&&!(e&&wa.quiet>4);i++)wa.feed(i&1?b:d)};for(let i=0;i<7;i++)wa.feed(B.d);
    for(const f of L){g.drawImage((await foto(f)).c,0,0,W,Hh);const d=g.getImageData(0,0,W,Hh).data,h=new Uint8ClampedArray(d);for(let y=Hh*.3|0;y<Hh;y++)h.fill(70,(y*W+(W*.4|0))*4,(y*W+(W*.9|0))*4);vor=wa.em;wa.feed(h);zeig(d);aus.push(e||{ist:'-'})}return aus};
  window.gruppe=async(fall,PF,bild)=>{
    const B0=await foto(fall.schritte[0].leer),{w:W,h:Hh,cal}=B0,ev=[],bilder={},R=rng(fall.korn);let cur=-1,vor=null,lens=[];fall.pfeile=stelle(fall,cal,R);
    const wa=new Watcher(cal,{state(){},takeout(){ev.push({k:'weg',cur})},blind(){ev.push({k:'blind',cur})},dart(t){
      const nah=naehe(vor,t,wa.cal),l=lens.slice().sort((a,b)=>a-b)[lens.length>>1],kurz=l?t.plen/l:1;
      ev.push({k:'dart',cur,x:t.x,y:t.y,conf:t.conf,guess:!!t.guess,frage:t.nah,nah,kurz,img:[...t.img]})}});
    const aufnahme=async(st,n)=>{const B=await foto(st.leer),[c,g]=leinwand(W,Hh);let v=st.schub;g.fillStyle='#222';g.fillRect(0,0,W,Hh);
      const e=[Math.cos(v[2])*v[3],Math.sin(v[2])*v[3]],cx=W/2,cy=Hh/2,G0=[e[0],e[1],-e[1],e[0],cx-e[0]*cx+e[1]*cy+v[0],cy-e[1]*cx-e[0]*cy+v[1]];let G=G0;
      // anderes echtes Foto: grob in dieselbe Lage geschoben, der Rest (andere Blickrichtung, einige Bildpunkte) bleibt
      if(B!==B0){const a=[[0,0],[150,0],[0,150]].map(q=>Vision.map(B.cal.H,...q)),b=[[0,0],[150,0],[0,150]].map(q=>Vision.map(cal.H,...q)),f=[0,1].map(i=>Vision.solve(a.map(q=>[q[0],q[1],1]),b.map(q=>q[i])));G=[f[0][0],f[1][0],f[0][1],f[1][1],f[0][2],f[1][2]]}
      g.setTransform(...G);g.drawImage(B.c,0,0);const L=[];for(let i=0;i<n;i++){const d=fall.pfeile[i],P=await pfeil(PF[d.teil],d.teil);L.push({i,P,...lage(P,B,d)})}
      const ord=[...L].sort((a,b)=>b.weit-a.weit),neu=n-1;let deck=0;
      for(const l of ord){g.setTransform(...G);g.transform(...l.m);g.drawImage(l.P.c,l.P.x0,l.P.y0)}
      // Ist die Spitze des neuen Pfeils von einem früheren verdeckt? Alle davor liegenden Pfeile allein zeichnen und die letzten 5 mm der Nadel abtasten
      if(n>1){const[,g2]=leinwand(W,Hh),z=ord.findIndex(l=>l.i===neu);for(const l of ord.slice(z+1)){g2.setTransform(...l.m);g2.drawImage(l.P.c,l.P.x0,l.P.y0)}
        const f=fall.pfeile[neu],a=L[neu].p,b=B.kam(f.x,f.y,5);let h=0;for(let k=0;k<=8;k++){const x=Math.round(a[0]+(b[0]-a[0])*k/8),y=Math.round(a[1]+(b[1]-a[1])*k/8);if(x>=0&&y>=0&&x<W&&y<Hh&&g2.getImageData(x,y,1,1).data[3]>127)h++}deck=h/9}
      const me=n?L[neu].p:[0,0];return{c,d:g.getImageData(0,0,W,Hh).data,deck,soll:[G[0]*me[0]+G[2]*me[1]+G[4],G[1]*me[0]+G[3]*me[1]+G[5]]}};
    const rausch=d=>{const o=new Uint8ClampedArray(d);for(let i=0,k=R()*1e6|0;i<o.length;i+=4){k=Math.imul(k,1664525)+1013904223|0;const n=((k>>>24)&3)-1.5;o[i]+=n;o[i+1]+=n;o[i+2]+=n}return o};
    const hand=d=>{const o=new Uint8ClampedArray(d);for(let y=Hh*.3|0;y<Hh;y++)for(let x=W*.4|0;x<W*.95;x++){const i=(y*W+x)*4;o[i]=o[i]*.4+60;o[i+1]=o[i+1]*.4+45;o[i+2]=o[i+2]*.4+40}return o};
    const ruhe=d=>{const a=rausch(d),b=rausch(d),n=ev.length;for(let i=0;i<14;i++){wa.feed(i&1?b:a);if(wa.quiet>4&&(ev.length>n||cur<0))break}};
    ruhe((await aufnahme(fall.schritte[0],0)).d);if(!wa.empty)return{id:fall.id,err:'leere Scheibe nicht übernommen'};
    const zeilen=[];for(let s=1;s<=fall.pfeile.length;s++){cur=s-1;const a=await aufnahme(fall.schritte[s],s);vor=wa.em;lens=wa.lens||[];wa.feed(hand(a.d));ruhe(a.d);const f=fall.pfeile[s-1],es=ev.filter(e=>e.cur===cur),e=es.find(e=>e.k==='dart'),h=hitAt(f.x,f.y);
      const z={nr:s,gesetzt:f.art,soll:lab(h),kante:edgeDist(f.x,f.y),deck:a.deck,ist:'-',mehr:es.length-1};if(e){z.ist=lab(hitAt(e.x,e.y));z.mm=Math.hypot(e.x-f.x,e.y-f.y);z.conf=e.conf;z.guess=e.guess;z.nah=e.nah;z.kurz=e.kurz;z.frage=e.frage}else z.grund=es.map(e=>e.k).join()||'nichts';z.ok=z.ist===z.soll;zeilen.push(z);
      if(bild==='alle'||bild==='fehler'&&!z.ok){const[o,g]=leinwand(600,600),r=70;g.drawImage(a.c,a.soll[0]-r,a.soll[1]-r,2*r,2*r,0,0,600,600);const mk=(p,f)=>{g.strokeStyle=f;g.lineWidth=2;g.beginPath();g.arc((p[0]-a.soll[0]+r)*300/r,(p[1]-a.soll[1]+r)*300/r,9,0,7);g.stroke()};mk(a.soll,'#0f6');if(e)mk(e.img,'#f0f');bilder[`${s}-${z.soll}-als-${z.ist}`]=await jpg(o);if(bild==='alle')bilder[s+'-ganz']=await jpg(a.c)}}
    return{id:fall.id,art:fall.art,lage:fall.lage,zeilen,bilder}};
}

// Fälle auswürfeln: Mitte oft an Triple- und Double-Feldern, die Spitzen selbst würfelt stelle()
function faelle(){
  const R=(()=>{let s=KORN>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}})();
  const ORT=[0,0,0,10,10,1,2,11,14],L=[];
  for(let k=0;k<N;k++){const lage=k%4===3?'steil':'schraeg',art=lage==='steil'?(k%8===3?'ruhig':'verschoben'):['ruhig','verschoben','anderes Foto'][k%4],teile=PFEILE.map((p,i)=>i).filter(i=>PFEILE[i].lage===lage);
    const m=R()<.65?[(R()<.8?103:166)+(R()-.5)*10,(ORT[R()*ORT.length|0]*18+(R()-.5)*16)*Math.PI/180]:[20+R()*140,R()*2*Math.PI],mitte=[m[0]*Math.sin(m[1]),m[0]*Math.cos(m[1])];
    const l0=LEER[lage][R()*LEER[lage].length|0],sch=[];for(let s=0;s<4;s++){const vs=s&&art==='verschoben';sch.push({leer:s&&art==='anderes Foto'?LEER[lage].filter(f=>f!==l0)[R()*3|0]:l0,schub:vs?[(R()-.5)*14,(R()-.5)*14,(R()-.5)*.01,1+(R()-.5)*.01]:[0,0,0,1]})}
    L.push({id:'g'+String(k+1).padStart(3,'0'),lage,art,korn:KORN*1000+k,mitte,teile,hinter:[0,R()<.5,R()<.5],schritte:sch})}
  return NUR?L.filter(f=>NUR.split(',').includes(f.id)):L}

const proz=(a,b)=>b?Math.round(a/b*100)+' %':'-';
function bericht(Z){
  const zeig=(n,l)=>{const w=l.filter(z=>!z.ok),still=w.filter(z=>z.conf>=.65);console.log('  '+n.padEnd(28)+String(l.length).padStart(4)+' Pfeile, falsch '+String(w.length).padStart(3)+' ('+proz(w.length,l.length)+'), davon ohne Nachfrage '+String(still.length).padStart(3)+', Sicherheit dabei im Mittel '+(still.length?(still.reduce((s,z)=>s+z.conf,0)/still.length).toFixed(2):'-'))};
  zeig('alle',Z);zeig('erster Pfeil (frei)',Z.filter(z=>z.nr===1));zeig('weitere, Spitze sichtbar',Z.filter(z=>z.nr>1&&z.deck<.5));zeig('weitere, Spitze verdeckt',Z.filter(z=>z.deck>=.5));
  for(const a of['ruhig','verschoben','anderes Foto'])zeig('Kamera '+a,Z.filter(z=>z.art===a));for(const a of['schraeg','steil'])zeig('Lage '+a,Z.filter(z=>z.lage===a));
  console.log('  nicht gelesen: '+Z.filter(z=>z.ist==='-').length+', als geschätzt gemeldet: '+Z.filter(z=>z.guess).length);
  // Nachfrage: nötig = Lesung falsch, unnötig = Lesung richtig. Nicht gelesene Pfeile kann keine Nachfrage retten, sie zählen als still falsch
  const regel=(n,f)=>{const q=Z.filter(z=>z.ist!=='-'&&f(z)),gut=q.filter(z=>!z.ok).length,falsch=Z.filter(z=>!z.ok).length;console.log('  '+n.padEnd(44)+'fragt '+String(q.length).padStart(3)+' von '+Z.length+' ('+proz(q.length,Z.length)+'), nötig '+String(gut).padStart(3)+', unnötig '+String(q.length-gut).padStart(3)+', bleibt still falsch '+String(falsch-gut).padStart(3))};
  console.log('\nNachfrage-Regeln:');for(const s of[.5,.65,.75,.8,.85,.9,.95])regel('Sicherheit unter '+s+(s===.65?' (heute)':''),z=>z.conf<s);
  // So fragt die App (CamFrage in js/einwerfen.js), mit der gelernten Grenze am Start und an beiden Enden
  for(const[n,g]of[['am wenigsten',1.2],['Start',1.5],['am meisten',4]])regel(`App, ${n}: näher als ${g} mm, feste Regel`,z=>z.conf<.65||z.nah<g||z.nah<5&&z.kurz<.8);
  regel('Spitze wirklich verdeckt (Wunschregel)',z=>z.conf<.65||z.deck>=.5);for(const m of[1,1.5,2,3,4,5,6,8])regel(`heute, oder früherer Pfeil näher als ${m} mm`,z=>z.conf<.65||z.nah<m);
}

async function seite(br,code){const p=await(await br.newContext()).newPage();p.on('pageerror',e=>console.log('Seitenfehler:',e.message));
  await p.route('**/__foto/*',r=>r.fulfill({body:fs.readFileSync(path.join(REAL,path.basename(r.request().url()))),contentType:'image/jpeg'}));await p.route('**/__leer.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'}));
  await p.goto(new URL('__leer.html',URL0).href);await p.addScriptTag({content:'window.__max='+GROSS+';'+code+'\n;('+imBrowser+')()'});return p}
async function echte(code){const br=await chromium.launch(),p=await seite(br,code);
  for(const f of fs.readdirSync(REAL).filter(f=>/^(runde|abend)\d+\.json$/.test(f)).sort()){const j=JSON.parse(fs.readFileSync(path.join(REAL,f),'utf8'));let r;try{r=await p.evaluate(([l,L])=>echt(l,L),[j.leer,j.pfeile.map(q=>q.bild)])}catch(x){console.log(f+': '+x.message.slice(0,120));continue}
    r.forEach((z,i)=>console.log(`  ${f.replace('.json','')} Pfeil ${i+1}: ${j.pfeile[i].feld} gelesen ${z.ist}, Sicherheit ${z.conf?.toFixed(2)}, früherer Pfeil ${z.nah<99?z.nah.toFixed(1)+' mm':'nicht'} an der Spitze${z.guess?', geschätzt':''}${z.conf<.65||z.nah<1.5||z.nah<5&&z.kurz<.8?', App fragt nach':''}`))}
  // Runde 8 noch einmal mit dem echten Leerbild: erst zwei Pfeile auf einmal, dann der dritte, dessen Spitze hinter dem zweiten steckt
  if(fs.existsSync(path.join(REAL,'r8p3.jpg'))){const r=(await p.evaluate(()=>echt('r8leer.jpg',['r8p2.jpg','r8p3.jpg'])))[1];console.log(`  Runde 8 mit echtem Leerbild: 1 gelesen ${r.ist}, Sicherheit ${r.conf?.toFixed(2)}, früherer Pfeil ${r.nah?.toFixed(1)} mm an der Spitze`)}
  await br.close()}

(async()=>{const T=Date.now();
  const fehlt=[...new Set([...PFEILE.flatMap(p=>[p.bild,p.leer]),...Object.values(LEER).flat()])].filter(f=>!fs.existsSync(path.join(REAL,f)));if(fehlt.length){console.log('ÜBERSPRUNGEN: private Fotos fehlen ('+fehlt.length+'), nichts geprüft');process.exit(77)}
  try{execFileSync('git',['check-ignore','-q',path.join(ZIEL,'x.jpg')],{cwd:__dirname})}catch(e){console.error('Abbruch: Zielordner ist nicht von git ausgeschlossen');process.exit(2)}
  const html=await(await fetch(URL0)).text(),a=html.indexOf('/* ---------- Scheibe'),e=html.indexOf('/* ---------- ENDE ERKENNUNG');if(a<0||e<a)throw Error('Erkennungsblock nicht gefunden');
  if(A.includes('--echt')){await echte(html.slice(a,e));return}
  const L=faelle(),erg=new Array(L.length);let next=0;const br=await chromium.launch({args:['--disable-gpu','--disable-accelerated-2d-canvas']});
  await Promise.all([...Array(Math.min(JOBS,L.length))].map(async()=>{const p=await seite(br,html.slice(a,e));
    while(next<L.length){const i=next++;try{erg[i]=await p.evaluate(([f,P,b])=>gruppe(f,P,b),[L[i],PFEILE,BILD?(i<BILD?'alle':'fehler'):null])}catch(x){erg[i]={id:L[i].id,err:x.message.slice(0,200)}}}}));
  await br.close();fs.mkdirSync(ZIEL,{recursive:true});
  const Z=[];for(const r of erg){if(r.err){console.log(r.id+': '+r.err);continue}for(const[n,b]of Object.entries(r.bilder))fs.writeFileSync(path.join(ZIEL,r.id+'-'+n+'.jpg'),Buffer.from(b,'base64'));for(const z of r.zeilen)Z.push({id:r.id,art:r.art,lage:r.lage,...z})}
  console.log(`${erg.filter(r=>!r.err).length} Gruppen, Korn ${KORN}, ${Math.round((Date.now()-T)/1000)} s\n`);bericht(Z);
  const alt=arg('vergleich',null);if(alt){const O=Object.fromEntries(JSON.parse(fs.readFileSync(alt,'utf8')).map(z=>[z.id+z.nr,z]));const b=Z.filter(z=>z.ok&&O[z.id+z.nr]&&!O[z.id+z.nr].ok),s=Z.filter(z=>!z.ok&&O[z.id+z.nr]?.ok);console.log(`\nVergleich: neu richtig ${b.length}, neu falsch ${s.length}`+s.slice(0,12).map(z=>`\n  ${z.id} Pfeil ${z.nr}: ${z.soll} als ${z.ist}`).join(''))}
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(Z));
})().catch(e=>{console.error(e);process.exit(2)});
