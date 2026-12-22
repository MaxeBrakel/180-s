// Synthetischer Kameratest: rendert Scheibe + Pfeile in Perspektive und prüft die Erkennung.
// Aufruf: node test/sim.js [index.html] [anzahl] [seed]
const fs=require('fs'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const N=+(process.argv[3]||180);let seed=+(process.argv[4]||1);
const src=fs.readFileSync(file,'utf8');
const a=src.indexOf('/* ---------- Scheibe'),b=src.indexOf('/* ---------- ENDE ERKENNUNG');
const b2=b>0?b:src.indexOf('/* ---------- Spielregeln');
// js/tip.js (Pfeilspitze) mitladen, wenn die Seite ihn einbindet; NOTIP=1 schaltet ihn ab
const tipF=path.join(path.dirname(file),'js','tip.js'),tip=!process.env.NOTIP&&/js\/tip\.js/.test(src)&&fs.existsSync(tipF)?fs.readFileSync(tipF,'utf8')+'\n':'';
const code=(tip?'const window={};'+tip+';const Tip=window.Tip||globalThis.Tip;':'')+src.slice(a,b2);
const V=new Function(code+';return{ORDER,R,hitAt,Vision,Watcher}')();
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const gauss=()=>{let u=rnd()||1e-9,v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const W=960,H=540;
function camera(angDeg,elevDeg,dist){ // Kamera seitlich/oberhalb
  const a=angDeg*Math.PI/180,e=elevDeg*Math.PI/180;
  const C=[dist*Math.sin(a)*Math.cos(e),dist*Math.sin(e),dist*Math.cos(a)*Math.cos(e)];
  const f=[-C[0],-C[1],-C[2]],n=Math.hypot(...f);const fw=f.map(v=>v/n);
  let up=[0,1,0];let r=[fw[1]*up[2]-fw[2]*up[1],fw[2]*up[0]-fw[0]*up[2],fw[0]*up[1]-fw[1]*up[0]];const rn=Math.hypot(...r);r=r.map(v=>v/rn);
  const u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]];
  const F=W*0.95*(dist/1000);
  return{C,fw,r,u,F,proj(P){const d=[P[0]-C[0],P[1]-C[1],P[2]-C[2]];const z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2];return[W/2+F*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/z,H/2-F*(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/z,z]},
    ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[fw[0]+x*r[0]+y*u[0],fw[1]+x*r[1]+y*u[1],fw[2]+x*r[2]+y*u[2]]}};
}
function boardColor(x,y){const R=V.R,rr=Math.hypot(x,y);
  const wire=w=>Math.abs(rr-w)<0.6;
  if(rr>225)return[150,140,125];if(rr>V.R.d2)return[22,20,18];
  if(wire(R.bull)||wire(R.outer)||wire(R.t1)||wire(R.t2)||wire(R.d1)||wire(R.d2))return[190,190,185];
  if(rr<=R.bull)return[200,40,35];if(rr<=R.outer)return[30,130,70];
  const ang=(Math.atan2(x,y)*180/Math.PI+369)%360,i=Math.floor(ang/18)%20,fr=ang%18;
  if((fr<0.5||fr>17.5)&&rr>R.outer)return[190,190,185];
  const dark=i%2===0,ring=(rr>=R.t1&&rr<=R.t2)||(rr>=R.d1);
  return ring?(dark?[200,40,35]:[30,130,70]):(dark?[25,23,20]:[235,220,180]);}
function renderBoard(cam,light){
  const img=new Float32Array(W*H*3);
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const d=cam.ray(px,py);const t=-cam.C[2]/d[2];const x=cam.C[0]+t*d[0],y=cam.C[1]+t*d[1];
    const c=t>0?boardColor(x,y):[90,90,90];const l=light*(0.85+0.15*Math.cos((x+y)/400));const i=(py*W+px)*3;img[i]=c[0]*l;img[i+1]=c[1]*l;img[i+2]=c[2]*l}
  return img;}
function capsule(img,cam,P,Q,radMM,col,shade){ // zeichnet zylinder als dicke linie
  const p=cam.proj(P),q=cam.proj(Q);const rp=cam.F*radMM/p[2],rq=cam.F*radMM/q[2];
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-Math.max(rp,rq)-2)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+Math.max(rp,rq)+2));
  const y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-Math.max(rp,rq)-2)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+Math.max(rp,rq)+2));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const cxp=p[0]+t*dx,cyp=p[1]+t*dy,r=rp+(rq-rp)*t;const d=Math.hypot(x-cxp,y-cyp);
    const cov=Math.max(0,Math.min(1,r+0.5-d));if(cov<=0)continue;const i=(y*W+x)*3;const s=shade?1-0.5*(d/(r+.5)):1;for(let c=0;c<3;c++)img[i+c]=img[i+c]*(1-cov)+col[c]*s*cov}}
