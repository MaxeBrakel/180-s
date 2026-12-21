/* 180's – realistische Figuren (gemeinfreie MakeHuman-Daten, CC0; gebaut mit tools/build_avatars.py).
   Liefert A3D_H.build(av,eq) -> Rig mit denselben Gelenken wie die alte Figur (armL, elL, legL, head, …),
   die per sync() auf das echte Skelett übertragen werden. Lädt Daten im Hintergrund nach. */
(function(){
if(!window.THREE)return;
const T=THREE,BASE=window.A3D_BASE||'avatar/';
const S=.285; // Modell-Einheiten -> Szenen-Einheiten
const cache={},tex={},wait={};let readyN=0;
const hex=c=>new T.Color(c);
const srgb=t=>{if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding;if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t};

/* ---------- Laden ---------- */
function getBin(name){if(cache[name])return cache[name];if(wait[name])return null;
  wait[name]=fetch(BASE+name).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>{cache[name]=parse(b);readyN++;fire()}).catch(e=>{console.warn('Figur',name,e);wait[name]='err'});return null}
function getTex(name,o={}){if(tex[name])return tex[name];const t=new T.TextureLoader().load(BASE+'tex/'+name,()=>{t.userData.ok=1;fire()},undefined,()=>{t.userData.ok=1});srgb(t);t.anisotropy=4;if(o.rep){t.wrapS=t.wrapT=T.RepeatWrapping}tex[name]=t;return t}
let fireT=0;function fire(){clearTimeout(fireT);fireT=setTimeout(()=>window.dispatchEvent(new Event('a3d-ready')),60)}
function parse(buf){const dv=new DataView(buf);const n=dv.getUint32(4,true);const h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n)));const base=8+n;
  const A=([o,len,dt])=>{const C={float32:Float32Array,uint16:Uint16Array,uint32:Uint32Array,uint8:Uint8Array,int16:Int16Array}[dt];return new C(buf,base+o,len)};
  h.meshes.forEach(m=>{for(const k of['pos','uv','idx','si','sw','col'])if(m[k])m[k]=A(m[k]);if(m.morph)for(const k in m.morph){m.morph[k].i=A(m.morph[k].i);m.morph[k].d=A(m.morph[k].d)}});return h}

/* ---------- Geometrie ---------- */
const MORPHS=['slim','heavy','muscle','wide','narrow','eyeBig','eyeSmall','smile','open','blink','browUp','sad'];
function geom(m){const g=new T.BufferGeometry(),n=m.pos.length/3;
  g.setAttribute('position',new T.BufferAttribute(m.pos,3));
  const uv=new Float32Array(m.uv.length);for(let i=0;i<uv.length;i++)uv[i]=m.uv[i]/65535;g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(m.idx,1));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(Uint16Array.from(m.si),4));
  // Gewichte je Ecke exakt auf Summe 1 bringen (Rundung auf 0–255 würde Gesichtsdetails verschieben)
  const sw=new Float32Array(m.sw.length);for(let i=0;i<sw.length;i+=4){const a=m.sw[i]+m.sw[i+1]+m.sw[i+2]+m.sw[i+3]||1;for(let k=0;k<4;k++)sw[i+k]=m.sw[i+k]/a}g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));
  if(m.col){const k=m.col.length/3,c=new Float32Array(k*4);for(let i=0;i<k;i++){c[i*4]=c[i*4+1]=c[i*4+2]=1;c[i*4+3]=m.col[i*3]/255}g.setAttribute('color',new T.BufferAttribute(c,4))}
  g.morphAttributes.position=[];g.morphTargetsRelative=true;const dict={};
  if(m.morph)MORPHS.forEach(k=>{const mo=m.morph[k];if(!mo)return;const d=new Float32Array(n*3);for(let j=0;j<mo.i.length;j++){const v=mo.i[j]*3;d[v]=mo.d[j*3]*mo.s;d[v+1]=mo.d[j*3+1]*mo.s;d[v+2]=mo.d[j*3+2]*mo.s}dict[k]=g.morphAttributes.position.length;g.morphAttributes.position.push(new T.BufferAttribute(d,3))});
  if(!g.morphAttributes.position.length)delete g.morphAttributes.position;g.computeVertexNormals();weld(g);g.userData.dict=dict;return g}
