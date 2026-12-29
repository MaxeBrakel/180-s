/* 180's Einlass: Ohne eigenes Konto geht es nicht in die App. Der erste Bildschirm ist Registrieren oder Anmelden.
   Ausgenommen ist nur das reine Kamera-Handy (?cam=), dort spielt niemand. Formulare verarbeitet js/cloud.js.
   Auf localhost (Tests ohne Server) ist der Einlass aus, außer 180.torTest ist gesetzt. */
(function(){
const lies=k=>{try{return JSON.parse(localStorage.getItem('180.'+k)||'null')}catch{return null}};
const KAMERA=/^\d{6}/.test((new URLSearchParams(location.search).get('cam')||'').replace(/\D/g,''));
const AN=true;   // Auf false stellen, dann geht es auch ohne Konto in die App
const TEST=(!AN||['localhost','127.0.0.1'].includes(location.hostname))&&!localStorage.getItem('180.torTest');
const EINLADUNG=!!new URLSearchParams(location.search).get('join');
let tab=null,busy=false,merk={};
// Link aus der Passwort-Mail abgelaufen oder schon benutzt: Der Server hängt nur einen Fehler an die Adresse. Hier merken und die Adresse aufräumen
let altLink=/[#&]error(_code)?=/.test(location.hash);
if(altLink){tab='reset';history.replaceState(history.state,'',location.pathname+location.search);
  addEventListener('load',()=>{if(!zu())toast('Der Link aus der Mail gilt nicht mehr. Dein Passwort änderst du im Profil unter Konto.',6000)})}
const ich=()=>{const a=lies('auth');return a?.user?.id||a?.currentSession?.user?.id||null};
// Angemeldet heißt: gültige Sitzung auf diesem Gerät und das Profil dazu. Geht auch ohne Netz
const drin=()=>{const id=ich();return!!id&&P.some(p=>p.self&&p.cloud===id)};
const LAUFEND=['game','summary','camera','bull','einwerfen'];
// v: gewünschte Ansicht. Wer gerade spielt, wird nicht unterbrochen, wenn die Anmeldung abläuft
const zu=v=>!TEST&&!KAMERA&&!drin()&&!(v&&LAUFEND.includes(v)&&LAUFEND.includes(view));
const letzter=()=>P.find(p=>p.self&&p.cloud);
const feld=(id,l,rest,hilfe)=>`<div class="st-f"><label for="${id}">${l}</label><input id="${id}" ${rest}>${hilfe?`<small>${hilfe}</small>`:''}</div>`;
function html(){
  if(!document.querySelector('.st'))merk={};
  tab=tab||(letzter()?'in':'up');const imp=me()&&!me().cloud?me():null,wer=lies('kontoMail')||letzter()?.name||'',einl=EINLADUNG||lies('onJoin');
  const profil=window.CL?.user&&CL.fehlt;const plan=profil&&CL.planVon?.(CL.user.email),mit=!plan||!!plan.pid;let f='';if(profil||tab==='up')setTimeout(vorbereiten,900);
  if(profil)f=`<h2>Noch ein Schritt</h2><form data-form="cprof" class="st-form">${feld('cName','Spielername',`maxlength="16" value="${esc(merk.name||(mit&&imp?.name)||'')}" autocomplete="off" required`)}
      ${imp?`<label class="st-imp"><input type="checkbox" id="cImp" data-pid="${imp.id}"${mit?' checked':''}><span>Fortschritt von ${esc(imp.name)} auf diesem Gerät übernehmen</span></label>`:''}
      <button class="btn-acc">Fertig</button></form><button class="btn-ghost" data-act="cOut">Abmelden</button>`;
  else if(tab==='reset')f=`<h2>Passwort vergessen</h2><form data-form="reset" class="st-form">${feld('rMail','E-Mail von deinem Konto',`type="email" value="${esc(merk.mail||(/@/.test(wer)?wer:''))}" autocomplete="email" required`,'Du bekommst einen Link, mit dem du ein neues Passwort festlegst.')}<button class="btn-acc">Link schicken</button></form><button class="btn-ghost" data-act="stTab" data-v="in">Zurück zum Anmelden</button>`;
  else f=`<div class="seg st-tabs"><button data-act="stTab" data-v="up" aria-pressed="${tab==='up'}">Neu hier</button><button data-act="stTab" data-v="in" aria-pressed="${tab==='in'}">Ich habe ein Konto</button></div>`+(tab==='up'
    ?`<form data-form="signup" class="st-form">${feld('uName','Spielername',`maxlength="16" value="${esc(merk.name||imp?.name||'')}" autocomplete="username" autocapitalize="words" required`)}
      ${feld('uPw','Passwort','type="password" minlength="6" autocomplete="new-password" required','Mindestens 6 Zeichen')}
      ${feld('uMail','E-Mail',`type="email" value="${esc(merk.mail||'')}" autocomplete="email" required`,'Damit meldest du dich später an. Schau kurz, ob sie stimmt.')}
      ${imp?`<label class="st-imp"><input type="checkbox" id="uImp" data-pid="${imp.id}" checked><span>Fortschritt von ${esc(imp.name)} auf diesem Gerät übernehmen</span></label>`:''}
      <button class="btn-acc">Konto erstellen</button></form>`
    :`<form data-form="login" class="st-form">${feld('lName','E-Mail',`value="${esc(merk.mail||wer)}" autocomplete="username" autocapitalize="none" required`,'Altes Konto ohne E-Mail? Dann nimm deinen Spielernamen.')}
      ${feld('lPw','Passwort','type="password" autocomplete="current-password" required')}
      <button class="btn-acc">Anmelden</button></form><button class="btn-ghost" data-act="stTab" data-v="reset">Passwort vergessen?</button>`);
  return`<div class="st"><div class="st-b" aria-hidden="true"><svg viewBox="-226 -226 452 452">${boardSvg()}</svg></div><div class="st-k">
    <h1 class="wortmarke" aria-label="180's">${wortmarke()}</h1><p>${einl?'Du wurdest zu einem Spiel eingeladen. Melde dich kurz an, dann geht es direkt in den Raum.':'Darts mit Freunden, an der eigenen Scheibe oder online. Jeder spielt mit seinem eigenen Konto.'}</p>
    ${f}<p id="aMsg" class="hot" role="alert">${altLink&&tab==='reset'?'Der Link aus der Mail gilt nicht mehr. Hol dir hier einen neuen.':''}</p></div></div>`}
// Während jemand das Formular ausfüllt, entsteht nebenher schon das Standbild für die Figurenseite danach
let vorb=false;function vorbereiten(){if(vorb||busy||document.hidden||!$('uName')&&!$('cName'))return;vorb=true;const p=me()&&!me().cloud?me():null;
  try{const q=newProfile('',p?.av||{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},p?.eq?.shirt);window.A3D?.vorrat?.(q.av,q.eq)}catch(e){console.warn('Figur',e)}}
function neu(){if(busy||view!=='onboard'||!zu())return;if(window.CL?.user&&CL.fehlt&&!$('cName'))go('onboard')}
// Neues Konto: gleich danach die Figur einstellen, der Name steht schon fest
function figur(p){tab=null;EDIT={id:p.id,name:p.name,av:{...p.av},shirt:p.eq.shirt};closeModal();go('onboard');const n=$('eName');if(n)n.readOnly=true}
window.Start={zu,drin,html,neu,figur,haelt:()=>view==='onboard'&&!!EDIT?.id,arbeit:b=>{busy=b},laeuft:()=>busy,
  einbau(){ACT.stTab=el=>{
    // Schon Getipptes mitnehmen, wer nur den falschen Reiter erwischt hat, fängt nicht von vorn an. Vorausgefülltes vom letzten Konto gehört nicht dazu
    for(const id of['uMail','rMail','lName']){const e=$(id);if(e&&e.value!==e.defaultValue)merk.mail=/@/.test(e.value)?e.value.trim():''}
    if($('uName'))merk.name=$('uName').value.trim();
    altLink=false;tab=el.dataset.v;go('onboard')}}};
})();
