/* Prüfstand Treffererkennung: Bildgenerator. Läuft im Browser (Canvas für Scheibentextur und JPEG).
   Koordinaten: Scheibe in mm, Mitte 0, x nach rechts, y nach oben, z aus der Scheibe heraus zum Werfer.
   Der Fall (spec) wird in Node von scenarios.js vollständig festgelegt; hier wird er nur gezeichnet. */
(function(root){
'use strict';
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const RING={bull:6.35,outer:15.9,t1:99,t2:107,d1:162,d2:170,board:225.5};
const rng=seed=>{let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const V3={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const n=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/n,a[1]/n,a[2]/n]}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- Kamera mit leichter Objektivverzeichnung ---------- */
function camera(c,W,H){
  const a=c.az*Math.PI/180,e=c.el*Math.PI/180,ro=(c.roll||0)*Math.PI/180;
  const tgt=c.target||[0,0,0];
  const C=[tgt[0]+c.dist*Math.sin(a)*Math.cos(e),tgt[1]+c.dist*Math.sin(e),tgt[2]+c.dist*Math.cos(a)*Math.cos(e)];
  const fw=V3.norm(V3.sub(tgt,C));
  let r=V3.norm(V3.cross(fw,[0,1,0]));let u=V3.cross(r,fw);
  const r2=V3.add(V3.mul(r,Math.cos(ro)),V3.mul(u,Math.sin(ro))),u2=V3.add(V3.mul(r,-Math.sin(ro)),V3.mul(u,Math.cos(ro)));r=r2;u=u2;
  const F=(W/2)/Math.tan(c.hfov*Math.PI/360),k1=c.k1||0,cx=W/2+(c.pp?c.pp[0]:0),cy=H/2+(c.pp?c.pp[1]:0),N=Math.max(W,H)/2;
  const cam={C,fw,r,u,F,k1,W,H,
    // 3D -> Bildpunkt (mit Verzeichnung), z = Tiefe
    proj(P){const d=V3.sub(P,C),z=V3.dot(d,fw);let x=F*V3.dot(d,r)/z,y=-F*V3.dot(d,u)/z;
      const q=(x*x+y*y)/(N*N),k=1+k1*q;return[cx+x*k,cy+y*k,z]},
    // Bildpunkt -> Strahl (Verzeichnung per Newton zurückgerechnet)
    ray(px,py){let xd=px-cx,yd=py-cy,x=xd,y=yd;for(let i=0;i<4;i++){const q=(x*x+y*y)/(N*N);x=xd/(1+k1*q);y=yd/(1+k1*q)}
      return V3.norm([fw[0]+(x*r[0]-y*u[0])/F,fw[1]+(x*r[1]-y*u[1])/F,fw[2]+(x*r[2]-y*u[2])/F])}};
  return cam;
}

/* ---------- Scheibentextur (mm -> Pixel), einmal je Aussehen ---------- */
const TEX={};
function boardTexture(look){
  const key=JSON.stringify(look);if(TEX[key])return TEX[key];
  const S=4,T=2048,c0=T/2;// 4 px je mm, deckt ±256 mm
  const cv=new OffscreenCanvas(T,T),g=cv.getContext('2d');
  const R=rng(look.seed||1),P=(x,y)=>[c0+x*S,c0-y*S];
  const col=a=>`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`;
  const pal=look.pal||{dark:[24,23,21],light:[226,208,165],red:[190,36,36],green:[22,118,62]};
  g.fillStyle=col([20,19,18]);g.beginPath();g.arc(c0,c0,RING.board*S,0,7);g.fill();
  const sector=(r1,r2,i,cl)=>{const a=(i*18-9-90)*Math.PI/180,b=(i*18+9-90)*Math.PI/180;g.fillStyle=col(cl);g.beginPath();g.arc(c0,c0,r2*S,a,b);g.arc(c0,c0,r1*S,b,a,true);g.closePath();g.fill()};
  for(let i=0;i<20;i++){const d=i%2===0;sector(RING.outer,RING.t1,i,d?pal.dark:pal.light);sector(RING.t1,RING.t2,i,d?pal.red:pal.green);sector(RING.t2,RING.d1,i,d?pal.dark:pal.light);sector(RING.d1,RING.d2,i,d?pal.red:pal.green)}
  g.fillStyle=col(pal.green);g.beginPath();g.arc(c0,c0,RING.outer*S,0,7);g.fill();g.fillStyle=col(pal.red);g.beginPath();g.arc(c0,c0,RING.bull*S,0,7);g.fill();
  // Sisal: feine Faserpunkte, leichte radiale Struktur, Einstichlöcher an beliebten Stellen
  const id=g.getImageData(0,0,T,T),d=id.data;
  for(let y=0;y<T;y++)for(let x=0;x<T;x++){const i=(y*T+x)*4;if(d[i+3]===0)continue;const bx=(x-c0)/S,by=(c0-y)/S,rr=Math.hypot(bx,by);
    let n=.9+.2*R();const ang=Math.atan2(bx,by);n*=1+.04*Math.sin(ang*900+rr*.7)*(R()<.5?1:-1);if(R()<.02)n*=.75;
    for(let k=0;k<3;k++)d[i+k]=clamp(d[i+k]*n,0,255)}
  g.putImageData(id,0,0);
  const holes=look.wear||0;
  const hot=[[0,103,140],[0,0,40],[-35,96,40],[30,97,40],[0,136,60],[-60,-90,25]];// T20, Bull, T5/T1-Nähe, S20, T19 …
  for(let k=0;k<holes;k++){const h=hot[Math.floor(R()*hot.length)],a=(R()-.5)*30*Math.PI/180,rr=Math.hypot(h[0],h[1])+(R()-.5)*10;const ang=Math.atan2(h[0],h[1])+a*(h[2]>50?.5:1);
    const[x,y]=P(rr*Math.sin(ang),rr*Math.cos(ang));g.fillStyle=`rgba(0,0,0,${.25+.35*R()})`;g.beginPath();g.arc(x,y,(.35+.4*R())*S,0,7);g.fill()}
  // Spinne: Draht 1,1 mm, Schattenkante, Glanzlinie
  const wire=(fn)=>{g.lineCap='round';g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.3*S;g.save();g.translate(.45*S,.45*S);fn();g.stroke();g.restore();
    g.strokeStyle=col(look.wire||[186,186,180]);g.lineWidth=1.1*S;fn();g.stroke();g.strokeStyle='rgba(255,255,250,.75)';g.lineWidth=.3*S;g.save();g.translate(-.15*S,-.15*S);fn();g.stroke();g.restore()};
  for(const rr of[RING.bull,RING.outer,RING.t1,RING.t2,RING.d1,RING.d2])wire(()=>{g.beginPath();g.arc(c0,c0,rr*S,0,7)});
  for(let i=0;i<20;i++){const a=(i*18+9)*Math.PI/180,[x1,y1]=P(RING.outer*Math.sin(a),RING.outer*Math.cos(a)),[x2,y2]=P(RING.d2*Math.sin(a),RING.d2*Math.cos(a));wire(()=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2)})}
  // Zahlenring
  wire(()=>{g.beginPath();g.arc(c0,c0,206*S,0,7)});
  g.fillStyle=col([235,232,222]);g.font=`bold ${22*S}px Arial, sans-serif`;g.textAlign='center';g.textBaseline='middle';
  ORDER.forEach((n,i)=>{const a=i*18*Math.PI/180,[x,y]=P(190*Math.sin(a),190*Math.cos(a));g.save();g.translate(x,y);g.rotate(a);g.fillText(String(n),0,0);g.restore()});
  const data=g.getImageData(0,0,T,T).data;
  return TEX[key]={data,T,S,c0};
}
function texSample(tx,x,y,out){const{data,T,S,c0}=tx;const fx=c0+x*S-.5,fy=c0-y*S-.5,X=Math.floor(fx),Y=Math.floor(fy);
  if(X<0||Y<0||X>=T-1||Y>=T-1){out[0]=out[1]=out[2]=20;return}
  const ax=fx-X,ay=fy-Y,i=(Y*T+X)*4,j=i+T*4;
  for(let k=0;k<3;k++)out[k]=(data[i+k]*(1-ax)+data[i+4+k]*ax)*(1-ay)+(data[j+k]*(1-ax)+data[j+4+k]*ax)*ay}

