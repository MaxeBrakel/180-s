// Zustandstest für den Watcher: bereit nach 4 ruhigen Bildern, Bewegung, Pfeil, Ziehen, verdeckt.
// Aufruf: node test/watcher.js [index.html]   NOSTAB=1: Bildstabilisierung abgeschaltet (Kamera gilt als ruhig), trennt Erkennungs- von Stabilisierungsfehlern
const fs=require('fs'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const src=fs.readFileSync(file,'utf8');
const a=src.indexOf('/* ---------- Scheibe'),b=src.indexOf('/* ---------- ENDE ERKENNUNG');
const V=new Function(src.slice(a,b)+';return{R,hitAt,Vision,Watcher}')();
const W=480,H=360;let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
// Scheibe frontal: Mitte (240,180), 170 mm = 150 px
const S=150/170,cx=240,cy=180,pts=V.Vision.ref.map(([x,y])=>[cx+x*S,cy-y*S]);
const cal=V.Vision.calibrate(pts,W,H);
function board(){const o=new Float32Array(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=(x-cx)/S,Y=(cy-y)/S,r=Math.hypot(X,Y),i=(y*W+x)*3;
  let c=[150,140,125];if(r<=170){const k=Math.floor(((Math.atan2(X,Y)*180/Math.PI+369)%360)/18)%2;const ring=(r>=99&&r<=107)||r>=162;c=ring?(k?[30,130,70]:[200,40,35]):(k?[235,220,180]:[25,23,20])}
  o[i]=c[0];o[i+1]=c[1];o[i+2]=c[2]}return o}
function line(img,x0,y0,x1,y1,w,col){const L=Math.hypot(x1-x0,y1-y0);for(let t=0;t<=L;t+=.5){const x=x0+(x1-x0)*t/L,y=y0+(y1-y0)*t/L;for(let dy=-w;dy<=w;dy++)for(let dx=-w;dx<=w;dx++){const X=Math.round(x+dx),Y=Math.round(y+dy);if(X<0||Y<0||X>=W||Y>=H)continue;const i=(Y*W+X)*3;img[i]=col[0];img[i+1]=col[1];img[i+2]=col[2]}}}
function rgba(img,n){const o=new Uint8ClampedArray(W*H*4);for(let i=0,j=0;i<img.length;i+=3,j+=4){o[j]=img[i]+(rnd()-.5)*n;o[j+1]=img[i+1]+(rnd()-.5)*n;o[j+2]=img[i+2]+(rnd()-.5)*n;o[j+3]=255}return o}
let fails=0;const ok=(c,msg)=>{console.log((c?'ok   ':'FEHLER ')+msg);if(!c)fails++};
if(process.env.NOSTAB&&V.Watcher.prototype.reset){const P=V.Watcher.prototype,R0=P.reset;P.reset=function(){R0.call(this);const t=this.stab;if(t){t.track=function(){this.ok=true;this.disp=0;this.dd=0};t.stable=()=>true}}}
const log=[],darts=[];let outs=0;
const w=new V.Watcher(cal,{state(s){log.push(s)},dart(t){darts.push(t)},takeout(){outs++}});
const base=board(),feed=(img,k=1)=>{for(let i=0;i<k;i++)w.feed(rgba(img,6))};
// 1) erstes Bild nur Referenz, danach genau beim 4. ruhigen Bild 'ready'
feed(base,4);ok(!log.includes('ready'),'noch nicht bereit nach 1+3 Bildern');
feed(base,1);ok(log[log.length-1]==='ready'&&log.filter(s=>s==='ready').length===1,'bereit nach 4 ruhigen Bildern');
// 2) Bewegung: Hand vor der Scheibe
const hand=base.map((v,i)=>((i/3|0)%W)>150&&((i/3|0)%W)<330?v*.5:v);
log.length=0;feed(hand,1);ok(log[0]==='move','Bewegung erkannt');
// 3) Pfeil: Spitze bei T20 (x=0,y=103mm), Rest Richtung Kamera nach unten rechts
const d1=base.slice();line(d1,cx,cy-103*S,cx+60,cy-103*S+70,1,[240,240,240]);line(d1,cx+60,cy-103*S+70,cx+80,cy-103*S+95,5,[40,180,230]);
log.length=0;feed(d1,6);
ok(darts.length===1,'ein Pfeil gemeldet');
if(darts[0]){const h=V.hitAt(darts[0].x,darts[0].y);ok(h.n===20&&h.m===3,'Pfeil auf T20 (erkannt '+(h.m===3?'T':h.m===2?'D':'')+h.n+', '+darts[0].x.toFixed(1)+'/'+darts[0].y.toFixed(1)+' mm)')}
ok(log[log.length-1]==='ready','danach wieder bereit');
// 4) ruhig weiter: kein zweiter Pfeil
feed(d1,50);ok(darts.length===1,'kein Doppel-Pfeil bei ruhigem Bild');
// 5) verdeckt: großer Gegenstand bleibt vor der Scheibe
const blk=d1.map((v,i)=>{const x=(i/3|0)%W,y=(i/3|0)/W|0;return x>120&&x<360&&y>60&&y<300?60:v});
log.length=0;for(let k=0;k<8;k++){feed(hand.map((v,i)=>i%7?v:v*.3),1);feed(blk,20)}
// Seit der Bildstabilisierung meldet ein großes Hindernis, an dem sich nichts mehr ausrichten lässt, „shift“ (Scheibe neu suchen)
ok(log.includes('blocked')||log.includes('shift'),'verdeckt gemeldet');
// 6) Pfeil ziehen: Scheibe wieder leer -> takeout, Zähler zurück
feed(hand,1);feed(base,6);ok(outs===1,'Pfeile gezogen gemeldet');ok(log[log.length-1]==='ready','nach dem Ziehen bereit');
// 7) erneut werfen nach dem Ziehen
feed(hand,1);feed(d1,6);ok(darts.length===2,'nächster Pfeil nach dem Ziehen erkannt');
// 8) zweiter Pfeil (D3 unten), dann einen ziehen -> 'pull', erst leer -> takeout
const d2=d1.slice();const p3=[cx+2,cy+166*S];line(d2,p3[0],p3[1],p3[0]+45,p3[1]+25,1,[240,240,240]);line(d2,p3[0]+45,p3[1]+25,p3[0]+70,p3[1]+38,5,[230,200,40]);
feed(hand,1);feed(d2,6);ok(darts.length===3,'zweiter Pfeil erkannt');
if(darts[2]){const h=V.hitAt(darts[2].x,darts[2].y);ok(h.n===3&&h.m===2,'zweiter Pfeil auf D3 (erkannt '+(h.m===3?'T':h.m===2?'D':'')+h.n+')')}
log.length=0;feed(hand,1);feed(d1,6);ok(log[log.length-1]==='pull'&&outs===1,'Ziehen begonnen (pull)');
feed(d1,10);ok(darts.length===3,'beim Ziehen kein neuer Pfeil');
feed(hand,1);feed(base,6);ok(outs===2&&log[log.length-1]==='ready','alle gezogen: takeout und bereit');
// 9) Lichtwechsel ohne Pfeil: Helligkeit springt, weicher Schatten kommt und geht -> kein Pfeil, kein Ziehen
const shadeImg=(img,a,o,k)=>img.map((v,i)=>{const p=i/3|0,x=p%W,y=p/W|0,t=((x-cx)*Math.cos(a)+(y-cy)*Math.sin(a)-o)/25;return v*(1-(1-k)/(1+Math.exp(-t)))});
const n0=darts.length,o0=outs;
for(const[a,o,k,gn]of[[0,0,.7,1],[1.2,-40,.75,1],[2.5,30,.8,1.08],[4,0,1,.9],[0,0,1,1]]){feed(hand,1);feed(shadeImg(base,a,o,k).map(v=>v*gn),10)}
ok(darts.length===n0,'Lichtwechsel ohne Pfeil: kein Pfeil gemeldet ('+(darts.length-n0)+')');
ok(outs===o0,'Lichtwechsel ohne Pfeil: kein falsches Ziehen');
// 10) Pfeil unter Schatten und danach Schatten weg: Pfeil erkannt, kein zweiter
feed(hand,1);feed(shadeImg(d1,.8,-30,.72),10);ok(darts.length===n0+1,'Pfeil im Werfer-Schatten erkannt');
if(darts[n0]){const h=V.hitAt(darts[n0].x,darts[n0].y);ok(h.n===20&&h.m===3,'Pfeil im Schatten auf T20 (erkannt '+(h.m===3?'T':h.m===2?'D':'')+h.n+')')}
feed(hand,1);feed(d1,6);ok(darts.length===n0+1,'Schatten verschwindet: kein zweiter Pfeil');
// 11) Falscher Alarm: zwei Pfeile stecken, das Bild ändert sich nur leicht (Flight wackelt): der dritte Pfeil muss trotzdem zählen
feed(hand,1);feed(base,8);let nd=darts.length,no2=outs;
const wob=d2.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(Math.hypot(x-(cx+72),y-(cy-103*S+85))<15){const i=(y*W+x)*3;for(let c=0;c<3;c++)wob[i+c]=base[i+c]}}
feed(hand,1);feed(d1,6);feed(hand,1);feed(d2,6);feed(hand,1);feed(wob,30);
const d3=wob.slice();line(d3,cx-60,cy+10,cx-20,cy+60,1,[240,240,240]);line(d3,cx-20,cy+60,cx-5,cy+80,5,[40,90,230]);
feed(hand,1);feed(d3,8);ok(darts.length===nd+3,'dritter Pfeil zählt trotz falschem Ziehen-Alarm ('+(darts.length-nd)+')');
// 12) Nach dem Ziehen bleibt ein kleiner Rest im Bild (Einstichloch, Fussel): trotzdem leer, und der nächste Pfeil zählt
const rest=base.slice();line(rest,cx-90,cy-20,cx-80,cy-12,2,[250,60,60]);
feed(hand,1);feed(rest,60);ok(outs===no2+1&&log[log.length-1]==='ready','kleiner Rest hält „Pfeile ziehen“ nicht fest ('+(outs-no2)+', '+log[log.length-1]+')');
nd=darts.length;const d4=rest.slice();line(d4,cx,cy-103*S,cx+60,cy-103*S+70,1,[240,240,240]);line(d4,cx+60,cy-103*S+70,cx+80,cy-103*S+95,5,[40,180,230]);
feed(hand,1);feed(d4,8);ok(darts.length===nd+1,'nächster Pfeil nach dem Rest zählt');
// 13) Beim Übernehmen stecken noch Pfeile: warten, melden, nach dem Ziehen von selbst übernehmen und den nächsten Pfeil zählen. „Scheibe ist leer“ (sure) geht vor
{let t=1e6;const L=[],D=[],w=new V.Watcher(cal,{state(s){L.push(s)},dart(t){D.push(t)},takeout(){}}),fd=(img,k)=>{for(let i=0;i<k;i++)w.feed(rgba(img,6),null,t+=80)};
  fd(d2,30);ok(L.includes('voll')&&!L.includes('ready')&&!w.empty,'steckende Pfeile werden nicht als leere Scheibe übernommen');
  fd(hand,1);fd(d1,20);ok(!w.empty,'auch mit nur noch einem Pfeil nicht');
  const hs=base.map((v,i)=>((i/3|0)%W)>380?v*.45:v);fd(hs,6);ok(!w.empty,'Hand hält beim Ziehen kurz still: nicht mit aufs Leerbild');
  fd(hand,1);fd(base,20);ok(w.empty&&L[L.length-1]==='ready'&&!D.length,'nach dem Ziehen von selbst übernommen');
  fd(hand,1);fd(d1,8);ok(D.length===1,'der nächste Pfeil zählt');
  const q=new V.Watcher(cal,{state(){},dart(){},takeout(){}});q.sure=true;for(let i=0;i<6;i++)q.feed(rgba(d1,6));ok(!!q.empty,'„Scheibe ist leer“ übernimmt sofort')}
