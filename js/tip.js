/* Tip: genaue Pfeilspitze aus Vorher/Nachher-Bild.
   Klassisches Script, globales Objekt Tip, keine Abhängigkeiten. Läuft im Browser und in Node.

   Tip.locate({a,b,w,h,inv,foot,box,gain,empty,center,thr})
     a,b    Vorher-/Nachher-Bild, RGBA (Länge w*h*4, z. B. ImageData.data) oder Graustufen (Länge w*h)
     w,h    Bildgröße
     inv    Homographie Bild -> Scheibe (9 Zahlen, wie cal.inv in Vision; Scheibe in mm, Mitte 0, y nach oben)
     foot   optional: Fußpunkt der Kamera auf der Scheibe in mm (cal.foot); dorthin zeigt die Spitze
     box    optional: Suchbereich [x0,y0,x1,y1] im Bild (z. B. cal.roi)
     gain   optional: Helligkeitsausgleich je Kanal [r,g,b] für b (z. B. D.g aus Vision.diff)
     empty  optional: Bild der leeren Scheibe; damit wird erkannt, ob die Spitze hinter einem alten Pfeil steckt
     center optional: Scheibenmitte im Bild [x,y] (nur Notbehelf für die Richtung, wenn foot fehlt)
   Ergebnis null oder {x,y (mm), img:[x,y] (Bildpunkt der Spitze), conf 0..1 (geschätzte Wahrscheinlichkeit Fehler < 2 mm),
     sigma (mm, erwarteter Fehler), field:{n,m,label,dist,alt}, unsure (nachfragen!), occluded (Spitze hinter altem Pfeil), len (mm), ms}
   unsure = verdeckt oder Grenzabstand < max(1 mm, 0,8·sigma): dann field.label oder field.alt.label zur Auswahl anbieten.
   Verfahren: Vorlauf grenzt den neuen Pfeil ein -> RANSAC-Linie mit größter abgedeckter Länge (schlanke Teile statt breiter Flight)
   -> Richtung über Kamerafußpunkt und Breite -> Feinachse (gewichtete Hauptachse der vorderen Hälfte, volle Auflösung)
   -> Liniendetektor entlang der Achse, Rauschschwelle von Parallel-Linien -> Ende der Spitze per Rampen-Extrapolation (Subpixel)
   -> halber Spitzendurchmesser abgezogen. Schatten werden über den Farbrest nach bestem Helligkeitsfaktor unterdrückt.
   Tip.field(x,y) -> {n,m,label,dist (mm zur nächsten Feldgrenze),alt:{n,m,label} jenseits dieser Grenze}
*/
(function(root){
'use strict';
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const RING={bull:6.35,outer:15.9,t1:99,t2:107,d1:162,d2:170};
const map=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]};

function hit(x,y){
  const r=Math.hypot(x,y);
  if(r<=RING.bull)return{n:25,m:2};if(r<=RING.outer)return{n:25,m:1};if(r>RING.d2)return{n:0,m:0};
  const a=(Math.atan2(x,y)*180/Math.PI+369)%360,n=ORDER[Math.floor(a/18)%20];
  return{n,m:r>=RING.d1?2:r>=RING.t1&&r<=RING.t2?3:1};
}
const label=d=>!d.m?'0':d.n===25?(d.m===2?'Bull':'25'):(d.m===3?'T':d.m===2?'D':'')+d.n;

// Feld und Abstand zur nächsten Grenze (Ring oder Draht), dazu das Feld auf der anderen Seite
function field(x,y){
  const r=Math.hypot(x,y),h=hit(x,y);let dist=1e9,ax=x,ay=y;
  for(const q of[RING.bull,RING.outer,RING.t1,RING.t2,RING.d1,RING.d2]){const d=Math.abs(r-q);if(d<dist){dist=d;const k=r>1e-6?(q+(q>r?.6:-.6))/r:0;ax=x*k;ay=y*k}}
  if(r>RING.outer&&r<RING.d2+1){const a=(Math.atan2(x,y)*180/Math.PI+369)%18,da=Math.min(a,18-a),d=r*Math.sin(da*Math.PI/180);
    if(d<dist){dist=d;const t=Math.atan2(x,y)+(a<9?-1:1)*(da*Math.PI/180+.6/r);ax=r*Math.sin(t);ay=r*Math.cos(t)}}
  const alt=hit(ax,ay);
  return{n:h.n,m:h.m,label:label(h),dist,alt:{n:alt.n,m:alt.m,label:label(alt)}};
}