// Nähte glätten: Normalen gleicher Positionen mitteln
function weld(g){const p=g.attributes.position,nr=g.attributes.normal,map=new Map();
  for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*1e3)+'|'+Math.round(p.getY(i)*1e3)+'|'+Math.round(p.getZ(i)*1e3);let a=map.get(k);if(!a){a=[];map.set(k,a)}a.push(i)}
  // Nur Ecken derselben Fläche mitteln (UV-Nähte). Ober-/Unterlippe oder Nasenflügel liegen zwar am selben Ort, zeigen aber in andere Richtungen
  const o=nr.array.slice();
  for(const a of map.values()){if(a.length<2)continue;for(const i of a){let x=0,y=0,z=0;for(const j of a){const d=o[i*3]*o[j*3]+o[i*3+1]*o[j*3+1]+o[i*3+2]*o[j*3+2];if(d>.35){x+=o[j*3];y+=o[j*3+1];z+=o[j*3+2]}}const l=Math.hypot(x,y,z)||1;nr.setXYZ(i,x/l,y/l,z/l)}}}
const gcache=new Map();
function geo(file,m){const k=file+'/'+m.name;if(!gcache.has(k))gcache.set(k,geom(m));return gcache.get(k)}

/* ---------- Bart ---------- */
const btex={};
function beardTex(kind){if(btex[kind])return btex[kind];const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let sd=kind==='stoppel'?5:9;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  if(kind==='stoppel'){for(let i=0;i<9000;i++){x.fillStyle=`rgba(255,255,255,${.35+r()*.6})`;x.fillRect(r()*S,r()*S,1.2,1.2+r()*1.5)}}
  else{x.lineCap='round';for(let i=0;i<5200;i++){const a=r()*S,b=r()*S,l=4+r()*9,an=Math.PI/2+(r()-.5)*1.4;x.strokeStyle=`rgba(255,255,255,${.5+r()*.5})`;x.lineWidth=.8+r()*1.4;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(an)*l*.5+(r()-.5)*3,b+Math.sin(an)*l*.5,a+Math.cos(an)*l,b+Math.sin(an)*l);x.stroke()}
    x.globalCompositeOperation='destination-over';x.fillStyle='rgba(255,255,255,.55)';x.fillRect(0,0,S,S)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='stoppel'?22:14,kind==='stoppel'?22:14);t.anisotropy=4;srgb(t);return btex[kind]=t}
function beardMat(kind,hair){const st=kind==='stoppel';if(st)return new T.MeshBasicMaterial({map:beardTex('stoppel'),color:hair.clone().multiplyScalar(.25),vertexColors:true,transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});return new T.MeshStandardMaterial({map:beardTex(st?'stoppel':'voll'),color:hair.clone().multiplyScalar(st?.42:1.05),vertexColors:true,transparent:true,alphaTest:st?.08:.28,depthWrite:!st,opacity:st?.7:1,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2})}

/* ---------- Farben und Stoffe ---------- */
const SKINS={caucasian:'#daa07e',asian:'#bb896c',african:'#38271e'};
const lum=c=>{const k=hex(c);return .2126*k.r+.7152*k.g+.0722*k.b};
// Haut mit Lippenfarbe und (bei Frauen) einem Hauch Wangenröte – einmal je Hauttyp zusammengesetzt
const ftex={};
function faceTex(name,G,kind,hcol){const key=name+'|'+(hcol||'');if(ftex[key])return ftex[key];
  const c=document.createElement('canvas'),t=new T.Texture(c);srgb(t);t.anisotropy=4;ftex[key]=t;
  const ld=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=BASE+'tex/'+src});
  Promise.all([ld(name),ld('lips_'+G+'.webp'),ld('cheek_'+G+'.webp'),hcol?ld('scalp_'+G+'.webp'):null]).then(([sk,lp,ch,sc])=>{
    c.width=sk.naturalWidth;c.height=sk.naturalHeight;const x=c.getContext('2d');x.drawImage(sk,0,0);
    const tint=(m,col,a)=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const y=o.getContext('2d');y.drawImage(m,0,0,o.width,o.height);y.globalCompositeOperation='source-in';y.fillStyle=col;y.fillRect(0,0,o.width,o.height);
      x.save();x.globalAlpha=a;x.globalCompositeOperation='multiply';x.drawImage(o,0,0);x.restore()};
    const dark=kind==='african';
    tint(lp,dark?'#a0525a':'#c7606a',G==='f'?(dark?.45:.55):(dark?.25:.32));
    if(G==='f')tint(ch,'#e88a80',dark?.12:.2);
    // Haaransatz: Kopfhaut in Haarfarbe, weich auslaufend – kein harter Rand mehr zwischen Haar und Stirn
    if(sc)tint(sc,hcol,.85);
    t.needsUpdate=true;t.userData.ok=1;fire()}).catch(()=>{const f=getTex(name);t.image=f.image;t.userData.ok=1;t.needsUpdate=true;fire()});
  return t}