// 14) Ein Finger ruht 1,5 s am Rand der Scheibe, landet auf dem Leerbild und geht dann weg: kein Pfeil. Der erste echte Pfeil zählt, auch knapp außerhalb des Double-Rings
{const zahlen=(()=>{const o=base.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=(x-cx)/S,Y=(cy-y)/S,r=Math.hypot(X,Y);if(r<=170||r>225)continue;const f=((Math.atan2(X,Y)*180/Math.PI+369)%18)-9,q=(r-190)/9,z=Math.hypot(f/3,q),i=(y*W+x)*3,c=z<1&&z>.55?[235,232,222]:[20,19,18];for(let k=0;k<3;k++)o[i+k]=c[k]}return o})();
  const finger=(a,r)=>{const o=zahlen.slice(),p=k=>[cx+k*S*Math.sin(a),cy-k*S*Math.cos(a)],[x0,y0]=p(r),[x1,y1]=p(r+150);line(o,x0,y0,x1,y1,6,[205,150,120]);return o};
  const lauf=(...seq)=>{let t=1e6;const D=[],w=new V.Watcher(cal,{state(){},dart(t){D.push(t)},takeout(){},blind(){D.push(0)}});return seq.map(([img,k])=>{D.length=0;for(let i=0;i<k;i++)w.feed(rgba(img,6),null,t+=80);return w.empty?D.length:-1})};
  const mit=(x,y,col)=>{const o=zahlen.slice();line(o,x,y,x+18,y+14,1,[190,190,195]);line(o,x+18,y+14,x+34,y+27,5,col);return o};
  let ph=0,n=0,da=0;for(let i=0;i<12;i++){const a=i*.52+.1,r=180+i%4*7,q=lauf([finger(a,r),19],[finger(a+.1,r+15),1],[zahlen,10],[hand,1],[mit(cx+10,cy-103*S,[40,180,230]),8]);n++;if(q[0]!==0||q[2])ph++;if(q[4]===1)da++}
  ok(!ph,`Finger am Rand auf dem Leerbild: ${ph} von ${n} mit erfundenem Pfeil`);ok(da===n,`danach zählt der erste Pfeil: ${da} von ${n}`);
  let e=0;n=0;for(const col of[[235,235,240],[215,40,50],[205,150,120]])for(let i=0;i<10;i++){const a=i*.63,r=173+i%3*8;n++;const q=lauf([zahlen,8],[hand,1],[mit(cx+r*S*Math.sin(a),cy-r*S*Math.cos(a),col),10]);if(q[2])e++}
  // Schwarzer Flight vor den weißen Zahlen darf nicht als weggegangener Finger gelten
  let sw=0;for(let i=0;i<60;i++){const a=i*.41,r=168+i%7*6,A=rgba(zahlen,6),B=rgba(mit(cx+r*S*Math.sin(a),cy-r*S*Math.cos(a),[18,18,20]),6);if(V.Vision.off&&V.Vision.off(V.Vision.diff(A,B,cal),A,B,cal))sw++}ok(!sw,`schwarzer Flight vor den Zahlen: ${sw} von 60 für einen Finger gehalten`);
  ok(e>=n*.9,`erster Pfeil knapp außerhalb des Double-Rings: ${e} von ${n} gemeldet`);
  // Finger geht im selben Moment, in dem der Pfeil einschlägt: der Pfeil zählt
  let g=0;for(let i=0;i<8;i++){const a=i*.78+.2,b=a+2,q=lauf([finger(a,185),19],[hand,1],[mit(cx+120*S*Math.sin(b),cy-120*S*Math.cos(b),[215,40,50]),10]);if(q[2])g++}ok(g===8,`Pfeil im selben Moment wie der weggehende Finger: ${g} von 8`)}