/* ---------- Licht ---------- */
// liefert {amb, lights:[{dir,col,amt,soft}], field(x,y)->Faktor, col, haze, window}
function lighting(L,cam){
  const p=L.preset,lights=[];let amb,col=L.col||[1,1,1],haze=0,fieldK=0,fieldDir=[0,1],win=null;
  const toward=pos=>V3.norm(pos);
  if(p==='ring'){amb=.45;const n=6;for(let k=0;k<n;k++){const a=k/n*2*Math.PI,pos=V3.add(cam.C,V3.add(V3.mul(cam.r,160*Math.cos(a)),V3.mul(cam.u,160*Math.sin(a))));lights.push({dir:toward(pos),col:[1,1,1],amt:.1,soft:.06,k:.55/n})}fieldK=.12}
  else if(p==='decke'){amb=.32;lights.push({dir:V3.norm(L.dir||[.25,1,1.3]),amt:.42,soft:.06,k:.8});fieldK=.3;fieldDir=[0,1]}
  else if(p==='daemmerung'){amb=.22;lights.push({dir:V3.norm(L.dir||[-1,.6,.9]),amt:.4,soft:.05,k:.4});fieldK=.45;fieldDir=[-1,0]}
  else if(p==='gegenlicht'){amb=.35;lights.push({dir:V3.norm([.2,1.5,-.2+1]),amt:.25,soft:.08,k:.3});haze=L.haze||28;win=L.window||[-1,1];fieldK=.25;fieldDir=[0,-1]}
  else if(p==='farbstich'){amb=.4;lights.push({dir:V3.norm(L.dir||[.6,1,.8]),amt:.4,soft:.03,k:.6});fieldK=.2;fieldDir=[1,.3]}
  else{amb=.4;lights.push({dir:[0,.6,.8],amt:.4,soft:.03,k:.6})}
  const lvl=L.level||1;
  const fn=Math.hypot(...fieldDir);fieldDir=fieldDir.map(v=>v/fn);
  return{amb,lights,col,haze,win,lvl,field(x,y){const t=clamp((x*fieldDir[0]+y*fieldDir[1])/250,-1.6,1.6);return lvl*(1+fieldK*t)*Math.max(.45,1-.12*(x*x+y*y)/62500)}};
}

