/* 180's – Kamera-Ampel: Läuft die Kamera? Oben steht es immer als farbiges Schild, grün, gelb oder rot.
   Fällt sie im Spiel aus, kommt ein Balken mit Grund und nächstem Schritt, dazu ein Ton, denn der Spieler steht zwei Meter weg.
   Gilt für die eigene Kamera und für das gekoppelte Kamera-Handy (js/camlink.js). Das Kamera-Handy selbst zeigt nichts davon. */
(()=>{
if(window.CamLink?.dev)return;
const STUMM=9000;   // So lange darf das Kamera-Handy schweigen, es meldet sich sonst alle 3 Sekunden
const M=()=>window.CamLink?.main;
// warte: erst nach so vielen ms melden. Eine Hand vor der Scheibe ist normal, ein Ausfall nicht
// Warum, steht schon auf dem Schild (js/kamzeichen.js). t und u sagen nur, was zu tun ist
const z=(f,kurz,t,u,warte=0,akt)=>({f,kurz,t,u,warte,akt});
function lage(){
  const m=M(),spiel=G&&view==='game'&&G.over===null,dran=spiel?human():['einwerfen','bull','kitraining'].includes(view);   // Sonst schaut die Kamera nicht hin, und ihr letzter Zustand bliebe stehen
  if(m?.room&&!Cam.stream){
    if(m.tab)return z('gelb','anderer Tab','180\'s ist in einem anderen Tab offen','Dort zählt die Kamera gerade.',1500,['clHol','Hier weiter']);
    if(m.conn!=='on')return z('rot','kein Netz','Prüfe das Internet an diesem Handy','Deine Pfeile kannst du solange antippen.',4000);
    if(!m.peer)return z('rot','getrennt','Schau nach dem Kamera-Handy','Ist die App dort offen und der Bildschirm an?',m.ruf?2500:9000,['clPair','Verbinden']);
    if(Date.now()-Math.max(m.stT||0,m.auf||0)>STUMM)return z('rot','antwortet nicht','Schau nach dem Kamera-Handy','Ist die App dort offen und der Bildschirm an?',0,['clPair','Ansehen']);
    const s=m.st;if(!s)return z('gelb','verbindet','','',1e9);
    if(s.lost)return z('rot','ausgefallen','Starte die Kamera neu','Deine Pfeile werden gerade nicht gezählt.',500,['clCmd','Neu starten','restart']);
    if(!s.armed)return z('gelb','einrichten','Tippe am Kamera-Handy auf Einrichtung','Übernimm dort die leere Scheibe.',4000);
    if(s.steht)return z('rot','Bild steht','Starte die Kamera neu','Deine Pfeile werden gerade nicht gezählt.',0,['clCmd','Neu starten','restart']);
    const a=s.akku?z('gelb','Akku '+s.akku+' %',`Kamera-Handy hat noch ${s.akku} Prozent Akku`,'Steck es am besten ans Ladekabel.',0):null;
    return sicht(s.w,dran,['clCmd','Scheibe neu übernehmen','rearm'],a,li())}
  if(Cam.lost)return z('rot','ausgefallen','Starte die Kamera neu','Deine Pfeile werden gerade nicht gezählt.',500,['camRestart','Neu starten']);
  if(Cam.on)return sicht(Cam.st,dran,['camera','Zur Kamera'],null,li());
  if(Cam.stream)return z('gelb','einrichten','','',1e9);
  return null}
// Licht von der eigenen Kamera oder vom Kamera-Handy: [Stufe, Pegel], null: noch nicht sicher. Ein Kamera-Handy mit älterer Fassung schickt nur dunkel
function li(){const m=M();if(!(m?.room&&!Cam.stream))return Cam.licht();const s=m.st;return s?.licht||(s?.dunkel==null?null:[s.dunkel?2:0,s.dunkel?.2:1])}
const DUNKEL=l=>({...(l[0]>1?z('gelb','zu dunkel','Zu dunkel für die Kamera','Mach mehr Licht an, am besten eine Lampe schräg von vorn.',0,['lichtHilfe','So geht’s'])
  :z('gelb','etwas dunkel','Etwas dunkel','Eine Lampe auf die Scheibe hilft, vor allem bei dunklen Pfeilen.',0,['lichtHilfe','So geht’s'])),pegel:l[1]});
// Wenig Licht rauscht, das Bild sieht dann schnell unruhig aus. Erst nur der Hinweis zum Licht. Hält es an, zählt die Kamera nichts, und das muss dastehen
let mvS=0;const UNRUHIG=9000;
function sicht(w,dran,akt,akku,l){const dunkel=l?.[0]>0;mvS=dran&&w==='move'?mvS||Date.now():0;
  if(w==='shift')return z('gelb','verrutscht','Stell das Handy fest hin','Richte dann die Scheibe neu aus.',2500,M()?.room?undefined:akt);
  if(!dran)return akku||z('gruen','bereit');
  if(w==='blocked')return z('gelb','verdeckt','Geh kurz aus dem Bild','Dann zählt die Kamera weiter.',6000);
  if(w==='init')return z('gelb','sucht die Scheibe','Lass die Scheibe kurz frei','Es darf kein Pfeil mehr stecken.',9000,akt);
  if(w==='move'&&dunkel&&Date.now()-mvS<UNRUHIG)return DUNKEL(l);
  if(w==='move')return{...z('gelb','unruhig',...(dunkel?['Mach mehr Licht an','Und stell das Handy fest hin. Gerade zählt die Kamera nicht.']:['Stell das Handy fest hin','Solange es wackelt, zählt die Kamera nicht.']),UNRUHIG,dunkel?['lichtHilfe','So geht’s']:undefined),ab:mvS,dunkel};
  if(w==='pull'||w==='voll')return z('gelb','Pfeile ziehen');
  return akku||(dunkel?DUNKEL(l):z('gruen','läuft'))}
let seit=0,war='',an='',gemeldet=false,zu='',zuZ='';
// Wie lange ist es schon so?
const dauer=l=>Date.now()-(l.ab||seit);
// Licht: Der Hinweis kommt einmal je dunkler Phase und geht nach ZEIGE von selbst, das Schild bleibt gelb. Wird es hell, sagt die Kamera das einmal.
// Neu warnen darf sie erst, wenn es eine Weile hell war. zuD: für diese Phase erledigt, danke: der helle Bescheid steht gerade
const DK=k=>/^gelb(zu|etwas) dunkel$/.test(k),ZEIGE=15000,RUHE=20000;let zuD=false,anD=0,hellT=0,gewarnt=false,danke=0;
function takt(){
  if(view==='game')ort();
  const l=lage(),k=l?l.f+l.kurz:'';if(k!==war){war=k;seit=Date.now()}
  schild(l);
  // Alle Pfeile geworfen und jemand steht davor: Er zieht gerade, der Balken wartet etwas länger
  // Gelb weggetippt heißt nicht, dass Rot auch wegbleiben soll
  const spiel=G&&view==='game'&&G.over===null,zieht=spiel&&KamZ.davor(KamZ.art(l))&&judge().done,zeig=spiel&&l&&l.t&&dauer(l)>=(zieht?Math.max(KamZ.ZIEHEN,l.warte):l.warte)&&(zu!==k||zuZ!=='hilfe'&&zustand(l)==='hilfe')&&!(zuD&&DK(k));
  if(l?.f==='gruen')zu='';
  // Beim Zug des Gegners ist die Ampel grün, dunkel ist es trotzdem noch. Weggetippt gilt deshalb, bis es wieder hell war
  const L=li();if(L&&!L[0]){hellT=hellT||Date.now();if(Date.now()-hellT>=RUHE)zuD=false;if(gewarnt){gewarnt=false;if(spiel&&!(zeig&&l.f==='rot'))return reicht()}}else if(L)hellT=0;
  if(danke){if(Date.now()<danke&&spiel&&!zeig&&!L?.[0])return;danke=0;if(!zeig)document.getElementById('camAlarm')?.remove()}
  if(zeig){if(an!==k||document.getElementById('camAlarm')?.dataset.z!==zustand(l)){if(DK(k)&&!DK(an)){anD=Date.now();gewarnt=true}an=k;balken(l)}
    if(DK(k)){Licht.pegel(document.getElementById('camAlarm'),l.pegel);if(Date.now()-anD>=ZEIGE)ACT.camZu()}if(l.f==='rot'&&!gemeldet){gemeldet=true;if($('miniG'))closeModal();   /* sonst läge die Warnung hinter dem großen Bild */sfx('camweg')}}
  else if(an){an='';const e=document.getElementById('camAlarm');
    // Kurz bestätigen, dass es wieder geht, danach verschwindet der Balken
    if(gemeldet&&spiel&&(l?.f==='gruen'||l?.f==='gelb'&&!l.t)){e.className='gut';e.innerHTML='<div><b>Kamera läuft wieder</b><span>Du kannst weiterwerfen.</span></div>';sfx('camda');setTimeout(()=>{if(!an)e.remove()},2600)}else e?.remove();
    gemeldet=false}
  if(!spiel)gemeldet=false}
// Der Balken bekommt einen eigenen Platz in der Spielansicht, er liegt nie über Knöpfen oder Restzahlen.
// Tablet quer: über der Scheibe oder dem Zahlenfeld. Sonst unter der Kopfzeile, auf niedrigen Bildschirmen statt der Hinweiszeile (css/farbe.css)
const quer=matchMedia('(min-width:700px) and (min-height:560px) and (orientation:landscape)');
function platz(e){const r=$('pRight'),k=document.querySelector('#play .pbar');if(quer.matches&&r){if(r.firstElementChild!==e)r.prepend(e)}else if(k){if(k.nextElementSibling!==e)k.after(e)}else if(!e.isConnected)document.body.append(e)}
quer.addEventListener('change',()=>{const e=document.getElementById('camAlarm');if(e)platz(e)});
const rat=(l,z)=>z==='achtung'&&!l.dunkel&&KamZ.davor(KamZ.art(l))?{...l,t:'Steht jemand davor?',u:'Sonst schau nach, ob das Handy noch richtig steht.',akt:null}:l;
function balken(l){const z=zustand(l);l=rat(l,z);
  // Wo das Schild nur als Zeichen Platz hat (flache Handys), nennt der Balken den Grund selbst
  if((z==='hilfe'||z==='achtung')&&!$('camPill')?.getClientRects().length)l={...l,u:l.t+(/[?]$/.test(l.t)?' ':'. ')+l.u,t:KamZ.wort(z,KamZ.nenne(z,KamZ.art(l),steckt()))};
 let e=document.getElementById('camAlarm');if(!e){e=document.createElement('div');e.id='camAlarm';e.setAttribute('role','alert')}platz(e);
  e.dataset.z=z;e.className=z==='hilfe'?'rot':l.f;e.innerHTML=`<div><b>${esc(l.t)}</b><span>${esc(l.u)}</span>${l.pegel!=null?Licht.anzeige(l.pegel):''}</div>${l.akt?`<button data-act="${l.akt[0]}"${l.akt[2]?` data-c="${l.akt[2]}"`:''}>${esc(l.akt[1])}</button>`:''}<button class="x" data-act="camZu" aria-label="Hinweis schließen">${window.ICON?.('close',20)||'×'}</button>`}
// Die Lampe ist an: sofort sichtbar, mit vollem Balken. Danach passt das alte Leerbild oft nicht mehr, deshalb der Knopf
function reicht(){an='';danke=Date.now()+8000;zuD=true;balken({f:'gut',t:'Jetzt reicht das Licht',u:'Zieh die Pfeile und lass die leere Scheibe neu lernen.',pegel:1,akt:['lichtNeu','Neu lernen']})}
ACT.lichtNeu=()=>{danke=0;document.getElementById('camAlarm')?.remove();const m=M();if(m?.room&&!Cam.stream)return ACT.clCmd({dataset:{c:'rearm'}});if(!Cam.on)return;Cam.rearm();toast('Zieh alle Pfeile und lass die Scheibe kurz frei.')};
// Kamerabild im Spiel hochkant: so groß, wie es neben der runden Scheibe Platz hat, ohne ihren Zahlenring zu berühren.
// Passt nicht einmal ein Tippfeld von 44 Punkten oder ist das Zahlenfeld offen, bleibt ein Kameraknopf in der Kopfzeile
const hoch=matchMedia('(orientation:portrait)');
function ort(){const m=$('camMini'),r=$('pRight'),b=$('board');if(!m||!r||!b||m.hidden)return;let mw=0,mh=0;
  if(hoch.matches){const q=r.getBoundingClientRect(),k=b.getBoundingClientRect(),R=k.width/2+3,cx=k.left+k.width/2,cy=k.top+k.height/2,a=work.height/work.width||.75,un=Math.min(q.bottom,document.querySelector('#play .ctl').getBoundingClientRect().top-2);   // un: nie unter den Knöpfen
    m.style.setProperty('--mu',Math.max(0,q.bottom-un)+'px');
    if(k.width)for(let w=Math.min(240,q.width*.34);w>=40&&!mw;w-=2){const W=Math.max(44,Math.round(w)),H=Math.max(44,Math.round(w*a)),x=Math.max(0,q.right-W-cx),y=Math.max(0,un-H-cy);if(H<=un-q.top&&Math.hypot(x,y)>=R){mw=W;mh=H}}
    if(!mw){const v=$('vBtn');if(m.nextElementSibling!==v)v.before(m);v.parentNode.classList.add('mitcam');return}
    m.style.setProperty('--mw',mw+'px');m.style.setProperty('--mh',mh+'px')}
  if(m.parentNode!==r){m.parentNode.classList.remove('mitcam');r.append(m)}}
ACT.camGross=()=>{openModal('<h2>Kamerabild</h2><button class="cam-g" data-act="closeM" aria-label="Kamerabild schließen"><canvas id="miniG"></canvas></button>');drawMini()};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);if(view==='game'&&$('camMini')&&!$('camMini').hidden){ort();requestAnimationFrame(ort)}return r};
addEventListener('resize',()=>requestAnimationFrame(ort));
// Stecken Pfeile? Gezählte dieser Aufnahme, sonst was die Kamera noch in der Scheibe weiß
const steckt=()=>{const m=M();return!!(G&&view==='game'&&human()&&G.turn?.length||(m?.room&&!Cam.stream?m.st?.sk??m.st?.darts?.length:Cam.w?.darts))};
const zustand=l=>KamZ.spiel(l,l&&l.f+l.kurz===war?dauer(l):0,li()?.[0],steckt());
function schild(l){const b=$('camPill');if(!b)return;const z=zustand(l),g=KamZ.nenne(z,KamZ.art(l),steckt());KamZ.merk(z,g);b.dataset.f=z?KamZ.Z[z].f:'';if(!z){delete b.dataset.z;$('kamKl')?.remove();return}
  b.hidden=false;const t=KamZ.wort(z,g);if(b.dataset.z!==z||b.textContent!==t||!b.querySelector('i')){b.dataset.z=z;b.innerHTML=KamZ.text(z,g)}
  // Wo die obere Leiste im Spiel keinen Platz hat (flache Handys), steht das Zeichen in der Knopfreihe
  const v=view==='game'&&$('vBtn');if(!v)return;let k=$('kamKl');if(!k){k=document.createElement('button');k.id='kamKl';k.className='btn-sm';k.dataset.act='camera';v.before(k)}
  if(k.dataset.z!==z||k.getAttribute('aria-label')!==t){k.dataset.z=z;k.innerHTML=KamZ.Z[z].i;k.setAttribute('aria-label',t)}}
const _pill=drawPill;drawPill=function(){_pill.apply(this,arguments);schild(lage())};
const _go=go;go=function(){const r=_go.apply(this,arguments);if(view!=='game'){document.getElementById('camAlarm')?.remove();an='';danke=0}return r};
ACT.camZu=()=>{if(DK(an))zuD=true;else{zu=an;zuZ=document.getElementById('camAlarm')?.dataset.z||''}an='';danke=0;document.getElementById('camAlarm')?.remove()};
// Nach dem Aufwecken dieses Handys erst einmal auf das nächste Lebenszeichen warten
document.addEventListener('visibilitychange',()=>{const m=M();if(!document.hidden&&m)m.auf=Date.now()});
setInterval(takt,400);
window.CamLicht={lage,rat:()=>{const l=lage();return l&&{...rat(l,zustand(l)),z:zustand(l)}},takt,platz};
})();