// 15) Pfeil neben dem Double, der nach außen ragt: im üblichen Prüfbereich ist fast nur die Nadel zu sehen. Er zählt einmal, hält „Pfeile ziehen“ bis er weg ist, und danach beginnt die nächste Aufnahme
{const lauf=(sq)=>{let t=1e6,z=0;const L=[],w=new V.Watcher(cal,{state(s){L.push(s)},dart(t){L.push(V.hitAt(t.x,t.y).m?'FELD':'DANEBEN')},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')},hand(){L.push('HAND')}});return sq.map(([im,k])=>{L.length=0;for(let i=0;i<k;i++)w.feed(rgba(im,6),null,t+=80);return L.filter(x=>x>='A'&&x<='Z').join(' ')})};
  const pf=(b,a,r)=>{const o=b.slice(),p=k=>[cx+k*S*Math.sin(a),cy-k*S*Math.cos(a)],l=(k0,k1,w,c)=>line(o,...p(k0),...p(k1),w,c);l(r,r+32,0,[190,190,195]);l(r+32,r+76,2,[70,70,78]);l(r+76,r+100,1,[40,40,44]);return o};
  let ok1=0,ok2=0,ok3=0,n=0;for(const a of[1.45,1.6,4.75])for(const r of[176,190]){n++;const A=pf(base,a,r),B=pf(d1,a,r),q=lauf([[base,10],[hand,1],[A,50],[hand,1],[base,30]]),q2=lauf([[base,10],[hand,1],[d1,20],[hand,1],[B,50],[hand,1],[A,30],[hand,1],[base,30],[hand,1],[d1,12]]);
    if(q[2]==='DANEBEN')ok1++;if(q[4]==='GEZOGEN')ok2++;if(q2.filter(Boolean).join(' ')==='FELD DANEBEN GEZOGEN FELD')ok3++;else console.log('     ',a,r,JSON.stringify(q2))}
  ok(ok1===n,`Pfeil ragt nach außen: ${ok1} von ${n} genau einmal als daneben gemeldet`);ok(ok2===n,`danach gezogen: ${ok2} von ${n}`);ok(ok3===n,`mit einem Pfeil im Feld, erst der eine, dann der andere gezogen: ${ok3} von ${n} richtig`)}
// 16) Verwischtes Bild (Handy wackelt, stellt neu scharf): kein erfundener Pfeil. Bleibt es lange so, meldet die Kamera einmal „nicht gelesen“. Danach zählt der nächste Pfeil, steckende bleiben gezählt
{const wisch=(img,l,rund,X=0,Y=0)=>{const o=new Float32Array(img.length),N=rund?24:16;for(let i=0;i<N;i++){const q=rund?l*Math.sqrt((i+.5)/N):l*(i/(N-1)-.5),p=rund?i*2.399:.8,dx=X+q*Math.cos(p),dy=Y+q*Math.sin(p),x0=Math.floor(dx),y0=Math.floor(dy),fx=dx-x0,fy=dy-y0,cl=(v,m)=>v<0?0:v>m?m:v;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const g=(u,v)=>(cl(v,H-1)*W+cl(u,W-1))*3,a=g(x-x0,y-y0),b=g(x-x0-1,y-y0),c=g(x-x0,y-y0-1),d=g(x-x0-1,y-y0-1),j=(y*W+x)*3;for(let k=0;k<3;k++)o[j+k]+=((1-fy)*((1-fx)*img[a+k]+fx*img[b+k])+fy*((1-fx)*img[c+k]+fx*img[d+k]))/N}}return o};
  const lauf=(...sq)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(){L.push('PFEIL')},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}});return sq.map(([im,k])=>{L.length=0;for(let i=0;i<k;i++)w.feed(rgba(im,6),null,t+=140);return L.join(' ')})};
  let kurz=0,lang=0,dann=0,steckt=0,n=0;const zeig=[];for(const z of[[7,0],[7,0,2,1],[3,1],[3,1,1,1]]){n++;const v=wisch(base,...z),a=lauf([base,10],[v,20],[base,10],[hand,1],[d1,10]),b=lauf([base,10],[v,90],[base,10],[hand,1],[d1,10]),c=lauf([base,10],[hand,1],[d1,10],[wisch(d1,...z),20],[d1,10],[hand,1],[d2,10]);
    if(!a[1]&&!a[2]&&a[4]==='PFEIL')kurz++;if(b[1]==='UNKLAR')lang++;if(!b[2]&&b[4]==='PFEIL')dann++;if(c[2]==='PFEIL'&&!c[3]&&!c[4]&&c[6]==='PFEIL')steckt++;zeig.push([z,a,b,c])}
  ok(kurz===n,`kurz verwischt, leere Scheibe: ${kurz} von ${n} ohne erfundenen Pfeil, der nächste zählt`);ok(lang===n,`lange verwischt: ${lang} von ${n} genau einmal als nicht gelesen gemeldet`);ok(dann===n,`danach zählt der nächste Pfeil: ${dann} von ${n}`);ok(steckt===n,`verwischt mit steckendem Pfeil: ${steckt} von ${n} richtig`);
  if(kurz+lang+dann+steckt<4*n)for(const q of zeig)console.log('     ',JSON.stringify(q));
  // Zwei Pfeile auf einmal zählen weiter beide
  const zwei=lauf([base,10],[hand,1],[d2,12]);ok(zwei[2].match(/PFEIL/g)?.length===2,`zwei Pfeile im selben Bild: ${zwei[2]}`)}
// 17) Die Kamera ist ein wenig verrutscht. Bei wenig Licht rastet das Netz manchmal neben den Drähten ein: Dann gilt die Lage, die besser auf dem Leerbild liegt, sonst sieht die ganze Scheibe verändert aus
{const rutsch=(img,dx,dy,a=0,z=1)=>{const o=new Float32Array(img.length),c=Math.cos(a)*z,s=Math.sin(a)*z,cl=(v,m)=>v<0?0:v>m?m:v;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=cl(cx+c*(x-cx)-s*(y-cy)-dx,W-1.01),Y=cl(cy+s*(x-cx)+c*(y-cy)-dy,H-1.01),U=X|0,Q=Y|0,fx=X-U,fy=Y-Q,i=(Q*W+U)*3,j=(y*W+x)*3;for(let k=0;k<3;k++)o[j+k]=(img[i+k]*(1-fx)+img[i+3+k]*fx)*(1-fy)+(img[i+W*3+k]*(1-fx)+img[i+W*3+3+k]*fx)*fy}return o},
  licht=(img,...g)=>img.map((v,i)=>v*g[i%3]),
  lauf=(...sq)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}});return sq.map(([im,k])=>{L.length=0;for(let i=0;i<k;i++)w.feed(rgba(im,8),null,t+=140);return L.join(' ')})},
  dkl=licht(base,.5,.46,.38),dd1=licht(d1,.5,.46,.38),refine=V.Vision.refine;let schief=0,n=0,hell=0,m=0;
  // Das Einrasten liefert an einer Ecke eine Lage, die 4 bis 6 Punkte danebenliegt, so wie auf den dunklen Aufnahmen gemessen
  for(const[e,f]of[[4,2],[-5,3],[3,-5]]){n++;let an=false;V.Vision.refine=function(p,d,...z){const r=refine.call(this,p,d,...z);if(an&&d!==w.empty&&r&&r.ok){r.pts=r.pts.map((q,i)=>i?q:[q[0]+e,q[1]+f]);r.res=1}return r};
    let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}}),f1=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,8),null,t+=140)};
    f1(dkl,10);an=true;f1(rutsch(dkl,1.5,-1,.002,1.002),12);const leer=L.join(' ');f1(rutsch(licht(hand,.5,.46,.38),1.5,-1,.002,1.002),1);f1(rutsch(dd1,1.5,-1,.002,1.002),12);an=false;if(!leer&&L.join(' ')==='T20')schief++;else console.log('     ',e,f,JSON.stringify([leer,L.join(' ')]))}
  V.Vision.refine=refine;ok(schief===n,`verrutscht und falsch eingerastet: ${schief} von ${n} ohne erfundenen Pfeil, der nächste zählt einmal`);
  // Belichtung und Weißabgleich springen, während die Kamera verrutscht: kein Pfeil, kein Ziehen, der nächste Wurf zählt
  for(const g of[[1.25,1.25,1.25],[.78,.78,.78],[1.12,1,.85],[.9,1,1.18]])for(const r of[[0,0],[2,1,.002,1.003]]){m++;const q=lauf([dkl,10],[rutsch(licht(dkl,...g),...r),12],[rutsch(licht(hand,.5*g[0],.46*g[1],.38*g[2]),...r),1],[rutsch(licht(dd1,...g),...r),12],[rutsch(licht(dd1,1.06*g[0],1.06*g[1],1.06*g[2]),...r),12]);if(q.join('|')==='|||T20|')hell++;else console.log('     ',g.join('/'),r.join('/'),JSON.stringify(q))}
  ok(hell===m,`Helligkeit und Farbe springen, dunkle Scheibe: ${hell} von ${m} richtig`)}