/* ---------- Pfeil-Geometrie ---------- */
function dartParts(d){
  const tip=[d.tip[0],d.tip[1],d.depth?-d.depth:0],dir=V3.norm(d.dir),b=d.body||{};
  const at=s=>V3.add(tip,V3.mul(dir,s));
  const pl=b.point||30,bl=b.barrel||48,sl=b.shaft||36,br=b.br||3.4;
  const s1=pl,s2=pl+bl,s3=s2+sl;
  const parts=[
    {A:at(0),B:at(pl),rA:.9,rB:1.15,mat:'steel'},
    {A:at(s1),B:at(s1+4),rA:2.2,rB:br,mat:'barrel'},
    {A:at(s1+4),B:at(s2-5),rA:br,rB:br*.95,mat:'barrel',knurl:1},
    {A:at(s2-5),B:at(s2),rA:br*.95,rB:2.3,mat:'barrel'},
    {A:at(s2),B:at(s3),rA:2.1,rB:2.1,mat:'shaft',col:b.shaftCol||[28,28,30]},
    {A:at(s3-2),B:at(s3+2),rA:2.4,rB:2.4,mat:'steel'}];
  // Flight: vier Flügel, Form wie Standard-Flight
  const up=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0];let e1=V3.norm(V3.cross(dir,up)),e2=V3.cross(dir,e1);
  const ro=(d.flightRot||0)*Math.PI/180,f1=V3.add(V3.mul(e1,Math.cos(ro)),V3.mul(e2,Math.sin(ro))),f2=V3.add(V3.mul(e1,-Math.sin(ro)),V3.mul(e2,Math.cos(ro)));
  const shape=[[s3-6,1],[s3+8,15],[s3+36,15.5],[s3+38,1]];
  const flights=[f1,f2,V3.mul(f1,-1),V3.mul(f2,-1)].map((e,k)=>({pts:shape.map(([s,w])=>V3.add(at(s),V3.mul(e,w))),n:V3.cross(dir,e),col:d.flightCol||[40,170,230],k}));
  return{parts,flights,tip,dir,len:s3+38};
}