/* Unterschied eines Bildpunkts, Schatten unterdrückt.
   Schatten = reine Abdunklung (Faktor .38..0.97, Farbe bleibt): bewertet wird nur der Rest nach bestem Helligkeitsfaktor. */
function makeDiff(o){
  const{a,b,w}=o,rgba=a.length>=w*o.h*4,g=o.gain||[1,1,1],st=o.st||{nz:0,cut:0};
  if(!rgba){const gg=g[1]||1;return(x,y)=>{const i=y*w+x;return Math.abs(a[i]-b[i]*gg)}}
  const val=(r0,g0,b0,r1,g1,b1)=>{
    const raw=Math.max(Math.abs(r0-r1),Math.abs(g0-g1),Math.abs(b0-b1));
    if(raw<st.cut)return raw; // unverändert: billiger Ausstieg
    const aa=r0*r0+g0*g0+b0*b0+1,k=(r0*r1+g0*g1+b0*b1)/aa;
    if(k<.38||k>.97)return raw;
    const res=Math.max(Math.abs(r1-k*r0),Math.abs(g1-k*g0),Math.abs(b1-k*b0));
    return Math.min(raw,res*1.6)};
  const at=(x,y)=>{const i=(y*w+x)*4;return val(a[i],a[i+1],a[i+2],b[i]*g[0],b[i+1]*g[1],b[i+2]*g[2])};
  at.val=val;return at;
}
// bilineare Abtastung des Unterschieds an Subpixel-Stellen
function makeSampler(o){
  const{a,b,w,h}=o,rgba=a.length>=w*h*4,g=o.gain||[1,1,1],D=makeDiff(o);
  if(!rgba)return(x,y)=>{const X=Math.floor(x),Y=Math.floor(y);if(X<0||Y<0||X>=w-1||Y>=h-1)return 0;const fx=x-X,fy=y-Y,i=Y*w+X,
    f=(im,k)=>im[k]*(1-fx)*(1-fy)+im[k+1]*fx*(1-fy)+im[k+w]*(1-fx)*fy+im[k+w+1]*fx*fy;return Math.abs(f(a,i)-f(b,i)*g[1])};
  return(x,y)=>{const X=Math.floor(x),Y=Math.floor(y);if(X<0||Y<0||X>=w-1||Y>=h-1)return 0;const fx=x-X,fy=y-Y,i=(Y*w+X)*4,W4=w*4,
    c00=(1-fx)*(1-fy),c10=fx*(1-fy),c01=(1-fx)*fy,c11=fx*fy,
    f=(im,k)=>im[k]*c00+im[k+4]*c10+im[k+W4]*c01+im[k+W4+4]*c11;
    return D.val(f(a,i),f(a,i+1),f(a,i+2),f(b,i)*g[0],f(b,i+1)*g[1],f(b,i+2)*g[2])};
}
// Helligkeitsausgleich aus Stichproben (Belichtungsautomatik)
function estGain(o,box){
  const{a,b,w,h}=o,rgba=a.length>=w*h*4;if(!rgba)return[1,1,1];
  const[x0,y0,x1,y1]=box,g=[1,1,1],st=Math.max(4,Math.round(Math.sqrt((x1-x0)*(y1-y0)/1500)));
  for(let c=0;c<3;c++){const r=[];for(let y=y0;y<y1;y+=st)for(let x=x0;x<x1;x+=st){const i=(y*w+x)*4+c;if(a[i]>40&&a[i]<235&&b[i]>25)r.push(a[i]/b[i])}
    r.sort((p,q)=>p-q);if(r.length>40)g[c]=Math.min(1.4,Math.max(.7,r[r.length>>1]))}
  return g;
}
// gewichtete Hauptachse
function pca(P,Wt,sel){let sw=0,mx=0,my=0;for(let i=0;i<Wt.length;i++){if(sel&&!sel[i])continue;const q=Wt[i];sw+=q;mx+=q*P[2*i];my+=q*P[2*i+1]}
  if(sw<=0)return null;mx/=sw;my/=sw;let A=0,B=0,C=0;
  for(let i=0;i<Wt.length;i++){if(sel&&!sel[i])continue;const q=Wt[i],u=P[2*i]-mx,v=P[2*i+1]-my;A+=q*u*u;B+=q*u*v;C+=q*v*v}
  const t=.5*Math.atan2(2*B,A-C),l1=(A+C)/2+Math.hypot((A-C)/2,B),l2=(A+C)/2-Math.hypot((A-C)/2,B);
  return{mx,my,dx:Math.cos(t),dy:Math.sin(t),l1:l1/sw,l2:Math.max(0,l2/sw),sw}}