// 18) Falsches Ziehen: Beim zweiten Pfeil war kurz noch etwas anderes verändert, das danach verschwindet. Die Pfeile stecken aber alle noch: kein „Pfeile ziehen“, der dritte zählt zur selben Aufnahme. Echtes Ziehen gilt weiter
{const lauf=(...sq)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(s){if(s==='pull')L.push('ziehen')},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}});return sq.map(([im,k])=>{L.length=0;for(let i=0;i<k;i++)w.feed(rgba(im,6),null,t+=140);return[...new Set(L)].join(' ')})},
  fleck=(img,x,y,r)=>{const o=img.slice();for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r){const k=((y+j)*W+x+i)*3;o[k]=90;o[k+1]=60;o[k+2]=140}return o},
  d3=d2.slice();line(d3,cx-118*S,cy-20*S,cx-118*S+45,cy-20*S+25,1,[240,240,240]);line(d3,cx-118*S+45,cy-20*S+25,cx-118*S+66,cy-20*S+37,5,[60,60,66]);let fest=0,n=0;
  for(const[x,y,r]of[[150,250,9],[330,110,11],[150,110,8]]){n++;const q=lauf([base,10],[hand,1],[d1,10],[hand,1],[fleck(d2,x,y,r),10],[hand,1],[d2,30],[hand,1],[d3,12],[hand,1],[d2,12],[hand,1],[base,12]);
    if(!q[6]&&/^[SDT]\d+$/.test(q[8])&&q[10]==='ziehen'&&/GEZOGEN$/.test(q[12]))fest++;else console.log('     ',x,y,r,JSON.stringify(q.filter((z,i)=>i%2===0)))}
  ok(fest===n,`falsches Ziehen, obwohl alle Pfeile stecken: ${fest} von ${n} fangen sich von selbst, der dritte Pfeil zählt`)}
// 20) Der nächste Pfeil trifft einen steckenden und schiebt ihn ein paar Millimeter weg: Der ist schon gezählt, nur der neue kommt dazu
{const neu=()=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}});return(im,k,n=4)=>{L.length=0;for(let i=0;i<k;i++)w.feed(rgba(im,n),null,t+=140);return L.join(' ')}};
  const pf=(o,X,Y,w,f,c)=>{const a=cx+X*S,b=cy-Y*S,l=r=>[a+Math.cos(-.55+w)*r,b+Math.sin(-.55+w)*r];line(o,a,b,...l(48),1,[240,240,240]);line(o,...l(48),...l(76),f,c);return o};let gut=0,m=0;
  for(const[f,x,y,w]of[[7,-3,-3,.05],[7,-4,-4,0],[7,-4,-4,.05],[7,-5,2,0],[9,-3,-3,.05],[9,-4,-4,0],[9,-4,-4,.05],[9,-5,2,0]]){m++;const s=neu();s(base,10);s(hand,1);const a=s(pf(base.slice(),-20,60,0,f,[205,60,60]),14);s(hand,1);const b=s(pf(pf(base.slice(),-20+x,60+y,w,f,[205,60,60]),60,20,0,f,[60,60,205]),14);
    if(a==='S5'&&b==='S13')gut++;else console.log('     ',f,x,y,w,a,'|',b)}
  ok(gut===m,`steckender Pfeil wird verschoben: ${gut} von ${m} zählen nur den neuen`);
// 21) Schwarzer Pfeil bei wenig Licht: Nur drei Stellen heben sich deutlich ab. Mit feinerer Schwelle ist er zu lesen, statt nur „nicht gelesen“ zu melden
  gut=m=0;for(const[X,Y,w,z]of[[-30,60,-.55,'S5'],[-70,-30,2.5,'S8']])for(const st of[3,4]){m++;const d=base.slice(),a=cx+X*S,b=cy-Y*S,l=r=>[a+Math.cos(w)*r,b+Math.sin(w)*r];line(d,a,b,...l(48),1,[255,255,255]);line(d,...l(48),...l(76),7,[255,255,255]);
    const o=base.slice();for(let i=0;i<o.length;i++)if(d[i]!==base[i])o[i]=base[i]>120?base[i]-28:base[i]+28;for(const r of[14,40,68])line(o,...l(r),...l(r+1),st,[90,95,130]);const s=neu();s(base,10,3);s(hand,1,3);const e=s(o,14,3);if(e===z)gut++;else console.log('     ',X,Y,st,z,e)}
  ok(gut===m,`schwarzer Pfeil bei wenig Licht: ${gut} von ${m} gelesen`)}
// 22) Dunkler Pfeil auf dunklem Feld bei wenig Licht, ohne dass sich im groben Bild viel regt: Er darf nicht erst bei der nächsten Nachkontrolle (gut 3 s) auffallen
{const t22=(ziel,f,n,k,vor)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push(['SDT'[h.m-1]+h.n,t-t0])},takeout(){L.push(['GEZOGEN',t-t0])},blind(){L.push(['UNKLAR',t-t0])}});let t0=0;for(let i=0;i<vor;i++)w.feed(rgba(base,n),null,t+=80);t0=t;const o=k(base.slice());for(let i=0;i<60;i++)w.feed(rgba(o,n),null,t+=80);return L};
  const dunkel=(X,Y,w,v)=>o=>{const d=base.slice(),a=cx+X*S,b=cy-Y*S,l=r=>[a+Math.cos(w)*r,b+Math.sin(w)*r];line(d,a,b,...l(40),1,[255,255,255]);line(d,...l(40),...l(70),7,[255,255,255]);for(let i=0;i<o.length;i++)if(d[i]!==base[i]&&(i/3|0)%W%2)o[i]=base[i]>120?base[i]-v:base[i]+v;return o};
  let gut=0,m=0;const Z=[];for(const[X,Y,w,z]of[[70,-22,.6,'S10'],[-70,-30,2.5,'S8']])for(const n of[4,8])for(const vor of[17,26,33]){m++;const q=t22(z,0,n,dunkel(X,Y,w,31),vor);if(q.length===1&&q[0][0]===z&&q[0][1]<=600)gut++;Z.push(q[0]?.[1]??-1);if(process.env.LAUT)console.log('     ',z,n,vor,JSON.stringify(q))}
  ok(gut===m,`dunkler Pfeil ohne Bewegung: ${gut} von ${m} nach höchstens 0,6 s gezählt (${Z.join(' ')} ms)`);
// 23) Dieselbe Kontrolle darf nichts erfinden: langsam wandernder Schatten, Licht wird langsam dunkler, nur Rauschen
  let erf=0;for(const n of[6,14,24])for(const art of[0,1,2]){let t=1e6;const w=new V.Watcher(cal,{state(){},dart(){erf++},takeout(){erf++},blind(){erf++;if(process.env.LAUT)console.log('     unklar',n,art)}});for(let i=0;i<110;i++){const o=base.slice();if(i>12)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*3,g=art===1?1-.0025*(i-12):art===2?1-.3*Math.max(0,1-Math.hypot(x-60-i*3,y-180)/70):1;o[k]*=g;o[k+1]*=g;o[k+2]*=g}w.feed(rgba(o,n),null,t+=80)}}
  ok(erf===0,`Schatten, schwindendes Licht und Rauschen: ${erf} erfundene Meldungen`)}
// 24) „Pfeil steckt“: Jeder Wurf meldet sich vor der Zahl, auch wenn der Arm oft im Bild war. Kommt keine Zahl (Pfeil fällt wieder heraus), folgt „verworfen“, sonst nie
{const lauf=sq=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(){L.push('Z')},takeout(){L.push('G')},blind(){L.push('U')},steckt(){L.push('s')},verworfen(){L.push('v')}});for(const[im,k]of sq)for(let i=0;i<k;i++)w.feed(rgba(im,6),null,t+=80);return L.join('')};
  const a=lauf([[base,12],[hand,2],[d1,14],[hand,3],[d2,14]]),b=lauf([[base,12],[hand,2],[base,14],[hand,2],[base,14],[hand,2],[base,14],[hand,2],[d1,14]]),c=lauf([[base,12],[hand,1],[d1,3],[hand,1],[base,14]]);
  const d=lauf([[base,14],[hand,6],[d1,14],[hand,7],[d2,14]]);ok(d==='sZsZ',`Pfeil steckt: auch wenn die Hand davor kurz stillhält (${d})`);
  ok(a==='sZsZ'&&/sZ$/.test(b)&&!/v/.test(b),`Pfeil steckt: vor jeder Zahl gemeldet (${a}, nach viel Arm ${b})`);ok(/^sv/.test(c)&&!/Z/.test(c),`Pfeil fällt heraus: als verworfen gemeldet (${c})`)}
