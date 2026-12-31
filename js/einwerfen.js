/* 180's Einwerfen: Vor einem Spiel mit Kamera wirft jeder freiwillig ein paar Pfeile, die App zeigt, was sie gelesen hat.
   Kurz (3 Pfeile) oder Einlernen (15 oder 18 Pfeile in Aufnahmen zu je 3). Was die Kamera liest, gilt sofort. Nur wer etwas ändert, gibt Rückmeldung.
   Zählt für nichts: Das Spiel wird erst danach angelegt (startGame), throwDart wird hier nie aufgerufen.
   Am Profil steht das Ergebnis unter p.ew. Aus Korrekturen lernt CamLearn (unten) einen kleinen Versatz je Aufbau.
   Dazu: fixSheet(), die Korrektur-Auswahl, auch im Spiel beim Antippen eines Kamera-Pfeils. */
(()=>{
if(SET.warm==null)SET.warm=true;
const LENS=[15,18],LOGMAX=100,PLMAX=30;
const name=d=>d.m?lab(d):'Daneben',same=(a,b)=>a.m===b.m&&(!a.m||a.n===b.n);
const spoken=d=>d.m===3?`Triple ${d.n}`:d.m===2?(d.n===25?'Bull':`Double ${d.n}`):d.m?String(d.n):'Daneben';

/* ---------- Korrektur-Auswahl ---------- */
// Die k wahrscheinlichsten anderen Felder: das nächste, dann immer die anderen Ringe derselben Zahl (Single, Double, Triple), dann nach Abstand vom gelesenen Punkt
function alts(d,k=4){
  let{x,y}=d;if(x==null)[x,y]=d.m?aimPoint(d):[0,180];
  const out=[],add=q=>{if(q&&!same(q,d)&&!out.some(o=>same(o,q)))out.push({n:q.n,m:q.m})};
  if(d.x!=null)add(altHit(x,y));
  if(d.m)for(const m of[3,2,1])if(d.n!==25||m<3)add({n:d.n,m});
  for(let r=1;r<=80&&out.length<k;r++)for(let a=0;a<360&&out.length<k;a+=5)add(hitAt(x+r*Math.sin(a*Math.PI/180),y+r*Math.cos(a*Math.PI/180)));
  return out}
/* fixSheet(el, treffer, callback, opt): zeichnet die Auswahl in el. treffer {n,m,x,y} oder null (nichts gelesen).
   callback({n,m,how}) mit how 'ok' (stimmt), 'alt' (Vorschlag) oder 'other' (Zahl und Ring gewählt).
   opt.spiel: im Spiel über den Restzahlen, die Scheibe darunter bleibt zum Antippen frei.
   opt.touch(auf): Zahlenauswahl geöffnet oder wieder zu. opt.board: Knopf zur Eingabe auf der Scheibe. opt.quiet: keine Bestätigung nötig, nur ändern. */
function fixSheet(el,d,cb,opt={}){const zahl=()=>window.Feldwahl?.art()==='zahl';
  let num=d?null:0;  // null: Vorschläge, 0: Zahl wählen, sonst Ring zur Zahl wählen
  const btn=(k,t,cls='',x='')=>`<button class="${cls}" data-fx="${k}" ${x}>${t}</button>`;
  const field=(q,how,t=name(q),x='',cls='')=>btn('take',t,cls,`data-n="${q.n}" data-m="${q.m}" data-how="${how}" ${x}`);
  const draw=()=>{el.innerHTML=opt.spiel
    ?`<b class="fx-t">Was war es?</b><div class="fx-row fx-gross">${(zahl()?alts(d,5).filter(q=>q.m).slice(0,4):alts(d)).map(q=>field(q,'alt',name(q),'data-act="altDart"','fx-f')).join('')}</div>
      <div class="fx-row">${field(d,'ok',`${name(d)} stimmt`,'data-act="okDart"','btn-acc fx-ok')}${!zahl()&&d.m&&!alts(d).some(q=>!q.m)?field({n:0,m:0},'other','Daneben'):''}${opt.weg?btn('weg','Kein Pfeil'):''}${window.Feldwahl?zahl()?btn('board','Scheibe','','data-act="fwArt"'):'<button data-act="fwArt">Zahlen</button>':''}</div>
      <p>${zahl()?'Oder wähle das Feld mit den Tasten.':'Oder tippe das Feld auf der Scheibe an.'}</p>`
    :num===null
    ?(opt.quiet?'':field(d,'ok',`${name(d)} stimmt`,'data-act="okDart"','btn-acc fx-ok'))
      +`<span class="label">${opt.quiet?'Falsch gelesen? Tippe das richtige Feld':'Oder war es'}</span><div class="fx-row">${alts(d).map(q=>field(q,'alt',name(q),'data-act="altDart"','fx-f')).join('')}</div>`
      +`<div class="fx-row">${btn('num','Anderes Feld')}${opt.board?btn('board','Auf der Scheibe'):''}</div>`
    :num===0
    ?`<span class="label">Welche Zahl?</span><div class="fx-num">${[...Array(20)].map((_,i)=>btn('n',i+1,'fx-f',`data-n="${i+1}"`)).join('')}</div>
      <div class="fx-row">${field({n:25,m:1},'other','25','','fx-f')}${field({n:25,m:2},'other','Bull','','fx-f')}${field({n:0,m:0},'other','Daneben')}</div>${d?btn('back','Zurück','btn-ghost'):''}`
    :`<span class="label">Welcher Ring der ${num}?</span><div class="fx-ring">${[[1,'Single'],[2,'Double'],[3,'Triple']].map(([m,t])=>field({n:num,m},'other',`<b>${lab({n:num,m})}</b><small>${t}</small>`,'','fx-f')).join('')}</div>${btn('num','Andere Zahl','btn-ghost')}`};
  el.classList.add('fx');draw();
  el.onclick=e=>{const b=e.target.closest('[data-fx]');if(!b)return;e.stopPropagation();const k=b.dataset.fx;
    if(k==='take')return cb({n:+b.dataset.n,m:+b.dataset.m,how:b.dataset.how});
    if(k==='board')return opt.board();
    if(k==='weg')return opt.weg();
    num=k==='back'?null:k==='num'?0:+b.dataset.n;opt.touch?.(num!==null);draw()};
  return el}
window.fixSheet=fixSheet;

/* Im Spiel: Pfeil angetippt. Die Vorschläge liegen über den Restzahlen, die Scheibe bleibt frei. So ist jedes Feld nach dem Pfeil nur einen Tipp entfernt */
function gameSheet(){
  const R=$('pRight'),S=$('scores'),W=$('turn');if(!R||!S||!W||view!=='game')return;
  const d=sel!==null&&human()?G.turn[sel]:null,k=d?[G.t0,G.log.length,sel,d.n,d.m,d.x,d.y,window.Feldwahl?.art()].join('|'):'';
  const auf=!!k&&!$('pad');let el=$('fixSheet');$('play').classList.toggle('fx-wahl',auf);
  if(!auf){el?.remove();return}
  const h=$('hint');if(h.querySelector('[data-act=okDart]')){h.querySelectorAll('button,.soft').forEach(x=>x.remove())}
  if(!el||el.dataset.k!==k){el?.remove();el=document.createElement('div');el.id='fixSheet';el.dataset.k=k;S.parentNode.append(el);
    fixSheet(el,d,r=>{if(r.how==='ok')return ACT.okDart();throwDart({n:r.n,m:r.m,...(r.how==='alt'&&d.x!=null?{x:d.x,y:d.y}:{})},'tap')},{spiel:true,board:()=>ACT.fwArt(),weg:G.online?null:()=>{snap();G.turn.splice(sel,1);sel=null;saveG();updPlay()}})}
  legeSheet()}
function legeSheet(){const el=$('fixSheet'),S=$('scores'),W=$('turn');if(!el||!S||!W)return;const o=el.offsetParent?.getBoundingClientRect(),s=S.getBoundingClientRect(),w=W.getBoundingClientRect();if(!o)return;
  el.style.left=s.left-o.left+'px';el.style.width=s.width+'px';el.style.top=s.top-o.top+'px';el.style.height=Math.max(150,w.top-s.top-8)+'px'}
addEventListener('resize',()=>requestAnimationFrame(legeSheet));
const _upd=updPlay;updPlay=function(){_upd.apply(this,arguments);gameSheet();if(sel!==null)requestAnimationFrame(legeSheet)};

/* ---------- Lernen aus Korrekturen ----------
   Liest die Kamera bei diesem Aufbau immer ein Stück in dieselbe Richtung daneben, gleicht ein kleiner Versatz (höchstens 5 mm) das aus.
   Vorsichtig: erst ab 12 Pfeilen, er muss mindestens zwei geänderte Pfeile richtigstellen und darf keinen anderen falsch machen.
   Neu eingerichtet heißt neu lernen. x und y in REC sind immer die rohen Werte. */
const CamLearn=window.CamLearn={
  get s(){const c=store.get('camShift',null);return c&&c.k===store.get('ewSetup',0)&&Number.isFinite(c.dx)&&Number.isFinite(c.dy)?[c.dx,c.dy]:[0,0]},
  data(){const k=store.get('ewSetup',0);return REC.filter(r=>r.t>k&&Number.isFinite(r.x)&&Number.isFinite(r.y)).slice(-60)},
  fit(){const L=this.data();if(L.length<12)return;const T=L.map(r=>r.true||r.read||r.lab),hit=(r,i,dx,dy)=>lab(hitAt(r.x+dx,r.y+dy))===T[i],z=L.map((r,i)=>hit(r,i,0,0));
    let b=null;for(let dx=-5;dx<=5;dx+=.5)for(let dy=-5;dy<=5;dy+=.5){const q=Math.hypot(dx,dy);if(!q||q>5)continue;let up=0,down=0;for(let i=0;i<L.length&&!down;i++){const h=hit(L[i],i,dx,dy);if(h&&!z[i])up++;else if(!h&&z[i])down++}
      if(!down&&up>=2&&(!b||up-q*.1>b.v))b={v:up-q*.1,dx,dy,up}}
    store.set('camShift',b?{k:store.get('ewSetup',0),dx:b.dx,dy:b.dy,n:L.length,up:b.up}:null)},
  info(){const[a,b]=this.s,f=this.data().filter(r=>r.status==='korrigiert').length;
    return a||b?`Gelernt: Die App gleicht bei diesem Aufbau jetzt ${Math.hypot(a,b).toFixed(1).replace('.',',')} mm aus.`:f?'Deine Änderungen sind gespeichert. Sobald sie sich ähneln, gleicht die App das aus.':''}};
/* ---------- Nachfragen bei verdeckter Spitze ----------
   Steckt ein früherer Pfeil ganz nah an der gefundenen Spitze (t.nah in mm, aus der Erkennung), kann er die echte verdecken. Dann gilt der Pfeil als unsicher:
   Er zählt sofort als bester Tipp, bekommt das Fragezeichen und lässt sich ändern. Alle Grenzen kommen aus test/gruppen.js.
   Fest: Ist ein früherer Pfeil in der Nähe und nur ein Stück des neuen zu sehen, wird immer gefragt, denn dann lag die Lesung oft weit daneben.
   Gelernt: die Grenze für den Abstand, nur aus echten Antworten des Spielers. Meist bestätigt, dann seltener fragen, oft geändert, dann häufiger. Was unter START schon einmal falsch war,
   wird weiter gefragt, darüber erst nach zwei Änderungen. UNTEN ist so gewählt, dass in der Messung kein falscher Pfeil durchrutscht, den START noch gefragt hätte.
   Entschieden und gelernt wird auf dem Handy mit der Kamera. Bleibt beim neuen Einrichten erhalten. */
const CamFrage=window.CamFrage={START:1.5,UNTEN:1.2,OBEN:4,MIN:8,NAH:5,KURZ:.8,
  // Aus Speicher oder Backup nie blind übernehmen: ein beschädigter Eintrag würde sonst den nächsten Pfeil verschlucken
  get d(){const c=store.get('camFrage',null),z={};for(const k of['pfeile','verdeckt','gefragt','bestaetigt','korrigiert'])z[k]=int(c?.z?.[k]);
    return{z,l:Array.isArray(c?.l)?c.l.filter(q=>isObj(q)&&Number.isFinite(q.n)):[]}},
  // l: Pfeile mit einem früheren in der Nähe. n Abstand, q wurde gefragt (1 von hier, 2 nur von der Erkennung, etwa weil die KI unsicher war), f feste Regel, ok Antwort (null: keine)
  grenze(l=this.d.l){const a=l.filter(q=>q.ok!=null).slice(-30),bad=a.filter(q=>!q.ok);if(a.length<this.MIN)return this.START;
    // Bestätigt der Spieler, was nur die Erkennung gefragt hat, war diese Grenze nicht schuld: Das hält sie davon ab zu steigen, senkt sie aber nie unter START
    let w=bad.length/a.length,v=a;if(w<.35){v=a.filter(q=>q.q!==2);w=v.length<this.MIN?.35:v.filter(q=>!q.ok).length/v.length}
    const g=w<.35?this.START-(this.START-this.UNTEN)*(1-w/.35):this.START+(this.OBEN-this.START)*Math.min(1,(w-.35)/.35);
    // Über START hinaus erst ab zwei Änderungen und nur bis zum zweitgrößten Abstand: ein einzelner Ausreißer hebt die Grenze nicht
    const b=bad.filter(q=>!q.f).map(q=>q.n).sort((x,y)=>y-x),zwei=b[1]??0;
    return Math.min(this.OBEN,Math.max(this.UNTEN,this.START+(g-this.START)*Math.min(1,v.length/20),zwei+.1,...b.filter(n=>n<this.START).map(n=>Math.min(this.START,n+.1))))},
  // Neuer Pfeil der Kamera: gibt die Sicherheit zurück, mit der er ins Spiel geht. id: Nummer, unter der später die Antwort kommt
  lesen(t,id){const D=this.d,n=t.nah;D.z.pfeile++;let c=t.conf;
    if(n!=null&&n<this.NAH){const f=t.kurz<this.KURZ,q=f||!!t.guess||n<this.grenze(D.l)?1:t.conf<UNSURE?2:0;if(q||n<this.START)D.z.verdeckt++;if(q){D.z.gefragt++;c=Math.min(c,.5)}
      if(id!=null){D.l.push({i:id,n:+n.toFixed(1),q,f:+f,ok:null});D.l=D.l.slice(-80)}}
    if(!window.KiTraining?.on()&&!window.CamLink?.devState?.kt)store.set('camFrage',D);return c},
  // Bestätigen zählt nur, wenn wirklich gefragt wurde, egal von wem. Ohne Antwort bleibt der Pfeil offen und lehrt nichts
  antwort(id,ok){const D=this.d,q=id!=null&&D.l.find(q=>q.i===id);if(!q||q.ok===ok||ok&&!q.q&&q.ok==null)return;if(q.ok!=null)D.z[q.ok?'bestaetigt':'korrigiert']--;
    if(ok&&!q.q)q.ok=null;else{q.ok=ok;D.z[ok?'bestaetigt':'korrigiert']++}store.set('camFrage',D)},
  info(){const{z}=this.d;return z.verdeckt?`Spitze vielleicht verdeckt: bei ${z.verdeckt} von ${z.pfeile} Pfeilen. Nachgefragt ${z.gefragt}, bestätigt ${z.bestaetigt}, geändert ${z.korrigiert}.`:''}};
const _mark=recMark;recMark=function(id){_mark.apply(this,arguments);CamLearn.fit();const r=id!=null&&REC.find(q=>q.id===id);if(r)CamFrage.antwort(id,r.status==='bestaetigt')};

/* ---------- Zustand ---------- */
// S: args (Spielstart), who (Spieler), i, phase intro|throw|end, len, n0 (schon geworfen beim Einlernen), D (Pfeile), foc, busy, stuck
// Pfeil: r gelesen, w geändert vom Spieler, st ok (gilt) | fix (geändert) | open (nicht erkannt, Feld fehlt) | none (nicht erkannt, nichts eingetragen), t Zeit, man von Hand gemeldet
let S=null,ask=false,nextT=0,was;const asked=new Set();
const keyOf=q=>q.pid||'g:'+q.name,remote=()=>{const M=window.CamLink?.main;return!!(M&&M.room&&M.peer&&M.st?.armed)};
const camOn=()=>Cam.on||remote(),who=()=>S.who[S.i],total=()=>S.len-S.n0;
const int=v=>Math.max(0,Math.round(+v)||0),med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return+(s.length%2?s[m]:(s[m-1]+s[m])/2).toFixed(1)};
// Aus Backup oder vom Server nie blind übernehmen
function clean(e){e=isObj(e)?e:{};const l=isObj(e.learn)?e.learn:{};
  return{n:int(e.n),d:int(e.d),ok:int(e.ok),none:int(e.none),fix:int(e.fix),miss:int(e.miss),log:Array.isArray(e.log)?e.log.filter(isObj).slice(-LOGMAX):[],
    pl:Array.isArray(e.pl)?e.pl.filter(Number.isFinite).slice(-PLMAX):[],learn:{k:int(l.k),len:int(l.len),n:int(l.n)}}}
const setupKey=()=>store.get('ewSetup',0),newSetup=()=>{asked.clear();store.set('ewSetup',Date.now())};
const kind=q=>!q.r?'miss':q.st==='open'?'none':q.st;
// Nach jeder Änderung den ganzen Durchgang auf den Stand von vorher setzen: so ist auch ein Abbruch gespeichert
function save(){const q=S&&who(),p=q?.kind==='p'&&prof(q.pid);if(!p||!S.D.length)return;const b=S.base,D=S.D,c=k=>D.filter(x=>kind(x)===k).length;
  const pl=[...b.pl,...D.filter(x=>x.r&&x.st!=='fix'&&x.r.plen>50&&x.r.plen<300).map(x=>+x.r.plen.toFixed(1))].slice(-PLMAX);
  p.ew={n:b.n+1,d:b.d+D.length,ok:b.ok+c('ok'),none:b.none+c('none'),fix:b.fix+c('fix'),miss:b.miss+c('miss'),pl,plen:med(pl),
    log:[...b.log,...D.filter(x=>x.w&&x.st==='fix').map(x=>({t:x.t,r:x.r?name(x.r):null,w:name(x.w),x:x.r?.x!=null?+x.r.x.toFixed(1):null,y:x.r?.y!=null?+x.r.y.toFixed(1):null}))].slice(-LOGMAX),
    learn:S.len>3?{k:setupKey(),len:S.len,n:S.n0+D.length}:b.learn};saveP()}
function player(i){clearTimeout(nextT);const stuck=S.stuck||0;Object.assign(S,{i,phase:'intro',len:3,n0:0,D:[],foc:null,busy:false,stuck});
  const q=who();S.base=clean(q.kind==='p'?JSON.parse(JSON.stringify(prof(q.pid)?.ew||{})):null)}
function begin(len){const l=S.base.learn;S.len=len;S.n0=len>3&&l.k===setupKey()&&l.len===len&&l.n<len?l.n:0;S.phase='throw';draw()}

/* ---------- Pfeile von der Kamera ---------- */
function settle(){S.D.forEach((q,i)=>{if(q.st==='open'&&!(S.busy&&S.foc===i))q.st='none'})}
function push(q){if(S.phase==='intro'){S.len=3;S.phase='throw'}
  if(S.phase!=='throw'||S.D.length>=total())return draw();
  settle();S.D.push({st:q.r?'ok':'open',t:Date.now(),...q});if(!S.busy)S.foc=S.D.length-1;done()}
const right=()=>S.D.filter(q=>q.r&&q.st!=='fix').length,good=()=>S.D.length>0&&right()/S.D.length>=.6;
function done(){save();if(S.phase==='throw'&&S.D.length>=total()&&!S.D.some(q=>q.st==='open')){S.phase='end';S.foc=null;S.busy=false}
  clearTimeout(nextT);if(S.phase==='end'&&S.len===3&&good()&&!S.stuck&&S.foc==null)nextT=setTimeout(()=>{if(S&&view==='einwerfen')next()},3500);  // gezogen: von selbst weiter, ein Tipp auf einen Pfeil hält an
  draw()}
const API={
  dart(d){S.stuck++;const l=S.D[S.D.length-1];sfx('hit');say(spoken(d));
    // Gerade von Hand gemeldet und die Kamera kommt doch noch: gehört zusammen
    if(l&&l.man&&!l.r&&Date.now()-l.t<5000){l.r=d;if(l.w){l.st=same(l.w,d)?'ok':'fix';recMark(d.rec,l.w)}else{l.st='ok';l.man=false;S.busy=false}return done()}
    push({r:d})},
  blind(){S.stuck++;const bid=uid();window.CamLog?.blindDa(bid);push({r:null,bid})},
  pull(){S.stuck=0;settle();if(S.phase==='throw'&&S.D.length&&S.D.length<total())say('Bereit');done()}};
function answer(i,r){const q=S.D[i];q.w={n:r.n,m:r.m};q.st=q.r&&same(q.r,q.w)?'ok':'fix';if(q.r)recMark(q.r.rec,q.w);else if(q.bid){window.CamLog?.blind(q.bid,lab(q.w));window.CamLink?.fixBlind?.(lab(q.w),q.bid)}else{window.CamLog?.mark(null,lab(q.w));window.CamLink?.fixBlind?.(lab(q.w))}
  S.busy=false;const o=S.D.findIndex(x=>x.st==='open');S.foc=o<0?null:o;done()}

/* ---------- Ablauf ---------- */
function leave(){save();clearTimeout(nextT);S=null}
function next(){asked.add(keyOf(who()));save();if(S.i+1<S.who.length){player(S.i+1);draw()}else play()}
function play(){const a=S.args,keep=S.stuck>0||Cam.w?.darts>0,re=Cam.rearm;S.who.forEach(q=>asked.add(keyOf(q)));leave();
  // Stecken noch Pfeile, darf die Kamera sie nicht für die leere Scheibe halten: laufende Erkennung behalten, Ziehen setzt sie zurück
  if(keep)Cam.rearm=()=>{};try{_sg(...a)}finally{Cam.rearm=re}
  if(keep)toast('Zieh zuerst die Pfeile vom Einwerfen, dann geht es los.',4000)}
const _sg=startGame;
startGame=function(mode,o,parts,tag){
  if(ask&&SET.warm&&camOn()&&!window.CamLink?.dev&&MODES[mode]?.multi){const l=parts.filter(q=>q.kind!=='bot'&&!asked.has(keyOf(q)));
    if(l.length){const f=mode==='x01'&&window.fmtPend?.();ask=false;S={args:[mode,f?{...o,...f}:o,parts,tag],who:l,stuck:0};
      Cam.ready();player(0);go('einwerfen');return}}
  return _sg.apply(this,arguments)};
// Nur wenn jemand ein Spiel über die Oberfläche startet, nicht bei Übungen
const asking=f=>function(){ask=true;try{return f.apply(this,arguments)}finally{ask=false}};
startSetup=asking(startSetup);again=asking(again);tplay=asking(tplay);
const _go=go;go=function(v){if(S&&v!=='einwerfen'&&v!=='camera')leave();return _go.apply(this,arguments)};
// Bei einem unruhigen Bild wartet das Übernehmen. Vermerkt wird erst, wenn wirklich neu übernommen ist (js/camauto.js)
const _ok=ACT.camOk;ACT.camOk=async function(){if(!await _ok.apply(this,arguments))return false;newSetup();if(S&&view==='einwerfen'){S.stuck=0;player(S.i);draw()}return true};

/* ---------- Ansicht ---------- */
function status(){
  if(!camOn())return Cam.lost?'Kamera unterbrochen. Tippe oben auf die Kamera-Anzeige.':'Die Kamera läuft gerade nicht. Tippe oben auf die Kamera-Anzeige.';
  const st=Cam.on?Cam.st:window.CamLink.main.st.w,n=S.D.length;
  if(st==='shift')return'Die Kamera ist verrutscht. Richte sie neu ein.';
  if(st==='init')return'Lass die Scheibe kurz frei, gleich geht es los.';
  if(st==='voll')return'Es stecken noch Pfeile. Zieh sie, dann geht es los.';
  if(st==='blocked')return'Die Sicht auf die Scheibe ist verdeckt.';
  if(S.stuck&&(st==='pull'||S.phase!=='throw'||n&&n%3===0))return'Jetzt die Pfeile ziehen.';
  if(S.phase==='end')return S.len===3&&good()&&S.foc==null?'Die Scheibe ist frei. Es geht gleich los.':'Die Scheibe ist frei.';
  if(S.phase==='intro')return'Die Kamera ist bereit. Du kannst auch gleich werfen.';
  return n>=total()?'Alle Pfeile sind da. Jetzt ziehen.':`Wirf Pfeil ${S.n0+n+1}.`}
const TAG={ok:'Gelesen',fix:'Geändert',none:'Nicht erkannt',open:'Nicht erkannt'};
// Beim Werfen die laufende Aufnahme, am Ende alle Pfeile: jeder lässt sich noch ändern
function slots(){const end=S.phase==='end',a=end?0:Math.floor(Math.max(0,S.D.length-1)/3)*3;return`<div class="ew-slots">${[...Array(end?S.D.length:3)].map((_,k)=>{const i=a+k,q=S.D[i],v=q&&(q.w||q.r);
  return`<button data-act="ewSel" data-i="${i}" class="${S.foc===i?'on ':''}${q?q.st:''}" ${q?'':'disabled'} aria-label="Pfeil ${S.n0+i+1}${q?`: ${v?name(v):'nicht erkannt'}, ${TAG[q.st]}, antippen zum Ändern`:''}"><b>${v?name(v):q?'?':'·'}</b><small>${q?q.st==='fix'?(q.r?'gelesen '+name(q.r):'nicht erkannt'):q.r?TAG[q.st]:'Nicht erkannt':'Pfeil '+(S.n0+i+1)}</small></button>`}).join('')}</div>`}
function html(){if(!S)return vHome();
  const q=who(),nx=S.who[S.i+1],D=S.D,f=S.foc!=null?D[S.foc]:null,n=S.n0+D.length,go2=nx?`Weiter mit ${esc(nx.name)}`:'Weiter ins Spiel';
  const top=`<div class="ew-top"><span class="label">Einwerfen</span>${S.phase==='intro'?'':'<button class="btn-sm" data-act="ewSkip">Überspringen</button>'}</div><div class="ew-who"><h1>${esc(q.name)}</h1>${S.phase==='throw'?`<b class="num">${n}<small> von ${S.len}</small></b>`:''}</div>`,st=`<p id="ewSt" role="status">${status()}</p>`;
  if(S.phase==='intro'){const l=S.base.learn,cur=l.k===setupKey()&&l.len?l:null,w=[3,...LENS].includes(store.get('ewWahl',3))?store.get('ewWahl',3):3,pf=k=>cur&&cur.len===k&&cur.n<k?'noch '+mz(k-cur.n,'Pfeil','Pfeile'):k+' Pfeile';   // w: zuletzt gewählt, steht groß da
    return`<div class="wrap col ew ew-intro">${top}<p>Wirf einfach los, die App sagt jeden Pfeil an. Die Kamera lernt dabei mit.</p>${st}
      <div class="ew-start"><button class="btn-acc ew-los" data-act="ewGo" data-n="${w}">Einwerfen<small>${pf(w)}</small></button><button class="ew-gleich" data-act="ewSkip">Gleich spielen</button></div>
      <div class="fx-row">${[3,...LENS].filter(k=>k!==w).map(k=>`<button data-act="ewGo" data-n="${k}">Lieber ${pf(k)}</button>`).join('')}</div>
      ${cur?`<p class="soft">${cur.n<cur.len?`Du hast schon ${cur.n} von ${cur.len}.`:'Für diesen Aufbau hast du das schon erledigt.'}</p>`:''}
      <details class="ew-was"><summary>Was bringen 15 oder 18 Pfeile?</summary><p class="soft">Die App lernt deinen Aufbau kennen und gleicht kleine Abweichungen aus. Stimmt ein Pfeil nicht, tippst du ihn an und wählst das richtige Feld. Du kannst jederzeit aufhören.</p></details>
      <div class="ew-fuss">${nx?`<button class="btn-ghost" data-act="ewNext">Weiter mit ${esc(nx.name)}</button>`:''}<button class="btn-ghost" data-act="ewOff">Nicht mehr anbieten</button></div></div>`}
  const fix=f?`<section class="ew-read"><span class="label">Pfeil ${S.n0+S.foc+1}${f.r?(f.st==='ok'&&unsure({...f.r,src:'cam'})?', unsicher gelesen':', gelesen'):''}</span><b class="ew-big">${f.r?name(f.r):'Nicht erkannt'}</b>
      ${f.r?'':'<p class="soft">Wo steckt der Pfeil?</p>'}<div id="ewFix"></div></section>`:'';
  if(S.phase==='end'){const r=right(),ok=good(),L=[CamLearn.info(),CamFrage.info()].filter(Boolean).join('</p><p>');
    return`<div class="wrap col ew">${top}${slots()}${f?fix:`<section class="ew-sum${ok?' ok':''}"><b class="ew-big">${r} von ${D.length}</b><p>${D.length===1?'Pfeil':'Pfeilen'} richtig gelesen. Stimmt einer nicht, tippe ihn an.</p></section>
      ${L?`<p>${L}</p>`:''}${ok?'':'<p>Die Kamera liest noch nicht sicher. Meist hilft es, sie neu einzurichten: Netz genau auf die Drähte, helles Licht von vorn.</p>'}`}${st}
      ${ok?`<button class="btn-acc" data-act="ewNext">${go2}</button>`:`<button class="btn-acc" data-act="ewCam">Kamera neu einrichten</button><div class="fx-row"><button data-act="ewAgain">Nochmal einwerfen</button><button data-act="ewNext">${go2}</button></div>`}
      ${window.CamLog?.n()?`<button class="btn-ghost" data-act="camLog">Spiel verschicken${CamLog.fixes()?` (${CamLog.fixes()})`:''}</button>`:''}</div>`}
  return`<div class="wrap col ew${S.busy||f&&!f.r?' pick':''}">${top}<div class="bar"><i style="width:${n/S.len*100}%"></i></div>${slots()}${st}${fix}
    <div class="fx-row">${D.length<total()?'<button data-act="ewMiss">Pfeil fehlt</button>':''}${D.length?'<button data-act="ewEnd">Fertig</button>':''}</div></div>`}
let fxEl=null,fxQ=null;
function mount(){const b=$('ewFix');if(!b)return;const i=S.foc,q=S.D[i],k=q.r?q.r:q;
  // Offene Zahlenauswahl beim Neuzeichnen behalten
  if(fxQ!==k||!S.busy){fxQ=k;fxEl=document.createElement('div');fixSheet(fxEl,q.r,r=>answer(S.D.indexOf(q),r),{quiet:true,touch:on=>{S.busy=on;document.querySelector('.ew')?.classList.toggle('pick',on)}})}
  b.replaceWith(fxEl);fxEl.id='ewFix'}
function draw(){if(!S||view!=='einwerfen')return;$('app').innerHTML=html();mount()}
const _pill=drawPill;drawPill=function(){_pill.apply(this,arguments);
  const a=window.CamLink?.main?.st?.armed;if(a!=null){if(a&&was===false)newSetup();was=a}  // zweites Handy frisch eingerichtet
  const e=S&&view==='einwerfen'&&$('ewSt');if(e){const t=status();if(e.textContent!==t)e.textContent=t}};
Object.assign(ACT,{
  ewGo:el=>{if(S){store.set('ewWahl',+el.dataset.n);begin(+el.dataset.n)}},ewSkip:()=>{if(S)play()},ewNext:()=>{if(S)next()},ewAgain:()=>{if(S){player(S.i);draw()}},
  ewOff:()=>{if(!S)return;SET.warm=false;saveS();play();toast('Einwerfen ist aus. In den Einstellungen kannst du es wieder einschalten.',4000)},
  ewSel:el=>{if(!S)return;const i=+el.dataset.i;clearTimeout(nextT);S.busy=false;S.foc=S.foc===i?null:i;if(S.foc==null)done();else draw()},
  ewMiss:()=>{if(S&&S.phase==='throw'&&S.D.length<total()){S.busy=false;push({r:null,man:true})}},
  ewEnd:()=>{if(!S?.D.length)return;S.busy=false;settle();S.phase='end';S.foc=null;done()},
  ewCam:()=>{if(S)ACT.camera()}});
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);document.querySelector('#modal .list')?.insertAdjacentHTML('beforeend',`<button class="li ${SET.warm?'on':''}" data-act="toggle" data-k="warm"><div class="grow"><b>Einwerfen vor dem Spiel</b><small>Mit Kamera: ein paar Pfeile zur Probe, zählt für nichts</small></div><span class="chip ${SET.warm?'acc':''}">${SET.warm?'An':'Aus'}</span></button><button class="li ${SET.testspiel!==false?'on':''}" data-act="testspiel"><div class="grow"><b>Fotos für bessere Erkennung</b><small>Merkt sich am Kamera-Handy die Würfe. Korrigiere falsche Pfeile einfach im Spiel, mehr ist nicht nötig</small></div><span class="chip ${SET.testspiel!==false?'acc':''}">${SET.testspiel!==false?'An':'Aus'}</span></button>${window.CamLog?.n()?'<button class="li" data-act="camLog"><div class="grow"><b>Spiel verschicken</b><small>Gemerkte Würfe als Datei weitergeben</small></div></button>':''}`)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='einwerfen'&&Cam.lost&&!Cam.stream)Cam.revive()});

window.Einwerfen={on:()=>S&&view==='einwerfen'?API:window.Bull?.on()||window.KiTraining?.on()||null,active:()=>!!S,html:()=>{const h=html();queueMicrotask(()=>{if(S&&view==='einwerfen')mount()});return h},alts,state:()=>S};
})();
