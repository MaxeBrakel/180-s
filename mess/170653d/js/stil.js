/* 180's – Finish-Wege, die zum eigenen Spiel passen.
   Datengrundlage: Versuche und Treffer je Doppel (st.dbl, ohne Zahleneingabe) und die Abweichung vom Ziel bei getippten oder
   per Kamera gelesenen Pfeilen (st.co, je Ziel die letzten 80). Beides wird zum üblichen Wert für den eigenen Average hingezogen,
   kleine Stichproben und Zufallsschwankungen bewegen also fast nichts. Daraus entsteht je Rest, wie viele
   Aufnahmen es bis zum Check im Schnitt noch braucht, mit allen Fehlwürfen. Nur wenn ein anderer Weg klar besser ist, ersetzt er den üblichen (js/pro.js).
   Gäste, Bots und Online-Gegner bekommen immer den üblichen Weg. Während eines Spiels bleibt der Plan stehen. */
(function(){
// Werte aus der Simulation (test/finishsim.js): so gewählt, dass auch dünne oder nichtssagende Daten nicht schaden
const C={minA:40,minP:150,minD:12,minB:30,kF:30,kS:40,kD:80,kT:120,z:1,thr:.025,bull:.04};
/* ---------- Trefferbild ---------- */
const NP=900,PX=new Float64Array(NP),PY=new Float64Array(NP);
for(let i=0;i<NP;i++){const r=Math.sqrt(-2*Math.log(1-(i+.5)/NP)),w=i*2.399963229728653;PX[i]=r*Math.cos(w);PY[i]=r*Math.sin(w)}
const id=(n,m)=>n*4+m,feld=i=>({n:i>>2,m:i&3}),wert=i=>(i>>2)*(i&3);
function feldAt(x,y){const r=Math.hypot(x,y);if(r<=R.bull)return 102;if(r<=R.outer)return 101;if(r>R.d2)return 0;
  const n=ORDER[Math.floor(((Math.atan2(x,y)*57.29577951308232+369)%360)/18)%20];return n*4+(r>=R.d1?2:r>=R.t1&&r<=R.t2?3:1)}
/* Trefferverteilung eines Ziels: [[Feld, Anteil], …]. s = {bx,by,xx,xy,yy}: mittlere Abweichung und Streuung in mm auf der Scheibe */
function streu(t,s){const[ax,ay]=aimPoint(feld(t)),a=Math.sqrt(s.xx),b=s.xy/a,c=Math.sqrt(Math.max(.01,s.yy-b*b)),z={};
  for(let i=0;i<NP;i++){const f=feldAt(ax+s.bx+a*PX[i],ay+s.by+b*PX[i]+c*PY[i]);z[f]=(z[f]||0)+1/NP}
  return Object.entries(z).map(([f,p])=>[+f,p])}
const setze=(l,f,p)=>{const alt=l.find(e=>e[0]===f)?.[1]||0;if(alt>=.999)return l;const o=l.filter(e=>e[0]!==f).map(([g,q])=>[g,q*(1-p)/(1-alt)]);if(p>0)o.push([f,p]);return o};
/* ---------- Modell aus der eigenen Statistik ---------- */
// übliche Streuung für einen Average: dieselbe Messreihe wie bei den Bots
function sigmaFuer(avg){const B=BOTS.slice(1).map(b=>[+b.a.slice(1),b.s]);if(avg<=B[0][0])return B[0][1];for(let i=1;i<B.length;i++)if(avg<=B[i][0]){const[a,s]=B[i-1],[b,t]=B[i];return s+(t-s)*(avg-a)/(b-a)}return B[B.length-1][1]}
/* Doppel mit Gedächtnis: st.dblR hält je Doppel [Versuche, Treffer, Zählerstand], ältere Versuche verblassen. Fehlt es, gilt st.dbl */
function doppel(st){const o={};for(const[n,e]of Object.entries(st.dbl||{})){if(!(e?.[0]>0))continue;const q=st.dblR?.[n];
    if(Array.isArray(q)&&q[2]===e[0]&&q[0]>0&&q[1]>=0&&q[1]<=q[0])o[n]=[q[0],q[1]];else{const f=Math.min(1,120/e[0]);o[n]=[e[0]*f,e[1]*f]}}
  return o}
function merke(st,neu){const alt=doppel(st),r={};for(const[n,e]of Object.entries(st.dbl||{})){const a=alt[n]||[0,0],m=neu[n]||[0,0],f=Math.pow(1-1/120,m[0]);r[n]=[+(a[0]*f+m[0]).toFixed(2),+(a[1]*f+m[1]).toFixed(2),e[0]+m[0]]}
  for(const n in neu)if(!r[n]&&neu[n][0])r[n]=[neu[n][0],neu[n][1],neu[n][0]];return r}
/* Alle Würfe auf ein Doppel im Spiel: [Versuche, Treffer]. Das Bull zählt mit, denn auch damit darf man ein Spiel beenden.
   Coach und Profil nehmen beide diese Zahl. Das Modell unten rechnet mit den verblassten Werten je Feld weiter */
const zahl=st=>Object.values(st.dbl||{}).reduce((a,e)=>e?.[0]>0?[a[0]+e[0],a[1]+(e[1]||0)]:a,[0,0]);
function modell(st){
  const av=(st.avgs||[]).slice(-10).map(a=>a[1]),avg=av.length>=3?av.reduce((a,b)=>a+b,0)/av.length:st.xd>=60?st.pts/st.xd*3:45,s0=sigmaFuer(avg),v0=s0*s0;
  // Abweichungen auf Scheibenrichtung drehen. Weit weg heißt: da wurde auf etwas anderes gezielt
  let n=0,sx=0,sy=0,P=[],pfeile=0;const weit=Math.max(60,3.5*s0);
  for(const[k,e]of Object.entries(st.co||{})){const m=/^([TD]?)(\d+)$|^Bull$/.exec(k);if(!m||!Array.isArray(e?.pts))continue;const bull=k==='Bull'||k==='25',[tx,ty]=bull?[0,1]:aimPoint({n:+m[2],m:1}),L=Math.hypot(tx,ty),ux=tx/L,uy=ty/L;
    const l=e.pts.map(([dt,dr],i)=>{const w=Math.pow(.99,e.pts.length-1-i);return bull?[dt,dr,w]:[dr*ux+dt*uy,dr*uy-dt*ux,w]}),g=l.filter(q=>Math.hypot(q[0],q[1])<=weit);
    if(g.length<l.length*.7)continue;pfeile+=g.length;for(const q of g){P.push(q);n+=q[2];sx+=q[2]*q[0];sy+=q[2]*q[1]}}
  let xx=0,xy=0,yy=0;const mx=n?sx/n:0,my=n?sy/n:0;for(const[x,y,w]of P){xx+=w*(x-mx)**2;xy+=w*(x-mx)*(y-my);yy+=w*(y-my)**2}
  const K=C.kS,s={xx:(K*v0+xx)/(K+n),xy:xy/(K+n),yy:(K*v0+yy)/(K+n)},ruhig=(m,v)=>Math.sign(m)*Math.max(0,Math.abs(m)-C.z*Math.sqrt(v/Math.max(1,n)));
  // Unterschied zwischen hoch/tief und links/rechts nur, soweit er kein Zufall sein kann
  {const m=(s.xx+s.yy)/2,rau=m/Math.sqrt(Math.max(1,n))*1.4*C.z,q=(s.xx-s.yy)/2,l=Math.hypot(q,s.xy),g=l?Math.max(0,l-rau)/l:0;s.xx=m+q*g;s.yy=m-q*g;s.xy*=g}
  s.bx=ruhig(mx,s.xx)*n/(n+K);s.by=ruhig(my,s.yy)*n/(n+K);
  const D=doppel(st),H={},pd={},H0=t=>H[t]=H[t]||streu(t,s),p0=t=>H0(t).find(e=>e[0]===t)?.[1]||0;
  let T=0,E=0;const[V]=zahl(st);for(const[d,[a,h]]of Object.entries(D)){if(+d===25)continue;T+=h;E+=a*p0(id(+d,2))}
  const f=Math.max(.6,Math.min(1.6,(C.kF+T)/(C.kF+E)));   // trifft der Spieler Doppel insgesamt besser oder schlechter, als seine Streuung erwarten lässt?
  // Einzelne Felder: zum Erwarteten hingezogen, dann noch um die übliche Schwankung gestutzt
  const fein=(p,a,h,k)=>{if(k===C.kD&&a<C.minD)return p;const d=(h-a*p)/(k+a),sd=Math.sqrt(p*(1-p)*a)/(k+a);return Math.max(.004,Math.min(.92,p+Math.sign(d)*Math.max(0,Math.abs(d)-C.z*sd)))};
  for(let d=1;d<=21;d++){const q=d===21?25:d,t=id(q,2),p=Math.min(.9,p0(t)*(q===25?1:f)),[a,h]=D[q]||[0,0];pd[q]=fein(p,a,h,C.kD);H[t]=setze(H0(t),t,pd[q])}
  for(let d=10;d<=20;d++){const t=id(d,3),p=p0(t),e=st.co?.['T'+d];if(e?.n>0&&p>0)H[t]=setze(H0(t),t,fein(p,e.n,Math.min(e.n,e.ex),C.kT))}
  return{avg,s,s0,pd,D,V,f,pfeile,hits:H0,genug:V>=C.minA||pfeile>=C.minP&&V>=C.minA/2}}
/* ---------- Plan: bester erster Pfeil je Rest und Pfeilzahl ---------- */
// nur Wege, die man so auch empfehlen würde. Bull bei 50 erst, wenn genug eigene Würfe auf Bull da sind
function kandidaten(r,k,u,fin,erlaubt,bull){const l=[];
  if(r<=60){for(let n=1;n<=20;n++){const x=r-n;if(x>=2&&x<=40&&x%2===0)l.push(id(n,1))}
    if(r===50&&k>1&&bull)l.push(102);return l}
  for(let n=10;n<=20;n++){const x=r-3*n;if(x<2)continue;if(!fin||k===1||Ueblich.weg(x,k-1))l.push(id(n,3))}
  for(const e of erlaubt)if(!l.includes(e)&&(!fin||Ueblich.weg(r-wert(e),k-1)))l.push(e);
  return l}
/* W: Chance, in dieser Aufnahme zu checken. N: Aufnahmen, die im Schnitt noch nötig sind (die laufende zählt mit).
   Wer nichts trifft oder sich überwirft, steht wieder auf demselben Rest: darum a + b mal N[3][r], daraus folgt N[3][r] genau */
function plan(M,o={}){
  const leer=()=>[null,[0,0],[0,0],[0,0]],W=leer(),N=[null,[0,99],[0,99],[0,99]],Z=[null,{},{},{}];
  for(let r=2;r<=170;r++){
    const us=[0,1,2,3].map(k=>{if(!k)return null;const f=Ueblich.weg(r,k),s=f?null:Ueblich.stell(r,k),d=f?f[0]:s?.d;return d?{t:id(d.n,d.m),fin:!!f}:{t:83,fin:false}});
    let x=N[3][r-1]<99?N[3][r-1]:20;const kand=us.map((u,k)=>{if(!k||o.ueblich||r<=40&&r%2===0||r===50&&k===1)return[];const b=r>60&&Ueblich.bull(r,k);return kandidaten(r,k,u.t,u.fin,b?[id(25,b.m)]:[],M.D[25]?.[0]>=C.minB).filter(t=>t!==u.t)});
    for(let it=0;it<4;it++){const z2=Z[2][r]?.t;let vor=null;   // vor: Werte dieses Rests mit einem Pfeil weniger [Chance, a, b]
      for(let k=1;k<4;k++){
        const rate=t=>{let w=0,a=0,b=0;for(const[f,p]of M.hits(t)){const l=r-wert(f);if(l===0&&(f&3)===2){w+=p;a+=p;continue}
            if(l<2){a+=p;b+=p}else if(k===1){a+=p;if(l===r)b+=p;else a+=p*N[3][l]}else if(l===r){w+=p*vor[0];a+=p*vor[1];b+=p*vor[2]}else{w+=p*W[k-1][l];a+=p*N[k-1][l]}}return[w,a,b,a+b*x]};
        const u=us[k],ur=rate(u.t);let best=ur,bt=u.t;
        // Bis 60 entscheidet der Stand mit zwei Pfeilen für alle, sonst spränge der Tipp nach einem Fehlwurf ohne Grund
        const fest=r<=60&&k!==2,l=fest?kand[k].filter(t=>t===z2):kand[k];
        for(const t of l){const q=rate(t);if(ur[3]-q[3]>=(fest?0:t===102?C.bull:C.thr)*x&&q[3]<best[3]&&q[0]>=ur[0]-.002){best=q;bt=t}}
        if(bt!==u.t)Z[k][r]={t:bt,plus:ur[3]-best[3]};else delete Z[k][r];
        W[k][r]=best[0];N[k][r]=best;vor=best}
      x=vor[1]/(1-vor[2])}
    for(let k=1;k<4;k++)N[k][r]=N[k][r][1]+N[k][r][2]*x}
  return{Z,W,N}}
/* Weg aus dem Plan: {r:[…], eigen:bool} oder null */
function kette(Pl,rem,left){if(left<1||rem<2||rem>170)return null;const z=Pl.Z[left][rem],u=Ueblich.weg(rem,left);if(!u)return null;
  if(z){const d=feld(z.t),l=rem-val(d);if(!l)return{r:[d],eigen:true};const n=kette(Pl,l,left-1);return n?{r:[d,...n.r],eigen:true}:null}
  if(u.length<2)return{r:u,eigen:false};const n=kette(Pl,rem-val(u[0]),left-1);return n?.eigen?{r:[u[0],...n.r],eigen:true}:{r:u,eigen:false}}
/* ---------- Im Spiel ---------- */
let akt={};   // ein Plan je Spiel und Spieler, damit der Tipp nicht springt
const an=()=>SET.wege!==false;
function fuer(p){if(!p?.st)return null;const M=modell(p.st);return{M,P:M.genug?plan(M):null}}
function jetzt(i){try{if(!an()||!G||G.mode!=='x01'||G.o.out!==2)return null;const pt=G.ps[i??G.cur];if(pt?.kind!=='p')return null;
    const k=(G.online?.gid||G.t0)+'|'+pt.pid;if(!(k in akt)){if(Object.keys(akt).length>12)akt={};akt[k]=fuer(prof(pt.pid))}return akt[k]?.P?akt[k]:null}catch(e){console.warn(e);return null}}
const dn=d=>d.n===25?'Bull':'Doppel '+d.n;
function grund(M,r,u){const a=r[r.length-1],b=u[u.length-1];
  if(a.n!==b.n&&M.pd[a.n]>M.pd[b.n]){const x=M.D[a.n],y=M.D[b.n];return`${dn(a)} ${x?.[0]>=10&&y?.[0]>=10&&x[1]/x[0]>y[1]/y[0]?'triffst du öfter':'liegt dir besser'}`}
  return lab(r[0])!==lab(u[0])?'Fehlwürfe lassen dir mehr übrig':'passt besser zu deinen Würfen'}
const gleich=(a,b)=>a.map(lab).join()===b.map(lab).join();
window.Stil={C,zahl,sigma:sigmaFuer,modell,plan,kette,streu,merke,an,fuer,
  weg(rem,left,i){const a=jetzt(i);if(!a)return null;const k=kette(a.P,rem,left);return k?.eigen?k.r:null},
  stell(rem,left){const a=jetzt(),z=a&&rem<=170&&!Ueblich.weg(rem,left)&&a.P.Z[left]?.[rem];return z?feld(z.t):null},
  grund(rem,left){const a=jetzt();if(!a)return null;const u=Ueblich.weg(rem,left);if(u){const k=kette(a.P,rem,left);return k?.eigen&&!gleich(k.r,u)?{t:grund(a.M,k.r,u),u}:null}return null},
  // Wird gestellt und der eigene Pfeil ist ein anderer: der übliche
  statt(rem,left){return this.stell(rem,left)&&Ueblich.stell(rem,left).d||null},
  /* Block im Profil: was die App aus den eigenen Würfen macht */
  block(p){
    if(!an())return{l:[],t:'Deine Finish-Wege stehen auf „Wie üblich“. In den Einstellungen kannst du sie an dich anpassen lassen.',w:[]};
    const{M,P}=fuer(p),db=p.st.dbl||{},l=Object.keys(M.D).map(Number).filter(n=>n!==25&&db[n]?.[0]>=8).sort((a,b)=>M.pd[b]-M.pd[a]).slice(0,3).map(n=>({n,a:db[n][0],h:db[n][1]})).sort((a,b)=>b.h/b.a-a.h/a.a);
    if(!P)return{l,t:`Ab ${C.minA} Versuchen auf ein Doppel passt die App die Finish-Wege an dich an. Bis jetzt sind es ${Math.round(M.V)}.`,w:[]};
    const w=[];for(let r=41;r<=170;r++)for(const k of[3,2]){const u=Ueblich.weg(r,k),c=u&&kette(P,r,k);if(c?.eigen&&!gleich(c.r,u)){const t=grund(M,c.r,u);w.push({r,k,weg:c.r,u,t,z:(/Doppel/.test(t)?1:0)+(P.Z[k][r]?.plus||0)-(r>100?.5:0)});break}}
    const n=w.length;w.sort((a,b)=>b.z-a.z);
    return{l,n,w:w.slice(0,3).sort((a,b)=>a.r-b.r),t:n?`Bei ${n} ${n===1?'Rest':'Resten'} schlägt dir die App einen eigenen Weg vor${n>3?', zum Beispiel':''}:`:'Die üblichen Finish-Wege passen gut zu dir. Die App ändert daran nichts.'}},
  neu(){akt={}}};
/* Rechnen, bevor der erste Tipp gebraucht wird */
const _st=startGame;startGame=function(){const r=_st.apply(this,arguments);setTimeout(()=>{if(G&&G.over===null)jetzt()},350);return r};
})();