function skinPick(c){const L=lum(c);const t=L>.32?'caucasian':L>.12?'asian':'african';return t}
const EYES={'#3a2a1e':'darkbrown','#6b4a2a':'brown','#2f6b3a':'green','#3a7bd5':'blue','#5f8fa8':'bluegreen','#7a7f87':'grey','#1e1e1e':'blackbrown','#9b5de5':'lightblue'};
function eyeTex(c){c=(c||'#3a2a1e').toLowerCase();if(EYES[c])return EYES[c];const a=hex(c);let best='brown',bd=9;for(const[k,v]of Object.entries(EYES)){const b=hex(k),d=(a.r-b.r)**2+(a.g-b.g)**2+(a.b-b.b)**2;if(d<bd){bd=d;best=v}}return best}
const phys=o=>T.MeshPhysicalMaterial?new T.MeshPhysicalMaterial(o):new T.MeshStandardMaterial(o);
function mats(av,eq,G,sh,shirtTex){
  const skin=av.skin||'#e2a97f',kind=skinPick(skin),base=hex(SKINS[kind]),want=hex(skin);
  const cl=v=>Math.max(.3,Math.min(1.1,v));const tint=new T.Color(cl(want.r/base.r),cl(want.g/base.g),cl(want.b/base.b));
  const sk=phys({map:faceTex(`skin_young_${kind}_${G==='f'?'female':'male'}.jpg`,G,kind,av.hair==='glatze'?null:'#'+hex(av.hc||'#1d1a17').getHexString()),color:tint,roughness:.6,metalness:0,sheen:.15,sheenRoughness:.8,sheenColor:hex('#c0504a'),clearcoat:0});
  const hair=hex(av.hc||'#1d1a17');
  return{
    body:sk,
    eyes:phys({map:getTex('eye_'+eyeTex(av.ec)+'.jpg'),roughness:.08,clearcoat:1,clearcoatRoughness:.03}),
    brows:new T.MeshStandardMaterial({map:getTex(G==='f'?'brow6.webp':'brow1.webp'),color:hair.clone().multiplyScalar(1.15),transparent:true,alphaTest:.25,depthWrite:false,side:T.DoubleSide,roughness:.8}),
    lashes:new T.MeshStandardMaterial({map:getTex('lash.webp'),color:0x222222,transparent:true,alphaTest:.2,depthWrite:false,side:T.DoubleSide,roughness:.8}),
    teeth:new T.MeshStandardMaterial({map:getTex('teeth.jpg'),roughness:.4}),
    cornea:phys({color:0xffffff,roughness:0,metalness:0,transparent:true,opacity:.12,clearcoat:1,clearcoatRoughness:0,depthWrite:false}),
    shirt:new T.MeshStandardMaterial({map:shirtTex,roughness:.78,side:T.DoubleSide}),
    pants:new T.MeshStandardMaterial({map:getTex('jeans.jpg'),color:hex(eq._pants||'#2f3a4c').multiplyScalar(1.35),roughness:.88,side:T.DoubleSide}),
    shoes:new T.MeshStandardMaterial({map:getTex('shoes.jpg'),color:hex(eq._shoes||'#ffffff'),roughness:.55}),
    hair:(()=>{const hc=hair.clone().multiplyScalar(1.1),L=hc.r*.3+hc.g*.59+hc.b*.11;if(L<.06)hc.lerp(new T.Color(0x2b2420),.3);
      // Seidiger Glanz, damit dunkles Haar Strähnen zeigt statt wie ein Helm zu wirken
      return new T.MeshPhysicalMaterial({color:hc,roughness:.5,metalness:0,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true,sheen:.55,sheenRoughness:.45,sheenColor:hc.clone().lerp(new T.Color(0xffffff),.12)})})()
  };
}

