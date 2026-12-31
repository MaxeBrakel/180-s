/* 180's – Sammelbox: Wer es einschaltet, spendet seine Kamera-Aufnahmen für das KI-Training.
   Nach jeder Aufnahme wartet die App kurz auf Korrekturen, schneidet die Bilder klein und legt sie im geschützten Speicher ab (supabase/sammelbox.sql).
   Ohne Netz bleibt alles auf dem Gerät und geht später raus. Namen gehen nicht mit. Mit zweitem Handy lädt das Kamera-Handy hoch, das Spielgerät gibt ihm die Spendernummer weiter. */
(()=>{
// Fassung des Textes „Was genau?“. Was mit einer neuen Fassung dazukommt, geht nur bei denen mit, die mit diesem Text eingeschaltet haben. Alle anderen spenden weiter wie bisher
const WORT=3;
const WARTE=90000,UU=/^[0-9a-f-]{36}$/;
let A=store.get('sammel',null),Q=store.get('sammelQ',{}),busy=false,naechst=0,pause=0;if(!A||!UU.test(A.token||''))A=null;
// gast: Nummer kommt vom Spielgerät. Gilt nur, solange dieses Gerät dessen Kamera ist. Umgekehrt ruht die eigene Spende, solange man für andere filmt
const dev=()=>!!window.CamLink?.dev,S={get on(){return!!A?.an&&!!A.gast===dev()},voll:false};
const sich=()=>{store.set('sammel',A);store.set('sammelQ',Q);balken()},offen=()=>Object.keys(Q).length;
const rpc=async(f,a)=>{const sb=window.__sb;if(!sb)throw Error('kein Netz');const{data,error}=await sb.rpc(f,a);if(error)throw Error(error.message);return data};
const lade=u=>new Promise((r,n)=>{const i=new Image;i.onload=()=>r(i);i.onerror=n;i.src=u});
async function schnitt(url,x,y,w,h,g){const i=await lade(url),k=document.createElement('canvas');k.width=w;k.height=h;k.getContext('2d').drawImage(i,-x,-y);return k.toDataURL('image/jpeg',g)}

/* Eine Aufnahme zum Verschicken: Pfeile als Ausschnitt. Die leere Scheibe geht nur ganz mit, wenn die Kamera neu steht oder eine halbe Stunde um ist, sonst der Teil um die Pfeile */
async function packe(id){
  let a=await CamLog.hole(id).catch(()=>null);if(!a||!a.leer||!a.d?.length)return null;
  // Nur Bilder ohne gelesenen oder vermissten Pfeil (Hand, Licht, Leerlauf) helfen beim Lernen nicht
  if(!a.fehlt?.length&&!a.d.some(q=>q.k!=='bild'&&!q.zurueck)&&!A.zu?.includes(id))return null;   // schon verschickt und dann zurückgenommen: nochmal ohne Feld schicken
  const schlecht=a.d.some(q=>q.true!=null||q.summe!=null)||!!a.fehlt?.length;if(a.d.some(q=>!q.bx))a=await CamLog.schlank(a);
  // Von Hand eingetragen und kaum zu sehen: Das ganze Bild wird unten stark gepackt, deshalb der Bereich um das Feld extra in guter Qualität, mit dem Bild davor zum Vergleich
  {const g=[];let vor=a.leer,ganzV=true;for(const q of a.d){const b=q.k==='hand'&&q.sicht!=='gut'&&CamLog.feldBox(a,q.true),voll=!q.bx||q.bx[0]===0&&q.bx[1]===0&&q.bx[2]===a.box[2]-a.box[0]&&q.bx[3]===a.box[3]-a.box[1];
      if(b&&voll&&g.length<3){for(const k of[.9,.8,.65]){q.nah=await schnitt(q.b,...b,k);if(q.nah.length<14e4)break}if(ganzV){for(const k of[.9,.8,.65]){q.nleer=await schnitt(vor,...b,k);if(q.nleer.length<14e4)break}}q.nbx=b;g.push(q)}
      ganzV=voll;vor=q.b}}
  // Es zählt die Zustimmung, unter der die Aufnahme in die Reihe kam
  const wort=(Q[id]||A).wort||0;for(const q of a.d){if(wort<2){delete q.ki;delete q.rand}if(wort<3||q.true!=null)delete q.ja}
  const W=a.box[2]-a.box[0],H=a.box[3]-a.box[1],lage=JSON.stringify([a.box,a.pts.map(p=>p.map(v=>Math.round(v/6)))]),b=A.basis,ganz=!b||b.id===id||b.lage!==lage||a.t-b.t>18e5||b.t>a.t||a.d.some(q=>!q.bx);
  if(!ganz){const B=a.d.map(q=>q.bx),x=Math.max(0,Math.min(...B.map(q=>q[0]))-32),y=Math.max(0,Math.min(...B.map(q=>q[1]))-32),w=Math.min(W,Math.max(...B.map(q=>q[0]+q[2]))+32)-x,h=Math.min(H,Math.max(...B.map(q=>q[1]+q[3]))+32)-y;
    a.leer=await schnitt(a.leer,x,y,w,h,.85);a.lbx=[x,y,w,h];a.basis=b.id}
  // Nie über die Grenze des Servers: zu große Aufnahmen stufenweise stärker packen statt sie zu verlieren
  const dicht=async(u,g)=>{const i=await lade(u);return schnitt(u,0,0,i.width,i.height,g)};
  for(const g of[.72,.55,.4,.25]){if(JSON.stringify(a).length<(ganz?9e5:45e4))break;a.leer=await dicht(a.leer,g);for(const q of a.d)q.b=await dicht(q.b,g)}
  // Was am Ende auf dem Zettel stand: deckt Fehler auf, die keiner korrigiert hat. Beim KI trainieren (ueb) gibt es keinen, der vom Spiel davor gehört nicht dazu
  const soll=a.ueb?[]:store.get('camSoll',[]).filter(e=>Math.abs(e.t-a.t)<18e4).slice(0,5);
  return{d:{...a,schlecht,soll,build:BUILD,dev:window.CamLink?.dev?1:0},basis:ganz?{id,t:a.t,lage}:null}}

// Läuft gerade ein Spiel vor dieser Kamera? Dann gehen nur leichte Aufnahmen raus, korrigierte brauchen Rechenzeit und warten bis danach
const spielt=()=>!!Cam.stream&&(dev()?(CamLink.devState?.gate||'idle')!=='idle':view==='game'||!!window.KiTraining?.laeuft());
const reif=sp=>{const schwer=sp?new Set(CamLog.liste().filter(x=>x.bad).map(x=>String(x.id))):null;return Object.keys(Q).filter(k=>Date.now()-Q[k].t>WARTE&&!schwer?.has(k)).sort((a,b)=>Q[a].t-Q[b].t)[0]};
async function takt(){
  if(busy||!A||!navigator.onLine||Date.now()<Math.max(naechst,pause))return;
  const sp=spielt(),id=reif(sp);if(!id)return;
  busy=id;const stand=Q[id].t,nr=Q[id].k;naechst=Date.now()+(sp?12000:700);
  try{const p=await packe(id),r=p?await rpc('sammel_ein',{p_token:nr,p_key:String(id),p_d:p.d}):'leer';
    S.voll=r==='voll'||r==='morgen';if(!A)return;
    // Unter der vorigen Nummer nimmt der Server nichts mehr an: nur diese Aufnahme wartet, die übrigen gehen weiter
    if(r==='morgen'&&nr!==A?.token){S.voll=false;if(Q[id])Q[id].t=Date.now()+36e5}
    else if(r==='aus'){if(A.token===nr)A.an=false;raus(nr)}
    else if(S.voll)pause=Date.now()+36e5;
    else{if(r==='ok'){A.n=(A.n||0)+(A.zu?.includes(id)?0:1);A.zu=[...(A.zu||[]).filter(x=>x!==id),id].slice(-300);if(p.basis)A.basis=p.basis}
      if(Q[id]?.t===stand)delete Q[id]}   // zwischendurch korrigiert: bleibt in der Reihe und wird ersetzt
    sich()}
  catch(e){pause=Date.now()+60000}finally{busy=false}}
/* Einmal je Konto gibt es eine neue Spendernummer (sammel_neu). Wartende Bilder gehen unter ihr weiter. Klappt es nicht, bleibt es bei der bisherigen, und die App fragt später wieder */
let neuT=0;
async function nummer(){if(!A||A.gast||A.nr||dev()||busy||!navigator.onLine||!window.CL?.user||Date.now()<neuT)return;neuT=Date.now()+6e5;const war=A.token;
  try{const t=await rpc('sammel_neu',{p_token:war});if(!A||A.gast||A.token!==war||busy){neuT=Date.now()+5000;return}if(!UU.test(t||''))return;
    if(t!==war){um(war,t);A.vor=war;A.token=t}A.nr=1;sich()}catch{}}
const um=(von,zu)=>{for(const k in Q)if(Q[k].k===von){Q[k].k=zu;if(Q[k].t>Date.now())Q[k].t=1;pause=0}};   // was warten sollte, darf jetzt gleich wieder
const raus=nr=>{for(const k in Q)if(Q[k].k===nr)delete Q[k]};
setInterval(()=>{nummer();takt()},3000);addEventListener('online',()=>{pause=0;takt()});

// Wer den neuen Text ablehnt, bleibt dabei: je Konto getrennt vom Rest gespeichert, damit Ausschalten, Löschen, Kontowechsel oder Kamera-Handy sein daran nichts ändern. Nur „Zustimmen“ nimmt es zurück
const wer=()=>window.CL?.user?.id||'-',nein=()=>{const n=store.get('sammelNein')||{},x=n[wer()]||n['-'];return x?.nein===WORT?x:null},
  neinSetz=w=>{const n=store.get('sammelNein')||{};delete n['-'];delete n[wer()];if(w!=null)n[wer()]={nein:WORT,wort:w|0};store.set('sammelNein',n)};
const an=(token,gast,wort)=>{if(A?.token!==token){S.voll=false;pause=0}   // „Voll“ galt für die vorige Nummer
  const eigen=gast?A?.gast?A.eigen:A:null;A={...(A?.token===token&&!!A.gast===!!gast?A:{}),token,an:true,wort:gast?wort|0:nein()?.wort??WORT,...(gast?{gast:1,eigen}:{weissLicht:1})};if(SET.testspiel===false){SET.testspiel=true;saveS()}// Was von heute noch auf dem Gerät liegt, geht gleich mit: Wer erst nach dem Spiel einschaltet, verliert nichts
  for(const x of CamLog.liste())if(x.n&&Date.now()-x.t<864e5&&!Q[x.id]&&!A.zu?.includes(x.id))Q[x.id]={t:Date.now()-WARTE,k:token,wort:A.wort};
  sich();if(!gast)toast(kam()?'Danke! Deine Würfe gehen ab jetzt in die Sammelbox.':'Danke! Sobald deine Kamera mitzählt, gehen deine Würfe in die Sammelbox.')};
const aus=()=>{if(!A)return;raus(A.token);A=A.gast?A.eigen||null:{...A,an:false};sich()};
window.Sammel={get was(){return WAS},get on(){return S.on},key:()=>S.on?A.token:null,vor:()=>S.on&&A.vor||null,wort:()=>S.on?A.wort|0:0,oben:id=>!!A?.zu?.includes(id)&&!Q[id],neu(id){if(S.on){Q[id]={t:Date.now(),k:A.token,wort:A.wort|0};store.set('sammelQ',Q)}},
  // vom Spielgerät: k Nummer oder null. Fehlt die Angabe (ältere Version), bleibt alles, wie es ist
  link(k,w,v){if(k===undefined)return;if(UU.test(k||'')&&UU.test(v||'')&&!busy)um(v,k);   // v: die vorige Nummer desselben Spenders
    if(k&&UU.test(k)){if(!A?.an||!A.gast||A.token!==k)an(k,true,w);else if((A.wort|0)!==(w|0)){A.wort=w|0;sich()}}else if(k===null&&A?.gast)aus()},
  stand:()=>({n:A?.n||0,offen:offen(),voll:S.voll}),packe,jetzt:async()=>{if(spielt())return toast('Das geht nach dem Spiel.');S.voll=false;pause=naechst=0;for(const k in Q)if(k!==busy)Q[k].t=1;   // was gerade hochgeht, bleibt unberührt, sonst käme es zweimal
    // Fängt ein Spiel an, fällt das Netz weg oder ist nichts mehr dran, ist hier Schluss. Den Rest schickt takt von selbst, Berichtigtes nach dem Spiel
    while(A&&!S.voll&&!pause&&navigator.onLine&&!spielt()&&(busy||reif())){naechst=0;await takt();await new Promise(r=>setTimeout(r,50))}}};

/* Was mitgeht, in einfachen Wörtern, dahinter die Felder dazu. Kommt ein Feld dazu, gehört es hierher, sonst schlägt test/sammel.js an */
const WAS=[
  ['Bilder der Scheibe, leer und nach jedem Pfeil. Nur der Ausschnitt um die Scheibe.','leer lbx basis box w h d.b d.bx'],
  ['Welches Feld die App gelesen hat, wo der Pfeil steckt und wie sicher sie war.','d d.k d.x d.y d.conf d.read'],
  ['Auch, was die KI an der Stelle sah und ob der Pfeil bei der Suche neben den Ringen auffiel.','d.ki d.rand',2],
  // Vierter Eintrag: der bisherige Satz. Er gilt weiter für alle, die dem neuen noch nicht zugestimmt haben
  ['Was du berichtigt, mit „stimmt“ bestätigt oder beim Prüfen nachgetragen hast.','schlecht gepr fehlt fehlt.l fehlt.tip d.true d.tip d.ok d.ja',3,'Was du berichtigt oder beim Prüfen nachgetragen hast.'],
  ['Was daran falsch war: falsches Feld, nicht gelesen, zweimal gezählt oder gar kein Pfeil. Beim zweimal gezählten auch, welcher der echte war, sein Feld und wie lange danach er kam. Und ob die Kamera einen Pfeil gelesen hat, den du schon eingetragen hattest.','d.art d.dop d.dt d.feld'],
  ['Beim KI trainieren: welches Ziel du gewählt hast.','ueb'],
  ['Pfeile, die du selbst eingetragen hast, weil die Kamera sie nicht gemeldet hat: das Bild dazu, dein Feld oder deine Summe, die anderen Pfeile dieser Aufnahme und wie gut der Pfeil im Bild zu sehen ist, und ein Ausschnitt um dein Feld, mit und ohne Pfeil. Auch wenn du ihn zurückgenommen hast.','d.sicht d.mit d.summe d.zug d.zurueck d.nah d.nleer d.nbx'],
  ['Bis zu fünf Aufnahmen vom Zettel aus den Minuten davor und danach. Auch getippte und die deiner Mitspieler.','soll soll.g soll.l soll.t'],
  ['Wie die Kamera zur Scheibe steht, und der Zoom.','pts shift zoom'],
  ['Wie hell und körnig das Bild war, und ob die Kamera bei wenig Licht langsamer aufnimmt, damit es heller wird.','licht licht.rau licht.hell licht.abstand licht.takt licht.takt.an licht.takt.rate licht.takt.rauV licht.takt.rauN licht.takt.hellV licht.takt.hellN'],
  ['Datum und Uhrzeit, der Stand der App und ob ein zweites Handy die Kamera war.','t d.t build dev'],
  ['Wie lange dein Handy gebraucht hat, bis der Pfeil gezählt war.','d.ms'],
  ['Zufällige Nummern für jede Aufnahme und jeden Pfeil, dazu deine Spendernummer. Sie gehört zu deinem Konto, damit du deine Bilder löschen kannst.','id d.ev d.rec'],
  ['Nicht dabei: Namen, Raumcode und dein Standort.','']];
/* ---------- Bedienung ---------- */
// Neuer Text, noch nicht zugestimmt. Der Hinweis dazu steht nur hier im Fenster, bis einer der beiden Knöpfe gedrückt ist, danach bleibt der kleine Knopf unter „Was genau?“
const gilt=()=>S.on?Sammel.wort():nein()?.wort??WORT,altT=()=>S.on&&!A.gast&&Sammel.wort()<WORT,neuText=()=>!altT()||nein()||view==='game'||spielt()?'':`<section id="saNeu" class="card" style="margin:0 0 14px"><b>Neuer Text beim Spenden</b><p style="margin:6px 0 10px">Neu dabei wäre, ob du einen Pfeil mit „stimmt“ bestätigt hast.${Sammel.wort()<2?' Und was die KI an der Stelle sah.':''} Ohne deine Zustimmung bleibt alles wie bisher.</p><div class="col" style="gap:8px"><button data-act="saText">Zustimmen</button><button data-act="saTextNein">Wie bisher lassen</button></div></section>`;
const fenster=()=>{const s=Sammel.stand();openModal(`<h2>Würfe spenden</h2><p class="soft" style="margin:6px 0 14px">Damit lernt die KI, Pfeile besser zu erkennen, auch an deiner Scheibe. Du schickst die Bilder der Scheibe und was dazu gezählt wurde, auch von deinen Mitspielern. Ohne Namen. Falsch gelesene Pfeile helfen am meisten, wenn du sie korrigierst.</p>
  ${neuText()}<details class="mehr" id="saWas"><summary>Was genau?</summary><p>Das geht nach jeder Aufnahme mit der Kamera von selbst in einen geschützten Speicher:</p><ul class="steps">${WAS.map(([t,,w,alt])=>{const f=w&&gilt()<w;return`<li>${f&&alt||t}${f?alt?' Was du mit „stimmt“ bestätigst, geht bei dir noch nicht mit.':' Bei dir geht das noch nicht mit.':''}</li>`}).join('')}</ul>${altT()?'<button data-act="saText">Dem neuen Text zustimmen</button>':''}</details>
  ${S.on?`<p style="margin:0 0 14px"><b>${s.n} ${s.n===1?'Aufnahme':'Aufnahmen'} gespendet</b>${s.offen?`, ${mz(s.offen,'wartet','warten')} noch`:''}${s.voll?'. Der Speicher ist gerade voll, der Rest folgt später':''}.</p>`:'<p class="soft" style="margin:0 0 14px">Aufnahmen von heute, die noch auf dem Handy liegen, gehen gleich mit. Am besten im WLAN. Lass die App nach dem Spiel noch zwei Minuten offen, dann ist alles oben.</p>'}
  ${kam()?'':'<p style="margin:0 0 14px"><b>Du hast noch keine Kamera eingerichtet.</b> Erst mit Kamera entstehen Bilder. Einschalten kannst du trotzdem schon.</p>'}
  <div class="col${S.on?'':' mo-fuss'}" style="gap:8px">${S.on&&!kam()?'<button class="btn-acc" data-act="saKam">Kamera einrichten</button>':''}${S.on?`${s.offen?'<button class="btn-acc" data-act="saJetzt">Jetzt alles hochladen</button>':''}<button data-act="saAus">Ausschalten</button><button class="btn-ghost" data-act="saWeg">Meine Bilder vom Server löschen</button>`:'<button class="btn-acc" data-act="saAn">Einschalten</button>'}</div>`)};
Object.assign(ACT,{sammel:fenster,saGenau:()=>{fenster();const d=document.getElementById('saWas');if(d)d.open=true},saKam:()=>{closeModal();ACT.camera()},
  saAn:async()=>{if(!window.CL?.user)return toast('Melde dich zuerst an.');try{an(await rpc('sammel_an',{p_an:true}));closeModal();balken()}catch{toast('Das hat nicht geklappt. Prüf deine Verbindung.')}},
  saText:()=>{if(altT()){A.wort=WORT;neinSetz();sich();toast('Danke! Das gilt ab jetzt.')}fenster()},saTextNein:()=>{if(altT())neinSetz(A.wort);fenster()},
  saAus:()=>{aus();rpc('sammel_an',{p_an:false}).catch(()=>{});toast('Ausgeschaltet. Es wird nichts mehr geschickt.');closeModal();balken()},
  saWeg:async()=>{if(!confirm('Alle gespendeten Bilder löschen und ausschalten?'))return;try{await rpc('sammel_an',{p_an:false});await rpc('sammel_weg',{p_token:A.token});A=null;Q={};sich();toast('Deine Bilder sind gelöscht.');closeModal();balken()}catch{toast('Das hat nicht geklappt. Prüf deine Verbindung.')}},
  saJetzt:async el=>{el.disabled=true;el.textContent='Wird hochgeladen';await Sammel.jetzt();if(document.querySelector('[data-act=saJetzt]'))fenster()}});
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);if(dev())return;const s=Sammel.stand(),gast=window.CamLink?.main?.peer;
  document.querySelector('#modal .list')?.insertAdjacentHTML('afterbegin',`<button class="li ${S.on?'on':''}" data-act="sammel"><div class="grow"><b>Würfe spenden</b><small>${!S.on?'Kamerabilder helfen, die Erkennung zu verbessern':gast?'Das Kamera-Handy lädt die Bilder hoch':`${s.n} gespendet${s.offen?`, ${mz(s.offen,'wartet','warten')} noch`:''}`}</small></div><span class="chip ${S.on?'acc':''}">${S.on?'An':'Aus'}</span></button>`)};
