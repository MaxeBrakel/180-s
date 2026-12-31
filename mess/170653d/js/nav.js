/* ---------- Navigation: Browser-Zurück, Android-Zurück-Taste und iPhone-Wischgeste ----------
   Jede Ansicht ist ein Eintrag im Verlauf des Browsers (ohne die Adresse zu ändern).
   Aufbau des Verlaufs:  [0] Schutz-Eintrag  [1] Startseite  [2] Tab  [3+] Unterseiten
   Tabs ersetzen sich gegenseitig, Unterseiten (Spiel, Kamera, Ergebnis, Turnier, Online) stapeln.
   Zurück schließt zuerst einen offenen Dialog, verlässt ein laufendes Spiel nie still und führt
   nach Spielende nicht zurück in das beendete Spiel. Der Schutz-Eintrag unter der Startseite fängt
   ein Zurück ab, solange ein Spiel läuft („Nochmal Zurück zum Verlassen“).
   Dieser Teil ändert nur den Verlauf. Der Knopf „Rückgängig“ im Spiel ist etwas anderes und nimmt Würfe zurück. */
(()=>{
const KEY='180.nav',isTab=v=>TABS.some(t=>t[0]===v),SUB_REPL=[['game','summary'],['summary','game'],['game','game'],['einwerfen','game'],['summary','einwerfen'],['bull','game'],['einwerfen','bull'],['bull','online']];
const N={ready:false,I:1,S:[],skip:0,skipT:0,silent:0,depth:0,prev:false};
const st=(i,v)=>({nav:1,i,v});
const persist=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({S:N.S.slice(0,N.I+1),I:N.I,prev:N.prev}))}catch{}};
// history.go() wirkt erst später. Alles, was bis dahin am Verlauf passieren soll, wartet in N.q, sonst landet Zurück in der falschen Ansicht
N.q=[];
const op=f=>{if(N.skip)N.q.push(f);else f()};
const settle=()=>{N.skip=0;clearTimeout(N.skipT);while(N.q.length&&!N.skip)N.q.shift()()};
const hPush=(i,v)=>op(()=>history.pushState(st(i,v),'')),hRepl=(i,v)=>op(()=>history.replaceState(st(i,v),''));
const push=v=>{N.I++;N.S.length=N.I;N.S[N.I]=v;hPush(N.I,v);persist()};
const repl=v=>{N.S[N.I]=v;N.S.length=N.I+1;hRepl(N.I,v);persist()};
// still zu einem tieferen Eintrag springen; die dadurch ausgelöste popstate-Meldung wird übergangen
function backTo(j,v){if(j>=N.I)return;const n=j-N.I;N.I=j;N.S.length=j+1;N.S[j]=v;
  op(()=>{N.skip=1;N.skipT=setTimeout(settle,900);history.go(n)});hRepl(j,v);persist()}
const running=()=>!!(G&&G.over===null);
const dialogOpen=()=>!!window.Werkstatt?.offen()||!$('modal').hidden||!!document.querySelector('#pcStage:not(.out)');
function closeDialogs(){if(window.Werkstatt?.offen()){if(!$('modal').hidden)closeModal();else Werkstatt.zu();return}if(document.getElementById('pcStage'))window.PlayerCard?.close?.();if(!$('modal').hidden)closeModal()}

/* Nach jedem go(): Verlauf passend fortschreiben */
function record(){
  const nv=view;
  if(N.silent){N.S[N.I]=nv;hRepl(N.I,nv);persist();return}
  if(N.I<1){N.I=1;N.S[1]='home';N.S.length=2;hPush(1,'home');persist()}  // war auf dem Schutz-Eintrag stehen geblieben: Startseite wieder darüberlegen
  const cur=N.S[N.I];
  if(nv===cur)return repl(nv);
  if(isTab(nv)){const t=nv==='home'?1:2;
    if(N.I>t)backTo(t,nv);else if(N.I===t)repl(nv);else push(nv);
    if(N.I===t&&N.S[t]!==nv)repl(nv);return}
  if(nv==='onboard'||cur==='onboard'||SUB_REPL.some(([a,b])=>cur===a&&nv===b))return repl(nv);
  // zu einer Unterseite, die schon tiefer im Verlauf liegt (Kamera zurück ins Spiel, Ergebnis zurück zum Turnier)
  for(let j=N.I-1;j>=2;j--){if(N.S[j]===nv){backTo(j,nv);return}if(isTab(N.S[j]))break}
  push(nv)}

