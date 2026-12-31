/* 180's: Der Coach beantwortet Fragen zu den eigenen Würfen. Die Fragen bleiben auf diesem Gerät, eine KI gibt es nicht: Feste Regeln verstehen die Frage, gezählt wird in echten Daten.
   Drei Teile: 1. Der Zähler merkt sich jede Aufnahme (180.wuerfe). Mit Konto liest er beim Öffnen des Chats die eigenen älteren Spiele dazu. 2. Verstehen macht aus dem Satz eine Abfrage. 3. Antworten rechnet sie aus und sagt, woraus.
   Wo es schon eine Statistik gibt (p.st), kommt die Zahl von dort, damit Chat und Profil nie zwei verschiedene nennen. Begriffe stehen in js/coach-woerter.js.
   Er rät nie: Steht in der Frage ein Wort, das er nicht kennt, fragt er nach. Er spricht nicht. Während die Kamera liest, öffnet und rechnet er nicht. */
(function(){
const ja=(f,d)=>{try{return f()}catch(e){console.warn('Coach-Chat',e);return d}},obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),TAG=864e5;
const legen=(k,d)=>{try{localStorage.setItem(k,JSON.stringify(d));return true}catch{return false}},holen=k=>{try{const o=JSON.parse(localStorage.getItem(k));return obj(o)&&o.v===1&&obj(o.p)?o:{v:1,p:{}}}catch{return{v:1,p:{}}}};

/* ==================== 1. Der Zähler ====================
   180.wuerfe: {v:1,p:{Profil:{u Konto, ab seit wann, g:[Spiel], alt}}}. Spiel: t Beginn, e Ende, m Modus, s Startpunkte, d Doppelversuche {n:[Versuche,Treffer]}, f Punkte und Pfeile der ersten 9,
   b bestes Leg, y verlorene Legs, id Kennung am Server, k 1 vom Server geholt, o 1 wo die Legs anfingen ist unklar, v Aufnahmen als Text. bis: so weit ist das Konto gelesen, ganz: einmal bis zum Ende, x: Beginn der Spiele, die sich nicht eindeutig nachrechnen lassen.
   Eine Aufnahme: je Pfeil ein Zeichen (A daneben, dann jede Zahl als Einfach, Doppel, Triple), _ Feld unbekannt (als Zahl eingegeben), . nicht geworfen (mit „Weiter“ aufgefüllt),
   danach ! überworfen, * Leg beendet, =Summe, wenn die Pfeile sie nicht ergeben. Komma trennt Aufnahmen, Strichpunkt Legs.
   alt: die ältesten Spiele zusammengezählt, sobald es mehr als MAX werden. So gehen Zahlen für „insgesamt“ nicht verloren und der Speicher bleibt klein */
const KEY='180.wuerfe',MAX=1500,Z='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+';
const nr=d=>!d.m?0:d.n===25?60+d.m:(d.n-1)*3+d.m,feldVon=k=>k<1?{n:0,m:0}:k>60?{n:25,m:k-60}:{n:Math.ceil(k/3),m:(k-1)%3+1},WERT=Array.from({length:63},(_,k)=>{const f=feldVon(k);return f.n*f.m});
const leer=p=>({u:p.cloud||null,ab:Date.now(),g:[],alt:{n:0,d:0,sp:0,s:{},f:{},b:0,bis:0,von:0},bis:0,ganz:0,x:[]});
const spielOk=g=>obj(g)&&Number.isFinite(g.t)&&Number.isFinite(g.e)&&typeof g.m==='string'&&typeof g.v==='string';
let D=null,C=new Map();
function lies(){if(D)return D;D=holen(KEY);for(const k in D.p){const e=D.p[k];if(!obj(e)||!Array.isArray(e.g)){delete D.p[k];continue}e.g=e.g.filter(spielOk);const a=obj(e.alt)?e.alt:{};
    e.alt={n:+a.n||0,d:+a.d||0,sp:+a.sp||0,s:obj(a.s)?a.s:{},f:obj(a.f)?a.f:{},b:+a.b||0,bis:+a.bis||0,von:+a.von||0};e.bis=+e.bis||0;e.x=Array.isArray(e.x)?e.x.filter(Number.isFinite):[];e.ab=Number.isFinite(e.ab)?e.ab:Date.now()}return D}
// Gehört der Stand einem anderen Konto, zählt er nicht mit
function von(p){const d=lies();let e=d.p[p.id];if(e&&e.u&&e.u!==(p.cloud||null))e=null;if(!e){e=d.p[p.id]=leer(p);C.delete(p.id)}if(p.cloud)e.u=p.cloud;return e}
function sichern(){C.clear();if(legen(KEY,D))return;for(const e of Object.values(D.p))einlagern(e,Math.max(200,e.g.length>>1));legen(KEY,D)}
function einlagern(e,max){if(e.g.length<=max)return;const a=e.alt;e.g.sort((a,b)=>a.t-b.t);for(const g of e.g.splice(0,e.g.length-max)){a.bis=Math.max(a.bis,g.t);a.von=Math.min(a.von||g.e,g.e);if(g.m!=='x01')continue;a.sp++;for(const v of lesen(g)){a.n++;a.d+=v.k;a.s[v.s]=(a.s[v.s]||0)+1;if(v.b)a.b++;if(v.c)a.f[v.s]=(a.f[v.s]||0)+1}}}
function kodiert(g,i){const ds=g.log.filter(d=>d.p===i),x=g.mode==='x01',legs=[[]];let k=0,leg=null;
  for(const v of g.visits.filter(v=>v.p===i)){const l=ds.slice(k,k+=v.u??v.n??3),co=x&&v.co>0;if(x&&leg!==null&&v.leg!==leg)legs.push([]);leg=v.leg;
    const t=l.map((d,j)=>d.src==='auto'?'.':d.src==='key'&&!(co&&j===l.length-1&&d.m===2)?'_':Z[nr(d)]).join(''),sum=l.reduce((a,d)=>a+(d.m?d.n*d.m:0),0),unklar=t.includes('_');
    legs.at(-1).push(t+(v.bust?'!':'')+(co?'*':'')+(x&&(unklar||(v.bust?0:sum)!==(v.sum||0))?'='+(v.sum||0):''))}
  return legs.map(l=>l.join(',')).join(';')}
function lesen(g){const r=[],x=g.m==='x01';let nl=0;for(const L of g.v.split(';')){nl++;let rest=g.s||0;for(const t of L?L.split(','):[]){const m=/^([A-Za-z0-9+_.]{0,3})(!?)(\*?)(?:=(\d+))?$/.exec(t);if(!m)continue;
      const d=[];let s=0;for(const c of m[1]){const k=c==='_'?-1:c==='.'?-2:Z.indexOf(c);d.push(k);if(k>0)s+=WERT[k]}if(m[4]!==undefined)s=+m[4];else if(m[2])s=0;
      const v={s,d,b:!!m[2],c:!!m[3],k:m[3]?d.length:3,r:x?rest:0,l:nl};if(g.o)v.r=0;rest-=s;r.push(v)}}return r}
function daten(p){const e=von(p);let c=C.get(p.id);if(!c){c=e.g.map(g=>({...g,l:lesen(g)}));C.set(p.id,c)}return{g:c,alt:e.alt,ab:c.reduce((a,g)=>Math.min(a,g.e),e.alt.von||e.ab),e}}
const raus=t=>{for(const e of Object.values(lies().p))e.g=e.g.filter(g=>g.t!==t)};
function merke(g){D=null;lies();raus(g.t0);   // Der Beginn ist die Kennung: Nach einer Korrektur ersetzt das Spiel seinen Eintrag
  g.ps.forEach((q,i)=>{const p=q.kind==='p'&&prof(q.pid);if(!p||!g.log.some(d=>d.p===i&&d.src!=='auto'))return;const e=von(p),x=g.mode==='x01',dbl=g.dbl?.[i],S=gameStats(g,i);
    e.g.push({t:g.t0,e:Date.now(),m:g.mode,...(g.cid?{id:g.cid}:{}),...(x?{f:[S.f9p,S.f9d],b:S.best}:{}),...(x?{s:q.hc?Math.max(101,g.o.start-q.hc):g.o.start}:{}),...(x&&g.ps.length>1?{w:g.over===i?1:0}:{}),...(x?{y:Math.max(0,(g.legLog?.length||0)-(S.legsW||0))}:{}),...(dbl&&Object.keys(dbl).length?{d:JSON.parse(JSON.stringify(dbl))}:{}),v:kodiert(g,i)});einlagern(e,MAX)});
  sichern()}
const _fin=finishGame;finishGame=function(){const g=G,neu=!!g&&!g.rec,r=_fin.apply(this,arguments);if(neu)ja(()=>merke(g));return r};
const _undo=undo;undo=function(){const war=G&&G.over!=null?G.t0:null,r=_undo.apply(this,arguments);if(war!==null&&G&&G.over==null&&G.t0===war)ja(()=>{raus(war);sichern()});return r};
const _del=ACT.delprof;ACT.delprof=function(){const id=me()?.id,r=_del.apply(this,arguments);if(id&&!P.some(q=>q.id===id))ja(()=>{delete lies().p[id];sichern();const v=holen(VKEY);delete v.p[id];legen(VKEY,v)});return r};

/* ---------- Ältere Spiele aus dem Konto ----------
   Nur lesen, nur die eigenen Pfeile, mit den Rechten, die js/cloud.js und js/coach-konto.js schon nutzen. In Stücken, nur solange der Chat offen ist und keine Kamera liest.
   Am Server liegen die Pfeile je Aufnahme, aber nicht, ob sie überworfen war oder wo ein verlorenes Leg endete. Das wird nachgespielt: Es gilt nur, was mit den gespeicherten Summen
   dieses Spiels (Punkte, erste 9, Legs, Verteilung der Aufnahmen) genau aufgeht. Geht es nicht auf oder auf zwei Arten, fehlt das Spiel, und der Coach sagt das. Geschätzt wird nichts */
const STUECK=8,GRENZE=400;
/* Ergebnis: je Ablauf, also welche Aufnahme überworfen (!) oder beendet (*) war, wie viele Aufteilungen auf Legs dazu passen (höchstens 2) und eine davon.
   | heißt: Danach begann ein neues Leg, weil ein anderer gewonnen hat. Für Summen reicht ein eindeutiger Ablauf, für Rest und Doppel braucht es auch die eine Aufteilung.
   null: zu viele Möglichkeiten, das Spiel bleibt draußen */
function nachspiel(V,start,out,z){const n=V.length,lost=Math.max(0,(z.legs||0)-(z.legsw||0)),roh=V.map(v=>v.reduce((a,d)=>a+d.n*d.m,0)),minus=roh.reduce((a,b)=>a+b,0)-(z.pts||0),M=new Map(),NIX=new Map();let voll=false;if(minus<0)return NIX;
  // Ab jeder Aufnahme ein Leg spielen, bis es beendet ist: Zeichen, überworfene Punkte und Punkte der ersten 9 bis dahin. e: beendet
  const seg=V.map((_,i)=>{let rest=start,mm=0,ff=0,a='';const r=[];for(let x=i;x<n;x++){let q=rest,wie='.',um=-1;const v=V[x],L=v.length;for(let j=0;j<L;j++){const d=v[j];q-=d.n*d.m;const zu=out===1||(out===3?d.m>1:d.m===2);if(q===0&&zu){wie='*';um=j;break}if(q<0||q===0||q===1&&out!==1){wie='!';um=j;break}}
    if(um>=0?um!==L-1:L!==3)break;a+=wie;if(wie==='!')mm+=roh[x];else{rest=q;if(x-i<3)ff+=roh[x]}r.push({a,m:mm,f:ff,e:wie==='*',x:x+1});if(wie==='*')break}return r});
  // Jedes Leg endet mit dem eigenen Check oder dem eines anderen. Nur bei kurzem Anfang kann ein anderer fertig sein, bevor man selbst dran war
  const mind=start>180,ende=new Map([['',[1,'']]]),B=new Map();
  // Grenzen: So wenig oder so viel kann ab hier noch zusammenkommen. Was nicht mehr aufgeht, wird nicht weiter verfolgt
  const grenze=(i,l,w)=>{if(i===n)return!w&&(!l||!mind)?[0,0,0,0]:null;if(l+w<1||l+w>n-i&&mind)return null;const k=i*1e4+l*100+w;if(B.has(k))return B.get(k);let r=null;for(const s of seg[i]){const g=s.e?w?grenze(s.x,l,w-1):null:l?grenze(s.x,l-1,w):null;if(!g)continue;const t=[g[0]+s.m,g[1]+s.m,g[2]+s.f,g[3]+s.f];r=r?[Math.min(r[0],t[0]),Math.max(r[1],t[1]),Math.min(r[2],t[2]),Math.max(r[3],t[3])]:t}B.set(k,r);return r};
  const geh=(i,l,w,m,f)=>{if(voll)return NIX;const g=grenze(i,l,w);if(!g||m<g[0]||m>g[1]||f<g[2]||f>g[3])return NIX;if(i===n)return ende;const key=[i,l,w,m,f].join();if(M.has(key))return M.get(key);if(M.size>2e5){voll=true;return NIX}const e=new Map();
    for(const s of seg[i]){if(s.e?!w:!l)continue;for(const[a,[c,b]]of geh(s.x,s.e?l:l-1,s.e?w-1:w,m-s.m,f-s.f)){const x=s.a+a,o=e.get(x);if(o)o[0]=Math.min(2,o[0]+c);else if(e.size>=GRENZE){voll=true;return NIX}else e.set(x,[c,s.a+(s.e?'':'|')+b])}}
    M.set(key,e);return e};
  const r=geh(0,lost,z.legsw||0,minus,z.f9p||0);return voll?null:r}
const zugr=t=>t.match(/.\|?/g)||[];
function vomKonto(z,w){const m=z.matches,o=m.opts||{},x=m.mode==='x01',s=z.summary||{},t0=Date.parse(m.started_at),en=Date.parse(m.ended_at);if(!Number.isFinite(t0)||!Object.hasOwn(MODES,m.mode))return null;
  const A=new Map();for(const d of w){if(!A.has(d.visit))A.set(d.visit,[]);A.get(d.visit).push({n:+d.n||0,m:+d.m||0,src:d.src})}const V=[...A].sort((a,b)=>a[0]-b[0]).map(q=>q[1]);if(!V.some(v=>v.some(d=>d.src!=='auto')))return null;
  const g={t:t0,e:en>=t0&&en-t0<216e5?en:t0+18e5,m:m.mode,id:String(m.client_id||'').slice(0,80),k:1},ze=(v,co)=>v.map((d,j)=>d.src==='auto'?'.':d.src==='key'&&!(co&&j===v.length-1&&d.m===2)?'_':Z[nr(d)]).join('');
  if(!x)return{...g,v:V.map(v=>ze(v)).join(',')};
  const start=+o.start,out=+o.out||2,eimer=t=>{const b=[0,0,0,0,0,0,0];zugr(t).forEach((q,i)=>{const x=q[0]==='!'?0:V[i].reduce((a,d)=>a+d.n*d.m,0);b[x>=180?6:x>=140?5:x>=100?4:x>=80?3:x>=60?2:x>=40?1:0]++});return b.join()};
  const M=start>0&&V.length<400?nachspiel(V,start,out,s):null,L=[...M||[]].filter(([t])=>!Array.isArray(s.vb)||eimer(t)===s.vb.join());if(L.length!==1)return{...g,fehlt:1};
  const klar=L[0][1][0]===1,q=zugr(L[0][1][1]),dbl={};let rest=start,txt='';q.forEach((c,i)=>{const v=V[i],sum=c[0]==='!'?0:v.reduce((a,d)=>a+d.n*d.m,0);
    if(klar&&out===2){let r=rest;v.forEach((d,j)=>{const t=d.src==='key'||d.src==='auto'?0:r===50?(j===2||d.n===25?25:0):r<=40&&r%2===0&&r>0?r/2:0;if(t){const e=dbl[t]=dbl[t]||[0,0];e[0]++;if(d.m===2&&d.n===t)e[1]++}r-=d.n*d.m})}
    const ez=ze(v,c[0]==='*');txt+=ez+(c[0]==='.'?'':c[0])+(ez.includes('_')||c[0]!=='!'&&v.some(d=>d.src==='auto'&&d.m)?'='+sum:'');rest=c[0]==='*'||klar&&c[1]?start:rest-sum;if(i<q.length-1)txt+=klar&&(c[0]==='*'||c[1])?';':','});
  return{...g,s:start,f:[+s.f9p||0,+s.f9d||0],b:+s.best||0,...(s.multi===true&&typeof z.won==='boolean'?{w:z.won?1:0}:{}),...(Object.keys(dbl).length?{d:dbl}:{}),...(klar?{}:{o:1}),y:Math.max(0,(s.legs||0)-(s.legsw||0)),v:txt}}
let Lade={u:null,st:'',n:0,von:0},ladeNr=0;
const offenChat=()=>!!document.querySelector('.cf')&&!liest();
async function hole(p,nachher){const u=p.cloud,sb=window.__sb,nr_=++ladeNr;if(!u){Lade={u:null,st:'',n:0,von:0};return}const gilt=()=>nr_===ladeNr&&window.CL?.user?.id===u&&offenChat()&&P.some(q=>q.id===p.id&&q.cloud===u);
  if(!sb||window.CL?.user?.id!==u){Lade={u,st:'ab',n:0,von:0};return}Lade={u,st:'laedt',n:0,von:0};nachher?.();
  try{const ab=von(p).bis,seit=ab?new Date(ab-6e4).toISOString():'1970-01-01T00:00:00.000Z',z=[];
    for(let k=0;;k+=500){const a=await sb.from('match_players').select('match,idx,summary,won,matches!inner(client_id,mode,opts,started_at,ended_at)').eq('player',u).gte('matches.ended_at',seit).order('match').range(k,k+499);if(a.error)throw a.error;if(!gilt())return;z.push(...a.data);if(a.data.length<500)break}
    const bekannt=()=>{const e=von(p);return{id:new Set(e.g.map(g=>g.id).filter(Boolean)),t:new Set([...e.g.map(g=>g.t),...e.x]),alt:e.alt.sp?e.alt.bis:-1}},b0=bekannt(),neuQ=(q,b)=>!b.id.has(String(q.matches.client_id||'').slice(0,80))&&!b.t.has(Date.parse(q.matches.started_at))&&Date.parse(q.matches.started_at)>b.alt;
    const neu=z.filter(q=>q.matches&&neuQ(q,b0)).sort((a,b)=>Date.parse(a.matches.ended_at)-Date.parse(b.matches.ended_at));Lade.von=neu.length;nachher?.();
    for(let i=0;i<neu.length;i+=STUECK){const teil=neu.slice(i,i+STUECK),w=[];
      for(const ix of new Set(teil.map(q=>q.idx)))for(let k=0;;k+=1000){const a=await sb.from('throws').select('id,match,visit,n,m,src').eq('idx',ix).in('match',teil.filter(q=>q.idx===ix).map(q=>q.match)).order('id').range(k,k+999);if(a.error)throw a.error;if(!gilt())return;w.push(...a.data);if(a.data.length<1000)break}
      // Erst jetzt nachsehen: Inzwischen kann dasselbe Spiel hier dazugekommen sein. Was auf diesem Gerät gezählt ist, geht vor
      D=null;const e=von(p),b=bekannt();for(const q of teil){if(!neuQ(q,b))continue;const g=ja(()=>vomKonto(q,w.filter(d=>d.match===q.match)),null);if(!g)continue;b.t.add(g.t);if(g.fehlt)e.x.push(g.t);else e.g.push(g)}
      e.g.sort((a,b)=>a.t-b.t);e.x=e.x.slice(-2000);einlagern(e,MAX);e.bis=Math.max(e.bis,...teil.map(q=>Date.parse(q.matches.ended_at)||0));sichern();Lade.n=Math.min(neu.length,i+STUECK);nachher?.();await new Promise(r=>setTimeout(r,0));if(!gilt())return}
    const e=von(p);e.ganz=1;sichern();Lade={u,st:'da',n:neu.length,von:neu.length}}
  catch(e){if(nr_!==ladeNr)return;console.warn('Coach-Chat, Konto',e?.message||e);Lade={u,st:'netz',n:Lade.n,von:Lade.von}}
  finally{if(nr_===ladeNr&&Lade.st==='laedt')Lade.st='ab';if(nr_===ladeNr)nachher?.(true)}}
/* Worauf die Zahl beruht, solange nicht alles da ist */
function stand(p){if(!p.cloud)return'';const e=von(p);if(Lade.u===p.cloud&&Lade.st==='laedt')return` Ich lade noch ältere Spiele aus deinem Konto${Lade.von?`, ${Lade.n} von ${Lade.von}`:''}. Die Zahl kann noch steigen.`;if(Lade.st==='da'&&Lade.u===p.cloud)return'';return e.ganz?' Neue Spiele von anderen Geräten sind gerade nicht dabei, das Konto ist nicht erreichbar.':' Ältere Spiele aus deinem Konto fehlen noch, es ist gerade nicht erreichbar.'}

/* ==================== 2. Verstehen ==================== */
const norm=s=>String(s??'').slice(0,300).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'`´]/g,'')
  .replace(/(\d)\.(\d{3})\b/g,'$1$2').replace(/(\d)\s*\+/g,'$1 plus ').replace(/(\d)\s*[-–]\s*(\d)/g,'$1 bis $2').replace(/(\d),(?=\s)/g,'$1 und ').replace(/%/g,' prozent ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\bwi+e? ?o[ft]{1,3}\b/g,'wie oft').replace(/\bwie? ?(fiel|vil)(e?)\b/g,'wie viel$2').replace(/\boff+t+\b/g,'oft');
/* Zahlen in Worten, 0 bis 180 */
const ZAHL=(()=>{const e=['null','eins','zwei','drei','vier','fuenf','sechs','sieben','acht','neun','zehn','elf','zwoelf','dreizehn','vierzehn','fuenfzehn','sechzehn','siebzehn','achtzehn','neunzehn'],z=['','','zwanzig','dreissig','vierzig','fuenfzig','sechzig','siebzig','achtzig','neunzig'],k=n=>n===1?'ein':e[n],M=new Map(),
  bis99=n=>n<20?e[n]:(n%10?k(n%10)+'und':'')+z[n/10|0];for(let n=0;n<=180;n++){if(n<100)M.set(bis99(n),n);else{const r=n-100,t=r?bis99(r):'';for(const v of['hundert','einhundert']){M.set(v+t,n);if(t)M.set(v+'und'+t,n)}}}
  M.set('zwo',2);M.set('twenty',20);M.set('forty',40);M.set('sixty',60);M.set('eighty',80);M.set('hundred',100);return M})();
/* Wörter mit Bedeutung. Links steht, wie es weiterverarbeitet wird, rechts die Schreibweisen */
const SINN={doppel:'doppel double doppler dopple dbl',triple:'triple trippel tripel treble dreifach dreifache dreifachen',einfach:'einfach einfache einfachen single singel',bull:'bull',feld:'feld felder segment',
  aufnahme:'aufnahme aufnahmen aufnahmne runde runden visit',punkte:'punkte punkten punkt score scores gescort gescored scoring',wurf:'wurf wuerfe wuerfen geworfen werfe werf werfen schmeisse geschmissen warf',treffer:'getroffen treffe treffer treffen treff traf',pfeil:'pfeil pfeile pfeilen dart darts',
  finish:'finish finishes finishs finishe checkout checkouts check checks gecheckt checke checken auscheck ausgemacht ausgecheckt beendet beende finishing',rest:'rest restes uebrig',schnitt:'schnitt average durchschnitt avg averages punkteschnitt durchschnittlich schnittlich averages',
  ueber:'ueber groesser hoeher',unter:'unter kleiner',drueber:'drueber darueber oberhalb zuhoch',drunter:'drunter darunter unterhalb zutief',links:'links linke linken',rechts:'rechts rechte rechten',hoch:'hoch oben',tief:'tief unten',daneben:'daneben neben vorbei danebenwerfe',streu:'streuung streue ziehe zieh ziehen richtung lande landen zug',
  zwischen:'zwischen',mindestens:'mindestens mind minimum',hoechstens:'hoechstens maximal',weniger:'weniger wenigste wenigsten',plus:'plus aufwaerts',heute:'heute heut',gestern:'gestern',vorgestern:'vorgestern',woche:'woche wochen',monat:'monat monate monaten',jahr:'jahr jahre jahren',tage:'tage tagen',letzte:'letzte letzten letzter letztes vergangene vergangenen vergangener vorige vorigen voriger voriges',diese:'dieses',
  spiel:'spiel spiele spielen match matches partie partien gespielt spiels',leg:'leg legs',best:'beste bestes bester besten hoechste hoechstes hoechsten hoechster groesste groesstes groessten staerkste staerkstes staerksten top rekord bestwert',schlecht:'schlechteste schlechtestes schlechtesten schlechter schlecht schwaechste schwaechstes schwaechsten schlimmste schlimmstes niedrigste schwach schwache',lieblingsdoppel:'lieblingsdoppel',
  kurz:'kuerzeste kuerzestes kuerzesten schnellste schnellstes schnellsten',doppelquote:'doppelquote doppelquoten',checkquote:'checkoutquote checkquote finishquote',quote:'quote quoten prozent prozentual trefferquote erfolgsquote',entwicklung:'entwicklung entwickelt entwickle verlauf trend fortschritt fortschritte formkurve form steigerung gesteigert',besser:'besser verbessert verbessere',
  erste:'erste ersten first',insgesamt:'insgesamt gesamt jemals ueberhaupt bisher total alltime immer',ueben:'ueben uebe uebung uebungen trainieren trainiere training trainings trainingsplan plan empfiehlst empfehlung empfehlen verbessern arbeiten tipp tipps',schwaeche:'schwaeche schwaechen problem probleme fehler',staerke:'staerke staerken',
  verlieren:'verliere verloren verlier verlieren niederlage niederlagen verlor',gewonnen:'gewonnen gewinne siege sieg gewinnen gewonnene siegquote gewann',hilfe:'hilfe help kannste',haeufig:'haeufig haeufigste haeufigsten haeufigstes meiste meisten',bedeutet:'bedeutet bedeuten heisst heissen bedeutung erklaer erklaere erklaeren',
  trenn:'gegen gegner wann uhr uhrzeit morgens abends nachts mittags montag dienstag mittwoch donnerstag freitag samstag sonntag montags dienstags mittwochs donnerstags freitags samstags sonntags wochenende online bot bots zuhause cricket'};
const MONAT=['januar','februar','maerz','april','mai','juni','juli','august','september','oktober','november','dezember'];
const SIN=new Map();for(const[k,l]of Object.entries(SINN))for(const w of l.split(' '))SIN.set(w,k);MONAT.forEach((m,i)=>SIN.set(m,'monat:'+i));
const FUELL=new Set(window.DartFuellwoerter),WORT=window.DartWoerter,BEGR=WORT.flatMap(b=>b.w.map(w=>[w.replace(/ /g,''),w.split(' ').length,b])).sort((a,b)=>b[0].length-a[0].length);
for(const w of['drei','im','bett','in','a','mad','house','o','n','and'])FUELL.add(w);
/* Abstand mit Vertauschen, bricht ab, sobald er über g liegt */
function abstand(a,b,g){if(Math.abs(a.length-b.length)>g)return 99;let v=[],u=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const z=[i];let min=i;for(let j=1;j<=b.length;j++){let x=Math.min(u[j]+1,z[j-1]+1,u[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])x=Math.min(x,v[j-2]+1);z.push(x);if(x<min)min=x}if(min>g)return 99;v=u;u=z}return u[b.length]}
const spiel=n=>n<4?0:n<6?1:n<13?2:3,einmal=w=>w.replace(/(.)\1+/g,'$1');
const LISTE=[...SIN.keys(),...ZAHL.keys()].filter(w=>w.length>3);
/* Verneinungen drehen die Frage um. Sie sind nie Füllwörter, auch nicht mit Tippfehler */
const NEIN='nicht nie niemals kein keine keinen keiner keinem keines keins ohne weder ausser statt anstatt nichts nix verfehlt verfehle verpasst verpasse nichtmal'.split(' '),NEINW=new Set([...NEIN,'nich','nit','nee','nein','net','ned']);
/* Füllwörter, die doch etwas ändern können. Sie gelten nur dort, wo eine Regel sie verbraucht (DARF) */
const HEIKEL=new Set('ab als bis vor seit nach jede jedem jeden pro tag naechstes ob oder und oefter er ihr sie sein seine wir wer wem wen euch dein deine weil wenn warum wieso woran wo weit weiter lange mehr dann muss soll sollte werde werden wird wuerde waere waeren etwa ungefaehr circa bett mad house'.split(' '));
const FREMD=new Set('wetter fussball bundesliga tor tore witz witze musik essen politik kochen rezept film films lied auto geld liebe'.split(' '));
function deute(w){if(FREMD.has(w))return undefined;if(NEINW.has(w))return'nein';if(/^\d+$/.test(w))return+w;let m=/^(\d+)(er|ern|ers|iger|ziger|ger|ig)$/.exec(w);if(m)return+m[1];if(ZAHL.has(w))return ZAHL.get(w);if(SIN.has(w))return SIN.get(w);if(FUELL.has(w))return w;if(w.length>3&&NEIN.some(q=>q.length>3&&abstand(w,q,1)===1))return'nein';
  m=/^(.*?)(er|ern|ers)$/.exec(w);if(m&&ZAHL.has(m[1]))return ZAHL.get(m[1]);if(w.length<4)return undefined;
  const g=spiel(w.length);let b=99,t=[];for(const q of LISTE){const d=abstand(w,q,g);if(d>g||d===2&&w[0]!==q[0])continue;if(d<b){b=d;t=[q]}else if(d===b)t.push(q)}
  // Kurze Füllwörter nur mit Dreher: „alte“ ist nicht „alle“, „zeit“ ist nicht „seit“
  if(b>1||!t.length)for(const q of FUELL)if(q.length>3&&abstand(w,q,1)===1&&(q.length>5&&w.length>4||[...w].sort().join()===[...q].sort().join()))return q;
  if(!t.length)return undefined;const r=new Set(t.map(q=>ZAHL.has(q)?ZAHL.get(q):SIN.get(q)));return r.size===1?[...r][0]:undefined}   // zwei gleich gute Deutungen: nicht raten
/* Dart-Begriffe im Satz: erst genau, dann mit Tippfehler. Ganze bekannte Wörter werden nie zu einem anderen Begriff verbogen */
function begriff(w,i){for(let n=Math.min(4,w.length-i);n;n--){const s=w.slice(i,i+n).join(''),t=BEGR.find(b=>b[0]===s);if(!t)continue;
    // „bull inish“ ist das Bull-Finish mit Tippfehler, nicht das Bull
    for(let m=Math.min(4,w.length-i);m>n;m--){if(w.slice(i+n,i+m).some(q=>/^\d+$/.test(q)||ZAHL.has(q)||SIN.has(q)||FUELL.has(q)))continue;const l=w.slice(i,i+m).join(''),u=BEGR.find(b=>b[0].startsWith(s)&&b[0].length>7&&abstand(l,b[0],1)===1);if(u)return[u[2],m]}return[t[2],n]}
  for(let n=Math.min(4,w.length-i);n;n--){const L=w.slice(i,i+n),s=L.join('');if(L.every(q=>/^\d+$/.test(q)||ZAHL.has(q)||SIN.has(q)||FUELL.has(q)))continue;if(n>1&&(FUELL.has(L[0])&&!/^(drei|a|in)$/.test(L[0])||/^(getr|gew|wurf|treff)/.test(L.at(-1))))continue;let b=null,bd=9;
    for(const[q,,x]of BEGR){const l=q.length,g=l<4?0:l<8?1:l<13?2:3,d=l<4?(einmal(s)===q&&s.length<=l+1?1:99):abstand(s,q,g);if(d<=g+(l<4)&&d<bd&&(l>7||s[0]===q[0]||d===1&&l>5)){b=x;bd=d}}
    if(b){const eig=n===1?deute(s):undefined;if(eig==='nein')continue;if(eig!=null&&!FUELL.has(eig)&&LISTE.some(q=>abstand(s,q,bd)<bd))continue;return[b,n]}}
  return null}
function zeichen(text){const w=norm(text).replace(/\b(doppel|double|dbl|d|triple|trippel|tripel|treble|t|single|einfach|s|feld|bull|ton)(\d{1,3})\b/g,'$1 $2').replace(/\bzu (hoch|tief)\b/g,'zu$1').replace(/\bcheck out\b/g,'checkout').replace(/\bein hundert/g,'einhundert').replace(/\bbis zu\b/g,'bis').split(' ').filter(Boolean),r=[],fremd=[],src=new Map();
  for(let i=0;i<w.length;){const q=w[i],n1=w[i+1];
    if(/^[dts]$/.test(q)&&n1&&typeof deute(n1)==='number'){r.push({d:'doppel',t:'triple',s:'einfach'}[q]);i++;continue}
    const b=begriff(w,i);if(b){const z=b[0].n==='Ton'?deute(w[i+b[1]]??''):null;if(typeof z==='number'&&z>0&&z<=80){r.push({b:WORT.find(x=>x.summe&&x.summe[0]===100+z)||{n:`Ton ${z}`,summe:[100+z,100+z],was:`Ton ${z} sind ${100+z} Punkte mit einer Aufnahme.`}});i+=b[1]+1;continue}
      if(b[0].n==='Shanghai'||!['doppel','einfach'].includes(r.at(-1))||b[0].feld?.n!==25)r.push({b:b[0]});else{const m=r.pop();r.push({b:WORT.find(x=>x.feld?.n===25&&x.feld.m===(m==='doppel'?2:1))})}i+=b[1];continue}
    const v=deute(q);i++;if(v===undefined){fremd.push(q);r.push('?')}else{r.push(v);if(!src.has(v))src.set(v,q)}}
  return{r,fremd,src}}

const mitternacht=(d=new Date())=>new Date(d.getFullYear(),d.getMonth(),d.getDate()),tag=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'long',...(new Date(t).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
const JAHR=n=>typeof n==='number'&&n>1999&&n<2100,MO=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
/* Zeitraum aus dem Satz nehmen, damit „letzte 10 Spiele“ nicht als 10 Punkte gilt */
function zeitraum(r){const h=mitternacht(),y=h.getFullYear(),m=h.getMonth(),mo=new Date(y,m,h.getDate()-(h.getDay()+6)%7),d=(a,b)=>new Date(a.getFullYear(),a.getMonth(),a.getDate()+b),Zt=(t,von,bis)=>({t,von:+von,bis:+(bis||Infinity)});
  const nimm=(i,n,z)=>{r.splice(i,n);if(z?.von!==undefined){let k=i;while(['dem','der','den'].includes(r[k-1]))k--;if(r[k-1]==='seit'){r.splice(k-1,i-k+1);i=k-1;z={t:`seit dem ${tag(z.von)}`,von:z.von,bis:Infinity}}}r.pos=i;return z};
  for(let i=0;i<r.length;i++){const a=r[i],b=r[i+1],c=r[i+2],die=/^(diese[rnms]?|aktuelle[rn]?)$/.test(a)||a==='diese';
    if(a==='heute')return nimm(i,1,Zt('heute',h));if(a==='vorgestern')return nimm(i,1,Zt('vorgestern',d(h,-2),d(h,-1)));if(['vor','seit'].includes(a)&&typeof b==='number'&&b>0&&b<1000&&c==='tage')return a==='vor'?nimm(i,3,Zt(`vor ${b} ${b===1?'Tag':'Tagen'}`,d(h,-b),d(h,1-b))):nimm(i,3,Zt(`seit dem ${tag(d(h,-b))}`,d(h,-b)));if(a==='gestern')return nimm(i,1,Zt('gestern',d(h,-1),h));
    if(die&&b==='woche')return nimm(i,2,Zt('diese Woche',mo));if(die&&b==='monat')return nimm(i,2,Zt('diesen Monat',new Date(y,m,1)));if(die&&b==='jahr')return nimm(i,2,Zt('dieses Jahr',new Date(y,0,1)));
    if(a==='letzte'){if(b==='woche')return nimm(i,2,Zt('letzte Woche',d(mo,-7),mo));if(b==='monat')return nimm(i,2,Zt('letzten Monat',new Date(y,m-1,1),new Date(y,m,1)));if(b==='jahr')return nimm(i,2,Zt('letztes Jahr',new Date(y-1,0,1),new Date(y,0,1)));
      if(b==='spiel')return nimm(i,2,{t:'im letzten Spiel',sp:1});if(b==='leg')return nimm(i,2,{t:'im letzten Leg',lg:1});
      if(typeof b==='number'&&b>0){if(c==='leg')return nimm(i,3,{t:b===1?'im letzten Leg':`in den letzten ${b} Legs`,lg:b});if(c==='spiel')return nimm(i,3,{t:b===1?'im letzten Spiel':`in den letzten ${b} Spielen`,sp:b});const f={tage:1,woche:7,monat:30}[c];if(f)return nimm(i,3,Zt(`in den letzten ${b*f} Tagen`,d(h,1-b*f)))}}
    if(/^monat:/.test(a)){const k=+a.slice(6),jz=JAHR(b)?b:0,vt=typeof r[i-1]==='number'?r[i-1]:0,vm=r[i-1]==='monat'?1:0;let j=jz||(k>m?y-1:y);
      if(vt&&/^(am|vom|dem)$/.test(r[i-2])){if(!jz&&+new Date(j,k,vt)>+h)j--;const x=new Date(j,k,vt);if(vt<1||x.getMonth()!==k)return undefined;return nimm(i-1,jz?3:2,Zt(`am ${tag(x)}`,x,d(x,1)))}
      if(vt)return undefined;return nimm(i-vm,1+vm+(jz?1:0),Zt('im '+MO[k]+(j!==y?' '+j:''),new Date(j,k,1),new Date(j,k+1,1)))}
    if(JAHR(a)&&!/^(punkte|rest|mal)$/.test(b)){const v=r[i-1]==='jahr'?1:0;return nimm(i-v,1+v,Zt('im Jahr '+a,new Date(a,0,1),new Date(a+1,0,1)))}
    if(a==='insgesamt')return nimm(i,1,null)}
  return undefined}
const FELDER=n=>Number.isInteger(n)&&(n>0&&n<21||n===25),MULT={einfach:1,doppel:2,triple:3},gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* Aus dem Satz wird eine Abfrage {i:was, …}. i 'fremd' heißt nicht verstanden. meinst: so hätte er es verstanden, wenn ein unbekanntes Wort egal ist */
function versteh(text,vorher){const{r,fremd,src}=zeichen(text);if(!r.length)return{i:'leer'};const q=deuten(r,vorher,norm(text),src);if(q.nein)return q;if(fremd.length&&q.i!=='fremd')return{i:'fremd',wort:fremd[0],...(['hallo','danke','hilfe','du'].includes(q.i)?{}:{meinst:q})};return fremd.length?{...q,wort:fremd[0]}:q}
/* Zwei Zeiträume nur, wenn sie aneinander grenzen („heute und gestern“). „bei 301“ gehört auch hierher: Es wählt Spiele aus */
function wahl(r){let z=zeitraum(r);const k=r.pos;if(z&&z.von!==undefined&&['und','oder'].includes(r[k])){const s=r.slice(k+1);while(['in','im','am','der','den','dem','die'].includes(s[0]))s.shift();const vor=s.length,b=zeitraum(s);
    if(b?.von!==undefined&&s.pos===0&&s.length<vor&&(b.bis===z.von||z.bis===b.von)){z={t:`${z.t} und ${b.t}`,von:Math.min(z.von,b.von),bis:Math.max(z.bis,b.bis)};r.splice(k,r.length-k,...s)}}
  const i=r.findIndex((a,i)=>[301,501,701].includes(a)&&r[i+1]!=='rest');if(i>=0){const st=r[i];r.splice(i,1);z={...(z||{t:'',von:0,bis:Infinity}),st};z.t=(z.t+` bei ${st}`).trim()}return z}
/* Was je Absicht außer Füllwörtern im Satz stehen darf. Alles andere heißt: Er hat einen Teil der Frage nicht verstanden und nennt keine Zahl */
const DARF=Object.fromEntries(Object.entries({summe:'aufnahme punkte wurf treffer haeufig',finish:'finish treffer punkte wurf haeufig aufnahme',findoppel:'finish leg treffer wurf haeufig',rest:'rest finish punkte haeufig aufnahme',feld:'treffer wurf feld pfeil haeufig',keinfeld:'treffer wurf feld pfeil haeufig',
  muster:'aufnahme wurf treffer haeufig punkte finish',richtung:'drueber drunter links rechts daneben streu zuhoch zutief hoch tief ueber unter oder und wurf pfeil treffer feld wo',quote:'quote doppelquote doppel treffer wurf',checkquote:'quote checkquote finish',doppel:'best schlecht doppel lieblingsdoppel treffer wurf feld',
  schnitt:'schnitt punkte aufnahme wurf best schlecht',f9:'schnitt erste pfeil wurf punkte',hoechste:'best aufnahme punkte wurf',bestfinish:'finish best',bestleg:'leg best kurz weniger pfeil',legs:'leg gewonnen verlieren spiel',siege:'spiel gewonnen verlieren quote haeufig',pfeile:'pfeil wurf',haeufig:'haeufig treffer feld wurf pfeil',
  warum:'verlieren spiel haeufig warum wieso woran',trend:'entwicklung besser schnitt wurf spiel werde ob',staerke:'staerke wo',was:'bedeutet',und:''}).map(([k,v])=>[k,new Set(v.split(' '))])),FREI=['fremd','leer','du','trenn','hilfe','hallo','danke','keine'],
  ST=['summe','schnitt','f9','hoechste','muster','legs','rest'],LG=['summe','schnitt','hoechste','muster'];
/* Prüft, ob jedes Wort und jede Zahl verbraucht ist. Gibt das erste Stück zurück, das übrig bleibt */
function uebrig(q,X,roh){const{r,S,F,T,z,ue}=X;if(r.includes('nein'))return'nein';const i=ue?'und':q.i;
  if(i==='ueben'||i==='willueben')return S.length?'#':F.length>1||i==='ueben'&&(F.length||T.length)?'#f':z?.st||z?.lg||z&&!(z.von<=Date.now()&&z.bis>Date.now())?'#z':null;
  const da=DARF[i];if(!da)return'?';
  // „Wie werfe ich 26?“, „Wie viel ist Triple 20?“ und „Was ist ein Schnitt?“ fragen nicht nach einer Anzahl
  if(['summe','finish','rest','feld','muster','findoppel'].includes(i)){const m=/\bwie (?!oft|viel|haeufig)|\bwie viel (ist|sind|zaehlt|gibt)\b|\bwelche[rsnm]?\b/.exec(roh);if(m)return m[0].trim();if(i==='feld'&&/\bgenau\b/.test(roh))return'genau'}
  if(['schnitt','f9','quote','checkquote'].includes(i)&&/\bwas (ist|sind|heisst|bedeutet)\b/.test(roh)&&!/\bmein/.test(roh))return'was';
  for(let k=0;k<r.length;k++){const a=r[k];if(typeof a!=='string'){if(typeof a==='number')return String(a);continue}if(a[0]==='#'||da.has(a)||a==='insgesamt'||a==='einfach')continue;
    if(FUELL.has(a)&&!SINN[a]&&!HEIKEL.has(a))continue;if((a==='und'||a==='oder')&&(!k||r[k-1]!=='und'&&r[k-1]!=='oder'&&k<r.length-1&&(S.length>1||F.length>1||T.length>1)))continue;
    if(a==='als'&&['aufnahme','finish','rest'].includes(r[k+1]))continue;if(a==='pro'&&i==='schnitt'&&r[k+1]==='aufnahme')continue;return a}
  // Mehrere Zahlen nur als Aufzählung mit „und“ oder „oder“. „26 am 5.“ ist keine
  for(let k=0,letzt=-1;k<r.length;k++)if(r[k]==='#'){if(letzt>=0){const m=r.slice(letzt+1,k).filter(x=>x!=='#_');if(!m.some(x=>x==='und'||x==='oder')||m.some(x=>/^(am|vom|mit|in|im|bei|auf)$/.test(x)))return'#'}letzt=k}
  const TF=T.filter(b=>b.feld).length,TS=T.length-TF,n=S.length;
  if(ue)return n||F.length||T.length?'#':null;
  if(i==='summe'||i==='finish'?!q.alle&&n+TS!==q.s.length||q.alle&&n+TS||F.length:i==='rest'?n!==q.s.length||TS||F.length:i==='feld'?TS||F.length&&n||F.length+(F.length?0:n)!==q.f.length:i==='keinfeld'?n||TS||F.length>1:i==='richtung'?TS||n+F.length>1:i==='f9'?n!==1||S[0][0]!==9||S[0][1]!==9||r.filter(x=>x==='erste'||x==='pfeil').length>2||r.indexOf('erste')!==r.lastIndexOf('erste')||T.length||F.length:i==='quote'||i==='findoppel'?n||TS||F.length>1:i==='muster'?n||TS!==1||F.length:i==='was'?n||T.length!==1||F.length>1:n||F.length||T.length)return n?'#':F.length>1||F.length&&(TS||i!=='feld')?'#f':'#';
  if(z&&!q.p||z?.st&&!ST.includes(i)||z?.lg&&!LG.includes(i))return'#z';return null}
function deuten(r0,vorher,roh,src){const X={},q=deuten0(r0,vorher,roh,X);if(FREI.includes(q.i)||!X.r)return q;
  // Das beste Leg und der Neundarter gelten ohnehin für 501
  if(q.p?.st===501&&!q.p.von&&(q.i==='bestleg'||q.b?.muster==='neun')){delete q.p;X.z=null}
 const u=uebrig(q,X,roh);if(!u)return q;
  const n=X.S.map(s=>s[0]===s[1]?s[0]:s[2]||s[0]),{p,...ohne}=q,m=p&&!p.st&&!p.lg?q:ohne;return{i:'fremd',wort:u==='#z'?X.z.t:u==='#'?String(n.at(-1)??''):u==='#f'||u==='?'?'':src?.get(u)||(u==='nein'?'nicht':u),...(u==='nein'?{nein:1}:{}),rest:1,meinst:m}}
function deuten0(r0,vorher,roh,X){const r=[...r0],W=k=>r.includes(k),z=(()=>{if(/\bwie hoch (ist|war|sind|waren)\b/.test(roh))r.splice(r.indexOf('hoch'),1);for(let i=0;i<r.length;i++)if(r[i]===3&&r[i+1]==='pfeil'&&r[i-1]==='mit')r.splice(i-1,3);return wahl(r)})(),ein=(...k)=>k.some(W),T=r.filter(x=>x?.b).map(x=>x.b),p=z===undefined?null:z;const mit=q=>({...q,...(p?{p}:{})});X.r=r;X.z=p;X.T=T;
  // Felder: „doppel 20“, „triple 19 oder 20“, „bull“
  const F=X.F=[];for(let i=0;i<r.length;i++){const a=r[i],m=MULT[a];if(m){let j=i+1;while(['bei','die','der','das','auf','feld'].includes(r[j]))j++;if(typeof r[j]==='number'){if(m===1&&!FELDER(r[j]))continue;F.push({n:r[j],m});let k=j+1;r[i]=r[j]='#f';while(['oder','und'].includes(r[k])&&typeof r[k+1]==='number'){F.push({n:r[k+1],m});r[k]=r[k+1]='#f';k+=2}}else if(m===3&&r[j]?.b?.feld?.n===25){F.push({n:25,m:3});r[i]=r[j]='#f'}}else if(a?.b?.feld)F.push({...a.b.feld,b:a.b})}
  const richtung=ein('drueber','drunter','links','rechts','daneben','streu','zuhoch','zutief')||/\b(ueber|unter) (oder|und) (ueber|unter)\b/.test(roh)||W('hoch')&&W('tief')||(W('ueber')||W('unter'))&&F.length>0&&!W('wie')||F.length>0&&ein('hoch','tief')&&W('wurf');
  // Bereiche und Zahlen
  const S=X.S=[],zahl=x=>typeof x==='number',mm=r.findIndex((x,i)=>zahl(x)&&r[i+1]==='mal');if(mm>=0)return{i:'fremd',wort:r[mm]+' mal',rest:1};for(let i=0;i<r.length;i++){const a=r[i],b=r[i+1],nimm=(k,x)=>{S.push(x);for(let j=i;j<i+k;j++)r[j]=j===i?'#':'#_';i+=k-1};
    let k=i+1;while(['als','der','die','den','einer','von'].includes(r[k]))k++;const c=r[k];
    if(a==='zwischen'&&zahl(c)&&['und','bis'].includes(r[k+1])&&zahl(r[k+2]))nimm(k+3-i,[Math.min(c,r[k+2]),Math.max(c,r[k+2])]);
    else if(zahl(a)&&b==='bis'&&zahl(r[i+2]))nimm(3,[Math.min(a,r[i+2]),Math.max(a,r[i+2])]);
    else if(a==='bis'&&zahl(b)||a==='hoechstens'&&zahl(c))nimm(a==='bis'?2:k+1-i,[0,a==='bis'?b:c]);
    else if((a==='ueber'||a==='mehr'&&r[i+1]==='als')&&zahl(c)&&!richtung)nimm(k+1-i,[c+1,180,`über ${c}`]);
    else if((a==='mindestens'||a==='ab')&&zahl(c))nimm(k+1-i,[c,180]);
    else if((a==='unter'||a==='weniger'&&r[i+1]==='als')&&zahl(c)&&!richtung)nimm(k+1-i,[0,c-1,`unter ${c}`]);
    else if(zahl(a)&&b==='plus'&&zahl(r[i+2]))return{i:'fremd'};else if(zahl(a)&&b==='plus')nimm(2,[a,180]);else if(zahl(a)&&['oder','und'].includes(b)&&['mehr','hoeher','ueber'].includes(r[i+2]))nimm(3,[a,180]);else if(zahl(a)&&b==='oder'&&r[i+2]==='weniger')nimm(3,[0,a]);
    else if(zahl(a)){S.push([a,a]);r[i]='#'}}if(S.length>4)return{i:'fremd',wort:''};
  const wieoft=/\bwie ?(oft|viel|viele|haeufig)\b|\banzahl\b/.test(roh)||W('haeufig')&&W('wie'),istWas=/\bwas (ist|sind|war|heisst|bedeutet|meint|bedeuten)\b/.test(roh)||W('bedeutet'),mein=/\bmein/.test(roh);
  if(/\b(hast|wirfst|bist|triffst|spielst|gewinnst) du\b/.test(roh)&&!ein('ueben','schwaeche'))return{i:'du'};if(/\b(dein|deine|deiner|deinem|deinen|hattest|warst|schaffst)\b/.test(roh)&&!ein('ueben','schwaeche'))return{i:'du'};
  if(W('trenn')&&!richtung)return{i:'trenn'};
  if(W('hilfe')||/\bwas (kannst|weisst) du\b|\bwas kann ich (dich )?fragen\b/.test(roh))return{i:'hilfe'};
  if(istWas&&T.length&&!mein&&!richtung)return{i:'was',b:T[0]};
  const muster=T.find(b=>b.muster),keine=T.find(b=>b.keine);
  if(richtung){if(wieoft&&W('daneben')&&!ein('drueber','drunter','links','rechts','zuhoch','zutief','hoch','tief'))return{i:'fremd',wort:'daneben',rest:1};let f=F[0]||T.find(b=>b.feld)?.feld,n=S.find(s=>s[0]===s[1]&&FELDER(s[0]));if(!f&&n)f=n[0]===25?{n:25,m:2}:{n:n[0],m:3};const v=ein('drueber','drunter','zuhoch','zutief','hoch','tief','ueber','unter'),h=ein('links','rechts');return mit({i:'richtung',...(f&&FELDER(f.n)?{f:{n:f.n,m:f.n===25?2:f.m||3}}:{}),a:v&&!h?'h':h&&!v?'q':'b'})}
  if(keine)return{i:'keine',b:keine};
  const anstoss=ein('ueben')||/\b(besser werden|verbessern)\b/.test(roh);
  if(anstoss&&!wieoft&&!ein('schnitt','quote','doppelquote'))return F[0]&&FELDER(F[0].n)?{i:'willueben',f:{n:F[0].n,m:F[0].m}}:{i:'ueben'};
  if(ein('schwaeche')&&!wieoft)return{i:'ueben'};if(ein('staerke')&&!wieoft)return{i:'staerke'};
  if(W('verlieren')&&!wieoft&&/\b(warum|wieso|weshalb|woran)\b/.test(roh))return mit({i:'warum'});
  if(ein('verlieren','gewonnen')&&!F.length&&!S.length&&!T.length)return mit({i:W('leg')?'legs':'siege',v:W('verlieren')?W('gewonnen')?2:1:0});
  const dop=ein('doppel')||F.some(f=>f.m===2);
  if(W('lieblingsdoppel')||W('doppel')&&W('best')&&!ein('finish'))return mit({i:'doppel',v:'best'});if(W('doppel')&&ein('schlecht'))return mit({i:'doppel',v:'schlecht'});
  if(ein('quote','doppelquote','checkquote')||/\bwie gut (treffe|bin)\b/.test(roh)&&dop){if(F[0]&&F[0].m===2&&FELDER(F[0].n))return mit({i:'quote',n:F[0].n});if(F[0])return{i:'fremd',art:'quote'};if(W('gewonnen'))return mit({i:'siege',v:0});return mit({i:W('checkquote')||W('finish')?'checkquote':'quote'})}
  if(muster){if(muster.muster==='neun')return mit({i:'muster',b:muster});if(!istWas||mein)return mit({i:'muster',b:muster})}
  if(W('leg')&&ein('best','kurz','weniger'))return mit({i:'bestleg'});
  if(ein('finish')&&ein('best')&&!S.length)return mit({i:'bestfinish'});
  if(ein('entwicklung')||W('besser')&&!wieoft)return{i:'trend'};
  if(W('schnitt')||/\bpunkte (pro|je) aufnahme\b/.test(roh))return mit(W('erste')?{i:'f9'}:{i:'schnitt',...(ein('best')?{b:1}:ein('schlecht')?{b:-1}:{})});
  if(W('erste')&&(S.some(s=>s[0]===9)))return mit({i:'f9'});
  const fin=ein('finish')||T.some(b=>b.finish),rest=W('rest');
  if(!S.length&&!F.length&&!T.length&&ein('best')&&ein('aufnahme','punkte','wurf'))return mit({i:'hoechste'});
  if(T.length&&!F.length||T.some(b=>b.summe||b.finish)){const fs=T.filter(b=>b.finish),su=T.filter(b=>b.summe);if(fs.length)return mit({i:'finish',s:fs.map(b=>b.finish),b:fs[0]});if(su.length)return mit({i:'summe',s:[...su.map(b=>b.summe),...S],b:su[0]})}
  if(F.length){if(F.some(f=>!FELDER(f.n)||f.n===25&&f.m===3))return{i:'keinfeld',f:F.find(f=>!FELDER(f.n)||f.n===25&&f.m===3)};if(wieoft||ein('treffer','wurf','best')||r.every(x=>x==='#f'||x?.b||typeof x==='string'))return mit(fin?{i:'findoppel',f:F[0]}:{i:'feld',f:F.map(({n,m,b})=>({n,m,...(b?{b}:{})}))})}
  if(S.length){const s=S.slice(0,4),nackt=!ein('aufnahme','punkte','wurf','finish','rest','treffer','feld')&&s.length===1&&s[0][0]===s[0][1];
    if(rest)return mit({i:'rest',s});if(fin)return mit({i:'finish',s});
    if(ein('feld','treffer')&&!ein('aufnahme','punkte')){if(s.every(x=>x[0]===x[1]&&FELDER(x[0])))return mit({i:'feld',f:s.map(x=>({n:x[0],m:0}))})}
    if(!wieoft&&!nackt&&!r.every(x=>x==='#'||x==='#_'||['oder','und','als','mehr'].includes(x))&&!vorher&&!ein('aufnahme','punkte','wurf'))return{i:'fremd'};
    return mit({i:'summe',s,...(nackt?{nackt:1}:{}),...(!nackt&&!ein('aufnahme','punkte')&&s.length===1&&s[0][0]===s[0][1]&&FELDER(s[0][0])?{feld:1}:{})})}
  if(wieoft&&W('pfeil')&&!/\bbrauch/.test(roh))return mit({i:'pfeile'});if(wieoft&&W('leg'))return mit({i:'legs',v:2});if(wieoft&&W('spiel'))return mit({i:'siege',v:2});
  if(wieoft&&fin)return mit({i:'finish',s:[[2,170]],alle:1});if(W('haeufig')&&ein('treffer','feld','wurf'))return{i:'haeufig'};
  // „und diese Woche?“ meint die letzte Frage
  if(z!==undefined&&vorher&&!ein('spiel')&&!['was','ueben','hilfe','fremd'].includes(vorher.i)){const{p:_,...v}=vorher;X.ue=1;return{...v,...(p?{p}:{})}}
  if(/\b(danke|super|toll|cool)\b/.test(roh))return{i:'danke'};if(/^(hallo|hi|hey|moin|servus|na|guten tag|guten abend|guten morgen)\b/.test(roh))return{i:'hallo'};
  return{i:'fremd'}}

/* ==================== 3. Antworten ==================== */
const Zn=n=>(+n||0).toLocaleString('de-DE'),mal=n=>n?Zn(n)+' Mal':'Noch nie',proz=(a,b)=>Math.round(a/b*100)+' %',PF=n=>`${Zn(n)} ${n===1?'Pfeil':'Pfeile'}`,AN=n=>`${Zn(n)} ${n===1?'Aufnahme':'Aufnahmen'}`,VS=n=>`${Zn(n)} ${n===1?'Versuch':'Versuche'}`,VN=n=>`${Zn(n)} ${n===1?'Versuch':'Versuchen'}`;
const feldN=(f,k)=>f.n===25?(f.m===2?'das Bull':'die 25'):(k?'':'die ')+(f.m===2?'Doppel ':f.m===3?'Triple ':f.m===1?'einfache ':'')+f.n,NIE=[163,166,169,172,173,175,176,178,179],KEINFIN=[159,162,163,165,166,168,169];
const ueb=(mode,o={})=>({mode,o}),FRAG={sum:n=>`Wie oft hatte ich eine ${n}?`};
const bereich=s=>s[2]||(s[0]===s[1]?String(s[0]):s[1]>=180&&s[0]>0?`${s[0]} und mehr`:s[0]===0?`bis ${s[1]}`:`${s[0]} bis ${s[1]}`),drin=(s,x)=>x>=s[0]&&x<=s[1],undL=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l.at(-1);
/* Spiele im Zeitraum. kinds: nur X01 oder alle */
function auswahl(p,z,x01=true){const d=daten(p);let g=x01||z?.st||z?.lg?d.g.filter(g=>g.m==='x01'):d.g;if(z?.st)g=g.filter(q=>q.s===z.st);
  // Die letzten Legs: nur, wenn feststeht, wo sie anfingen
  if(z?.lg){const l=[];let n=z.lg,unk=0;for(let i=g.length-1;i>=0&&n>0;i--){const q=g[i];if(q.o){unk=1;break}const nr=[...new Set(q.l.map(v=>v.l))].slice(-n);n-=nr.length;l.unshift({...q,l:q.l.filter(v=>nr.includes(v.l))})}return{g:unk?[]:l,alt:null,ab:d.ab,unk}}
  if(z?.sp)g=g.slice(-z.sp);else if(z)g=g.filter(q=>q.e>=z.von&&q.e<z.bis);return{g,alt:z?null:d.alt,ab:d.ab}}
const wann=z=>z?(z.sp?z.t:`${z.t}${z.bis<Infinity&&z.bis-z.von>TAG*1.5?` (${tag(z.von)} bis ${tag(z.bis-1)})`:''}`):'';
const satzAnf=t=>t.charAt(0).toUpperCase()+t.slice(1);
/* Liegt der Zeitraum teilweise vor dem ersten einzeln gemerkten Spiel, muss das dastehen */
function luecke(p,z,ab,n){const st=p.st,e=von(p),alle=st.vb.reduce((a,b)=>a+b,0),S=stand(p);if(S)return S;if(z?.sp||z?.lg){const v=z.sp||z.lg?Math.min(...auswahl(p,z).g.map(g=>g.t)):0,x=e.x.filter(t=>t>v).length;return x?` ${x===1?'1 neueres Spiel fehlt':x+' neuere Spiele fehlen'} hier, am Server ist der Ablauf nicht eindeutig.`:''}if(e.ganz){if(!z)return alle>n?` ${alle-n===1?'1 ältere Aufnahme fehlt':Zn(alle-n)+' ältere Aufnahmen fehlen'} hier, von denen kenne ich nur die Gesamtzahlen.`:'';const x=e.x.filter(t=>t>=z.von&&t<z.bis).length;return x?` ${x===1?'1 älteres Spiel fehlt':x+' ältere Spiele fehlen'} hier: Am Server steht nicht, welche Aufnahme überworfen war, und eindeutig nachrechnen ließ es sich nicht.`:''}
  const vor=st.avgs.length?st.avgs[0][0]<ab:alle>n;if(z&&z.von>=mitternacht(new Date(ab)))return'';if(alle<=n||!vor&&z)return'';return` Einzeln merke ich mir Aufnahmen erst seit dem ${tag(ab)}. Was davor war, fehlt hier.`}
const EIMER=[0,40,60,80,100,140,180,181];
/* Aufnahmen mit einer Summe im Bereich s. Gruppen, die im Profil stehen, kommen von dort */
function zaehleSumme(p,s,z){const A=auswahl(p,z),st=p.st,vb=st.vb.reduce((a,b)=>a+b,0);let n=0,von=0,b=0;
  if(!z){const i=EIMER.indexOf(s[0]),j=EIMER.indexOf(Math.min(180,s[1])+1);if(i>=0&&j>i)return{n:st.vb.slice(i,j).reduce((a,x)=>a+x,0),von:vb,profil:1,b:0};if(s[0]>st.hiV&&vb)return{n:0,von:vb,profil:1,ueber:1,b:0}}
  for(const g of A.g)for(const v of g.l){von++;if(drin(s,v.s)){n++;if(v.b)b++}}if(A.alt){von+=A.alt.n;for(const k in A.alt.s)if(drin(s,+k))n+=A.alt.s[k];if(drin(s,0))b+=A.alt.b}
  return{n,von,b,ab:A.ab,sp:A.g.length+(A.alt?.sp||0)}}
function finishes(p,z){const A=auswahl(p,z),l=[],da=new Set(A.g.map(g=>g.t));for(const g of A.g)for(const v of g.l)if(v.c)l.push({x:v.s,d:v.d.at(-1),t:g.e});if(A.alt)for(const k in A.alt.f)for(let i=0;i<A.alt.f[k];i++)l.push({x:+k,d:-1});
  // Ältere Spiele: js/altspiel.js kennt die Finishes der letzten 200
  const alleT=new Set(daten(p).g.map(g=>g.t));let fr=Infinity;if(!z?.sp)for(const s of window.Altspiel?.lies()||[]){if(s.m!=='x01'||alleT.has(s.t)||da.has(s.t)||z&&(s.t<z.von||s.t>=z.bis))continue;const i=s.ps.findIndex(q=>q.pid===p.id);if(i<0)continue;for(const[w,,co]of s.legs)if(w===i&&co){l.push({x:co,d:-1,t:s.t});fr=Math.min(fr,s.t)}}
  return{l,ab:Math.min(A.ab,fr)}}
/* Je Ziel die letzten 80 Pfeile aus js/coach.js, gedreht auf oben, unten, links, rechts. Nur Kamera, und nur, wenn das Ziel feststand: in Übungen, bei Doppeln auch im Spiel beim Checken */
function richtung(p,f,z){const key=f.n===25?'Bull':(f.m===3?'T':f.m===2?'D':'')+f.n,alle=(p.st.co?.[key]?.pts||[]).filter(q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])),w=f.n===25?null:ORDER.indexOf(f.n)*Math.PI/10,tn=t=>Math.round(Date.UTC(new Date(t).getFullYear(),new Date(t).getMonth(),new Date(t).getDate())/864e5);
  const zt=z&&!z.sp?alle.filter(q=>q[2]>=tn(z.von)&&(z.bis===Infinity||q[2]<tn(z.bis))):alle,kam=zt.filter(q=>q[5]===1),gut=kam.filter(q=>q[4]===1||f.m===2&&f.n!==25);let hit=0,n=0;const c={o:0,u:0,l:0,r:0,h:0,q:0};let sx=0,sy=0;
  for(const[dt,dr]of gut){const s=w===null?0:Math.sin(w),k=w===null?1:Math.cos(w),x=w===null?dt:dr*s+dt*k,y=w===null?dr:dr*k-dt*s;n++;sx+=x;sy+=y;
    const R0=f.m===3?103:f.m===2?166:136,r=w===null?Math.hypot(dt,dr):Math.hypot(R0+dr,dt),a=w===null?0:Math.abs(Math.atan2(dt,R0+dr))*180/Math.PI,[i,o]=w===null?[0,R.bull]:f.m===3?[R.t1,R.t2]:f.m===2?[R.d1,R.d2]:[R.outer,R.d1];
    if(r>=i&&r<=o&&a<=9){hit++;continue}if(y>=4)c.o++;else if(y<=-4)c.u++;else c.h++;if(x>=4)c.r++;else if(x<=-4)c.l++;else c.q++}
  const tage=gut.map(q=>q[2]).filter(isFinite);return{n,hit,c,x:n?sx/n:0,y:n?sy/n:0,getippt:zt.length-kam.length,vermutet:kam.length-gut.length,von:tage.length?Math.min(...tage):0,bis:tage.length?Math.max(...tage):0}}
