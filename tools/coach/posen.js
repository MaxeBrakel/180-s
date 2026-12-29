// Neue Haltungen für den Entwurf. Alle Bilder: gleiche Kamera, quadratisch, ungeschnitten
(function(){const T=THREE,{V,cl}=A3D_H.werk,PI=Math.PI,F=A3D_H.FACES,e=x=>{x=cl(x);return x*x*(3-2*x)},L=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
F.autsch={...F.zittern,mw:.74,mo:.72,ms:-.10,sq:.05,eo:1,ew:1.12,pu:.62,gx:.15,gy:.05,ba:.50,bh:.10,hs:.95,hy:-.10,sw:0,pale:0,ch:1.2};
F.freu={...F.jubel};
F.red0={...F.grinsen};F.red1={...F.grinsen,mw:.42,mo:.42,ms:.24};F.red2={...F.grinsen,mw:.40,mo:.72,ms:.18,jaw:.14};
const LO={e:[.20,-.52,-.05],h:[.25,-.95,.17]},ZG={e:[.78,-.08,.34],h:[1.44,.10,.58]},FA={e:[.62,-.18,.26],h:[.62,.62,.52]},FH={e:[.60,.42,.10],h:[.60,1.22,.22]},BR={e:[.44,-.46,.06],h:[.02,-.52,.74]},BH={e:[.66,.30,.10],h:[.60,1.10,.30]},ZO={e:[.62,.34,.18],h:[.98,1.20,.34]},ZH={e:[.70,.22,.24],h:[1.16,.86,.44]};
const mix=(a,b,u)=>({e:L(a.e,b.e,u),h:L(a.h,b.h,u),d:0});
window.stell=(r,o)=>{r.own=true;r.fuss=true;r.breit=o.breit||1.12;r.tritt=o.tritt||null;r.hips.position.set(o.x||0,r.base-.02-(o.tief||0),0);r.hips.rotation.set(0,0,o.hz||0);r.spine.rotation.set(o.sp||0,o.sw||0,-(o.hz||0)*1.1);const q=o.quetsch||0;r.spine.scale.set(1+q*.5,1-q,1+q*.5);
 r.head.rotation.set(...(o.kopf||[0,0,0]));const br=o.brett!==false;r.arm.L={d:0,...(o.L||LO)};r.arm.R={...(o.R||BR),d:o.R?0:40};
 const f=r.handL.children;r._f??=[f[1].position.clone(),f[1].rotation.clone()];f[1].scale.set(1,1,1);f[1].position.copy(r._f[0]);f[1].rotation.copy(r._f[1]);
 r.gripL(o.gl??.3);r.gripR(o.gr??.75);if(o.finger){r.gripL(.95);f[1].rotation.set(0,0,-.05);f[1].position.y=-.26;f[1].scale.set(.95,1.75,.95)}
 r.kb.visible=br;r.uhr.visible=true;r.mien(o.m||'grinsen');r.sync();r.sync();r.root.rotation.y=o.dreh||0;r.root.position.y=o.hoch||0;r.root.updateMatrixWorld(true);
 if(br){const p=r.handR.getWorldPosition(V());r.root.worldToLocal(p);r.kb.position.set(p.x-.10,p.y+.30,p.z+.16);r.kb.rotation.set(-.30,-.25,.12)}};
const P={
 steh:()=>({x:.03,hz:.04,sw:.12,kopf:[0,.10,.04],m:'grinsen'}),
 schau:()=>({x:.03,hz:.04,sw:.25,kopf:[-.05,.55,0],m:'lausch'}),
 zeig:()=>({L:ZG,finger:1,hz:.05,x:-.04,sw:.06,kopf:[-.04,.12,.07]}),
 zeigh:()=>({L:ZH,finger:1,hz:.05,x:-.04,sw:.06,kopf:[-.08,.16,.07]}),
 zeigo:()=>({L:ZO,finger:1,hz:.05,x:-.04,sw:.06,kopf:[-.16,.20,.07]}),
 hebto:k=>({L:mix(LO,ZO,e(k)),finger:k>.3,hz:.05,x:-.04,sw:.12-.06*e(k),kopf:[-.16*e(k),.10+.10*k,.05]}),
 hebt:k=>({L:mix(LO,ZG,e(k)),finger:k>.3,hz:.05,x:-.04,sw:.12-.06*e(k),kopf:[-.04*e(k),.10+.02*k,.05]}),
 hebth:k=>({L:mix(LO,ZH,e(k)),finger:k>.3,hz:.05,x:-.04,sw:.12-.06*e(k),kopf:[-.08*e(k),.10+.06*k,.05]}),
 wink:k=>({L:{e:[.72,.02,.20],h:[.86+.26*Math.sin(k*2*PI),.86,.40]},gl:.02,hz:.05,x:-.02,sw:.02,kopf:[-.03,.03,.09]}),
 autsch:()=>({L:{e:[.52,-.40,.16],h:[.44,.06,.66]},gl:1,sp:.10,tief:.05,quetsch:.05,sw:.10,kopf:[.02,.14,.15],m:'autsch'}),
 faust:()=>({L:FA,gl:1,hz:.06,sw:.02,sp:-.04,kopf:[-.10,.10,.10],m:'freu'}),
 sprung:t=>{const ho=t<.2?0:t<.75?Math.sin((t-.2)/.55*PI)*.52:0,ti=t<.2?.16*Math.sin(t/.2*PI/2):t<.3?.16*(1-(t-.2)/.1):t>.75?.12*Math.sin((t-.75)/.25*PI):0,u=e((t-.1)/.2);return{L:mix(FA,FH,u),R:mix(BR,BH,u),gl:1,gr:1,hoch:ho,tief:ti,quetsch:ti*.4,sp:-.06*u,kopf:[-.12*u,.05,.06*Math.sin(t*9)],m:'freu',brett:false}},
 klatsch:k=>{const q={e:[.40+.10*k,-.42,.40],h:[-.26+.62*k,-.24+.05*k,1.10-.12*k]};return{L:q,R:q,gl:.05,gr:.05,hz:.04,kopf:[-.04,.08,.07],m:'freu',brett:false}},
 geh:k=>{const f=q=>{q=(q%1+1)%1;return q<.5?[.42-1.68*q,0]:[-.42+1.68*(q-.5),Math.sin((q-.5)*2*PI)*.22]};const[a,h1]=f(k),[b,h2]=f(k+.5),s=Math.sin(k*2*PI);return{dreh:1.05,tritt:{R:[-.24,h1,a],L:[.24,h2,b]},tief:.03+.04*Math.cos(k*4*PI),L:{e:[.30,-.50,-.12+.20*s],h:[.34,-.80,.22+.45*s]},hz:.03*s,sp:.06,sw:.07*s,kopf:[0,-.30,.03*s]}},
 dreh:k=>({dreh:1.05*e(k),hz:.03,kopf:[0,-.3*e(k)+.1,0]})};
// Jette: sportlich, federt auf den Ballen, joggt, dreht sich beim Jubeln, gibt High Five
F.zisch={...F.kraft,mw:.62,mo:.42,ms:.02,eo:.62,ba:.38,bh:.10,ch:1.4,rt:0,gx:.2};F.ja={...F.jubel,mw:.62,mo:.80,ez:0,eo:.95,bh:.12};
const HP={e:[.66,-.36,-.16],h:[.30,-.74,.26]},LA=s=>({e:[.42,-.44,-.30+.34*s],h:[.34,-.40+.20*s,.14+.62*s]});
const PJ={
 steh:(k=0)=>({x:-.03,hz:-.05,tief:.03+.03*Math.cos(k*2*PI),sw:.10,kopf:[-.03,.08,-.06]}),
 schau:()=>({x:-.02,hz:-.05,sp:.08,tief:.05,sw:.28,kopf:[-.04,.50,.03],m:'lausch',L:{e:[.60,-.34,-.06],h:[.50,-.50,.52]},gl:.7}),
 zeig:()=>({L:ZG,finger:1,hz:-.05,x:.02,sp:.05,sw:.14,kopf:[-.05,.10,-.08]}),
 zeigh:()=>({L:ZH,finger:1,hz:-.05,x:.02,sw:.14,kopf:[-.10,.14,-.07]}),
 zeigo:()=>({L:ZO,finger:1,hz:-.05,x:.02,sw:.10,kopf:[-.18,.18,-.05]}),
 // Gruß von der Stirn weg
 wink:k=>{const u=k<.35?0:e((k-.35)/.3);return{L:{e:L([.80,.24,.16],[.84,.24,.20],u),h:L([.66,.98,.66],[1.26,1.10,.62],u)},gl:.05,hz:-.05,sw:.08,tief:.05*Math.sin(k*2*PI)**2,kopf:[-.04,.05,-.10+.05*u]}},
 autsch:()=>({L:{e:[.74,.22,.36],h:[.40,1.00,.86]},gl:.05,hz:-.06,sp:.04,tief:.06,sw:.06,kopf:[.08,.10,.12],m:'zisch'}),
 faust:()=>{const q={e:[.74,-.34,.10],h:[.62,.16,.66]};return{L:q,R:q,gl:1,gr:1,hz:-.05,sp:.06,tief:.12,sw:.05,kopf:[-.12,.10,-.10],m:'ja',brett:false}},
 sprung:t=>{const ho=t<.2?0:t<.8?Math.sin((t-.2)/.6*PI)*.62:0,ti=t<.2?.20*Math.sin(t/.2*PI/2):t<.3?.2*(1-(t-.2)/.1):t>.8?.12*Math.sin((t-.8)/.2*PI):0,u=e((t-.1)/.2);return{L:mix(FA,FH,u),R:mix(BR,HP,u),gl:1,gr:.8,hoch:ho,tief:ti,dreh:2*PI*e((t-.18)/.62),kopf:[-.10*u,.05,0],m:'freu',brett:false}},
 klatsch:k=>({L:{e:L([.70,.24,.62],[.72,.30,.10],k),h:L([1.02,.92,1.30],[.86,1.20,.30],k)},R:HP,gl:0,gr:.8,hz:-.06,sp:.10*(1-k),sw:-.10+.05*k,kopf:[-.04,.08,-.06],m:'freu',brett:false}),
 geh:k=>{const f=q=>{q=(q%1+1)%1;return q<.4?[.50-2.5*q,0]:[-.50+1.0*(q-.4)/.6,Math.sin((q-.4)/.6*PI)*.42]};const[a,h1]=f(k),[b,h2]=f(k+.5),s=Math.sin(k*2*PI);return{dreh:1.15,tritt:{R:[-.16,h1,a],L:[.16,h2,b]},hoch:.10*Math.abs(Math.sin(k*2*PI+.6)),tief:.05,L:LA(s),gl:.8,sp:.16,sw:.10*s,kopf:[-.06,-.30,0]}},
 dreh:k=>({dreh:1.15*e(k),L:mix(LO,LA(0),k),hz:-.04,kopf:[0,-.3*e(k)+.1,0]})};
for(const z of['hebt','hebth','hebto']){const q={hebt:ZG,hebth:ZH,hebto:ZO}[z];PJ[z]=k=>({L:mix(LO,q,e(k)),finger:k>.3,hz:-.05,x:.02*e(k),sw:.10+.04*e(k),kopf:[-.10*e(k),.10,-.06]})}
const POS={hinnerk:P,jette:PJ};let R,s,cam,r,typ0;
window.zeich=(typ,n,k=0,m,w=900,opt={})=>{if(!R){R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(1);if('outputColorSpace'in R)R.outputColorSpace=T.SRGBColorSpace;else R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95}
 R.setSize(w,w,false);if(typ!==typ0){s=new T.Scene();s.add(new T.HemisphereLight(0xfff1e0,0x2a2c36,.42));for(const[c,i,p]of[[0xfff4e8,.95,[2.5,5,6]],[0xa8d8ff,.7,[-4,4,-5]],[0xffd9b0,.35,[4,3,-4]],[0xffe2c4,.30,[-4,1.5,4]]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);s.add(l)}r=TR(typ);s.add(r.root);typ0=typ;
  cam=new T.PerspectiveCamera(2*Math.atan(3.6/15)*180/PI,1,.1,100);cam.position.set(0,3.25,15);cam.lookAt(0,3.0,0);cam.updateProjectionMatrix()}
 const o=POS[typ][n](k);if(m)o.m=m;Object.assign(o,opt);stell(r,o);R.render(s,cam);return R.domElement.toDataURL('image/webp',.92)};
})();