/* ---------- Rig ---------- */
const KEYS=['root','hips','spine','head','armL','armR','elL','elR','handL','handR','legL','legR','kneeL','kneeR'];
function build(av,eq,ctx){
  av=av||{};eq=eq||{};const G=av.g==='f'?'f':'m';
  const H=getBin(G+'.bin');const hairId=ctx.hairOf(av.hair,G);const HB=hairId?getBin('hair_'+hairId+'_'+G+'.bin'):null;
  if(!H)return null;const hairWait=hairId&&!HB;
  const root=new T.Group(),model=new T.Group();root.add(model);
  const hs=.92+(av.h??.5)*.16;model.scale.setScalar(S*hs);
  // Knochen
  const bones=H.bones.map(b=>{const o=new T.Bone();o.name=b.n;return o});
  H.bones.forEach((b,i)=>{const o=bones[i];if(b.p>=0){const p=H.bones[b.p].h;o.position.set(b.h[0]-p[0],b.h[1]-p[1],b.h[2]-p[2]);bones[b.p].add(o)}else{o.position.set(b.h[0],b.h[1],b.h[2])}});
  const rootB=bones.find((b,i)=>H.bones[i].p<0);
  const feet=Math.min(...H.meshes.find(m=>m.name==='body').pos.filter((v,i)=>i%3===1));
  model.position.y=-feet*S*hs;model.add(rootB);model.updateMatrixWorld(true);
  const skel=new T.Skeleton(bones);
  const sh=ctx.shirt,M=mats(av,{...eq,_pants:ctx.pants,_shoes:ctx.shoes},G,sh,ctx.shirtTex);
  const meshes=[];
  const add=(file,m,mat)=>{const g=geo(file,m);const o=new T.SkinnedMesh(g,mat);o.frustumCulled=false;model.add(o);o.updateMatrixWorld(true);o.bind(skel,o.matrixWorld);if(g.morphAttributes.position){o.morphTargetDictionary=g.userData.dict;o.morphTargetInfluences=new Array(g.morphAttributes.position.length).fill(0)}meshes.push(o);return o};
  for(const m of H.meshes){if(M[m.name])add(G+'.bin',m,M[m.name])}
  {const bk=av.beard&&av.beard!=='ohne'?av.beard:null,bm=bk&&H.meshes.find(m=>m.name==='beard_'+bk);if(bm)add(G+'.bin',bm,beardMat(bk,hex(av.hc||'#1d1a17')))}
  if(HB){const hm=HB.meshes[0];M.hair.map=getTex(hm.tex+'.webp');add('hair_'+hairId+'_'+G,hm,M.hair)}
  const B=n=>bones[H.bones.findIndex(b=>b.n===n)];
  const rest=new Map();bones.forEach(b=>rest.set(b,{p:b.position.clone(),q:b.quaternion.clone()}));
  // Statur und Gesicht
  const w=av.w??.5,jaw=av.jaw??.5,es=av.eye??.5;
  const fem=G==='f';
  // Frauen: weichere Züge (schmaleres Kinn, etwas größere Augen); alle: leichtes Grundlächeln
  const shape={slim:Math.max(0,.5-w)*2,heavy:Math.max(0,w-.5)*1.6,muscle:Math.max(0,w-.5)*(fem?.3:.6),wide:Math.max(0,jaw-.5)*2*(fem?.7:1),narrow:Math.max(0,.5-jaw)*2+(fem?.4:0),eyeBig:Math.max(0,es-.5)*1.6+(fem?.22:0),eyeSmall:Math.max(0,.5-es)*1.4,smile:fem?.16:.1,open:0};
  const setM=(k,v)=>{for(const o of meshes){if(!o.morphTargetDictionary)continue;const i=o.morphTargetDictionary[k];if(i!=null)o.morphTargetInfluences[i]=v}};
  for(const k in shape)setM(k,shape[k]);
  // Proxy-Gelenke für die Posen
  const rig={root,human:true,bones:B};KEYS.forEach(k=>{if(k!=='root')rig[k]=new T.Object3D()});
  rig.base=0;rig.hips.position.y=0;
  const wpos=n=>{const v=new T.Vector3();B(n).getWorldPosition(v);return v};
  model.updateMatrixWorld(true);
  rig.headY=wpos('head').y+(wpos('head').y-wpos('neck01').y)*.6;
  // Arm-Korrektur: Ruhehaltung (A-Pose) -> hängende Arme
  const down=new T.Vector3(0,-1,0),corr={};
  for(const s of['L','R']){const a0=wpos('lowerarm01.'+s).sub(wpos('upperarm01.'+s)).normalize(),Qa=new T.Quaternion().setFromUnitVectors(a0,down);
    const f0=wpos('wrist.'+s).sub(wpos('lowerarm01.'+s)).normalize().applyQuaternion(Qa),Qb=new T.Quaternion().setFromUnitVectors(f0,down);
    corr[s]={Qa,Qb,Qai:Qa.clone().invert()}}
  // Finger: rechte Hand hält den Pfeil, linke locker
  const curl=(s,amt)=>{const side=wpos('finger2-1.'+s).sub(wpos('finger5-1.'+s)).normalize();
    for(let f=1;f<=5;f++){for(let j=1;j<=3;j++){const n=`finger${f}-${j}.${s}`,b=B(n);if(!b)continue;const nx=B(`finger${f}-${Math.min(3,j+1)}.${s}`)||b;
      const d=(j<3?wpos(`finger${f}-${j+1}.${s}`):wpos(n).add(wpos(n).sub(wpos(`finger${f}-${j-1}.${s}`)))).sub(wpos(n)).normalize();
      const ax=new T.Vector3().crossVectors(d,side).normalize().multiplyScalar(s==='L'?1:1);const a=f===1?amt*.35:amt*(j===1?.8:1);b.userData.curl=new T.Quaternion().setFromAxisAngle(ax,-a)}}};
  curl('R',1.05);curl('L',.28);
  // Pfeil zwischen Daumen und Zeigefinger
  {const hand=B('wrist.R'),dart=ctx.dart(),p=wpos('finger1-3.R').add(wpos('finger2-2.R')).multiplyScalar(.5);
   dart.position.copy(hand.worldToLocal(p));dart.rotation.set(-Math.PI/2,0,0);dart.scale.setScalar(2.2);hand.add(dart);rig.dart=dart}
  // Kopfschmuck, Brille: am Kopfknochen
  {const hb=B('head');rig.headBone=hb;const L=v=>hb.worldToLocal(v);
   const kit=ctx.headKit({eyeL:L(wpos('eye.L')),eyeR:L(wpos('eye.R')),G});
   if(kit)hb.add(kit)}
  // Extras: Kette, Medaille, Schweißbänder
  if(ctx.acc){const a=ctx.acc,gold=new T.MeshStandardMaterial({color:hex(a.c1||'#f5b93d'),roughness:.22,metalness:.95});
    const nb=B('neck01'),nw=wpos('neck01'),loc=v=>nb.worldToLocal(v),u=1/(S*hs);
    if(a.k==='chain'||a.k==='medal'){const ring=new T.Mesh(new T.TorusGeometry(.78,a.k==='chain'?.045:.03,8,40),a.k==='chain'?gold:new T.MeshStandardMaterial({color:0xc41a32,roughness:.7}));
      ring.position.copy(loc(nw.clone().add(new T.Vector3(0,-.32/u,.32/u))));ring.rotation.x=Math.PI/2.6;ring.scale.set(1,1.25,1);nb.add(ring)}
    if(a.k==='medal'){const d=new T.Mesh(new T.CylinderGeometry(.32,.32,.07,28),gold);d.position.copy(loc(nw.clone().add(new T.Vector3(0,-1.35/u,1.42/u))));d.rotation.x=Math.PI/2-.2;nb.add(d)}
    if(a.k==='wrist')for(const s of['L','R']){const wb=B('lowerarm02.'+s)||B('lowerarm01.'+s),wr=B('wrist.'+s),dir=wpos('wrist.'+s).sub(wpos('lowerarm01.'+s)).normalize();
      const band=new T.Mesh(new T.TorusGeometry(.36,.11,10,24),new T.MeshStandardMaterial({color:hex(a.c1||'#fff'),roughness:.95}));band.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);
      band.position.copy(wb.worldToLocal(wpos('wrist.'+s).addScaledVector(dir,-.35/u)));wb.add(band)}}
  // Schatten
  rig.shadow=ctx.shadow();root.add(rig.shadow);
  // Übertragung der Posen auf das Skelett
  const q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler();
  const set=(n,Qm)=>{const b=B(n);if(!b)return;b.quaternion.copy(rest.get(b).q).multiply(Qm)};
  const fromE=o=>q.setFromEuler(o.rotation).clone();
  rig.sync=()=>{
    const rb=rootB;rb.position.copy(rest.get(rb).p);rb.position.y+=rig.hips.position.y/(S*hs);rb.quaternion.setFromEuler(rig.hips.rotation);
    // Wirbelsäule und Kopf verteilt
    const sp=fromE(rig.spine);const half=new T.Quaternion().slerp(sp,.5);set('spine03',half);set('spine02',half);
    for(const n of['spine03'])B(n).scale.copy(rig.spine.scale);
    const hq=fromE(rig.head);set('neck01',new T.Quaternion().slerp(hq,.4));set('head',new T.Quaternion().slerp(hq,.6));
    for(const s of['L','R']){const c=corr[s];
      const P=fromE(rig['arm'+s]);
      // Schulter hebt mit (je höher der Arm, desto mehr) – so wandert der Ärmel mit dem Arm
      const el=(new T.Vector3(0,-1,0).applyQuaternion(P).y+1)/2,Ps=new T.Quaternion().slerp(P,.15+.3*el);
      if(B('shoulder01.'+s)){set('shoulder01.'+s,Ps);set('upperarm01.'+s,Ps.clone().invert().multiply(P).multiply(c.Qa))}else set('upperarm01.'+s,P.clone().multiply(c.Qa));
      const Rpe=fromE(rig['el'+s]);const Re=c.Qai.clone().multiply(Rpe).multiply(c.Qb).multiply(c.Qa);set('lowerarm01.'+s,Re);
      set('upperleg01.'+s,fromE(rig['leg'+s]));set('lowerleg01.'+s,fromE(rig['knee'+s]));
      for(let f=1;f<=5;f++)for(let j=1;j<=3;j++){const b=B(`finger${f}-${j}.${s}`);if(b&&b.userData.curl)b.quaternion.copy(rest.get(b).q).multiply(b.userData.curl)}}
  };
  const teeth=meshes.find(o=>o.material===M.teeth);if(teeth)teeth.visible=false;
  rig.blink=v=>setM('blink',v);rig.open=v=>{setM('open',Math.max(shape.open,v*.8));setM('smile',v>0?.7:shape.smile);if(teeth)teeth.visible=v>.05};rig.expr=(k,v)=>setM(k,v);
  rig.eyes=[];rig.brows=[];
  rig.sync();
  // Noch ladende Texturen: als 'pending' markieren, damit kein schwarzes Bild zwischengespeichert wird
  let texWait=false;root.traverse(o=>{const m=o.material;if(m&&m.map&&m.map.userData&&m.map.userData.ok===undefined&&!m.map.isCanvasTexture)texWait=true});
  if(hairWait||texWait)rig.pending=true;return rig;
}
const hairBin=(id,G)=>getBin('hair_'+id+'_'+G+'.bin');
window.A3D_H={build,S,preload(av){const G=av&&av.g==='f'?'f':'m';getBin(G+'.bin')},ready:()=>readyN>0,failed:()=>Object.values(wait).includes('err')};
})();