// Balken unten auf Start, Spielen, Ergebnis und Profil: zeigt immer, ob gespendet wird
// Schon einmal eine Kamera eingerichtet, hier oder am zweiten Handy? Ohne Kamera gibt es nichts zu spenden
const kam=()=>!!(Cam.on||store.get('cal',null)||store.get('camlink',null)?.cid);
const zeile=()=>{const s=Sammel.stand();return!S.on?'Aus. Hilf der KI, deine Pfeile besser zu lesen':window.CamLink?.main?.peer?'An. Das Kamera-Handy lädt die Bilder hoch':s.voll?'An. Speicher gerade voll, der Rest folgt später':s.offen?`An. ${s.n} hochgeladen, ${mz(s.offen,'wartet','warten')} noch`:s.n?`An. ${s.n} ${s.n===1?'Aufnahme':'Aufnahmen'} hochgeladen`:kam()?'An. Nach dem nächsten Spiel mit Kamera geht es los':'An. Es fehlt noch die Kamera, sie macht die Bilder'};
function balken(){const e=document.getElementById('saBar');if(!e)return;e.classList.toggle('an',S.on);const t=e.querySelector('small'),z=zeile();if(t.textContent!==z)t.textContent=z;e.querySelector('.chip').textContent=S.on?'An':'Einschalten'}
const _go=go;go=function(){const r=_go.apply(this,arguments);if(!dev()&&['home','play','summary','profile'].includes(view)&&!document.getElementById('saBar')){const w=$('app').lastElementChild;
  const l=w?.querySelector(':scope>.sp-los');(l||w)?.insertAdjacentHTML(l?'beforebegin':'beforeend','<button id="saBar" data-act="sammel"><span class="grow"><b>Würfe spenden</b><small></small></span><span class="chip"></span></button>');balken()}return r};
