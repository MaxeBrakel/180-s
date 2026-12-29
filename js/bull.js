/* 180's Ausbullen: Vor dem Spiel wirft jeder einen Pfeil aufs Bull, wer näher dran ist, fängt an.
   Online wirft jeder an seiner Scheibe (Stand liegt im Raum, js/online.js), an einer gemeinsamen Scheibe der Reihe nach.
   Kamera-Pfeile kommen über denselben Weg wie beim Einwerfen (Einwerfen.on), ohne Kamera tippt man die Stelle an. */
(function(){
const KNAPP=4,WEG=999,FARBE=['#e8b83a','#4fb3e8','#f0603f','#7fd18b','#c58bea','#f7f4ec','#ff9ec4','#9aa7b5'];
const gut=v=>Number.isFinite(v)&&Math.abs(v)<=240;
const wurf=d=>d&&gut(d.x)&&gut(d.y)?{x:+(+d.x).toFixed(1),y:+(+d.y).toFixed(1)}:{weg:1};
const mm=w=>!w||w.weg?WEG:Math.hypot(w.x,w.y);
// Reihenfolge nach Abstand. Liegen die Besten zu dicht beieinander (oder beide im Bull), werfen sie noch einmal
function werte(b){
  const l=b.dran.slice().sort((p,q)=>mm(b.w[p])-mm(b.w[q])),r0=mm(b.w[l[0]]),order=[...l,...b.order.filter(i=>!l.includes(i))];
  const st=l.filter(i=>{const r=mm(b.w[i]);return r-r0<KNAPP||r<=R.bull});
  return st.length>1?{art:'stechen',ids:st,order}:{art:'ende',ids:[l[0]],order}}
const neu=ids=>({id:uid()+uid(),order:ids.slice(),dran:ids.slice(),w:{},runde:1,aus:null});
const weiter=b=>{b.order=b.aus.order;b.dran=b.aus.ids;b.w={};b.runde++;b.aus=null;return b};

/* ---------- Stand: aus dem Online-Raum oder an der gemeinsamen Scheibe ---------- */
let L=null,mein=null,uhr=0,gez='',gesagt='';   // mein: eigener Pfeil, noch nicht bestätigt {k,d,cam}
const netz=()=>window.OnBull?.stand()||null,st=()=>L?L.b:netz();
const schl=b=>b.id+'|'+b.runde;
const ich=b=>L?b.dran.find(i=>!b.w[i]):b.dran.includes(OnBull.ich)&&!b.w[OnBull.ich]&&!OnBull.warte(b)?OnBull.ich:null;
const teil=i=>L.parts[+i],name=i=>L?teil(i).name:OnBull.name(i);
const bot=i=>L&&teil(i).kind==='bot';
const da=()=>view==='bull'&&!!st();
const API={dart(d){setz(d,true)},blind(){if(ichWerfe())toast('Pfeil gesehen, aber nicht genau erkannt. Tippe die Stelle auf der Scheibe an.',4000)},pull(){}};
const ichWerfe=()=>{const b=da()&&st(),i=b&&!b.aus&&ich(b);return i&&!bot(i)?i:null};
function setz(d,cam){if(!ichWerfe())return;const b=st();if(cam&&mein&&!mein.cam)return;   // schon von Hand gesetzt: derselbe Pfeil
  mein={k:schl(b)+ich(b),d:wurf(d),cam,bis:Date.now()+4500};sfx(mein.d.weg?'miss':'hit');clearTimeout(uhr);if(cam)uhr=setTimeout(passt,4500);mal()}
function passt(){clearTimeout(uhr);const i=ichWerfe();if(!i||!mein||mein.k!==schl(st())+i)return;const d=mein.d;mein=null;
  if(L){L.b.w[i]=d;say(d.weg?'Daneben':Math.round(mm(d))+' Millimeter');lokal()}else OnBull.wurf(d);mal()}

/* ---------- Gemeinsame Scheibe ---------- */
let botT=0,ausT=0;
function lokal(){const b=L?.b;clearTimeout(botT);if(!b)return;
  const i=ich(b);if(i==null){if(!b.aus){b.aus=werte(b);clearTimeout(ausT);ausT=setTimeout(()=>{if(L?.b!==b)return;if(b.aus.art==='ende')return los();weiter(b);lokal();mal()},b.aus.art==='ende'?4200:3800)}return}
  if(bot(i))botT=setTimeout(()=>{if(L?.b!==b||view!=='bull')return;const s=BOTS[teil(i).bot].s*1.1;b.w[i]=wurf({x:gauss()*s,y:gauss()*s});sfx('hit');lokal();mal()},1700)}
function los(){const l=L;L=null;starte(()=>_sg(l.mode,l.o,l.b.aus.order.map(i=>l.parts[+i]),l.tag))}
// Der Pfeil vom Ausbullen steckt noch: Die Kamera darf ihn nicht für die leere Scheibe halten, das Ziehen setzt sie von selbst zurück
function starte(f){const re=Cam.rearm,steckt=Cam.w?.darts>0;if(steckt)Cam.rearm=()=>{};try{f()}finally{Cam.rearm=re}
  toast('Zieh zuerst den Pfeil vom Ausbullen, dann geht es los.',4000)}
const _sg=startGame;
startGame=function(mode,o,parts,tag){
  if(!o?.bull)return _sg.apply(this,arguments);
  // Sätze und Best of gibt js/match.js nur während des Startens mit, das Spiel beginnt hier aber erst nach dem Ausbullen
  o={...o,...(mode==='x01'&&window.fmtPend?.()||{})};delete o.bull;if(parts.length<2)return _sg(mode,o,parts,tag);
  L={mode,o,parts,tag,b:neu(parts.map((_,i)=>String(i)))};mein=null;Cam.ready();go('bull');lokal()};
const _go=go;
go=function(v){if(L&&!['bull','camera'].includes(v)){L=null;clearTimeout(ausT);clearTimeout(botT)}clearTimeout(uhr);
  if(v==='bull'&&!st())v=netz()?'bull':'home';const r=_go.call(this,v,...[].slice.call(arguments,1));if(v==='bull'&&view==='bull'){gez='';mal();if(L)lokal();
    // Neu gezeichnet, während ein Kamera-Pfeil wartet: Die Zeit läuft weiter, sonst käme der Nächste nie dran
    if(mein?.cam)uhr=setTimeout(passt,Math.max(300,mein.bis-Date.now()))}return r};

/* ---------- Ansicht ---------- */
const html=()=>`<div class="bull" id="bull"><div class="bu-k"><span class="label" id="buR"></span><h1 id="buT" role="status"></h1><p id="buU"></p></div>
  <div class="bu-s"><svg id="buB" viewBox="-226 -226 452 452" role="img" aria-label="Scheibe zum Antippen">${boardSvg(boardTheme())}</svg></div>
  <div class="bu-l" id="buL"></div><div class="bu-f" id="buF"></div></div>`;
// Farbe bleibt über alle Würfe gleich, auch wenn sich die Reihenfolge ändert
const farbe=(b,x)=>FARBE[b.order.slice().sort().indexOf(x)%8];
const mmT=w=>w.weg?'Daneben':Math.round(mm(w))+' mm';
function mal(){
  const b=st();if(view!=='bull'||!b||!$('buT'))return;const i=ichWerfe(),m=i&&mein?.k===schl(b)+i?mein:null,k=JSON.stringify([b,i,m,L?0:OnBull.fehlt(b),L?0:OnBull.leiter()]);if(k===gez)return;gez=k;
  // Online bleiben fremde Pfeile verdeckt, bis man selbst geworfen hat
  const offen=L||b.aus||!b.dran.includes(OnBull.ich)||!!b.w[OnBull.ich],warte=b.dran.filter(x=>!b.w[x]),a=b.aus,du=x=>!L&&x===OnBull.ich;
  const liste=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];
  $('buR').textContent=b.runde>1?`Ausbullen, Wurf ${b.runde}`:'Ausbullen';
  $('buT').textContent=a?a.art==='ende'?du(a.ids[0])?'Du fängst an':`${name(a.ids[0])} fängt an`:'Zu knapp, nochmal':m?mmT(m.d):i?L?`${name(i)} wirft`:'Wirf einen Pfeil aufs Bull':warte.length?`${liste(warte.map(name))} ${warte.length>1?'werfen':'wirft'}`:'Gleich geht es los';
  $('buU').textContent=a?a.art==='ende'?'Wer am nächsten dran ist, beginnt.':`${liste(a.ids.map(x=>du(x)?'du':name(x)))} ${a.ids.length>1?'werfen':'wirft'} noch einmal.`:m?m.cam?'Stimmt die Stelle? Wenn nicht, tippe die richtige auf der Scheibe an.':'Tippe neu, wenn die Stelle nicht passt.':i?(L?'Ein Pfeil aufs Bull. ':'')+(camDa()?'Die Kamera misst den Abstand.':'Tippe danach an, wo er steckt.'):'Die Pfeile der anderen siehst du, wenn alle geworfen haben.';
  const P=[];b.order.forEach(x=>{const w=b.w[x];if(w&&(L||a||du(x))&&!w.weg)P.push([w,farbe(b,x),a&&a.ids[0]===x&&a.art==='ende'])});if(m&&!m.d.weg)P.push([m.d,farbe(b,i),true]);
  const rm=Math.max(0,...P.map(p=>mm(p[0]))),r=a||m?Math.min(226,Math.max(48,rm*1.35)):112,s=r/113;
  const svg=$('buB');svg.setAttribute('viewBox',`${-r} ${-r} ${2*r} ${2*r}`);svg.classList.toggle('an',!!i);
  svg.querySelector('.marks').innerHTML=P.map(([w,f,g])=>`<line x1="0" y1="0" x2="${w.x}" y2="${-w.y}" stroke="${f}" stroke-width="${1.6*s}" stroke-dasharray="${4*s} ${3*s}"/><circle cx="${w.x}" cy="${-w.y}" r="${(g?6:4.6)*s}" fill="${f}" stroke="#000" stroke-width="${1.8*s}"/>`).join('');
  $('buL').innerHTML=(a?a.order:b.order).map(x=>{const w=b.w[x],jetzt=!a&&b.dran.includes(x);return`<div class="${a&&a.ids.includes(x)?'vorn':''}"><i style="background:${farbe(b,x)}"></i><b>${esc(name(x))}${du(x)?' <small>Du</small>':''}</b><span>${w?(L||a||du(x))?mmT(w):'Hat geworfen':jetzt?x===i||!L?'Wirft':'Danach':'Schon entschieden'}</span></div>`}).join('');
  $('buF').innerHTML=a?'':(m?`<button class="btn-acc" data-act="buOk">Passt</button>`:i?`<button data-act="buWeg">Scheibe verfehlt</button>`:!L&&OnBull.leiter()?`<button data-act="buLos">Nicht warten, auslosen</button>`:'')+`<button class="btn-ghost" data-act="buAb">${L||OnBull.leiter()?'Abbrechen':'Zum Warteraum'}</button>`;
  if(a){const g=schl(b)+a.art;if(g!==gesagt){gesagt=g;say(a.art==='ende'?`${name(a.ids[0])} fängt an`:'Zu knapp, nochmal');if(a.art==='ende')sfx('hit')}}}
const camDa=()=>Cam.on||!!window.CamLink?.hold?.();
document.addEventListener('click',e=>{const s=e.target.closest?.('#buB');if(!s||!ichWerfe())return;const q=s.getBoundingClientRect(),r=s.viewBox.baseVal.width/2;setz({x:((e.clientX-q.left)/q.width*2-1)*r,y:(1-(e.clientY-q.top)/q.height*2)*r},false)});
Object.assign(ACT,{buOk:()=>passt(),buWeg:()=>{mein=null;setz(null,false)},buLos:()=>OnBull.auslosen(),
  buAb:()=>{mein=null;if(L)return go('play');if(OnBull.leiter())OnBull.abbruch();go('online')}});
window.Bull={werte,neu,weiter,wurf,starte,mal,on:()=>ichWerfe()||da()?API:null,aktiv:()=>!!st(),html:()=>st()?html():'',state:()=>({b:st(),mein,lokal:!!L})};
})();