const doppelListe=(p,z)=>{const m={};if(!z)for(const[n,e]of Object.entries(p.st.dbl||{})){if(e?.[0]>0)m[n]=[e[0],e[1]]}else for(const g of auswahl(p,z).g)for(const[n,e]of Object.entries(g.d||{}))if(e?.[0]>0){const q=m[n]=m[n]||[0,0];q[0]+=e[0];q[1]+=e[1]}return m};
const drei=p=>{const d=coachDoppel(p);return['Wie oft hatte ich eine 26?',`Werfe ich eher über oder unter die Doppel ${d}?`,'Was soll ich üben?']};
/* Antwort: z große Zeile, t Text, q woraus gerechnet, f Folgefragen, u Übung zum Anbieten */
const wenig=(n,ab,was)=>n<ab?` ${satzAnf(was)} sind das noch wenige, da kann viel Zufall drin sein.`:'';
const unklar=(g,t='sie fehlen hier')=>{const n=g.filter(x=>x.o).length;return n?` Bei ${n===1?'1 Spiel':n+' Spielen'} aus dem Konto ist nicht klar, wo die Legs anfingen, ${t}.`:''},ZAEHLT=['summe','feld','findoppel','finish','rest','muster','quote','doppel','checkquote','schnitt','f9','hoechste','bestfinish','bestleg','legs','pfeile'];
function antworte(p,q){const a=rechne(p,q),S=ZAEHLT.includes(q.i)?stand(p):'';if(!S||a.q?.includes(S.trim()))return a;if(/Einzelne Aufnahmen/.test(a.t)||(a.q?/^Gezählt/.test(a.q)||q.p:q.p||/ab jetzt|einzeln/.test(a.t)))a.q=((a.q||'')+S).trim();return a}
function rechne(p,q){const st=p.st,z=q.p||null,ZT=z?satzAnf(z.t)+': ':'',vb=st.vb.reduce((a,b)=>a+b,0),PR='Dieselbe Zahl wie in deiner Statistik';
  const nichts=(t,f)=>({t,f:f||drei(p)});
  if(z?.lg&&auswahl(p,z).unk)return nichts('Bei einem deiner letzten Spiele ist im Konto nicht klar, wo die Legs anfingen. Deshalb nenne ich dir hier keine Zahl.',['Wie ist mein Schnitt im letzten Spiel?','Wie oft hatte ich eine 26?','Was soll ich üben?']);
  switch(q.i){
  case'leer':return nichts('Schreib mir einfach eine Frage zu deinen Würfen.');
  case'hallo':return nichts(`Moin ${p.name}. Frag mich etwas zu deinen Würfen.`);
  case'danke':return nichts('Gern. Was willst du noch wissen?');
  case'du':return nichts('Ich zähle nur deine Würfe, nicht meine. Frag zum Beispiel so:');
  case'hilfe':return nichts('Ich zähle deine Aufnahmen, Felder, Doppel und Finishes. Ich sage dir auch, wohin deine Pfeile gehen und was du üben kannst.',['Wie oft hatte ich eine 26?','Mein bestes Doppel?','Wie ist mein Schnitt diese Woche?']);
  case'trenn':return nichts('Nach Gegner, Uhrzeit oder Wochentag kann ich nicht trennen. Zeiträume wie heute, diese Woche oder letzten Monat gehen.',['Wie ist mein Schnitt diese Woche?','Wie oft hatte ich eine 180?','Wie viele Spiele habe ich gewonnen?']);
  case'fremd':{const m=q.meinst&&frageZu(q.meinst);return nichts(q.nein?`Mit „${q.wort}“ dreht sich die Frage um, das kann ich nicht zählen. Ich nenne dir lieber keine falsche Zahl.${m?' Meinst du eine davon?':' Frag zum Beispiel so:'}`:q.wort?`${q.rest?`Mit „${q.wort}“ kann ich in dieser Frage nichts anfangen.`:`Das Wort „${q.wort}“ verstehe ich hier nicht.`}${m?' Meinst du eine davon?':' Frag zum Beispiel so:'}`:q.art==='quote'?'Eine Quote kenne ich nur für Doppel. Dort weiß ich, worauf du gezielt hast. Frag zum Beispiel so:':'Das habe ich nicht verstanden. Ich kann nur Fragen zu deinen Würfen beantworten, zum Beispiel:',m?[m,...drei(p).filter(x=>x!==m)].slice(0,3):null)}
  case'keine':return nichts(`${q.b.was} ${q.b.keine}`,['Wie oft habe ich überworfen?','Wie oft hatte ich eine 26?','Was ist ein Big Fish?']);
  case'was':{const f=q.b.muster?{i:'muster',b:q.b}:q.b.summe?{i:'summe',s:[q.b.summe],b:q.b}:q.b.finish?{i:'finish',s:[q.b.finish],b:q.b}:q.b.feld?{i:'feld',f:[{...q.b.feld,b:q.b}]}:null;if(!f)return antworte(p,{i:'keine',b:q.b});const a=antworte(p,f);return{...a,z:'',t:`${q.b.was} ${a.kurz||a.t}`}}
  case'keinfeld':return nichts(q.f.n===25?'Ein Triple gibt es beim Bull nicht. Nur 25 und das Bull mit 50.':`Ein Feld ${q.f.n} gibt es auf der Scheibe nicht. Die Zahlen gehen von 1 bis 20, dazu das Bull.`,['Wie oft habe ich Doppel 20 getroffen?','Wie oft habe ich Triple 20 getroffen?','Wie oft habe ich das Bull getroffen?']);
  case'summe':{
    const s1=q.s[0],eins=q.s.length===1&&s1[0]===s1[1],x=s1[0],zuviel=q.s.find(s=>s[0]>180&&!s[2]||s[0]===s[1]&&NIE.includes(s[0])||s[0]>180);
    if(zuviel)return nichts(zuviel[0]>180?'Mehr als 180 geht mit drei Pfeilen nicht. Das ist dreimal die Triple 20.':`Eine ${zuviel[0]} kann man mit drei Pfeilen nicht werfen. Keine drei Felder ergeben zusammen diese Zahl.`,[FRAG.sum(180),'Wie oft hatte ich über 100?','Was war meine höchste Aufnahme?']);
    if(!vb)return nichts('Du hast noch kein X01 zu Ende gespielt. Danach zähle ich jede Aufnahme.',['Was soll ich üben?','Was ist ein Big Fish?','Was kannst du?']);
    const R=q.s.map(s=>({s,...zaehleSumme(p,s,z)})),a=R[0],n=R.reduce((t,r)=>t+r.n,0),bn=q.b?.summe&&q.s.length===1,nm=bn?`${/^(waschm)/i.test(q.b.n)?'Die ':/fr|bag/i.test(q.b.n)?'':'Den '}${q.b.n}`:'';
    const f=[];if(eins){if(q.nackt){if(x>1&&x<=170)f.push(`Wie oft habe ich ${x} Rest gecheckt?`,`Wie oft hatte ich ${x} Rest?`)}else if(q.feld)f.push(`Wie oft habe ich die ${x} getroffen?`)}
    f.push(...(x===26&&eins?['Wie oft hatte ich über 100?']:[FRAG.sum(26)]),FRAG.sum(180),'Wie oft hatte ich 100 oder mehr?','Was soll ich üben?');const folge=[...new Set(f)].filter(t=>!(eins&&t===FRAG.sum(x))).slice(0,3),u=eins&&x===26||!eins&&s1[1]<60&&q.s.length===1?ueb('seg',{n:20}):null,als=q.nackt?`Ich nehme ${x} als Aufnahme. `:'';
    if(!R.some(r=>r.von)){const i=EIMER.findIndex(e=>e>x)-1;return{z:'',t:z?`${als}${satzAnf(z.t)} habe ich keine einzeln gemerkten Aufnahmen.`:`${als}${stand(p)?'Einzelne Aufnahmen habe ich von dir hier noch nicht.':`Einzelne Aufnahmen merke ich mir erst ab jetzt. Nach deinem nächsten Spiel kann ich ${eins?`die ${x}`:'das'} zählen.`}${eins?` Bisher weiß ich: Zwischen ${EIMER[i]} und ${Math.min(180,EIMER[i+1]-1)} Punkten lagst du ${Zn(st.vb[i])} Mal.`:''}`,q:z?'':`Aus der Statistik: ${AN(vb)}`,f:folge}}
    const quelle=R.every(r=>r.profil)?`${PR}, aus ${AN(vb)==='1 Aufnahme'?'1 Aufnahme':Zn(vb)+' Aufnahmen'} X01`:`Gezählt in ${a.von===1?'1 Aufnahme':Zn(Math.max(...R.map(r=>r.von)))+' Aufnahmen'} X01${z?', '+wann(z):`, seit ${tag(a.ab||daten(p).ab)}`}.${R.every(r=>r.profil)?'':luecke(p,z,daten(p).ab,Math.max(...R.filter(r=>!r.profil).map(r=>r.von)))}`;
    if(R.length>1)return{z:mal(n),t:`${als}${undL(R.map(r=>`${bereich(r.s)}: ${Zn(r.n)} Mal`))}.`,kurz:'',q:quelle,f:folge};
    const jede=a.n&&a.von/a.n>=1.5?` Das ist etwa jede ${Math.round(a.von/a.n)}. Aufnahme.`:'',null0=eins&&x===0&&a.b?` Davon ${Zn(a.b)} Mal überworfen.`:'',hi=a.ueber?` Deine höchste Aufnahme ist ${st.hiV}.`:'';
    const wer=bn?`${nm}, also ${x},`:eins?`Die ${x}`:`Aufnahmen mit ${bereich(s1)}`,hattest=eins?`${wer} hattest du ${z?z.t+' ':''}${a.n?Zn(a.n)+' Mal':z?'nicht':'noch nie'}.`:`${wer} hattest du ${z?z.t+' ':''}${a.n?Zn(a.n)+' Mal':z?'keine':'noch keine'}.`;
    return{z:a.n?mal(a.n):z?'Kein Mal':'Noch nie',t:als+hattest+jede+null0+hi,kurz:hattest+hi,q:quelle,f:folge,...(u&&a.n?{u}:{})}}
  case'feld':{
    if(!st.darts)return nichts('Noch sind keine Pfeile gezählt. Spiel eine Runde, dann weiß ich mehr.',['Was soll ich üben?','Was ist ein Big Fish?','Was kannst du?']);
    let get=null,n0=0,un=0;if(z){get={};for(const g of auswahl(p,z,false).g)for(const v of g.l)for(const k of v.d){if(k===-1)un++;if(k<0)continue;n0++;const l=lab(feldVon(k));get[l]=(get[l]||0)+1}}else{get=st.seg;n0=Object.values(st.seg).reduce((a,b)=>a+b,0)}
    const zahl=f=>f.n===25?(f.m===2?get.Bull||0:f.m===1?get['25']||0:(get.Bull||0)+(get['25']||0)):f.m?get[(f.m===3?'T':f.m===2?'D':'')+f.n]||0:(get[f.n]||0)+(get['D'+f.n]||0)+(get['T'+f.n]||0);
    if(!n0)return nichts(`${ZT}Da sind keine Pfeile gezählt.`);const L=q.f.map(f=>({f,n:zahl(f)})),a=L[0],e=a.f,db=z?doppelListe(p,z):st.dbl||{},v=e.m===2?db[e.n]:null,name=e.b?`${e.b.n}, also ${feldN(e)},`:satzAnf(feldN(e));
    const mehr=e.m===0&&e.n!==25&&L.length===1?` Davon ${Zn(get['D'+e.n]||0)} Mal Doppel und ${Zn(get['T'+e.n]||0)} Mal Triple.`:v?.[0]?` Beim Checken waren es ${Zn(v[1])} von ${VN(v[0])}.`:e.n===25&&e.m===2?` Dazu ${Zn(get['25']||0)} Mal die 25.`:'';
    const satz=L.length>1?undL(L.map(l=>`${satzAnf(feldN(l.f,1))}: ${Zn(l.n)} Mal`))+'.':`${name} hast du ${z?z.t+' ':''}${a.n?Zn(a.n)+' Mal':'noch nicht'} getroffen.`;
    const u=L.length===1?(e.m===2?ueb(e.n===25?'bull':'dfocus',e.n===25?{}:{n:e.n}):e.n===25?ueb('bull'):ueb('seg',{n:e.n})):null;
    return{z:L.length>1?'':a.n?mal(a.n):z?'Kein Mal':'Noch nie',t:satz+(L.length>1?'':mehr),kurz:satz,q:z?`Gezählt bei ${n0===1?'1 Pfeil':Zn(n0)+' Pfeilen'} in allen Spielen und Übungen, ${wann(z)}.${un?` Bei ${PF(un).replace('Pfeile','Pfeilen')} hast du nur die Summe eingegeben, die fehlen hier.`:''}${luecke(p,z,daten(p).ab,0)}`:`${PR}, aus ${n0===1?'1 Pfeil':Zn(n0)+' Pfeilen'}. Gibst du nur die Summe ein, teilt die App sie dort auf Felder auf, diese Pfeile sind nicht genau.`,
      f:[...(e.m===2&&e.n!==25?[`Werfe ich eher über oder unter die Doppel ${e.n}?`]:[]),'Mein bestes Doppel?','Welches Feld treffe ich am häufigsten?','Was soll ich üben?'].slice(0,3),...(u?{u}:{})}}
  case'findoppel':{const F=finishes(p,z),k=nr({n:q.f.n,m:q.f.m}),be=F.l.filter(x=>x.d>=0),n=be.filter(x=>x.d===k).length;return{z:n?mal(n):z?'Kein Mal':'Noch nie',t:`Mit ${q.f.n===25&&q.f.m===2?'dem Bull':feldN(q.f,1)} hast du ${z?z.t+' ':''}${n?Zn(n)+' Mal':'noch kein Leg'} ${n?'ein Leg ':''}beendet.`,q:`Gezählt bei ${Zn(be.length)} beendeten Legs mit bekanntem letzten Pfeil, seit ${tag(daten(p).ab)}.`,f:['Mein bestes Doppel?','Wie ist meine Doppelquote?','Was ist mein höchstes Finish?']}}
  case'finish':{
    const s1=q.s[0],eins=q.s.length===1&&s1[0]===s1[1],x=s1[0],falsch=q.s.find(s=>s[0]===s[1]&&(KEINFIN.includes(s[0])||s[0]>170||s[0]<2)||s[0]>170),ff=['Was ist mein höchstes Finish?','Wie oft hatte ich ein High Finish?','Wie ist meine Checkout-Quote?'];
    const F=finishes(p,z);if(falsch&&!F.l.some(l=>drin(falsch,l.x)))return nichts(falsch[0]>170?'Ein Finish über 170 geht mit drei Pfeilen und einem Doppel am Ende nicht. Das höchste ist der Big Fish: 170.':falsch[0]<2?`${falsch[0]===1?'1 Rest':'0 Rest'} lässt sich nicht mit einem Doppel beenden. Das kleinste Finish ist 2, mit Doppel 1.`:`${falsch[0]} ist eine Bogey-Zahl: Mit drei Pfeilen und einem Doppel am Ende kommt man da nicht auf null.`,ff);
    if(!st.legsW&&!F.l.length)return nichts('Du hast noch kein Leg beendet. Danach zähle ich deine Finishes.',['Was soll ich üben?','Was ist ein Big Fish?','Was kannst du?']);
    const bn=q.b?.finish?q.b:null,hi=!z&&s1[0]>st.hiCo&&q.s.length===1,n=q.alle&&!z?st.legsW:hi?0:F.l.filter(l=>q.s.some(s=>drin(s,l.x))).length,fehlt=!z&&st.legsW>F.l.length&&!hi&&!q.alle;
    const was=q.alle?'Legs':bn?(bn.n==='Big Fish'?'Den Big Fish, also 170,':`Ein High Finish, also 100 und mehr,`):eins?`Ein Finish mit ${x}`:`Finishes mit ${q.s.map(bereich).join(' oder ')}`;
    const t=q.alle?`${ZT}${n===1?'1 Leg hast':Zn(n)+' Legs hast'} du beendet.`:`${was} hattest du ${z?z.t+' ':''}${n?Zn(n)+' Mal':z?'nicht':'noch nie'}.${hi||!n&&!z&&st.hiCo?` Dein höchstes ist ${st.hiCo}.`:''}`;
    return{z:n?mal(n):z?'Kein Mal':'Noch nie',t,kurz:t,q:hi||q.alle&&!z?`${PR}, aus ${Zn(st.legsW)} ${st.legsW===1?'beendeten Leg':'beendeten Legs'}.`:`Gezählt bei ${Zn(F.l.length)} beendeten Legs${z?', '+wann(z):`, seit ${tag(F.ab)}`}.${fehlt?` Insgesamt hast du ${Zn(st.legsW)} beendet, von den älteren kenne ich das Finish nicht.`:''}`,f:ff.filter(t=>!(bn&&bn.n==='High Finish'&&/High/.test(t))),u:ueb('cotrain')}}
  case'rest':{const A=auswahl(p,z),s=q.s[0],l=A.g.flatMap(g=>g.l).filter(v=>q.s.some(s=>drin(s,v.r))),c=l.filter(v=>v.c).length;if(!A.g.length)return nichts(z?`${satzAnf(z.t)} habe ich kein X01 gezählt.`:'Den Rest merke ich mir erst ab jetzt. Nach deinem nächsten X01 kann ich das zählen.');
    return{z:l.length?mal(l.length):z?'Kein Mal':'Noch nie',t:`Auf ${q.s.map(bereich).join(' oder ')} Rest standest du ${z?z.t+' ':''}${l.length?Zn(l.length)+' Mal':'noch nicht'}.${l.length?` ${c?`${Zn(c)} Mal hast du mit dieser Aufnahme beendet.`:'Beendet hast du davon keins.'}`:''}`,q:`Gezählt am Anfang von ${Zn(A.g.reduce((a,g)=>a+(g.o?0:g.l.length),0))} Aufnahmen X01, ${z?wann(z):'seit '+tag(A.ab)}.${unklar(A.g)}`,f:['Wie ist meine Checkout-Quote?','Mein bestes Doppel?','Was ist mein höchstes Finish?'],u:s[1]<=40&&s[0]===s[1]&&s[0]%2===0&&s[0]>1?ueb('dfocus',{n:s[0]/2}):ueb('cotrain')}}
  case'muster':{const b=q.b,A=auswahl(p,z,b.muster!=='shanghai'&&b.muster!=='bed'&&b.muster!=='champagner'),V=A.g.flatMap(g=>g.l),k=v=>v.d.length===3&&v.d.every(x=>x>0),ff=['Wie oft hatte ich eine 180?','Wie oft hatte ich eine 26?','Was soll ich üben?'];
    if(b.muster==='neun'){const n=A.g.filter(g=>g.s===501).flatMap(g=>legsVon(g)).filter(x=>x===9).length;if(!z&&!st.best)return nichts('Du hast noch kein 501-Leg gewonnen.',ff);if(!z&&st.best>9)return{z:'Noch nie',t:`Einen Neundarter hattest du noch nie. Dein bestes Leg über 501 hat ${st.best} Pfeile.`,kurz:`Einen hattest du noch nie. Dein bestes Leg hat ${st.best} Pfeile.`,q:PR+'.',f:ff};return{z:n?mal(n):'Kein Mal',t:n?`${z?satzAnf(z.t):'Bisher'} ${Zn(n)} Mal. Stark.`:'Einzeln gezählt habe ich keinen.'+(!z&&st.best===9?' In deiner Statistik steht aber ein Leg mit neun Pfeilen.':''),q:`Gezählt ${z?wann(z):'seit '+tag(A.ab)}.`,f:ff}}
    const ok={bust:v=>v.b,bogey:v=>KEINFIN.includes(v.r),bullfinish:v=>v.c&&v.d.at(-1)===62,shanghai:v=>{if(!k(v))return false;const f=v.d.map(feldVon);return f.every(x=>x.n===f[0].n&&x.n!==25)&&new Set(f.map(x=>x.m)).size===3},bed:v=>k(v)&&v.d.every(x=>x===v.d[0]),champagner:v=>k(v)&&['T20','T5','T1'].every(x=>v.d.map(d=>lab(feldVon(d))).includes(x))}[b.muster];
    if(!V.length&&!(b.muster==='bust'&&A.alt?.n))return{...nichts(`${z?satzAnf(z.t)+' habe ich keine einzelnen Aufnahmen gezählt.':'Das zähle ich erst ab jetzt. Nach deinem nächsten Spiel weiß ich mehr.'}`,ff),kurz:'Deine zähle ich ab dem nächsten Spiel.'};
    const n=V.filter(ok).length+(b.muster==='bust'&&A.alt?A.alt.b:0),nm=b.n==='Überworfen'?'Überworfen hast du':b.n==='Bogey-Zahl'?'Auf einer Bogey-Zahl standest du':`${/^(Three|Champagne|Shanghai)/.test(b.n)?'':'Ein '}${b.n} hattest du`,un=V.filter(v=>v.d.includes(-1)).length,g0=V.length+(b.muster==='bust'?A.alt?.n||0:0);
    return{z:n?mal(n):z?'Kein Mal':'Noch nie',t:`${nm} ${z?z.t+' ':''}${n?Zn(n)+' Mal':z?'nicht':'noch nie'}.`,q:`Gezählt in ${Zn(g0)} Aufnahmen, ${z?wann(z):'seit '+tag(A.ab)}.${un&&!['bust','bogey'].includes(b.muster)?` Bei ${Zn(un)} davon hast du nur die Summe eingegeben, dort sehe ich es nicht.`:''}${b.muster==='bogey'?unklar(A.g):''}`,f:ff,...(b.muster==='bust'||b.muster==='bogey'?{u:ueb('quiz')}:{})}}
  case'richtung':{const d=coachDoppel(p);if(!q.f)return nichts('Auf welches Ziel? Tipp eins an:',[`Werfe ich eher über oder unter die Doppel ${d}?`,'Werfe ich links oder rechts neben die Triple 20?','Wo lande ich neben dem Bull?']);
    const f=q.f,R=richtung(p,f,z),N=f.n===25?'das Bull':`die ${feldN(f,1)}`,uebg=f.n===25?ueb('bull'):f.m===2?ueb('dfocus',{n:f.n}):ueb('seg',{n:f.n}),warum=`Dafür brauche ich Pfeile mit Kamera, bei denen ich weiß, dass du auf ${N} zielst${f.m===2&&f.n!==25?', also aus Übungen oder beim Checken':', also aus Übungen'}.`,neben=R.n-R.hit;
    if(neben<20)return{z:'Noch zu wenig',t:`${warum} ${neben?`Bisher sind ${neben===1?'1 Fehlwurf':neben+' Fehlwürfe'} dabei, ab 20 sage ich dir die Richtung.`:'Davon habe ich noch keine Fehlwürfe.'}`,q:R.getippt?`${PF(R.getippt)} ${R.getippt===1?'ist':'sind'} auf der Scheibe getippt. Dort kenne ich nur die Stelle deines Fingers, das zählt nicht.`:R.vermutet?`Bei ${R.vermutet===1?'1 Kamera-Pfeil':Zn(R.vermutet)+' Kamera-Pfeilen'} aus Spielen weiß ich das Ziel nicht sicher.`:'',f:['Mein bestes Doppel?','Welches Feld treffe ich am häufigsten?','Was soll ich üben?'],u:uebg};
    const c=R.c,klar=(a,b,m)=>a+b>0&&Math.abs(a-b)>=2.6*Math.sqrt(a+b)&&Math.abs(m)>=3,hoch=klar(c.o,c.u,R.y),quer=klar(c.l,c.r,R.x),zeig=a=>q.a==='b'||q.a===a,K=[],T=[];
    if(zeig('h')){if(hoch)K.push(c.o>c.u?'drüber':'drunter');T.push(reihe([[R.hit,'getroffen'],[c.u,'zu tief'],[c.o,'zu hoch'],[c.h,'auf der richtigen Höhe daneben']]))}if(zeig('q')){if(quer)K.push(c.l>c.r?'links':'rechts');T.push(reihe([...(zeig('h')?[]:[[R.hit,'getroffen']]),[c.l,'links vorbei'],[c.r,'rechts vorbei'],[c.q,'seitlich richtig, aber daneben']]))}
    const anders=q.a==='h'&&quer&&!hoch?` Auffälliger ist die Seite: eher ${c.l>c.r?'links':'rechts'}.`:q.a==='q'&&hoch&&!quer?` Auffälliger ist die Höhe: eher ${c.o>c.u?'drüber':'drunter'}.`:'';
    return{z:K.length?'Eher '+K.join(' und '):'Mal so, mal so',t:`${T.join(' ')}${K.length?'':' Eine klare Richtung ist das nicht.'}${anders}`,q:`Aus ${R.n===1?'1 Kamera-Pfeil':R.n+' Kamera-Pfeilen'} auf ${N}, ${R.von===R.bis?tag(R.von*TAG+432e5):`${tag(R.von*TAG+432e5)} bis ${tag(R.bis*TAG+432e5)}`}. Ich merke mir je Ziel die letzten 80.`,f:[q.a==='h'?`Werfe ich eher links oder rechts neben ${N}?`:`Werfe ich eher über oder unter ${N}?`,'Mein bestes Doppel?','Was soll ich üben?'],u:uebg}}
  case'doppel':{const L=Object.entries(doppelListe(p,z)).filter(([,e])=>e[0]>=5),be=L.sort((a,b)=>b[1][1]/b[1][0]-a[1][1]/a[1][0]),ges=Object.values(doppelListe(p,z)).reduce((a,e)=>a+e[0],0),dn=n=>+n===25?'Bull':'Doppel '+n;
    if(be.length<2)return{t:`${ZT}Dafür brauche ich mindestens zwei Doppel mit je 5 Versuchen beim Checken. ${ges?`Bisher sind es zusammen ${VS(ges)}.`:'Bisher habe ich keine.'}`,f:['Was soll ich üben?','Wie ist mein Schnitt?','Wie oft hatte ich eine 26?']};
    const best=q.v==='best',e=best?be[0]:be.reduce((a,b)=>{const x=a[1][1]/a[1][0],y=b[1][1]/b[1][0];return y<x||y===x&&b[1][0]>a[1][0]?b:a}),[n,[a,h]]=e;
    return{z:dn(n),t:`Da triffst du ${Zn(h)} von ${VN(a)}, das sind ${proz(h,a)}.${wenig(a,20,`${VS(a)}`).replace('sind das noch wenige','sind noch wenig')} ${best?`Am schwächsten ist ${dn(be.reduce((x,y)=>y[1][1]/y[1][0]<=x[1][1]/x[1][0]?y:x)[0])}.`:`Am besten triffst du ${dn(be[0][0])}.`}`,q:`${z?'Gezählt '+wann(z):'Wie in deiner Statistik'}: Pfeile auf Doppel beim Checken, ${VS(ges)}. Es zählen nur Doppel mit mindestens 5.${z?unklar(auswahl(p,z).g):''}`,f:[+n===25?'Wo lande ich neben dem Bull?':`Werfe ich eher über oder unter die Doppel ${n}?`,best?'Mein schwächstes Doppel?':'Mein bestes Doppel?','Wie ist meine Doppelquote?'],u:+n===25?ueb('bull'):ueb('dfocus',{n:+n})}}
  case'quote':{const m=doppelListe(p,z),[a,h]=q.n?m[q.n]||[0,0]:z?Object.values(m).reduce((x,e)=>[x[0]+e[0],x[1]+e[1]],[0,0]):Stil.zahl(st),wo=q.n===25?' auf das Bull':q.n?` auf Doppel ${q.n}`:' auf ein Doppel';
    if(!a)return nichts(`${ZT}Beim Checken habe ich noch keinen Pfeil${wo} gezählt.`,['Mein bestes Doppel?','Was soll ich üben?','Wie ist mein Schnitt?']);
    return{z:proz(h,a),t:`${ZT}${Zn(h)} von ${PF(a).replace('Pfeile','Pfeilen')}${wo} ${h===1?'hat':'haben'} getroffen.${a<40?` ${VS(a)} ${a===1?'ist':'sind'} noch wenig, die Zahl kann sich schnell ändern.`:''}`,q:`${z?'Gezählt '+wann(z):'Dieselben Zahlen wie in deiner Statistik'}: Pfeile im Spiel, wenn ein Doppel zum Checken übrig war.${z?unklar(auswahl(p,z).g):''}`,f:q.n?[`Werfe ich eher über oder unter ${q.n===25?'das Bull':'die Doppel '+q.n}?`,'Mein bestes Doppel?','Wie ist meine Doppelquote?']:['Mein bestes Doppel?','Mein schwächstes Doppel?','Wie ist meine Checkout-Quote?'],u:q.n===25?ueb('bull'):ueb('dfocus',{n:q.n||coachDoppel(p)})}}
  case'checkquote':{if(z)return nichts('Die Checkout-Quote kenne ich nur insgesamt. Für einen Zeitraum kann ich dir die Doppelquote sagen.',[`Wie ist meine Doppelquote ${z.t}?`,'Wie ist meine Checkout-Quote?','Mein bestes Doppel?']);if(!st.coA)return nichts('Du hattest noch keine Chance auf ein Finish.');return{z:dec(st.coH/st.coA*100)+' %',t:`${Zn(st.coH)} von ${Zn(st.coA)} ${st.coA===1?'Chance':'Chancen'} hast du genutzt.${st.coA<40?' Das ist noch wenig, die Zahl kann sich schnell ändern.':''}`,q:PR+' unter Checkout.',f:['Mein bestes Doppel?','Was ist mein höchstes Finish?','Was soll ich üben?'],u:ueb('cotrain')}}
  case'schnitt':case'f9':{const n9=q.i==='f9',ff=[n9?'Wie ist mein Schnitt?':'Wie sind meine ersten 9?','Werde ich besser?','Wie oft hatte ich 100 oder mehr?'],nm=n9?'Deine ersten 9 Pfeile':'Dein Schnitt';if(!st.xd)return nichts('Du hast noch kein X01 zu Ende gespielt. Danach kenne ich deinen Schnitt.');
    if(q.b&&!n9){const L=(z?.sp?st.avgs.slice(-z.sp):st.avgs).filter(a=>!z||z.sp||a[0]>=z.von&&a[0]<z.bis);if(!L.length)return nichts(`${ZT}Kein X01 gezählt.`);if(z?.st||z?.lg)return nichts('Den besten und den schwächsten Schnitt merke ich mir nur über alle X01.',['Mein bester Schnitt?','Wie ist mein Schnitt?',ff[2]]);const b=L.reduce((a,x)=>(x[1]-a[1])*q.b>0?x:a);return{z:dec(b[1]),t:`Dein ${q.b>0?'bester':'schwächster'} Schnitt in einem Spiel, am ${tag(b[0])}.`,q:`Aus ${L.length===1?'dem letzten X01':`den letzten ${L.length} X01`}${z?', '+wann(z):''}. Mehr als 60 merkt sich die App nicht.`,f:['Wie ist mein Schnitt?',ff[1],ff[2]]}}
    if(!z)return{z:dec(n9?st.f9p/st.f9d*3:st.pts/st.xd*3),t:`${nm} über alle X01: ${dec(n9?st.f9p/st.f9d*3:st.pts/st.xd*3)} Punkte je Aufnahme.${n9?` Im ganzen Leg sind es ${dec(st.pts/st.xd*3)}.`:''}`,q:`${PR}, aus ${PF(n9?st.f9d:st.xd).replace('Pfeile','Pfeilen')}.`,f:ff};
    const A=auswahl(p,z),V=A.g.flatMap(g=>g.l),[pk,pf]=n9?A.g.reduce((a,g)=>[a[0]+(g.f?.[0]||0),a[1]+(g.f?.[1]||0)],[0,0]):V.reduce((a,v)=>[a[0]+v.s,a[1]+v.k],[0,0]),L=z.st||z.lg?[]:z.sp?st.avgs.slice(-z.sp):st.avgs.filter(a=>a[0]>=z.von&&a[0]<z.bis);
    if(pf&&A.g.length>=Math.min(L.length,60))return{z:dec(pk/pf*3),t:`${nm} ${z.t}. ${satzAnf(n9?'über das ganze Leg':'über alle Spiele')} sind es ${dec(n9?V.reduce((a,v)=>a+v.s,0)/V.reduce((a,v)=>a+v.k,0)*3:st.pts/st.xd*3)}.`,q:`Aus ${PF(pf).replace('Pfeile','Pfeilen')} in ${A.g.length===1?'1 Spiel':A.g.length+' Spielen'} X01, ${wann(z)}.${luecke(p,z,A.ab,0)}`,f:ff};
    if(!L.length||n9)return nichts(n9&&L.length?`Die ersten 9 je Zeitraum merke ich mir erst seit dem ${tag(A.ab)}. Insgesamt sind es ${dec(st.f9p/st.f9d*3)}.`:`${ZT}Kein X01 zu Ende gespielt.`,ff);
    return{z:dec(L.reduce((a,x)=>a+x[1],0)/L.length),t:`So viel im Mittel ${z.t}, jedes Spiel zählt gleich.`,q:`Aus ${L.length===1?'1 X01':L.length+' X01'}, ${wann(z)}. Die App merkt sich den Schnitt der letzten 60 Spiele.`,f:ff}}
  case'trend':{const v=st.avgs.map(a=>a[1]),k=Math.min(10,v.length>>1),ff=['Wie ist mein Schnitt diese Woche?','Wie ist mein Schnitt?','Was soll ich üben?'];if(k<5)return nichts(`Dafür brauche ich 10 Spiele X01. Bisher ${v.length===1?'ist es 1':`sind es ${v.length}`}.`,ff);
    const mw=l=>l.reduce((a,b)=>a+b,0)/l.length,vr=l=>{const m=mw(l);return l.reduce((a,b)=>a+(b-m)**2,0)/(l.length-1)/l.length},N=v.slice(-k),A=v.slice(-2*k,-k),d=mw(N)-mw(A),kl=Math.abs(d)>=Math.max(1,2*Math.sqrt(vr(N)+vr(A)));
    return{z:kl?`${d>0?'Plus':'Minus'} ${dec(Math.abs(d))}`:'Etwa gleich',t:`In den letzten ${k} Spielen ${dec(mw(N))} Schnitt, in den ${k} davor ${dec(mw(A))}.${kl?'':' So ein Unterschied kann noch Zufall sein.'}`,q:`Aus deinen letzten ${2*k} X01, ${tag(st.avgs.at(-2*k)[0])} bis ${tag(st.avgs.at(-1)[0])}. Jedes Spiel zählt gleich.`,f:ff}}
  case'hoechste':{if(!z&&st.hiV||z)if(z){const l=auswahl(p,z).g.flatMap(g=>g.l);if(!l.length)return nichts(`${ZT}Keine Aufnahmen gezählt.`);const m=Math.max(...l.map(v=>v.s));return{z:String(m),t:`Deine höchste Aufnahme ${z.t}.`,q:`Aus ${Zn(l.length)} Aufnahmen X01, ${wann(z)}.${luecke(p,z,daten(p).ab,0)}`,f:[...(m!==26?[]:[]),'Wie oft hatte ich 100 oder mehr?','Wie oft hatte ich eine 180?','Wie oft hatte ich eine 26?']}}else return{z:String(st.hiV),t:'Deine höchste Aufnahme bisher.',q:`${PR}, aus ${Zn(vb)} Aufnahmen X01.`,f:[FRAG.sum(st.hiV),'Wie oft hatte ich 100 oder mehr?','Was ist mein höchstes Finish?']};return nichts('Du hast noch kein X01 zu Ende gespielt.')}
  case'bestfinish':{const F=z&&finishes(p,z).l,m=z?Math.max(0,...F.map(l=>l.x)):st.hiCo;if(!m)return nichts(z?`${ZT}Kein Finish gezählt.`:'Du hast noch kein Leg beendet.');return{z:String(m),t:`Dein höchstes Finish ${z?z.t:'bisher'}.${!z&&m<170?` Bis zum Big Fish, also 170, fehlen ${170-m}.`:''}`,q:z?`Aus ${F.length===1?'1 beendeten Leg':F.length+' beendeten Legs'}, ${wann(z)}.`:PR+'.',f:['Wie oft hatte ich ein High Finish?','Wie ist meine Checkout-Quote?','Mein bestes Doppel?'],u:ueb('cotrain')}}
  case'bestleg':{const L=z&&auswahl(p,z).g.filter(g=>g.s===501).flatMap(legsVon),m=z?(L.length?Math.min(...L):0):st.best;if(!m)return nichts(`${ZT}Noch kein gewonnenes Leg über 501 gezählt.`);return{z:m+' Pfeile',t:`Dein bestes Leg über 501 ${z?z.t:'bisher'}.${m===9?' Ein Neundarter, besser geht es nicht.':''}`,q:z?`Aus ${L.length===1?'1 gewonnenen Leg':L.length+' gewonnenen Legs'}, ${wann(z)}.`:PR+'.',f:['Wie ist mein Schnitt?','Was ist mein höchstes Finish?','Wie viele Legs habe ich gewonnen?']}}
  case'legs':{if(z){const A=auswahl(p,z),g=A.g,n=legZahl(g),y=g.reduce((a,x)=>a+(x.y||0),0);if(!g.length)return nichts(`${ZT}Kein X01 gezählt.`);return{z:Zn(q.v===1?y:q.v===2?n+y:n),t:`${satzAnf(z.t)}: ${n===1?'1 Leg':Zn(n)+' Legs'} gewonnen, ${Zn(y)} verloren.`,q:`Aus ${g.length===1?'1 Spiel':g.length+' Spielen'} X01, ${wann(z)}.${luecke(p,z,A.ab,0)}`,f:drei(p)}}const v=q.v===2?st.legs:q.v?st.legs-st.legsW:st.legsW;return{z:Zn(v),t:`${Zn(st.legsW)} von ${Zn(st.legs)} Legs hast du gewonnen.`,q:'Aus allen X01, auch allein gespielten.',f:['Mein bestes Leg?','Wie viele Spiele habe ich gewonnen?','Wie ist mein Schnitt?']}}
  case'siege':{if(z){const l=p.hist.filter(h=>['Sieg','Niederlage'].includes(h.res)&&(z.sp||h.t>=z.von&&h.t<z.bis)).slice(0,z.sp||undefined),s=l.filter(h=>h.res==='Sieg').length;if(!l.length)return nichts(`${ZT}Kein Spiel gegen andere gezählt.`);return{z:`${q.v===1?l.length-s:q.v===2?l.length:s} von ${l.length}`.replace(/^(\d+) von \1$/,'$1'),t:`${satzAnf(z.t)}: ${s===1?'1 Sieg':s+' Siege'}, ${l.length-s===1?'1 Niederlage':l.length-s+' Niederlagen'}.`,q:'Aus deinem Verlauf, das sind höchstens die letzten 80 Spiele.',f:drei(p)}}
    if(!st.m)return nichts('Du hast noch kein Spiel gegen andere beendet.');const n=q.v===1?st.m-st.w:q.v===2?st.m:st.w;return{z:Zn(n),t:`${Zn(st.w)} von ${st.m===1?'1 Spiel':Zn(st.m)+' Spielen'} hast du gewonnen, das sind ${proz(st.w,st.m)}.`,q:`${PR}, alle Spiele gegen andere und gegen Bots.`,f:['Warum verliere ich?','Wie ist mein Schnitt?','Wie viele Legs habe ich gewonnen?']}}
  case'pfeile':{if(z){const l=auswahl(p,z,false).g.flatMap(g=>g.l).flatMap(v=>v.d).filter(k=>k!==-2);return{z:Zn(l.length),t:`So viele Pfeile hast du ${z.t} geworfen.`,q:`Gezählt in allen beendeten Spielen und Übungen, ${wann(z)}.${luecke(p,z,daten(p).ab,0)}`,f:drei(p)}}return{z:Zn(st.darts),t:'So viele Pfeile hast du bisher geworfen.',q:`${PR}, aus allen beendeten Spielen und Übungen.`,f:drei(p)}}
  case'haeufig':{const l=Object.entries(st.seg).filter(([k])=>k!=='0').sort((a,b)=>b[1]-a[1]).slice(0,3);if(!l.length)return nichts('Noch sind keine Treffer gezählt.');return{z:l[0][0],t:`Am häufigsten triffst du ${undL(l.map(([k,v])=>`${k} (${Zn(v)} Mal)`))}.`,q:`${PR}. Gibst du nur die Summe ein, teilt die App sie dort auf Felder auf.`,f:['Mein bestes Doppel?','Wie oft habe ich Triple 20 getroffen?','Was soll ich üben?']}}
  case'warum':{const L=(window.Altspiel?.lies()||[]).filter(s=>s.m==='x01'&&s.ps.length===2&&s.w>=0&&(!z||z.sp||s.t>=z.von&&s.t<z.bis)).map(s=>({s,i:s.ps.findIndex(q=>q.pid===p.id)})).filter(x=>x.i>=0&&x.s.w!==x.i),ff=['Mein schwächstes Doppel?','Was soll ich üben?','Wie viele Spiele habe ich gewonnen?'];
    if(L.length<5)return nichts(`Dafür brauche ich 5 verlorene Spiele zu zweit. ${L.length?`Bisher kenne ich ${L.length}.`:'Bisher kenne ich keins.'}`,ff);
    const m=k=>L.reduce((a,{s,i})=>a+(s.ps[k?1-i:i].s.avg||0),0)/L.length,dq=k=>L.reduce((a,{s,i})=>{const q=s.ps[k?1-i:i].s;return[a[0]+(q.coH||0),a[1]+(q.coA||0)]},[0,0]),a=m(0),b=m(1),c=dq(0),d=dq(1),ho=L.reduce((t,{s,i})=>[t[0]+(s.ps[i].s.v100||0),t[1]+(s.ps[1-i].s.v100||0)],[0,0]);
    const dd=c[1]>=20&&d[1]>=20?d[0]/d[1]-c[0]/c[1]:0,punkte=b-a>=3,dop=dd>=.08,sag=punkte&&dop?'Du lagst bei den Punkten und bei den Doppeln zurück.':dop?'Bei den Punkten wart ihr nah beieinander, der Unterschied lag bei den Doppeln.':punkte?'Der Unterschied lag bei den Punkten, nicht bei den Doppeln.':'Einen klaren Unterschied sehe ich in den Zahlen nicht.';
    return{z:punkte&&!dop?'Die Punkte':dop&&!punkte?'Die Doppel':punkte?'Punkte und Doppel':'Knapp',t:`${sag} Schnitt: du ${dec(a)}, Gegner ${dec(b)}.${c[1]&&d[1]?` Doppel: du ${proz(...c)}, Gegner ${proz(...d)}.`:''} 100 und mehr: du ${Zn(ho[0])}, Gegner ${Zn(ho[1])}.`,q:`Aus ${L.length} verlorenen X01 zu zweit${z?', '+wann(z):`, seit ${tag(Math.min(...L.map(x=>x.s.t)))}`}. Mehr als diese Zahlen kenne ich nicht.`,f:ff,u:dop?ueb('dfocus',{n:coachDoppel(p)}):punkte?ueb('scoring'):null}}
  case'staerke':{const a=coachAnalyse(p);if(!a.pros.length)return nichts(a.frueh?'Dafür ist es noch zu früh. Ich nenne nur, was kein Zufall ist.':'Eine klare Stärke sehe ich in den Zahlen gerade nicht.',['Mein bestes Doppel?','Wie ist mein Schnitt?','Werde ich besser?']);return{z:'',t:a.pros.join('. ')+'.',q:'Aus der Analyse deiner letzten Würfe.',f:['Mein bestes Doppel?','Was soll ich üben?','Werde ich besser?']}}
  case'ueben':{const a=coachAnalyse(p),w=a.list[0];if(w)return{z:w.title,t:`${w.why} ${w.tip}`,q:'Aus derselben Analyse wie dein Tagesplan.',f:['Warum verliere ich?','Mein schwächstes Doppel?','Werde ich besser?'],u:ueb(w.drill.mode,w.drill.o)};
    const s=coachPlan(p).items.find(i=>!i.done),d=coachDoppel(p);return{z:'',t:`${a.frueh?`Für ein Urteil fehlen mir noch Würfe: ${undL(a.stand.filter(x=>x.fehlt).map(x=>`${x.fehlt} ${x.fehlt===1?x.e:x.w} (${x.n})`))}.`:'Eine klare Schwäche sehe ich nicht.'} ${s?`Auf deinem Plan steht heute ${s.name}.`:'Dein Plan für heute ist geschafft.'} Doppel üben schadet nie.`,q:'Aus derselben Analyse wie dein Tagesplan.',f:['Mein schwächstes Doppel?','Warum verliere ich?','Werde ich besser?'],u:ueb('dfocus',{n:d})}}
  case'willueben':{const f=q.f,u=f.n===25?ueb('bull'):f.m===2?ueb('dfocus',{n:f.n}):ueb('seg',{n:f.n});return{z:'',t:`Gern. ${uebName(u)} kann ich dir auf den Plan setzen.`,f:drei(p).slice(0,2),u}}
  }return nichts('Das habe ich nicht verstanden. Frag zum Beispiel so:')}