// 25) Ein Pfeil wird ohne Bewegung erst nach und nach sichtbar, weil Licht oder Schärfe sich noch ändern: nicht halb sichtbar falsch lesen, sondern einmal und richtig
{const lauf=(bild,k,n,vor)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('GEZOGEN')},blind(){L.push('UNKLAR')}});for(let i=0;i<vor+k+60;i++){const im=bild(Math.max(0,Math.min(1,(i-vor)/k)),i);w.feed(rgba(im,n),null,t+=80)}return L.join(' ')},misch=(A,B,q)=>A.map((v,i)=>v+(B[i]-v)*q);
  // Auch die regelmäßige Nachkontrolle darf ihn nicht halb lesen, egal wann sie kommt, auch neben einem steckenden Pfeil
  const bei=(o,X,Y)=>{const d=o.slice(),x=cx+X*S,y=cy-Y*S;line(d,x,y,x+42,y+49,1,[240,240,240]);line(d,x+42,y+49,x+62,y+74,5,[40,180,230]);return d},eins=bei(base,-70,-30);
  let gut=0,m=0;for(const[X,Y,z]of[[0,130,'S20'],[-20,60,'S5'],[20,50,'S1']])for(const vor of[16,25,33])for(const k of[6,15,25]){m++;const q=lauf(x=>misch(base,bei(base,X,Y),x),k,6,vor);if(q===z)gut++;else console.log('     ',z,vor,k,q)}
  for(const vor of[40,47,55]){m++;const q=lauf((x,i)=>i<8?base:misch(eins,bei(eins,20,50),x),15,6,vor);if(q==='S8 S1')gut++;else console.log('     neben S8',vor,q)}
  ok(gut===m,`Pfeil wird langsam sichtbar: ${gut} von ${m} zählen einmal und richtig`);
// 26) Ohne neuen Pfeil: Licht wird langsam heller oder dunkler. Mit leerer Scheibe und mit steckendem Pfeil zählt nichts dazu
  let erf=0;m=0;for(const n of[6,14])for(const k of[8,25,60])for(const[g,f]of[[.6,1],[1,.6]])for(const st of[0,1]){m++;const hell=(o,x)=>o.map(v=>v*(g+(f-g)*x));   // nie heller als das Bild selbst: Was im Weiß untergeht, kann keine Kamera sehen
    const q=lauf((x,i)=>hell(st&&i>=8?d1:base,x),k,n,26).split(' ').filter(Boolean);if(q.length!==st){erf++;console.log('     ',n,k,f,st,q.join(' '))}}
  ok(erf===0,`Licht wird langsam heller oder dunkler: ${erf} von ${m} mit erfundener Meldung`)}
// 27) Gelernte Pfeilgröße: Nach Pfeilen, die über den Rand hinausragen und darum klein zu sehen sind, zählt ein normaler Pfeil weiter einmal. Zwei auf einmal bleiben zwei
{const pf=(o,X,Y,w,l=76)=>{const a=cx+X*S,b=cy-Y*S,p=r=>[a+Math.cos(w)*r,b+Math.sin(w)*r];line(o,a,b,...p(48),1,[240,240,240]);line(o,...p(48),...p(l),7,[205,60,160]);return o},leer=()=>base.slice(),
  klein=[pf(leer(),-166,0,3.14),pf(leer(),-166,-3,3.1)],lauf=(bilder,k)=>{let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){},blind(){L.push('UNKLAR')}});const s=(im,n)=>{for(let i=0;i<n;i++)w.feed(rgba(im,6),null,t+=140)};s(base,10);return bilder.map(im=>{L.length=0;s(hand,1);s(im,k);const r=L.join(' ');s(hand,1);s(base,12);return r})};
  const q=lauf([...klein,d1,d1,pf(leer(),40,60,-.4)],30);ok(q.slice(2).join('|')==='T20|T20|S18',`normaler Pfeil nach kleinen zählt einmal (${q.join(' | ')})`);
  const z=lauf([...klein,pf(pf(leer(),-70,-52,.6),60,60,.9),pf(pf(leer(),-7,103,.75),7,103,.75)],30).slice(2).map(x=>x.split(' ').sort().join(' '));ok(z[0]==='S16 S18'&&z[1]==='T20 T20',`zwei Pfeile auf einmal bleiben zwei (${z.join(' | ')})`)}
// 28) Beim Lernen der leeren Scheibe steht jemand davor. Erst wenn sie zu sehen ist, geht es los, dann zählt gleich der erste Pfeil. Eine Scheibe, auf der man keine Farben sieht, wird trotzdem irgendwann bereit
{const davor=(b,a=.95)=>base.map((v,i)=>{const x=(i/3|0)%W,y=i/3/W|0;return x>W*(.5-b/2)&&x<W*(.5+b/2)&&y<H*.98?v*(1-a)+[60,50,45][i%3]*a:v}),grau=o=>o.map((v,i)=>{const j=i-i%3;return(o[j]+o[j+1]+o[j+2])/3*.25});
  const lauf=(vor,n,frei,bilder)=>{let t=1e6,Z='';const L=[],w=new V.Watcher(cal,{state(s){Z=s},farblos(){L.push('Hinweis')},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){},blind(){}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=140)};s(vor,n);const z=Z;s(frei,12);for(const im of bilder)s(im,10);return[z,L.join(' ')]};
  for(const[b,n]of[[.8,6],[.8,20],[.8,60],[.55,6]]){const[z,l]=lauf(davor(b),n,base,[d1]);ok((z!=='ready'||n>40)&&l===(n>40?'Hinweis T20':'T20'),`beim Lernen steht jemand davor (${Math.round(b*100)} % der Breite, ${n} Bilder): erst ${z}, dann ${l}`)}
  // Karls Fall: Jemand steht so lange davor, dass ohne Farben gelernt wird. Inzwischen steckt ein Pfeil, den der Spieler selbst eingetragen hat. Er darf weder aufs Leerbild noch noch einmal gezählt werden
  {let t=1e6,Z='';const L=[],w=new V.Watcher(cal,{state(s){Z=s},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){},blind(){}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=140)};
   s(davor(.8),60);s(d1,20);ok(!L.length&&Z==='voll',`steckt schon ein Pfeil, wenn der Weg frei wird: nichts gezählt, nicht gelernt (${Z}, ${L})`);s(base,14);ok(Z==='ready','nach dem Ziehen bereit');s(d1,10);ok(L.join()==='T20',`danach zählt der nächste Pfeil (${L})`)}
  const g=grau(base),gl=lauf(g,45,g,[grau(d1)]);ok(gl[0]==='ready'&&gl[1]==='Hinweis T20',`Scheibe ohne erkennbare Farben wird nach ein paar Sekunden trotzdem bereit, sagt es und zählt (${gl})`);const g2=lauf(g,6,g,[]);ok(g2[0]==='ready',`auf dieser Scheibe wird danach nicht noch einmal gewartet (${g2[0]})`)}
// 31) Das Handy wackelte beim Merken der leeren Scheibe nach, das Leerbild passt an den Drähten nicht genau. Ohne dass sich etwas bewegt, sieht die Nachkontrolle viele kleine Krümel, aber keinen Fleck: nichts melden, neu merken, der nächste Pfeil zählt
{const krumm=(b,k,sa)=>{const o=b.slice();let r=sa;const z=()=>(r=(r*48271)%2147483647)/2147483647;for(let i=0;i<k;i++){const a=z()*6.283,R=[99,107,162][i%3]*S,x0=Math.round(cx+Math.cos(a)*R)-2,y0=Math.round(cy+Math.sin(a)*R)-2;for(let y=0;y<5;y++)for(let x=0;x<5;x++)for(let c=0;c<3;c++){const j=((y0+y)*W+x0+x)*3+c;o[j]=b[j]>120?b[j]-70:b[j]+70}}return o};
  // Zustand wie am Handy: Die Scheibe ist gemerkt, umgerechnet (softE), die Kamera sieht sie jetzt ein wenig anders, und bewegt hat sich nichts
  const lauf=(bild,dann)=>{let t=1e6,Z='';const L=[],w=new V.Watcher(cal,{state(s){Z=s},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('gezogen')},blind(){L.push('UNKLAR')}}),s=(f,k)=>{for(let i=0;i<k;i++)w.feed(rgba(f,6),null,t+=77)};
    s(bild,6);w.empty=w.refI=rgba(base,2);w.softE=w.softR=true;s(bild,60);L.push('/');s(dann,14);return L.join(' ')+' '+Z};
  let gut=0,m=0,unk=0;for(const k of[14,20,30])for(const sa of[11,22,33,44]){m++;const r=lauf(krumm(base,k,sa),krumm(d1,k,sa));if(/UNKLAR/.test(r))unk++;if(r==='/ T20 ready')gut++;else console.log('     ',k,sa,r)}
  // Zwei Muster liest die Kamera wie bisher als Pfeil. Das bleibt so, denn genauso sieht ein dünner Pfeil aus, der schon vor dem ersten ruhigen Bild steckte (Fall 32)
  ok(!unk&&gut>=10,`Leerbild passt nicht genau: ${unk} von ${m} mit falschem „unklar“, in ${gut} kommt gar nichts und der nächste Pfeil zählt`);
  // Steckt wirklich ein Pfeil und niemand hat die Bewegung gesehen, darf er dabei nicht verschwinden, auch ein dunkler nicht
  let da=0;m=0;for(const k of[0,14,30])for(const f of[1,.5,.35]){m++;const p=base.map((v,i)=>v+(d1[i]-v)*f),r=lauf(krumm(p,k,11),base);if(/^(T20|UNKLAR)/.test(r))da++;else console.log('     Pfeil',f,k,r)}
  ok(da===m,`Pfeil ohne gesehene Bewegung: ${da} von ${m} gezählt oder gemeldet`)}
