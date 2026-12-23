/* 180's: runde Figur (in der App noch nicht eingebunden).
   Gleiche Schnittstelle wie js/human.js: A3D_H.build(av,eq,ctx) liefert ein Gerüst mit denselben Gelenken.
   Dadurch passen Hemden, Hosen, Schuhe, Flights und die vorhandenen Tänze aus js/avatar3d.js.
   Arme und Beine sind durchgehende Schläuche, die sync() aus den Gelenken neu biegt. Keine Kugelgelenke.
   Mienen: rig.face('grinsen'|'jubel'|'zittern'|'entsetzt') oder rig.face(blend(a,b,t)). */
(function(){
if(!window.THREE)return;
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
  entsetzt:{mw:.33,mo:1.0,ms:0,mt:.42,tz:0,sq:0,eo:1,ez:0,ew:1.34,pu:.36,gx:0,gy:0,bh:.32,ba:.30,bs:0,jaw:.26,hs:1.1,hy:.06,up:1,sw:0,pale:.55,ch:0}};
const blend=(a,b,t)=>{const o={};for(const k in a)o[k]=mix(a[k],b[k],t);if(t>0&&t<1)o.tz=t<.5?a.tz:b.tz;return o};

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
function bend(g,cv,t0,t1,prof,flat=1){const{seg,rad}=g.userData,p=g.attributes.position;let n=null;
  for(let i=0;i<=seg;i++){const s=i/seg,t=cl(t0+(t1-t0)*s),c=cv.getPoint(t),tg=cv.getTangent(t).normalize();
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
  bob:{lo:1,m:[.12,-.22,1.02,.98,.84,-.52,.16,0],t:mir([[[.62,.60,.12],[1.02,.20,.18],[.86,-.48,.50],[1.6,.3,.1],.26],[[.13,.92,.32],[.24,1.0,.70],[.27,.70,.84],[.4,1.5,.4],.20]]).concat([[[.42,.86,.26],[.58,.90,.56],[.58,.60,.68],[.8,1.4,.3],.20],[[-.42,.86,.26],[-.58,.90,.56],[-.58,.60,.68],[-.8,1.4,.3],.20]])},
  iro:{o:.022,t:[[.60,.55,1.38],[.34,.80,1.78],[.02,.88,1.92],[-.30,.80,1.76],[-.58,.55,1.4]].map(([z,y,h])=>[[0,y,z],[.02,(y+h)/2,z*1.15],[.12,h,z*1.15],[0,h+.35,z*1.2],.23])}};
const curls=()=>{const o=[];for(let i=0;i<46;i++){const y=1-i/46*1.15,q=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996,x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.42&&y<.62||z>.05&&y<.2)continue;o.push([x*.93,y*.98+.04,z*.88,.205+.05*((i*7)%5)/5])}return o};

/* ---------- Bauen ---------- */
function build(av,eq,ctx){
  av=av||{};eq=eq||{};const fem=av.g==='f',sh=ctx.shirt,w=cl(+(av.w??.5)),hh=cl(+(av.h??.5)),W=(.74+w*.58)*(fem?.93:1),BL=.66+hh*.68,TS=.91+hh*.18,JW=.35+1.3*cl(+(av.jaw??.5)),EY=.84+.32*cl(+(av.eye??.5)),it=id=>id&&typeof item==='function'?item(id):null,root=new T.Group(),rig={root,rund:true};
  const skinC=hex(typeof av.skin==='string'?av.skin:'#efb488'),hairC=hex(typeof av.hc==='string'?av.hc:'#e2ab4c'),lum=skinC.r*.3+skinC.g*.59+skinC.b*.11,hell=cl(lum/.45);{const h={};skinC.getHSL(h);skinC.setHSL(h.h,cl(h.s*(h.l>.5?1.12:.92)),h.l)}
  const mSkin=mat(skinC,.62),mHead=mat('#ffffff',.62,{vertexColors:true}),mHair=mat(hairC,.6),mPants=mat(ctx.pants,.85),mInk=mat('#1c100c',.5);
  let tx=ctx.shirtTex;if(sh.pat==='side'){tx=tx.clone();tx.needsUpdate=true}
  const mShirt=mat('#d2cccc',.8,{map:tx}),mSleeve=sh.pat==='side'?mat(hex(sh.c1).multiplyScalar(.64),.8):mShirt,mTrim=mat(sh.c3||'#fff',.7);
  for(const k of['spine','head','armL','armR','elL','elR','handL','handR','legL','legR','kneeL','kneeR'])rig[k]=new T.Group();
  const hips=rig.hips=new T.Group();rig.base=.10+.92*BL;hips.position.y=rig.base;root.add(hips);
  const pg=ball(40,28);fill(pg,d=>V(d.x*(fem?.74:.66)*W,d.y*(d.y>0?.42:.36),d.z*(fem?.58:.54)*W*(1+.1*Math.max(0,d.z))));smooth(pg,40,28);hips.add(M(pg,mPants,[0,.05,0]));
  const spine=rig.spine;spine.position.y=.12;hips.add(spine);
  /* Rumpf: Birne mit Bauch */
  const tg=ball(56,44),torso=d=>{const y=d.y;if(Math.abs(y)>.9999)return V(0,y*.71*TS,0);const a=sst(.75,-.45,y),r=(fem?.60+.16*sst(.0,-.7,y)-.07*gs((y+.02)**2,.3):.60+.24*a)*W,c=Math.sqrt(Math.max(0,1-Math.abs(y)**2.6))/Math.sqrt(1-y*y);
    const bl=fem?.20*w*gs((y+.35)**2,.45)+.07*gs((y-.28)**2,.26):.16*(.2+w*1.65)*gs((y+.28)**2,.5);return V(d.x*r*c,y*.71*TS,d.z*(r*.84*c+bl*Math.max(0,d.z)))};fill(tg,torso);smooth(tg,56,44);
  if(sh.pat==='side'){const u=tg.attributes.uv;for(let i=0;i<u.count;i++){let a=u.getX(i);a=a<.5?a:1-a;u.setX(i,cl(a-.075,.02,.48))}}
  else{const u=tg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+.25,cl((u.getY(i)-.20)/.66,.01,.99))}const bauch=new T.Group();bauch.position.y=.60*TS;spine.add(bauch);bauch.add(M(tg,mShirt));
  {const c=M(new T.TorusGeometry(.40*W,.085,12,40),mTrim,[0,1.235*TS,0],[1,.86,1]);c.rotation.x=PI/2+.1;spine.add(c)}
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
  if(acc&&acc.k!=='wrist'){const tief=acc.k==='chain'?.10:-.20,P=[];for(let i=0;i<28;i++){const a=i/28*PI*2,k=(1+Math.cos(a))/2,y=mix(.86,tief,k*k),q=Math.sqrt(1-y*y),e=Math.sin(a)*mix(1,.62,k),z=Math.cos(a);const h=Math.hypot(e,z)||1;P.push(torso(V(e/h*q,y,z/h*q)).multiplyScalar(1.045))}
    const cu=new T.CatmullRomCurve3(P,true);if(acc.k==='chain')for(let i=0;i<44;i++)bauch.add(M(sph(1,12,8),gold(acc.c1),cu.getPointAt(i/44).toArray(),[.052,.052,.052]));
    else{bauch.add(new T.Mesh(new T.TubeGeometry(cu,80,.045,8,true),mat('#d3262f',.7)));const q=P[0],d=M(new T.CylinderGeometry(.21,.21,.07,32),gold(acc.c1),[q.x,q.y-.16,q.z+.05]);d.rotation.x=PI/2-.12;bauch.add(d,M(sph(),gold('#ffe08a'),[q.x,q.y-.16,q.z+.09],[.10,.10,.03]))}}
  const limbs=['L','R'].map(s=>{const sk=tube(22,18),sl=tube(12,22),lg=tube(16,20),cuff=M(new T.TorusGeometry(1,.20,10,28),mTrim),band=acc?.k==='wrist'?M(new T.TorusGeometry(1,.42,12,28),mat(acc.c1,.95)):null;root.add(cuff);if(band)root.add(band);
    for(const[g,m]of[[sk,mSkin],[sl,mSleeve],[lg,mPants]]){const o=M(g,m);o.frustumCulled=false;root.add(o)}return{s,sk,sl,lg,cuff,band}});
  /* Kopf */
  const hd=rig.head;hd.position.y=1.22*TS;spine.add(hd);const skull=new T.Group();skull.position.y=.80;hd.add(skull);const put=(g,m)=>{const o=M(g,m);o.frustumCulled=false;skull.add(o);return o};
  const hg=ball(72,56);hg.setAttribute('color',new T.BufferAttribute(new Float32Array(hg.attributes.position.count*3),3));put(hg,mHead);
  const hairG=ball(72,56);put(hairG,mHair);
  const cv=document.createElement('canvas');cv.width=cv.height=512;const cx=cv.getContext('2d'),mt=srgb(new T.CanvasTexture(cv));mt.anisotropy=8;
  const mg=new T.PlaneGeometry(1,1,40,40),pp=mg.attributes.position;mg.userData.dir=[];for(let i=0;i<pp.count;i++)mg.userData.dir.push([pp.getX(i)*1.7,pp.getY(i)*1.5]);
  rig.mouth=put(mg,mat('#ffffff',.5,{map:mt,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  const nose=M(sph(1,32,24),mat('#fff',.5),null,[.185,.165,.18]);skull.add(nose);
  const mEar=mat(skinC.clone().lerp(hex('#c23a2c'),.42),.7),ears=[-1,1].map(s=>{const e=new T.Group();e.add(M(sph(),mSkin,null,[.10,.22,.19]),M(sph(),mEar,[.055*s,0,.04],[.06,.13,.11]));skull.add(e);return e});
  const eyes=[-1,1].map(s=>{const g=new T.Group(),p=new T.Group(),lid=M(new T.SphereGeometry(1.07,36,16,0,PI*2,0,PI/2),mSkin);skull.add(g);g.add(M(sph(1,36,28),mat('#fffdf6',.25)),p,lid);
    const ir=hex(typeof av.ec==='string'?av.ec:'#3a2a1e');if(ir.r+ir.g+ir.b>.25)p.add(M(sph(),mat(ir,.25),null,[.50,.415,.09]),M(sph(),mat('#120c0a',.2),[0,0,.025],[.33,.275,.09]));else p.add(M(sph(),mat('#120c0a',.2),null,[.46,.38,.10]));p.add(M(sph(1,4,4),mInk,null,[.01,.01,.01]),M(sph(1,14,10),new T.MeshBasicMaterial({color:0xffffff}),[.15,.14,.085],[.13,.11,.05]));return{s,g,p,lid,arc:put(tube(20,12),mInk),la:fem?[0,1].map(()=>put(tube(8,8),mInk)):[]}});
  const mBrow=mat(hairC.clone().lerp(hex(lum<.12?'#080403':'#2a1408'),.82),.75),brows=[-1,1].map(s=>({s,m:put(tube(18,14),mBrow)})),hat=it(eq.head)||(av.hair==='cap'?{k:'cap',c1:sh.c1,c2:sh.c2}:null),style=HAIR[av.hair]||HAIR.kurz,deckel=hat&&hat.k!=='band',
    frei=y=>!deckel||y<HUT,masse=(deckel&&style.mh)||style.m,mg2=masse?ball(56,48):null,tufts=(style.t||[]).filter(t=>!deckel||t[0][1]<HUT&&t[2][1]<.7||style.lo&&t[2][1]<0&&t[0][1]<.7).map(t=>({t,m:put(tube(20,16),mHair)})),balls=(style.c?curls():style.b||[]).filter(b=>frei(b[1])).map(b=>({b,m:put(sph(1,18,14),mHair)}));
  if(mg2)put(mg2,mHair);const gummi=style.r&&!deckel?put(new T.TorusGeometry(.17,.07,10,24),mat(sh.c3==='#ffffff'?'#d3262f':sh.c3||'#d3262f',.7)):null;if(gummi)gummi.rotation.x=PI/2-.2;
  /* Bart */
  const bart=av.beard||'ohne',mBart=mat(hairC.clone().multiplyScalar(.82),.75),voll=bart==='voll'?ball(72,56):null;if(voll)put(voll,mBart);
  const schn=['schnauz','voll','hufeisen'].includes(bart)?[-1,1].map(s=>({s,m:put(tube(18,14),mBart)})):[],kinn=bart==='kinn'?[-.13,.13,0].map(x=>({x,m:put(tube(14,14),mBart)})):[],huf=bart==='hufeisen'?[-1,1].map(s=>({s,m:put(tube(14,12),mBart)})):[];
  /* Brille */
  const br=av.glasses||(['brille','sonne','eckig'].includes(av.eyes)?av.eyes:'ohne'),mGl=mat(br==='sonne'?'#0c0d10':'#1a1c20',.25),glas=br==='ohne'?[]:[-1,1].map(s=>{const g=new T.Group(),eck=br==='eckig',t=M(new T.TorusGeometry(1,.15,12,eck?4:40),mGl);if(eck){t.rotation.z=PI/4;t.scale.setScalar(1.25)}g.add(t);
    if(br==='sonne')g.add(M(sph(),new T.MeshStandardMaterial({color:0x08090c,roughness:.08,metalness:.2}),null,[1,1,.35]));skull.add(g);return{s,g,arm:put(tube(6,8),mGl)}}),steg=glas.length?put(tube(8,8),mGl):null;
  /* Kopfbedeckung: Schale folgt der Kopfform, auch wenn das Gesicht sich streckt */
  const HC=hat?hex(hat.c1||'#c41a32'):null,mHat=hat?(hat.k==='crown'?gold(hat.c1):mat(HC,.85)):null,mH2=hat?mat(hat.k==='santa'?'#fbf6ea':hat.c2||HC.clone().multiplyScalar(.6),.9):null,hatG=hat&&['cap','beanie','santa'].includes(hat.k)?ball(64,48):null;if(hatG)put(hatG,mHat);
  const HT={};if(hat){const k=hat.k;if(k==='beanie'||k==='santa'||k==='band')HT.ring=put(tube(64,12),k==='band'?mHat:mH2);if(k==='beanie'||k==='santa')HT.bommel=put(sph(1,20,16),mH2);if(k==='santa')HT.zipfel=put(tube(24,24),mHat);
    if(k==='cap'){HT.schirm=put(new T.PlaneGeometry(1,1,28,12),mat(hat.c2||HC,.8,{side:T.DoubleSide}));HT.knopf=put(sph(1,14,10),mH2)}
    if(k==='phones'){HT.bogen=put(tube(40,12),mHat);HT.cups=[-1,1].map(s=>{const g=new T.Group();g.add(M(sph(),mHat,null,[.15,.30,.28]),M(sph(),mat('#d3262f',.5),[s*.10,0,0],[.08,.17,.16]));skull.add(g);return{s,g}})}
    if(k==='crown'){const g=HT.krone=new T.Group();skull.add(g);const c=M(new T.CylinderGeometry(.60,.52,.30,40,1,true),mHat);mHat.side=T.DoubleSide;g.add(c);for(let i=0;i<8;i++){const a=(i+.5)/8*PI*2,x=Math.sin(a)*.60,z=Math.cos(a)*.60,q=M(new T.ConeGeometry(.20,.40,4),mHat,[x,.32,z],[1,1,.35]);q.rotation.y=a;g.add(q,M(sph(1,12,10),mat(i%2?'#17885a':'#d3262f',.2),[x*1.02,.55,z*1.02],[.075,.075,.075]))}}}
  const dropG=new T.LatheGeometry([[0,-1],[.55,-.85],[.8,-.4],[.72,.05],[.42,.6],[.12,1.15],[0,1.35]].map(([a,b])=>new T.Vector2(a,b)),20),mDrop=mat('#8fd4ea',.12);
  const drops=[[1.22,.66,.40,.25,-.5],[1.42,.02,.35,.20,-.8],[-1.22,.74,.40,.23,.5],[-1.42,.10,.35,.18,.8]].map(a=>{const m=M(dropG,mDrop,a.slice(0,3));m.rotation.z=a[4];skull.add(m);return{m,a}});

  const colr=new T.Color(),blush=hex('#e8452f'),pale=skinC.clone().lerp(hex('#f3ead2'),.03+.97*hell*hell),bk=.12+.88*hell*hell,lidAt=o=>-1.25+(1-o)*2.1;
  rig.face=n=>{const f=typeof n==='string'?FACES[n]||FACES.grinsen:n,H=head(f,JW),at=(x,y,o)=>H(dir(x,y),o);rig.f=f;hd.position.y=1.22*TS+f.hy;
    fill(hg,d=>H(d));smooth(hg,72,56);const loch=d=>1-sst(.75,1.15,Math.hypot(d.x/(.56*f.mw+.09),(d.y+.30+.22*f.mo*(1-2*f.mt))/(.22*f.mo+.08))),bz=d=>sst(-.02+.16*sst(.45,.85,Math.abs(d.x)),-.20+.16*sst(.45,.85,Math.abs(d.x)),d.y)*sst(-.35,-.05,d.z);const c=hg.attributes.color,base=skinC.clone().lerp(pale,f.pale);
    hg.userData.dir.forEach((d,i)=>{colr.copy(base).lerp(blush,d.z>0?bk*.42*Math.min(1.3,f.ch)*gs((Math.abs(d.x)-.62)**2+(d.y+.13)**2,.21):0);if(bart==='stoppel')colr.lerp(mBrow.color,.62*bz(d)*(1-.6*loch(d)));c.setXYZ(i,colr.r,colr.g,colr.b)});c.needsUpdate=true;
    nose.material.color.copy(base).lerp(blush,bk*.34*(1-f.pale));mSkin.color.copy(base);
    // Haaransatz: Stirn frei, Koteletten, hinten tief
    const hl=d=>{const ax=Math.abs(d.x);return mix(mix(.74-.36*sst(.2,.8,ax),-.02,sst(.8,.9,ax)),-.55,sst(.1,-.3,d.z))};
    const hut=deckel?.05:9,dick=style.o??.075;
    if(mg2){const[y0,z0,rx,ry,rz,un,wt,kr]=masse;fill(mg2,d=>{const b=kr?1+.035*Math.sin(d.x*15)*Math.sin(d.y*14+d.z*11):1,y=d.y*ry*b+y0,q=y<0?1+wt*cl(-y/Math.max(.4,-un)):1,c=y<0&&un<-1?1+.35*(1-Math.sqrt(Math.max(.05,1-d.y*d.y))):1;const o=V(d.x*rx*b*q*c,Math.max(un+.06*d.x*d.x,y),d.z*rz*b+z0);if(deckel)o.y=Math.min(o.y,.18);o.y=o.y*f.hs+(f.hs-1)*.3;o.x*=1+.14*f.up;return o});smooth(mg2,56,48)}
    fill(hairG,d=>{const ax=Math.abs(d.x);let l=hl(d);if(style.lo&&ax>.55)l=mix(l,-.45,sst(.80,.93,ax));let o=dick;if(d.y>HUT-.12)o=Math.min(o,hut);return H(d,dick<-.5?-.2:-.05+(o+.05)*sst(l-.05,l+.09,d.y))});smooth(hairG,72,56);
    fill(mg,([u,v])=>H(dir(cl(u*.56,-.93,.93),cl(-.36+v*.44,-.97,.97)),.008));drawMouth(cx,512,f);mt.needsUpdate=true;
    nose.scale.set(...(fem?[.145,.13,.14]:[.185,.165,.18]));nose.position.copy(at(0,-.015)).add(V(0,0,.085));
    ears.forEach((e,i)=>{const s=i?1:-1,p=H(V(s*.985,-.02,-.14).normalize());e.position.set(p.x+.05*s,p.y,p.z);e.rotation.set(0,-s*.35,-s*.12)});
    eyes.forEach(e=>{const s=e.s,p=at(.285*s,.30),r=f.ew,shut=f.ez>.5;e.g.position.set(p.x,p.y+.1*(r-1),p.z-.075);e.g.scale.set(.215*r*EY,.265*r*EY,.17);e.g.rotation.y=s*.16;e.g.visible=!shut;e.arc.visible=shut;
      const q=V((f.gx-.10*s)*.62,f.gy*.62,1).normalize();e.p.position.copy(q).multiplyScalar(.985);e.p.rotation.set(-Math.asin(q.y),Math.atan2(q.x,q.z),0);e.p.scale.setScalar(f.pu*1.05);e.lid.rotation.x=lidAt(f.eo);
      e.la.forEach((m,i)=>{const a=(i?.95:.52),R0=shut?.17:.215*r*EY,x0=p.x+s*Math.sin(a)*R0*1.0,y0=(shut?p.y-.02:e.g.position.y)+Math.cos(a)*(shut?.10:.265*r*EY),A=V(x0,y0,p.z+(shut?.0:.02));bend(m.geometry,new T.CatmullRomCurve3([A,A.clone().add(V(s*.07,.05,.03)),A.clone().add(V(s*.13,.13,.03))]),0,1,t=>.030*(1-.75*t))});bend(e.arc.geometry,new T.CatmullRomCurve3([-1,-.5,0,.5,1].map(u=>at((.30+u*.185)*s,.24+.17*(1-u*u),.02))),0,1,t=>.052*round(t,.12))});
    brows.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([.10,.22,.36,.50].map((x,i)=>{const u=(i-1.5)/1.5,p=at(x*s,deckel?.53:.60,deckel?.05:.10);p.y+=f.bh*(deckel?.25:1)-f.ba*u*.16+.045*(1-u*u)+f.bs*(s>0?1:-.4);p.z+=f.bh*.18;return p})),0,1,t=>(fem?.058:.082)*round(t,.2)*(1-.25*t),.8));
    tufts.forEach(({t,m})=>{const zo=t[5],u=f.up,A=V(...t[0]),D=V(...t[3]),b=V(...t[1]).lerp(A.clone().lerp(D,.55),u),c=V(...t[2]).lerp(D,u);if(deckel&&style.lo){A.y=Math.min(A.y,.12);b.y=Math.min(b.y,.10)}for(const v of[A,b,c])v.y=v.y*f.hs+(f.hs-1)*.3;
      bend(m.geometry,new T.CatmullRomCurve3([A.clone().multiplyScalar(.62),A,b,c]),0,1,s=>zo?t[4]*(.42+.58*sst(.12,.55,s))*Math.pow(Math.max(0,1-Math.max(0,s-.6)/.4),.55):t[4]*(s<.35?.75+.25*sst(0,.35,s):Math.pow(Math.max(0,1-(s-.35)/.65),.5)))});
    const hoch=v=>{v.y=v.y*f.hs+(f.hs-1)*.3;return v};balls.forEach(({b,m})=>{m.position.copy(hoch(V(b[0],b[1],b[2]).multiplyScalar(1+.16*f.up)));m.scale.setScalar(b[3])});if(gummi)gummi.position.copy(hoch(V(...style.r)));
    // Bart: Mund bleibt frei, auch weit offen
    if(voll){fill(voll,d=>H(d,mix(-.06,.09+.16*sst(-.35,-1,d.y)+.025*Math.sin(d.x*19+d.z*9),bz(d)*(1-loch(d)))));smooth(voll,72,56)}
    const my=-.245+.05*f.mo*f.mt;schn.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([[.0,my+.02],[.20,my],[.40,my-.07],[.56,my+.06]].map(([x,y])=>at(x*s,y,.045))),0,1,t=>.115*round(t,.1)*(1-.80*sst(.35,1,t)),.7));
    huf.forEach(({s,m})=>bend(m.geometry,new T.CatmullRomCurve3([[.40,my-.03],[.50,-.42],[.44,-.72]].map(([x,y])=>at(x*s,y,.04))),0,1,t=>.10*round(t,.2),.7));
    kinn.forEach(({x,m})=>{const A=at(x*1.5,-.80,-.02),B=A.clone().add(V(x*.3,-.18,.10)),C=A.clone().add(V(-x*.6,x?-.36:-.50,.12));bend(m.geometry,new T.CatmullRomCurve3([A,B,C]),0,1,t=>.17*Math.pow(1-t*.97,.55))});
    // Brille sitzt auf der Nase und wächst mit den Augen
    if(glas.length){const q=glas.map(o=>{const e=eyes[o.s<0?0:1].g,z=e.position.z+.20,k=.225*Math.max(1,f.ew*EY*.95);o.g.position.set(e.position.x*1.10,e.position.y-.01,z);o.g.scale.set(k,k*(br==='eckig'?.86:1.04),k);o.g.rotation.y=o.s*.14;const p=ears[o.s<0?0:1].position;bend(o.arm.geometry,new T.LineCurve3(V(o.s*(Math.abs(o.g.position.x)+k*.95),o.g.position.y,z-.05),V(p.x,p.y+.16,p.z+.05)),0,1,()=>.032);return[o.g.position,k]});
      bend(steg.geometry,new T.CatmullRomCurve3([V(q[0][0].x+q[0][1]*.92,q[0][0].y+.05,q[0][0].z+.03),V(0,q[0][0].y+.08,q[0][0].z+.05),V(q[1][0].x-q[1][1]*.92,q[1][0].y+.05,q[1][0].z+.03)]),0,1,()=>.038)}
    // Kopfbedeckung
    if(hat){const kante=.50,rand=(y,o,neig=.20)=>new T.CatmullRomCurve3(Array.from({length:40},(_,i)=>{const a=i/40*PI*2,yy=y+neig*Math.cos(a),c=Math.sqrt(1-yy*yy);return H(V(Math.sin(a)*c,yy,Math.cos(a)*c),o)}),true),z=k=>H(V(0,1,0),k);
      if(hatG){const dk=hat.k==='cap'?.15:.17;fill(hatG,d=>{const l=kante-(hat.k==='cap'?.02:.10)+.20*d.z;return H(d,mix(-.08,dk+(hat.k==='beanie'?.06*sst(.6,1,d.y):0),sst(l-.03,l+.05,d.y)))});smooth(hatG,64,48)}
      if(HT.ring)bend(HT.ring.geometry,rand(hat.k==='band'?.60:kante-.05,hat.k==='band'?.09:.17),0,1,()=>hat.k==='band'?.085:.125,hat.k==='band'?.6:1);
      if(hat.k==='beanie'){HT.bommel.position.copy(z(.30)).add(V(0,.08,0));HT.bommel.scale.setScalar(.21)}
      if(hat.k==='santa'){const A=z(-.25),q=f.up;bend(HT.zipfel.geometry,new T.CatmullRomCurve3([A,A.clone().add(V(.10,.62,0)),A.clone().add(V(.55,.95+.3*q,.05)),A.clone().add(V(1.05-.6*q,.45+1.1*q,.12))]),0,1,t=>mix(.66,.10,Math.pow(t,.75)));HT.bommel.position.copy(A).add(V(1.10-.6*q,.36+1.2*q,.14));HT.bommel.scale.setScalar(.20)}
      if(HT.schirm){const p=HT.schirm.geometry.attributes.position,K=rand(kante-.01,.13);HT.schirm.geometry.userData.uv??=Array.from({length:p.count},(_,i)=>[p.getX(i)*2,.5-p.getY(i)]);HT.schirm.geometry.userData.uv.forEach(([u,v],i)=>{const a=((u*.17)%1+1)%1,b=K.getPoint(a),l=.80*Math.sqrt(Math.max(0,1-Math.abs(u)**2.6))*v;p.setXYZ(i,b.x*(1+.10*v),b.y+.03-.17*v-.10*u*u*v,b.z+l)});p.needsUpdate=true;HT.schirm.geometry.computeVertexNormals();HT.knopf.position.copy(z(.17));HT.knopf.scale.set(.09,.06,.09)}
      if(HT.bogen){bend(HT.bogen.geometry,new T.CatmullRomCurve3([-1,-.75,-.4,0,.4,.75,1].map(u=>H(V(Math.sin(u*PI/2),Math.cos(u*PI/2),0),.17))),0,1,()=>.085);HT.cups.forEach(({s,g})=>g.position.copy(H(V(s,0,0),.12)))}
      if(HT.krone)HT.krone.position.copy(z(0)).add(V(0,.08,0)),HT.krone.rotation.set(.06,0,-.10)}
    drops.forEach(({m,a})=>{m.visible=f.sw>.05;m.scale.setScalar(a[3]*f.sw)})};
  rig.blink=v=>eyes.forEach(e=>e.lid.rotation.x=lidAt(Math.min(rig.f.eo,1-v)));
  // avatar3d.js meldet hier Jubel (über 0) oder Ruhe (0)
  rig.open=v=>{const n=v>0?'jubel':'grinsen';if(rig.f!==FACES[n]&&!rig.own)rig.face(n)};rig.eyes=[];rig.brows=[];
  /* Schläuche nachziehen */
  const inv=new T.Matrix4(),at=o=>o.getWorldPosition(V()).applyMatrix4(inv);
  rig.sync=()=>{root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();const mid=spine.localToWorld(V(0,.98,0)).applyMatrix4(inv);
    for(const l of limbs){const S=at(rig['arm'+l.s]),E=at(rig['el'+l.s]),H=at(rig['hand'+l.s]),e2=E.clone().lerp(S.clone().lerp(H,.5),.18);
      const cA=new T.CatmullRomCurve3([S.clone().lerp(mid,.45),S,e2,H,H.clone().add(H.clone().sub(E).setLength(.06))],false,'centripetal');
      bend(l.sk,cA,.1,1,s=>.135-.012*Math.sin(s*PI)+.012*s);bend(l.sl,cA,0,.43,s=>mix(.255,.165,s));for(const[o,t,k]of[[l.cuff,.43,.150],[l.band,.70,.135]])if(o){o.position.copy(cA.getPoint(t));o.quaternion.setFromUnitVectors(V(0,0,1),cA.getTangent(t).normalize());o.scale.setScalar(k)}
      const A=at(rig['leg'+l.s]),K=at(rig['knee'+l.s]),F=at(rig['foot'+l.s]);
      bend(l.lg,new T.CatmullRomCurve3([A.clone().add(V(0,.18,0)),A,K,F.lerp(K,.12)],false,'centripetal'),0,1,s=>mix(.33,.225,sst(0,.75,s))*W)}};
  rig.shadow=ctx.shadow();rig.shadow.scale.set(1.25,1,1);root.add(rig.shadow);rig.headY=3.62+(rig.base-1.02)+(TS-1)*1.22;rig.face('grinsen');rig.sync();return rig}
window.A3D_H={build,FACES,blend,rund:true,ready:()=>true,failed:()=>false,preload(){}};
})();