// Pfeile je gewonnenem Leg. Ist bei einem Spiel aus dem Konto unklar, wo die Legs anfingen (o), zählt nur sein gespeichertes bestes
// Nullen lässt er weg
const reihe=l=>l.filter(x=>x[0]).map(([n,t])=>`${Zn(n)} ${t}`).join(', ')+'.';
const legsVon=g=>{if(g.o)return g.b?[g.b]:[];const L=[];for(const v of g.l){const e=L[v.l]=L[v.l]||{k:0,c:0};e.k+=v.k;if(v.c)e.c=1}return L.filter(e=>e?.c).map(e=>e.k)},legZahl=g=>g.reduce((a,x)=>a+x.l.filter(v=>v.c).length,0);
/* So hieße die Abfrage als klare Frage. Damit fragt er nach, wenn ein Wort unklar ist */
function frageZu(q){const s=q.s?.[0],zt=q.p?' '+q.p.t:'';switch(q.i){case'summe':return`Wie oft hatte ich${zt} ${s[0]===s[1]?'eine '+s[0]:s[2]||(s[1]>=180?`${s[0]} oder mehr`:`zwischen ${s[0]} und ${s[1]}`)}?`;case'finish':return q.alle?'Wie viele Finishes hatte ich?':s[0]===s[1]?`Wie oft hatte ich${zt} ein Finish mit ${s[0]}?`:`Wie oft hatte ich${zt} ein High Finish?`;case'rest':return`Wie oft hatte ich${zt} ${s[0]} Rest?`;case'feld':return`Wie oft habe ich${zt} ${feldN(q.f[0])} getroffen?`;
  case'schnitt':return`Wie ist mein Schnitt${zt}?`;case'f9':return'Wie sind meine ersten 9?';case'quote':return q.n?`Wie ist meine Quote auf ${q.n===25?'das Bull':'Doppel '+q.n}?`:`Wie ist meine Doppelquote${zt}?`;case'checkquote':return'Wie ist meine Checkout-Quote?';case'doppel':return q.v==='best'?'Mein bestes Doppel?':'Mein schwächstes Doppel?';case'richtung':return q.f?`Werfe ich eher über oder unter ${feldN(q.f)}?`:null;
  case'bestfinish':return'Was ist mein höchstes Finish?';case'bestleg':return'Mein bestes Leg?';case'ueben':return'Was soll ich üben?';case'warum':return'Warum verliere ich?';case'was':case'keine':return`Was ist ${q.b.n}?`;case'trend':return'Werde ich besser?';case'siege':return'Wie viele Spiele habe ich gewonnen?';case'pfeile':return`Wie viele Pfeile habe ich${zt} geworfen?`}return null}