/* ---------- Szene zeichnen ---------- */
class Scene{
  constructor(spec){
    this.spec=spec;const W=this.W=spec.W,H=this.H=spec.H;
    this.cam=camera(spec.cam,W,H);this.L=lighting(spec.light,this.cam);this.tex=boardTexture(spec.look);
    this.R=rng(spec.seed*7+3);
    // Strahlkarte: je Bildpunkt Scheibenkoordinaten (z=0)
    const bx=this.bx=new Float32Array(W*H),by=this.by=new Float32Array(W*H),bg=this.bg=new Float32Array(W*H*3);
    const C=this.cam.C,tmp=[0,0,0],L=this.L,look=spec.look,wall=look.wall||[170,160,145],catchC=look.catchCol,catchR=look.catchR||0;
    for(let py=0;py<H;py++)for(let px=0;px<W;px++){const d=this.cam.ray(px+.5,py+.5),i=py*W+px;
      let t=-C[2]/d[2],x=C[0]+t*d[0],y=C[1]+t*d[1];bx[i]=x;by[i]=y;const rr=Math.hypot(x,y);let f=L.field(x,y),c;
      if(t>0&&rr<RING.board){texSample(this.tex,x,y,tmp);c=tmp}
      else if(t>0&&catchR&&rr<catchR){const n=.9+.1*Math.sin(x*.9)*Math.sin(y*.8);c=[catchC[0]*n,catchC[1]*n,catchC[2]*n]}
      else{t=-(C[2]+45)/d[2];x=C[0]+t*d[0];y=C[1]+t*d[1];const n=.96+.04*Math.sin(x*.05+y*.031);c=[wall[0]*n,wall[1]*n,wall[2]*n];f=L.field(x,y)*.9;
        if(L.win){const wx=L.win[0]*330,wy=L.win[1]*260;if(Math.abs(x-wx)<120&&Math.abs(y-wy)<150){c=[255,255,255];f=2.2}}
        if(rr<RING.board+14&&rr>=RING.board){c=[12,12,12];f*=.7}}// Scheibenrand im Schatten
      const k=L.amb+(1-L.amb)*f;for(let j=0;j<3;j++)bg[i*3+j]=c[j]*k*L.col[j]}
    // Blendlicht/Gegenlicht: Schleier über dem ganzen Bild, zur Fensterseite stärker
    if(L.haze){for(let py=0;py<H;py++)for(let px=0;px<W;px++){const i=(py*W+px)*3,w=.6+.4*((L.win[0]*(px/W-.5))+(-L.win[1])*(py/H-.5)+.5);for(let j=0;j<3;j++)bg[i+j]=bg[i+j]*.85+L.haze*w}}
    this.frame=new Float32Array(W*H*3);this.z=new Float32Array(W*H);this.sh=new Float32Array(W*H);
    this.gain=1;this.aeTarget=1;this.wb=[1,1,1];this.offset=[0,0];
  }
  proj(P){const p=this.cam.proj(P);return[p[0]-.5,p[1]-.5,p[2]]}
  /* Schatten eines Pfeils auf die Scheibe (in Scheibenkoordinaten, weich je nach Höhe) */
  shadowDart(dp,alpha=1){
    const W=this.W,H=this.H;
    for(const Lt of this.L.lights){const l=Lt.dir;if(l[2]<=.05)continue;const bb=[W,H,0,0];
      const segs=dp.parts.map(p=>({A:p.A,B:p.B,r:Math.max(p.rA,p.rB)})).concat(dp.flights.slice(0,2).map(f=>({A:V3.mul(V3.add(f.pts[0],f.pts[3]),.5),B:V3.mul(V3.add(f.pts[1],f.pts[2]),.5),r:6})));
      for(const s of segs){const sA=[s.A[0]-s.A[2]/l[2]*l[0],s.A[1]-s.A[2]/l[2]*l[1]],sB=[s.B[0]-s.B[2]/l[2]*l[0],s.B[1]-s.B[2]/l[2]*l[1]];
        const hA=Math.max(0,s.A[2]),hB=Math.max(0,s.B[2]);const pA=this.proj([sA[0],sA[1],0]),pB=this.proj([sB[0],sB[1],0]);
        const mpx=this.cam.F*(s.r+Lt.soft*Math.max(hA,hB)+3)/Math.min(pA[2],pB[2])+3;
        const x0=Math.max(0,Math.floor(Math.min(pA[0],pB[0])-mpx)),x1=Math.min(W-1,Math.ceil(Math.max(pA[0],pB[0])+mpx)),y0=Math.max(0,Math.floor(Math.min(pA[1],pB[1])-mpx)),y1=Math.min(H-1,Math.ceil(Math.max(pA[1],pB[1])+mpx));
        if(x0<bb[0])bb[0]=x0;if(y0<bb[1])bb[1]=y0;if(x1>bb[2])bb[2]=x1;if(y1>bb[3])bb[3]=y1;
        const dx=sB[0]-sA[0],dy=sB[1]-sA[1],L2=dx*dx+dy*dy||1e-9;
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x,X=this.bx[i],Y=this.by[i];let t=((X-sA[0])*dx+(Y-sA[1])*dy)/L2;t=t<0?0:t>1?1:t;
          const dd=Math.hypot(X-sA[0]-t*dx,Y-sA[1]-t*dy),pen=.4+Lt.soft*(hA+(hB-hA)*t),v=clamp((s.r+pen-dd)/(2*pen),0,1)*Lt.amt*alpha;if(v>this.sh[i])this.sh[i]=v}}
      // Schatten je Lampe sammeln (multiplikativ)
      this._flushShadow(bb);}
  }
  _flushShadow(bb){const f=this.frame,sh=this.sh,W=this.W;for(let y=bb[1];y<=bb[3];y++)for(let x=bb[0];x<=bb[2];x++){const i=y*W+x;if(sh[i]>0){const k=1-sh[i];f[i*3]*=k;f[i*3+1]*=k;f[i*3+2]*=k;sh[i]=0}}}
  shade(n,v,mat,col){ // Lambert + Glanz
    const L=this.L;let r=L.amb*.8+(mat==='steel'?.45:mat==='barrel'?.15:0),s=0;
    for(const Lt of L.lights){const l=Lt.dir,nl=V3.dot(n,l);if(nl>0)r+=nl*Lt.k*1.4;const h=V3.norm(V3.add(l,v)),nh=V3.dot(n,h);if(nh>0)s+=Math.pow(nh,mat==='steel'?60:30)*Lt.k*(mat==='shaft'?.3:1.6)}
    if(L.preset==='ring'){const nv=Math.max(0,V3.dot(n,v));r=L.amb*.6+.7*nv+(mat==='steel'?.3:0);s=Math.pow(nv,40)*.9}
    const lv=L.lvl;return[(col[0]*r+255*s)*lv*L.col[0],(col[1]*r+255*s)*lv*L.col[1],(col[2]*r+255*s)*lv*L.col[2]]}
  drawDart(dp,alpha=1){
    const W=this.W,H=this.H,f=this.frame,zb=this.z,C=this.cam.C;
    const items=[];
    for(const p of dp.parts)items.push({t:'c',p,z:this.proj(V3.mul(V3.add(p.A,p.B),.5))[2]});
    for(const fl of dp.flights)items.push({t:'f',fl,z:this.proj(V3.mul(V3.add(fl.pts[0],fl.pts[2]),.5))[2]});
    for(const it of items){
      if(it.t==='c'){const p=it.p,a=this.proj(p.A),b=this.proj(p.B),ax=V3.norm(V3.sub(p.B,p.A));
        const mid=V3.mul(V3.add(p.A,p.B),.5),v=V3.norm(V3.sub(C,mid));let e1=V3.norm(V3.cross(ax,v));const e2=V3.norm(V3.sub(v,V3.mul(ax,V3.dot(v,ax))));
        const ra=this.cam.F*p.rA/a[2],rb=this.cam.F*p.rB/b[2],m=Math.max(ra,rb)+2;
        const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1e-9,Ln=Math.sqrt(L2);
        const pe=this.proj(V3.add(mid,V3.mul(e1,5))),pm=this.proj(mid);if((pe[0]-pm[0])*(-dy/Ln)+(pe[1]-pm[1])*(dx/Ln)<0)e1=V3.mul(e1,-1);
        const col=p.col||(p.mat==='steel'?[170,170,176]:[96,96,104]);const NQ=64,lut=[];for(let k=0;k<=NQ;k++){const q=k/NQ*2-1;lut.push(this.shade(V3.add(V3.mul(e1,q),V3.mul(e2,Math.sqrt(Math.max(0,1-q*q)))),v,p.mat,col))}
        const x0=Math.max(0,Math.floor(Math.min(a[0],b[0])-m)),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0])+m)),y0=Math.max(0,Math.floor(Math.min(a[1],b[1])-m)),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1])+m));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-a[0])*dx+(y-a[1])*dy)/L2;const tc=t<0?0:t>1?1:t;
          const px=a[0]+tc*dx,py=a[1]+tc*dy,sd=((x-a[0])*(-dy)+(y-a[1])*dx)/Ln,r=ra+(rb-ra)*tc;
          let dd=Math.hypot(x-px,y-py);const cov=clamp(r+.5-dd,0,1);if(cov<=0)continue;
          const z=a[2]+(b[2]-a[2])*tc-1;const i=y*W+x;if(z>zb[i])continue;
          const q=clamp(sd/(r+.3),-1,1),c=lut[Math.round((q+1)/2*NQ)];let kk=1;if(p.knurl)kk=.75+.25*Math.sign(Math.sin(tc*Ln*1.4));
          const al=cov*alpha;if(al>.5)zb[i]=z;for(let j=0;j<3;j++)f[i*3+j]=f[i*3+j]*(1-al)+c[j]*kk*al}}
      else{const fl=it.fl,P=fl.pts.map(q=>this.proj(q));
        const cen=V3.mul(V3.add(fl.pts[0],fl.pts[2]),.5),v=V3.norm(V3.sub(C,cen));let n=V3.norm(fl.n);if(V3.dot(n,v)<0)n=V3.mul(n,-1);
        let c=this.shade(n,v,'flight',fl.col);c=c.map((u,j)=>u*.85+fl.col[j]*.25*this.L.lvl);
        let area=0;for(let k=0;k<4;k++){const p=P[k],q=P[(k+1)%4];area+=p[0]*q[1]-q[0]*p[1]}const sg=area>0?1:-1;
        const E=P.map((p,k)=>{const q=P[(k+1)%4],ex=q[0]-p[0],ey=q[1]-p[1],l=Math.hypot(ex,ey)||1e-9;return[p,ex/l,ey/l]});
        const x0=Math.max(0,Math.floor(Math.min(...P.map(p=>p[0]))-1)),x1=Math.min(W-1,Math.ceil(Math.max(...P.map(p=>p[0]))+1)),y0=Math.max(0,Math.floor(Math.min(...P.map(p=>p[1]))-1)),y1=Math.min(H-1,Math.ceil(Math.max(...P.map(p=>p[1]))+1));
        const zf=it.z;
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let md=1e9;for(const[p,ex,ey]of E){const s=((x-p[0])*ey-(y-p[1])*ex)*-sg;if(s<md)md=s}
          const cov=clamp(md+.5,0,1);if(cov<=0)continue;const i=y*W+x;if(zf>zb[i])continue;const al=cov*alpha*.97;if(al>.5)zb[i]=zf;
          const stripe=(fl.k%2)?1:.92;for(let j=0;j<3;j++)f[i*3+j]=f[i*3+j]*(1-al)+c[j]*stripe*al}}
    }
  }
  /* Hand mit Unterarm (2D), weich verwischt; pos/vel in Pixeln */
  drawHand(h,alpha=1){
    const W=this.W,H=this.H,f=this.frame,L=this.L,skin=h.skin||[200,148,118],sl=sk=>sk.map((u,j)=>u*(L.amb+.55)*L.lvl*L.col[j]);
    const steps=h.blur?5:1;
    for(let s=0;s<steps;s++){const k=steps>1?(s/(steps-1)-.5):0,cx=h.pos[0]+(h.vel?h.vel[0]*k:0),cy=h.pos[1]+(h.vel?h.vel[1]*k:0),sc=h.scale||1,al=alpha/steps*(steps>1?1.6:1);
      const caps=[[h.from[0],h.from[1],cx,cy+30*sc,48*sc,sl(h.sleeve||[50,60,90])],[cx,cy,cx,cy,40*sc,sl(skin)]];
      for(let q=0;q<4;q++){const a=(-.9+q*.45+(h.grip?.25:0)),len=(h.grip?38:58)*sc;caps.push([cx+Math.sin(a)*22*sc,cy-Math.cos(a)*22*sc,cx+Math.sin(a)*(22*sc+len),cy-Math.cos(a)*(22*sc+len),10*sc,sl(skin.map(u=>u*.96))])}
      caps.push([cx-30*sc,cy+5*sc,cx-55*sc,cy-30*sc,11*sc,sl(skin)]);// Daumen
      for(const[ax,ay,bx,by,r,c]of caps){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-9;
        const x0=Math.max(0,Math.floor(Math.min(ax,bx)-r-2)),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx)+r+2)),y0=Math.max(0,Math.floor(Math.min(ay,by)-r-2)),y1=Math.min(H-1,Math.ceil(Math.max(ay,by)+r+2));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-ax)*dx+(y-ay)*dy)/L2;t=t<0?0:t>1?1:t;const d=Math.hypot(x-ax-t*dx,y-ay-t*dy);const cov=clamp(r+.5-d,0,1)*Math.min(1,al);if(cov<=0)continue;
          const i=(y*W+x)*3,sh=1-.35*(d/r)**2;for(let j=0;j<3;j++)f[i+j]=f[i+j]*(1-cov)+c[j]*sh*cov}}}
  }
  /* Bild für einen Zustand: {darts:[{d,alpha,blur:[d1..]}], hand, offset, aeKick} */
  async render(st,opt={}){
    const W=this.W,H=this.H,f=this.frame,R=this.R,sp=this.spec;
    f.set(this.bg);this.z.fill(Infinity);
    const darts=st.darts||[];
    // Pfeile nach Tiefe sortiert (hinten zuerst) – Schatten zuerst
    for(const it of darts){const list=it.blur||[it.d];for(const d of list)this.shadowDart(dartParts(d),(it.alpha??1)/list.length*(list.length>1?1.3:1))}
    const sorted=[...darts].sort((p,q)=>this.proj(dartParts(q.blur?q.blur[0]:q.d).tip)[2]-this.proj(dartParts(p.blur?p.blur[0]:p.d).tip)[2]);
    for(const it of sorted){const list=it.blur||[it.d];if(list.length>1){for(const d of list){this.z.fill(Infinity);this.drawDart(dartParts(d),(it.alpha??1)/list.length*1.4)}this.z.fill(Infinity)}else this.drawDart(dartParts(list[0]),it.alpha??1)}
    if(st.hand){if(st.hand.shadow!==false){const hp=st.hand.pos,r=140*(st.hand.scale||1);for(let y=Math.max(0,hp[1]-r|0);y<Math.min(H,hp[1]+r);y++)for(let x=Math.max(0,hp[0]+40-r|0);x<Math.min(W,hp[0]+40+r);x++){const d=Math.hypot(x-hp[0]-40,y-hp[1]-30)/r;if(d<1){const k=1-.35*(1-d*d);const i=(y*W+x)*3;f[i]*=k;f[i+1]*=k;f[i+2]*=k}}}
      this.drawHand(st.hand)}
    // Bildversatz (Stativ wackelt): ganzes Bild bilinear verschieben
    const off=st.offset||[0,0];let src=f;
    if(off[0]||off[1]){const o=this._sh||(this._sh=new Float32Array(W*H*3)),ox=Math.floor(off[0]),oy=Math.floor(off[1]),ax=off[0]-ox,ay=off[1]-oy;
      for(let y=0;y<H;y++){const sy=clamp(y-oy-1,0,H-1),sy2=clamp(y-oy,0,H-1);for(let x=0;x<W;x++){const sx=clamp(x-ox-1,0,W-1),sx2=clamp(x-ox,0,W-1);
        const i00=(sy*W+sx)*3,i01=(sy*W+sx2)*3,i10=(sy2*W+sx)*3,i11=(sy2*W+sx2)*3,o3=(y*W+x)*3;
        for(let j=0;j<3;j++)o[o3+j]=(f[i00+j]*ax+f[i01+j]*(1-ax))*ay+(f[i10+j]*ax+f[i11+j]*(1-ax))*(1-ay)}}
      src=o}
    // Belichtungsautomatik und Weißabgleich: pendeln langsam, reagieren auf große Änderungen
    const ae=sp.ae||{};if(st.aeKick)this.aeTarget=1+st.aeKick;else this.aeTarget+=(1-this.aeTarget)*.3;
    this.gain+=(this.aeTarget-this.gain)*(ae.rate||.35)+(R()-.5)*2*(ae.jitter||.004);
    let flick=1;if(ae.flicker)flick=1+(R()-.5)*2*ae.flicker;
    for(let j=0;j<3;j++)this.wb[j]+=((1+(R()-.5)*(ae.wb||0))-this.wb[j])*.5;
    const g=[this.gain*flick*this.wb[0],this.gain*flick*this.wb[1],this.gain*flick*this.wb[2]];
    // Rauschen (helligkeitsabhängig, Farbrauschen grob), dann Gamma-ähnliche Kennlinie des Handys
    const nz=sp.noise||{},sig=nz.sigma??3,chr=nz.chroma??1.5,out=this._out||(this._out=new Uint8ClampedArray(W*H*4)),G=gtab();
    const GM=G.length-1;let gi=Math.floor(R()*G.length),ci=Math.floor(R()*(G.length/2));
    const tone=sp.tone||0,SG=new Float32Array(1024),TN=new Float32Array(1024);for(let k=0;k<1024;k++){SG[k]=sig*(.55+.45*Math.sqrt(k/2/128));TN[k]=255*Math.pow(Math.min(1,k/2/255),1-tone)}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,i3=i*3,o=i*4;const cn=(((y>>1)*W+(x>>1))+ci)&(G.length-1);
      for(let j=0;j<3;j++){let v=src[i3+j]*g[j];v+=G[(gi++)&GM]*SG[v<0?0:v>511?1023:(v*2)|0]+G[(cn*3+j*977)&GM]*chr;
        if(tone)v=TN[v<0?0:v>511?1023:(v*2)|0];out[o+j]=v}out[o+3]=255}
    if(nz.jpeg)return await jpeg(out,W,H,nz.jpeg);
    return out;
  }
}
let GT=null;function gtab(){if(GT)return GT;const n=1<<22,R=rng(99);GT=new Float32Array(n);for(let i=0;i<n;i+=2){const u=R()||1e-9,v=R(),m=Math.sqrt(-2*Math.log(u));GT[i]=m*Math.cos(2*Math.PI*v);GT[i+1]=m*Math.sin(2*Math.PI*v)}return GT}
let JC=null;
async function jpeg(rgba,W,H,q){if(!JC||JC.width!==W||JC.height!==H){JC=new OffscreenCanvas(W,H)}const g=JC.getContext('2d',{willReadFrequently:true});g.putImageData(new ImageData(rgba,W,H),0,0);
  const blob=await JC.convertToBlob({type:'image/jpeg',quality:q});const bm=await createImageBitmap(blob);g.drawImage(bm,0,0);bm.close&&bm.close();return g.getImageData(0,0,W,H).data}
