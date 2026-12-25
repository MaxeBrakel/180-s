/* 180's – Der Moment, in dem die Kamera die Scheibe erkennt. Nur Anzeige: liest Cam.pts und zeichnet auf einer eigenen Ebene über dem Kamerabild.
   Gelesen werden die Pfeile aus `work`, dort kommt hiervon nie etwas hin. Nichts wartet auf die Animation, jeder Tipp bricht sie ab. */
(()=>{
const F={gelb:'#ffc44d',mint:'#4fd6a0',himmel:'#7cc0ff',flieder:'#c0a4ff',rot:'#dc343c',weiss:'#fff',tinte:'#121b40',grund:'#22337a',netz:'#ffe03a'},KACHEL=[F.gelb,F.himmel,F.mint,F.flieder],DAUER=2100;
const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
let art=null,t0=0,raf=0,neu=true,leise=false,stufe=0,last=0,takt=[];   // stufe: 0 alles, 1 schwaches Gerät, 2 sehr schwach: nur Netz und Schild
const k=(t,a,d)=>Math.min(1,Math.max(0,(t-a)/d)),aus=x=>1-(1-x)**3,ueber=x=>1+2.2*(x-1)**3+1.2*(x-1)**2;
/* ---------- Ebenen ---------- */
function ebene(){const box=$('camBox'),v=$('camView');if(!box||!v||box.hidden||!v.clientWidth)return null;
  let c=$('scanFx');if(!c){c=document.createElement('canvas');c.id='scanFx';c.setAttribute('aria-hidden','true');box.append(c)}
  const w=v.clientWidth,h=v.clientHeight,q=stufe?1:Math.min(devicePixelRatio||1,2),W=Math.round(w*q),H=Math.round(h*q);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}Object.assign(c.style,{left:v.offsetLeft+'px',top:v.offsetTop+'px',width:w+'px',height:h+'px'});
  const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);
  // sicht: bis hier ist das Bild zu sehen, darunter liegt die Knopfleiste oder der Rand des Fensters
  const o=v.getBoundingClientRect(),t=$('cTools')?.getBoundingClientRect(),drin=t&&t.left<o.right&&t.right>o.left;return{x,w,h,s:w/work.width,sicht:Math.min(h,innerHeight-o.top,drin?t.top-o.top:h)}}
// Scheibe -> Bildschirm, aus den vier Punkten der Erkennung
function karte(e){const M=Vision.homog(Vision.ref,Cam.pts),m=(r,g)=>{const a=g*Math.PI/180,p=Vision.map(M,r*Math.sin(a),r*Math.cos(a));return[p[0]*e.s,p[1]*e.s]},o=m(0,0),b=[m(170,90),m(170,270),m(170,0),m(170,180)];
  return{m,o,R:(Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1])+Math.hypot(b[2][0]-b[3][0],b[2][1]-b[3][1]))/4}}
