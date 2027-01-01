/* 180's: runde Figur (aktiv, wenn window.FIGUR in index.html auf 'rund' steht).
   Gleiche Schnittstelle wie js/human.js: A3D_H.build(av,eq,ctx) liefert ein Gerüst mit denselben Gelenken.
   Dadurch passen Hemden, Hosen, Schuhe, Flights und die vorhandenen Tänze aus js/avatar3d.js.
   Arme und Beine sind durchgehende Schläuche, die sync() aus den Gelenken neu biegt. Keine Kugelgelenke.
   Mienen: rig.face('grinsen'|'jubel'|'zittern'|'entsetzt') oder rig.face(blend(a,b,t)). */
(function(){
const TRU=0; // Nahtlage des Trikotbilds: 0 am Rücken
if(!window.THREE||(window.FIGUR&&window.FIGUR!=='rund'))return;
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const hex=c=>new T.Color(c),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sst=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},gs=(d2,s)=>Math.exp(-d2/(s*s)),mix=(a,b,t)=>a+(b-a)*t;
const srgb=t=>{if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t};
const mat=(c,r=.6,o={})=>new T.MeshStandardMaterial({color:c.isColor?c:hex(c),roughness:r,metalness:0,...o});
const M=(g,m,p,s)=>{const o=new T.Mesh(g,m);if(p)o.position.set(...p);if(s)o.scale.set(...s);return o};
const sph=(r=1,w=28,h=20)=>new T.SphereGeometry(r,w,h);

/* ---------- Mienen ----------
   Mund: mw halbe Breite, mo Öffnung, ms Mundwinkel, mt Anteil nach oben, tz Zähne (0 keine, 1 oben, 2 zusammengebissen), sq Welle
   Augen: eo Lid offen, ez zugekniffen, ew Größe, pu Pupille, gx/gy Blick. Brauen: bh Höhe, ba Neigung (+ innen hoch), bs Schiefe
   jaw Kiefer, hs Kopfstreckung, hy Kopf heben, up Haare hoch, sw Schweiß, pale Blässe, ch Wangen */
const FACES={
  grinsen:{mw:.60,mo:.40,ms:.30,mt:.06,tz:1,sq:0,eo:.80,ez:0,ew:1,pu:1,gx:.12,gy:0,bh:0,ba:-.05,bs:.10,jaw:.02,hs:1,hy:0,up:0,sw:0,pale:0,ch:1},
  jubel:{mw:.66,mo:.98,ms:.26,mt:.05,tz:1,sq:0,eo:1,ez:1,ew:1,pu:1,gx:0,gy:0,bh:.17,ba:.10,bs:0,jaw:.30,hs:1.04,hy:.03,up:.25,sw:0,pale:0,ch:1.5},
  zittern:{mw:.70,mo:.60,ms:-.10,mt:.5,tz:2,sq:.085,eo:1,ez:0,ew:1.08,pu:.62,gx:-.55,gy:.15,bh:.08,ba:.52,bs:0,jaw:0,hs:.95,hy:-.10,up:0,sw:1,pale:.12,ch:.5},
  entsetzt:{mw:.33,mo:1.0,ms:0,mt:.42,tz:0,sq:0,eo:1,ez:0,ew:1.34,pu:.36,gx:0,gy:0,bh:.32,ba:.30,bs:0,jaw:.26,hs:1.1,hy:.06,up:1,sw:0,pale:.55,ch:0},
  luft:{mw:.15,mo:.09,ms:-.02,mt:.5,tz:0,sq:0,eo:1,ez:0,ew:1.08,pu:.8,gx:0,gy:.1,bh:.16,ba:.10,bs:0,jaw:0,hs:1,hy:.05,up:.05,sw:0,pale:0,ch:3.2,rt:.25},
  kraft:{mw:.56,mo:.46,ms:.03,mt:.5,tz:2,sq:.02,eo:.50,ez:0,ew:1,pu:.72,gx:0,gy:0,bh:-.05,ba:-.62,bs:0,jaw:.03,hs:.97,hy:-.03,up:.12,sw:0,pale:0,ch:2,rt:1},
  stolz:{mw:.66,mo:.40,ms:.36,mt:.05,tz:1,sq:0,eo:.56,ez:0,ew:1,pu:.95,gx:.0,gy:-.16,bh:.03,ba:-.16,bs:.08,jaw:.02,hs:1,hy:.02,up:0,sw:0,pale:0,ch:1.5,rt:.15},
  puh:{mw:.20,mo:.30,ms:0,mt:.5,tz:0,sq:0,eo:.45,ez:0,ew:1,pu:.9,gx:0,gy:-.2,bh:.10,ba:.30,bs:0,jaw:.08,hs:1,hy:-.05,up:0,sw:0,pale:0,ch:1.6,rt:.5},
  cool:{mw:.40,mo:.12,ms:.34,mt:.1,tz:0,sq:0,eo:.44,ez:0,ew:1,pu:.92,gx:0,gy:-.30,bh:-.02,ba:-.12,bs:.12,jaw:0,hs:1,hy:.01,up:0,sw:0,pale:0,ch:1},
  selig:{mw:.46,mo:.16,ms:.34,mt:.05,tz:0,sq:0,eo:1,ez:1,ew:1,pu:1,gx:0,gy:0,bh:.14,ba:.22,bs:0,jaw:0,hs:1,hy:.02,up:0,sw:0,pale:0,ch:1.7,rt:.12},
  staunen:{mw:.30,mo:.62,ms:.08,mt:.3,tz:0,sq:0,eo:1,ez:0,ew:1.16,pu:.85,gx:0,gy:.55,bh:.24,ba:.14,bs:0,jaw:.12,hs:1.04,hy:.03,up:.1,sw:0,pale:0,ch:1},
  lausch:{mw:.34,mo:.20,ms:.22,mt:.2,tz:0,sq:0,eo:.9,ez:0,ew:1.05,pu:.9,gx:-.7,gy:.1,bh:.10,ba:-.05,bs:.17,jaw:0,hs:1,hy:0,up:0,sw:0,pale:0,ch:1}};
const blend=(a,b,t)=>{const o={};for(const k in{...a,...b})o[k]=mix(a[k]||0,b[k]||0,t);if(t>0&&t<1)o.tz=t<.5?a.tz:b.tz;return o};

/* ---------- Kopf: oben schmal, unten breite Backen ---------- */
const head=(f,jw=1)=>(d,off=0)=>{const lo=sst(.25,-.55,d.y),fr=Math.max(0,d.z),ax=Math.abs(d.x);
  const k=1+off+.05*f.ch*gs((ax-.58)**2+(d.y+.12)**2,.26)*fr;
  let x=d.x*.86*k*(.93+.16*lo*jw),y=d.y*.93*(1+off),z=d.z*.84*k*(.97+.07*lo);
  y-=f.jaw*sst(0,-.9,d.y);x*=1-f.jaw*.22*sst(-.2,-1,d.y);
  return V(x/Math.sqrt(f.hs),y*f.hs+(f.hs-1)*.3,z)};
const dir=(x,y)=>V(x,y,Math.sqrt(Math.max(0,1-x*x-y*y)));
function fill(g,fn){const p=g.attributes.position,b=g.userData.dir;for(let i=0;i<p.count;i++){const o=fn(b[i],i);p.setXYZ(i,o.x,o.y,o.z)}p.needsUpdate=true;g.computeVertexNormals()}
function ball(w,h){const g=new T.SphereGeometry(1,w,h,-PI/2),p=g.attributes.position;g.userData.dir=[];for(let i=0;i<p.count;i++)g.userData.dir.push(V().fromBufferAttribute(p,i).normalize());return g}
// Nähte und Pole der Kugel glätten
function smooth(g,w,h){const n=g.attributes.normal,a=V(),b=V();for(let y=0;y<=h;y++){const i=y*(w+1),j=i+w;a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z)}
  for(const y of[0,h]){a.set(0,0,0);for(let i=0;i<=w;i++)a.add(b.fromBufferAttribute(n,y*(w+1)+i));a.normalize();for(let i=0;i<=w;i++)n.setXYZ(y*(w+1)+i,a.x,a.y,a.z)}n.needsUpdate=true}

/* ---------- Schlauch mit wechselnder Dicke ---------- */
function tube(seg,rad){const g=new T.BufferGeometry(),I=[],uv=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array((seg+1)*(rad+1)*3),3));
  for(let i=0;i<=seg;i++)for(let k=0;k<=rad;k++)uv.push(k/rad,1-i/seg);for(let i=0;i<seg;i++)for(let k=0;k<rad;k++){const a=i*(rad+1)+k,b=a+1,c=a+rad+1,d=c+1;I.push(a,b,c,b,d,c)}
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);g.userData={seg,rad};return g}
function bend(g,cv,t0,t1,prof,flat=1,off){const{seg,rad}=g.userData,p=g.attributes.position;let n=null;
  for(let i=0;i<=seg;i++){const s=i/seg,t=cl(t0+(t1-t0)*s),c=cv.getPoint(t),tg=cv.getTangent(t).normalize();if(off)c.add(off(t));
    if(!n){n=V(0,0,1);if(Math.abs(n.dot(tg))>.9)n=V(1,0,0)}n.addScaledVector(tg,-n.dot(tg)).normalize();const b=tg.clone().cross(n),r=prof(s);
    for(let k=0;k<=rad;k++){const a=k/rad*PI*2,x=Math.cos(a)*r*flat,y=Math.sin(a)*r;p.setXYZ(i*(rad+1)+k,c.x+n.x*x+b.x*y,c.y+n.y*x+b.y*y,c.z+n.z*x+b.z*y)}}
  p.needsUpdate=true;g.computeVertexNormals();
  const N=g.attributes.normal;for(let i=0;i<=seg;i++){const a=i*(rad+1),b=a+rad,v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}}
const round=(s,e=.14)=>s<e?Math.sqrt(1-((e-s)/e)**2):s>1-e?Math.sqrt(Math.max(0,1-((s-1+e)/e)**2)):1;

/* ---------- Mund: auf den Kopf gelegtes Bild ---------- */
const INK='#4a0f14',TOOTH='#fffaf0';
function drawMouth(x,W,f){x.clearRect(0,0,W,W);const cx=W/2,k=W/1.7,cy=W*.40,N=48,w=f.mw*k,o=f.mo*k,s=f.ms*k,top=[],bot=[],pw=f.tz===2?.22:.5;
  for(let i=0;i<=N;i++){const u=-1+2*i/N,b=cy-s*(u*u-.35),e=Math.pow(Math.max(0,1-u*u),pw),wv=f.sq*k*Math.sin(u*PI*3.5);top.push([cx+u*w,b-o*f.mt*e+wv]);bot.push([cx+u*w,b+o*(1-f.mt)*e+wv])}
  const path=()=>{x.beginPath();top.forEach(p=>x.lineTo(...p));for(let i=N;i>=0;i--)x.lineTo(...bot[i]);x.closePath()};
  const line=(lw,c,...p)=>{x.lineWidth=W*lw;x.strokeStyle=c;x.beginPath();p.forEach(q=>x.lineTo(...q));x.stroke()};
  x.lineJoin=x.lineCap='round';path();x.fillStyle=INK;x.fill();x.save();x.clip();const lowY=cy+s*.35+o*(1-f.mt);
  if(f.tz!==2){x.fillStyle='#e0525a';x.beginPath();x.ellipse(cx,lowY+o*.06,w*.6,o*(f.tz?.36:.22),0,0,7);x.fill();line(.008,'#b8363f',[cx,lowY-o*.2],[cx,lowY])}
  if(f.tz===1){x.fillStyle=TOOTH;x.beginPath();top.forEach(p=>x.lineTo(p[0],p[1]-4));for(let i=N;i>=0;i--){const u=-1+2*i/N;x.lineTo(top[i][0],top[i][1]+Math.min(o*.36,W*.105)*Math.pow(Math.max(0,1-u*u),.3))}x.closePath();x.fill()}
  if(f.tz===2){x.fillStyle=TOOTH;x.fillRect(0,0,W,W);line(.012,INK,...top.map((a,i)=>[a[0],(a[1]+bot[i][1])/2]));for(let j=1;j<7;j++){const i=Math.round(j*N/7);line(.012,INK,top[i],bot[i])}}
  x.restore();path();x.strokeStyle=INK;x.lineWidth=W*.022;x.stroke();
  if(f.ms>.15)for(const g of[-1,1]){const e=g<0?top[0]:top[N];line(.02,INK,[e[0]-g*W*.012,e[1]-W*.045],[e[0]+g*W*.012,e[1]-W*.005],[e[0]+g*W*.004,e[1]+W*.03])}}

/* ---------- Frisuren ----------
   t Büschel [Wurzel, Knick, Spitze, Spitze im Schreck, Dicke], b Kugeln [x,y,z,r], o Dicke der Haarkappe,
   lo Seiten tief (deckt Ohren), m Haarmasse hinter dem Kopf [Mitte y, z, Radien x, y, z, Unterkante, Weite unten, krause Wellen]. Unter Mützen fällt alles weg, was oberhalb von HUT wurzelt. */
const HUT=.38,mir=a=>a.concat(a.map(([A,B,C,D,q])=>[...[A,B,C,D].map(v=>[-v[0],v[1],v[2]]),q]));
const RAD=(n,a0,a1,r0,r1,z,q,dr=0)=>Array.from({length:n},(_,i)=>{const a=(a0+(a1-a0)*i/(n-1))*PI/180,x=Math.sin(a),y=Math.cos(a),k=i%2?.88:1;
  return[[x*.62,y*.68+.08,z],[x*(r0+.12),y*r0+.1-dr*.3,z],[x*r1*k,y*r1*k+.1-dr,z-.05],[x*r1*1.15,y*r1*1.15+.15,z-.05],q]});