function locate(o){
  const t0=(typeof performance!=='undefined'?performance:Date).now();
  const{w,h,inv}=o;
  const box=o.box?[Math.max(1,o.box[0]|0),Math.max(1,o.box[1]|0),Math.min(w-2,o.box[2]|0),Math.min(h-2,o.box[3]|0)]:[1,1,w-2,h-2];
  if(!o.gain)o={...o,gain:estGain(o,box)};o={...o,st:{nz:0,cut:0}};
  const D=makeDiff(o),S=2;let[x0,y0,x1,y1]=box;
  // Rauschschwelle aus Stichproben
  let thr=o.thr||24,nz=0;{const sm=[],W=x1-x0,Hh=y1-y0;for(let k=0;k<800;k++){const x=x0+((k*7919)%W),y=y0+((k*104729)%Hh);sm.push(D(x,y))}sm.sort((p,q)=>p-q);nz=sm[400];o.st.nz=nz*1.3;thr=Math.max(thr,Math.min(70,nz*1.48*4.2))}
  // 1) grobes Raster: veränderte Punkte sammeln
  const thrG=o.thrG||Math.max(14,Math.min(45,nz*3));o.st.cut=Math.min(10,thrG);
  // Vorlauf: versetztes Raster (Zeilen 2 px, Spalten 4 px, abwechselnd verschoben: trifft jede 2 px breite Linie) in 16-px-Blöcken; größte Blockgruppe (Lücken bis 3 Blöcke) plus weitere deutliche Gruppen begrenzen den Suchbereich
  {const B=16,bw=Math.ceil((x1-x0)/B),bh=Math.ceil((y1-y0)/B),bc=new Uint8Array(bw*bh);
    for(let y=y0,r=0;y<y1;y+=2,r++){const by=((y-y0)/B)|0;for(let x=x0+(r&1)*2;x<x1;x+=4){const v=D(x,y);if(v>=thrG){const k=by*bw+(((x-x0)/B)|0);bc[k]=Math.min(250,bc[k]+(v>=thrG*1.6?2:1))}}}
    const lab=new Int32Array(bw*bh).fill(-1),grp=[];
    for(let st=0;st<bc.length;st++){if(bc[st]<2||lab[st]>=0)continue;const q=[st],g={n:0,x0:1e9,y0:1e9,x1:-1,y1:-1};lab[st]=grp.length;
      for(let hd=0;hd<q.length;hd++){const c=q[hd],X=c%bw,Y=(c/bw)|0;g.n+=bc[c];if(X<g.x0)g.x0=X;if(X>g.x1)g.x1=X;if(Y<g.y0)g.y0=Y;if(Y>g.y1)g.y1=Y;
        for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const a=X+dx,b=Y+dy;if(a<0||b<0||a>=bw||b>=bh)continue;const e=b*bw+a;if(bc[e]>=2&&lab[e]<0){lab[e]=grp.length;q.push(e)}}}
      grp.push(g)}
    if(!grp.length)return null;let gb=grp[0];for(const g of grp)if(g.n>gb.n)gb=g;
    // weitere deutliche Gruppen dazunehmen (Spitze kann durch dunkles Barrel auf dunklem Grund abgetrennt sein)
    gb={...gb};for(const g of grp)if(g.n>=Math.max(4,gb.n*.04)){gb.x0=Math.min(gb.x0,g.x0);gb.y0=Math.min(gb.y0,g.y0);gb.x1=Math.max(gb.x1,g.x1);gb.y1=Math.max(gb.y1,g.y1)}
    const m=24;x0=Math.max(box[0],x0+gb.x0*B-m);y0=Math.max(box[1],y0+gb.y0*B-m);x1=Math.min(box[2],box[0]+(gb.x1+1)*B+m);y1=Math.min(box[3],box[1]+(gb.y1+1)*B+m)}
  const gw=Math.ceil((x1-x0)/S),gh=Math.ceil((y1-y0)/S),gv=new Uint8Array(gw*gh);let cnt=0;
  for(let gy=0;gy<gh;gy++){const y=y0+gy*S;for(let gx=0;gx<gw;gx++){const v=D(x0+gx*S,y);if(v>=thrG){gv[gy*gw+gx]=Math.min(255,v);cnt++}}}
  if(cnt<12)return null;
  // Einzelpunkte (Rauschen) verwerfen
  const P=[],Wt=[];
  for(let gy=1;gy<gh-1;gy++)for(let gx=1;gx<gw-1;gx++){const k=gy*gw+gx;if(!gv[k])continue;let n=0;
    for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)if((xx||yy)&&gv[k+yy*gw+xx])n++;
    if(n>=2){P.push(x0+gx*S,y0+gy*S);Wt.push(Math.min(gv[k],160))}}
  const N=Wt.length;if(N<10)return null;
  // 2) RANSAC: längste schlanke Linie (Spitze+Barrel+Schaft), unabhängig von Resten anderer Pfeile
  let seed=N*7919+cnt;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  // Bewertung nach abgedeckter Länge (belegte 2-px-Abschnitte), nicht nach Masse: sonst gewinnt die breite Flight
  let best=null,bs=-1;const band=3.2,span=Math.ceil(Math.hypot(x1-x0,y1-y0)/2)+2,stamp=new Uint16Array(span*2+4);let gen=0;
  for(let it=0;it<90;it++){const i=(rnd()*N)|0,j=(rnd()*N)|0;if(i===j)continue;
    let dx=P[2*j]-P[2*i],dy=P[2*j+1]-P[2*i+1];const L=Math.hypot(dx,dy);if(L<8)continue;dx/=L;dy/=L;gen++;
    let sc=0,sw=0;for(let k=0;k<N;k++){const u=P[2*k]-P[2*i],v=P[2*k+1]-P[2*i+1],d=Math.abs(u*dy-v*dx);if(d>=band)continue;sw+=Wt[k];
      const bi=((u*dx+v*dy)/2+span+.5)|0;if(stamp[bi]!==gen){stamp[bi]=gen;sc++}}
    sc+=sw*1e-5;if(sc>bs){bs=sc;best={mx:P[2*i],my:P[2*i+1],dx,dy}}}
  if(!best)return null;
  let L=best;const sel=new Uint8Array(N);
  for(let rep=0;rep<3;rep++){const bw=rep<2?5:4;for(let k=0;k<N;k++){const u=P[2*k]-L.mx,v=P[2*k+1]-L.my;sel[k]=Math.abs(v*L.dx-u*L.dy)<bw?1:0}
    const Q=pca(P,Wt,sel);if(!Q)break;if(Q.dx*L.dx+Q.dy*L.dy<0){Q.dx*=-1;Q.dy*=-1}L=Q}
  // 3) zusammenhängender Abschnitt entlang der Achse (Flight inklusive), Lücken bis 70 px überbrücken (dunkles Barrel auf dunklem Grund)
  const wide=16,ss=[],ww=[];let smin=1e9,smax=-1e9;
  for(let k=0;k<N;k++){const u=P[2*k]-L.mx,v=P[2*k+1]-L.my,o2=Math.abs(v*L.dx-u*L.dy);if(o2>wide)continue;const s=u*L.dx+v*L.dy;ss.push(s,o2);ww.push(Wt[k]);if(s<smin)smin=s;if(s>smax)smax=s}
  const nb=Math.ceil((smax-smin)/2)+1,hist=new Float32Array(nb),thin=new Float32Array(nb);
  for(let k=0;k<ww.length;k++){const bi=((ss[2*k]-smin)/2)|0;hist[bi]+=ww[k];if(ss[2*k+1]<4)thin[bi]+=ww[k]}
  let c0=0;{let bv=-1;for(let i=0;i<nb;i++)if(thin[i]>bv){bv=thin[i];c0=i}}
  let lo=c0,hi=c0;{let gap=0;for(let i=c0;i<nb;i++){if(hist[i]>0){hi=i;gap=0}else if(++gap>35)break}gap=0;for(let i=c0;i>=0;i--){if(hist[i]>0){lo=i;gap=0}else if(++gap>35)break}}
  const sLo=smin+lo*2,sHi=smin+hi*2+2,len=sHi-sLo;if(len<10)return null;
  // 4) Richtung: Spitze zeigt zum Kamerafußpunkt und läuft schmal aus
  const toMM=s=>map(inv,L.mx+L.dx*s,L.my+L.dy*s);
  let widthLo=0,widthHi=0,nLo=0,nHi=0;
  for(let k=0;k<ww.length;k++){const s=ss[2*k];if(s<sLo||s>sHi)continue;if(s<sLo+len*.3){widthLo+=ss[2*k+1]*ww[k];nLo+=ww[k]}else if(s>sHi-len*.3){widthHi+=ss[2*k+1]*ww[k];nHi+=ww[k]}}
  const mLo=nLo?widthLo/nLo:0,mHi=nHi?widthHi/nHi:0;
  let vote=(mLo-mHi)/Math.max(1,mLo+mHi)*2+(nLo-nHi)/Math.max(1,nLo+nHi); // >0: hohes Ende schmal -> Spitze oben
  if(o.foot){const A=toMM(sLo),B=toMM(sHi),da=Math.hypot(A[0]-o.foot[0],A[1]-o.foot[1]),db=Math.hypot(B[0]-o.foot[0],B[1]-o.foot[1]);vote+=Math.max(-3,Math.min(3,(da-db)/12))}
  else if(o.center){const da=Math.hypot(L.mx+L.dx*sLo-o.center[0],L.my+L.dy*sLo-o.center[1]),db=Math.hypot(L.mx+L.dx*sHi-o.center[0],L.my+L.dy*sHi-o.center[1]);vote+=(da-db)/Math.max(20,len)}
  const dir=vote>=0?1:-1,dirConf=Math.min(1,Math.abs(vote)/1.5);
  let tipS=dir>0?sHi:sLo;
  // 5) Feinachse in voller Auflösung aus der schlanken vorderen Hälfte (Spitze+Barrel), gewichtet mit dem Unterschied
  const smp=makeSampler(o);
  let ax={x:L.mx+L.dx*tipS,y:L.my+L.dy*tipS,dx:L.dx*dir,dy:L.dy*dir}; // Ursprung an der Spitze, Richtung nach außen
  for(let rep=0;rep<3;rep++){
    const FP=[],FW=[],reach=Math.min(len*.55,90),bw=[7,4.5,3][rep];
    for(let s=-reach;s<=2;s+=1)for(let q=-bw;q<=bw;q+=1){const x=Math.round(ax.x+ax.dx*s-ax.dy*q),y=Math.round(ax.y+ax.dy*s+ax.dx*q);if(x<1||y<1||x>=w-1||y>=h-1)continue;
      const v=D(x,y);if(v<thr)continue;FP.push(x,y);FW.push(v)}
    if(FW.length<12)break;const Q=pca(FP,FW);if(!Q)break;let qx=Q.dx,qy=Q.dy;if(qx*ax.dx+qy*ax.dy<0){qx=-qx;qy=-qy}
    if(qx*ax.dx+qy*ax.dy<(rep?.98:.9))break; // keine große Drehung zulassen
    const s0=(ax.x-Q.mx)*qx+(ax.y-Q.my)*qy;ax={x:Q.mx+qx*s0,y:Q.my+qy*s0,dx:qx,dy:qy}}
  // Achsenschärfe: Querstreuung der vorderen Hälfte
  let perpRMS=0;{let s2=0,sw=0;for(let s=-Math.min(len*.4,50);s<=0;s+=2)for(let q=-4;q<=4;q+=1){const v=smp(ax.x+ax.dx*s-ax.dy*q,ax.y+ax.dy*s+ax.dx*q);if(v<thr)continue;s2+=v*q*q;sw+=v}perpRMS=sw?Math.sqrt(s2/sw):9}
  // 6) Profil entlang der Achse über die Spitze hinaus (Schritt 0,25 px), leicht geglättet
  const step=.25,from=-Math.min(30,len*.5),to=70,np=Math.round((to-from)/step)+1,raw=new Float32Array(np),prof=new Float32Array(np);
  // Liniendetektor: Maximum auf der Mittellinie minus Umgebung (hebt Rauschen und flächige Änderungen auf)
  const det=(s,off)=>{const cx=ax.x+ax.dx*s,cy=ax.y+ax.dy*s,nx=-ax.dy,ny=ax.dx;let m=0;for(let q=off-1.25;q<=off+1.26;q+=.625){const v=smp(cx+nx*q,cy+ny*q);if(v>m)m=v}
    const sur=(smp(cx+nx*(off-3.5),cy+ny*(off-3.5))+smp(cx+nx*(off+3.5),cy+ny*(off+3.5))+smp(cx+nx*(off-4.5),cy+ny*(off-4.5))+smp(cx+nx*(off+4.5),cy+ny*(off+4.5)))/4;return m-sur};
  for(let i=0;i<np;i++)raw[i]=det(from+i*step,0);
  for(let i=0;i<np;i++){let a=0,n=0;for(let k=Math.max(0,i-3);k<=Math.min(np-1,i+3);k++){a+=raw[k];n++}prof[i]=a/n}
  const idx=s=>Math.max(0,Math.min(np-1,Math.round((s-from)/step)));
  // Rauschpegel des Detektors auf parallelen Linien neben dem Pfeil
  let thrC;{const t=[];for(let s=from;s<=to;s+=1.75){for(const off of[-9,9]){let a=0;for(let k=-1;k<=1;k++)a+=det(s+k*.5,off);t.push(a/3)}}t.sort((p,q)=>p-q);
    const med=t[t.length>>1],mad=t[(t.length*.75)|0]-med;thrC=Math.max(6,Math.min(40,med+4*Math.max(1,mad)))}
  // letztes verändertes Stück (Lücken bis 3 px, z. B. Draht)
  let last=null,gaps=0;{let gap=0;for(let s=-Math.min(12,len*.2);s<=to;s+=step){if(prof[idx(s)]>thrC){if(gap>.6)gaps++;last=s;gap=0}else if((gap+=step)>3&&last!==null)break}}
  if(last===null){for(let s=-6;s>=from;s-=step)if(prof[idx(s)]>thrC){last=s;break}}
  if(last===null)last=0;
  // Hintergrund jenseits der Spitze
  let bg;{const t=[];for(let s=last+3;s<=Math.min(to,last+12);s+=step)t.push(prof[idx(s)]);t.sort((p,q)=>p-q);bg=t.length?t[t.length>>1]:0}
  // Pegel kurz vor dem Ende
  let lev;{const t=[];for(let s=last-8;s<=last-2;s+=step)t.push(prof[idx(s)]);t.sort((p,q)=>p-q);lev=t.length?t[(t.length*.7)|0]:prof[idx(last)]}
  // auslaufende Rampe (Kegel der Spitze + Unschärfe): Gerade durch den Abfall, Schnitt mit dem Hintergrund
  let edge=last,rampOK=0;{let sx=0,sy=0,sxx=0,sxy=0,n=0;const hiV=bg+.8*(lev-bg),loV=bg+.15*(lev-bg);
    for(let s=last-8;s<=last+1;s+=step){const v=prof[idx(s)];if(v>hiV||v<loV)continue;sx+=s;sy+=v;sxx+=s*s;sxy+=s*v;n++}
    if(n>=4){const sl=(n*sxy-sx*sy)/(n*sxx-sx*sx),ic=(sy-sl*sx)/n;if(sl<0){const z=(bg+.5*(lev-bg)-ic)/sl;if(z>last-2&&z<last+3){edge=z;rampOK=1}}}}
  const contrast=(lev-bg)/(thrC*3);
  // Spitze steckt mit vollem Durchmesser (~2,3 mm) in der Scheibe: Bildende liegt einen Radius hinter dem Einstichpunkt
  {const m0=map(inv,ax.x+ax.dx*edge,ax.y+ax.dy*edge),m1=map(inv,ax.x+ax.dx*(edge+1),ax.y+ax.dy*(edge+1)),mmA=Math.hypot(m1[0]-m0[0],m1[1]-m0[1])||1;edge-=Math.min(1.5,(o.tipR??1)/mmA)}
  const tx=ax.x+ax.dx*edge,ty=ax.y+ax.dy*edge,mm=map(inv,tx,ty);
  // mm je Bildpunkt an der Spitze (für Streuung)
  const p1=map(inv,tx+1,ty),p2=map(inv,tx,ty+1),mmpx=Math.sqrt((Math.hypot(p1[0]-mm[0],p1[1]-mm[1])**2+Math.hypot(p2[0]-mm[0],p2[1]-mm[1])**2)/2);
  // Länge in mm (sichtbar) zur Plausibilität
  const fl=dir>0?toMM(sLo):toMM(sHi),lenMM=Math.hypot(fl[0]-mm[0],fl[1]-mm[1]);
  // 7) verdeckt? Spitze endet an einem alten Pfeil (nur mit Bild der leeren Scheibe prüfbar)
  let occluded=false;
  if(o.empty){const E=makeSampler({...o,a:o.empty,b:o.a});let hitOld=0,n=0;for(let s=1;s<=5;s+=1)for(let q=-1;q<=1;q++){n++;if(E(tx+ax.dx*s-ax.dy*q,ty+ax.dy*s+ax.dx*q)>thrG)hitOld++}occluded=hitOld>n*.3}
  // Sicherheit: erwarteter Fehler (Median, mm) aus Merkmalen, Gewichte per Ausgleichsrechnung am Prüfstand test/tip.js bestimmt.
  // Stärkste Warnzeichen: überbrückte Lücke vor der Spitze, keine saubere Rampe, wenig Kontrast, grobe Auflösung (mm/px), kurzer Pfeil im Bild.
  const lnS=-1.242+.613*(gaps>0?1:0)-.34*rampOK-.136*Math.log(Math.max(.2,contrast))+.777*mmpx+.201*60/Math.max(20,len)+.089*perpRMS+.644*thrC/10+(1-dirConf)*.8;
  const sigma=Math.exp(lnS)+(occluded?6:0);
  const Phi=z=>1/(1+Math.exp(-1.702*z)); // Normalverteilung, Näherung
  const conf=Math.max(0,Math.min(1,Phi((Math.log(2)-Math.log(sigma))/.85))); // Wahrscheinlichkeit Fehler < 2 mm
  const f=field(mm[0],mm[1]);
  const unsure=occluded||f.dist<Math.max(1,.8*sigma);
  const t1=(typeof performance!=='undefined'?performance:Date).now();
  return{x:mm[0],y:mm[1],img:[tx,ty],conf,sigma,field:f,unsure,occluded,len:lenMM,size:N*S*S/Math.max(1,(x1-x0)*(y1-y0)),ms:t1-t0,
    dbg:{ax,thrC,rampOK,gaps,lenPx:len,lenMM,perpRMS,contrast,dirConf,thr,mmpx,lev,bg,mLo,mHi,nLo,nHi,sLo,sHi,vote,edge}};
}

const Tip={locate,field,hit,label,map,ORDER,RING};
root.Tip=Tip;if(typeof module!=='undefined'&&module.exports)module.exports=Tip;
})(typeof window!=='undefined'?window:globalThis);
