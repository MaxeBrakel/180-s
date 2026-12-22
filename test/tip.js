// Prüfstand für js/tip.js: synthetische Pfeile mit bekannter Spitze in Perspektive (960x540, 8 Kamerapositionen).
// Vergleicht die bisherige Spitzenbestimmung (Vision.diff + Vision.dart aus index.html) mit Tip.locate.
// Variiert: Kamerawinkel, Wurfwinkel, Pfeillänge/-farben, Unschärfe, Rauschen, Licht/Schatten, alte Pfeile
// (Gruppierung, nach Tiefe gezeichnet, also auch verdeckend). 65 % der Ziele liegen absichtlich nahe an Feldgrenzen.
// Ausgabe: Feld-Trefferquote, mittlerer/Median/95-%-Fehler in mm, CPU-Zeit je Pfeil, Fehler je Fallgruppe, unsure-Bilanz.
// Aufruf: node test/tip.js [anzahl=400] [seed=1]   (V=1 listet Fehlwürfe, DUMP=ordner schreibt Bildausschnitte als PPM)
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const V=new Function(src.slice(src.indexOf('/* ---------- Scheibe'),src.indexOf('/* ---------- ENDE ERKENNUNG'))+';return{ORDER,R,hitAt,Vision}')();
const Tip=require('../js/tip.js');
const N=+(process.argv[2]||400);let seed=+(process.argv[3]||1);
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const gauss=()=>{let u=rnd()||1e-9,v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const GT=new Float32Array(1<<16);for(let i=0;i<GT.length;i++)GT[i]=gauss();
const W=960,H=540;

function camera(angDeg,elevDeg,dist){
  const a=angDeg*Math.PI/180,e=elevDeg*Math.PI/180,C=[dist*Math.sin(a)*Math.cos(e),dist*Math.sin(e),dist*Math.cos(a)*Math.cos(e)];
  const n=Math.hypot(...C),fw=C.map(v=>-v/n),up=[0,1,0];
  let r=[fw[1]*up[2]-fw[2]*up[1],fw[2]*up[0]-fw[0]*up[2],fw[0]*up[1]-fw[1]*up[0]];const rn=Math.hypot(...r);r=r.map(v=>v/rn);
  const u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]],F=W*.95*(dist/1000);
  return{C,F,proj(P){const d=[P[0]-C[0],P[1]-C[1],P[2]-C[2]],z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2];return[W/2+F*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/z,H/2-F*(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/z,z]},
    ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[fw[0]+x*r[0]+y*u[0],fw[1]+x*r[1]+y*u[1],fw[2]+x*r[2]+y*u[2]]}};
}
function boardColor(x,y){const R=V.R,rr=Math.hypot(x,y),wire=q=>Math.abs(rr-q)<.6;
  if(rr>225)return[150,140,125];if(rr>R.d2)return[22,20,18];
  if(wire(R.bull)||wire(R.outer)||wire(R.t1)||wire(R.t2)||wire(R.d1)||wire(R.d2))return[190,190,185];
  if(rr<=R.bull)return[200,40,35];if(rr<=R.outer)return[30,130,70];
  const ang=(Math.atan2(x,y)*180/Math.PI+369)%360,i=Math.floor(ang/18)%20,fr=ang%18;
  if((fr<.5||fr>17.5)&&rr>R.outer)return[190,190,185];
  const dark=i%2===0,ring=(rr>=R.t1&&rr<=R.t2)||rr>=R.d1;
  return ring?(dark?[200,40,35]:[30,130,70]):(dark?[25,23,20]:[235,220,180])}
// Scheibe mit 2x2-Überabtastung (weiche Drahtkanten wie bei echter Optik)
function renderBoard(cam){const img=new Float32Array(W*H*3);for(let py=0;py<H;py++)for(let px=0;px<W;px++){const i=(py*W+px)*3;
  for(const[ox,oy]of[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]){const d=cam.ray(px+ox,py+oy),t=-cam.C[2]/d[2],x=cam.C[0]+t*d[0],y=cam.C[1]+t*d[1];
    const c=t>0?boardColor(x,y):[90,90,90],l=.85+.15*Math.cos((x+y)/400);img[i]+=c[0]*l/4;img[i+1]+=c[1]*l/4;img[i+2]+=c[2]*l/4}}return img}