/* ==================== Training anpassen ====================
   p.st.coach.wunsch: t Kennung, mode, o, bis (letzter Tag). Der Wunsch nimmt im Tagesplan den Platz der letzten offenen Übung ein und steht vorn, eine Woche lang.
   Haken und Auszahlung (done, paid) werden nie angefasst, der Plan wird nie länger oder kürzer. So zahlt er höchstens einmal am Tag, egal wie oft man wechselt */
const uebName=u=>u.mode==='dfocus'?(u.o.n===25?'Bull':'Doppel '+u.o.n):u.mode==='seg'?'Feld '+u.o.n:({bull:'Bull',cotrain:'Finishes',scoring:'Scoring'})[u.mode]||Schritt.name(u.mode,u.o),uk=u=>Schritt.key(Schritt.wahl(u.mode,u.o));
const uebOk=u=>obj(u)&&obj(u.o)&&(u.mode==='dfocus'?FELDER(u.o.n):u.mode==='seg'?FELDER(u.o.n)&&u.o.n!==25:['bull','bobs','cotrain','scoring','quiz','atc'].includes(u.mode));
const WOCHE=7,inTagen=n=>{const d=mitternacht();return dayKey(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))};
function wunsch(p){const w=p?.st?.coach?.wunsch;return uebOk(w)&&Number.isFinite(w.t)&&typeof w.bis==='string'&&w.bis>=dayKey()?w:null}
const _plan=coachPlan;
function plan(p){const pl=_plan(p),w=wunsch(p);if(!w||pl.wt===w.t||!Array.isArray(pl.items))return pl;pl.wt=w.t;pl.wn='';const k=uk(w),i=pl.items.findIndex(x=>uk(x)===k),offen=pl.items.map(x=>!x.done),vorn=offen.indexOf(true),neu=x=>({...x,wu:w.t,why:'Dein Wunsch aus dem Chat'});
  if(i>=0&&pl.items[i].done)pl.wn='schon';else if(vorn<0)pl.wn='morgen';
  else if(i>=0){const x=pl.items.splice(i,1)[0];pl.items.splice(vorn,0,{...neu(x),alt:{why:x.why}});pl.wn='da'}
  else{const x=pl.items.splice(offen.lastIndexOf(true),1)[0];pl.items.splice(vorn,0,{...neu({id:'wunsch',mode:w.mode,o:{...w.o},name:Schritt.name(w.mode,w.o),done:false}),alt:x});pl.wn='tausch';pl.wr=x.name}
  saveP();return pl}