/* Wer schon gespendet hat, bevor die Helligkeit dazukam, erfährt es genau einmal. Wer neu einschaltet, liest es im Fenster (weissLicht).
   Nur auf der Startseite, wenn dort eine Sekunde lang nichts anderes liegt, niemand tippt und kein Spiel der letzten drei Stunden offen ist */
let tippT=0,frei=0;addEventListener('pointerdown',()=>{tippT=Date.now()},true);
const ruhe=()=>view==='home'&&!document.hidden&&$('modal').hidden&&!(G&&G.over===null&&Date.now()-G.t0<108e5)&&Date.now()-tippT>1000&&!document.body.classList.contains('tw-an')&&!document.querySelector('#coach,#cheer,#nah,.pc-stage,.cl-run,.flash,#camAlarm,#legBild');
setInterval(()=>{if(!S.on||A.gast||A.weissLicht||dev()||!ruhe())return void(frei=0);if(frei++<3)return;frei=0;
  A.weissLicht=1;sich();openModal(`<h2>Neu beim Spenden</h2><p style="margin:6px 0 10px">Mit deinen gespendeten Würfen geht jetzt auch mit, wie hell und körnig das Bild war.</p><p class="soft" style="margin:0 0 16px">So sehen wir, ab wann es für die Kamera zu dunkel wird. Du musst nichts tun.</p>
  <div class="col" style="gap:8px"><button class="btn-acc" data-act="closeM">Verstanden</button><button data-act="saGenau">Was genau geht mit?</button><button class="btn-ghost" data-act="saAus">Spenden ausschalten</button></div>`)},400);
setInterval(balken,4000);
// Anderes Konto auf diesem Gerät: die Spende gehört zum Konto, nicht zum Handy
setInterval(()=>{const u=window.CL?.user?.id;if(A?.gast&&!dev()&&!offen()){A=A.eigen||null;sich()}if(!u||dev()||!A||A.gast)return;if(!A.wer){A.wer=u;sich()}else if(A.wer!==u){A=null;Q={};sich()}},4000);
})();