// Kegelstumpf/Zylinder mit Kantenglättung; rP/rQ Radien in mm
function capsule(img,cam,P,Q,rP,rQ,col,shade,bb){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rP/p[2],rq=cam.F*rQ/q[2],m=Math.max(rp,rq)+2;
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-m)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+m)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-m)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+m));
  bb[0]=Math.min(bb[0],x0);bb[1]=Math.min(bb[1],y0);bb[2]=Math.max(bb[2],x1);bb[3]=Math.max(bb[3],y1);
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let cov=0;
    for(const[ox,oy]of[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]){const X=x+ox,Y=y+oy;let t=((X-p[0])*dx+(Y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const r=rp+(rq-rp)*t,d=Math.hypot(X-p[0]-t*dx,Y-p[1]-t*dy);if(d<=r)cov+=.25}
    if(cov<=0)continue;let t=((x-p[0])*dx+(y-p[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const r=rp+(rq-rp)*t,d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy);
    const i=(y*W+x)*3,s=shade?1-.45*Math.min(1,d/(r+.5))+.25*Math.max(0,1-Math.abs(d/(r+.5)+.3)*2):1;for(let c=0;c<3;c++)img[i+c]=img[i+c]*(1-cov)+Math.min(255,col[c]*s)*cov}}
function shadow(img,cam,P,Q,rad,amt,soft,bb){const p=cam.proj(P),q=cam.proj(Q),rp=cam.F*rad/p[2];
  const R=rp+soft+2,x0=Math.max(0,Math.floor(Math.min(p[0],q[0])-R)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0])+R)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1])-R)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1])+R));
  bb[0]=Math.min(bb[0],x0);bb[1]=Math.min(bb[1],y0);bb[2]=Math.max(bb[2],x1);bb[3]=Math.max(bb[3],y1);
  const dx=q[0]-p[0],dy=q[1]-p[1],L2=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const tt=((x-p[0])*dx+(y-p[1])*dy)/L2,t=Math.max(0,Math.min(1,tt));const d=Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy);
    let k=Math.max(0,Math.min(1,(rp+soft-d)/(2*soft+.01)+.5));if(tt<0)k*=Math.max(0,1+tt*L2**.5/(soft+1));if(k<=0)continue;const f=1-amt*k*(.6+.4*(1-t)),i=(y*W+x)*3;img[i]*=f;img[i+1]*=f;img[i+2]*=f}}
const FCOL=[[40,180,230],[230,200,40],[240,240,240],[200,40,160],[25,25,28],[230,60,40]];
function drawDart(img,cam,d,bb,part){const{tip:[x,y],dir,g,light}=d,at=s=>[x+dir[0]*s,y+dir[1]*s,dir[2]*s],sh=s=>{const p=at(s);return[p[0]-p[2]*light[0],p[1]-p[2]*light[1],0]};
  if(part!=='body'&&light[2]>0)shadow(img,cam,sh(0),sh(g.end),g.br*.9,light[2],light[3],bb);if(part==='shadow')return;
  capsule(img,cam,at(0),at(g.pt),g.pr,1.15,g.pc,true,bb);
  capsule(img,cam,at(g.pt),at(g.pt+g.bl),g.br,g.br,g.bc,true,bb);
  capsule(img,cam,at(g.pt+g.bl),at(g.end-30),2.1,2.1,[30,30,32],true,bb);
  capsule(img,cam,at(g.end-36),at(g.end),9,9,g.fc,false,bb)}
// Unschärfe (separables Gauß) in einem Ausschnitt, auf Vorher und Nachher identisch
function blur(img,bb,sig){if(sig<.3)return;const r=Math.ceil(sig*2.5),k=[];let s=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*sig*sig));k.push(v);s+=v}k.forEach((v,i)=>k[i]=v/s);
  const[x0,y0,x1,y1]=[Math.max(r,bb[0]-r*2),Math.max(r,bb[1]-r*2),Math.min(W-1-r,bb[2]+r*2),Math.min(H-1-r,bb[3]+r*2)],tw=x1-x0+1,th=y1-y0+1,tmp=new Float32Array(tw*th*3);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(let c=0;c<3;c++){let a=0;for(let i=-r;i<=r;i++)a+=img[(y*W+x+i)*3+c]*k[i+r];tmp[((y-y0)*tw+x-x0)*3+c]=a}
  for(let y=y0+r;y<=y1-r;y++)for(let x=x0;x<=x1;x++)for(let c=0;c<3;c++){let a=0;for(let i=-r;i<=r;i++)a+=tmp[((y-y0+i)*tw+x-x0)*3+c]*k[i+r];img[(y*W+x)*3+c]=a}}
