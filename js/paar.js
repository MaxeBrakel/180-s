/* 180's Vergleich unter Freunde: Die beiden Figuren leben ein bisschen. Sie begrüßen sich, danach atmen sie nur und machen alle 6 bis 10 Sekunden
   abwechselnd eine kleine Geste, passend zum Stand. Eine einzige 3D-Fläche liegt über beiden Kreisen und ist auf die Kreise zugeschnitten.
   Bis sie bereit ist und überall, wo sie nicht laufen soll, bleiben die gewohnten Bilder stehen. Das erste 3D-Bild ist genau dieses Bild. */
(function(){
if(!window.A3D?.teile||!window.A3D_H?.rund)return;
const T=THREE,B=A3D.teile,{V,mix,cl,sst,zahl,weg}=A3D_H.werk,{FACES,blend}=A3D_H,G0=FACES.grinsen;
/* ---------- Mienen und Arme ----------
   gx zeigt zum anderen hin. Die Hände bleiben vor der eigenen Schulter, weit weg vom Gesicht. */
const MI={froh:{...G0,mo:.46,ms:.34,eo:.92,gx:.5,ch:1.2},hallo:{...G0,mo:.62,ms:.34,eo:1,gx:.45,bh:.12,ch:1.3},stolz:{...FACES.stolz,gx:.35,gy:-.1},zu:{...FACES.selig,ms:.4},
  genervt:{...G0,mw:.34,mo:.10,ms:-.12,mt:.5,tz:0,eo:.52,gx:.85,gy:0,bh:-.02,ba:-.24,bs:.14,ch:.9},roll:{...G0,mw:.30,mo:.10,ms:-.10,mt:.5,tz:0,eo:.78,gx:-.2,gy:.8,bh:.06,ba:.02,bs:.1,ch:.9},
  muster:{...FACES.cool,mo:.10,ms:.10,eo:.42,gx:.75,gy:0,ba:-.18,bs:.20},musterU:{...FACES.cool,mo:.10,ms:.10,eo:.50,gx:.7,gy:-.55,ba:-.12,bs:.20},huch:{...FACES.staunen,gx:0,gy:.1},lach:{...FACES.jubel,mo:.72,jaw:.2,hs:1,hy:0,up:.05}};
const AR={wink:{e:[.74,-.22,.26],h:[.98,.52,.44],d:0},daumen:{e:[.50,-.36,.30],h:[.34,-.06,.96],d:0},kreuzA:{e:[.26,-.70,.62],h:[-1.0,-.65,.70],d:0},vor:{e:[.46,-.40,.34],h:[.50,-.16,1.0],d:0},kreuzI:{e:[.26,-.34,.74],h:[-1.0,-.28,1.0],d:0}};
/* ---------- Gesten ----------
   Aus Sicht der linken Figur, die rechte spiegelt. A ist der Arm auf der abgewandten Seite: Er kommt beim Drehen nach vorn. _ ist die Ruhe.
   z Schritt zurück, damit die Arme ins Bild passen, ry Körper zum anderen, kp/kw/kr Kopf nicken/drehen/neigen, sp Oberkörper vor, y Höhe, m Mienen, w Winken */
const _='_',GE={
  winken:{T:2.5,z:[[0,0],[.65,.25],[1.7,.25],[2.5,0]],ry:[[0,0],[.45,.26],[1.9,.26],[2.5,0]],kw:[[0,0],[.40,.24],[1.9,.24],[2.4,0]],kr:[[0,0],[.5,-.10],[1.2,.07],[1.9,-.05],[2.5,0]],A:[[0,_],[.12,_],[.55,'wink'],[1.75,'wink'],[2.3,_],[2.5,_]],w:[.55,1.80],g:.05,m:[[0,_],[.35,'hallo'],[1.8,'hallo'],[2.2,'froh'],[2.5,_]]},
  nicken:{T:1.9,ry:[[0,0],[.40,.40],[1.35,.40],[1.9,0]],kw:[[0,0],[.35,.20],[1.35,.20],[1.8,0]],kp:[[0,0],[.35,-.10],[.60,.24],[.82,-.05],[1.05,.18],[1.3,0],[1.9,0]],y:[[0,0],[.35,.02],[.60,-.05],[.82,0],[1.05,-.03],[1.3,0],[1.9,0]],m:[[0,_],[.35,'froh'],[1.5,'froh'],[1.9,_]]},
  stolz:{T:3.4,z:[[0,0],[1.0,.22],[2.4,.22],[3.4,0]],ry:[[0,0],[.6,.14],[2.8,.14],[3.4,0]],kw:[[0,0],[.5,.30],[1.0,.30],[1.35,-.06],[2.7,-.06],[3.3,0]],kp:[[0,0],[.5,0],[1.0,-.05],[1.35,-.20],[2.7,-.17],[3.3,0]],kr:[[0,0],[1.0,0],[1.4,.10],[2.7,.08],[3.3,0]],sp:[[0,0],[.8,-.07],[2.7,-.07],[3.4,0]],y:[[0,0],[1.0,0],[1.35,.05],[2.7,.04],[3.4,0]],
    A:[[0,_],[.10,_],[.65,'kreuzA'],[2.65,'kreuzA'],[3.3,_],[3.4,_]],I:[[0,_],[.35,_],[.75,'vor'],[1.12,'kreuzI'],[2.3,'kreuzI'],[2.62,'vor'],[3.05,_],[3.4,_]],m:[[0,_],[.5,'stolz'],[1.05,'stolz'],[1.4,'zu'],[2.3,'zu'],[2.6,'stolz'],[3.0,'stolz'],[3.4,_]]},
  prahlen:{T:2.6,z:[[0,0],[.8,.22],[1.8,.22],[2.6,0]],ry:[[0,0],[.5,.34],[2.0,.34],[2.6,0]],kw:[[0,0],[.45,.20],[2.0,.20],[2.5,0]],kr:[[0,0],[.7,-.12],[1.9,-.12],[2.6,0]],kp:[[0,0],[.7,-.10],[1.9,-.10],[2.6,0]],A:[[0,_],[.12,_],[.62,'daumen'],[1.9,'daumen'],[2.5,_],[2.6,_]],g:.95,m:[[0,_],[.5,'stolz'],[2.1,'stolz'],[2.6,_]]},
  genervt:{T:2.7,ry:[[0,0],[.45,.20],[1.3,.20],[1.7,0],[2.7,0]],kw:[[0,0],[.40,.30],[1.25,.30],[1.65,-.16],[2.2,-.16],[2.7,0]],kp:[[0,0],[1.25,0],[1.6,-.10],[1.95,.07],[2.7,0]],kr:[[0,0],[.5,.06],[1.25,.06],[1.65,-.06],[2.7,0]],y:[[0,0],[1.4,0],[1.65,.03],[2.0,-.05],[2.7,0]],m:[[0,_],[.35,'genervt'],[1.25,'genervt'],[1.55,'roll'],[2.0,'roll'],[2.3,'genervt'],[2.7,_]]},
  linsen:{T:1.8,kw:[[0,0],[.45,.24],[1.2,.24],[1.8,0]],kr:[[0,0],[.45,.05],[1.2,.05],[1.8,0]],m:[[0,_],[.35,'genervt'],[1.25,'genervt'],[1.7,_],[1.8,_]]},
  mustern:{T:2.8,ry:[[0,0],[.5,.36],[2.2,.36],[2.8,0]],kw:[[0,0],[.45,.20],[2.2,.20],[2.7,0]],kp:[[0,0],[.6,-.06],[1.0,.12],[1.6,-.10],[2.2,-.08],[2.8,0]],kr:[[0,0],[.6,.08],[1.6,-.08],[2.2,-.06],[2.8,0]],m:[[0,_],[.40,'muster'],[.75,'muster'],[1.05,'musterU'],[1.35,'musterU'],[1.65,'muster'],[2.2,'muster'],[2.5,'froh'],[2.8,_]]},
  laecheln:{T:2.0,ry:[[0,0],[.45,.26],[1.4,.26],[2.0,0]],kw:[[0,0],[.40,.22],[1.4,.22],[1.9,0]],kr:[[0,0],[.5,-.12],[1.4,-.12],[2.0,0]],m:[[0,_],[.35,'froh'],[1.5,'froh'],[2.0,_]]},
  huch:{T:1.35,y:[[0,0],[.10,-.10],[.24,.17],[.40,-.07],[.58,0],[1.35,0]],kp:[[0,0],[.10,.10],[.26,-.10],[.45,.05],[.75,-.05],[1.35,0]],kr:[[0,0],[.4,0],[.65,.10],[.9,-.05],[1.35,0]],m:[[0,_],[.10,'huch'],[.38,'huch'],[.58,'lach'],[1.0,'lach'],[1.35,_]]}};
/* Drehbuch: [Beginn, Figur (0 links, 1 rechts), Geste]. Der Stand sagt, wie es nach der Begrüßung weitergeht */
const beginn=(st,i)=>{const o=1-i;return[[.25,0,'winken'],[1.15,1,st==='neu'?'winken':'nicken'],...(st==='gleich'?[[4.0,0,'mustern'],[4.35,1,'mustern']]:st==='neu'?[]:[[4.0,i,'stolz'],[4.9,o,'genervt']])]};
// Rolle: vorn, hinten, gleich, neu. Dazu die Antwort des anderen
const NACH={vorn:[['prahlen','linsen'],['stolz','linsen']],hinten:[['genervt',null],['linsen',null]],gleich:[['mustern',null],['nicken','laecheln']],neu:[['laecheln','laecheln'],['nicken',null]]};
const LEER={z:0,ry:0,kp:0,kw:0,kr:0,sp:0,y:0},UM=.22;

let L=null,lahm=false,an=0;const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const geht=()=>!lahm&&!ruhig.matches&&CSS.supports('clip-path','path("M0 0")')&&!(typeof Cam!=='undefined'&&Cam?.on);
const warte=ms=>new Promise(f=>setTimeout(()=>requestAnimationFrame(f),ms));

/* ---------- Haltung ---------- */
// Schmale Figuren winken weiter außen, sonst steckt die Hand in Mähne oder Kopfhörern
const arm_=(f,n)=>{if(n!=='wink')return AR[n];if(!f.wink){const x=cl(.70-.60*f.rig.W,0,.32),{e,h,d}=AR.wink;f.wink={e:[e[0]+x*.5,e[1],e[2]],h:[h[0]+x,h[1]-x*.4,h[2]],d}}return f.wink};
function werte(f,t){const g=f.g&&GE[f.g],u=g?t-f.t0:0,o={A:null,I:null,F:G0,gA:f.s>0?.75:.35,gI:.35};if(g&&u>=g.T){f.g=null;return werte(f,t)}
  for(const k in LEER)o[k]=g?.[k]?zahl(u,g[k]):0;const R=f.rig,s=f.s;
  const a0=R.arm[s>0?'R':'L'],i0=R.arm[s>0?'L':'R'],arm=(K,r)=>{if(!K)return r;const[a,b,m]=weg(u,K),A=a===_?r:arm_(f,a),D=b===_?r:arm_(f,b);return{e:A.e.map((v,i)=>mix(v,D.e[i],m)),h:A.h.map((v,i)=>mix(v,D.h[i],m)),d:mix(A.d||0,D.d||0,m)}};
  o.A=arm(g?.A,a0);o.I=arm(g?.I,i0);if(g?.w){const k=sst(g.w[0]-.1,g.w[0]+.1,u)*(1-sst(g.w[1]-.15,g.w[1]+.05,u)),q=Math.sin((u-g.w[0])*13);o.A={e:o.A.e,h:[o.A.h[0]+q*.15*k,o.A.h[1]-.03*q*q*k,o.A.h[2]],d:o.A.d+q*16*k}}
  if(g?.g!=null)o.gA=mix(o.gA,g.g,sst(.1,.45,u)*(1-sst(g.T-.5,g.T-.1,u)));
  if(g?.m){const[a,b,m]=weg(u,g.m);o.F=miene(f,a,b,Math.round(m*20)/20)}return o}
const seitig=(f,n)=>n===_?G0:f.mi[n]||(f.mi[n]={...MI[n],gx:MI[n].gx*f.s});
const miene=(f,a,b,m)=>m<=0?seitig(f,a):m>=1?seitig(f,b):blend(seitig(f,a),seitig(f,b),m);
const misch=(a,b,k)=>{const o={...b};for(const n of[...Object.keys(LEER),'gA','gI'])o[n]=mix(a[n],b[n],k);for(const n of['A','I'])o[n]={e:a[n].e.map((v,i)=>mix(v,b[n].e[i],k)),h:a[n].h.map((v,i)=>mix(v,b[n].h[i],k)),d:mix(a[n].d||0,b[n].d||0,k)};o.F=k<1?blend(a.F,b.F,Math.round(k*10)/10):b.F;return o};
function stelle(f,t,dt){const r=f.rig,s=f.s;B.reset(r);A3D.POSE.idle(r,1.2+t*f.tempo);
  let o=werte(f,t);if(f.alt&&t-f.um<UM)o=misch(f.alt,o,sst(0,UM,t-f.um));else f.alt=null;f.jetzt=o;
  r.root.rotation.y=s*(o.ry+.12*sst(.3,1.2,t));r.hips.position.y+=o.y;r.spine.rotation.x+=o.sp;r.head.rotation.x+=o.kp;r.head.rotation.y+=s*o.kw;r.head.rotation.z+=s*o.kr;
  const a=s>0?'R':'L',i=s>0?'L':'R';r.arm[a]=o.A;r.arm[i]=o.I;r['grip'+a](o.gA);
  if(o.F!==f.F&&JSON.stringify(o.F)!==f.Fk){f.Fk=JSON.stringify(o.F);r.face(o.F)}f.F=o.F;blick(f,o.z);
  const p=(t*f.tempo+f.s*1.1+2.4)%4.3;r.blink(p<.18?Math.sin(p/.18*Math.PI):0);if(dt)r.nach(Math.min(dt,.1));r.sync()}
function spiele(f,g,t){f.alt=f.jetzt;f.um=t;f.g=g;f.t0=t}

// Kamera: beginnt genau beim stehenden Bild, bei z tritt die Figur etwas zurück
function blick(f,z){if(z===f.z)return;f.z=z;const h=f.h*(1+z),y=f.y-f.h*z*.9;f.cam.fov=2*Math.atan(h/15)*180/Math.PI;f.cam.position.y=y+.25;f.cam.lookAt(0,y,0);f.cam.updateProjectionMatrix()}

/* ---------- Ablauf ---------- */
function regie(t){const X=L;while(X.plan.length&&t>=X.plan[0][0]){const[,i,g]=X.plan.shift();if(X.fig[i].g!=='huch')spiele(X.fig[i],g,t)}
  if(X.plan.length||t<X.naechste)return;const i=X.dran=1-X.dran,f=X.fig[i],rolle=X.st==='neu'||X.st==='gleich'?X.st:(X.st==='ich')===(i===0)?'vorn':'hinten',[g,echo]=NACH[rolle][f.nr++%2];
  if(X.fig.some(q=>q.g))return;X.plan.push([t,i,g]);if(echo)X.plan.push([t+.8,1-i,echo]);X.naechste=t+GE[g].T+6+Math.random()*4}
function bild(t,dt){const{r,s,fig}=L,H=L.H,W=L.W;r.setScissorTest(false);r.clear();r.setScissorTest(true);
  for(const f of fig)stelle(f,t,dt);
  fig.forEach((f,i)=>{fig[1-i].rig.root.visible=false;f.rig.root.visible=true;const x=i?W-H:0;r.setViewport(x,0,H,H);r.setScissor(x,0,H,H);r.render(s,f.cam)});for(const f of fig)f.rig.root.visible=true}
function takt(jetzt){const X=L;if(!X)return;if(!X.cv.isConnected)return ende();if(X.r.getContext().isContextLost()){lahm=true;return ende()}
  const t=X.t+=X.vor==null?0:Math.min(.25,(jetzt-X.vor)/1000),dt=X.vor==null?0:Math.min(.25,(jetzt-X.vor)/1000);X.vor=jetzt;masse();regie(t);const a=performance.now();bild(t,dt);
  // Zu langsames Gerät: nach den ersten Bildern messen und lieber beim stehenden Bild bleiben
  if(X.zeit.length<14){X.zeit.push(performance.now()-a);if(X.zeit.length===14&&X.zeit.slice(4).sort((a,b)=>a-b)[5]>P.grenze){lahm=true;return ende()}}
  if(!X.da){X.da=true;X.box.classList.add('lebt')}}
// In Bewegung 30 Bilder je Sekunde, in Ruhe 12. Unsichtbar steht die Uhr
function weiter(){const X=L;if(!X||!X.an||X.lauf)return;X.lauf=true;const los=()=>{X.lauf=false;if(L!==X||!X.an)return;try{takt(performance.now())}catch(e){console.warn('Vergleich',e);lahm=true;return ende()}weiter()},wach=X.t<.4||X.plan[0]&&X.plan[0][0]-X.t<.1||X.fig.some(f=>f.g||f.alt);
  X.uhr=setTimeout(()=>{X.raf=requestAnimationFrame(los)},wach?22:74)}
function sicht(){const X=L;if(!X)return;if(!X.cv.isConnected)return ende();const an=X.sicht&&!document.hidden;if(an===X.an)return;X.an=an;X.vor=null;if(an)weiter();else{clearTimeout(X.uhr);cancelAnimationFrame(X.raf);X.lauf=false}}
/* Die Fläche reicht vom linken bis zum rechten Kreis, zu sehen ist sie nur in den Kreisen */
function masse(){const X=L,[a,b]=X.kreis;const q0=X.box.getBoundingClientRect(),qa=a.getBoundingClientRect(),qb=b.getBoundingClientRect(),l=qa.left-q0.left,o=qa.top-q0.top,H=Math.round(qa.width),W=qb.right-qa.left,k=[l,o,W,H].join();if(k===X.k||!H)return;X.k=k;X.W=W;X.H=H;const q=H/2,c=x=>`M${x} ${q}a${q} ${q} 0 1 0 ${H} 0a${q} ${q} 0 1 0 ${-H} 0`;
  X.cv.style.cssText=`left:${l}px;top:${o}px;width:${W}px;height:${H}px;clip-path:path("${c(0)}${c(W-H)}")`;X.r.setSize(W,H,false)}
function einhaengen(box){L.box=box;L.kreis=[...box.querySelectorAll('i')];L.k='';box.append(L.cv);if(L.da)box.classList.add('lebt');L.io.disconnect();L.io.observe(box)}

function ende(){const X=L;if(!X)return;L=null;X.an=false;clearTimeout(X.uhr);cancelAnimationFrame(X.raf);X.io?.disconnect();X.box?.classList.remove('lebt');for(const f of X.fig||[]){X.s.remove(f.rig.root);B.dispose(f.rig.root)}
  if(X.r){X.cv.remove();B.zurueck(X.cv,X.r)}}
/* Nach jedem Zeichnen der Seite: d={a,b,st}, a links, b rechts, st 'ich' (links führt), 'er', 'gleich' oder 'neu' */
async function zeig(d){const box=document.querySelector('#app .fr-vs .fr-duell'),wer=d&&JSON.stringify([d.a.av,d.a.eq,d.b.av,d.b.eq]),nr=++an;
  if(!box||!d||!geht())return ende();if(L?.wer===wer){L.st=d.st;einhaengen(box);return sicht()}ende();
  const noch=()=>nr===an&&box.isConnected&&geht()&&!document.hidden;
  // Erst muss das gewohnte Bild da sein, dann in kleinen Schritten bauen
  for(let i=0;i<2||box.querySelector('img[data-a3p]')||document.hidden;i++){await warte(180);if(nr!==an||!box.isConnected)return;if(i>150)return}
  if(!noch()||box.querySelectorAll('i>img').length!==2)return;const X={wer,st:d.st,box,fig:[],plan:beginn(d.st,d.st==='er'?1:0),naechste:9+Math.random()*3,dran:1,t:0,vor:null,zeit:[],sicht:true,an:false};
  const ab=()=>{for(const f of X.fig)B.dispose(f.rig.root);if(X.r){X.cv.remove();B.zurueck(X.cv,X.r)}};
  try{const c=document.createElement('canvas');c.className='fr-lebt';c.setAttribute('aria-hidden','true');c.style.width=c.style.height='72px';box.append(c);X.r=B.leinwand(c,72,72);X.cv=X.r.domElement;X.r.autoClear=false;
    if(P.ohneKarte(X.r)){lahm=true;return ab()}await warte(30);if(!noch())return ab();X.s=B.scene();X.s.environment=B.envFor(X.r);
    for(const[i,q]of[d.a,d.b].entries()){await warte(40);if(!noch())return ab();const rig=A3D.build(q.av,q.eq);if(rig.pending||!rig.rund){B.dispose(rig.root);return ab()}
      const f={rig,s:i?-1:1,tempo:i?.86:1,mi:{},nr:0,g:null,cam:new T.PerspectiveCamera(24,1,.1,100)};X.fig.push(f);rig.shadow.visible=false;B.reset(rig);A3D.POSE.idle(rig,1.2);rig.dart.visible=false;rig.own=true;rig.sync();rig.face(G0);B.frame(f.cam,'bust',1,rig);f.y=f.cam.position.y-.25;f.h=15*Math.tan(f.cam.fov*Math.PI/360);f.z=0;X.s.add(rig.root)}
    await warte(40);if(!noch())return ab();X.r.compile(X.s,X.fig[0].cam);await warte(40);if(!noch())return ab()}
  catch(e){console.warn('Vergleich',e);lahm=true;return ab()}
  L=X;X.io=new IntersectionObserver(l=>{if(L!==X)return;X.sicht=l.at(-1).isIntersecting;sicht()});einhaengen(box);sicht()}
/* Antippen: Die Figur freut sich einmal, die andere schaut herüber. Das Versprechen ist fertig, wenn man den Hüpfer gesehen hat, ohne 3D sofort.
   So kann danach das Profil aufgehen */
const tipp=i=>{const X=L;if(!X?.da||!X.an||X.fig[i].g==='huch')return Promise.resolve();spiele(X.fig[i],'huch',X.t);X.plan=X.plan.map(p=>[Math.max(p[0],X.t+1.5),p[1],p[2]]);if(!X.fig[1-i].g)X.plan.unshift([X.t+.25,1-i,'laecheln']);X.naechste=Math.max(X.naechste,X.t+6);clearTimeout(X.uhr);X.lauf=false;cancelAnimationFrame(X.raf);weiter();return new Promise(f=>setTimeout(f,420))};
// Nur die eigene Figur. Beim Freund öffnet der Tipp sein Profil (js/freunde.js), vorher kann tipp(1) laufen
document.addEventListener('click',e=>{const i=e.target.closest?.('.fr-vs .fr-duell i');if(i&&L?.kreis[0]===i)tipp(0)});
// Seite verlassen: aufräumen, auch wenn die Figuren gerade weggescrollt sind und die Schleife steht
const _go=go;go=function(){const r=_go.apply(this,arguments);if(L)setTimeout(()=>{if(L&&!L.cv.isConnected)ende()},0);return r};
document.addEventListener('visibilitychange',sicht);ruhig.addEventListener?.('change',()=>{if(ruhig.matches)ende()});
const P=window.Paar={zeig,tipp,ende,grenze:24,ohneKarte:r=>B.ohneKarte(r),get lebt(){return L},takt,stelle,GE};
})();