const _go=go;
go=function(){N.depth++;let r;try{r=_go.apply(this,arguments)}finally{N.depth--}
  if(N.ready&&!N.depth){try{record()}catch(e){console.warn('Navigation',e)}wakeSync()}
  return r};

/* Welche Ansicht darf ein Verlaufseintrag wirklich zeigen? */
function allowed(v){
  if(!P.length)return'onboard';
  if(v==='game')return running()?'game':G?'summary':'home';
  if(v==='summary')return G&&G.over!==null?'summary':'home';
  if(v==='tour')return T?'tour':'home';
  if(v==='onboard')return'home';
  if(v==='einwerfen')return window.Einwerfen?.active()?'einwerfen':'home';
  if(v==='bull')return window.Bull?.aktiv()?'bull':'home';
  if(v==='abend')return window.Abend?.da()?'abend':'home';
  return v||'home'}
function show(v,i){N.silent++;try{N.I=i;N.S.length=Math.max(N.S.length,i+1);
  if(v==='camera'){const below=N.S[i-1];camFrom=below&&below!=='camera'?below:'home'}
  go(v);window.Bedienung?.stelle(v)}finally{N.silent--}}

let exitHintT=0;
addEventListener('popstate',e=>{
  const s=e.state;
  if(N.skip){settle();return}
  if(!s||!s.nav)return;  // fremder Eintrag, nichts tun
  const back=s.i<N.I,here=N.S[N.I]||view;
  // 1. Offener Dialog: nur den Dialog schließen, Ansicht bleibt
  if(back&&dialogOpen()){closeDialogs();history.pushState(st(N.I,here),'');return}
  if(back&&window.Blatt?.offen()){Blatt.zu();history.pushState(st(N.I,here),'');return}
  // 2. Laufendes Spiel: nie still verlassen, sondern Pausenmenü
  if(back&&view==='game'&&running()){history.pushState(st(N.I,here),'');pauseMenu();return}
  // 3. Spiel gerade beendet: zum Ergebnis, nicht ins beendete Spiel und nicht daran vorbei
  if(back&&view==='game'&&G&&G.over!==null){history.pushState(st(N.I,here),'');go('summary');return}
  // 4. Schutz-Eintrag unter der Startseite
  if(s.guard){N.I=0;persist();
    if(running()){try{saveG()}catch{}toast('Ein Spiel läuft noch. Nochmal Zurück zum Verlassen, dein Spiel bleibt gespeichert.',4000);return}
    if(N.prev){history.back();return}
    if(Date.now()-exitHintT>4000){exitHintT=Date.now();toast('Nochmal Zurück zum Verlassen.',2500)}
    return}
  // 5. Kamera per Zurück verlassen: wie der Knopf in der Kamera-Ansicht
  if(back&&view==='camera'&&ACT.camBack){N.silent++;try{N.I=s.i;ACT.camBack();window.Bedienung?.stelle(view)}finally{N.silent--}return}
  // 6. Sonst: die Ansicht des Eintrags zeigen (geprüft)
  const v=allowed(s.v);show(v,s.i);if(view!==s.v)history.replaceState(st(N.I,view),'')});

function pauseMenu(){
  if(!ACT.quitGame)return;ACT.quitGame();
  if(G&&!G.online){const h=document.querySelector('#modal h2'),p=document.querySelector('#modal h2+p,#modal .fa-fest+p');
    if(h)h.textContent='Spiel unterbrechen?';if(p)p.textContent='Du kannst später weiterspielen. Dein Spielstand bleibt gespeichert.'}}

/* Start: vorhandenen Verlauf übernehmen (Neuladen) oder Grundgerüst anlegen */
function init(){
  const s=history.state;let saved=null;try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch{}
  if(s&&s.nav){N.prev=!!saved?.prev;N.S=Array.isArray(saved?.S)?saved.S.slice():[];N.I=s.i|0;
    if(s.guard){N.I=0;N.S[0]='';N.ready=true;persist();return}
    N.ready=true;const v=allowed(s.v);
    if(v!==view)show(v,N.I);else{N.S[N.I]=view;persist()}
    if(view!==s.v)history.replaceState(st(N.I,view),'');
    return}
  N.prev=history.length>1;
  history.replaceState({nav:1,i:0,guard:1},'');N.S=['',view];N.I=1;history.pushState(st(1,view),'');N.ready=true;persist()}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',init);else init();

