/* Bilder der runden Figur: Lichter und Tonwerte wie js/avatar3d.js */
const T=THREE,AV={g:'m',skin:'#efb488',hc:'#dda03c',hair:'kurz',beard:'ohne',glasses:'ohne',w:.6,h:.5,eye:.5,jaw:.5},EQ={shirt:'sh_red',pants:'pa_dark',shoes:'sx_white',flight:'fl_red'};
const S=new T.Scene();S.add(new T.HemisphereLight(0xfff1e0,0x2a2c36,.3));
for(const[c,i,p]of[[0xfff4e8,.95,[2.5,5,6]],[0xffe2c4,.8,[-4,4,-5]],[0xffd9b0,.5,[4,3,-4]],[0xffe2c4,.25,[-4,1.5,4]]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);S.add(l)}
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});if('outputColorSpace'in R)R.outputColorSpace=T.SRGBColorSpace;else R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;document.body.append(R.domElement);
{const pm=new T.PMREMGenerator(R),es=new T.Scene(),g=new T.SphereGeometry(10,32,16),c=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/10,k=y>0?.35+.5*y:.12+.2*(1+y);c.push(k*1.02,k,k*.96)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));es.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));S.environment=pm.fromScene(es,.03).texture}
const cam=new T.PerspectiveCamera(22,1,.1,100);let rig=null;
function fig(){if(!rig){rig=A3D.build(AV,EQ);S.add(rig.root);rig.own=true}return rig}
function reset(r){for(const k of['legL','legR','kneeL','kneeR','armL','armR','elL','elR','handL','handR','head','spine','hips','footL','footR'])r[k].rotation.set(0,0,0);r.root.rotation.set(0,0,0);r.root.scale.set(1,1,1);r.root.position.set(0,0,0);r.hips.position.set(0,r.base,0);r.spine.scale.set(1,1,1);r.shadow.visible=r.dart.visible=true}
const arm=(r,s,z,x=0,el=0,ez=0)=>{const g=s==='L'?1:-1;r['arm'+s].rotation.set(x,0,z*g);r['el'+s].rotation.set(-el,0,ez*g)};
/* Körperhaltung zu jeder Miene */
const HALT={grinsen(r){arm(r,'L',.55,0,.15,-.5);arm(r,'R',.75,-.35,1.0);r.gripR(.8);r.gripL(.4);r.head.rotation.set(-.02,-.1,.06)},
  jubel(r){arm(r,'L',2.2,0,0,.35);arm(r,'R',2.2,0,0,.35);r.gripL(1);r.gripR(1);r.head.rotation.x=-.12},
  zittern(r){arm(r,'L',.3,-.75,1.5,-.4);arm(r,'R',.3,-1.1,1.6,-.4);r.gripL(1);r.gripR(.8);r.head.rotation.set(.05,-.12,-.05);r.legL.rotation.z=-.16;r.legR.rotation.z=.16},
  entsetzt(r){arm(r,'L',1.25,-.35,0,1.35);arm(r,'R',1.25,-.35,0,1.35);r.gripL(0);r.gripR(0)}};
function shot(o){R.setPixelRatio(1);R.setSize(o.w,o.h,false);cam.fov=o.fov;cam.aspect=o.w/o.h;cam.position.set(0,o.y,15);cam.lookAt(0,o.y,0);cam.updateProjectionMatrix();R.render(S,cam);return R.domElement.toDataURL('image/png')}
function miene(n,o){const r=fig();reset(r);HALT[n](r);r.face(o.bust?{...A3D_H.FACES[n],up:Math.min(.7,A3D_H.FACES[n].up)}:n);r.dart.visible=!o.bust&&(n==='grinsen'||n==='zittern');if(o.bust){r.shadow.visible=false;for(const s of['L','R'])arm(r,s,.1)}r.sync();return shot(o)}