const HAIR={
  kurz:{t:[[[0,.92,.36],[.10,1.40,.80],[.62,1.50,.98],[.16,1.94,.30],.30],[[.32,.88,.20],[.46,1.36,.44],[.96,1.34,.50],[.70,1.70,.14],.26],[[-.32,.88,.24],[-.28,1.38,.60],[.20,1.72,.66],[-.40,1.78,.16],.28],
    [[-.55,.66,.12],[-.78,1.10,.20],[-.58,1.42,.28],[-1.02,1.60,.06],.24],[[.62,.58,.02],[.88,.92,.02],[1.12,.86,.04],[1.16,1.44,-.04],.22],[[0,.86,-.25],[0,1.35,-.40],[.30,1.55,-.55],[.10,1.92,-.45],.28],[[-.78,.32,-.02],[-1.02,.58,-.04],[-1.02,.80,-.02],[-1.34,1.02,-.10],.17]]},
  buzz:{o:.022},glatze:{o:-1},cap:{o:.05},
  seite:{t:[[[-.42,.84,.34],[.05,1.26,.66],[.98,1.02,.62],[.8,1.7,.3],.33],[[-.40,.88,.10],[.15,1.30,.24],[1.10,.90,.22],[1.1,1.6,0],.34],[[-.4,.84,-.2],[.2,1.2,-.26],[1.0,.72,-.2],[1.2,1.2,-.2],.32],[[-.52,.70,.16],[-.82,.80,.18],[-.98,.40,.14],[-1.3,.9,0],.19]]},
  locken:{o:.10,c:1},afro:{o:.12,m:[.42,-.26,1.26,1.14,.74,-.9,0,1],mh:[-.02,-.22,1.18,.52,.90,-.9,0,1]},
  spikes:{o:.05,t:RAD(7,-78,78,.95,1.42,.22,.20).concat(RAD(6,-66,66,.95,1.40,-.22,.21))},
  lang:{lo:1,m:[.02,-.32,.99,1.00,.76,-1.22,.10,0],t:mir([[[.14,.92,.30],[.74,.72,.44],[.90,-.10,.34],[1.4,.5,.2],.23],[[.60,.55,.10],[1.00,.05,.16],[.94,-1.10,.26],[1.7,-.1,0],.25]])},
  maehne:{lo:1,t:RAD(15,-142,142,.98,1.52,-.12,.25,.12).concat(RAD(6,-52,52,.96,1.42,.24,.23))},
  zopf:{o:.055,t:[[[.05,.86,-.30],[.62,1.60,-.40],[1.30,.30,-.25],[1.1,2.0,-.3],.30,1],[[-.1,.88,.36],[.18,1.04,.70],[.60,.72,.72],[.5,1.4,.5],.15],[[.74,.36,.24],[.92,.06,.34],[.84,-.30,.36],[1.3,.2,.2],.085]],r:[.13,1.06,-.33]},
  dutt:{o:.055,b:[[0,1.24,-.10,.40]],r:[0,.98,-.08],t:mir([[[.70,.40,.28],[.92,.10,.38],[.80,-.36,.42],[1.3,.2,.2],.085]])},
  bob:{lo:1,m:[.12,-.22,.98,.98,.84,-.52,.05,0],t:mir([[[.60,.60,.14],[.93,.20,.24],[.80,-.46,.50],[1.25,.3,.1],.21],[[.13,.92,.32],[.24,1.0,.70],[.27,.70,.84],[.4,1.5,.4],.20]]).concat([[[.42,.86,.26],[.58,.90,.56],[.58,.60,.68],[.8,1.4,.3],.20],[[-.42,.86,.26],[-.58,.90,.56],[-.58,.60,.68],[-.8,1.4,.3],.20]])},
  iro:{o:.022,t:[[.60,.55,1.38],[.34,.80,1.78],[.02,.88,1.92],[-.30,.80,1.76],[-.58,.55,1.4]].map(([z,y,h])=>[[0,y,z],[.02,(y+h)/2,z*1.15],[.12,h,z*1.15],[0,h+.35,z*1.2],.23])}};
const curls=()=>{const o=[];for(let i=0;i<46;i++){const y=1-i/46*1.15,q=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996,x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.42&&y<.62||z>.05&&y<.2)continue;o.push([x*.93,y*.98+.04,z*.88,.205+.05*((i*7)%5)/5])}return o};