/* ---------- Kein Datenverlust beim Verlassen ---------- */
// Spielstand wird ohnehin nach jedem Pfeil gespeichert. Beim Verlassen nur nachsichern, wenn sich seitdem
// im Speicher etwas geändert hat; so überschreibt ein Tab im Hintergrund keine neueren Stände.
const last={game:null,tour:null},_set=store.set;
store.set=function(k,v){if(k in last)try{last[k]=JSON.stringify(v??null)}catch{}return _set.apply(this,arguments)};
try{last.game=JSON.stringify(G??null);last.tour=JSON.stringify(T??null)}catch{}
const flush=()=>{try{if(JSON.stringify(G??null)!==last.game||JSON.stringify(T??null)!==last.tour)saveG()}catch{}};
addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else wakeSync()});

/* ---------- Bildschirm bleibt im Spiel an (auch ohne Kamera) ---------- */
let lock=null,want=false;
async function wakeSync(){want=(view==='game'&&running()||view==='einwerfen'||view==='bull'||!!window.KiTraining?.laeuft())&&!document.hidden;
  try{if(want&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener?.('release',()=>{lock=null});if(!want){lock.release();lock=null}}
    else if(!want&&lock){const l=lock;lock=null;await l.release()}}catch{lock=null}}

/* ---------- Kleine Browser-Fallen ---------- */
// Langes Drücken auf Scheibe, Kamerabild und Bildern: kein Kontextmenü (Speichern, Teilen), Eingabefelder bleiben normal
document.addEventListener('contextmenu',e=>{const t=e.target;if(t.closest?.('input,textarea,[contenteditable]'))return;if(t.closest?.('#board,#play,svg,canvas,video,img,button,.pc-stage'))e.preventDefault()});
// Pull-to-refresh nur im Spiel und in der Kamera abschalten (Seitenklasse am Wurzelelement, weil dort gescrollt wird)
new MutationObserver(()=>document.documentElement.classList.toggle('nav-playing',document.body.classList.contains('playing'))).observe(document.body,{attributes:true,attributeFilter:['class']});
document.documentElement.classList.toggle('nav-playing',document.body.classList.contains('playing'));

/* ---------- Hinweis in den Einstellungen: als App installieren ---------- */
let installEv=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e});
addEventListener('appinstalled',()=>{installEv=null});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const ios=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installModal(){
  const io=ios();
  openModal(`<h2>Als App auf den Startbildschirm</h2><p class="soft" style="margin:6px 0 14px">Dann startet 180's im Vollbild ohne Browserleiste. Mehr Platz für Scheibe und Punkte, und kein versehentliches Wischen aus der App.</p>
  ${installEv?'<button class="btn-acc" data-act="navInstall" style="width:100%;margin-bottom:14px">Jetzt installieren</button>':''}
  <div class="nav-how">
    <section${io?' class="on"':''}><b>iPhone und iPad</b><ol><li>Die App in Safari öffnen.</li><li>Unten auf das Teilen-Symbol tippen, das Quadrat mit dem Pfeil nach oben.</li><li>„Zum Home-Bildschirm“ wählen und mit „Hinzufügen“ bestätigen.</li></ol></section>
    <section${io?'':' class="on"'}><b>Android</b><ol><li>Die App in Chrome öffnen.</li><li>Oben rechts auf die drei Punkte tippen.</li><li>„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.</li></ol></section>
  </div>
  <h3 style="margin-top:18px">Zurück und Rückgängig</h3>
  <p class="soft" style="margin:6px 0 14px">Zurück im Browser, die Zurück-Taste und die Wischgeste vom Rand bringen dich eine Seite zurück und schließen offene Fenster. Im Spiel öffnet Zurück das Pausenmenü, kein Wurf geht verloren. Einen falsch eingetragenen Pfeil nimmst du mit „Rückgängig“ zurück.</p>
  <button class="mo-zur" data-act="settings">Zurück zu den Einstellungen</button>`)}
const _setM=settingsModal;
settingsModal=function(){_setM.apply(this,arguments);if(standalone())return;const l=document.querySelector('#modal .list');if(!l)return;
  l.insertAdjacentHTML('beforeend',`<button class="li" data-act="navHow"><div class="grow"><b>Als App auf den Startbildschirm</b><small>Vollbild ohne Browserleiste. So geht es auf iPhone und Android</small></div></button>`)};
Object.assign(ACT,{navHow:()=>installModal(),
  navInstall:async()=>{const e=installEv;if(!e)return;installEv=null;try{await e.prompt();const r=await e.userChoice;if(r?.outcome==='accepted'){closeModal();toast('180\'s ist installiert. Starte die App ab jetzt vom Startbildschirm.')}}catch{}}});

window.Nav={state:()=>({I:N.I,S:N.S.slice(),ready:N.ready,prev:N.prev}),back:()=>history.back()};
})();
