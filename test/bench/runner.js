/* Prüfstand Treffererkennung: läuft in der echten App-Seite. Erzeugt die Bildfolge eines Falls und füttert
   damit dieselben Einstiegspunkte wie die App (Vision.refine -> Vision.calibrate -> new Watcher -> feed). */
(function(){
'use strict';
const BS=window.BenchScene;
const V3n=a=>{const n=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/n,a[1]/n,a[2]/n]};
function rot(dir,axis,deg){// Rodrigues
  const a=deg*Math.PI/180,k=V3n(axis),c=Math.cos(a),s=Math.sin(a),d=V3n(dir),kd=k[0]*d[0]+k[1]*d[1]+k[2]*d[2];
  const cr=[k[1]*d[2]-k[2]*d[1],k[2]*d[0]-k[0]*d[2],k[0]*d[1]-k[1]*d[0]];return[0,1,2].map(i=>d[i]*c+cr[i]*s+k[i]*kd*(1-c))}

/* Bildfolge eines Falls als Liste von Zuständen; step = Index des Schritts, zu dem Meldungen gehören */
function frames(spec,sc){
  const R=BS.rng(spec.seed*13+5),F=[],stuck=[],W=spec.W,H=spec.H;let off=[0,0];
  const jit=()=>spec.jitter?[off[0]+(R()-.5)*2*spec.jitter,off[1]+(R()-.5)*2*spec.jitter]:off;
  const still=(n,step)=>{for(let i=0;i<n;i++)F.push({step,darts:stuck.map(d=>({d})),offset:jit()})};
  still(7,-1);
  spec.steps.forEach((s,si)=>{
    if(s.type==='throw'||s.type==='bounce'){const d=s.dart;
      // im Flug: verwischt vor der Scheibe
      if(s.fly||s.type==='bounce'){const tv=V3n([d.dir[0]*.3,.12,1]),blur=[];for(let k=0;k<4;k++){const z=260+k*45;blur.push({...d,tip:[d.tip[0]+tv[0]*z,d.tip[1]+tv[1]*z],depth:-tv[2]*z})}
        F.push({step:si,darts:[...stuck.map(q=>({d:q})),{blur}],offset:jit()})}
      if(s.type==='bounce'){// trifft, (steckt kurz,) fällt nach unten weg
        for(let i=0;i<(s.stick||0);i++)F.push({step:si,darts:[...stuck.map(q=>({d:q})),{d}],offset:jit()});
        const fall=[];for(let k=0;k<4;k++)fall.push({...d,tip:[d.tip[0]+k*4,d.tip[1]-20-k*30],depth:-(15+k*25),dir:rot(d.dir,[1,0,0],25+k*20)});
        F.push({step:si,darts:[...stuck.map(q=>({d:q})),{blur:fall}],offset:jit()});
        still(7,si);return}
      off=[off[0]+s.shift[0],off[1]+s.shift[1]];
      // Nachschwingen nach dem Einschlag
      const ax=[d.dir[1]||.1,-d.dir[0],0],amps=[4.5,-2.2,1].slice(0,s.wobble||0);
      for(const a of amps){F.push({step:si,darts:[...stuck.map(q=>({d:q})),{blur:[-1,0,1].map(t=>({...d,dir:rot(d.dir,ax,a*(.5+.5*t))}))}],offset:jit(),aeKick:s.aeKick})}
      stuck.push(d);
      if(!amps.length)F.push({step:si,darts:stuck.map(q=>({d:q})),offset:jit(),aeKick:s.aeKick});
      still(s.hold||7,si);return}
    if(s.type==='pull'){
      const cam=sc.cam,from=s.from||[spec.cam.az>0?W*.85:W*.15,H+120];
      const handAt=d=>{const p=BS.dartParts(d),m=p.parts[3].B,q=sc.proj(m);return[q[0],q[1]]};
      let last=from;
      while(stuck.length){const d=stuck[0],hp=handAt(d);
        F.push({step:si,darts:stuck.map(q=>({d:q})),hand:{from,pos:[(last[0]+hp[0])/2,(last[1]+hp[1])/2],vel:[hp[0]-last[0],hp[1]-last[1]].map(v=>v*.5),blur:1,skin:s.skin,sleeve:s.sleeve},offset:jit(),aeKick:.05});
        const n=s.slow?4:1;for(let i=0;i<n;i++)F.push({step:si,darts:stuck.map(q=>({d:q})),hand:{from,pos:[hp[0]+(R()-.5)*1.2,hp[1]+(R()-.5)*1.2],grip:1,skin:s.skin,sleeve:s.sleeve},offset:jit(),aeKick:.05});
        stuck.shift();const away=[hp[0]+(from[0]-hp[0])*.3,hp[1]-40];
        F.push({step:si,darts:stuck.map(q=>({d:q})),hand:{from,pos:away,vel:[away[0]-hp[0],away[1]-hp[1]],blur:1,grip:1,skin:s.skin,sleeve:s.sleeve},offset:jit(),aeKick:.04});last=away}
      F.push({step:si,darts:[],hand:{from,pos:[(last[0]+from[0])/2,(last[1]+from[1])/2],vel:[from[0]-last[0],from[1]-last[1]].map(v=>v*.5),blur:1,skin:s.skin,sleeve:s.sleeve},offset:jit()});
      still(9,si)}
  });
  return F;
}

async function runCase(spec,opt={}){
  const t0=performance.now();
  const sc=new BS.Scene(spec),W=spec.W,H=spec.H,R=BS.rng(spec.seed*31+7);
  const tBg=performance.now()-t0;
  const F=frames(spec,sc);
  // Einrichten wie in der App: vier Punkte (mit etwas Tippfehler), Feinabgleich auf der leeren Scheibe, Homographie
  const first=await sc.render(F[0]);
  const truth=Vision.ref.map(([x,y])=>sc.proj([x,y,0]).slice(0,2));
  const gs=()=>{let u=R()||1e-9,v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
  let P=truth.map(p=>[p[0]+gs()*1.5,p[1]+gs()*1.5]),fineOk=false;
  try{for(let k=0;k<4;k++){const r=Vision.refine(P,first,W,H);if(!r||!r.ok)break;fineOk=true;const mv=r.pts.reduce((a,q,i)=>Math.max(a,Math.hypot(q[0]-P[i][0],q[1]-P[i][1])),0);P=r.pts;if(mv<.3)break}}catch(e){}
  const calErr=Math.max(...P.map((p,i)=>Math.hypot(p[0]-truth[i][0],p[1]-truth[i][1])));
  const cal=Vision.calibrate(P,W,H);
  const ev=[];let cur=-1,fi=0;const states={};
  const w=new Watcher(cal,{state(s){states[s]=(states[s]||0)+1},dart(t){ev.push({k:'dart',step:cur,frame:fi,nach:fi-F.findIndex(f=>f.step===cur),x:t.x,y:t.y,img:t.img})},takeout(){ev.push({k:'takeout',step:cur,frame:fi})},blind(){ev.push({k:'blind',step:cur,frame:fi})}});
  const times=[],shots={};let rt=0;
  for(fi=0;fi<F.length;fi++){const f=F[fi];cur=f.step;const a=performance.now();const img=fi===0?first:await sc.render(f);rt+=performance.now()-a;
    const b=performance.now();w.feed(img);times.push(performance.now()-b);
    // letztes Bild jedes Wurfs merken (für Ausschnitte)
    if(opt.dump&&(F[fi+1]?.step!==f.step))shots[f.step]=img.slice();
    if(opt.dump&&fi===0)shots.empty=img.slice();
    if(opt.dump&&f.hand&&f.hand.grip&&!shots.hand)shots.hand=img.slice();
    if(opt.dump&&f.darts.some(d=>d.blur)&&f.step>=1&&!shots.motion)shots.motion=img.slice()}
  const out={id:spec.id,ev,times,calErr,fineOk,frames:F.length,states,renderMs:Math.round(rt),bgMs:Math.round(tBg),truthImg:{}};
  spec.steps.forEach((s,i)=>{if(s.dart){const q=sc.proj([s.dart.tip[0],s.dart.tip[1],0]);const o=F.filter(f=>f.step===i).pop()?.offset||[0,0];out.truthImg[i]=[q[0]+o[0],q[1]+o[1]]}});
  if(opt.dump){out.png={};
    for(const k of['hand','motion','empty'])if(shots[k])out.png[k]=await BS.png(shots[k],W,H,[]);
    for(const[k,img]of Object.entries(shots)){if(!/^\d+$/.test(k))continue;const i=+k,t=out.truthImg[i];if(!t)continue;
      const marks=[{x:t[0],y:t[1],col:'#00ff66',r:7}];for(const e of ev)if(e.step===i&&e.k==='dart')marks.push({x:e.img[0],y:e.img[1],col:'#ff00ff',r:7});
      out.png['crop'+i]=await BS.crop(img,W,H,t[0],t[1],120,4,marks)}
    const lastK=Object.keys(shots).filter(k=>/^\d+$/.test(k)).map(Number).filter(i=>spec.steps[i]?.type==='throw').pop();
    if(lastK!=null){const marks=[];spec.steps.forEach((s,i)=>{if(s.type==='throw'&&i<=lastK){const t=out.truthImg[i];marks.push({x:t[0],y:t[1],col:'#00ff66',r:6})}});
      for(const e of ev)if(e.k==='dart')marks.push({x:e.img[0],y:e.img[1],col:'#ff00ff',r:9});
      out.png.full=await BS.png(shots[lastK],W,H,marks);out.png.fullRaw=await BS.png(shots[lastK],W,H,[])}}
  return out;
}

/* Eigene Fotos: Bilder per URL, Kalibrierpunkte aus der Beschreibung oder automatisch */
async function loadImg(url,maxSide){const b=await(await fetch(url)).blob(),bm=await createImageBitmap(b),k=Math.min(1,maxSide/Math.max(bm.width,bm.height)),W=Math.round(bm.width*k),H=Math.round(bm.height*k);
  const cv=new OffscreenCanvas(W,H),g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0,W,H);return{W,H,k,data:g.getImageData(0,0,W,H).data}}
async function runReal(item){
  const imgs=[];for(const u of item.urls)imgs.push(await loadImg(u,1920));
  const{W,H}=imgs[0];let P=null,how='';
  if(item.pts){const k=imgs[0].k*(item.ptsScale||1);P=item.pts.map(p=>[p[0]*k,p[1]*k]);how='Punkte'}
  else{const r=Vision.auto(imgs[0].data,W,H);if(!r.ok)return{id:item.id,err:'Scheibe nicht gefunden: '+r.why};P=r.pts;how='automatisch'}
  try{for(let k=0;k<4;k++){const r=Vision.refine(P,imgs[0].data,W,H);if(!r||!r.ok)break;P=r.pts}}catch(e){}
  const cal=Vision.calibrate(P,W,H),ev=[];let cur=-1;
  const w=new Watcher(cal,{state(){},dart(t){ev.push({k:'dart',step:cur,x:t.x,y:t.y,img:t.img})},takeout(){ev.push({k:'takeout',step:cur})},blind(){ev.push({k:'blind',step:cur})}});
  const times=[];const feed=d=>{const a=performance.now();w.feed(d);times.push(performance.now()-a)};
  const R=BS.rng(5),noisy=d=>{const o=new Uint8ClampedArray(d);for(let i=0;i<o.length;i+=4){const n=(R()-.5)*4;o[i]+=n;o[i+1]+=n;o[i+2]+=n}return o};
  const block=d=>{const o=new Uint8ClampedArray(d);for(let y=H*.3|0;y<H;y++)for(let x=W*.55|0;x<W*.95;x++){const i=(y*W+x)*4;o[i]=o[i]*.4+60;o[i+1]=o[i+1]*.4+45;o[i+2]=o[i+2]*.4+40}return o};
  for(let i=0;i<7;i++)feed(noisy(imgs[0].data));
  for(let s=1;s<imgs.length;s++){cur=s-1;if(imgs[s].W!==W||imgs[s].H!==H)return{id:item.id,err:'Bildgröße wechselt'};feed(block(imgs[s].data));for(let i=0;i<7;i++)feed(noisy(imgs[s].data))}
  cur=imgs.length-1;feed(block(imgs[0].data));for(let i=0;i<9;i++)feed(noisy(imgs[0].data));
  return{id:item.id,ev,times,how,W,H};
}
window.BenchRun={runCase,runReal,frames};
})();