/* ---------- Bauen ---------- */
function build(av,eq,ctx){
  av=av||{};eq=eq||{};const fem=av.g==='f',sh=ctx.shirt,w=cl(+(av.w??.5)),hh=cl(+(av.h??.5)),W=(.74+w*.58)*(fem?.93:1),BL=.66+hh*.68,TS=.91+hh*.18,JW=.35+1.3*cl(+(av.jaw??.5)),EY=(.84+.32*cl(+(av.eye??.5)))*(av.beard==='voll'?1.12:1),it=id=>id&&typeof item==='function'?item(id):null,root=new T.Group(),rig={root,rund:true};
  const skinC=hex(typeof av.skin==='string'?av.skin:'#efb488'),hairC=hex(typeof av.hc==='string'?av.hc:'#e2ab4c'),lum=skinC.r*.3+skinC.g*.59+skinC.b*.11,hell=cl(lum/.45);{const h={};skinC.getHSL(h);skinC.setHSL(h.h,cl(h.s*(h.l>.5?1.12:.92)),h.l)}
  const mSkin=mat(skinC,.62),mHead=mat('#ffffff',.62,{vertexColors:true}),mHair=mat(hairC,.6),mPants=mat(ctx.pants,.85),mInk=mat('#1c100c',.5);
  let tr=sh.tr||null;const HX=c=>hex('#'+c);let tx=tr?Trikot.flaeche(tr,1.06*TS/W,av.hair==='lang'):ctx.shirtTex;if(sh.pat==='side'){tx=tx.clone();tx.needsUpdate=true}
  const mShirt=mat(tr?'#dedad8':'#d2cccc',.8,{map:tx}),mSleeve=tr?null:sh.aermel?mat(sh.aermel,.8):sh.pat==='side'?mat(hex(sh.c1).multiplyScalar(.64),.8):mShirt,mTrim=mat(sh.c3||'#fff',.7);
  for(const k of['spine','head','armL','armR','elL','elR','handL','handR','legL','legR','kneeL','kneeR'])rig[k]=new T.Group();
  const hips=rig.hips=new T.Group();rig.base=.10+.92*BL;hips.position.y=rig.base;root.add(hips);
  const pg=ball(40,28);fill(pg,d=>V(d.x*(fem?.74:.66)*W,d.y*(d.y>0?.42:.36),d.z*(fem?.58:.54)*W*(1+.1*Math.max(0,d.z))));smooth(pg,40,28);hips.add(M(pg,mPants,[0,.05,0]));
  const spine=rig.spine;spine.position.y=.12;hips.add(spine);
  /* Rumpf: Birne mit Bauch */
  const tg=ball(56,44),torso=d=>{const y=d.y;if(Math.abs(y)>.9999)return V(0,y*.71*TS,0);const a=sst(.75,-.45,y),r=(fem?.60+.16*sst(.0,-.7,y)-.07*gs((y+.02)**2,.3):.60+.24*a)*W,c=Math.sqrt(Math.max(0,1-Math.abs(y)**2.6))/Math.sqrt(1-y*y);
    const bl=fem?.20*w*gs((y+.35)**2,.45)+.07*gs((y-.28)**2,.26):.16*(.2+w*1.65)*gs((y+.28)**2,.5);const L=rig.leib||{b:1,c:0,by:0},u=gs((y+.28)**2,.42),o=gs((y-.38)**2,.34),e=(1-L.b)*u*(fem?.06:.05+.17*w),br=1+.21*L.c*o;return V(d.x*(r-e)*c*br,y*.71*TS+L.by*u*Math.max(.25,d.z),d.z*((r-e*.8)*.84*c*br+(bl*mix(-.15,1,L.b)+.10*L.c*o)*Math.max(0,d.z)))};fill(tg,torso);smooth(tg,56,44);
  if(sh.pat==='side'){const u=tg.attributes.uv;for(let i=0;i<u.count;i++){let a=u.getX(i);a=a<.5?a:1-a;u.setX(i,cl(a-.075,.02,.48))}}
  else if(tr){const u=tg.attributes.uv,b=tg.userData.dir;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+TRU,cl((b[i].y+.72)/1.68,.004,.996))}
  else{const u=tg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+.25,cl((u.getY(i)-.20)/.66,.01,.99))}const bauch=new T.Group();bauch.position.y=.60*TS;spine.add(bauch);bauch.add(M(tg,mShirt));const schmuck=new T.Group();bauch.add(schmuck);const k0=rig.leib={b:1,c:0,by:0};let kAlt='';const rumpf=()=>{const k=[k0.b,k0.c,k0.by].map(v=>v.toFixed(3)).join();if(k===kAlt)return;kAlt=k;fill(tg,torso);smooth(tg,56,44);schmuck.position.z=.10*k0.c;schmuck.scale.set(1+.08*k0.c,1,1)};
  const kragen=M(new T.TorusGeometry(.40*W,.085,12,40),mTrim,[0,1.235*TS,0],[1,.86,1]);kragen.rotation.x=PI/2+.1;spine.add(kragen);const kragenForm=()=>{const st=tr?.k==='steh';kragen.scale.set(st?1.06:1,st?.95:.86,st?2.1:1);kragen.position.y=(st?1.21:1.235)*TS};kragenForm();
  /* Eigenes Trikot: Ärmel je Seite, Hose mit Stutzen als kleine Farbbilder längs des Schlauchs */
  const bahn=(h,f)=>{const c=document.createElement('canvas');c.width=64;c.height=h;f(c.getContext('2d'));const t=srgb(new T.CanvasTexture(c));t.wrapS=T.RepeatWrapping;t._eigen=true;return t};
  const armel=s=>{if(!tr)return mSleeve;const{m,ae}=tr;
    if(ae==='zweit'||ae==='akzent')return mat(HX(ae==='zweit'?tr.c2:tr.c3),.8);
    // Streifen läuft außen den Ärmel hinunter, Ringe liegen quer
    if(ae==='naht')return mat('#dedad8',.8,{map:bahn(64,x=>{x.fillStyle='#'+tr.c1;x.fillRect(0,0,64,64);const u=s==='L'?16:48;x.fillStyle='#'+tr.c3;x.fillRect(u-9,0,18,64);x.fillStyle='#'+tr.c2;x.fillRect(u-6,0,12,64)})});
    if(ae==='ringe')return mat('#dedad8',.8,{map:bahn(64,x=>{x.fillStyle='#'+tr.c1;x.fillRect(0,0,64,64);x.fillStyle='#'+tr.c2;for(const y of[26,42])x.fillRect(0,y,64,8)})});
    if(m==='nadel'||m==='schraeg'||m==='zacken')return mat('#dedad8',.8,{map:bahn(64,x=>{x.fillStyle='#'+tr.c1;x.fillRect(0,0,64,64);x.fillStyle='#'+tr.c2;if(m==='nadel')for(let i=0;i<8;i++)x.fillRect(i*8+3,0,1.6,64);else if(m==='schraeg')for(let i=-3;i<4;i++){x.beginPath();x.moveTo(i*21,64);x.lineTo(i*21+40,0);x.lineTo(i*21+50,0);x.lineTo(i*21+10,64);x.fill()}else for(const y of[4,34]){x.beginPath();for(let i=0;i<=8;i++)x.lineTo(i*8,y+(i%2?10:0));for(let i=8;i>=0;i--)x.lineTo(i*8,y+12+(i%2?10:0));x.fill()}})});
    if(m==='quer'||m==='karo')return mat('#dedad8',.8,{map:bahn(64,x=>{x.fillStyle='#'+tr.c1;x.fillRect(0,0,64,64);x.fillStyle='#'+tr.c2;if(m==='quer')for(const y of[6,38])x.fillRect(0,y,64,16);else for(let r=0;r<4;r++)for(let i=r%2;i<8;i+=2)x.fillRect(i*8,r*16,8,16)})});
    return mat(HX(m==='aermel'||m==='halb'&&s==='L'?tr.c2:tr.c1),.8)};
  const bein=()=>tr?.u?mat('#dedad8',.85,{map:bahn(128,x=>{x.fillStyle='#'+mSkin.color.getHexString();x.fillRect(0,0,64,128);x.fillStyle='#'+mPants.color.getHexString();x.fillRect(0,0,64,74);x.fillStyle='#'+tr.u;x.fillRect(0,86,64,42);x.fillStyle='#'+(tr.u===tr.c2?tr.c1:tr.c2);x.fillRect(0,90,64,5)})}):mPants;const mBein=bein();
  /* Gelenkpunkte, Pfoten, Schuhe */
  for(const s of['L','R']){const g=s==='L'?1:-1,A=rig['arm'+s],E=rig['el'+s],h=rig['hand'+s],L=rig['leg'+s],K=rig['knee'+s];
    A.position.set((fem?.56:.60)*W*g,1*TS,0);spine.add(A);E.position.y=-.56;A.add(E);h.position.y=-.5;E.add(h);L.position.set(.34*W*g,-.02,0);hips.add(L);K.position.y=-.46*BL;L.add(K);
    h.add(M(sph(),mSkin,[0,-.13,0],[.15,.20,.20]));
    const fing=[0,1,2].map(i=>{const f=new T.Group();f.position.set(0,-.24,.12-i*.12);f.add(M(new T.CapsuleGeometry(.078,.15,8,16),mSkin,[0,-.08,0]));h.add(f);return f});
    const th=new T.Group();th.position.set(-.02*g,-.10,.16);th.add(M(new T.CapsuleGeometry(.076,.12,8,16),mSkin,[0,-.07,0]));h.add(th);
    // 0 offen, 1 Faust
    rig['grip'+s]=v=>{fing.forEach((f,i)=>{f.rotation.set((i-1)*.30*(1-v),0,-g*v*2.1);f.position.y=-.24+v*.03});th.rotation.set(-1.05+v*.35,0,-g*v*1.1)};rig['grip'+s](s==='R'?.75:.25);
    const ft=rig['foot'+s]=new T.Group();ft.position.y=-.44*BL;K.add(ft);const c1=hex(ctx.shoes||'#f2f2f2');
    ft.add(M(sph(),mat(c1,.45),[0,0,.12],[.235,.185,.37]),M(sph(),mat(c1,.45),[0,.05,-.03],[.205,.19,.22]),M(sph(),mat(it(eq.shoes)?.c2||'#d8ccb4',.8),[0,-.10,.12],[.25,.075,.385]))}
  /* Pfeil mit großen Flights in beiden Farben */
  {const d=rig.dart=new T.Group(),fl=it(eq.flight)||{c1:'#d3262f',c2:'#efe7d4'},st=(c,m=.5)=>new T.MeshStandardMaterial({color:hex(c),roughness:.35,metalness:m});
    d.add(M(new T.CylinderGeometry(.062,.05,.46,16),st('#aab0b8'),[0,.12,0]),M(new T.ConeGeometry(.022,.26,10),st('#d8dde3'),[0,-.24,0]),M(new T.CylinderGeometry(.026,.026,.26,10),mat('#2b2f36'),[0,.46,0]));d.children[1].rotation.x=PI;
    for(const a of[0,PI/2]){const q=new T.Group();q.position.y=.72;q.rotation.y=a+.5;q.add(M(new T.BoxGeometry(.36,.36,.016),mat(fl.c1,.6)),M(new T.BoxGeometry(.18,.18,.03),mat(fl.c2||'#fff',.6)));d.add(q)}
    d.position.set(0,-.24,.13);d.rotation.x=-PI/2+.25;rig.handR.add(d)}
  /* Kette und Medaille liegen auf dem Bauch auf */
  const acc=it(eq.acc),gold=c=>new T.MeshStandardMaterial({color:hex(c||'#f5b93d'),roughness:.3,metalness:.55});
  /* Fanschal in den Trikotfarben: liegt wie die Kette auf Schultern und Brust, zwei Enden hängen auf der wappenfreien Seite */
  if(tr?.x){const auf=(a,y,o)=>{const q=Math.sqrt(1-y*y),e=V(Math.sin(a)*q,y,Math.cos(a)*q);return torso(e).add(V(Math.sin(a)*o,o*.35,Math.cos(a)*o))},st=n=>mat('#dedad8',.95,{map:bahn(64,x=>{x.fillStyle='#'+tr.c1;x.fillRect(0,0,64,64);x.fillStyle='#'+tr.c2;for(let i=0;i<n;i++)x.fillRect(0,(i+.25)*64/n,64,32/n)})});
    const R=[];for(let i=0;i<28;i++){const a=i/28*PI*2,k=(1+Math.cos(a))/2;R.push(auf(a,mix(.84,.50,k**1.5),.11))}const g=tube(72,14);bend(g,new T.CatmullRomCurve3(R,true),0,1,()=>.15,.72);schmuck.add(M(g,st(9)));
    for(const[a0,a1,y1,o]of[[-.10,-.34,-.40,.13],[-.24,-.66,-.22,.16]]){const c=new T.CatmullRomCurve3([0,.33,.66,1].map(t=>auf(mix(a0,a1,t),mix(.50,y1,t),o))),h=tube(16,14);bend(h,c,0,1,s=>.155*round(s,.05),.42);schmuck.add(M(h,st(4)));
      const e=c.getPoint(1);for(let i=-1;i<=1;i++)schmuck.add(M(new T.CapsuleGeometry(.030,.09,4,8),mat(HX(i?tr.c1:tr.c2),.9),[e.x+i*.075,e.y-.06,e.z]))}}

  /* Gardejacke: weiße Brust, Goldschnüre mit Knöpfen, Schulterstücke mit Fransen, Gürtel */
  if(sh.pat==='garde'&&!tr){const auf=(a,y,o)=>{const q=Math.sqrt(1-y*y),e=V(Math.sin(a)*q,y,Math.cos(a)*q);return torso(e).add(V(Math.sin(a)*o,0,Math.cos(a)*o))},go=()=>new T.MeshStandardMaterial({color:hex('#f2b632'),roughness:.32,metalness:.5}),g1=go(),wm=mat('#fbf7ee',.8);
    const breit=y=>mix(.34,.60,sst(-.45,.72,y)),pl=new T.PlaneGeometry(1,1,24,30),p=pl.attributes.position,uvy=[];for(let i=0;i<p.count;i++)uvy.push([p.getX(i)*2,p.getY(i)+.5]);uvy.forEach(([u,v],i)=>{const y=mix(-.52,.84,v),o=auf(u*breit(y),y,.022);p.setXYZ(i,o.x,o.y,o.z)});pl.computeVertexNormals();schmuck.add(M(pl,wm));
    const zug=(P,r,m=g1)=>{const g=tube(28,10);bend(g,new T.CatmullRomCurve3(P),0,1,s=>r*round(s,.04));schmuck.add(M(g,m))};
    for(const s of[-1,1])zug(Array.from({length:9},(_,i)=>{const y=mix(-.52,.84,i/8);return auf(s*breit(y),y,.035)}),.030);
    for(const y of[.60,.36,.12,-.12,-.36]){const b=breit(y)*.80;for(const d of[.045,-.045])zug([-1,-.6,-.2,0,.2,.6,1].map(u=>auf(u*b,y+d*(1-Math.abs(u)**4)-.05*(1-u*u),.045)),.021);
      for(const u of[-1,0,1]){const o=auf(u*b,y-(u?0:.05),.06);schmuck.add(M(sph(1,18,14),g1,[o.x,o.y,o.z],[.062,.062,.05]))}}
    const gu=tube(64,10);bend(gu,new T.CatmullRomCurve3(Array.from({length:30},(_,i)=>auf(i/30*PI*2,-.60,.05)),true),0,1,()=>.085,.45);schmuck.add(M(gu,wm));const sb=auf(0,-.60,.10);schmuck.add(M(new T.BoxGeometry(.26,.20,.05),g1,[sb.x,sb.y,sb.z]),M(new T.BoxGeometry(.13,.09,.07),mat('#b3122e',.6),[sb.x,sb.y,sb.z]));
    for(const s of[-1,1]){const e=new T.Group();e.position.set((fem?.60:.66)*W*s,1.14*TS,.02);e.rotation.z=-s*.30;e.add(M(sph(1,28,16),g1,null,[.27,.085,.25]));for(let i=0;i<13;i++){const a=mix(-1.65,1.65,i/12);e.add(M(new T.CapsuleGeometry(.030,.12,4,8),g1,[s*Math.cos(a)*.255,-.10,Math.sin(a)*.235]))}spine.add(e)}}
  /* Luftschlangen: drei Bänder um den Hals, vorne ringeln sich die Enden */
  if(acc?.k==='slang'&&!tr?.x){const auf=(a,y,o)=>{const q=Math.sqrt(1-y*y),e=V(Math.sin(a)*q,y,Math.cos(a)*q);return torso(e).add(V(Math.sin(a)*o,o*.3,Math.cos(a)*o))};
    ['#ffd23c','#ff4fa0','#2f9bff'].forEach((c,n)=>{const R=[],m=mat(c,.6);for(let i=0;i<40;i++){const a=i/40*PI*2,k=(1+Math.cos(a))/2;R.push(auf(a,mix(.84,.34-n*.17,k**1.7)+.035*Math.sin(i*1.9+n*2),.075+.02*n))}const g=tube(120,8);bend(g,new T.CatmullRomCurve3(R,true),0,1,()=>.045,.5);schmuck.add(M(g,m));
      const a0=[-.42,.40,-.12][n],l=tube(60,8);bend(l,new T.CatmullRomCurve3(Array.from({length:22},(_,i)=>{const t=i/21,p=auf(a0+.03*n,mix(.40-n*.12,-.36+.06*n,t),.10);return p.add(V(Math.sin(i*1.35)*.075,0,Math.cos(i*1.35)*.05))})),0,1,()=>.034,.5);schmuck.add(M(l,m))})}
  if(acc&&['chain','medal'].includes(acc.k)&&!(tr?.x&&acc.k==='chain')){const tief=acc.k==='chain'?.10:-.20,P=[];for(let i=0;i<28;i++){const a=i/28*PI*2,k=(1+Math.cos(a))/2,y=mix(.86,tief,k*k),q=Math.sqrt(1-y*y),e=Math.sin(a)*mix(1,.62,k),z=Math.cos(a);const h=Math.hypot(e,z)||1;P.push(torso(V(e/h*q,y,z/h*q)).multiplyScalar(1.045))}
    const cu=new T.CatmullRomCurve3(P,true);if(acc.k==='chain')for(let i=0;i<44;i++)schmuck.add(M(sph(1,12,8),gold(acc.c1),cu.getPointAt(i/44).toArray(),[.052,.052,.052]));
    else{schmuck.add(new T.Mesh(new T.TubeGeometry(cu,80,.045,8,true),mat('#d3262f',.7)));const q=P[0],d=M(new T.CylinderGeometry(.21,.21,.07,32),gold(acc.c1),[q.x,q.y-.16,q.z+.05]);d.rotation.x=PI/2-.12;schmuck.add(d,M(sph(),gold('#ffe08a'),[q.x,q.y-.16,q.z+.09],[.10,.10,.03]))}}
  const limbs=['L','R'].map(s=>{const sk=tube(54,18),sl=tube(12,22),lg=tube(16,20),cuff=M(new T.TorusGeometry(1,.20,10,28),mTrim),band=acc?.k==='wrist'?M(new T.TorusGeometry(1,.42,12,28),mat(acc.c1,.95)):null;const cuff2=M(cuff.geometry,mTrim);root.add(cuff,cuff2);cuff2.visible=false;if(band)root.add(band);
    for(const[g,m]of[[sk,mSkin],[sl,armel(s)],[lg,mBein]]){const o=M(g,m);o.frustumCulled=false;root.add(o)}const fs=ctx.shadow();root.add(fs);return{s,sk,sl,lg,cuff,cuff2,band,fs}});
  const kleid=(n)=>{for(const o of root.children){for(const l of limbs){if(o.geometry===l.sl&&n){o.material.map?._eigen&&o.material.map.dispose();o.material=armel(l.s)}if(o.geometry===l.lg&&n){o.material.map?._eigen&&o.material.map.dispose();o.material=bein()}if(o.geometry===l.sl)l.cuff.material=l.cuff2.material=tr&&!tr.b?o.material:mTrim}}
    for(const l of limbs)l.cuff2.visible=tr?.e==='doppel';kragenForm()};kleid(false);
  /* Trikot wechseln, ohne die Figur neu zu bauen: Antwort false heißt, es geht nur mit Neubau */
  rig.umziehen=(n,hose)=>{if(!tr||!n||tr.x||n.x||av.hair==='cap'||av.hair==='zopf')return false;tr=n;mShirt.map=tx=Trikot.flaeche(n,1.06*TS/W,av.hair==='lang');mTrim.color.copy(HX(n.c3));mPants.color.copy(hex(hose));kleid(true);return true};
  // Für Antippen: welche Netze gehören zu welchem Teil
  rig.teilVon=o=>{const g=o.geometry;if(o===kragen)return'kragen';if(g===tg)return'rumpf';if(g===pg)return'hose';for(const l of limbs){if(g===l.sl||o===l.cuff||o===l.cuff2)return'aermel';if(g===l.lg)return'bein'}return null};rig.rumpfNetz=tg;
  /* Kopf */
  const hd=rig.head;hd.position.y=1.22*TS;spine.add(hd);const skull=new T.Group();skull.position.y=.80;hd.add(skull);const put=(g,m,wo)=>{const o=M(g,m);o.frustumCulled=false;(wo||skull).add(o);return o},steht=new T.Group(),haengt=new T.Group(),bartG=new T.Group();for(const g of[steht,haengt,bartG]){g.matrixAutoUpdate=false;skull.add(g)}
  const hg=ball(72,56);hg.setAttribute('color',new T.BufferAttribute(new Float32Array(hg.attributes.position.count*3),3));put(hg,mHead);
  const hairG=ball(72,56),hairG_=put(hairG,mHair);
  const cv=document.createElement('canvas');cv.width=cv.height=512;const cx=cv.getContext('2d'),mt=srgb(new T.CanvasTexture(cv));mt.anisotropy=8;mt._eigen=true;
  const mg=new T.PlaneGeometry(1,1,40,40),pp=mg.attributes.position;mg.userData.dir=[];for(let i=0;i<pp.count;i++)mg.userData.dir.push([pp.getX(i)*1.7,pp.getY(i)*1.5]);
  rig.mouth=put(mg,mat('#ffffff',.5,{map:mt,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  const nase=it(eq.acc)?.k==='nase'?it(eq.acc).c1:0,nose=M(sph(1,32,24),mat('#fff',nase?.22:.5),null,[.185,.165,.18]);skull.add(nose);rig.nase=nose;
  const mEar=mat(skinC.clone().lerp(hex('#c23a2c'),.42),.7),ears=[-1,1].map(s=>{const e=new T.Group();e.add(M(sph(),mSkin,null,[.10,.22,.19]),M(sph(),mEar,[.055*s,0,.04],[.06,.13,.11]));skull.add(e);return e});
  const eyes=[-1,1].map(s=>{const g=new T.Group(),p=new T.Group(),lid=M(new T.SphereGeometry(1.13,36,16,0,PI*2,0,PI/2),mSkin);skull.add(g);g.add(M(sph(1,36,28),mat('#fffdf6',.25)),p,lid);
    const ir=hex(typeof av.ec==='string'?av.ec:'#3a2a1e');if(ir.r+ir.g+ir.b>.25)p.add(M(sph(),mat(ir,.25),null,[.50,.415,.09]),M(sph(),mat('#120c0a',.2),[0,0,.025],[.33,.275,.09]));else p.add(M(sph(),mat('#120c0a',.2),null,[.46,.38,.10]));p.add(M(sph(1,4,4),mInk,null,[.01,.01,.01]),M(sph(1,14,10),new T.MeshBasicMaterial({color:0xffffff}),[.15,.14,.085],[.13,.11,.05]));return{s,g,p,lid,arc:put(tube(20,12),mInk),la:fem?[0,1].map(()=>put(tube(8,8),mInk)):[]}});
  const mBrow=mat(hairC.clone().lerp(hex(lum<.12?'#080403':'#2a1408'),.82),.75),brows=[-1,1].map(s=>({s,m:put(tube(18,14),mBrow)})),kopf=it(eq.head),wig=kopf?.k==='wig',hat=wig?null:kopf||(av.hair==='cap'?{k:'cap',c1:sh.c1,c2:sh.c2}:null),style=wig?{o:.10,c:1}:HAIR[av.hair]||HAIR.kurz,deckel=hat&&(['kranz','v_blitz'].includes(hat.k)?['lang','bob','afro','maehne'].includes(av.hair):!['band','kauz','v_blitz'].includes(hat.k)),
    HU=hat?.k==='zauber'?HUT-.20:HUT,frei=y=>!deckel||y<HU,masse=(deckel&&style.mh)||style.m,mg2=masse?ball(56,48):null,tufts=(style.t||[]).filter(t=>!deckel||t[0][1]<HU&&t[2][1]<(HU<HUT?.40:.7)||style.lo&&t[2][1]<0&&t[0][1]<.7).map(t=>({t,m:put(tube(20,16),mHair,t[2][1]<t[0][1]-.2?haengt:steht)})),bunt=wig?['#ff3b4a','#ff8a2a','#ffd23c','#2ebd62','#2f8bff','#a24dff'].map(c=>mat(c,.7)):0,balls=(style.c?curls():style.b||[]).filter(b=>frei(b[1])).map(b=>wig?[b[0]*1.13,b[1]*1.10+.02,b[2]*1.10,b[3]*1.22]:b).map(b=>({b,m:put(sph(1,18,14),wig?bunt[cl(Math.floor((b[0]+1.05)/.35),0,5)]:mHair,steht)}));if(wig)hairG_.material=mat('#a24dff',.8);
  if(mg2)put(mg2,mHair,masse[5]<-1?haengt:steht);const gummi=style.r&&!deckel?put(new T.TorusGeometry(.17,.07,10,24),mat(sh.c3==='#ffffff'?'#d3262f':sh.c3||'#d3262f',.7),steht):null;if(gummi)gummi.rotation.x=PI/2-.2;
  /* Bart */
  const bart=av.beard||'ohne',mBart=mat(hairC.clone().multiplyScalar(.82),.75),voll=bart==='voll'?ball(72,56):null;if(voll)put(voll,mBart,bartG);
  const schn=['schnauz','voll','hufeisen'].includes(bart)?[-1,1].map(s=>({s,m:put(tube(18,14),mBart,bartG)})):[],kinn=bart==='kinn'?[-.13,.13,0].map(x=>({x,m:put(tube(14,14),mBart,bartG)})):[],huf=bart==='hufeisen'?[-1,1].map(s=>({s,m:put(tube(14,12),mBart,bartG)})):[];
  /* Brille */
  const br=av.glasses||(['brille','sonne','eckig'].includes(av.eyes)?av.eyes:'ohne'),mGl=mat(br==='sonne'?'#0c0d10':'#1a1c20',.25),glas=br==='ohne'?[]:[-1,1].map(s=>{const g=new T.Group(),eck=br==='eckig',t=M(new T.TorusGeometry(1,.15,12,eck?4:40),mGl);if(eck){t.rotation.z=PI/4;t.scale.setScalar(1.25)}g.add(t);
    if(br==='sonne')g.add(M(sph(),new T.MeshStandardMaterial({color:0x08090c,roughness:.08,metalness:.2}),null,[1,1,.35]));skull.add(g);return{s,g,arm:put(tube(6,8),mGl)}}),steg=glas.length?put(tube(8,8),mGl):null;
  /* Kopfbedeckung: Schale folgt der Kopfform, auch wenn das Gesicht sich streckt */
  const HC=hat?hex(hat.c1||'#c41a32'):null,mHat=hat?(hat.k==='crown'?gold(hat.c1):mat(HC,.85)):null,mH2=hat?mat(hat.k==='santa'?'#fbf6ea':hat.c2||HC.clone().multiplyScalar(.6),.9):null,hatG=hat&&['cap','beanie','santa','narr'].includes(hat.k)?ball(64,48):null;if(hatG)put(hatG,mHat);
  const HT={};if(hat){const k=hat.k;if(k==='narr'){const sm=new T.MeshStandardMaterial({color:hex('#f5bd3a'),roughness:.25,metalness:.55}),dk=mat('#5b3b06',.6);mHat.vertexColors=true;mHat.color.set('#ffffff');hatG.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(hatG.attributes.position.count*3),3));
      HT.horn=[['#ffc93c',-1],['#1f7fe0',1],['#22a55b',0]].map(([c,s])=>{const g=new T.Group();g.add(M(sph(1,20,16),sm),M(new T.TorusGeometry(1.0,.09,8,28),sm),M(new T.BoxGeometry(.12,1.0,.3),dk,[0,-.45,.86]),M(sph(1,10,8),dk,[0,.05,.95],[.17,.17,.1]));g.children[1].rotation.x=PI/2;steht.add(g);return{s,m:put(tube(30,22),mat(c,.8),steht),g}});}
    if(k==='narr')HT.ring=put(tube(64,12),mat('#fbf6ea',.9));
    if(k==='beanie'||k==='santa'||k==='band')HT.ring=put(tube(64,12),k==='band'?mHat:k==='beanie'?mat(HC.clone().multiplyScalar(.62),.9):mH2);if(k==='beanie'||k==='santa')HT.bommel=put(sph(1,20,16),mH2,steht);if(k==='santa')HT.zipfel=put(tube(24,24),mHat,steht);
    if(k==='cap'){HT.schirm=put(new T.PlaneGeometry(1,1,28,12),mat(hat.c2||HC,.8,{side:T.DoubleSide}));HT.knopf=put(sph(1,14,10),mH2)}
    if(k==='phones'){HT.bogen=put(tube(40,12),mHat);HT.cups=[-1,1].map(s=>{const g=new T.Group();g.add(M(sph(),mHat,null,[.15,.30,.28]),M(sph(),mat('#d3262f',.5),[s*.10,0,0],[.08,.17,.16]));skull.add(g);return{s,g}})}
    if(k==='crown'){const g=HT.krone=new T.Group();skull.add(g);const c=new T.CylinderGeometry(.71,.60,.34,96,1,true),q=c.attributes.position,zack=a=>{const x=a/(PI*2)*8;return Math.abs(x-Math.floor(x)-.5)*2};mHat.side=T.DoubleSide;
      for(let i=0;i<q.count;i++)if(q.getY(i)>0){const a=(Math.atan2(q.getX(i),q.getZ(i))+PI*2)%(PI*2);q.setY(i,.10+.40*zack(a))}c.computeVertexNormals();g.add(M(c,mHat));const u=M(new T.TorusGeometry(.605,.05,10,48),mHat,[0,-.16,0]);u.rotation.x=PI/2;g.add(u);
      for(let i=0;i<8;i++){const a=i/8*PI*2;g.add(M(sph(1,14,12),mat(i%2?'#17885a':'#d3262f',.25),[Math.sin(a)*.71,.53,Math.cos(a)*.71],[.085,.085,.085]))}}}
  const dropG=new T.LatheGeometry([[0,-1],[.55,-.85],[.8,-.4],[.72,.05],[.42,.6],[.12,1.15],[0,1.35]].map(([a,b])=>new T.Vector2(a,b)),20),mDrop=mat('#8fd4ea',.12);
  const drops=[[1.22,.66,.40,.25,-.5],[1.42,.02,.35,.20,-.8],[-1.22,.74,.40,.23,.5],[-1.42,.10,.35,.18,.8]].map(a=>{const m=M(dropG,mDrop,a.slice(0,3));m.rotation.z=a[4];skull.add(m);return{m,a}});

  const colr=new T.Color(),blush=hex('#e8452f'),pale=hell>.6?skinC.clone().lerp(hex('#f3ead2'),.03+.97*hell*hell):(()=>{const h={},c=skinC.clone();c.getHSL(h);return c.setHSL(h.h,h.s*.48,h.l+.13)})(),bk=.12+.88*hell*hell,lidAt=o=>-1.25+(1-o)*2.1;
  rig.face=n=>{const f=typeof n==='string'?FACES[n]||FACES.grinsen:n,H=head(f,JW),at=(x,y,o)=>H(dir(x,y),o);rig.f=f;hd.position.y=1.22*TS+f.hy;
    fill(hg,d=>H(d));smooth(hg,72,56);const loch=d=>1-sst(.75,1.15,Math.hypot(d.x/(.56*f.mw+.09),(d.y+.30+.22*f.mo*(1-2*f.mt))/(.22*f.mo+.08))),bz=d=>sst(-.02+.16*sst(.45,.85,Math.abs(d.x)),-.20+.16*sst(.45,.85,Math.abs(d.x)),d.y)*sst(-.35,-.05,d.z);const c=hg.attributes.color,base=skinC.clone().lerp(pale,cl(f.pale*(1.6-.6*hell))).lerp(blush,.42*(f.rt||0)*(.35+.65*hell));
    hg.userData.dir.forEach((d,i)=>{colr.copy(base).lerp(blush,d.z>0?bk*.42*Math.min(1.3,f.ch)*gs((Math.abs(d.x)-.62)**2+(d.y+.13)**2,.21):0);if(bart==='stoppel')colr.lerp(mBrow.color,.62*bz(d)*(1-.6*loch(d)));c.setXYZ(i,colr.r,colr.g,colr.b)});c.needsUpdate=true;
    if(nase)nose.material.color.set(nase);else nose.material.color.copy(base).lerp(blush,bk*.34*(1-f.pale));mSkin.color.copy(base);
    // Haaransatz: Stirn frei, Koteletten, hinten tief
    const hl=d=>{const ax=Math.abs(d.x);return mix(mix(.74-.36*sst(.2,.8,ax),-.02,sst(.8,.9,ax)),-.55,sst(.1,-.3,d.z))};
    const hut=deckel?.05:9,dick=style.o??.075;
    if(mg2){const[y0,z0,rx,ry,rz,un,wt,kr]=masse;fill(mg2,d=>{const b=kr?1+.035*Math.sin(d.x*15)*Math.sin(d.y*14+d.z*11):1,y=d.y*ry*b+y0,q=y<0?1+wt*cl(-y/Math.max(.4,-un)):1,c=y<0&&un<-1?1+.35*(1-Math.sqrt(Math.max(.05,1-d.y*d.y))):1;const o=V(d.x*rx*b*q*c,Math.max(un+.06*d.x*d.x,y),d.z*rz*b+z0);if(deckel)o.y=Math.min(o.y,.18);o.y=o.y*f.hs+(f.hs-1)*.3;o.x*=1+.14*f.up;return o});smooth(mg2,56,48)}
    fill(hairG,d=>{const ax=Math.abs(d.x);let l=hl(d);if(style.lo&&ax>.55)l=mix(l,-.45,sst(.80,.93,ax));let o=dick;if(d.y>HUT-.12)o=Math.min(o,hut);return H(d,dick<-.5?-.2:-.05+(o+.05)*sst(l-.05,l+.09,d.y))});smooth(hairG,72,56);
    fill(mg,([u,v])=>H(dir(cl(u*.56,-.93,.93),cl(-.36+v*.44,-.97,.97)),.008));drawMouth(cx,512,f);mt.needsUpdate=true;
    nose.scale.set(...(nase?[.23,.225,.22]:fem?[.145,.13,.14]:[.185,.165,.18]));nose.position.copy(at(0,-.015)).add(V(0,0,.085));
    ears.forEach((e,i)=>{const s=i?1:-1,p=H(V(s*.985,-.02,-.14).normalize());e.position.set(p.x+.05*s,p.y,p.z);e.rotation.set(0,-s*.35,-s*.12)});
    eyes.forEach(e=>{const s=e.s,p=at(.285*s,.30),r=f.ew,shut=f.ez>.5;e.g.position.set(p.x,p.y+.1*(r-1),p.z-.075);e.g.scale.set(.215*r*EY,.265*r*EY,.17);e.g.rotation.y=s*.16;e.g.visible=!shut;e.arc.visible=shut;
      const q=V((f.gx-.10*s)*.62,f.gy*.62,1).normalize();e.p.position.copy(q).multiplyScalar(.985);e.p.rotation.set(-Math.asin(q.y),Math.atan2(q.x,q.z),0);e.p.scale.setScalar(f.pu*1.05);e.lid.rotation.x=lidAt(f.eo);
      e.la.forEach((m,i)=>{const a=(i?.95:.52),R0=shut?.17:.215*r*EY,x0=p.x+s*Math.sin(a)*R0*1.0,y0=(shut?p.y-.02:e.g.position.y)+Math.cos(a)*(shut?.10:.265*r*EY),A=V(x0,y0,p.z+(shut?.0:.02));bend(m.geometry,new T.CatmullRomCurve3([A,A.clone().add(V(s*.07,.05,.03)),A.clone().add(V(s*.13,.13,.03))]),0,1,t=>.030*(1-.75*t))});bend(e.arc.geometry,new T.CatmullRomCurve3([-1,-.5,0,.5,1].map(u=>at((.30+u*.185)*s,.24+.17*(1-u*u),.02))),0,1,t=>.052*round(t,.12))});
    brows.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([.10,.22,.36,.50].map((x,i)=>{const u=(i-1.5)/1.5,p=at(x*s,deckel?.53:.60,deckel?.05:.10);p.y+=f.bh*(deckel?.25:1)-f.ba*u*.16+.045*(1-u*u)+f.bs*(deckel?.3:1)*(s>0?1:-.4);p.z+=f.bh*.18;return p})),0,1,t=>(voll?.108:fem?.058:.082)*round(t,.2)*(1-.25*t),.8));
    tufts.forEach(({t,m})=>{const zo=t[5],u=f.up,A=V(...t[0]),D=V(...t[3]),b=V(...t[1]).lerp(A.clone().lerp(D,.55),u),c=V(...t[2]).lerp(D,u);if(deckel&&style.lo){A.y=Math.min(A.y,.12);b.y=Math.min(b.y,.10)}for(const v of[A,b,c])v.y=v.y*f.hs+(f.hs-1)*.3;
      bend(m.geometry,new T.CatmullRomCurve3([A.clone().multiplyScalar(.62),A,b,c]),0,1,s=>zo?t[4]*(.42+.58*sst(.12,.55,s))*Math.pow(Math.max(0,1-Math.max(0,s-.6)/.4),.55):t[4]*(s<.35?.75+.25*sst(0,.35,s):Math.pow(Math.max(0,1-(s-.35)/.65),.5)))});
    const hoch=v=>{v.y=v.y*f.hs+(f.hs-1)*.3;return v};balls.forEach(({b,m})=>{m.position.copy(hoch(V(b[0],b[1],b[2]).multiplyScalar(1+.16*f.up)));m.scale.setScalar(b[3])});if(gummi)gummi.position.copy(hoch(V(...style.r)));
    // Bart: Mund bleibt frei, auch weit offen. Über und hinter dem Bart liegt die Hülle tief im Kopf, sonst schwingt sie bei jedem Jubel durch Stirn und Nacken
    if(voll){fill(voll,d=>H(d,mix(-.06-.34*Math.max(sst(0,.35,d.y),sst(.35,.6,-d.z)),.09+.16*sst(-.35,-1,d.y)+.025*Math.sin(d.x*19+d.z*9),bz(d)*(1-loch(d)))));smooth(voll,72,56)}
    const my=-.245+.05*f.mo*f.mt;schn.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([[.0,my+.02],[.20,my],[.40,my-.07],[.56,my+.06]].map(([x,y])=>at(x*s,y,.045))),0,1,t=>.115*round(t,.1)*(1-.80*sst(.35,1,t)),.7));
    huf.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([[.40,my-.03],[.50,-.42],[.44,-.72]].map(([x,y])=>at(x*s,y,.04))),0,1,t=>.10*round(t,.2),.7));
    kinn.forEach(({x,m})=>{const A=at(x*1.5,-.80,-.02),B=A.clone().add(V(x*.3,-.18,.10)),C=A.clone().add(V(-x*.6,x?-.36:-.50,.12));bend(m.geometry,new T.CatmullRomCurve3([A,B,C]),0,1,t=>.17*Math.pow(1-t*.97,.55))});
    // Brille sitzt auf der Nase und wächst mit den Augen
    if(glas.length){const q=glas.map(o=>{const e=eyes[o.s<0?0:1].g,z=e.position.z+.20,k=.225*Math.max(1,f.ew*EY*.95);o.g.position.set(e.position.x*1.10,e.position.y-.01,z);o.g.scale.set(k,k*(br==='eckig'?.86:1.04),k);o.g.rotation.y=o.s*.14;const p=ears[o.s<0?0:1].position;bend(o.arm.geometry,new T.LineCurve3(V(o.s*(Math.abs(o.g.position.x)+k*.95),o.g.position.y,z-.05),V(p.x,p.y+.16,p.z+.05)),0,1,()=>.032);return[o.g.position,k]});
      bend(steg.geometry,new T.CatmullRomCurve3([V(q[0][0].x+q[0][1]*.92,q[0][0].y+.05,q[0][0].z+.03),V(0,q[0][0].y+.08,q[0][0].z+.05),V(q[1][0].x-q[1][1]*.92,q[1][0].y+.05,q[1][0].z+.03)]),0,1,()=>.038)}
    // Kopfbedeckung
    if(hat){const kante=.50,rand=(y,o,neig=.20)=>new T.CatmullRomCurve3(Array.from({length:40},(_,i)=>{const a=i/40*PI*2,yy=y+neig*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)}),true),z=k=>H(V(0,1,0),k);
      if(hatG){const dk=hat.k==='cap'?.15:.17;fill(hatG,d=>{const l=kante-(hat.k==='cap'?.02:.10)+.20*d.z;return H(d,mix(-.2,dk+(hat.k==='beanie'?.06*sst(.6,1,d.y):0),sst(l+.01,l+.09,d.y)))});smooth(hatG,64,48)}
      if(HT.ring)bend(HT.ring.geometry,rand(hat.k==='band'?.60:kante-.05,hat.k==='band'?.09:.17),0,1,()=>hat.k==='band'?.085:.125,hat.k==='band'?.6:1);
      if(hat.k==='beanie'){HT.bommel.position.copy(z(.30)).add(V(0,.08,0));HT.bommel.scale.setScalar(.21)}
      if(hat.k==='santa'){const A=z(-.25),q=f.up;bend(HT.zipfel.geometry,new T.CatmullRomCurve3([A,A.clone().add(V(.10,.62,0)),A.clone().add(V(.55,.95+.3*q,.05)),A.clone().add(V(1.05-.6*q,.45+1.1*q,.12))]),0,1,t=>mix(.66,.10,Math.pow(t,.75)));HT.bommel.position.copy(A).add(V(1.10-.6*q,.36+1.2*q,.14));HT.bommel.scale.setScalar(.20)}
      if(hat.k==='narr'){const c=hatG.attributes.color,D=hatG.userData.dir,A=HC,B=hex(hat.c2||'#6b35b8');D.forEach((d,i)=>{const q=d.x>0?A:B;c.setXYZ(i,q.r,q.g,q.b)});c.needsUpdate=true;
        const q=f.up,w=rig.schell||0;HT.horn.forEach(h=>{const s=h.s,P=s?[V(s*.30,.62,.02),V(s*.62,1.26,.04),V(s*1.22,1.42+.25*q,.06),V(s*(1.62+w*.10*s),.98+.55*q+w*.12*s,.10)]:[V(0,.80,-.10),V(-.04,1.42,-.02),V(.10,1.92+.1*q,.06),V(.42+w*.12,2.02+.2*q,.18)];
          bend(h.m.geometry,new T.CatmullRomCurve3(P),0,1,t=>mix(s?.50:.42,.07,Math.pow(t,.72)));h.g.position.copy(P[3]).add(V(s*.05+(s?0:.12),s?-.13:-.04,.02));h.g.scale.setScalar(.155);h.g.rotation.z=-s*.25+w*.4});
        }
      if(HT.schirm){const p=HT.schirm.geometry.attributes.position,K=rand(kante-.01,.13);HT.schirm.geometry.userData.uv??=Array.from({length:p.count},(_,i)=>[p.getX(i)*2,.5-p.getY(i)]);HT.schirm.geometry.userData.uv.forEach(([u,v],i)=>{const a=((u*.17+.105)%1+1)%1,b=K.getPoint(a),l=.92*Math.sqrt(Math.max(0,1-Math.abs(u)**2.6))*v;p.setXYZ(i,b.x+l*.61,b.y+.03-.20*v-.10*u*u*v,b.z+l*.79)});p.needsUpdate=true;HT.schirm.geometry.computeVertexNormals();HT.knopf.position.copy(z(.17));HT.knopf.scale.set(.09,.06,.09)}
      if(HT.bogen){bend(HT.bogen.geometry,new T.CatmullRomCurve3([-1,-.75,-.4,0,.4,.75,1].map(u=>H(V(Math.sin(u*PI/2),Math.cos(u*PI/2),0),.17))),0,1,()=>.085);HT.cups.forEach(({s,g})=>g.position.copy(H(V(s,0,0),.12)))}
      if(HT.krone)HT.krone.position.copy(H(V(0,.74,.67))).setX(0).setZ(-.02).add(V(0,.12,0)),HT.krone.rotation.set(-.08,0,-.07)}
    drops.forEach(({m,a})=>{m.visible=f.sw>.05;m.scale.setScalar(a[3]*f.sw)});rig.extraFace?.(H,f)};
  rig.blink=v=>eyes.forEach(e=>e.lid.rotation.x=lidAt(Math.min(rig.f.eo,1-v)));
  // avatar3d.js meldet hier Jubel (über 0) oder Ruhe (0)
  rig.open=v=>{const n=v>0?'jubel':'grinsen';if(rig.f!==FACES[n]&&!rig.own)rig.face(n)};rig.eyes=[];rig.brows=[];
  /* ---------- Nachschwingen: nach(dt) nach jeder Haltung aufrufen ----------
     Haare, Zopf, Bommel und Bauch hängen an Federn. ziel gibt vor, wohin Bauch, Brust und Bizeps wollen; der Rest ergibt sich. */
  rig.ziel={b:1,c:0,bl:0,br:0};const feder=(z,ziel,k,c,dt)=>{z.v+=(-k*(z.x-ziel)-c*z.v)*dt;z.x+=z.v*dt;return z.x};let ph=null;
  rig.ruhe=()=>{ph=null;rig.ziel={b:1,c:0,bl:0,br:0};Object.assign(k0,{b:1,c:0,by:0});rig.bizL=rig.bizR=0;scher(steht,.55,V(),1);scher(haengt,.75,V(),-1);scher(bartG,-.2,V(),-1)};
  let druck=0;const scher=(g,y0,x,vz)=>{const ky=(1+x.y*.6)*(g===steht?1-druck:1);g.matrix.set(1,vz*x.x,0,-vz*x.x*y0, 0,ky,0,(1-ky)*y0, 0,vz*x.z,1,-vz*x.z*y0, 0,0,0,1);g.matrixWorldNeedsUpdate=true};
  rig.nach=dt=>{root.updateMatrixWorld(true);const ort=(o,v)=>o.localToWorld(v),n=Math.max(1,Math.ceil(dt/.009)),h=dt/n,hp=ort(skull,V(0,1.5,0)),bp=ort(spine,V(0,.4,.6)),z=rig.ziel;
    if(!ph)ph={hp,bp,hv:V(),bv:V(),x:V(),xv:V(),y:0,yv:0,b:{x:z.b,v:0},c:{x:z.c,v:0},l:{x:z.bl,v:0},r:{x:z.br,v:0}};
    const hv=hp.clone().sub(ph.hp).divideScalar(dt),bv=bp.clone().sub(ph.bp).divideScalar(dt),ha=hv.clone().sub(ph.hv).divideScalar(dt).clampLength(0,70),ba=cl((bv.y-ph.bv.y)/dt,-70,70);Object.assign(ph,{hp,bp,hv,bv});
    for(let i=0;i<n;i++){ph.xv.addScaledVector(ph.x,-170*h).addScaledVector(ph.xv,-6.5*h).addScaledVector(ha,-.9*h);ph.x.addScaledVector(ph.xv,h).clampLength(0,.34);ph.yv+=(-190*ph.y-7*ph.yv-ba*.55)*h;ph.y=cl(ph.y+ph.yv*h,-.16,.16);
      k0.b=feder(ph.b,z.b,z.b>.9?190:260,z.b>.9?7:22,h);k0.c=feder(ph.c,z.c,240,18,h);rig.bizL=feder(ph.l,z.bl,520,14,h);rig.bizR=feder(ph.r,z.br,520,14,h)}
    k0.b=cl(k0.b,-.2,1.45);k0.by=ph.y*(.4+w);scher(steht,.55,ph.x,1);scher(haengt,.75,ph.x,-1);scher(bartG,-.2,ph.x.clone().multiplyScalar(.55),-1)};
  /* ---------- Schläuche nachziehen ----------
     rig.arm[s]={e,h}: Ellenbogen und Hand als Abstand zur Schulter (x nach außen), sonst gelten die Drehungen der Gelenke.
     rig.fuss=true hält beide Füße am Boden fest, die Knie geben nach. ausweichen() schiebt Hände und Ellenbogen aus Kopf und Bauch. */
  rig.arm={};rig.fuss=false;rig.tritt=null;rig.danach=null;rig.bizL=rig.bizR=0;const lang=style.lo||av.hair==='afro'||av.hair==='maehne',FX=.36*W;
  const inv=new T.Matrix4(),at=o=>o.getWorldPosition(V()).applyMatrix4(inv),q1=new T.Quaternion(),q2=new T.Quaternion();
  const raus=(p,m,mi,ra,rand)=>{const l=p.clone().applyMatrix4(m).sub(mi),d=Math.hypot(l.x/(ra[0]+rand),l.y/(ra[1]+rand),l.z/(ra[2]+rand));if(d>=1||d<1e-4)return;const z=l.multiplyScalar(1/d).add(mi).applyMatrix4(m.clone().invert());p.copy(z)};
  const ausweichen=(p,rand)=>{const f=rig.f,bt=voll?.17:kinn.length?.06:0,hu=deckel?.14:0,oben=.93*f.hs+hu,unten=.95+f.jaw*f.hs+bt*1.1,mk=skull.matrixWorld.clone().invert().multiply(root.matrixWorld),mb=bauch.matrixWorld.clone().invert().multiply(root.matrixWorld);
    for(let i=0;i<3;i++){raus(p,mb,V(0,-.06,.06),[(fem?.68:.80)*W+.02,.80*TS,(.70*W+.16*(.2+w*1.65))*mix(.86,1,cl(k0.b,0,1.4))],rand);raus(p,mk,V(0,(oben-unten)/2,.02),[1.0+bt*.9,(oben+unten)/2,.95+bt],rand)}return p};
  /* ---------- Gelenke wie beim Menschen ----------
     Gilt für jede Haltung und beide Arme. e und h sind Abstände zur Schulter, x zeigt nach außen.
     Oberarm: höchstens gut 30 Grad nach hinten, kaum über die Körpermitte. Schulter: außen 50 (hängend) bis 100 Grad (gehoben), innen 95 Grad.
     Ellenbogen: 10 bis 142 Grad gebeugt, nie nach hinten. Zurück kommen auch Richtung des Unterarms f, des Daumens t und der Handfläche p. */
  const GR=PI/180,gelenk=(e,h,dreh=0)=>{const l=cl(e.length(),.46,1),u=e.clone().normalize();if(u.z<-.55){u.z=-.55;u.normalize()}if(u.x<-.3){u.x=-.3;u.normalize()}
    const f=h.clone().sub(e),m=cl(f.length(),.44,.88);f.normalize();const c=cl(f.dot(u),-1,1),q=new T.Quaternion().setFromUnitVectors(V(0,-1,0),u),n0=V(0,0,1).applyQuaternion(q),au=n0.clone().cross(u),pe=f.clone().addScaledVector(u,-c).addScaledVector(n0,.04),hb=sst(-.3,.5,u.y),
      ph=cl(Math.atan2(pe.dot(au),pe.dot(n0)),-95*GR,mix(50,100,hb)*GR),th=cl(Math.acos(c),10*GR,142*GR),n=n0.multiplyScalar(Math.cos(ph)).addScaledVector(au,Math.sin(ph)),sn=Math.sin(th),cs=Math.cos(th),F=u.clone().multiplyScalar(cs).addScaledVector(n,sn),D=n.clone().multiplyScalar(cs).addScaledVector(u,-sn),
      p0=F.clone().cross(D),a=dreh*GR,p=p0.clone().multiplyScalar(Math.cos(a)).addScaledVector(D,Math.sin(a)),t=D.clone().multiplyScalar(Math.cos(a)).addScaledVector(p0,-Math.sin(a)),E=u.multiplyScalar(l);
    return{e:E,h:E.clone().addScaledVector(F,m),f:F,t,p}};
  rig.gelenk=gelenk;
  rig.sync=()=>{rumpf();for(const s of['L','R'])rig['hand'+s].position.set(0,-.5,0);root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();const mid=spine.localToWorld(V(0,.98*TS,0)).applyMatrix4(inv);
    for(const l of limbs){const g=l.s==='L'?1:-1,hd_=rig['hand'+l.s],el=rig['el'+l.s],A0=rig.arm[l.s],S=at(rig['arm'+l.s]);let E=at(el),H=at(hd_);
      // Rechnen im Oberkörper, x nach außen. Beim Heben geht die Schulter mit
      const sx=(fem?.56:.60)*W,ms=inv.clone().multiply(spine.matrixWorld),mi=ms.clone().invert(),rein=v=>{v=v.clone().applyMatrix4(mi);return V(v.x*g-sx,v.y-TS,v.z)},rau=v=>V((v.x+sx)*g,v.y+TS,v.z).applyMatrix4(ms);
      let e=A0?V(...A0.e):rein(E),h=A0?V(...A0.h):rein(H);const dr=A0?A0.d||0:0,hb=sst(-.35,.75,e.y/e.length()),auf=V(-.05*hb,.20*hb,.05*sst(.2,.9,e.z/e.length()));
      let j=gelenk(e,h,dr);E=ausweichen(rau(j.e.add(auf)),.17);H=ausweichen(rau(j.h.add(auf)),.30);j=gelenk(rein(E).sub(auf),rein(H).sub(auf),dr);E=rau(j.e.add(auf));H=rau(j.h.add(auf));S.copy(rau(auf));rig.pruef=rig.pruef||{};rig.pruef[l.s]={e:j.e,h:j.h,auf};
      // Hand in einer Linie mit dem Unterarm, Handfläche nach Vorgabe (hängend: zum Körper)
      {const ri=v=>V(v.x*g,v.y,v.z).transformDirection(ms),y=ri(j.f).negate(),z=ri(j.t);z.addScaledVector(y,-z.dot(y)).normalize();const mq=new T.Matrix4().makeBasis(y.clone().cross(z),y,z);
       el.updateMatrixWorld();hd_.position.copy(el.worldToLocal(H.clone().applyMatrix4(root.matrixWorld)));hd_.quaternion.copy(el.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(q1)).multiply(q2.setFromRotationMatrix(mq)));hd_.updateMatrixWorld(true)}
      const Hv=H.clone().add(H.clone().sub(E).setLength(.06)),B=rig['biz'+l.s]||0,e2=E.clone().lerp(S.clone().lerp(H,.5),.12*(1-cl(B)*.6)),cA=new T.CatmullRomCurve3([S.clone().lerp(mid,.45),S,e2,H,Hv],false,'centripetal');
      // Bizeps: Beule auf der Innenseite des Oberarms, der Ärmel rutscht hoch
      const ax=E.clone().sub(S).normalize(),qu=H.clone().sub(S);qu.addScaledVector(ax,-qu.dot(ax)).normalize();const bz_=t=>B*Math.pow(Math.max(0,1-((t-.385)/.118)**2),.62),off=B>.01||B<-.01?t=>qu.clone().multiplyScalar(.19*bz_(t)):null,se=.43-.15*cl(B);
      bend(l.sk,cA,.1,1,s=>{const t=.1+.9*s;return .135-.012*Math.sin(s*PI)+.012*s+.215*bz_(t)+.03*cl(B)*gs((t-.63)**2,.07)},1,off);bend(l.sl,cA,0,se,s=>mix(.255,.165+.03*cl(B),s)+.05*bz_(se*s),1,off);
      l.cuff.scale.setScalar(1);for(const[o,t,k]of[[l.cuff,se,.150+.03*cl(B)+.05*bz_(se)],[l.cuff2,se-.085,.172],[l.band,.70,.135]])if(o){o.position.copy(cA.getPoint(t));if(off&&o===l.cuff)o.position.add(off(t));o.quaternion.setFromUnitVectors(V(0,0,1),cA.getTangent(t).normalize());o.scale.setScalar(k);if(o===l.cuff&&tr?.e==='breit')o.scale.z=k*2.3}
      const lg=rig['leg'+l.s],kn=rig['knee'+l.s],ft=rig['foot'+l.s],A=at(lg);let K=at(kn),F=at(ft);
      if(rig.fuss){const LL=.45*BL,tr=rig.tritt?.[l.s]||[0,0,0];F=V(FX*g*(rig.breit||1)+tr[0],.12+tr[1],tr[2]);const d=A.distanceTo(F)/2;K=A.clone().lerp(F,.5).add(V(g*.35,0,1).normalize().multiplyScalar(Math.sqrt(Math.max(0,LL*LL-d*d))));
        kn.updateMatrixWorld();ft.position.copy(kn.worldToLocal(F.clone().applyMatrix4(root.matrixWorld)));ft.quaternion.copy(kn.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion())).multiply(q2.setFromEuler(new T.Euler(tr[1]*1.6,g*.22*((rig.breit||1)>1.05?1:.3)+(tr[3]||0),0))))}
      else{ft.position.set(0,-.44*BL,0);ft.rotation.set(rig.fx||0,0,0)}
      bend(l.lg,new T.CatmullRomCurve3([A.clone().add(V(0,.18,0)),A,K,F.clone().lerp(K,.12)],false,'centripetal'),0,1,s=>mix(.33,.225,sst(0,.75,s))*W);
      // Kleiner Schatten unter jedem Fuß: zeigt, ob er steht oder in der Luft ist
      const fs=l.fs,ho=Math.max(0,F.y-.12);fs.visible=ho<.9&&rig.shadow.visible;fs.position.set(F.x,.014,F.z+.10);fs.scale.set(.34+ho*.2,.44+ho*.2,1);fs.material.opacity=.85*(1-ho/.9)}
    rig.extraSync?.();rig.danach?.()};
  rig.teile={kopf:skull,rumpf:bauch};rig.miene=(a,b,t=0)=>{hd.position.y=1.22*TS+mix((FACES[a]||FACES.grinsen).hy||0,(FACES[b]||FACES[a]||FACES.grinsen).hy||0,cl(t));if(rig.stumm||rig.spaet&&rig._m)return;const k=[a,b,t.toFixed(2)].join();if(k!==rig._m){rig._m=k;rig.face(t<=0?a:t>=1?b:blend(FACES[a],FACES[b],t))}};
  // Krone für den Jubel: h ist die Höhe über dem Sitz, null blendet sie aus
  let kr=null;rig.krone=h=>{druck=h==null||h>.4?0:.5;if(h==null){if(kr)kr.visible=false;return}if(!kr){kr=new T.Group();const go=gold('#c9a14a'),n=40,c=new T.CylinderGeometry(.60,.50,.40,n,2,true),q=c.attributes.position;go.side=T.DoubleSide;for(let i=0;i<q.count;i++)if(q.getY(i)>.1)q.setY(i,.16+.34*(i%(n+1)%8<1?1:Math.abs((i%(n+1)%8)/4-1)));c.computeVertexNormals();kr.add(M(c,go));const u=M(new T.TorusGeometry(.51,.055,10,40),go,[0,-.18,0]);u.rotation.x=PI/2;kr.add(u);for(let i=0;i<5;i++){const a=i/5*PI*2;kr.add(M(sph(1,14,12),mat('#efe7d4',.4),[Math.sin(a)*.60,.53,Math.cos(a)*.60],[.075,.075,.075]),M(sph(1,14,12),mat(i%2?'#17885a':'#d3262f',.3),[Math.sin(a+.63)*.55,-.02,Math.cos(a+.63)*.55],[.08,.08,.05]))}skull.add(kr)}
    kr.visible=true;const top=deckel?0:Math.max(0,...(style.t||[]).map(t=>Math.max(t[1][1],t[2][1])),...(style.b||[]).map(b=>b[1]+b[3]));kr.position.set(0,Math.max(1.02+(deckel?.26:0),.45+top*.5-.18)+h,0);kr.scale.setScalar(1.12);kr.rotation.set(-.04,.3,-.05)};
  // Sichtbare Maße des Kopfes für den Bildausschnitt
  rig.mass=()=>{root.updateMatrixWorld(true);const b=new T.Box3(),c=new T.Box3(),i=root.matrixWorld.clone().invert();skull.traverse(m=>{if(!m.geometry||!m.visible||m===kr||drops.some(d=>d.m===m))return;m.geometry.computeBoundingBox();b.union(c.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld))});b.applyMatrix4(i);const k=hg.boundingBox;c.copy(k).applyMatrix4(skull.matrixWorld);return{oben:b.max.y,unten:Math.max(b.min.y,c.min.y-.35),breit:Math.max(b.max.x,-b.min.x)}};
  rig.BL=BL;rig.W=W;rig.vorn=.70*W+.16*(.2+w*1.65)+.06;rig.shadow=ctx.shadow();rig.shadow.scale.set(1.25,1,1);root.add(rig.shadow);window.A3D_H?.extra?.(rig,{eq,sh,tr,hat,skull,steht,spine,W,TS,BL,fem,style,it,put,torso,schmuck,haar:'#'+hairC.getHexString()});rig.headY=3.62+(rig.base-1.02)+(TS-1)*1.22;rig.ruhe();rig.face('grinsen');rig.sync();return rig}
