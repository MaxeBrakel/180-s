/* 180's – Ein Kamera-Zustand, ein Wort, eine Farbe, ein Zeichen. Gilt am Spielgerät (Schild oben, js/camlicht.js) und am Kamera-Handy (js/camlink.js) gleich.
   bereit: grün, wartet auf den nächsten Wurf. sieht: grün, zählt gerade mit. zieh: gelb, Pfeile raus. hilfe: rot, sie zählt nicht und jemand muss etwas tun. achtung: gelb, sie sieht gerade nichts, das kann sich aber von selbst erledigen.
   Bei hilfe und achtung steht statt eines festen Wortes der Grund auf dem Schild (GRUND), an beiden Geräten derselbe. dunkel, finster: gelb, sie zählt noch, das Licht reicht aber nicht. sucht: blau, gleich so weit.
   Kurzes Wackeln oder eine Hand vor der Scheibe ändert nichts: Hilfe kommt erst, wenn es wirklich anhält. */
window.KamZ=(()=>{
const I=(p,w=2.6)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const LAMPE=I('<path d="M9 17.5h6M10 21h4M8.8 14.6A6 6 0 1 1 15.2 14.6V17.5H8.8z"/>',2.4);
const Z={
  bereit:{wort:'Kamera bereit',f:'gruen',i:I('<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',3.4)},
  sieht:{wort:'Kamera sieht zu',f:'gruen',i:I('<path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',2.2)},
  zieh:{wort:'Pfeile ziehen',f:'gelb',i:I('<path d="M12 20V4.5M5.5 11 12 4.5 18.5 11"/>',3.4)},
  dunkel:{wort:'Kamera etwas dunkel',f:'gelb',i:LAMPE},
  finster:{wort:'Zu dunkel',f:'gelb',i:LAMPE},
  sucht:{wort:'Kamera sucht',f:'blau',i:I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/>')},
  achtung:{wort:'Kamera prüfen',f:'gelb',i:I('<path d="M12 4v10"/><path d="M12 19.6v.01"/>',4)},
  hilfe:{wort:'Kamera prüfen',f:'rot',i:I('<path d="M12 4v10"/><path d="M12 19.6v.01"/>',4)}};
const GRUND={blocked:'Scheibe verdeckt',shift:'Handy verrutscht',move:'Bild unruhig',init:'Keine leere Scheibe',netz:'Keine Verbindung',steht:'Bild steht still',aus:'Kamera ist aus',neu:'Kamera einrichten',tab:'Anderer Tab offen'};
// Grund aus der Lage der Ampel (js/camlicht.js)
const AUS={'verdeckt':'blocked','verrutscht':'shift','unruhig':'move','sucht die Scheibe':'init','kein Netz':'netz','getrennt':'netz','antwortet nicht':'netz','Bild steht':'steht','ausgefallen':'aus','einrichten':'neu','anderer Tab':'tab'};
const art=l=>l&&AUS[l.kurz]||'';
const wort=(z,g)=>(z==='hilfe'||z==='achtung')&&GRUND[g]||Z[z].wort;
const GEDULD={blocked:6000,move:9000,shift:2500};
// Stecken Pfeile und die Scheibe ist nicht zu sehen, steht fast immer jemand davor und zieht. Ob das Handy verrutscht ist, weiß die Kamera dann noch nicht:
// Gemeldet wird genauso früh, aber gelb. Rot wird es erst, wenn es LANG anhält
// Sind alle Pfeile geworfen, wird erst einmal gezogen: Vor ZIEHEN sagt sie dann gar nichts
const LANG=20000,ZIEHEN=8000,davor=g=>g==='blocked'||g==='shift'||g==='move';
const nenne=(z,g,steckt)=>z==='achtung'&&steckt&&g==='shift'?'blocked':g;
const text=(z,g)=>`<i>${Z[z].i}</i><span>${wort(z,g)}</span>`;
// Sonst wäre es grün. licht: Stufe vom Licht-Check, bleibt gelb, bis es wieder reicht, auch ohne Balken und beim Zug des Gegners
// In der Übung „Schwarze Pfeile, wenig Licht“ ist wenig Licht gewollt, da bleibt es grün (KiTraining.dunkel, am Kamera-Handy kt 2)
const gut=(z,licht)=>licht>1?'finster':licht>0?'dunkel':z;
// Spielgerät. l: Lage der Ampel, ms: wie lange sie schon so ist, steckt: Es stecken Pfeile
// Solange das Bild unruhig ist, wertet die Kamera nichts aus: Dann darf es auch bei wenig Licht und in der Übung nicht grün bleiben
function spiel(l,ms,licht,steckt){if(!l)return null;const kt=window.KiTraining?.lage(),s=!!G&&view==='game'&&G.over===null&&!!human(),ruhig=gut(s||kt?'sieht':'bereit',window.KiTraining?.dunkel()?0:licht);if(l.kurz==='anderer Tab')return'achtung';
  // Ein kurzes Loch in der Verbindung schließt sich meist von selbst, kein Pfeil geht dabei verloren: erst gelb, rot mit dem Balken
  if(l.f==='rot')return ms>=l.warte?'hilfe':ms>=2500?'achtung':ruhig;
  if(davor(art(l))&&ms>=LANG)return'hilfe';
  const fertig=kt==='ziehen'||s&&judge().done;if(fertig&&davor(art(l))&&ms>=Math.max(ZIEHEN,l.warte))return'achtung';
  if(l.kurz==='Pfeile ziehen'||fertig)return'zieh';
  if(l.f==='gruen'||!l.warte)return ruhig;   // ohne Wartezeit: Akku fast leer, sie zählt aber noch. Der Balken sagt, was hilft
  if(l.warte<1e8&&ms>=l.warte)return(steckt||l.dunkel)&&davor(art(l))?'achtung':'hilfe';
  return/^(einrichten|verbindet)/.test(l.kurz)||(s||kt)&&/^sucht/.test(l.kurz)?'sucht':ruhig}
// Kamera-Handy: [Zustand, Grund]. o: {lost,steht,armed,netz,netzMs,ab,w,ms,gate,fertig,steckt,licht,dunkelOk}. netzMs: wie lange die Verbindung schon weg ist, ab: Sie kommt nicht von selbst wieder
function handy(o){if(o.lost)return['hilfe','aus'];if(!o.armed)return['hilfe','neu'];if(o.steht)return['hilfe','steht'];
  const n=o.netz?0:o.netzMs??1e9;if(n>=4000||!o.netz&&o.ab)return['hilfe','netz'];if(n>=2500)return['achtung','netz'];
  // Ohne eigenen Wurf sieht sie nicht hin, der letzte Zustand bleibt dann nur stehen
  const da=o.w in GEDULD&&o.ms>=GEDULD[o.w]&&(o.gate==='play'||o.w==='shift');
  if(da&&o.ms>=LANG)return['hilfe',o.w];if(da&&o.fertig&&o.ms>=ZIEHEN)return['achtung',nenne('achtung',o.w,true)];
  if(o.w==='pull'||o.w==='voll'||o.fertig)return['zieh'];if(o.w==='init'&&o.gate==='play')return o.ms>=9000?['hilfe','init']:['sucht'];
  if(da)return o.steckt||o.w==='move'&&o.licht>0?['achtung',nenne('achtung',o.w,true)]:['hilfe',o.w];return[gut(o.gate==='play'?'sieht':'bereit',o.dunkelOk?0:o.licht)]}
// Die letzten Meldungen bleiben auf diesem Gerät: Zeit, Grund, Farbe, Dauer in Sekunden (null: App ging vorher zu). Sie gehen nur mit „Spiel verschicken“ raus (js/camlog.js)
let auf=null,aufT=0;
function merk(z,g){const da=z==='hilfe'||z==='achtung',gr=da?g||'':null;if(auf&&auf.g===gr){if(z==='hilfe'&&auf.f!=='rot'){auf.f='rot';sicher()}return}
  if(!da&&!auf)return;if(auf){auf.d=Math.round((Date.now()-aufT)/100)/10;sicher();auf=null}
  if(da){aufT=Date.now();auf={t:aufT,g:gr,f:Z[z].f,d:null,am:window.CamLink?.dev?'kamera':'spiel',...(typeof G!=='undefined'&&G&&view==='game'?{im:1}:{})};sicher()}}
function sicher(){try{const l=store.get('kamMeld',[]).filter(x=>x.t!==auf.t);l.push(auf);store.set('kamMeld',l.slice(-60))}catch(e){console.warn(e)}}
return{Z,GRUND,LANG,ZIEHEN,text,wort,art,davor,nenne,spiel,handy,merk,meldungen:()=>store.get('kamMeld',[])}})();