window.coachPlan=plan;
function wuenschen(p,u){if(!uebOk(u))return null;weg(p);p.st.coach.wunsch={t:Date.now(),mode:u.mode,o:{...u.o},bis:inTagen(WOCHE-1)};const pl=plan(p);saveP();return{t:p.st.coach.wunsch.t,wn:pl.wn,wr:pl.wr||''}}
function weg(p){const pl=_plan(p),w=p.st.coach.wunsch;if(!w)return false;delete p.st.coach.wunsch;const i=pl.items.findIndex(x=>x.wu===w.t&&!x.done);
  if(i>=0){const x=pl.items.splice(i,1)[0];if(x.alt?.mode)pl.items.push(x.alt);else{const{wu,alt,...r}=x;pl.items.splice(i,0,{...r,why:alt?.why||r.why})}}delete pl.wt;delete pl.wn;delete pl.wr;saveP();return true}
// Er begrüßt mit dem Wunsch, solange heute noch nichts geübt ist
const _heute=Schritt.heute;
Schritt.heute=function(p){const h=_heute.apply(this,arguments),w=wunsch(p);if(!w)return h;const pl=plan(p),i=pl.items.find(x=>x.wu===w.t);if(Schritt.tag(p).l.length||!i||i.done)return h;const D=w.mode==='dfocus',n=w.o.n;
  return{m:w.mode,o:{...w.o},n:D||w.mode==='seg'?n:w.mode==='bobs'?1:w.mode==='bull'?25:20,ziel:D||w.mode==='bobs'||w.mode==='bull',satz:D?`Heute ${n===25?'das Bull':'die Doppel '+n}.<br>30 Pfeile.`:`Heute zuerst<br>${esc(Schritt.name(w.mode,w.o))}.`,seite:`${D&&n!==25?`Mehr Doppel ${n}`:`Mehr ${uebName(w)}`}, wie du es im Chat wolltest.`}};