function shadow(img,cam,P,Q,radMM,amt){ // weicher schatten auf der scheibe
  const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*radMM*2/p[2];
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-rp-4)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+rp+4)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-rp-4)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+rp+4));
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy);if(d>rp+3)continue;const k=1-amt*Math.max(0,1-d/(rp+3));const i=(y*W+x)*3;img[i]*=k;img[i+1]*=k;img[i+2]*=k}}
function drawDart(img,cam,tip,dir,flightCol){
  const at=s=>[tip[0]+dir[0]*s,tip[1]+dir[1]*s,tip[2]+dir[2]*s];
  // Schatten (Licht von oben)
  const sh=s=>{const p=at(s);return[p[0],p[1]-p[2]*0.6,0]};
  shadow(img,cam,sh(4),sh(150),3,0.35);
  capsule(img,cam,at(0),at(32),1.1,[170,170,175],true);   // Spitze
  capsule(img,cam,at(32),at(80),3.4,[60,60,66],true);      // Barrel
  capsule(img,cam,at(80),at(118),2.2,[30,30,32],true);     // Schaft
  capsule(img,cam,at(112),at(150),9,flightCol,false);      // Flight
}
// FAST=1: Sensorrauschen aus einer vorberechneten Tabelle (schneller, andere Zufallsfolge als der Standardlauf)
let NT=null;if(process.env.FAST){NT=new Float32Array(1<<20);for(let i=0;i<NT.length;i++)NT[i]=gauss()}
function toRGBA(img,noise,gain){const o=new Uint8ClampedArray(W*H*4);
  if(NT){let k=(rnd()*NT.length)|0;const st=1+2*((rnd()*64)|0),M=NT.length-1;for(let i=0,j=0;i<img.length;i+=3,j+=4){o[j]=img[i]*gain+NT[k]*noise;o[j+1]=img[i+1]*gain+NT[(k+st)&M]*noise;o[j+2]=img[i+2]*gain+NT[(k+2*st)&M]*noise;k=(k+3*st)&M;o[j+3]=255}return o}
  for(let i=0,j=0;i<img.length;i+=3,j+=4){for(let c=0;c<3;c++)o[j+c]=img[i+c]*gain+gauss()*noise;o[j+3]=255}return o}