/* Jubel "Rakete": tief ducken, hochschießen, oben kurz einfrieren, platt landen, zurückfedern. p läuft von 0 bis 1 */
const L=(a,b,t)=>a+(b-a)*t,E=(a,b,p)=>{const t=Math.min(1,Math.max(0,(p-a)/(b-a)));return t*t*(3-2*t)};
function rakete(p,o){const r=fig(),F=A3D_H.FACES;reset(r);r.dart.visible=false;r.gripL(L(.9,0,E(.24,.34,p)*(1-E(.6,.7,p))));r.gripR(L(.9,0,E(.24,.34,p)*(1-E(.6,.7,p))));
  const duck=E(0,.14,p)*(1-E(.2,.26,p)),auf=E(.21,.34,p),ab=E(.52,.62,p),luft=auf*(1-ab),platt=E(.61,.65,p)*(1-E(.68,.76,p)),nach=p>.74?Math.sin((p-.74)*48)*Math.exp(-(p-.74)*16):0,streck=E(.2,.25,p)*(1-E(.31,.38,p)),zit=duck>.9?Math.sin(p*400)*.03:0;
  const sy=1-.30*duck+.28*streck-.42*platt+.16*nach;r.root.scale.set(1/Math.sqrt(sy),sy,1/Math.sqrt(sy));r.root.position.set(zit,luft*1.75+(luft>.9?Math.sin((p-.34)*18)*.07:0),0);
  const x=E(.30,.38,p)*(1-E(.55,.62,p));for(const s of['L','R']){const g=s==='L'?1:-1;arm(r,s,L(L(.5,.85,duck),L(2.75,2.15,x),auf*(1-ab*.35))-platt*.7-E(.72,.9,p)*1.2,.7*duck,.4*(1-luft),.2*x);r['leg'+s].rotation.set(0,0,g*(.95*x+.35*platt));r['knee'+s].rotation.z=-g*.55*x}
  r.root.rotation.z=x*Math.sin((p-.34)*14)*.10;r.head.rotation.x=.18*duck-.16*luft;r.shadow.visible=true;r.shadow.position.y=.01-r.root.position.y/sy;r.shadow.scale.set(1.25-.5*luft,1,1-.4*luft);
  const hoch={...F.jubel,up:.95},auaf={...F.jubel,ez:1,mo:.35,jaw:0,hs:.94,up:-.25,tz:2,mt:.5,ms:.1},duckf={...F.grinsen,ez:1,mo:.26,ms:.12,tz:2,mt:.5,hs:.95,ba:-.5,bh:-.05};
  let f=blend3(F.grinsen,duckf,duck);f=p>.2?A3D_H.blend(f,hoch,E(.2,.27,p)):f;if(p>.6)f=A3D_H.blend(hoch,auaf,E(.61,.64,p));if(p>.7)f=A3D_H.blend(auaf,F.grinsen,E(.7,.8,p));r.face(f);r.sync();return shot(o)}
const blend3=(a,b,t)=>A3D_H.blend(a,b,t);

/* Mehrere Figuren nebeneinander im Jubel, dazu die Nachrechnung: kleinster Abstand der Hände zu Kopf, Bart, Mütze und Bauch */
let gruppe=[];function aufstellen(L){gruppe.forEach(r=>S.remove(r.root));if(rig){S.remove(rig.root);rig=null}gruppe=L.map(([av,eq,x])=>{const r=A3D.build(av,eq);r.dart.visible=false;r.root.position.x=x;S.add(r.root);return r})}
function abstand(r){r.root.updateMatrixWorld(true);const v=new T.Vector3(),o=new T.Vector3(),pkt=[];for(const s of['L','R'])r['hand'+s].traverse(m=>{if(!m.geometry||r.dart===m||r.dart.children.some(c=>c===m||c.children.includes(m)))return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=9)pkt.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld))});
  const f=(grp,filt)=>{let min=9;grp.getWorldPosition(o);grp.children.forEach(m=>{if(!m.geometry||!filt(m))return;const p=m.geometry.attributes.position,Q=[];for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).sub(o);const l=v.length();if(l>.01)Q.push([v.x/l,v.y/l,v.z/l,l])}
    for(const w of pkt){v.copy(w).sub(o);const l=v.length();let b=-2,R=0;for(const q of Q){const c=(q[0]*v.x+q[1]*v.y+q[2]*v.z)/l;if(c>b){b=c;R=q[3]}}if(b>.97)min=Math.min(min,l-R)}});return min};
  return[f(r.teile.kopf,m=>m.geometry.userData.dir&&m.visible&&m.geometry.attributes.position.count>2500),f(r.teile.rumpf,()=>true)]}
function jubelbild(id,t,o){gruppe.forEach(r=>A3D_H.spiel(r,id,t));gruppe.forEach(r=>r.sync());const d=o.mess?gruppe.map(abstand):null;return{u:o.bild===false?null:shot(o),d,fuss:gruppe.map(r=>{const p=r.footL.getWorldPosition(new T.Vector3());return[p.x-r.root.position.x,p.y]})}}