function toRGBA(img,roi,noise,gain){const o=new Uint8ClampedArray(W*H*4);const[x0,y0,x1,y1]=roi;let gi=(rnd()*65536)|0;
  for(let y=Math.max(0,y0-2);y<Math.min(H,y1+2);y++)for(let x=Math.max(0,x0-2);x<Math.min(W,x1+2);x++){const i=(y*W+x)*3,j=(y*W+x)*4;
    for(let c=0;c<3;c++){o[j+c]=img[i+c]*gain+GT[(gi++)&65535]*noise}o[j+3]=255}return o}

function newDart(tip){let dir=[gauss()*.18,.08+gauss()*.14,1];const n=Math.hypot(...dir);dir=dir.map(v=>v/n);
  const pt=25+rnd()*15,bl=40+rnd()*15,br=3+rnd()*1.2,end=pt+bl+70+rnd()*20,pr=.75+rnd()*.4;
  return{tip,dir,g:{pt,bl,br,end,pr,pc:[160+rnd()*40,160+rnd()*40,165+rnd()*40],bc:rnd()<.5?[60,60,66]:[150,150,155],fc:FCOL[(rnd()*FCOL.length)|0]},light:null}}
function target(){const k=rnd();
  if(k<.35){const r=Math.sqrt(rnd())*172,a=rnd()*2*Math.PI,p=[r*Math.sin(a),r*Math.cos(a)];p.kind='frei';return p}
  // nahe an Grenzen (Ring- oder Drahtkante, typische Problemfälle wie T20/5)
  const rings=[99,107,162,170,15.9],a=(Math.floor(rnd()*20)*18+(rnd()<.5?9+gauss()*1.2:rnd()*18))*Math.PI/180,r=k<.7?rings[(rnd()*5)|0]+gauss()*2.5:20+rnd()*150;
  const p=[r*Math.sin(a),r*Math.cos(a)];p.kind='grenznah';return p}

