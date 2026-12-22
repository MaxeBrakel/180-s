// Prüfstand automatische Scheibensuche: rendert Scheiben aus vielen Blickwinkeln (auch verdreht, dunkel, verrauscht, mit Störobjekten)
// Aufruf: node test/autocal.js [index.html]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','index.html'),'utf8');
const a=src.indexOf('/* ---------- Scheibe'),b=src.indexOf('/* ---------- ENDE ERKENNUNG');
const V=new Function(src.slice(a,b)+';return{ORDER,R,hitAt,Vision}')();
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const gauss=()=>{let u=rnd()||1e-9,v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const W=+(process.env.W||960),H=+(process.env.H||720);
function camera(angDeg,elevDeg,dist,rollDeg,fov){const a=angDeg*Math.PI/180,e=elevDeg*Math.PI/180,ro=rollDeg*Math.PI/180;
  const C=[dist*Math.sin(a)*Math.cos(e),dist*Math.sin(e),dist*Math.cos(a)*Math.cos(e)];const n=Math.hypot(...C);const fw=C.map(v=>-v/n);
  const up0=[0,1,0];let r=[fw[1]*up0[2]-fw[2]*up0[1],fw[2]*up0[0]-fw[0]*up0[2],fw[0]*up0[1]-fw[1]*up0[0]];const rn=Math.hypot(...r);r=r.map(v=>v/rn);
  let u=[r[1]*fw[2]-r[2]*fw[1],r[2]*fw[0]-r[0]*fw[2],r[0]*fw[1]-r[1]*fw[0]];
  const r2=r.map((v,i)=>v*Math.cos(ro)+u[i]*Math.sin(ro)),u2=u.map((v,i)=>-r[i]*Math.sin(ro)+v*Math.cos(ro));r=r2;u=u2;
  const F=W*fov;
  return{C,proj(P){const d=[P[0]-C[0],P[1]-C[1],P[2]-C[2]];const z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2];return[W/2+F*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/z,H/2-F*(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/z]},
    ray(px,py){const x=(px-W/2)/F,y=-(py-H/2)/F;return[fw[0]+x*r[0]+y*u[0],fw[1]+x*r[1]+y*u[1],fw[2]+x*r[2]+y*u[2]]}}}
function boardColor(x,y,clutter){const R=V.R,rr=Math.hypot(x,y),wire=w=>Math.abs(rr-w)<0.6;
  if(rr>225){for(const c of clutter)if(Math.hypot(x-c[0],y-c[1])<c[2])return c[3];return[150,140,125]}
  if(rr>V.R.d2)return[22,20,18];
  if(wire(R.bull)||wire(R.outer)||wire(R.t1)||wire(R.t2)||wire(R.d1)||wire(R.d2))return[190,190,185];
  if(rr<=R.bull)return[200,40,35];if(rr<=R.outer)return[30,130,70];
  const ang=(Math.atan2(x,y)*180/Math.PI+369)%360,i=Math.floor(ang/18)%20,fr=ang%18;
  if((fr<0.5||fr>17.5)&&rr>R.outer)return[190,190,185];
  const dark=i%2===0,ring=(rr>=R.t1&&rr<=R.t2)||(rr>=R.d1);
  return ring?(dark?[200,40,35]:[30,130,70]):(dark?[25,23,20]:[235,220,180])}
function render(cam,light,noise,clutter,grad){const o=new Uint8ClampedArray(W*H*4);
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const d=cam.ray(px,py),t=-cam.C[2]/d[2],x=cam.C[0]+t*d[0],y=cam.C[1]+t*d[1];
    const c=t>0?boardColor(x,y,clutter):[90,90,90],l=light*(1-grad*(x+250)/500);const i=(py*W+px)*4;for(let k=0;k<3;k++)o[i+k]=c[k]*l+gauss()*noise;o[i+3]=255}return o}