/* ==================== Das Fenster ==================== */
const VKEY='180.coachchat',HOECHST=80,nameC=()=>Trainer.typ()==='jette'?'Jette':'Hinnerk';
const liest=()=>['game','camera','kitraining','einwerfen'].includes(view)||!!(Cam.on||window.CamLink?.main?.room&&CamLink.main.st?.armed||window.KiTraining?.laeuft());
const an=()=>!!me()&&Trainer.stufe()!=='aus';
const satz=m=>obj(m)&&typeof m.t==='string'?{w:m.w?1:0,t:m.t.slice(0,900),...['z','q'].reduce((a,k)=>typeof m[k]==='string'&&m[k]?{...a,[k]:m[k].slice(0,400)}:a,{}),...(Array.isArray(m.f)?{f:m.f.filter(x=>typeof x==='string').slice(0,3).map(x=>x.slice(0,120))}:{}),...(uebOk(m.u)?{u:{mode:m.u.mode,o:m.u.o}}:{}),...(Number.isFinite(m.pl)?{pl:m.pl}:{})}:null;
let V=[],LQ=null,wer=null,offenK=null;
function verlauf(p){const e=holen(VKEY).p[p.id];return obj(e)&&(!e.u||e.u===(p.cloud||null))&&Array.isArray(e.l)?e.l.map(satz).filter(Boolean).slice(-HOECHST):[]}
function merkV(){const p=prof(wer);if(!p)return;const d=holen(VKEY);V=V.slice(-HOECHST);d.p[p.id]={u:p.cloud||null,l:V};legen(VKEY,d)}
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},knopf=(t,act,c,d={})=>{const b=el('button',c,t);b.type='button';b.dataset.act=act;Object.assign(b.dataset,d);return b};
const beispiele=p=>{const d=coachDoppel(p);return['Wie oft hatte ich die Waschmaschine?',`Werfe ich eher über oder unter die Doppel ${d}?`,'Mein bestes Doppel?','Wie ist mein Schnitt diese Woche?','Was soll ich üben?','Was ist ein Big Fish?','Warum verliere ich?']};
function blase(m,letzte){const b=el('div','cf-m'+(m.w?' ich':'')+(m.pl?' plan':''));if(m.z)b.append(el('b','cf-z',m.z));b.append(el('p','',m.t));if(m.q)b.append(el('small','',m.q));const w=wunsch(prof(wer));
  if(m.pl&&w?.t===m.pl)b.append(knopf('Zurücknehmen','cfWeg','cf-u'));else if(m.u&&letzte&&!(w&&uk(w)===uk(m.u)))b.append(knopf(`Mehr ${uebName(m.u)} üben`,'cfPlan','cf-u',{k:JSON.stringify(m.u)}));return b}