function kreis(x,m,r){for(let i=0;i<=60;i++){const p=m(r,i*6);i?x.lineTo(...p):x.moveTo(...p)}x.closePath()}
function feld(x,m,r1,r2,a,b){const n=4;for(let i=0;i<=n;i++){const p=m(r2,a+(b-a)*i/n);i?x.lineTo(...p):x.moveTo(...p)}for(let i=n;i>=0;i--)x.lineTo(...m(r1,a+(b-a)*i/n));x.closePath()}
function voll(x,f,a){if(a<=0)return;x.globalAlpha=Math.min(1,a);x.fillStyle=f;x.fill();x.globalAlpha=1}
function schleier(e,m,a,r=226){if(a<=0)return;const{x,w,h}=e;x.beginPath();x.rect(0,0,w,h);kreis(x,m,r);x.globalAlpha=a;x.fillStyle=F.grund;x.fill('evenodd');x.globalAlpha=1}
function zahl(e,K,i,r,a,g=1){if(a<=0)return;const{x}=e,p=K.m(r,i*18),s=K.R*.17*g;x.globalAlpha=Math.min(1,a);x.font=`400 ${s}px "Anton 180",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=s*.28;x.strokeStyle=F.tinte;x.strokeText(ORDER[i],...p);x.fillStyle=F.weiss;x.fillText(ORDER[i],...p);x.globalAlpha=1}
function netz(e,K,a,lw){if(a<=0)return;const{x}=e;x.globalAlpha=Math.min(1,a);x.strokeStyle=F.netz;x.lineWidth=lw;x.beginPath();for(const r of[R.outer,R.t1,R.t2,R.d1,R.d2])kreis(x,K.m,r);
  for(let i=0;i<20;i++){x.moveTo(...K.m(R.outer,i*18+9));x.lineTo(...K.m(170,i*18+9))}x.stroke();x.globalAlpha=1}
function welle(e,K,f,r1,r2,p){if(p<=0||p>=1)return;const{x}=e;x.beginPath();kreis(x,K.m,r1+(r2-r1)*aus(p));x.globalAlpha=1-p;x.lineWidth=K.R*.09*(1-p)+1;x.strokeStyle=f;x.stroke();x.globalAlpha=1}
// Schild unter der Scheibe. Reicht der Platz dort nicht, steht es zweizeilig in der Mitte, damit es nie Zahlen verdeckt
function schild(e,K,t,a,still){const p=k(t,a,240),z=k(t,DAUER-180,180);if(!p)return;const{x,w,h,sicht}=e;let u=0;for(let i=0;i<20;i++)u=Math.max(u,K.m(226,i*18)[1]);
  const frei=sicht-u,unten=frei>=44,T=unten?['SCHEIBE ERKANNT']:['SCHEIBE','ERKANNT'],s=unten?Math.min(w*.105,h*.12,54,(frei-8)/1.64):Math.min(54,K.R*.35),g=still?1:.6+.4*ueber(p);
  x.save();x.globalAlpha=Math.min(1,p*3)*(1-z);x.translate(unten?w/2:K.o[0],unten?u+(frei-4)/2:K.o[1]);x.scale(g,g);x.font=`400 ${s}px "Anton 180",sans-serif`;
  const b=Math.max(...T.map(q=>x.measureText(q).width))+s*(unten?.9:.6),H=s*(unten?1.64:2.7);x.fillStyle=F.gelb;x.beginPath();x.roundRect?x.roundRect(-b/2,-H/2,b,H,s*.32):x.rect(-b/2,-H/2,b,H);x.fill();
  x.fillStyle=F.tinte;x.textAlign='center';x.textBaseline='middle';T.forEach((q,i)=>x.fillText(q,0,s*(.06+(i-(T.length-1)/2)*1.16)));x.restore()}

/* ---------- Der große Moment: Zwanzig Kacheln fliegen von außen ein und rasten rundum ein ---------- */
// spar: schwaches Gerät, dann ohne Aufblitzen, Wellen und wachsende Zahlen
function kacheln(e,K,t){const{x}=e,m=K.m,spar=stufe>0;
  schleier(e,m,.86*k(t,0,180)*(1-k(t,1500,420)),174);x.beginPath();kreis(x,m,174);voll(x,F.tinte,.45*k(t,0,180)*(1-k(t,1240,260)));
  // dunkler Zahlenring: verdeckt die echten Zahlen, solange unsere darüberliegen
  for(let i=0;i<20;i++){const v=k(t,260+i*36,120)*(1-k(t,1820,240));if(v>0){x.beginPath();feld(x,m,172,226,i*18-9.2,i*18+9.2);voll(x,F.tinte,v)}}
  for(let i=0;i<20;i++){const a=60+i*36,p=k(t,a,300);if(!p)continue;const v=330*(1-ueber(p)),l=spar?0:1-k(t,a+230,260),o=aus(k(t,1320+i*12,330)),r1=16+146*o,z=1-k(t,1780,260);
    if(z>0){x.beginPath();feld(x,m,r1+Math.max(0,v),Math.max(150,170+v),i*18-9+.5,i*18+9-.5);voll(x,KACHEL[i%4],.94*Math.min(1,p*4)*z);if(p>.7&&l>0)voll(x,F.weiss,.7*l)}
    zahl(e,K,i,199,k(t,a+200,120)*(1-k(t,1700,160)),spar?1:1+.8*(1-aus(k(t,a+200,200))))}
  const b=k(t,980,220);if(b){const g=1+7*(1-aus(b)),z=1-k(t,1400,260);x.beginPath();kreis(x,m,15.9*g);voll(x,F.weiss,b*z);x.beginPath();kreis(x,m,11*g);voll(x,F.rot,b*z)}
  if(!spar){welle(e,K,F.weiss,16,300,k(t,1180,460));welle(e,K,F.gelb,16,230,k(t,1240,460))}
  netz(e,K,k(t,1200,200),1.2+K.R*.016*(1-k(t,1240,420)));schild(e,K,t,1200)}

/* ---------- Kurz und ruhig ---------- */
function kurz(e,K,t){const a=Math.sin(Math.PI*k(t,0,600));netz(e,K,a*.9,3.2)}
function sanft(e,K,t){netz(e,K,k(t,0,300),2.4);schild(e,K,t,0,true)}   // wenig Bewegung: nur Netz und Schild

const A={gross:[kacheln,DAUER],kurz:[kurz,600],ruhe:[sanft,DAUER]};
// Ein Fehler beim Zeichnen darf die Einrichtung nie aufhalten: dann endet nur die Schau
function bild(t){try{const e=ebene();if(!e||!Cam.pts||!A[art])return false;const[f,d]=A[art];if(t>=d)return false;f(e,karte(e),t);return true}catch{return false}}
// Misst beim Zeichnen mit: Ruckelt es, fallen erst Teile weg, bei sehr langsamen Geräten bleibt nur die ruhige Fassung
function lauf(){if(!art)return;const n=performance.now(),d=n-last;last=n;
  if(art==='gross'&&d){takt.push(d);const m=takt.slice(-7).sort((a,b)=>a-b)[3];if(takt.length>4&&m>32)stufe=Math.max(stufe,1);
    if(takt.length>8&&m>45){stufe=2;if(n-t0<1100){art='ruhe';t0=n}}}
  if(view!=='camera'||!Cam.stream||!bild(n-t0))return ende();raf=requestAnimationFrame(lauf)}
function ende(){cancelAnimationFrame(raf);art=null;$('scanFx')?.remove()}
function los(a){ende();art=a;t0=last=performance.now();takt=[];lauf()}
/* ---------- Suche: reine CSS-Bewegung, läuft weiter, auch während die Erkennung rechnet ---------- */
// Nach der ersten vergeblichen Suche sucht die App alle paar Sekunden still weiter, dann soll nichts mehr aufblitzen.
// Kommt keine Antwort mehr, hört der Fächer von selbst auf, damit er das Netz nie auf Dauer verdeckt
let suchT=0,vonHand=false,alt=null;
function such(an,hand){clearTimeout(suchT);let s=$('scanSuch');if(!an){s?.remove();return}vonHand=!!hand;const box=$('camBox');if(!box||leise&&!hand&&!s)return;
  suchT=setTimeout(such,6000,false);if(s)return;
  s=document.createElement('div');s.id='scanSuch';s.setAttribute('aria-hidden','true');s.style.setProperty('--d',Math.ceil(Math.hypot(box.clientWidth,box.clientHeight))+'px');s.innerHTML='<i></i><i></i>';box.append(s)}
// Stilles Nachsuchen leuchtet nur auf, wenn das Netz sichtbar gewandert ist
function gewandert(){const n=Cam.pts.map(p=>p.slice()),w=vonHand||!alt||n.some((p,i)=>Math.hypot(p[0]-alt[i][0],p[1]-alt[i][1])>work.width*.012);vonHand=false;if(w)alt=n;return w}

const Scan=window.Scan={DAUER,neu(){neu=true;leise=false;stufe=0},such,nichts(){leise=true;such(false)},
  // art: 'voll' sauber erkannt, 'fast' grob, schief oder am Rand, 'nach' stilles Nachführen
  da(a){Scan.weg();const w=gewandert();if(a==='voll'&&neu){neu=false;los(ruhig.matches||stufe>1?'ruhe':'gross');sfx('camda')}else if(a!=='fast'&&w)los('kurz')},
  weg(){such(false);ende()},gross:()=>!!art&&art!=='kurz',
  stufe:()=>stufe,probe(a,t){cancelAnimationFrame(raf);art=a;return bild(t)}};
// Solange der große Moment läuft, zeigt die Anzeige darunter nur das Bild, das Netz bringt die Animation mit
const _ov=overlay;overlay=function(){if(!Scan.gross()&&!$('scanSuch')||drag>=0||!Cam.pts)return _ov();const cv=$('camView');if(!cv)return;if(cv.width!==work.width||cv.height!==work.height){cv.width=work.width;cv.height=work.height}cv.getContext('2d').drawImage(work,0,0)};
for(const n of['pointerdown','keydown'])addEventListener(n,()=>{if(art||$('scanSuch')){Scan.weg();if(view==='camera'&&Cam.stream&&Cam.pts)overlay()}},true);
})();
