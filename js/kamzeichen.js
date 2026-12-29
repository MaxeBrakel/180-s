/* 180's – Ein Kamera-Zustand, ein Wort, eine Farbe, ein Zeichen. Gilt am Spielgerät (Schild oben, js/camlicht.js) und am Kamera-Handy (js/camlink.js) gleich.
   bereit: grün, wartet auf den nächsten Wurf. sieht: grün, zählt gerade mit. zieh: gelb, Pfeile raus. hilfe: rot, sie zählt nicht und jemand muss etwas tun. dunkel, finster: gelb, sie zählt noch, das Licht reicht aber nicht. sucht: blau, gleich so weit.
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
  hilfe:{wort:'Kamera braucht Hilfe',f:'rot',i:I('<path d="M12 4v10"/><path d="M12 19.6v.01"/>',4)}};
const GEDULD={blocked:6000,move:9000,shift:2500};
const text=z=>`<i>${Z[z].i}</i><span>${Z[z].wort}</span>`;
// Sonst wäre es grün. licht: Stufe vom Licht-Check, bleibt gelb, bis es wieder reicht, auch ohne Balken und beim Zug des Gegners
// In der Übung „Schwarze Pfeile, wenig Licht“ ist wenig Licht gewollt, da bleibt es grün (KiTraining.dunkel, am Kamera-Handy kt 2)
const gut=(z,licht)=>licht>1?'finster':licht>0?'dunkel':z;
// Spielgerät. l: Lage der Ampel, ms: wie lange sie schon so ist
function spiel(l,ms,licht){if(!l)return null;const kt=window.KiTraining?.lage(),s=!!G&&view==='game'&&G.over===null&&!!human(),ruhig=gut(s||kt?'sieht':'bereit',window.KiTraining?.dunkel()?0:licht);
  if(l.f==='rot')return ms>=Math.min(l.warte,2500)?'hilfe':ruhig;
  if(l.kurz==='Pfeile ziehen'||kt==='ziehen'||s&&judge().done)return'zieh';
  if(l.f==='gruen'||!l.warte)return ruhig;   // ohne Wartezeit: Akku fast leer, sie zählt aber noch. Der Balken sagt, was hilft
  if(l.warte<1e8&&ms>=l.warte)return'hilfe';
  return/^(einrichten|verbindet)/.test(l.kurz)||(s||kt)&&/^sucht/.test(l.kurz)?'sucht':ruhig}
// Kamera-Handy. o: {lost,armed,netz,w,ms,hg,gate,fertig,licht}, hg: kommt allein nicht weiter
function handy(o){if(o.lost||!o.armed||!o.netz)return'hilfe';if(o.w==='pull'||o.w==='voll'||o.fertig)return'zieh';if(o.w==='init'&&o.gate==='play')return'sucht';
  if(o.hg||o.w in GEDULD&&o.ms>=GEDULD[o.w])return'hilfe';return gut(o.gate==='play'?'sieht':'bereit',o.licht)}
return{Z,text,spiel,handy}})();