function zeichne(roll=true){const l=document.querySelector('.cf-l');if(!l)return;const p=prof(wer),f=document.createDocumentFragment();const w=wunsch(p);
  f.append(blase({w:0,t:w?`Moin ${p.name}. Diese Woche steht ${uebName(w)} auf deinem Plan. Was willst du wissen?`:`Moin ${p.name}. Ich habe deine Würfe gezählt. Was willst du wissen?`}));
  V.forEach((m,i)=>f.append(blase(m,i===V.length-1)));const L=V.at(-1);if(L&&!L.w&&L.f?.length){const c=el('div','cf-f');for(const t of L.f)c.append(knopf(t,'cfFrag','',{t}));f.append(c)}
  if(V.length)f.append(knopf('Verlauf löschen','cfLeer','cf-leer'));l.replaceChildren(f);l.parentElement.classList.toggle('neu',!V.length);if(!roll)return;const e=l.querySelectorAll('.cf-m'),letzt=e[e.length-1],vor=e[e.length-2];
  const ziel=vor?.classList.contains('ich')?vor:letzt;l.scrollTop=V.length?ziel.offsetTop-l.offsetTop-10:0}
function frage(t){t=String(t||'').trim().slice(0,160);const p=prof(wer);if(!t||!p||me()!==p||liest())return;const q=versteh(t,LQ),a=ja(()=>antworte(p,q),null)||{t:'Da ist mir etwas durcheinandergeraten. Frag mich bitte noch einmal.',f:drei(p)};if(!['fremd','leer','hallo','danke','du','hilfe','trenn'].includes(q.i))LQ=q;
  V.push({w:1,t},satz({w:0,...a}));nochmal=stand(p)?{q,m:V.at(-1)}:null;merkV();zeichne();bild('nick')}