// 32) Dieselben Krümel, dann ein dünner Pfeil, dessen Bewegung niemand sieht: Er darf nie still im Leerbild verschwinden, und keiner der 54 Würfe darf schlechter gelesen werden als vor der Änderung an Fall 31
{const krumm=(b,k,sa)=>{const o=b.slice();let r=sa;const z=()=>(r=(r*48271)%2147483647)/2147483647;for(let i=0;i<k;i++){const a=z()*6.283,R=[99,107,162][i%3]*S,x0=Math.round(cx+Math.cos(a)*R)-2,y0=Math.round(cy+Math.sin(a)*R)-2;for(let y=0;y<5;y++)for(let x=0;x<5;x++)for(let c=0;c<3;c++){const j=((y0+y)*W+x0+x)*3+c;o[j]=b[j]>120?b[j]-70:b[j]+70}}return o};
  const pfeil=(x,y,c,w,fw,l)=>{const o=base.slice(),X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+l,Y+l,w,c);line(o,X+l,Y+l,X+l*1.35,Y+l*1.4,fw,c);return o},feld=(x,y)=>{const h=V.hitAt(x,y);return'-DT'[h.m-1]+h.n};
  // So oft lag der Stand vorher richtig, je 3 Stellen: Pfeil steckt schon vor dem ersten ruhigen Bild, Wurf 0,2 s und 1,5 s nach dem Merken
  const vorher={'schwarz dünn':[0,0,0],'schwarz mittel':[0,0,0],'schwarz kräftig':[3,3,3],'grau dünn':[2,2,2],'grau mittel':[2,2,1],'grau kräftig':[3,3,3]},merk=seed;let still=0,schlechter=0,m=0;
  for(const[cn,c]of[['schwarz',[10,10,10]],['grau',[50,50,52]]])for(const[wn,...q]of[['dünn',0,1,34],['mittel',0,2,40],['kräftig',1,3,40]])[0,2,20].forEach((wart,i)=>{let gut=0;for(const[x,y]of[[0,60],[18,55],[-62,-22]]){m++;seed=7;let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(p){L.push(feld(p.x,p.y))},takeout(){},blind(){L.push('?')}}),lauf=(im,k)=>{for(let n=0;n<k;n++)w.feed(rgba(im,5),null,t+=77)};
      const leer=krumm(base,20,11);lauf(leer,6);w.empty=w.refI=rgba(base,2);w.softE=w.softR=true;lauf(leer,wart);lauf(krumm(pfeil(x,y,c,...q),20,11),48);if(!L.length){still++;console.log('     still:',cn,wn,wart,feld(x,y))}else if(L[0]===feld(x,y))gut++}
    if(gut<vorher[cn+' '+wn][i]){schlechter++;console.log('     ',cn,wn,wart,gut,'statt',vorher[cn+' '+wn][i])}});
  seed=merk;ok(!still&&!schlechter,`Dünne Pfeile neben einem unpassenden Leerbild: ${m-still} von ${m} gemeldet, ${schlechter} von 18 Gruppen schlechter gelesen als vorher`)}
// 35) Ein Pfeil kam mit aufs Leerbild und wird danach gezogen. Kann der Farbvergleich der Felder nichts dazu sagen (echte Fälle), entscheidet das Bild von vor der Aufnahme: gezogen, kein neuer Wurf.
// Gegenprobe: Ein neuer Pfeil genau dort, wo eben einer steckte, zählt
{const merk=seed,X=cx+18*S,Y=cy-55*S,o=base.slice();line(o,X,Y,X+42,Y+42,1,[0,0,0]);const einer=o.map((v,i)=>base[i]+Math.max(-24,Math.min(24,v-base[i]))*(i%3===2?-2.5:2.5)),beide=d1.map((v,i)=>v+einer[i]-base[i]),hell=f=>x=>x.map(v=>v*f),hand=base.map((v,i)=>{const x=(i/3|0)%W,y=i/3/W|0;return x>W*.4&&x<W*.6&&y>H*.3?[60,50,45][i%3]:v});
  const lauf=(folge,stumm)=>{seed=7;let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){L.push('-DT'[V.hitAt(q.x,q.y).m-1]+V.hitAt(q.x,q.y).n)},takeout(){L.push('gezogen')},blind(){L.push('UNKLAR')}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=77)},{gone,off}=V.Vision;
    if(stumm){V.Vision.gone=()=>9;V.Vision.off=()=>false}s(base,12);for(const f of folge){L.push('/');s(hand,2);s(f,45)}V.Vision.gone=gone;V.Vision.off=off;return L.join(' ').split('/').slice(1).map(q=>q.trim())};
  for(const f of[1,.93]){const g=hell(f),a=lauf([d1,beide,einer,g(base)],true);ok(a[2]==='gezogen'&&a[3]==='gezogen',`Zuletzt gezogener Pfeil, Licht ${f*100} %: kein neuer Wurf (${a.join(' / ')})`)}
  // Karls Ablauf: Einer steckt unbemerkt mit auf dem Leerbild, ein anderer zählt, beide werden nacheinander gezogen. Trifft der nächste genau die alte Stelle, zählt er
  // Am Rand kann der Farbvergleich beim neuen Pfeil nichts sagen (stumm): Er zählt trotzdem
  for(const stumm of[0,1]){seed=7;let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){L.push('-DT'[V.hitAt(q.x,q.y).m-1]+V.hitAt(q.x,q.y).n)},takeout(){L.push('gezogen')},blind(){L.push('UNKLAR')}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=77)},{gone,off}=V.Vision;
    s(base,12);w.empty=w.refI=rgba(d1,4);w.lb=null;w.lg=[];for(const[i,f]of[d1.map((v,i)=>v+einer[i]-base[i]),d1,base,d1].entries()){L.push('/');s(hand,2);if(stumm&&i===3){V.Vision.gone=()=>9;V.Vision.off=()=>false}s(f,45)}V.Vision.gone=gone;V.Vision.off=off;const c=L.join(' ').split('/').slice(1).map(q=>q.trim());
    ok(/\d/.test(c[0])&&c[1]==='gezogen'&&!/\d/.test(c[2])&&c[3]==='T20',`Neuer Pfeil genau dort, wo einer unbemerkt steckte, zählt${stumm?', auch am Rand':''} (${c.join(' / ')})`)}
  const b=lauf([d1,base,d1,base,einer]);ok(b[0]==='T20'&&b[1]==='gezogen'&&b[2]==='T20'&&b[3]==='gezogen'&&/\d|UNKLAR/.test(b[4]),`Neuer Pfeil an derselben Stelle zählt weiter (${b.join(' / ')})`);seed=merk}
// 36) Karls sieben Abläufe, nachgezeichnet: Ein alter Pfeil steckt unbemerkt auf dem Leerbild, ein zweiter zählt, beide werden einzeln gezogen, dann trifft ein neuer die alte Stelle. Er zählt, in der Mitte und am Rand.
// Dass der alte weg ist, wird vorgegeben (gone), beim neuen entscheidet der Wächter selbst: Am Rand kann der Farbvergleich dann nichts sagen. Der Blick neben die Scheibe (rand) ist hier aus, er hat eigene Tests
{const merk=seed,gone=V.Vision.gone,pf=(o,x,y,c)=>{const X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+60*S,Y+70*S,1,[240,240,240]);line(o,X+60*S,Y+70*S,X+80*S,Y+95*S,5,c);return o},hand=base.map((v,i)=>{const x=(i/3|0)%W,y=i/3/W|0;return x>W*.4&&x<W*.6&&y>H*.3?[60,50,45][i%3]:v});
  for(const[x,y]of[[-60,40],[10,103],[100,20],[-100,-35],[10,168],[150,-60],[122,-85]])for(const c of[[40,180,230],[25,25,25]]){seed=7;let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){L.push(V.hitAt(q.x,q.y).n+((q.conf||0)<=.5?'?':''))},takeout(){L.push('gezogen')},blind(){L.push('unklar')}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=77)},
    alt=pf(base.slice(),x,y,c),beide=pf(alt.slice(),-40,-20,[40,180,230]);s(base,12);w.empty=w.refI=rgba(alt,4);w.rand=()=>{};w.lb=null;w.lg=[];for(const[i,f]of[beide,alt,base,pf(base.slice(),x+1,y,c)].entries()){L.push('/');s(hand,2);if(i===2)V.Vision.gone=()=>.1;s(f,40);V.Vision.gone=gone}
    const q=L.join(' ').split('/').slice(1).map(z=>z.trim());ok(/\d/.test(q[0])&&q[1]==='gezogen'&&/\d|unklar/.test(q[3]),`Neuer Pfeil an alter Stelle (${x}|${y}, ${c[1]>99?'hell':'dunkel'}) geht nicht verloren (${q.join(' / ')})`)}seed=merk}