async function png(rgba,W,H,marks){const cv=new OffscreenCanvas(W,H),g=cv.getContext('2d');g.putImageData(new ImageData(new Uint8ClampedArray(rgba),W,H),0,0);
  for(const m of marks||[]){g.strokeStyle=m.col;g.lineWidth=m.w||2;g.beginPath();g.arc(m.x,m.y,m.r||6,0,7);g.stroke();if(m.text){g.fillStyle=m.col;g.font='bold 16px sans-serif';g.fillText(m.text,m.x+9,m.y-9)}}
  const b=await cv.convertToBlob({type:'image/png'});const buf=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)}
async function crop(rgba,W,H,cx,cy,S,zoom,marks){const cv=new OffscreenCanvas(W,H),g=cv.getContext('2d');g.putImageData(new ImageData(new Uint8ClampedArray(rgba),W,H),0,0);
  const o=new OffscreenCanvas(S*zoom,S*zoom),h=o.getContext('2d');h.imageSmoothingEnabled=false;h.drawImage(cv,cx-S/2,cy-S/2,S,S,0,0,S*zoom,S*zoom);
  for(const m of marks||[]){h.strokeStyle=m.col;h.lineWidth=2;h.beginPath();h.arc((m.x-cx+S/2)*zoom,(m.y-cy+S/2)*zoom,m.r||5,0,7);h.stroke()}
  const b=await o.convertToBlob({type:'image/png'});const buf=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s)}

root.BenchScene={ORDER,RING,rng,camera,Scene,dartParts,png,crop,jpeg};
})(typeof window!=='undefined'?window:globalThis);