/* ---------- Jubel ----------
   Eigene Bewegungen für diese Figur. Jeder Jubel ist eine reine Funktion der Zeit; das Nachschwingen kommt aus rig.nach(). */
const P3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),weg=(t,K)=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const[a,x]=K[i],[b,y,art]=K[i+1],u=cl((t-a)/(b-a));return[x,y,art==='hart'?1-(1-u)**3:art==='zieh'?u*u:u*u*(3-2*u)]};
const zahl=(t,K)=>{const[a,b,u]=weg(t,K);return mix(a,b,u)};
/* Armhaltungen: e Ellenbogen und h Hand als Abstand zur Schulter (x nach außen), d dreht die Handfläche zur Beugeseite.
   Unmögliche Winkel fängt rig.gelenk ab, Kopf und Bauch weicht der Arm von selbst aus. */
const arme={
  ruhe:{e:[.20,-.52,-.05],h:[.25,-.95,.17],d:0},hol:{e:[.42,-.44,.20],h:[.06,-.62,.76],d:10},plumps:{e:[.38,-.42,.02],h:[.62,-.76,.26],d:0},
  doppel:{e:[.92,.10,.04],h:[.93,.84,.22],d:72},hoch:{e:[.88,.26,.04],h:[.80,1.00,.20],d:72},huefte:{e:[.66,-.40,-.18],h:[.20,-.78,.30],d:20},
  tief:{e:[.36,-.48,-.26],h:[.34,-.66,.30],d:20},stoss:{e:[.66,.56,.22],h:[.76,1.36,.34],d:20},anker:{e:[.70,-.24,.02],h:[.74,.34,.44],d:65},seit:{e:[.36,-.48,-.12],h:[.30,-.42,.46],d:15},
  vau:{e:[.76,.38,.06],h:[1.12,1.04,.16],d:10},weit:{e:[.88,-.04,.02],h:[1.26,.58,.18],d:60},
  kreuzL:{e:[.52,-.46,.24],h:[-.22,-.36,.90],d:0},kreuzR:{e:[.50,-.54,.20],h:[-.20,-.64,.86],d:0},
  ring:{e:[.66,-.12,.34],h:[.22,-.10,.92],d:30},ohr:{e:[.90,.20,.14],h:[.70,.84,.36],d:25},schoepf:{e:[.48,-.44,.08],h:[.84,-.46,.66],d:85},heben:{e:[.84,.10,.20],h:[1.02,.82,.36],d:60},
  pust:{e:[.36,-.26,.48],h:[-.26,.10,1.04],d:80},tanzL:{e:[.82,-.04,.22],h:[1.28,.34,.50],d:20},tanzR:{e:[.64,-.12,.40],h:[.16,-.04,.98],d:0},
  diener:{e:[.52,-.40,.20],h:[-.16,-.50,.82],d:0},wink:{e:[.84,.06,.14],h:[.90,.84,.28],d:0}};