const cases=[];
for(const ang of[0,25,45,-35])for(const el of[0,15])cases.push({ang,el,dist:1000,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0});
cases.push({ang:30,el:10,dist:1000,roll:12,fov:.95,light:1,noise:3,cl:0,grad:0},{ang:-30,el:5,dist:1000,roll:-15,fov:.95,light:1,noise:3,cl:0,grad:0});
cases.push({ang:20,el:8,dist:1700,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0},{ang:20,el:8,dist:700,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0});
cases.push({ang:35,el:10,dist:1000,roll:0,fov:.95,light:.45,noise:6,cl:0,grad:0},{ang:35,el:10,dist:1000,roll:0,fov:.95,light:1,noise:8,cl:0,grad:.5});
cases.push({ang:30,el:10,dist:1000,roll:5,fov:.95,light:1,noise:3,cl:1,grad:0},{ang:-40,el:12,dist:1100,roll:-5,fov:.95,light:.8,noise:5,cl:1,grad:.3});
cases.push({ang:55,el:5,dist:1000,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0},{ang:-50,el:20,dist:1000,roll:3,fov:.95,light:.7,noise:4,cl:0,grad:.2});
cases.push({ang:15,el:5,dist:2600,roll:0,fov:.95,light:1,noise:3,cl:1,grad:0},{ang:0,el:25,dist:1000,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0});
// Angeschnitten (cut: Anteil des Double-Rings im Durchmesser außerhalb, Seite), dunkel, zu nah (oben und unten zugleich hinaus)
for(const[side,cut]of[['links',.15],['rechts',.15],['oben',.2],['unten',.2]])cases.push({ang:20,el:8,dist:900,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0,side,cut});
cases.push({ang:20,el:8,dist:390,roll:0,fov:.95,light:1,noise:3,cl:0,grad:0,nah:1},{ang:20,el:8,dist:1000,roll:0,fov:.95,light:.18,noise:3,cl:0,grad:0},{ang:-30,el:8,dist:1000,roll:0,fov:.95,light:.12,noise:3,cl:0,grad:.2});
let ok=0,res=[];
for(const c of cases){const cam=camera(c.ang,c.el,c.dist,c.roll,c.fov);
  const clutter=c.cl?[[-330,120,60,[200,30,30]],[320,-200,70,[30,150,60]],[300,250,45,[210,50,40]]]:[];
  if(c.side){const R0=[...Array(72)].map((_,i)=>cam.proj([170*Math.sin(i*Math.PI/36),170*Math.cos(i*Math.PI/36),0])),xs=R0.map(p=>p[0]),ys=R0.map(p=>p[1]),dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys),p0=cam.proj,r0=cam.ray;
    const mx=c.side==='links'?-Math.min(...xs)-c.cut*dx:c.side==='rechts'?W-Math.max(...xs)+c.cut*dx:0,my=c.side==='oben'?-Math.min(...ys)-c.cut*dy:c.side==='unten'?H-Math.max(...ys)+c.cut*dy:0;
    cam.proj=P=>{const p=p0(P);return[p[0]+mx,p[1]+my]};cam.ray=(x,y)=>r0(x-mx,y-my)}
  const img=render(cam,c.light,c.noise,clutter,c.grad),truth=V.Vision.ref.map(([x,y])=>cam.proj([x,y,0]));
  const t0=Date.now(),r=V.Vision.auto(img,W,H),ms=Date.now()-t0;
  const err=r.ok?Math.max(...r.pts.map((p,i)=>Math.hypot(p[0]-truth[i][0],p[1]-truth[i][1]))):null;
  const ab=r.ok&&V.Vision.cut(r.pts,W,H),sides=ab?['links','rechts','oben','unten'].filter(k=>ab[k]>.004).join(' '):'',good=r.ok&&err<3&&sides===(c.side||(c.nah?'oben unten':''));if(good)ok++;
  res.push(`${good?'OK ':'XX '} ang ${c.ang} el ${c.el} d ${c.dist} roll ${c.roll} light ${c.light} noise ${c.noise} clutter ${c.cl} grad ${c.grad}${c.side?' '+c.side+' '+c.cut+' ab':''}${c.nah?' zu nah':''} -> ${r.ok?'err '+err.toFixed(2)+'px fine '+r.fine+' rot '+r.rot:'FAIL '+r.why} (${ms}ms)`)}
console.log(res.join('\n'));console.log(`gefunden ${ok}/${cases.length}`);process.exitCode=ok===cases.length?0:1;