// Wurf: Zielpunkt + Streuung
function sample(){const t=rnd();let x,y;const r=Math.sqrt(rnd())*175,a=rnd()*2*Math.PI;x=r*Math.sin(a);y=r*Math.cos(a);return[x,y]}
const cams=[[35,10,1000],[-40,5,950],[30,-8,1050],[45,15,1000]];
let ok=0,miss=0,wrong=[],total=0,errs=[];
const perCam=Math.ceil(N/cams.length/3),LT=+(process.env.LIGHT||0),CL=+(process.env.CLUSTER||0);let first=[0,0];
for(const [ang,el,dist] of cams){
  const cam=camera(ang,el,dist);
  const pts=V.Vision.ref.map(([x,y])=>{const p=cam.proj([x,y,0]);return[p[0]+gauss()*1.2,p[1]+gauss()*1.2]});
  if(process.env.OUT){const img=renderBoard(cam,1),b=Buffer.alloc(W*H*3);for(let i=0;i<b.length;i++)b[i]=Math.max(0,Math.min(255,img[i]));fs.writeFileSync(process.env.OUT+'.ppm',Buffer.concat([Buffer.from('P6 '+W+' '+H+' 255\n'),b]));fs.writeFileSync(process.env.OUT+'.json',JSON.stringify({w:W,h:H,guess:pts,truth:V.Vision.ref.map(([x,y])=>cam.proj([x,y,0]).slice(0,2))}));process.exit(0)}
  let P4=pts;if(process.env.REF){const img0=toRGBA(renderBoard(cam,1),3,1);const r=V.Vision.refine(pts,img0,W,H);const tr=V.Vision.ref.map(([x,y])=>cam.proj([x,y,0]));const er=q=>(q.reduce((a,p,i)=>a+Math.hypot(p[0]-tr[i][0],p[1]-tr[i][1]),0)/4).toFixed(2);console.log('cam',ang,el,'refine',r.ok,'n',r.n,'res',r.res?.toFixed(2),'calErr px vorher',er(pts),'nachher',er(r.pts));P4=r.pts}
  const cal=V.Vision.calibrate(P4,W,H);
  for(let r=0;r<perCam&&total<N;r++){
    const light=0.9+rnd()*0.2;let base=renderBoard(cam,light);
    let got=[];const w=new V.Watcher(cal,{state(){},dart(t){got.push(t)},takeout(){}});
    const NZ=+(process.env.NOISE||3),FL=+(process.env.FLICK||.01);const feed=(img,k)=>{for(let i=0;i<k;i++)w.feed(toRGBA(img,NZ,1+gauss()*FL))};
    feed(base,6);
    const cur=base.slice();
    for(let d=0;d<3&&total<N;d++){
      // CLUSTER=mm: zweiter und dritter Pfeil landen eng beim ersten (Gruppierung, Berühren/Verdecken)
      let [x,y]=sample();if(CL&&d>0){x=first[0]+gauss()*CL;y=first[1]+gauss()*CL}if(d===0)first=[x,y];
      let dir=[gauss()*0.15,0.1+gauss()*0.12,1];const n=Math.hypot(...dir);dir=dir.map(v=>v/n);
      const fc=[[40,180,230],[230,200,40],[240,240,240],[200,40,160]][d%4];
      drawDart(cur,cam,[x,y,0],dir,fc);
      const before=got.length;
      // Hand/Bewegung: ein paar unruhige Frames
      w.feed(toRGBA(base.map((v,i)=>v*0.7),NZ,1));
      // LIGHT=p: mit Wahrscheinlichkeit p liegt beim Erkennen ein weicher Schatten (Werfer) über einem Teil der Scheibe, beim nächsten Pfeil ist er wieder weg
      if(LT&&rnd()<LT){const a=rnd()*2*Math.PI,c=Math.cos(a),s2=Math.sin(a),o=(rnd()-.5)*300,k=.65+rnd()*.2,sh=cur.slice();
        for(let py=0;py<H;py++)for(let px=0;px<W;px++){const t=((px-W/2)*c+(py-H/2)*s2-o)/40,f=1-(1-k)/(1+Math.exp(-t)),i=(py*W+px)*3;sh[i]*=f;sh[i+1]*=f;sh[i+2]*=f}
        feed(sh,10)}else feed(cur,6);
      total++;
      const truth=V.hitAt(x,y);
      if(got.length===before){miss++;wrong.push(`MISS ${truth.m}x${truth.n}`);continue}
      const t=got[got.length-1],h=V.hitAt(t.x,t.y);errs.push(Math.hypot(t.x-x,t.y-y));{const tp=cam.proj([x,y,0]),bp=cam.proj([x+dir[0]*40,y+dir[1]*40,dir[2]*40]);const ax=[bp[0]-tp[0],bp[1]-tp[1]],al=Math.hypot(...ax);const e=[t.img[0]-tp[0],t.img[1]-tp[1]];if(process.env.D)console.log('d',d,'px along',((e[0]*ax[0]+e[1]*ax[1])/al).toFixed(1),'perp',((e[0]*ax[1]-e[1]*ax[0])/al).toFixed(1),'pointLenPx',(al*32/40).toFixed(1),'mm',Math.hypot(t.x-x,t.y-y).toFixed(1),'calmm',(q=>Math.hypot(q[0]-x,q[1]-y))(V.Vision.map(cal.inv,tp[0],tp[1])).toFixed(1),'truth',truth.m+'x'+truth.n,'got',h.m+'x'+h.n,'conf',t.conf?.toFixed(2),'unc',t.unc?.toFixed(1))}
      if(process.env.DUMP&&Math.hypot(t.x-x,t.y-y)>3){const tp=cam.proj([x,y,0]);const fn=process.env.DUMP+'/e'+total+'.ppm';const cx=Math.round(t.img[0]),cy=Math.round(t.img[1]),S2=90;let hdr='P6 '+(2*S2)+' '+(2*S2)+' 255\n';const buf=Buffer.alloc(4*S2*S2*3);const rg=toRGBA(cur,0,1);
        for(let yy=0;yy<2*S2;yy++)for(let xx=0;xx<2*S2;xx++){const X=Math.round((tp[0]+t.img[0])/2)-S2+xx,Y=Math.round((tp[1]+t.img[1])/2)-S2+yy;const o=(yy*2*S2+xx)*3;if(X<0||Y<0||X>=W||Y>=H)continue;const i=(Y*W+X)*4;buf[o]=rg[i];buf[o+1]=rg[i+1];buf[o+2]=rg[i+2];
          if(Math.hypot(X-tp[0],Y-tp[1])<1.5){buf[o]=0;buf[o+1]=255;buf[o+2]=0}if(Math.hypot(X-t.img[0],Y-t.img[1])<1.5){buf[o]=255;buf[o+1]=0;buf[o+2]=255}}
        require('fs').writeFileSync(fn,Buffer.concat([Buffer.from(hdr),buf]));console.log('DUMP',fn,(Math.hypot(t.x-x,t.y-y)).toFixed(1),'mm d',d)}
      if(h.n===truth.n&&h.m===truth.m)ok++;else wrong.push(`${truth.m}x${truth.n} -> ${h.m}x${h.n} (${Math.hypot(t.x-x,t.y-y).toFixed(1)}mm)`);
    }
  }
}
errs.sort((a,b)=>a-b);
console.log(`richtig ${ok}/${total}, nicht erkannt ${miss}, Median-Fehler ${errs[errs.length>>1]?.toFixed(1)}mm, 90%: ${errs[Math.floor(errs.length*.9)]?.toFixed(1)}mm`);
if(process.env.V)console.log(wrong.join('\n'));