const armweg=(t,K)=>{const[a,b,u]=weg(t,K),A=arme[a],B=arme[b];return{e:P3(A.e,B.e,u),h:P3(A.h,B.h,u),d:mix(A.d,B.d,u)}};
/* Gemeinsamer Ablauf: D beschreibt einen Jubel nur mit Schlüsselbildern [Zeit, Wert, Art].
   y Höhe, x zur Seite, hz Hüfte kippen, sp/sw/sr Oberkörper vor/drehen/kippen, kp/kw/kr Kopf nicken/drehen/neigen, L und R Arme, m Mienen, b Bauch, c Brust, gl/gr Fäuste.
   Der rechte Arm läuft immer eine Spur später und etwas tiefer, damit nichts gespiegelt wirkt. */
const leer=r=>{r.tritt=r.danach=null;r.weg=r.stabAus=false;if(r.tuch)r.tuch.huelle=r.tuch.wehen=0;r.schell=0;if(r.dinge)for(const k in r.dinge)r.dinge[k].visible=false};
const lauf=(r,t,D)=>{leer(r);r.fx=0;r.dart.visible=false;const w=(k,d=0)=>D[k]?zahl(t,D[k]):d,y=w('y');r.fuss=true;r.breit=D.breit||1.1;
  r.hips.position.set(w('x'),r.base+y,0);r.hips.rotation.set(0,0,w('hz'));r.spine.rotation.set(w('sp'),w('sw'),w('sr'));const sy=1+y*.35;r.spine.scale.set(1/Math.sqrt(sy),sy,1/Math.sqrt(sy));
  r.head.rotation.set(w('kp'),w('kw'),w('kr'));r.root.rotation.y=0;for(const k of['legL','legR','kneeL','kneeR'])r[k].rotation.set(0,0,0);
  r.arm.L=armweg(t,D.L);const R=r.arm.R=armweg(Math.max(0,t-.045),D.R||D.L);R.e[1]-=.04;R.e[2]+=.03;R.h[0]+=.03;R.h[1]-=.06;R.h[2]+=.04;
  r.gripL(w('gl',.95));r.gripR(w('gr',.95));Object.assign(r.ziel,{b:w('b',1),c:w('c'),bl:0,br:0});r.shadow.scale.set(1.25,1,1);if(r.krone)r.krone(null);r.miene(...weg(t,D.m));return y};