// 37) Mehrere in einem Zug: Einer steckt unbemerkt schon auf dem Leerbild, ein oder zwei zählen, dann werden alle auf einmal gezogen. Die leere Stelle des unbemerkten ist kein Wurf, und der nächste Pfeil zählt.
// Gegenprobe: Der nächste fliegt sofort nach dem Ziehen, bevor die Kamera die leere Scheibe gesehen hat. Er darf nicht als gezogen gelten, auch ein dunkler nicht
{const merk=seed,pf=(o,x,y,c)=>{const X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+60*S,Y+70*S,1,c);line(o,X+60*S,Y+70*S,X+80*S,Y+95*S,5,c);return o},hell=[40,180,230],dunkel=[25,25,25],hand=base.map((v,i)=>{const x=(i/3|0)%W,y=i/3/W|0;return x>W*.4&&x<W*.6&&y>H*.3?[60,50,45][i%3]:v});
  const lauf=(leer,F)=>{seed=7;let t=1e6;const L=[],w=new V.Watcher(cal,{state(){},dart(q){L.push(V.hitAt(q.x,q.y).n+((q.conf||0)<=.5?'?':''))},takeout(){L.push('gezogen')},blind(){L.push('unklar')}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=77)};
    s(base,12);w.empty=w.refI=rgba(leer,4);w.lb=null;w.lg=[];for(const f of F){L.push('/');s(hand,2);s(f,34)}return L.join(' ').split('/').slice(1).map(z=>z.trim())};
  let erf=0,weg=0,sofort=0,m=0;for(const[x,y]of[[-60,40],[10,103],[90,20],[-100,-35],[40,-80]])for(const c of[hell,dunkel])for(const zwei of[0,1]){m++;const wo=y<0?[-40,40]:[-40,-90],alt=pf(base.slice(),x,y,c),A=pf(alt.slice(),...wo,c),B=pf(A.slice(),-130,-20,c),neu=pf(base.slice(),20,-40,c),wer=`(${x}|${y}, ${c===hell?'hell':'dunkel'}, ${zwei+2} auf einmal)`;
    let q=lauf(alt,[A,...zwei?[B]:[],base,neu]),z=q[q.length-2];if(!/gezogen/.test(z)||/\d|unklar/.test(z)){erf++;console.log('     erfunden',wer,q.join(' / '))}if(!/\d/.test(q[q.length-1])){weg++;console.log('     danach verloren',wer,q.join(' / '))}
    q=lauf(alt,[A,...zwei?[B]:[],neu]);if(!/\d|unklar/.test(q[q.length-1])){sofort++;console.log('     sofort danach verloren',wer,q.join(' / '))}}
  seed=merk;ok(!erf,`Mehrere in einem Zug, einer war unbemerkt: ${erf} von ${m} mit erfundenem Wurf`);ok(!weg,`der nächste Pfeil zählt danach: ${m-weg} von ${m}`);ok(!sofort,`auch einer, der sofort nach dem Ziehen kommt: ${m-sofort} von ${m} gemeldet`)}
// 38) Zwei Lesungen aus einem Bild landen nach der KI an derselben Stelle: Das ist ein Pfeil. Er zählt einmal, nach einem zweiten wird gefragt, und der nächste echte zählt noch
{const merk=seed,pf=(o,x,y,c=[40,180,230],dx=60,dy=70)=>{const X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+dx*S,Y+dy*S,1,[240,240,240]);line(o,X+dx*S,Y+dy*S,X+(dx+20)*S,Y+(dy+25)*S,5,c);return o},K0=globalThis.KI;
  const lauf=(ki,F)=>{seed=7;let t=1e6,n=0;globalThis.KI={ms:0,pruef(q){ki?.(q,n++)}};const L=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('gezogen')},blind(){L.push('unklar')}}),s=(im,k)=>{for(let i=0;i<k;i++)w.feed(rgba(im,6),null,t+=77)};w.sure=true;s(base,12);for(const f of F){L.push('/');s(hand,2);s(f,14)}return L.join(' ')};
  const zwei=pf(pf(base.slice(),0,103),-60,-30),drei=pf(zwei.slice(),100,40),nah=pf(pf(base.slice(),0,103),14,103,[230,200,40],70,50);
  let r=lauf(null,[zwei]);ok(/^\/ \S+ \S+$/.test(r)&&!/unklar/.test(r),`zwei Pfeile zugleich, weit auseinander: beide zählen (${r})`);
  let e=null;r=lauf((q,n)=>{if(!n)e=[q.x,q.y];else if(n===1){q.x=e[0]+.6;q.y=e[1]}},[zwei,drei]);ok(/^\/ \d*[SDT]\d+ unklar \/ [SDT]\d+$/.test(r),`beide Lesungen rücken an dieselbe Stelle: einer zählt, nach dem zweiten wird gefragt, der nächste zählt (${r})`);
  r=lauf(null,[nah]);ok(r.split(' ').length===3,`zwei echte dicht nebeneinander: keiner geht verloren (${r})`);
  for(const d of[5,8,11]){r=lauf(null,[pf(pf(base.slice(),0,103),d,103,[230,200,40],75,45)]);ok(/^\/ \S+ \S+$/.test(r),`zwei echte, Spitzen ${d} mm auseinander: beide gezählt oder nach dem zweiten gefragt (${r})`)}globalThis.KI=K0;seed=merk}