const cams=[[35,10,1000],[-40,5,950],[30,-8,1050],[45,15,1000],[-55,12,900],[20,25,1100],[60,0,1000],[-25,-15,950]];
const res={gray:{ok:0,e:[]},old:{e:[],ok:0,miss:0,ms:[]},tip:{e:[],ok:0,miss:0,ms:[],unsure:0,unsureWrong:0,wrongSure:0,confW:[],confR:[]}},fails=[];
const cat={};let total=0;const perCam=Math.ceil(N/cams.length);
for(const[ang,el,dist]of cams){
  const cam=camera(ang,el,dist),base=renderBoard(cam);
  const pts=V.Vision.ref.map(([x,y])=>{const p=cam.proj([x,y,0]);return[p[0]+gauss()*.4,p[1]+gauss()*.4]}),cal=V.Vision.calibrate(pts,W,H);
  for(let r=0;r<perCam&&total<N;r++,total++){
    const light=[gauss()*.5,.3+rnd()*.7,rnd()<.15?0:.15+rnd()*.4,.5+rnd()*3],blurS=rnd()<.3?0:rnd()*1.6,noise=2+rnd()*4;
    const ref=base.slice(),bbOld=[W,H,0,0];
    // alte Pfeile: 0..2, teils dicht neben dem Ziel (Gruppierung, berühren/verdecken)
    const tg=target(),nOld=(rnd()*3)|0;
    // Schatten zuerst, dann Pfeile nach Tiefe (weiter weg zuerst): ein alter Pfeil kann den neuen verdecken
    const olds=[];let grp=false;for(let k=0;k<nOld;k++){const near=rnd()<.6;if(near)grp=true;const o=near?[tg[0]+gauss()*9,tg[1]+gauss()*9]:target(),od=newDart(o);od.light=light;olds.push(od)}
    const d=newDart(tg);d.light=light;d.isNew=true;const depth=q=>cam.proj([q.tip[0]+q.dir[0]*60,q.tip[1]+q.dir[1]*60,q.dir[2]*60])[2];
    const paint=(img,list,bbx)=>{for(const q of list)drawDart(img,cam,q,bbx,'shadow');for(const q of[...list].sort((a,b)=>depth(b)-depth(a)))drawDart(img,cam,q,bbx,'body')};
    paint(ref,olds,bbOld);const cur=base.slice(),bb=[W,H,0,0];paint(cur,[...olds,d],bb);
    // Spitze verdeckt? (ein später gezeichneter alter Pfeil liegt über dem Einstichpunkt)
    const tp0=cam.proj([tg[0],tg[1],0]),ti=(Math.round(tp0[1])*W+Math.round(tp0[0]))*3,hidden=olds.length>0&&Math.abs(cur[ti]-ref[ti])+Math.abs(cur[ti+1]-ref[ti+1])+Math.abs(cur[ti+2]-ref[ti+2])<6&&Math.abs(ref[ti]-base[ti])+Math.abs(ref[ti+1]-base[ti+1])>20;
    const ub=[Math.min(bb[0],bbOld[0]),Math.min(bb[1],bbOld[1]),Math.max(bb[2],bbOld[2]),Math.max(bb[3],bbOld[3])],emp=base.slice();blur(ref,ub,blurS);blur(cur,ub,blurS);blur(emp,ub,blurS);
    const gA=1+gauss()*.01,A=toRGBA(ref,cal.roi,noise,gA),B=toRGBA(cur,cal.roi,noise,gA*(1+gauss()*.015)),E=toRGBA(emp,cal.roi,noise,gA);
    const kind=hidden?'verdeckt':grp?'Gruppe':tg.kind;
    const truth=V.hitAt(tg[0],tg[1]),tp=cam.proj([tg[0],tg[1],0]),bp=cam.proj([tg[0]+d.dir[0]*40,tg[1]+d.dir[1]*40,d.dir[2]*40]),axl=Math.hypot(bp[0]-tp[0],bp[1]-tp[1]),ax=[(bp[0]-tp[0])/axl,(bp[1]-tp[1])/axl];
    const along=im=>[(im[0]-tp[0])*ax[0]+(im[1]-tp[1])*ax[1],(im[0]-tp[0])*ax[1]-(im[1]-tp[1])*ax[0]];
    // bisherige Methode
    // Laufzeit: CPU-Zeit, Minimum aus 3 Durchläufen (unabhängig von Last anderer Prozesse und Speicherbereinigung des Prüfstands)
    const tm=f=>{let best=1e9,r;for(let k=0;k<3;k++){const c0=process.cpuUsage();r=f();const c=process.cpuUsage(c0);best=Math.min(best,(c.user+c.system)/1e3)}return[r,best]};
    const[o,msO]=tm(()=>V.Vision.dart(V.Vision.diff(A,B,cal),cal,A,B));res.old.ms.push(msO);
    const C=(cat[kind]=cat[kind]||{n:0,old:0,tip:0,occ:0});C.n++;
    if(!o)res.old.miss++;else{const e=Math.hypot(o.x-tg[0],o.y-tg[1]);res.old.e.push(e);(res.old.al=res.old.al||[]).push(along(o.img));const h=V.hitAt(o.x,o.y);if(h.n===truth.n&&h.m===truth.m){res.old.ok++;C.old++}}
    // neues Modul (eigene Differenz, Suchbereich wie Vision: cal.roi)
    const[t,msT]=tm(()=>Tip.locate({a:A,b:B,empty:E,w:W,h:H,inv:cal.inv,foot:cal.foot,box:cal.roi}));res.tip.ms.push(msT);
    {const gray=X=>{const g=new Uint8Array(W*H);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(X[j]*77+X[j+1]*150+X[j+2]*29)>>8;return g};
      const tg2=Tip.locate({a:gray(A),b:gray(B),w:W,h:H,inv:cal.inv,foot:cal.foot,box:cal.roi});if(tg2){const f2=Tip.field(tg2.x,tg2.y);if(f2.n===truth.n&&f2.m===truth.m)res.gray.ok++;res.gray.e.push(Math.hypot(tg2.x-tg[0],tg2.y-tg[1]))}}
    if(!t){res.tip.miss++;continue}
    const e=Math.hypot(t.x-tg[0],t.y-tg[1]);res.tip.e.push(e);(res.tip.al=res.tip.al||[]).push(along(t.img));const okF=t.field.n===truth.n&&t.field.m===truth.m;if(okF){res.tip.ok++;C.tip++}if(t.occluded)C.occ++;
    (okF?res.tip.confR:res.tip.confW).push(t.conf);
    if(process.env.CSV)fs.appendFileSync(process.env.CSV,JSON.stringify({e,okF,dist:t.field.dist,mmpx:t.dbg.mmpx,blur:blurS,noise,nOld,...t.dbg,ax:undefined,conf:t.conf})+'\n');
    if(t.unsure){res.tip.unsure++;if(!okF)res.tip.unsureWrong++}else if(!okF)res.tip.wrongSure++;
    if(process.env.DUMP&&(!okF||e>6)){const S2=110,cx=Math.round(tp[0]),cy=Math.round(tp[1]),buf=Buffer.alloc(4*S2*S2*3*4);
      for(let yy=0;yy<4*S2;yy++)for(let xx=0;xx<4*S2;xx++){const X=cx-S2*2+xx,Y=cy-S2*2+yy,o2=(yy*4*S2+xx)*3;if(X<0||Y<0||X>=W||Y>=H)continue;const i=(Y*W+X)*4;buf[o2]=B[i];buf[o2+1]=B[i+1];buf[o2+2]=B[i+2];
        if(Math.hypot(X-tp[0],Y-tp[1])<1.6){buf[o2]=0;buf[o2+1]=255;buf[o2+2]=0}if(Math.hypot(X-t.img[0],Y-t.img[1])<1.6){buf[o2]=255;buf[o2+1]=0;buf[o2+2]=255}if(o&&Math.hypot(X-o.img[0],Y-o.img[1])<1.6){buf[o2]=0;buf[o2+1]=80;buf[o2+2]=255}}
      fs.writeFileSync(process.env.DUMP+'/f'+total+'.ppm',Buffer.concat([Buffer.from('P6 '+4*S2+' '+4*S2+' 255\n'),buf]))}
    if(!okF||e>6)fails.push(`#${total} along=${along(t.img).map(v=>v.toFixed(1))} `+`cam ${ang}/${el} ${V.Vision&&lab(truth)}->${t.field.label} e=${e.toFixed(1)}mm alt=${o?Math.hypot(o.x-tg[0],o.y-tg[1]).toFixed(1):'-'} conf=${t.conf.toFixed(2)} unsure=${t.unsure} grenze=${t.field.dist.toFixed(1)} blur=${blurS.toFixed(1)} alte=${nOld} imgErr=${Math.hypot(t.img[0]-tp[0],t.img[1]-tp[1]).toFixed(1)}px dbg=${JSON.stringify(t.dbg,(k,v)=>typeof v==='number'?+v.toFixed(2):v)}`);
  }
}
function lab(d){return!d.m?'0':d.n===25?(d.m===2?'Bull':'25'):(d.m===3?'T':d.m===2?'D':'')+d.n}
const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(s.length*p))]:NaN},mean=a=>a.reduce((s,v)=>s+v,0)/(a.length||1),f=v=>v.toFixed(2);
for(const[k,n]of[['old','bisher (Vision.dart)'],['tip','neu (Tip.locate)']]){const r=res[k];
  console.log(`${n.padEnd(22)} Feld richtig ${r.ok}/${total} (${(100*r.ok/total).toFixed(1)} %), nicht gefunden ${r.miss}, Fehler mittel ${f(mean(r.e))} mm, Median ${f(q(r.e,.5))} mm, 95 % ${f(q(r.e,.95))} mm, Laufzeit mittel ${f(mean(r.ms))} ms, 95 % ${f(q(r.ms,.95))} ms`)}