/* Ist alles geladen, rechnet er die letzte Antwort neu, wenn sie noch unvollständig war */
let nochmal=null;
function geladen(fertig){const e=document.querySelector('.cf-st'),p=prof(wer);if(!e||!p)return;e.textContent=Lade.u!==p.cloud?'':Lade.st==='laedt'?`Lädt ältere Spiele${Lade.von?`, ${Lade.n} von ${Lade.von}`:''}`:Lade.st==='netz'||Lade.st==='ab'?'Konto nicht erreichbar':'';
  if(fertig&&nochmal&&V.at(-1)===nochmal.m&&!stand(p)&&me()===p&&!liest()){const a=ja(()=>antworte(p,nochmal.q),null);if(a){V[V.length-1]=satz({w:0,...a});merkV();zeichne()}}if(fertig)nochmal=null}
let bz=0;function bild(k){const i=document.querySelector('.cf-kopf img');if(!i)return;i.src=`avatar/coach/${Trainer.typ()}-${k}.webp`;clearTimeout(bz);if(k==='nick')bz=setTimeout(()=>bild('schau'),1400)}
/* Die Tastatur des iPhones schiebt sich über die Seite. visualViewport sagt, was noch zu sehen ist: So hoch wird das Fenster, die Eingabe bleibt darüber */
function passe(){const d=document.querySelector('#modal>div:has(>.cf)'),v=window.visualViewport;if(!d)return;d.style.setProperty('--oben',(v?Math.max(0,v.offsetTop):0)+'px');d.style.setProperty('--hoch',(v?v.height:innerHeight)+'px');const eng=(v?v.height:innerHeight)<560,war=d.classList.contains('eng');d.classList.toggle('eng',eng);d.classList.toggle('tast',!!v&&innerHeight-v.height>120);if(war!==eng)zeichne()}
if(window.visualViewport)for(const e of['resize','scroll'])visualViewport.addEventListener(e,()=>{if(document.querySelector('.cf'))passe()});
addEventListener('resize',()=>{if(document.querySelector('.cf'))passe()});
function oeffne(){const p=me();if(!an())return;if(liest())return toast(`Beim Werfen hat die Kamera Vorrang. ${nameC()} antwortet danach.`);wer=p.id;V=verlauf(p);LQ=null;nochmal=null;
  openModal(`<div class="cf"><div class="cf-kopf"><img src="avatar/coach/${Trainer.typ()}-schau.webp" alt="" draggable="false"><div class="cf-t"><h2>Frag ${nameC()}</h2><p class="cf-st" role="status"></p></div></div><div class="cf-b" role="group" aria-label="Beispielfragen">${beispiele(p).map(t=>`<button type="button" data-act="cfFrag" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="cf-l" role="log" aria-live="polite"></div><form class="cf-e"><input type="text" id="cfT" maxlength="160" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="Deine Frage" aria-label="Deine Frage"><button type="submit" class="btn-acc" aria-label="Fragen">${ICON('arrow-up',24)}</button></form></div>`);passe();zeichne();if(p.cloud)hole(p,geladen)}
document.addEventListener('submit',e=>{const f=e.target.closest?.('.cf-e');if(!f)return;e.preventDefault();const i=f.querySelector('input'),t=i.value;i.value='';frage(t)});
Object.assign(ACT,{cfAuf:oeffne,cfFrag:e=>frage(e.dataset.t),
  cfPlan:e=>{const p=prof(wer);if(!p||me()!==p)return;const u=ja(()=>JSON.parse(e.dataset.k));const r=u&&wuenschen(p,u);if(!r)return;const n=uebName(u);
    V.push({w:0,z:['morgen','schon'].includes(r.wn)?'Vorgemerkt':'Plan geändert',t:`${{tausch:`${n} steht heute vorn. Dafür ist ${r.wr} raus.`,da:`${n} steht heute schon auf dem Plan und rückt nach vorn.`,morgen:`Der Plan für heute ist geschafft. ${n} kommt morgen dazu.`,schon:`${n} hast du heute schon geübt. Ab morgen steht es vorn.`}[r.wn]} Das gilt eine Woche.`,pl:r.t,f:['Was soll ich üben?','Mein bestes Doppel?']});merkV();zeichne();bild('nick');hinten()},
  cfWeg:()=>{const p=prof(wer);if(!p||me()!==p||!weg(p))return;V.push({w:0,t:'Zurückgenommen. Dein Plan ist wieder wie vorher.',f:drei(p)});merkV();zeichne();hinten()},
  cfLeer:()=>{if(!confirm(`Den Verlauf mit ${nameC()} löschen? Deine Würfe bleiben.`))return;V=[];LQ=null;const d=holen(VKEY);delete d.p[wer];legen(VKEY,d);zeichne()}});
// Die Trainingsseite dahinter zeigt sofort den neuen Plan
function hinten(){if(view!=='train')return;const y=scrollY,n=document.createElement('template');n.innerHTML=vTrain();$('app').replaceChildren(n.content);scrollTo(0,y)}

/* Eingang auf der Trainingsseite, direkt unter „Los“ */
const _vt=vTrain;
vTrain=function(){const p=me();if(p)ja(()=>plan(p));const h=_vt.apply(this,arguments);if(!p||!an())return h;return h.replace(/(<button class="btn-acc tr-los"[\s\S]*?<\/button>)/,`$1<button class="cf-auf" data-act="cfAuf"><img src="avatar/coach/${Trainer.typ()}-schau.webp" alt="" draggable="false"><span><b>Frag ${nameC()}</b><small>Wie oft hatte ich eine 26?</small></span>${ICON('chevron-right',22)}</button>`)};
// Beginnt ein Spiel oder wechselt das Profil, schließt sich der Chat
const _go=go;go=function(){const r=_go.apply(this,arguments);if(document.querySelector('.cf')&&(liest()||!an()||me()?.id!==wer))closeModal();return r};
window.CoachChat={versteh:(t,v)=>versteh(t,v),antworte:(p,t,v)=>antworte(p,typeof t==='string'?versteh(t,v):t),lies:p=>daten(p),merke,wunsch,wuenschen,weg,zeichen,hole,nachspiel,laden:()=>({...Lade}),neu:()=>{D=null;C.clear()},lesen,kodiert,ZAHL,beispiele,frageZu};
if(view==='train')go('train');
})();