// 39) Das Handy schwingt leise weiter: einzelne ruhige Bilder, dann wieder Unruhe. Früher begann das Warten mit jedem ruhigen Bild neu, Pfeile und Ziehen kamen erst, wenn es stand
{const merk=seed,mm=Math.sqrt(cal.area/90792);
  // Die Kamera liest Zeile für Zeile: Beim Schwingen sind die Zeilen verschieden weit versetzt. z ist der Rest in mm, der sich nicht zurückrechnen lässt, dx und dy (mm) verschieben das ganze Bild.
  // An Drähten und Sisal bleibt davon ein Flimmern, das die glatte gemalte Scheibe nicht zeigt: fl Stellen an den Feldgrenzen werden abwechselnd heller und dunkler, jedes fünfte Bild ist ruhig.
  // Maß genommen an echten Aufnahmen: Rest in 94 Bildern höchstens 0,25 mm. Beim nachgestellten Schwingen damit je nach Aufnahme 32 bis 64 % der Bilder unruhig, in neun von zehn höchstens 0,4 bis 0,9 % der Stellen
  const rand=[];for(let y=8;y<H-8;y+=2)for(let x=8;x<W-8;x+=2){const i=(y*W+x)*3;if(Math.hypot(x-cx,y-cy)<170*S&&Math.abs(base[i+1]-base[i+4])+Math.abs(base[i+1]-base[i+1+W*3])>60)rand.push(i)}
  const stell=[];for(const i of rand)if(stell.every(k=>Math.max(Math.abs((i/3|0)%W-(k/3|0)%W),Math.abs((i/3/W|0)-(k/3/W|0)))>=11))stell.push(i);let bild=0;
  const schieb=(im,dx,dy,z,fl)=>{const o=new Float32Array(im.length);for(let y=0;y<H;y++){const X=(dx+z/.947*Math.sin(y*6.3/H))*mm,v=Math.max(0,Math.min(H-1.001,y+dy*mm)),Q=v|0,b=v-Q;for(let x=0;x<W;x++){const u=Math.max(0,Math.min(W-1.001,x+X)),U=u|0,a=u-U,i=(Q*W+U)*3,j=(y*W+x)*3;for(let c=0;c<3;c++)o[j+c]=(im[i+c]*(1-a)+im[i+3+c]*a)*(1-b)+(im[i+W*3+c]*(1-a)+im[i+W*3+3+c]*a)*b}}
    for(let n=0;n<fl;n++){const i=stell[n*7%stell.length],h=(n+bild)%2?-45:45;for(let q=-3;q<4;q++)for(let p=-3;p<4;p++){const k=i+(q*W+p)*3;o[k]+=h;o[k+1]+=h;o[k+2]+=h}}return o};
  const pf=(o,x,y,dx=60,dy=70)=>{const X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+dx*S,Y+dy*S,1,[240,240,240]);line(o,X+dx*S,Y+dy*S,X+(dx+20)*S,Y+(dy+25)*S,5,[40,180,230]);return o};
  const lauf=(F,z,fl)=>{seed=7;let t=1e6,ab=0;const L=[],M=[],w=new V.Watcher(cal,{state(){},dart(q){const h=V.hitAt(q.x,q.y);L.push([h.m?'SDT'[h.m-1]+h.n:'0',t-ab])},takeout(){L.push(['gezogen',t-ab])},blind(){L.push(['unklar',t-ab])}});w.sure=true;
    const s=(im,n,wi)=>{for(let i=0;i<n;i++){const T=2*Math.PI*3.3*t/1000;w.feed(rgba(wi?schieb(im,1.3*Math.sin(T),.8*Math.sin(T),z*Math.cos(T),++bild%5?fl:0):im,6),null,t+=77);if(wi)M.push(w.last.mv/w.last.n*100)}};
    s(base,12);for(const f of F){L.push(["/",0]);s(hand,2);ab=t;s(f,40,1)}M.sort((a,b)=>a-b);return{L,un:M.filter(x=>x>.3).length/M.length,m9:M[M.length*.9|0],mx:M[M.length-1]}};
  const e1=pf(base.slice(),0,103),e2=pf(e1.slice(),-60,-30),e3=pf(e2.slice(),115,45),n1=pf(base.slice(),-40,60);
  const F=[base,e1,e2,e3,base,n1],soll=[,'T20','S8','S13','gezogen','S12'],teile=L=>{const o=[];for(const q of L)if(q[0]==='/')o.push([]);else o[o.length-1].push(q);return o};
  let r=lauf(F,.28,20),o=teile(r.L);ok(r.un>.3&&r.un<.7&&r.m9>.4&&r.m9<.9,`schwingt wie echt: ${Math.round(r.un*100)} % der Bilder unruhig, neun von zehn bis ${r.m9.toFixed(2)} % der Stellen`);
  ok(!o[0].length,`leere Scheibe schwingt: nichts gemeldet (${JSON.stringify(o[0])})`);
  for(let i=1;i<6;i++){const z=o[i].filter(q=>q[0]!=='unklar');ok(z.length===1&&z[0][0]===soll[i]&&z[0][1]<1000,`${i===4?'Ziehen':i===5?'der Nächste wirft':i+'. Pfeil'}, während das Handy schwingt: ${soll[i]} unter 1 s (${JSON.stringify(z)})`)}
  console.log('     dabei zusätzlich nachgefragt: '+o.flat().filter(q=>q[0]==='unklar').length+' mal');
  // Bekannte Grenze, zählt nicht als bestanden: Zeilen mehr als zehnmal so weit versetzt wie im schlimmsten echten Bild. Dann kommt manches spät, fehlt oder ist erfunden
  r=lauf(F,3.2,0);o=teile(r.L);console.log('GRENZE überharter Fall (3,2 mm), nicht gewertet: '+o.map((q,i)=>(soll[i]||'leer')+' -> '+(q.map(z=>z[0]+' nach '+z[1]+' ms').join(', ')||'nichts')).join(' | '));
seed=merk}
// 29) Licht geht an (Karls Fälle): Dunkel gelernt, eine Hand steht davor, Licht an. Die Ausrichtung folgte der Hand, das Netz wanderte mit, das Spiel stand. Und: Dunkel gelernt, Pfeil steckt, Licht an. Das galt als gezogen, und beim echten Ziehen zählte ein erfundener Pfeil
{const dk=o=>o.map(v=>v*.25),wurf=(b,x,y,a=1,dx=60,dy=70)=>{const o=b.slice(),X=cx+x*S,Y=cy-y*S;line(o,X,Y,X+dx,Y+dy,1,[240,240,240]);line(o,X+dx,Y+dy,X+dx+20,Y+dy+25,5,[40,180,230]);return o.map((v,k)=>b[k]+(v-b[k])*a)};
  const hand=b=>b.map((v,i)=>{const x=(i/3|0)%W,y=i/3/W|0;return x>W*.1&&x<W*.9&&y<H*.98?v*.05+[57,47.5,43][i%3]:v});
  const lauf=F=>{let t=1e6,Z='';const L=[],w=new V.Watcher(cal,{state(s){Z=s},farblos(){},dart(q){const h=V.hitAt(q.x,q.y);L.push('SDT'[h.m-1]+h.n)},takeout(){L.push('gezogen')},blind(){L.push('?')}});for(const[im,k]of F){for(let i=0;i<k;i++)w.feed(rgba(im,4),null,t+=140);L.push('/')}return L.join(' ')+' '+Z+' Netz '+(V.Vision.verify(w.cal,rgba(base,4))??0).toFixed(2)};
  const t20=wurf(base,0,103);for(const n of[6,20,40]){const r=lauf([[dk(base),45],[hand(dk(base)),n],[base,40],[t20,14],[base,20]]);ok(r==='/ / / T20 / gezogen / ready Netz 1.00',`dunkel gelernt, Hand davor (${n} Bilder), Licht an: Scheibe bleibt gefunden, der Pfeil zählt (${r})`)}
  for(const[d,soll]of[[.3,'/ / / S16 / gezogen / T20 / ready Netz 1.00'],[1,'/ T20 / / S16 / gezogen / T20 / ready Netz 1.00']]){const P=wurf(base,0,103,d),r=lauf([[dk(base),45],[dk(P),14],[P,40],[wurf(P,-60,-60,1,50,60),14],[base,20],[t20,12]]);ok(r===soll,`Licht geht an, während ein Pfeil steckt (${d<1?'im Dunkeln übersehen':'gezählt'}): nicht gezogen, nichts erfunden (${r})`)}
  // Danach darf die Kamera nie auf die leere Scheibe warten, ohne sie zu erkennen: Das Licht geht wieder aus oder wird anders, oder im Hellen ist ein Fleck zu sehen, der wie ein Pfeil aussieht
  const mal=(o,f)=>o.map(v=>v*f),fl=o=>o.map((v,i)=>{const p=i/3|0,X=(p%W-cx)/S,Y=(cy-(p/W|0))/S;return Math.abs(X+75)<7.5&&Math.abs(Y-20)<7.5?[250,250,240][i%3]:v});
  for(const f of[.25,.18,.12,.5]){const r=lauf([[dk(base),45],[dk(t20),14],[t20,40],[mal(t20,f),30],[mal(base,f),60],[base,40],[t20,14]]);ok(/^\/ T20 \/ \/ (\/ gezogen|\/ \/ gezogen|gezogen \/) (\/ )*T20 \/ ready Netz 1.00$/.test(r),`Licht an und dann ${f}: das Ziehen wird erkannt, der nächste Pfeil zählt (${r})`)}
  {const sch=o=>o.map((v,i)=>{const p=i/3|0,x=p%W,y=p/W|0;return o[(y*W+Math.max(0,x-24))*3+i%3]}),r=lauf([[dk(base),45],[dk(t20),14],[t20,40],[sch(t20),30],[sch(dk(t20)),90],[sch(dk(base)),40],[sch(dk(t20)),14]]);
   ok(/^\/ T20 \/ \/ \/ \/ gezogen \/ T20 \/ ready/.test(r),`Licht an, Handy 27 mm versetzt, Licht aus: nach zehn Sekunden geht es weiter (${r})`)}
  const r=lauf([[dk(base),45],[dk(t20),14],[fl(t20),40],[fl(base),60],[fl(wurf(base,0,103)),14]]);ok(r==='/ T20 / / gezogen / T20 / ready Netz 1.00',`Fleck, der wie ein Pfeil aussieht: das Ziehen wird trotzdem erkannt (${r})`)}
console.log(fails?fails+' Fehler':'alles ok');process.exit(fails?1:0);
