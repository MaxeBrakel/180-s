/* 180's: Der Coach liest Würfe beim Doppel-Fokus. Reine Rechnung ohne Anzeige.
   Er sieht nur, wo Pfeile stecken, nie den Arm. Er nennt EIN Muster, sagt, was dahinterstecken kann, und schlägt EINE Sache zum Ausprobieren vor.
   Gerechnet wird nur mit Pfeilen aus der Kamera: Beim Antippen kennt die App nur den Finger. Andere Spiele zählen nicht, dort ist das Ziel nur vermutet.
   Maße in mm auf der Scheibe, x nach rechts, y nach oben. „Zu tief“ heißt immer unter dem Ziel, auch bei der D16.
   Aufruf nach der Übung: Wurf.danach(p.st, Wurf.einheit(G,i,tag), 'H'). Alles bleibt in p.st.wurf auf dem Gerät.
   Grenzen nachgerechnet mit erfundenen Spielern, Streuung von echten Aufnahmen: test/wurf.js */
(function(W){
// kam und tag sind Annahmen: Wie weit die Kamera im Ganzen danebenliegt, hat noch niemand an echten Scheiben gemessen
const AB={n:50,tage:2,z:3.3,tag:4,kam:2,mm:8,streu:1.4,zs:3.6,eng:1.5,engmm:10,ohne:.15,weit:.3,fenster:150},RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];

/* ---------- Eine Einheit aus dem laufenden Spiel ----------
   Liest G.co (js/coach.js): [Ziel, quer, hoch, genau, richtige Zahl, Zahl, Platz 1 bis 3, Ziel sicher, Stelle im Verlauf, aus der Kamera].
   Ergebnis: {d Tag, z Ziele, a Aufnahmen [[x, y, Platz], …], auch leere, ohne Pfeile ohne Ort, tipp getippte Pfeile, t Tipp dieser Übung} */
function einheit(G,i,tag){if(G?.mode!=='dfocus')return null;const a=new Map(),z=new Set();let tipp=0,n=0;
  // Jede Aufnahme behält ihren Platz, auch wenn die Kamera keinen Pfeil davon hat. Sonst rutscht die Hälfte mit Tipp nach vorn. Eine Aufnahme hat immer drei Einträge im Verlauf
  const eig=k=>(G.log||[]).slice(0,k).filter(d=>d.p===i).length;
  for(const e of G?.co?.[i]||[]){if(!isFinite(e[1])||!isFinite(e[2]))continue;if(!e[9]){tipp++;continue}
    const k=/^([TD]?)(\d+)$/.exec(e[0]),w=k&&+k[2]!==25?RING.indexOf(+k[2])*Math.PI/10:null;if(k&&w<0)continue;
    // Bull: dort ist quer schon links/rechts und hoch schon oben/unten. Sonst zeigt „hoch“ nach außen und muss gedreht werden
    const s=w==null?0:Math.sin(w),c=w==null?1:Math.cos(w),x=w==null?e[1]:e[2]*s+e[1]*c,y=w==null?e[2]:e[2]*c-e[1]*s;
    const v=Math.round(eig(e[8])/3);if(!a.has(v))a.set(v,[]);a.get(v).push([+x.toFixed(1),+y.toFixed(1),e[6]]);z.add(e[0]);n++}
  if(!n&&!tipp)return null;
  const m=Math.max(Math.ceil(eig(Infinity)/3),...[...a.keys()].map(k=>k+1),0),alle=(G.log||[]).filter(d=>d.p===i&&d.src!=='tap'&&d.src!=='key').length;
  return{d:tag,z:[...z],a:Array.from({length:m},(_,k)=>a.get(k)||[]),ohne:Math.max(0,alle-n),tipp,...(G.wurfTipp?{t:G.wurfTipp}:{})}}

/* ---------- Rechnen ---------- */
const mw=l=>l.reduce((a,b)=>a+b,0)/l.length,med=l=>{const s=[...l].sort((a,b)=>a-b),h=s.length>>1;return s.length%2?s[h]:(s[h-1]+s[h])/2};
// Mittelwert und seine Unsicherheit. Pfeile einer Aufnahme hängen zusammen, darum zählen Gruppen und nicht einzelne Pfeile
function mitte(P,f,g){const m=mw(P.map(f)),s=new Map();for(const p of P)s.set(p[g],(s.get(p[g])||0)+f(p)-m);const G=s.size;let q=0;for(const v of s.values())q+=v*v;return{m,se:G>1?Math.sqrt(q*G/(G-1))/P.length:Infinity}}
// Dazu die Tagesform (AB.tag mm von Einheit zu Einheit, bei wenigen Einheiten nicht messbar, darum fest angenommen)
function sicher(P,f,tage){const a=mitte(P,f,'v'),b=tage<3?{se:0}:mitte(P,f,'s');return{m:a.m,se:Math.max(Math.hypot(a.se,AB.tag/Math.sqrt(tage)),b.se)}}
/* Die letzten Einheiten, höchstens AB.fenster Pfeile. Weit verirrte Pfeile zählen nicht: Da galt ein anderes Ziel, oder die Kamera hat sich verlesen */
function sammle(L){let n=0,ohne=0,tipp=0;const E=[];for(const e of[...(L||[])].reverse()){if(n>=AB.fenster)break;const k=(e.a||[]).reduce((s,v)=>s+v.length,0);n+=k;ohne+=e.ohne||0;tipp+=e.tipp||0;if(k)E.unshift(e)}
  let P=[],v=0;E.forEach((e,s)=>e.a.forEach(w=>{v++;for(const[x,y,p]of w)if(isFinite(x)&&isFinite(y))P.push({x,y,p,v,s})}));
  if(!P.length)return{P,n:0,roh:0,tage:0,ohne,tipp};
  const cx=med(P.map(q=>q.x)),cy=med(P.map(q=>q.y)),r=P.map(q=>Math.hypot(q.x-cx,q.y-cy)),g=Math.max(30,3*med(r)),roh=P.length;P=P.filter((q,i)=>r[i]<=g);
  return{P,n:P.length,roh,fern:r.filter(v=>v>75).length,tage:E.length,ohne,tipp}}

/* Alle klaren Muster, das stärkste zuerst. reif:false heißt: noch nichts sagen, grund und fehlt erklären warum */
function lies(L){const S=sammle(L),{P,n,tage}=S,aus=(grund,fehlt)=>({reif:false,grund,fehlt,n,tage,muster:[]});
  if(!n)return aus(S.tipp?'tippen':'leer',AB.n);
  if(n<AB.n)return aus('wenig',AB.n-n);if(tage<AB.tage)return aus('tage',AB.tage-tage);
  // Viele Pfeile weit weg von der Mitte: Da wurde wohl zwischendurch auf etwas anderes geworfen
  if(S.ohne>AB.ohne*(S.ohne+S.roh)||S.roh-n>AB.weit*S.roh||S.fern>.15*S.roh)return aus('unklar');
  const X=sicher(P,q=>q.x,tage),Y=sicher(P,q=>q.y,tage),M=[],add=(id,wert,schwere,mehr)=>M.push({id,wert,schwere,...mehr});
  // Streuung um die eigene Mitte jeder Einheit
  const eig=[];for(let s=0;s<tage;s++){const q=P.filter(p=>p.s===s);if(q.length<6)continue;const a=mw(q.map(p=>p.x)),b=mw(q.map(p=>p.y)),k=Math.sqrt(q.length/(q.length-1));for(const p of q)eig.push({...p,x:(p.x-a)*k,y:(p.y-b)*k})}
  if(eig.length<AB.n*.8)return aus('unklar');
  const sx=Math.sqrt(mw(eig.map(p=>p.x*p.x))),sy=Math.sqrt(mw(eig.map(p=>p.y*p.y))),sd=Math.sqrt((sx*sx+sy*sy)/2);
  // Lage: liegt die Mitte neben dem Ziel? AB.kam mm davon können immer an der Kamera liegen
  const klar=q=>Math.abs(q.m)>=AB.mm&&Math.abs(q.m)-AB.kam>=AB.z*q.se,kx=klar(X),ky=klar(Y),weg=Math.hypot(X.m,Y.m);
  if(kx||ky){const h=ky&&(!kx||Math.abs(Y.m)>=Math.abs(X.m)),ri=h?(Y.m<0?'tief':'hoch'):(X.m<0?'links':'rechts'),mm=Math.round(Math.abs(h?Y.m:X.m)),teil=weg*weg/(weg*weg+2*sd*sd);
    if(weg>=AB.engmm&&weg>=AB.eng*sd)add('eng',mm,teil,{ri});else add(ri,mm,teil,{ri})}
  // Form: deutlich mehr oben und unten als links und rechts, oder umgekehrt. Die Unsicherheit wächst, wenn einzelne Pfeile stark ausreißen
  {const v=Math.log(sy/sx),kurt=mw(eig.map(p=>(p.x/sx)**4+(p.y/sy)**4))/2,se=Math.sqrt(Math.max(2,kurt-1)/2/eig.length);
    if(Math.abs(v)>=Math.log(AB.streu)&&Math.abs(v)>=AB.zs*se)add(v>0?'hochkant':'quer',+Math.exp(Math.abs(v)).toFixed(1),Math.abs(sy*sy-sx*sx)/(sx*sx+sy*sy)/2)}
  M.sort((a,b)=>b.schwere-a.schwere);
  return{reif:true,n,tage,x:X.m,y:Y.m,sx,sy,muster:M}}

/* ---------- Wurde es besser? ----------
   vorher: Einheiten bis zum Hinweis, neu: Einheiten danach. Vergleicht nur das Muster, um das es ging.
   „besser“ und „schlechter“ nur, wenn der Zufall es kaum erklärt. jetzt und davor darf der Coach immer nennen, aber nie als Beweis */
function vergleich(vorher,neu,id,ri){const a=sammle(vorher),b=sammle(neu);if(b.n<AB.n/2)return{stand:'frueh',fehlt:AB.n/2-b.n};if(b.ohne>AB.ohne*(b.ohne+b.roh))return{stand:'unklar'};
  const r=ri||id,f={tief:q=>-q.y,hoch:q=>q.y,links:q=>-q.x,rechts:q=>q.x}[r];
  if(f){const u=mitte(a.P,f,'v'),w=mitte(b.P,f,'v'),d=Math.max(0,u.m)-Math.abs(w.m),z=d/Math.hypot(u.se,w.se,AB.kam,AB.tag/Math.sqrt(a.tage),AB.tag/Math.sqrt(b.tage));   // Kamera kann neu stehen, und jeder Tag ist etwas anders
    return{stand:z>=1.7&&d>=5?'besser':z<=-1.7&&d<=-5?'schlechter':'offen',davor:Math.round(Math.max(0,u.m)),jetzt:Math.round(w.m),n:b.n}}
  const kenn=S=>{const T=[];for(const s of new Set(S.P.map(q=>q.s))){const q=S.P.filter(p=>p.s===s),x=mw(q.map(p=>p.x)),y=mw(q.map(p=>p.y));for(const p of q)T.push({...p,x:p.x-x,y:p.y-y})}
    const ln=l=>Math.log(mw(l)),se=l=>{const m=mw(l);return Math.sqrt(l.reduce((s,v)=>s+(v-m)**2,0)/(l.length-1)/l.length)/m};let A=T.map(p=>p.y*p.y),B=T.map(p=>p.x*p.x);const k=.5;if(id==='quer')[A,B]=[B,A];
    return A.length<10||B.length<10?null:{v:k*(ln(A)-ln(B)),se:k*Math.hypot(se(A),se(B))}},u=kenn(a),w=kenn(b);if(!u||!w)return{stand:'frueh',fehlt:AB.n/2};
  const d=u.v-w.v,z=d/Math.hypot(u.se,w.se);return{stand:z>=2.3?'besser':z<=-2.3?'schlechter':'offen',davor:+Math.exp(u.v).toFixed(2),jetzt:+Math.exp(w.v).toFixed(2),n:b.n}}

/* ---------- Worte ----------
   kopf: das Muster. kann: höchstens zwei Dinge, die dahinterstecken können. probier: genau eine Sache. H Hinnerk, J Jette.
   Nie eine Behauptung über den Körper, nur „achte mal darauf“. Woher die Tipps kommen, steht im Bericht von Carla vom 25.12.2026 */
const WAS={tief:'zu tief',hoch:'zu hoch',links:'zu weit links',rechts:'zu weit rechts'},GEGEN={tief:'höher',hoch:'tiefer',links:'weiter rechts',rechts:'weiter links'};
const SEITE={kann:['Fuß, Schulter und Hand stehen nicht in einer Linie zum Ziel','der Ellbogen wandert zur Seite'],
  H:'Achte mal darauf, ob Schulter und Hand zum Ziel zeigen.',J:'Schau mal, ob Schulter und Hand zum Ziel zeigen!'};
const TEXT={
  tief:{kann:['der Arm hört zu früh auf','der Ellbogen sinkt vor dem Loslassen'],H:'Achte mal darauf, ob du den Arm ganz durchziehst.',J:'Schau mal, ob dein Arm ganz durchgeht!'},
  hoch:{kann:['der Pfeil geht zu früh aus der Hand','der Ellbogen geht zu früh hoch'],H:'Achte mal darauf, ob der Ellbogen ruhig bleibt.',J:'Schau mal, ob dein Ellbogen ruhig bleibt!'},
  links:SEITE,rechts:SEITE,
  hochkant:{kopf:'Mehr hoch und tief als links und rechts.',kann:['du lässt mal früher, mal später los','dein Tempo wechselt'],H:'Achte mal darauf, ob du immer gleich schnell wirfst.',J:'Schau mal, ob dein Tempo gleich bleibt!'},
  quer:{kopf:'Mehr links und rechts als hoch und tief.',kann:['du stehst nicht jedes Mal gleich','der Ellbogen wandert zur Seite'],H:'Achte mal darauf, ob dein Fuß immer gleich steht.',J:'Schau mal, ob dein Fuß immer gleich steht!'}};
const pf=n=>n===1?'1 Pfeil':n+' Pfeile';
function satz(e,wer='H'){const H=wer!=='J',m=e.muster?.[0];
  if(!e.reif)return{kopf:{tippen:'Dafür brauche ich die Kamera.',leer:'Dafür brauche ich die Kamera.',wenig:H?'Noch zu früh.':'Noch ein bisschen!',tage:H?'Ein Tag sagt noch nichts.':'Einmal noch, dann schauen wir!',unklar:'Zu viele Pfeile sind unklar.'}[e.grund],
    klein:{tippen:'Beim Antippen sehe ich nicht genau, wo der Pfeil steckt.',leer:'Übe mit Kamera, dann sehe ich, wo deine Pfeile stecken.',wenig:`Noch ${pf(e.fehlt)} mit Kamera.`,tage:'Nach der nächsten Übung kann ich mehr sagen.',unklar:'Schau, ob die Linien der Kamera auf der Scheibe liegen.'}[e.grund]};
  if(!m)return{kopf:H?'Kein klares Muster. Das ist gut.':'Kein klares Muster. Gut so!',klein:`${pf(e.n)} aus der Kamera.`};
  const aus=`${pf(e.n)} aus der Kamera.`;
  if(m.id==='eng')return{id:m.id,ri:m.ri,kopf:`Eng beieinander, nur ${WAS[m.ri]}.`,klein:`Im Schnitt ${m.wert} mm. ${aus}`,achte:H?'Der Wurf passt. Es ist das Zielen.':'Dein Wurf passt! Es ist nur das Zielen.',kann:['du zielst auf eine andere Stelle','die Kamera sitzt nicht genau'],probier:`Ziel ein Stück ${GEGEN[m.ri]}.`,vorher:'Schau zuerst, ob die Linien der Kamera auf der Scheibe liegen.',zeig:null};
  const T=TEXT[m.id];return{id:m.id,ri:m.ri||null,kopf:T.kopf||`Du liegst meist ${WAS[m.id]}.`,klein:(m.ri?`Im Schnitt ${m.wert} mm. `:'')+aus,achte:T[H?'H':'J'],kann:T.kann,...(m.ri?{vorher:'Schau zuerst, ob die Linien der Kamera auf der Scheibe liegen.'}:{})}}
function satzDanach(v,id,ri,wer='H'){const H=wer!=='J',r=ri||(WAS[id]&&id),z=r&&v.davor!=null?`Vorher ${v.davor} mm ${WAS[r]}, jetzt ${v.jetzt<0?'auf der anderen Seite':v.jetzt+' mm'}.`:'';
  return{besser:{kopf:H?'Das ist besser geworden. Bleib dabei.':'Das ist besser geworden! Bleib dabei.',klein:z},schlechter:{kopf:H?'Das wurde nicht besser. Lass es wieder.':'Das war es nicht. Wir probieren was anderes!',klein:z},
    offen:{kopf:H?'Noch kein klarer Unterschied.':'Noch nicht klar. Dranbleiben!',klein:z},frueh:{kopf:H?'Noch zu früh.':'Noch ein bisschen!',klein:`Noch ${pf(Math.ceil(v.fehlt||0))} mit Kamera.`},unklar:{kopf:'Zu viele Pfeile sind unklar.',klein:'Schau, ob die Linien der Kamera auf der Scheibe liegen.'}}[v.stand]}

/* ---------- Lernen, welcher Tipp genau diesem Spieler hilft ----------
   So wird gemessen: Eine Übung hat 10 Aufnahmen, 5 wie immer und 5 mit dem Tipp. Verglichen wird nur innerhalb dieser Übung. Ein schlechter Tag und eine
   schiefe Kamera stecken in beiden Hälften und heben sich auf. Dass es nach einem schlechten Tag von allein besser wird, zählt darum nicht als Lob für den Tipp.
   So wird gewählt: Thompson Sampling, mit halbierter Neugier (nachgerechnet: findet den besten Tipp genauso sicher und verschenkt weniger Übungen). Je Tipp eine Glockenkurve für „wie viel hilft er“, Startwissen aus Trainerquellen, danach zählt immer mehr die eigene Messung. */
const TP=(id,probier,name,zeig)=>({id,probier,name,zeig}),STAND=TP('stand','Such dir einen festen Stand und bleib dabei.','der feste Stand','stand'),
  RUHIG=TP('ruhig','Ellbogen ruhig, bis der Pfeil weg ist.','der ruhige Ellbogen','ellbogen'),GERADE=TP('gerade','Führ den Ellbogen gerade zum Ziel.','der gerade Ellbogen',null),
  DURCH=TP('durch','Zieh den Arm ganz durch, bis zum Ziel.','der lange Arm','durchziehen'),TEMPO=TP('tempo','Wirf jeden Pfeil im gleichen Tempo.','das gleiche Tempo',null),BLICK=TP('blick','Schau aufs Ziel, bis der Pfeil steckt.','der ruhige Blick',null);
// Der erste Tipp ist der, den die Quellen am häufigsten nennen. Er bekommt einen kleinen Vorsprung, mehr nicht
const TIPPS={tief:[DURCH,RUHIG,TEMPO],hoch:[RUHIG,TEMPO,DURCH],links:[STAND,GERADE,BLICK],rechts:[STAND,GERADE,BLICK],hochkant:[TEMPO,DURCH,RUHIG],quer:[STAND,GERADE,BLICK]};
// Startwissen: m erwarteter Nutzen, s wie unsicher das ist. Lage in mm, Streuung als Anteil (0,1 ist rund 10 Prozent enger)
const VOR={lage:{m:[2.5,1,1],s:5,kl:4},form:{m:[.06,.03,.03],s:.14,kl:.1}},art=id=>id==='hochkant'||id==='quer'?'form':'lage';
const va=l=>{const m=mw(l);return l.reduce((a,b)=>a+(b-m)**2,0)/(l.length-1)};

/* Nutzen des Tipps in einer Übung: e wie aus Wurf.einheit, ab wievielter Aufnahme der Tipp galt. Größer als 0 heißt: mit Tipp besser. null: nicht messbar */
function nutzen(e,id,ab=5){if(!TIPPS[id]||!e||e.a.length<=ab)return null;const P=e.a.flatMap((w,k)=>w.map(q=>({x:q[0],y:q[1],b:k>=ab}))),cx=med(P.map(q=>q.x)),cy=med(P.map(q=>q.y)),d=P.map(q=>Math.hypot(q.x-cx,q.y-cy)),g=Math.max(30,3*med(d)),l=P.filter((q,i)=>d[i]<=g),A=l.filter(q=>!q.b),B=l.filter(q=>q.b);
  if(A.length<10||B.length<10||(e.ohne||0)>.15*(P.length+(e.ohne||0)))return null;
  if(art(id)==='lage'){const f={tief:q=>-q.y,hoch:q=>q.y,links:q=>-q.x,rechts:q=>q.x}[id],a=A.map(f),b=B.map(f),v=(va(a)*(a.length-1)+va(b)*(b.length-1))/(a.length+b.length-2);
    return{d:mw(a)-mw(b),se:Math.sqrt(v*(1/a.length+1/b.length+.32/5))}}   // .32/5: Pfeile einer Aufnahme hängen zusammen, an echten Aufnahmen gemessen rund 0,4 der Streuung
  const k=id==='hochkant'?'y':'x',s=l=>Math.log(va(l.map(q=>q[k])))/2;return{d:s(A)-s(B),se:Math.sqrt(.7/A.length+.7/B.length)}}

/* Gedächtnis je Spieler: M[muster][tipp]=[Übungen, Summe der Gewichte, Summe Gewicht mal Nutzen]. Alte Messungen verblassen langsam, weil sich ein Wurf ändert */
function merke(M,id,tipp,u){if(!u||!isFinite(u.d)||!(u.se>0)||!TIPPS[id]?.some(t=>t.id===tipp))return M;const m=M[id]=M[id]||{};for(const k in m)m[k]=m[k].map(v=>v*.98);const e=m[tipp]=m[tipp]||[0,0,0],w=1/u.se**2;m[tipp]=[e[0]+1,e[1]+w,e[2]+w*u.d];return M}
/* Wer sich erst warm werfen muss, ist in der zweiten Hälfte immer besser, auch ohne Tipp. Darum misst er das aus Übungen ohne Tipp (M.warm) und zieht es ab.
   Vorher weiß er es nicht: Startwert 0, unsicher um 4 mm oder ein Zehntel */
const ACHSE={tief:['tief',1],hoch:['tief',-1],links:['links',1],rechts:['links',-1],hochkant:['hochkant',1],quer:['quer',1]};
function merkeWarm(M,e){for(const id of['tief','links','hochkant','quer']){const u=nutzen(e,id);if(!u)continue;const o=M.warm=M.warm||{},v=(o[id]||[0,0,0]).map(q=>q*.98),w=1/u.se**2;o[id]=[v[0]+1,v[1]+w,v[2]+w*u.d]}return M}
function warm(M,id){const[k,z]=ACHSE[id],e=M?.warm?.[k]||[0,0,0],w=1/(art(id)==='lage'?16:.01)+e[1];return{m:z*e[2]/w,v:1/w}}
function stand(M,id){const v=VOR[art(id)],b=warm(M,id);return TIPPS[id].map((t,i)=>{const e=M?.[id]?.[t.id]||[0,0,0],p=1/v.s**2,q=e[1]?1/(1/e[1]+b.v):0,w=p+q;return{t,n:e[0],m:(p*v.m[i]+(q?q*(e[2]/e[1]-b.m):0))/w,s:Math.sqrt(1/w)}})}
const glocke=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
function waehle(M,id,r=Math.random){if(!TIPPS[id])return null;let b=null,bw=-Infinity;for(const q of stand(M,id)){const w=q.m+.5*q.s*glocke(r);if(w>bw){bw=w;b=q.t}}return b}
/* Was er gelernt hat. Nur wenn der beste Tipp mindestens viermal und der Vergleichstipp mindestens zweimal dran war, der Unterschied spürbar ist und der Zufall ihn kaum erklärt */
const PHI=z=>{const t=1/(1+.2316419*Math.abs(z)),p=Math.exp(-z*z/2)/2.5066*t*(.31938+t*(-.35656+t*(1.78148+t*(-1.82126+t*1.33027))));return z>0?1-p:p};
function gelernt(M,id){if(!TIPPS[id])return null;const l=stand(M,id).filter(q=>q.n>=1.8).sort((a,b)=>b.m-a.m);if(l.length<2||l[0].n<3.6)return null;const[a,b]=[l[0],l[l.length-1]],d=a.m-b.m,p=PHI(d/Math.hypot(a.s,b.s));
  if(d<VOR[art(id)].kl||p<.98||a.m<=0)return null;return{besser:a.t.id,als:b.t.id,p,kopf:`Bei dir hilft ${a.t.name} mehr als ${b.t.name}.`,klein:`Gemessen in ${Math.round(a.n+b.n)} Übungen.`}}


/* ---------- Ablauf ----------
   st.wurf={e die letzten Übungen, nr Zähler, h laufender Hinweis {id,ri,t Tipp,nr ab welcher Übung,z wie oft geübt}, m Gelerntes, g was er davon schon gesagt hat}. Kaputtes wird verworfen */
const MAX=12;
function sauber(o){const ob=q=>q&&typeof q==='object'&&!Array.isArray(q),r={e:[],nr:0,h:null,m:{}};if(!ob(o))return r;if(typeof o.g==='string')r.g=o.g;const z=v=>Number.isFinite(v);
  for(const e of Array.isArray(o.e)?o.e.slice(-MAX):[])if(ob(e)&&z(e.nr)&&Array.isArray(e.a)&&e.a.length<=40&&e.a.every(w=>Array.isArray(w)&&w.length<4&&w.every(q=>Array.isArray(q)&&q.length===3&&q.every(z))))r.e.push({d:z(e.d)?e.d:0,nr:e.nr,a:e.a,ohne:z(e.ohne)?e.ohne:0,tipp:z(e.tipp)?e.tipp:0,...(typeof e.t==='string'?{t:e.t}:{})});
  r.nr=Math.max(z(o.nr)?o.nr:0,...r.e.map(e=>e.nr));
  if(ob(o.h)&&z(o.h.nr)&&(TIPPS[o.h.id]?.some(t=>t.id===o.h.t)||o.h.id==='eng'&&WAS[o.h.ri]))r.h={id:o.h.id,ri:WAS[o.h.ri]?o.h.ri:null,t:o.h.t||null,nr:o.h.nr,z:o.h.z===1?1:0};
  if(ob(o.m))for(const id in TIPPS)for(const t of TIPPS[id]){const v=o.m[id]?.[t.id];if(Array.isArray(v)&&v.length===3&&v.every(z)&&v[0]>=0&&v[1]>=0)(r.m[id]=r.m[id]||{})[t.id]=v}
  if(ob(o.m?.warm))for(const id of['tief','links','hochkant','quer']){const v=o.m.warm[id];if(Array.isArray(v)&&v.length===3&&v.every(z)&&v[0]>=0&&v[1]>=0)(r.m.warm=r.m.warm||{})[id]=v}
  return r}
const tippVon=(id,t)=>TIPPS[id]?.find(q=>q.id===t)||null;
/* Vor der Übung: Läuft ein Hinweis, gilt der Tipp ab der sechsten Aufnahme. Die ersten fünf bleiben wie immer, sonst fehlt der Vergleich.
   Wer den Tipp zeigt, muss G.wurfTipp=id setzen. Fehlt es, gilt die Übung als „ohne Tipp“ und verfälscht das gemessene Warmwerfen */
function tipp(st,wer='H'){const h=sauber(st?.wurf).h,q=h&&tippVon(h.id,h.t);return q?{id:q.id,ab:5,erst:wer==='J'?'Erst fünf wie immer!':'Erst fünf wie immer.',kopf:wer==='J'?'Jetzt mit Tipp!':'Jetzt mit Tipp.',probier:q.probier,zeig:q.zeig}:null}
/* Nach der Übung: speichert, lernt und sagt genau eine Sache */
function danach(st,e,wer='H',r=Math.random){const w=st.wurf=sauber(st.wurf);
  // punkte und mitte gehören immer zum Satz: beim Muster alle Pfeile, aus denen es kommt, beim Vergleich nur die mit Tipp, sonst die von heute
  const mit=(s,L,q)=>{const P=sammle(L).P;return{...s,...(q?{probier:q.probier,zeig:q.zeig}:{}),punkte:P.map(p=>[p.x,p.y]),mitte:P.length?[+mw(P.map(p=>p.x)).toFixed(1),+mw(P.map(p=>p.y)).toFixed(1)]:null}};
  if(!e?.a.some(q=>q.length))return mit(satz({reif:false,grund:e?.tipp?'tippen':'leer'},wer),[]);
  w.e.push({d:e.d||0,nr:++w.nr,a:e.a,ohne:e.ohne||0,tipp:e.tipp||0,...(e.t?{t:e.t}:{})});w.e=w.e.slice(-MAX);if(!e.t)merkeWarm(w.m,e);
  const h=w.h;
  if(h){const q=tippVon(h.id,h.t);if(q&&e.t===q.id)merke(w.m,h.id,q.id,nutzen(e,h.id));
    // Verglichen werden nur Aufnahmen mit dem Tipp, der gerade läuft, mit den zweiten Hälften von davor. Sonst sähe das Warmwerfen wie Erfolg aus. Er bleibt zwei Übungen, erst dann fällt ein Urteil oder ein neuer kommt
    const l=w.e.filter(x=>x.nr>h.nr&&(!q||x.t===q.id)).slice(-2),halb=q?L=>L.map(x=>({...x,a:x.a.slice(5),ohne:x.ohne*Math.max(0,x.a.length-5)/x.a.length})):L=>L,neu=halb(l),v=vergleich(halb(w.e.filter(x=>x.nr<=h.nr)),neu,h.id,h.ri),s={...satzDanach(v,h.id,h.ri,wer),stand:v.stand};
    if(v.stand==='besser'||w.nr-h.nr>=8){w.h=null;w.e=w.e.filter(x=>x.nr>h.nr);if(v.stand==='besser')return mit(s,neu)}
    else{if(q&&e.t===q.id&&(h.z=(h.z||0)+1)>=2){h.t=waehle(w.m,h.id,r).id;h.z=0}
      const g=gelernt(w.m,h.id),neues=g&&w.g!==h.id+g.besser;if(neues)w.g=h.id+g.besser;   // Gelerntes sagt er einmal, nicht nach jeder Übung
      return mit({...s,...(neues?{kopf:g.kopf,klein:g.klein}:{}),id:h.id,ri:h.ri,...(h.id==='eng'?{probier:`Ziel ein Stück ${GEGEN[h.ri]}.`,zeig:null}:{})},neu.length?neu:[e],tippVon(h.id,h.t))}}
  const l=lies(w.e),s=satz(l,wer),m=l.muster[0];if(!m)return mit(s,l.reif?w.e:[e]);
  const n=m.id==='eng'?null:waehle(w.m,m.id,r);w.h={id:m.id,ri:m.ri||null,t:n?.id||null,nr:w.nr,z:0};return mit(s,w.e,n)}

W.Wurf={AB,TIPPS,TEXT,warm,merkeWarm,einheit,lies,vergleich,satz,satzDanach,nutzen,merke,stand,waehle,gelernt,sauber,tipp,danach};
})(typeof window!=='undefined'?window:globalThis);