for(const k of['old','tip']){const a=res[k].al||[];console.log(k,'Ausreißer: zu kurz (>3 px vor Spitze)',a.filter(v=>v[0]>3).length,'zu weit (>3 px)',a.filter(v=>v[0]<-3).length,'quer >2 px',a.filter(v=>Math.abs(v[1])>2).length);console.log(k,'Bildfehler entlang Achse (+ = zur Flight) Median',f(q(a.map(v=>v[0]),.5)),'px, |quer| Median',f(q(a.map(v=>Math.abs(v[1])),.5)),'px; entlang 10/90 %',f(q(a.map(v=>v[0]),.1)),f(q(a.map(v=>v[0]),.9)))}
console.log('Feld richtig je Fall (bisher / neu):',Object.entries(cat).map(([k,c])=>`${k} ${c.n}: ${(100*c.old/c.n).toFixed(0)} % / ${(100*c.tip/c.n).toFixed(0)} %`+(k==='verdeckt'?` (als verdeckt erkannt ${c.occ})`:'')).join(', '));
console.log(`neu mit Graustufen-Eingabe: Feld richtig ${res.gray.ok}/${total} (${(100*res.gray.ok/total).toFixed(1)} %), Median ${f(q(res.gray.e,.5))} mm, 95 % ${f(q(res.gray.e,.95))} mm`);
const T=res.tip;console.log(`Tip: unsicher markiert ${T.unsure}, davon wirklich falsch ${T.unsureWrong}; falsch ohne Markierung ${T.wrongSure}; Sicherheit mittel richtig ${f(mean(T.confR))}, falsch ${f(mean(T.confW))}`);
if(process.env.V)console.log(fails.join('\n'));
if(process.env.JSON)fs.writeFileSync(process.env.JSON,JSON.stringify({total,old:{ok:res.old.ok,mean:mean(res.old.e),p95:q(res.old.e,.95)},tip:{ok:T.ok,mean:mean(T.e),p95:q(T.e,.95)}}));
