// Prüfstand Treffererkennung: Szenarien mit festen Seeds. Liefert vollständig festgelegte Fälle (spec) für scene.js.
// Jeder Fall: Kamera, Licht, Aussehen, Rauschen und eine Schrittfolge (Würfe, Abpraller, Ziehen mit der Hand).
require('./scene.js');
const BS=globalThis.BenchScene,{ORDER,RING,rng}=BS;
const W=1280,H=720;// Arbeitsbild der App: 1920x1080 wird auf 1280x720 verkleinert

function hitAt(x,y){const r=Math.hypot(x,y);
  if(r<=RING.bull)return{n:25,m:2};if(r<=RING.outer)return{n:25,m:1};if(r>RING.d2)return{n:0,m:0};
  const a=(Math.atan2(x,y)*180/Math.PI+369)%360;return{n:ORDER[Math.floor(a/18)%20],m:r>=RING.d1?2:r>=RING.t1&&r<=RING.t2?3:1}}
const lab=h=>!h.m?'0':h.n===25?(h.m===2?'Bull':'25'):(h.m===3?'T':h.m===2?'D':'')+h.n;
function edgeDist(x,y){const r=Math.hypot(x,y);let d=Math.min(...[RING.bull,RING.outer,RING.t1,RING.t2,RING.d1,RING.d2].map(q=>Math.abs(r-q)));
  if(r>RING.outer&&r<RING.d2){const a=(Math.atan2(x,y)*180/Math.PI+369)%18;d=Math.min(d,r*Math.sin(Math.min(a,18-a)*Math.PI/180))}return d}
const polar=(r,deg)=>[r*Math.sin(deg*Math.PI/180),r*Math.cos(deg*Math.PI/180)];
const segDeg=n=>ORDER.indexOf(n)*18;

function mk(seed){const R=rng(seed);const u=(a,b)=>a+(b-a)*R(),gs=()=>{let x=R()||1e-9,y=R();return Math.sqrt(-2*Math.log(x))*Math.cos(2*Math.PI*y)},pick=a=>a[Math.floor(R()*a.length)],sgn=()=>R()<.5?-1:1;return{R,u,gs,pick,sgn}}

const FLIGHTS=[[40,170,230],[235,200,40],[240,240,240],[210,40,150],[30,30,30],[230,80,30],[60,200,90]];
function baseCase(scen,k,seed,o={}){const g=mk(seed);
  const side=g.sgn();
  const cam={az:side*(o.az||g.u(22,48)),el:o.el??g.u(-4,20),dist:o.dist||g.u(760,980),roll:g.u(-3,3),hfov:g.u(60,70),k1:g.u(-.06,.03),pp:[g.u(-12,12),g.u(-8,8)],target:[g.u(-25,25),g.u(-20,20),0]};
  const pal=g.pick([{dark:[24,23,21],light:[226,208,165],red:[190,36,36],green:[22,118,62]},{dark:[30,28,26],light:[214,196,150],red:[170,30,30],green:[18,100,55]},{dark:[18,18,18],light:[236,222,182],red:[205,45,40],green:[30,130,75]}]);
  const look={seed:1+Math.floor(g.R()*9),pal,wear:Math.floor(g.u(0,260)),wall:g.pick([[175,168,155],[200,198,192],[120,95,70],[90,100,115]]),catchR:g.R()<.6?g.u(290,340):0,catchCol:g.pick([[22,22,24],[150,30,30],[30,50,120]])};
  const light=o.light||{preset:g.pick(['ring','decke','ring','decke']),level:g.u(.9,1.08)};
  const noise={sigma:o.sigma??g.u(2,4),chroma:g.u(.8,2),jpeg:g.u(.72,.9)};
  const ae={rate:.35,jitter:.004,wb:.004,flicker:o.flicker||0};
  // Pfeilsatz des Spielers
  const body={point:g.u(28,34),barrel:g.u(40,52),shaft:g.u(30,40),br:g.u(3,3.8),shaftCol:g.pick([[28,28,30],[180,180,185],[30,60,160],[160,30,30]])};
  const fc=g.pick(FLIGHTS);
  return{g,spec:{id:`${scen}#${k}`,scen,k,seed,W,H,cam,look,light,noise,ae,tone:g.u(0,.12),body,fc,steps:[]}};
}
function dart(g,spec,tip,o={}){
  let dir=[o.dx??g.gs()*.12,o.dy??g.u(.04,.32),1];
  return{tip:[+tip[0].toFixed(3),+tip[1].toFixed(3)],dir,body:spec.body,flightCol:spec.fc,flightRot:g.u(0,90)};
}
// Spitze kann nicht im Draht stecken (Draht ca. 1,1 mm dick): leicht wegschieben
function offWire(g,tip){let t=tip;for(let i=0;i<30&&edgeDist(t[0],t[1])<.6;i++){const a=g.u(0,2*Math.PI);t=[tip[0]+.7*Math.cos(a)*(1+i/10),tip[1]+.7*Math.sin(a)*(1+i/10)]}return t}
const throwStep=(g,spec,tip,o={})=>{const d=dart(g,spec,offWire(g,tip),o);const h=hitAt(d.tip[0],d.tip[1]);
  return{type:'throw',dart:d,fly:o.fly??(g.R()<.5),wobble:o.wobble??(g.R()<.7?2:1),shift:o.shift||[0,0],aeKick:o.aeKick||0,
    truth:{x:d.tip[0],y:d.tip[1],label:lab(h),n:h.n,m:h.m,edge:+edgeDist(d.tip[0],d.tip[1]).toFixed(2)},note:o.note||''}};