const sprung=(t,a,b,h)=>t>a&&t<b?h*4*(t-a)*(b-t)/((b-a)*(b-a)):0,beben=(t,a,b,s=.012)=>t>a&&t<b?Math.sin(t*75)*s:0;
// Vom Boden weg: Füße lösen, Schatten schrumpft. s spreizt die Beine, a winkelt die Unterschenkel an
const luft=(r,h,s,a=0)=>{r.hips.position.y+=h;r.fuss=false;for(const[k,g]of[['L',1],['R',-1]]){r['leg'+k].rotation.set(-a*.35,0,g*s);r['knee'+k].rotation.set(a,0,-g*s*.35)}r.shadow.scale.set(1.25-.45*cl(h),1,1-.35*cl(h))};
/* T Dauer, bild Zeitpunkt für das Standbild im Shop */
const JUBEL={
  /* Muskelprotz: Luft holen, doppelter Bizeps, zweite Pose zur Seite, ausatmen, Bauch plumpst zurück */
  cel_flex:{T:3.6,bild:1.1,D:{breit:1.28,
    y:[[0,0],[.25,0],[.55,.05],[.80,-.24],[.92,.07,'hart'],[1.08,0],[1.5,0],[1.74,-.20],[1.86,.05,'hart'],[2.0,-.03],[2.5,-.03],[2.72,-.17,'hart'],[2.95,.02],[3.15,0],[3.6,0]],
    x:[[0,0],[1.5,0],[1.74,.10],[1.86,-.16,'hart'],[2.5,-.16],[2.8,0],[3.6,0]],hz:[[0,0],[1.74,0],[1.88,.07,'hart'],[2.5,.07],[2.75,0],[3.6,0]],
    sp:[[0,0],[.25,0],[.55,-.10],[.80,.20],[.92,-.13,'hart'],[1.5,-.10],[1.74,.14],[1.88,-.06,'hart'],[2.5,-.06],[2.72,.14,'hart'],[3.05,0],[3.6,0]],sw:[[0,0],[1.74,0],[1.88,-.30,'hart'],[2.5,-.30],[2.75,0],[3.6,0]],sr:[[0,0],[1.74,0],[1.88,-.10,'hart'],[2.5,-.10],[2.75,0],[3.6,0]],
    kp:[[0,0],[.55,-.10],[.80,.16],[.93,-.08,'hart'],[1.5,-.06],[1.74,.10],[1.9,-.04],[2.5,-.04],[2.75,.16],[3.05,-.04],[3.6,0]],kw:[[0,0],[1.74,0],[1.95,.52],[2.5,.52],[2.8,0],[3.6,0]],kr:[[0,0],[1.74,0],[1.95,-.08],[2.5,-.08],[2.8,.05],[3.6,0]],
    L:[[0,'ruhe'],[.25,'ruhe'],[.80,'hol'],[.93,'doppel','hart'],[1.5,'doppel'],[1.76,'hol'],[1.9,'hoch','hart'],[2.5,'hoch'],[2.74,'plumps','zieh'],[3.1,'ruhe'],[3.6,'ruhe']],
    R:[[0,'ruhe'],[.25,'ruhe'],[.80,'hol'],[.93,'doppel','hart'],[1.5,'doppel'],[1.76,'hol'],[1.9,'huefte','hart'],[2.5,'huefte'],[2.74,'plumps','zieh'],[3.1,'ruhe'],[3.6,'ruhe']],
    m:[[0,'stolz'],[.25,'stolz'],[.5,'luft'],[.80,'luft'],[.92,'kraft','hart'],[1.6,'kraft'],[1.9,'stolz'],[2.5,'stolz'],[2.64,'puh'],[2.86,'puh'],[3.1,'stolz'],[3.6,'stolz']]},
   f(r,t){lauf(r,t,this.D);const z=r.ziel,zt=beben(t,1,1.5)+beben(t,2.02,2.5,.007);z.b=t<.28?1:t<2.52?0:1;z.c=t>.32&&t<2.52?1:0;const an=t>.90&&t<1.52;z.bl=an?(t>1.16&&t<1.26?.45:1.05):t>1.87&&t<2.5?(t>2.08&&t<2.16||t>2.28&&t<2.36?.4:1.2):0;z.br=t>.94&&t<1.56?(t>1.20&&t<1.30?.45:1.05):0;
    r.head.rotation.z+=zt;for(const s of['L','R'])r.arm[s].h[1]+=zt}},
  /* Siegerfaust: tief ausholen, Faust hoch, dann zum Körper ziehen und nachpumpen */
  cel_fist:{T:3.2,bild:.9,D:{breit:1.2,y:[[0,0],[.15,0],[.5,-.28],[.64,.12,'hart'],[.82,0],[1.12,.03],[1.32,-.16,'zieh'],[1.5,-.04],[1.66,.0],[1.80,-.13,'zieh'],[1.96,-.04],[2.45,-.03],[2.9,0],[3.2,0]],
    sp:[[0,0],[.5,.24],[.66,-.14,'hart'],[1.12,-.10],[1.32,.12,'zieh'],[2.4,.06],[2.9,0],[3.2,0]],sw:[[0,0],[.5,-.34],[.66,.26,'hart'],[1.12,.24],[1.32,-.14,'zieh'],[2.4,-.12],[2.9,0],[3.2,0]],sr:[[0,0],[.5,.10],[.66,-.12,'hart'],[1.12,-.10],[1.32,0],[3.2,0]],
    kp:[[0,0],[.5,.14],[.7,-.16,'hart'],[1.12,-.14],[1.34,.14],[1.6,-.02],[1.82,.10],[2.1,-.03],[3.2,0]],kr:[[0,0],[.66,.08],[1.2,.05],[1.4,-.06],[2.4,-.05],[3.2,0]],
    R:[[0,'ruhe'],[.12,'ruhe'],[.5,'tief'],[.64,'stoss','hart'],[1.12,'stoss'],[1.32,'anker','zieh'],[2.45,'anker'],[2.95,'ruhe'],[3.2,'ruhe']],L:[[0,'ruhe'],[.12,'ruhe'],[.5,'hol'],[.70,'seit','hart'],[2.45,'seit'],[2.95,'ruhe'],[3.2,'ruhe']],
    m:[[0,'grinsen'],[.35,'luft'],[.5,'luft'],[.66,'jubel','hart'],[1.15,'jubel'],[1.34,'kraft'],[2.0,'kraft'],[2.25,'stolz'],[3.2,'stolz']]},
   f(r,t){lauf(r,t,this.D);const p=zahl(t,[[0,0],[1.5,0],[1.66,.24],[1.80,0,'zieh'],[3.2,0]]);r.arm.R.h[1]+=p+beben(t,.8,1.1)+beben(t,1.9,2.3);r.arm.R.e[1]+=p*.6;const v=sst(.42,.62,t)*(1-sst(2.5,2.8,t)),h=.24*Math.sin(cl((t-.42)/.2)*PI)+.18*Math.sin(cl((t-2.5)/.3)*PI);r.tritt={L:[.06*v,h,.42*v],R:[-.04*v,0,-.12*v]}}},
  /* Cooler Nicker: Arme verschränkt, Kinn hoch, drei Nicker im Takt */
  cel_nod:{T:3.2,bild:1.10,D:{breit:1.2,y:[[0,0],[.5,.02],[.72,-.07,'hart'],[.96,.02],[1.18,-.07,'hart'],[1.42,.02],[1.64,-.07,'hart'],[1.9,0],[3.2,0]],hz:[[0,0],[.5,.05],[.96,-.05],[1.42,.05],[1.9,-.03],[2.6,-.03],[3.2,0]],sp:[[0,0],[.45,-.08],[2.5,-.08],[3.2,0]],
    kp:[[0,0],[.52,-.16],[.72,.20,'hart'],[.98,-.14],[1.18,.20,'hart'],[1.44,-.14],[1.64,.18,'hart'],[1.95,-.16],[2.5,-.14],[3.2,0]],kw:[[0,0],[.5,.16],[1.8,.12],[2.0,-.20],[2.5,-.20],[3.2,0]],kr:[[0,0],[.5,.09],[1.8,.07],[2.0,-.09],[2.5,-.08],[3.2,0]],
    L:[[0,'ruhe'],[.1,'ruhe'],[.45,'kreuzL'],[2.5,'kreuzL'],[3.0,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[.05,'ruhe'],[.38,'kreuzR'],[2.5,'kreuzR'],[3.0,'ruhe'],[3.2,'ruhe']],gl:[[0,.4],[3.2,.4]],gr:[[0,.6],[3.2,.6]],c:[[0,0],[.45,.5],[2.5,.5],[3.2,0]],
    m:[[0,'grinsen'],[.4,'cool'],[2.0,'cool'],[2.2,'stolz'],[3.2,'stolz']]},
   // Der Fuß tippt den Takt mit
   f(r,t){lauf(r,t,this.D);r.tritt={L:[0,0,0],R:[0,t>.5&&t<1.9?.13*Math.max(0,Math.sin((t-.72)/.46*PI*2-PI/2)):0,.10*sst(.4,.6,t)*(1-sst(2.5,2.8,t))]}}},
  /* Luftsprung: tief in die Knie, Hampelmann in der Luft, satt landen, kleiner Nachhüpfer */
  cel_jump:{T:3.2,bild:.9,D:{breit:1,y:[[0,0],[.2,0],[.54,-.34],[.64,0,'hart'],[1.16,0],[1.26,-.36,'hart'],[1.46,-.04],[1.62,-.24],[1.72,0,'hart'],[2.10,0],[2.20,-.26,'hart'],[2.42,.03],[2.62,0],[3.2,0]],sp:[[0,0],[.54,.26],[.68,-.12,'hart'],[1.10,-.06],[1.26,.22,'hart'],[1.62,.16],[1.76,-.06,'hart'],[2.1,0],[2.2,.16,'hart'],[2.5,0],[3.2,0]],
    kp:[[0,0],[.54,.14],[.7,-.16],[1.12,-.05],[1.28,.18,'hart'],[1.6,.06],[1.8,-.10],[2.22,.12],[2.6,-.04],[3.2,0]],L:[[0,'ruhe'],[.15,'ruhe'],[.52,'tief'],[.70,'vau','hart'],[1.12,'vau'],[1.28,'plumps','zieh'],[1.58,'tief'],[1.78,'vau','hart'],[2.5,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],
    gl:[[0,.6],[.6,.95],[.72,.1],[1.2,.1],[1.5,.95],[2.5,.95],[3.2,.5]],gr:[[0,.6],[.6,.95],[.72,.1],[1.2,.1],[1.5,.95],[2.5,.95],[3.2,.5]],
    m:[[0,'grinsen'],[.4,'luft'],[.56,'luft'],[.68,'jubel','hart'],[1.14,'jubel'],[1.26,'puh','hart'],[1.55,'puh'],[1.75,'jubel'],[2.6,'jubel'],[3.0,'grinsen'],[3.2,'grinsen']]},
   f(r,t){lauf(r,t,this.D);const a=sprung(t,.64,1.16,1.02),b=sprung(t,1.72,2.10,.52);if(a)luft(r,a,.95*Math.sqrt(a/1.02));else if(b)luft(r,b,.10,1.5*Math.sqrt(b/.52))}},
  /* Pirouette: aufziehen, drei Drehungen auf einem Bein, Schluss mit leichtem Drehwurm */
  cel_spin:{T:3.2,bild:2.1,D:{breit:1.05,y:[[0,0],[.42,-.20],[.58,.07,'hart'],[1.68,.07],[1.82,-.20,'hart'],[2.0,.02],[2.2,0],[3.2,0]],sw:[[0,0],[.42,-.42],[.58,0,'hart'],[3.2,0]],kp:[[0,0],[.5,-.06],[1.7,-.08],[1.84,.12],[2.05,-.10],[2.7,-.06],[3.2,0]],
    L:[[0,'ruhe'],[.40,'tanzL'],[.62,'ring','hart'],[1.62,'ring'],[1.86,'vau','hart'],[2.6,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[.40,'ring'],[1.62,'ring'],[1.86,'tanzL','hart'],[2.6,'tanzL'],[3.0,'ruhe'],[3.2,'ruhe']],gl:[[0,.3],[3.2,.3]],gr:[[0,.3],[3.2,.3]],
    m:[[0,'grinsen'],[.4,'luft'],[.62,'selig'],[1.66,'selig'],[1.84,'puh'],[2.05,'jubel'],[2.7,'jubel'],[3.2,'grinsen']]},
   f(r,t){lauf(r,t,this.D);const u=cl((t-.46)/1.34);r.root.rotation.y=PI*6*(u*u*(3-2*u)*.45+(1-(1-u)**2)*.55);const b=sst(.5,.68,t)*(1-sst(1.6,1.8,t));if(t>.52&&t<1.8){luft(r,0,0);r.legR.rotation.set(-.35*b,0,-.95*b);r.kneeR.rotation.set(.3*b,0,1.75*b)}
    const d=t>1.85?Math.sin((t-1.85)*9)*Math.exp(-(t-1.85)*2.4):0;r.hips.position.x+=d*.12;r.hips.rotation.z=-d*.09;r.head.rotation.z+=d*.22}},
  /* Publikum anheizen: Hand ans Ohr, ich höre nichts, dann alle hochwinken */
  cel_crowd:{T:3.2,bild:.95,D:{breit:1.3,y:[[0,0],[.3,-.12],[.5,-.04],[1.22,-.05],[1.40,-.24],[1.58,.05,'hart'],[1.80,-.20],[1.98,.06,'hart'],[2.2,0],[3.2,0]],x:[[0,0],[.45,-.16],[1.2,-.18],[1.45,0],[3.2,0]],hz:[[0,0],[.45,.07],[1.2,.07],[1.45,0],[3.2,0]],
    sp:[[0,0],[.45,.10],[1.2,.14],[1.42,.22],[1.58,-.10,'hart'],[1.80,.16],[1.98,-.12,'hart'],[2.5,-.08],[3.2,0]],sr:[[0,0],[.45,.12],[1.2,.13],[1.45,0],[3.2,0]],sw:[[0,0],[.45,.24],[1.2,.28],[1.45,0],[3.2,0]],kw:[[0,0],[.45,.30],[1.2,.34],[1.45,0],[3.2,0]],kr:[[0,0],[.45,.12],[1.2,.14],[1.45,0],[3.2,0]],kp:[[0,0],[1.42,.12],[1.6,-.12],[1.8,.06],[2.0,-.16],[2.5,-.12],[3.2,0]],
    R:[[0,'ruhe'],[.12,'ruhe'],[.45,'ohr','hart'],[1.2,'ohr'],[1.40,'schoepf'],[1.60,'heben','hart'],[1.80,'schoepf'],[2.0,'vau','hart'],[2.55,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],L:[[0,'ruhe'],[.45,'huefte'],[1.2,'huefte'],[1.40,'schoepf'],[1.60,'heben','hart'],[1.80,'schoepf'],[2.0,'vau','hart'],[2.55,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],
    gr:[[0,.5],[.4,.18],[3.2,.18]],gl:[[0,.6],[1.2,.8],[1.4,.12],[3.2,.12]],m:[[0,'grinsen'],[.42,'lausch'],[1.22,'lausch'],[1.42,'luft'],[1.60,'jubel','hart'],[2.6,'jubel'],[3.2,'grinsen']]},
   f(r,t){lauf(r,t,this.D);if(t>.5&&t<1.2){const w=Math.sin((t-.5)*18)*.04;r.arm.R.h[0]+=w;r.head.rotation.x+=w*.6}
    const st=(a,b)=>t>a&&t<b?.20*Math.sin((t-a)/(b-a)*PI):0;r.tritt={L:[0,st(1.40,1.58)+st(1.80,1.98),0],R:[0,st(.22,.45)+st(1.58,1.76),0]}}},
  /* Kniefall: auf die Knie, rutschen, zurücklehnen und schreien */
  cel_slide:{T:3.2,bild:1.3,D:{sp:[[0,.10],[.3,.22],[.62,.10],[.80,-.34,'hart'],[1.75,-.30],[1.95,.16,'zieh'],[2.6,.08],[3.2,.05]],kp:[[0,0],[.3,.10],[.62,.12],[.84,-.24,'hart'],[1.75,-.20],[1.97,.14],[2.4,0],[3.2,0]],
    L:[[0,'hol'],[.3,'tief'],[.62,'hol'],[.82,'weit','hart'],[1.72,'weit'],[1.95,'anker','zieh'],[2.7,'anker'],[3.2,'seit']],c:[[0,0],[.7,.7],[1.75,.7],[1.95,0],[3.2,0]],m:[[0,'luft'],[.62,'luft'],[.80,'jubel','hart'],[1.75,'jubel'],[1.95,'kraft'],[2.4,'kraft'],[2.7,'stolz'],[3.2,'stolz']]},
   f(r,t){lauf(r,t,this.D);const k=sst(0,.30,t),z=beben(t,.95,1.7,.016)+beben(t,2,2.4);luft(r,0,.42*k);r.fx=1.35*k;r.root.rotation.y=.42*k*(1-.35*sst(.8,1.1,t));r.hips.position.y=mix(r.base-.25,.46*r.BL*.66+.24*r.W,k)-zahl(t,[[0,0],[.28,0],[.36,.10],[.48,0],[.84,.05],[1.0,0],[1.95,.06],[2.1,0],[3.2,0]]);for(const s of['L','R']){r['leg'+s].rotation.x=-.85*k;r['knee'+s].rotation.set(mix(.4,2.35,k),0,0);r.arm[s].h[1]+=z}r.head.rotation.z+=z;r.shadow.scale.set(1.35,1,1.3)}},
  /* Feuerwerk: ducken, rechts zünden, links zünden, dann alles auf einmal */
  cel_fire:{T:3.2,bild:1.62,D:{breit:1.3,y:[[0,0],[.42,-.36],[.60,.06,'hart'],[.82,-.22],[1.0,.06,'hart'],[1.28,-.34],[1.40,0,'hart'],[1.80,0],[1.90,-.26,'hart'],[2.12,.02],[2.3,0],[3.2,0]],sp:[[0,0],[.42,.26],[.60,-.08,'hart'],[.82,.12],[1.0,-.08,'hart'],[1.28,.24],[1.42,-.14,'hart'],[2.4,-.10],[3.2,0]],
    sr:[[0,0],[.42,0],[.60,.14,'hart'],[.82,0],[1.0,-.14,'hart'],[1.28,0],[3.2,0]],kw:[[0,0],[.60,-.24],[.82,-.1],[1.0,.24],[1.28,0],[3.2,0]],kp:[[0,0],[.42,.14],[.62,-.14],[.82,0],[1.02,-.14],[1.28,.14],[1.45,-.22,'hart'],[2.4,-.18],[3.2,0]],
    R:[[0,'ruhe'],[.40,'hol'],[.58,'stoss','hart'],[.84,'seit'],[1.24,'hol'],[1.40,'vau','hart'],[2.5,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],L:[[0,'ruhe'],[.40,'hol'],[.84,'hol'],[1.0,'stoss','hart'],[1.24,'hol'],[1.42,'vau','hart'],[2.5,'vau'],[3.0,'ruhe'],[3.2,'ruhe']],
    gr:[[0,.9],[.5,.9],[.6,0,'hart'],[.84,.95],[1.32,.95],[1.42,0,'hart'],[2.6,0],[3.2,.5]],gl:[[0,.9],[.92,.95],[1.0,0,'hart'],[1.2,.95],[1.32,.95],[1.42,0,'hart'],[2.6,0],[3.2,.5]],m:[[0,'grinsen'],[.4,'luft'],[.60,'staunen','hart'],[.84,'luft'],[1.0,'staunen','hart'],[1.26,'luft'],[1.42,'jubel','hart'],[2.6,'jubel'],[3.2,'grinsen']]},
   f(r,t){lauf(r,t,this.D);const a=sprung(t,1.40,1.80,.62);if(a)luft(r,a,.5*Math.sqrt(a/.62),.7*Math.sqrt(a/.62));if(t>2.1&&t<2.55)for(const s of['L','R'])r.arm[s].h[0]+=Math.sin(t*22+(s==='L'?0:1))*.05}},
  /* Eiskalt: bibbern, Schluss damit, kalten Atem über die Hand pusten, cooler Blick */
  cel_ice:{T:3.2,bild:1.5,D:{breit:.86,y:[[0,0],[.3,-.12],[.92,-.14],[1.04,.05,'hart'],[1.2,0],[1.85,-.02],[3.2,0]],sp:[[0,0],[.3,.14],[.92,.16],[1.06,-.06,'hart'],[1.35,-.10],[1.5,.08,'hart'],[1.85,.06],[2.05,-.08],[2.6,-.06],[3.2,0]],kp:[[0,0],[.3,.12],[.92,.14],[1.06,-.08,'hart'],[1.4,-.10],[1.52,.06,'hart'],[1.88,.06],[2.05,-.12,'hart'],[2.6,-.10],[3.2,0]],kw:[[0,0],[1.9,0],[2.08,.22,'hart'],[2.6,.22],[3.2,0]],kr:[[0,0],[1.9,0],[2.08,-.09,'hart'],[2.6,-.08],[3.2,0]],
    L:[[0,'ruhe'],[.25,'kreuzL'],[.92,'kreuzL'],[1.10,'huefte','hart'],[2.6,'huefte'],[3.0,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[.25,'kreuzR'],[.92,'kreuzR'],[1.20,'pust','hart'],[1.86,'pust'],[2.06,'huefte','hart'],[2.6,'huefte'],[3.0,'ruhe'],[3.2,'ruhe']],
    gl:[[0,.6],[3.2,.8]],gr:[[0,.6],[.9,.7],[1.1,.08],[1.86,.08],[2.05,.9],[3.2,.8]],c:[[0,0],[1.0,0],[1.2,.6],[2.6,.5],[3.2,0]],m:[[0,'grinsen'],[.22,'zittern'],[.92,'zittern'],[1.06,'cool','hart'],[1.22,'luft'],[1.40,'luft'],[1.50,'puh','hart'],[1.86,'puh'],[2.02,'cool'],[3.2,'cool']]},
   f(r,t){lauf(r,t,this.D);const b=t>.2&&t<.94?Math.sin(t*62):0;r.hips.position.x+=b*.022;r.head.rotation.z+=b*.03;for(const s of['L','R'])r.arm[s].h[1]+=b*.02}},
  /* Schneegestöber: Walzer im Dreiertakt mit gedachter Partnerin, am Ende eine Verbeugung */
  cel_snow:{T:3.2,bild:.9,D:{breit:1.15,L:[[0,'ruhe'],[.35,'tanzL'],[1.95,'tanzL'],[2.25,'weit'],[2.7,'weit'],[3.1,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[.35,'tanzR'],[1.95,'tanzR'],[2.25,'diener'],[2.7,'diener'],[3.1,'ruhe'],[3.2,'ruhe']],gl:[[0,.3],[3.2,.3]],gr:[[0,.25],[3.2,.25]],
    sp:[[0,0],[1.95,-.05],[2.28,.52],[2.62,.50],[3.0,0],[3.2,0]],kp:[[0,0],[1.95,-.06],[2.30,.22],[2.62,.20],[2.9,-.05],[3.2,0]],m:[[0,'grinsen'],[.35,'selig'],[2.7,'selig'],[2.95,'grinsen'],[3.2,'grinsen']]},
   f(r,t){lauf(r,t,this.D);const a=sst(.1,.4,t)*(1-sst(1.85,2.1,t)),p=(t-.2)/.84*PI,s=Math.sin(p),d=Math.abs(Math.cos(p));r.hips.position.x+=a*s*.24;r.root.rotation.y=PI*4*zahl(t,[[0,0],[.3,0],[1.98,1],[3.2,1]]);r.tritt={L:[a*Math.max(0,s)*.22,a*.16*Math.max(0,Math.sin(p*2)),0],R:[a*Math.min(0,s)*.22,a*.16*Math.max(0,-Math.sin(p*2)),0]};r.hips.position.y+=a*(.06-.16*d*d)-.14*sst(2,2.28,t)*(1-sst(2.6,3,t));r.hips.rotation.z=-a*s*.10;r.spine.rotation.z=-a*s*.10;r.spine.rotation.y=a*Math.cos(p+.5)*.34;r.head.rotation.z=a*s*.16;for(const q of['L','R'])r.arm[q].h[1]+=a*s*.12*(q==='L'?1:-1)}},
  /* Krönung: staunend hochschauen, Krone plumpst auf den Kopf, würdevoll winken */
  cel_crown:{T:3.2,bild:1.6,D:{breit:1.15,y:[[0,0],[.56,.03],[.72,-.24,'hart'],[.94,.05],[1.12,0],[3.2,0]],sp:[[0,0],[.4,-.12],[.62,-.10],[.74,.12,'hart'],[1.1,-.10],[2.6,-.08],[3.2,0]],kp:[[0,0],[.35,-.24],[.60,-.20],[.74,.18,'hart'],[1.08,-.10],[2.6,-.08],[3.2,0]],kw:[[0,0],[1.1,0],[1.4,.20],[2.0,-.20],[2.6,0],[3.2,0]],kr:[[0,0],[1.1,0],[1.4,.05],[2.0,-.05],[3.2,0]],
    L:[[0,'ruhe'],[.35,'plumps'],[.62,'plumps'],[.78,'seit','hart'],[1.15,'wink'],[2.55,'wink'],[3.0,'ruhe'],[3.2,'ruhe']],R:[[0,'ruhe'],[.35,'plumps'],[.62,'plumps'],[.78,'seit','hart'],[1.15,'huefte'],[2.6,'huefte'],[3.0,'ruhe'],[3.2,'ruhe']],gl:[[0,.3],[3.2,.12]],gr:[[0,.4],[1.1,.8],[3.2,.8]],c:[[0,0],[.9,0],[1.2,.8],[2.6,.8],[3.2,.3]],b:[[0,1],[.9,1],[1.2,.3],[2.6,.3],[3.0,1],[3.2,1]],
    m:[[0,'grinsen'],[.3,'staunen'],[.64,'staunen'],[.74,'puh','hart'],[1.0,'puh'],[1.2,'stolz'],[3.2,'stolz']]},
   f(r,t){lauf(r,t,this.D);r.krone(t<.68?mix(3.6,0,(t/.68)**2):sprung(t,.68,.92,.20));if(t>1.15&&t<2.6){r.arm.L.h[0]+=Math.sin((t-1.15)*7.5)*.13;r.arm.L.d=Math.sin((t-1.15)*7.5)*30}}}};
/* Ruhe: Arme hängen locker, Gewicht wandert, Atem. Der Pfeil liegt in der rechten Hand */
function ruhe(r,t){r.fx=0;const a=Math.sin(t*1.7),b=Math.sin(t*.55);r.fuss=true;r.breit=1.05;r.hips.position.set(b*.05,r.base-.02,0);r.hips.rotation.set(0,0,b*.02);r.spine.rotation.set(0,b*.04,-b*.02);r.spine.scale.set(1,1+a*.010,1);r.head.rotation.set(Math.sin(t*.7)*.03,Math.sin(t*.45)*.16,b*.03);
  const A=arme.ruhe;r.arm.L={e:P3(A.e,A.e,0),h:[A.h[0]+a*.01,A.h[1],A.h[2]+a*.02],d:0};r.arm.R={e:[.22,-.50,-.08],h:[.27,-.86+a*.012,.30],d:0};r.gripL(.35);r.gripR(.75)}
// Spielt einen Jubel zur Zeit t. Nach Sprüngen wird kurz vorgerechnet, damit auch Einzelbilder richtig nachschwingen
// Zwischenschritte rechnen nur die Bewegung. Gesicht und Haare neu zu formen ist teuer, das passiert einmal je gezeigtem Bild
function spiel(r,id,t){const J=JUBEL[id],da=r._t;r.own=true;const schritt=(x,dt)=>{J.f(r,x%J.T);const h=r.hopser;if(h!=null){const u=(x%J.T-h)/.36;if(u>=1)r.hopser=null;if(u>=0&&u<1){r.hips.position.y+=.34*4*u*(1-u);r.head.rotation.x-=.10*Math.sin(u*PI);if(r.fuss)r.tritt={L:[...(r.tritt?.L||[0,0,0])],R:[...(r.tritt?.R||[0,0,0])]},r.tritt.L[1]+=.30*4*u*(1-u),r.tritt.R[1]+=.30*4*u*(1-u)}}r.nach(dt)};
  if(da==null||r._id!==id||t<=da||t-da>.3){r.ruhe();r.stumm=true;for(let x=Math.max(0,t-.8);x<t;x+=1/60)schritt(x,1/60);r.stumm=false}else{const n=Math.ceil((t-da)*60);r.stumm=true;for(let i=1;i<n;i++)schritt(da+(t-da)*i/n,(t-da)/n);r.stumm=false;schritt(t,(t-da)/n);r._t=t;return}
  schritt(t,1/60);r._t=t;r._id=id}
function ruhig(r){if(r._t!=null){r.dart.visible=true;r._t=null;r.own=false;r.arm={};r.fuss=false;leer(r);r.root.position.set(0,0,0);r._m=null;r.ruhe();r.hips.position.x=0;r.root.rotation.y=0;r.krone(null);r.face('grinsen')}}
// Bausteine für die Szenen in js/zahlen.js. ruheStand ist das ruhige Bild: stehen, Arme hoch, lachen
const werk={ball,fill,smooth,lauf,leer,armweg,beben,V,mix,cl,sst,mat,M,sph,tube,bend,round,gold:(c='#f5b93d')=>new T.MeshStandardMaterial({color:hex(c),roughness:.28,metalness:.6}),zahl,weg,luft,sprung,arme,ruheStand(r){r.own=true;r._t=0;ruhe(r,0);r.dart.visible=false;for(const s of['L','R'])r.arm[s]={e:[...arme.vau.e],h:[...arme.vau.h],d:10};r.gripL(.95);r.gripR(.95);r.miene('jubel','jubel')}};
window.A3D_H={werk,build,FACES,blend,JUBEL,spiel,get koennen(){return Object.keys(JUBEL)},rund:true,ready:()=>true,failed:()=>false,preload(){}};
// In die vorhandene Tanzliste einhängen, andere Figuren bleiben unberührt
const PO=window.A3D&&A3D.POSE;if(PO)for(const k in PO){const alt=PO[k];PO[k]=(r,t)=>{if(!r.rund)return alt(r,t);if(JUBEL[k])return spiel(r,k,t);ruhig(r);if(k==='idle')return ruhe(r,t);alt(r,t)}
  // Nur Gesicht: für die Kopfbilder im Spiel
  for(const n in FACES)PO['m_'+n]=r=>{if(!r.rund)return;ruhig(r);r.own=true;ruhe(r,0);r.face(n)}}
})();
