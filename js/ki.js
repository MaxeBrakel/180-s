/* 180's – kleine eigene KI für die Pfeilspitze. Läuft nur auf dem Gerät mit der Kamera, ohne Internet.
   Die bisherige Erkennung findet den Pfeil, die KI sieht sich den Ausschnitt um die vermutete Spitze vorher und nachher an
   (von vorn gerechnet, 72 x 72 mm) und sagt für jeden Punkt, wie wahrscheinlich dort die Spitze steckt.
   Gelernt aus geprüften Würfen mit tools/ki. Die Gewichte stehen in js/ki-netz.js. */
(function(){
const N=96,MM=window.KINETZ_MM||.5,K=window.KI={an:true,AENDERN:.3,EINIG:.55,DRAHT:.7,ANDERS:.9,UM:.2,STILL:.01,WEIT:250,ms:0,n:0};
let P=null;
function laden(){if(P||!window.KINETZ)return P;P={};for(const[k,q]of Object.entries(window.KINETZ)){const b=atob(q.w),i=new Int8Array(b.length);for(let j=0;j<i.length;j++)i[j]=b.charCodeAt(j);
  const[h,,ci,co]=q.s,w=new Float32Array(i.length);for(let j=0;j<w.length;j++)w[j]=i[j]*q.m[j%co];P[k]={h,ci,co,w,b:Float32Array.from(q.b)}}return P}
// Dieselbe Faltung als kleiner Maschinencode, der vier Kanäle auf einmal rechnet (Quelle: tools/ki/faltung.ts). Kann das Handy das nicht, rechnet JavaScript wie bisher
const WA='AGFzbQEAAAABEAFgDH9/f39/f39/f39/fwADAgEABQMBAEAHEQIEY29udgAABm1lbW9yeQIACtYFAdMFAg9/BHsgBkECdCEYIAVBAnQhFQNAIAsgEUoEQEEAIQ4DQCALIA5KBEAgASALIBFsIA5qIBhsaiESQQAhBgNAIAYgGEkEQCAGIBJqIAMgBmoqAgA4AgAgBkEEaiEGDAELC0EAIQ8DQCAHIA9KBEAgCCARbCAKayAJIA9saiIUQQBIIAQgFExyRQRAQQAhEANAIAcgEEoEQCAIIA5sIAprIAkgEGxqIgZBAEggBCAGTHJFBEAgACAEIBRsIAZqIBVsaiETIAIgByAPbCAQaiAFbCAYbGohDUEAIQYDQCAGIAVBA2tIBEAgEyAGQQJ0aiIMKQMAIAwpAwiEUAR/IA0gGEECdGoFIBMgBkECdGr9AAQAIh0gHf0NAAECAwABAgMAAQIDAAECAyEeIB0gHf0NBAUGBwQFBgcEBQYHBAUGByEbIB0gHf0NCAkKCwgJCgsICQoLCAkKCyEcIB0gHf0NDA0ODwwNDg8MDQ4PDA0ODyEdIA0gGGoiGSAYaiIWIBhqIRpBACEMA0AgDCAYSQRAIAwgEmoiFyAX/QAEACAeIAwgDWr9AAQA/eYBIBsgDCAZav0ABAD95gH95AEgHCAMIBZq/QAEAP3mASAdIAwgGmr9AAQA/eYB/eQB/eQB/eQB/QsEACAMQRBqIQwMAQsLIBggGmoLIQ0gBkEEaiEGDAELCwNAIAUgBkoEQCATIAZBAnRqKgIA/RMhG0EAIQwDQCAMIBhJBEAgDCASaiIWIBb9AAQAIBsgDCANav0ABAD95gH95AH9CwQAIAxBEGohDAwBCwsgDSAYaiENIAZBAWohBgwBCwsLIBBBAWohEAwBCwsLIA9BAWohDwwBCwtBACEGA0AgBiAYSQRAIAYgEmoiDCAM/QAEAP0MAAAAAAAAAAAAAAAAAAAAAP3pAf0LBAAgBkEQaiEGDAELCyAOQQFqIQ4MAQsLIBFBAWohEQwBCwsL';let wf=0;
function schnell(){if(wf)return wf;wf={aus:1};try{const b=atob(WA),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);const e=new WebAssembly.Instance(new WebAssembly.Module(u)).exports;
    let q=1024;const F=new Float32Array(e.memory.buffer);for(const p of Object.values(P)){p.pw=q;F.set(p.w,q>>2);q+=p.w.length*4+15&~15;p.pb=q;F.set(p.b,q>>2);q+=p.b.length*4+15&~15}
    wf={f:e.conv,F,x:q,y:q+96*96*24*4+64};if(wf.y+96*96*8*4+64>e.memory.buffer.byteLength)wf={aus:1}}catch{}return wf}
// Faltung mit gleichem Rand wie beim Lernen (SAME), Kanal zuletzt
function conv(p,x,W,ci,s=1,d=1,relu=true){const{h,co,w,b}=p,O=Math.ceil(W/s),y=new Float32Array(O*O*co),ke=(h-1)*d+1,pad=Math.max(0,(O-1)*s+ke-W),p0=pad>>1;
  if(x.length<W*W*ci)throw new RangeError('KI: Eingabe zu kurz');   // sonst rechnete der Kern mit Resten der vorigen Rechnung weiter
  if(relu&&co%4===0&&K.schnell!==false){const f=schnell();if(!f.aus&&x.length<=96*96*24&&y.length<=96*96*8){f.F.set(x,f.x>>2);f.f(f.x,f.y,p.pw,p.pb,W,ci,co,h,s,d,p0,O);y.set(f.F.subarray(f.y>>2,(f.y>>2)+y.length));return y}}
  for(let Y=0;Y<O;Y++)for(let X=0;X<O;X++){const o=(Y*O+X)*co;for(let c=0;c<co;c++)y[o+c]=b[c];
    for(let ky=0;ky<h;ky++){const iy=Y*s-p0+ky*d;if(iy<0||iy>=W)continue;for(let kx=0;kx<h;kx++){const ix=X*s-p0+kx*d;if(ix<0||ix>=W)continue;const i=(iy*W+ix)*ci,g=(ky*h+kx)*ci*co;
      // Vier Eingänge auf einmal: Der Ausgang wird viermal seltener gelesen und geschrieben, das spart rund die Hälfte der Zeit
      let a=0;for(;a<ci-3;a+=4){const v0=x[i+a],v1=x[i+a+1],v2=x[i+a+2],v3=x[i+a+3];if(v0===0&&v1===0&&v2===0&&v3===0)continue;const q0=g+a*co,q1=q0+co,q2=q1+co,q3=q2+co;for(let c=0;c<co;c++)y[o+c]+=v0*w[q0+c]+v1*w[q1+c]+v2*w[q2+c]+v3*w[q3+c]}
      for(;a<ci;a++){const v=x[i+a];if(v===0)continue;const q=g+a*co;for(let c=0;c<co;c++)y[o+c]+=v*w[q+c]}}}
    if(relu)for(let c=0;c<co;c++)if(y[o+c]<0)y[o+c]=0}
  return y}
const plus=(a,b)=>{for(let i=0;i<a.length;i++)a[i]+=b[i];return a};
function hoch(x,W,c,S,cs){const O=W*2,y=new Float32Array(O*O*(c+cs));for(let Y=0;Y<O;Y++)for(let X=0;X<O;X++){const o=(Y*O+X)*(c+cs),i=((Y>>1)*W+(X>>1))*c,j=(Y*O+X)*cs;for(let k=0;k<c;k++)y[o+k]=x[i+k];for(let k=0;k<cs;k++)y[o+c+k]=S[j+k]}return y}
K.netz=function(x){const p=laden(),ch=[p.a0.co,p.d1.co,p.d2.co,p.d3.co];x=conv(p.a0,x,N,9);x=conv(p.a1,x,N,ch[0]);const S=[x];let W=N;
  for(let l=1;l<4;l++){x=conv(p['d'+l],x,W,ch[l-1],2);W>>=1;x=plus(conv(p['e'+l],x,W,ch[l]),x);S.push(x)}
  x=plus(conv(p.m1,x,W,ch[3],1,2),x);x=plus(conv(p.m2,x,W,ch[3],1,3),x);
  for(let l=3;l>0;l--){x=hoch(x,W,ch[l],S[l-1],ch[l-1]);W*=2;x=conv(p['u'+l],x,W,ch[l]+ch[l-1]);x=plus(conv(p['v'+l],x,W,ch[l-1]),x)}
  x=conv(p.o,x,W,ch[0],1,1,false);// Die 0 ist die Antwort „hier steckt keine Spitze“: ihr Anteil fehlt dann in der Summe
  let m=0;for(const v of x)if(v>m)m=v;let z=Math.exp(-m);for(let i=0;i<x.length;i++)z+=x[i]=Math.exp(x[i]-m);for(let i=0;i<x.length;i++)x[i]/=z;return x};
// Zwei leicht verschobene, gedrehte Blicke auf dieselbe Stelle, gemittelt: ruhiger als einer
K.BLICKE=[[0,1,0,0],[.25,-1,2,-1]];
// IA vorher, IB nachher (RGBA, ganzes Bild), x und y vermutete Spitze in mm
K.lies=function(cal,IA,IB,x,y,M){const w=cal.w,h=cal.h,F=new Map,L=K.BLICKE,gl=[1,1,1];let neu=0,nn=0;
  for(const[wi,sp,dx,dy]of L){const E=new Float32Array(N*N*9),XY=new Float32Array(N*N*2),c=Math.cos(wi),s=Math.sin(wi);
    for(let v=0;v<N;v++)for(let u=0;u<N;u++){const a=(u-N/2+.5)*MM*sp,b=-(v-N/2+.5)*MM,mx=x+a*c-b*s+dx,my=y+a*s+b*c+dy,o=v*N+u,p=Vision.map(cal.H,mx,my),X=Math.floor(p[0]),Y=Math.floor(p[1]),e=o*9;XY[o*2]=mx;XY[o*2+1]=my;
      if(X<0||Y<0||X>=w-1||Y>=h-1){for(let k=0;k<6;k++)E[e+k]=-.4;continue}
      const fx=p[0]-X,fy=p[1]-Y,g=(Y*w+X)*4,q=M?Vision.gAt(M,p[0],p[1],gl):gl;let dm=0;
      for(let k=0;k<3;k++){const f=I=>(I[g+k]*(1-fx)*(1-fy)+I[g+4+k]*fx*(1-fy)+I[g+w*4+k]*(1-fx)*fy+I[g+w*4+4+k]*fx*fy),A=f(IA)/255,B=Math.min(1,f(IB)*q[k]/255);E[e+k]=A-.4;E[e+3+k]=B-.4;E[e+6+k]=(B-A)*2;dm=Math.max(dm,Math.abs(B-A))}
      if(Math.hypot(mx-x,my-y)<18){nn++;if(dm>40/255)neu++}}
    const p=K.netz(E);for(let o=0;o<p.length;o++){const mx=XY[o*2],my=XY[o*2+1],l=lab(hitAt(mx,my)),q=F.get(l)||[0,0,0,0,0,0],v=p[o]/L.length;q[0]+=v;q[1]+=v*mx;q[2]+=v*my;if(v>q[3]){q[3]=v;q[4]=mx;q[5]=my}F.set(l,q)}}
  let b=null,bl='';for(const[l,q]of F)if(!b||q[0]>b[0]){b=q;bl=l}
  let mx=b[1]/b[0],my=b[2]/b[0];if(lab(hitAt(mx,my))!==bl){mx=b[4];my=b[5]}
  return{l:bl,p:b[0],x:mx,y:my,neu:neu/Math.max(1,nn)}};
/* Ergebnis der bisherigen Erkennung prüfen. Die KI entscheidet, außer sie weiß es selbst nicht und die bisherige war sich sicher.
   Nachgefragt wird, wenn sie bei gleicher Meinung unter EINIG oder bei anderer Meinung unter ANDERS liegt (Werte an 270 fremden Würfen gemessen).
   Ändert sich im Ausschnitt fast nichts, ist die Spitze verdeckt: dann fragt die App bei anderer Meinung immer */
K.pruef=function(t,cal,IA,IB,M){if(!K.an||!t||!IA||!IB||!laden()||!Number.isFinite(t.x))return t;const t0=performance.now();
  try{let r=K.lies(cal,IA,IB,t.x,t.y,M),um=0;const alt=lab(hitAt(t.x,t.y));
    // Sieht die KI hier fast sicher keine Spitze, hält die Erkennung vielleicht das Flight dafür: Links auf der Scheibe schaut die Kamera fast von hinten auf den Pfeil, beide Enden
    // liegen dann ähnlich weit von ihr weg. Darum auch am anderen Ende nachsehen. Steckt die Spitze klar dort und auf dem Brett, gilt dieses Ende (gemessen: am Flight eines richtig gelesenen Pfeils höchstens .26).
    // Still gezählt wird es nie: Stecken zwei Pfeile zugleich neu, kann das andere Ende auch zum zweiten gehören. Ohne Tausch hätte die App hier ebenfalls gefragt
    if(r.p<K.UM&&!t.guess&&t.sg&&t.img){const e=Vision.map(cal.inv,t.img[0]+t.sg[2]-t.sg[0],t.img[1]+t.sg[3]-t.sg[1]),z=Number.isFinite(e[0])?K.lies(cal,IA,IB,e[0],e[1],M):r;
      if(z.p>=.25&&z.p>r.p*4&&Math.hypot(z.x,z.y)<226){r=z;um=1;const[a,b,c,d]=t.sg;t.sg=[c,d,a,b];t.img=[t.img[0]+c-a,t.img[1]+d-b];t.ende=null}}
    t.ki={l:r.l,p:+r.p.toFixed(2),alt,n:+r.neu.toFixed(3),...(um?{um}:{})};
    const eins=!um&&r.l===alt,leer=r.neu<.03,war=t.conf||0;
    if(um||!eins&&(leer?r.p>=.5:r.p>=K.AENDERN||war<.65)){t.x=r.x;t.y=r.y;t.ki.neu=1;if(Vision.map&&cal.H)t.img=Vision.map(cal.H,r.x,r.y)}
    // Dicht am Draht oder bei verdeckter Spitze reicht ein knappes Ja nicht: Lieber fragen als still das Nachbarfeld zählen
    const knapp=r.p<K.DRAHT&&(leer||edgeDist(t.x,t.y)<4);
    t.conf=!um&&(eins?r.p>=K.EINIG&&!knapp:!leer&&r.p>=K.ANDERS)?Math.max(.8,eins?war:0):.5;
    // Eine 0 meldet die KI auch bei einer Hand am Bildrand oder bei einem Lichtstreifen sehr sicher. Weiter als 250 mm vom Bull steckte noch kein echter Pfeil (höchstens 236), und ein echter ändert an der Spitze mindestens 1 %: sonst nachfragen
    if(r.l==='0'&&(r.neu<K.STILL||Math.hypot(t.x,t.y)>K.WEIT))t.conf=Math.min(t.conf,.5);
    if(t.gerechnet)t.conf=Math.min(t.conf,.5)}   // Spitze war verdeckt und ist nur berechnet: immer nachfragen
  catch(e){K.err=String(e)}
  K.ms=performance.now()-t0;K.n++;return t};
})();