const pullStep=(g,o={})=>({type:'pull',slow:o.slow??(g.R()<.4),skin:g.pick([[205,150,120],[170,120,90],[120,80,60],[225,180,150]]),sleeve:g.pick([[40,50,80],[150,40,40],[200,200,200],[30,30,30]]),from:o.from||null});
function scatter(g,aim,sd){return[aim[0]+g.gs()*sd,aim[1]+g.gs()*sd]}
const AIMS=[polar(103,0),polar(103,segDeg(19)),polar(0,0),polar(166,segDeg(16)),polar(103,segDeg(18)),polar(136,segDeg(5))];

/* Pfeil, der genau dort landet, wo ein anderer ihn verdeckt (oder umgekehrt) */
function occluding(g,spec,d1,mode){
  const cam=BS.camera(spec.cam,W,H),p1=BS.dartParts(d1);
  let best=null;
  for(let it=0;it<1500;it++){
    let tip2,d2;
    if(mode==='cover'){// zweiter Pfeil verdeckt die Spitze des ersten
      const a=g.u(0,360),r=g.u(5,28);tip2=[d1.tip[0]+r*Math.sin(a*Math.PI/180),d1.tip[1]+r*Math.cos(a*Math.PI/180)];
      d2=dart(g,spec,tip2);const p2=BS.dartParts(d2),t1=cam.proj(p1.tip);
      let sc=0;for(const pt of p2.parts.slice(1,5)){for(let s=0;s<=1;s+=.1){const P=pt.A.map((v,j)=>v+(pt.B[j]-v)*s),q=cam.proj(P),rp=cam.F*pt.rA/q[2];const dd=Math.hypot(q[0]-t1[0],q[1]-t1[1]);if(q[2]<t1[2]&&dd<rp)sc=Math.max(sc,1+(rp-dd)/rp)}}
      if(sc>0&&Math.hypot(tip2[0]-d1.tip[0],tip2[1]-d1.tip[1])>4&&(!best||sc>best.sc))best={sc,d2};
    }else{// Spitze des zweiten liegt hinter dem Körper des ersten
      const pt=g.pick(p1.parts.slice(1,5)),s=g.u(.1,.9),P=pt.A.map((v,j)=>v+(pt.B[j]-v)*s),q=cam.proj(P),ray=cam.ray(q[0]+.5,q[1]+.5),t=-cam.C[2]/ray[2];
      tip2=[cam.C[0]+t*ray[0],cam.C[1]+t*ray[1]];if(Math.hypot(tip2[0]-d1.tip[0],tip2[1]-d1.tip[1])<6||Math.hypot(...tip2)>RING.d2)continue;
      d2=dart(g,spec,tip2);best={sc:1,d2};break}
  }
  return best&&best.d2;
}

const SCEN={
  alltag:{n:8,desc:'Normale Würfe, Ringlicht oder Deckenlicht, Kamera 20–50° seitlich',make(g,s){
    for(let i=0;i<3;i++)s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),22)));s.steps.push(pullStep(g))}},
  segmentgrenze:{n:8,desc:'Spitze 0,8–1,5 mm neben einem Segmentdraht',make(g,s){
    for(let i=0;i<3;i++){const b=Math.floor(g.R()*20)*18+9,r=g.pick([g.u(25,96),g.u(101,105),g.u(112,158),g.u(164,168)]),off=g.sgn()*g.u(.8,1.5);
      const [x,y]=polar(r,b),tx=Math.cos(b*Math.PI/180),ty=-Math.sin(b*Math.PI/180);s.steps.push(throwStep(g,s,[x+tx*off,y+ty*off],{note:'Draht '+off.toFixed(1)+'mm'}))}
    s.steps.push(pullStep(g))}},
  ringkante:{n:8,desc:'Spitze 0,8–1,5 mm innen/außen an Triple-, Double- und Bull-Ring',make(g,s){
    for(let i=0;i<3;i++){const ring=g.pick(['t1','t2','d1','d2','outer','bull','t1','d1']),rr=RING[ring]+g.sgn()*g.u(.8,1.5),a=Math.floor(g.R()*20)*18+g.u(-6,6);
      s.steps.push(throwStep(g,s,polar(rr,a),{note:ring}))}s.steps.push(pullStep(g))}},
  verdeckt:{n:6,desc:'Zweiter Pfeil verdeckt die Spitze des ersten bzw. landet hinter dem ersten',make(g,s){
    const d1tip=scatter(g,g.pick([polar(103,0),polar(60,segDeg(19)),polar(130,segDeg(3)),polar(80,segDeg(6))]),8),t1=throwStep(g,s,d1tip);s.steps.push(t1);
    const mode=s.k%2?'hidden':'cover',d2=occluding(g,s,t1.dart,mode);
    if(d2){const t2=throwStep(g,s,d2.tip,{note:mode==='cover'?'verdeckt Pfeil 1':'Spitze hinter Pfeil 1'});t2.dart=d2;s.steps.push(t2)}
    s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),20)));s.steps.push(pullStep(g))}},
  't20-gruppe':{n:6,desc:'Drei Pfeile dicht im Triple 20',make(g,s){
    const used=[];for(let i=0;i<3;i++){let p;for(let k=0;k<200;k++){p=polar(g.u(100.6,105.4),g.u(-7.2,7.2));if(used.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>4.5))break}used.push(p);
      s.steps.push(throwStep(g,s,p,{dx:g.gs()*.06,dy:g.u(.1,.25),note:'T20-Gruppe'}))}s.steps.push(pullStep(g))}},
  abpraller:{n:6,desc:'Pfeil prallt ab oder fällt nach kurzem Stecken heraus (kein Treffer)',make(g,s){
    const pos=s.k%3;for(let i=0;i<3;i++){if(i===pos){const d=dart(g,s,scatter(g,g.pick(AIMS),20));s.steps.push({type:'bounce',dart:d,stick:s.k%2?2:0,note:s.k%2?'steckt kurz, fällt':'prallt ab'})}
      else s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),22)))}s.steps.push(pullStep(g))}},
  hand:{n:6,desc:'Hand im Bild beim Herausziehen (langsam, verdeckt Pfeile, Belichtung springt)',make(g,s){
    for(let i=0;i<3;i++)s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),25)));s.steps.push(pullStep(g,{slow:s.k%2===0}))}},
  licht:{n:8,light:true,desc:'Dämmerung, Gegenlicht, Farbstich, Flackern, Belichtungsnachregelung',make(g,s){
    for(let i=0;i<3;i++)s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),22),{aeKick:g.R()<.6?g.u(-.07,.07):0}));s.steps.push(pullStep(g))}},
  wackeln:{n:8,desc:'Stativ verrutscht beim Einschlag um 1–3 px (gerade Fälle zusätzlich Zittern ±0,15 px je Bild), Bewegungsunschärfe',make(g,s){
    if(s.k%2===0)s.jitter=.15;for(let i=0;i<3;i++){const a=g.u(0,2*Math.PI),m=g.u(1,3);s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),22),{shift:[m*Math.cos(a),m*Math.sin(a)],wobble:2,fly:true,note:'Versatz '+m.toFixed(1)+'px'}))}s.steps.push(pullStep(g))}},
  steil:{n:8,cam:true,desc:'Extreme Kamerawinkel: 50–60° seitlich, 35–60° von oben, leicht von unten',make(g,s){
    for(let i=0;i<3;i++)s.steps.push(throwStep(g,s,scatter(g,g.pick(AIMS),25)));s.steps.push(pullStep(g))}},
  // Nur auf Wunsch (--only aussen): Würfe neben das Double, Abstand und Pfeilnummer gleichmäßig verteilt. Ungerade Fälle: alle drei daneben, gerade: nur einer, die anderen stecken im Feld
  aussen:{n:48,extra:true,desc:'Daneben: 170–175, 175–185, 185–200, 200–225 mm',make(g,s){
    const Z=[[170.8,175],[175,185],[185,200],[200,223]],j=Math.floor((s.k-1)/2),um=s.k%4>1;
    for(let i=0;i<3;i++){const out=s.k%2||i===j%3,z=Z[(s.k%2?j+i:Math.floor(j/3))%4],m=um?g.u(.3,1):0,a=g.u(0,6.28);
      const t=throwStep(g,s,out?polar(g.u(z[0],z[1]),g.u(0,360)):scatter(g,g.pick(AIMS),22),{shift:[m*Math.cos(a),m*Math.sin(a)],note:out?'außen '+Math.round(z[0]):'innen'});t.hold=32;s.steps.push(t)}s.steps.push(pullStep(g))}},
};
const LIGHTS=[{preset:'daemmerung',level:.45,col:[1.05,.82,.62]},{preset:'gegenlicht',level:.7,window:[-1,1]},{preset:'farbstich',level:.9,col:[.82,1.04,.88]},{preset:'farbstich',level:.85,col:[.8,.92,1.18]},
  {preset:'decke',level:1.15,dir:[-.4,1.6,.6]},{preset:'ring',level:.6},{preset:'gegenlicht',level:.6,window:[1,1],haze:40},{preset:'daemmerung',level:.35,col:[1,.85,.7],dir:[1,.3,.8]}];

function build(filter){
  const out=[];let si=0;
  for(const[name,S]of Object.entries(SCEN)){si++;
    for(let k=1;k<=S.n;k++){const seed=si*1000+k+(+(globalThis.process?.env?.SAAT||0))*50000; // SAAT: andere Zufallswürfe, z. B. zum Lernen
      const o={};
      if(S.light){o.light=LIGHTS[(k-1)%LIGHTS.length];o.sigma=o.light.level<.6?6.5:4.5;if(o.light.preset==='farbstich')o.flicker=.03}
      if(S.cam){const m=(k-1)%4;if(m===0||m===1){o.az=50+((k*7)%10);o.el=m?25:5}else if(m===2){o.az=25;o.el=35+k*2.5}else{o.az=30;o.el=-12}}
      const{g,spec}=baseCase(name,k,seed,o);
      if(S.cam&&o.el>30)spec.cam.az=spec.cam.az*.4;// von oben: kaum seitlich
      S.make(g,spec);delete spec.body;delete spec.fc;
      if(S.extra?filter&&filter(spec,true):!filter||filter(spec))out.push(spec)}}
  return out;
}
module.exports={build,SCEN,hitAt,lab,edgeDist,W,H};
