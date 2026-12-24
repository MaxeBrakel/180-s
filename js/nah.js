/* 180's Nahaufnahme: Nach jedem Kamera-Pfeil gibt es ein scharfes Bild der Scheibe.
   Bei Leg-Gewinn, 180 und Aufnahmen ab 140 fährt das Bild auf die Pfeile, erst danach kommt der Jubel.
   Online kann man seine Scheibe zeigen (freiwillig, ab Werk aus): der Gegner sieht nach jedem Pfeil ein Standbild.
   Bilder bleiben im Arbeitsspeicher und gehen nur direkt an verbundene Geräte, nichts wird gespeichert. */
(function(){
const ruhig=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let letztes=null;          // {d:Bilddaten, q:Eckpunkte der Scheibe im Bild 0..1, t:Zeit}
let gast=null;             // Bild des Gegners {d,von}
/* ---------- Aufnahme auf dem Gerät mit der Kamera ---------- */
function bild(px,guete){
  if(!Cam.stream||!work.width||!Cam.pts||video.readyState<2)return null;
  const xs=Cam.pts.map(p=>p[0]),ys=Cam.pts.map(p=>p[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,my=(Math.min(...ys)+Math.max(...ys))/2;
  const r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*.64;if(!(r>10))return null;
  const k=video.videoWidth/work.width,c=document.createElement('canvas');c.width=c.height=Math.min(px,Math.round(2*r*k));
  const x=c.getContext('2d');x.fillStyle='#0e0f0d';x.fillRect(0,0,c.width,c.height);
  const m=c.width/(2*r),x0=mx-r,y0=my-r,a=Math.max(0,x0),b=Math.max(0,y0),e=Math.min(work.width,mx+r),f=Math.min(work.height,my+r);
  x.drawImage(video,a*k,b*k,(e-a)*k,(f-b)*k,(a-x0)*m,(b-y0)*m,(e-a)*m,(f-b)*m);
  return{d:c.toDataURL('image/jpeg',guete),q:Cam.pts.map(p=>[+((p[0]-x0)/(2*r)).toFixed(4),+((p[1]-y0)/(2*r)).toFixed(4)])}}
const gut=p=>p&&typeof p.d==='string'&&p.d.length<240000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.d)&&Array.isArray(p.q)&&p.q.length===4&&p.q.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite));
function neu(p){if(!gut(p))return;letztes={d:p.d,q:p.q,t:Date.now()};merke();online()}
// Bild je Aufnahme, damit eine Korrektur auch nach dem Weiterschalten das richtige findet
const bilder=new Map(),schl=()=>[G.t0,G.leg,G.cur,cur().rem,G.log?.length].join('|');
function merke(){if(!G||G.over!==null||!G.turn.length)return;const k=schl();bilder.delete(k);bilder.set(k,letztes);if(bilder.size>4)bilder.delete(bilder.keys().next().value)}
/* ---------- Fahrt auf die Pfeile ---------- */
let lauf=0,jetzt=null;
function aus(){lauf++;document.getElementById('nah')?.remove();const f=jetzt;jetzt=null;f?.(false)}
async function fahrt(turn,titel,unter,seit,quelle=()=>letztes){
  aus();const nr=lauf;let fertig;const p=new Promise(r=>fertig=r);jetzt=fertig;
  const t0=Date.now();while(!(quelle()?.t>=seit)&&Date.now()-t0<1800){await new Promise(r=>setTimeout(r,60));if(nr!==lauf)return p}
  const L=quelle()?.t>=seit?quelle():null,im=new Image();
  if(!L){jetzt=null;fertig(true);return p}
  im.src=L.d;try{await im.decode()}catch{jetzt=null;fertig(true);return p}
  if(nr!==lauf)return p;
  const H=Vision.homog(Vision.ref,L.q),P=turn.filter(d=>d.m&&Number.isFinite(d.x)&&Number.isFinite(d.y)).map(d=>Vision.map(H,d.x,d.y));
  if(!P.length){jetzt=null;fertig(true);return p}
  const X=P.map(v=>v[0]),Y=P.map(v=>v[1]),cx=(Math.min(...X)+Math.max(...X))/2,cy=(Math.min(...Y)+Math.max(...Y))/2,sp=Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y));
  const z=Math.max(1.35,Math.min(3.2,.62/Math.max(.05,sp+.1))),tx=Math.min(0,Math.max(1-z,.5-cx*z)),ty=Math.min(0,Math.max(1-z,.5-cy*z));
  const el=document.createElement('div');el.id='nah';el.setAttribute('role','img');el.setAttribute('aria-label','Nahaufnahme der Pfeile');
  el.style.cssText=`--z:${z.toFixed(3)};--x:${(tx*100).toFixed(2)}%;--y:${(ty*100).toFixed(2)}%`;if(ruhig())el.className='ruhig';
  el.innerHTML=`<div class="nf"><div class="nb"></div>${P.map(([a,b],i)=>`<i style="left:${((a*z+tx)*100).toFixed(2)}%;top:${((b*z+ty)*100).toFixed(2)}%;--i:${i}"></i>`).join('')}</div><div class="nt"><b>${esc(titel)}</b><span>${esc(unter)}</span></div>`;
  el.querySelector('.nb').append(im);document.body.append(el);
  const ende=()=>{if(nr!==lauf)return;el.remove();jetzt=null;fertig(true)};
  // Antippen überspringt; erst nach dem Loslassen entfernen, damit kein Knopf darunter ausgelöst wird
  el.addEventListener('click',ende);setTimeout(ende,3100);return p}
/* ---------- Auslöser ---------- */
let vorher=null,sperr=0;   // sperr: Jubel, der kurz nach Rückgängig noch käme, fällt aus
const _cheer=window.cheer;
if(_cheer)window.cheer=function(){const a=arguments;if(!a[4]&&Date.now()<sperr)return;if(a[4]||!vorher)return _cheer.apply(this,a);reihe.push(['jubel',()=>_cheer.apply(this,a)])};
/* Große Zahl, SIEG und Konfetti warten ebenfalls auf das Ende der Fahrt. Die Zahl entfällt, wenn danach die Figur jubelt */
let reihe=[],sammeln=false;
const _flash=flash,_konf=confetti;
flash=function(){const a=arguments;if(sammeln||vorher)reihe.push(['zahl',()=>_flash.apply(this,a)]);else return _flash.apply(this,a)};
confetti=function(){const a=arguments;if(sammeln||vorher)reihe.push(['konf',()=>_konf.apply(this,a)]);else return _konf.apply(this,a)};
const leeren=ja=>{const l=reihe;reihe=[];if(!ja)return;const j=SET.cheer&&l.some(x=>x[0]==='jubel');for(const[k,f]of l)if(!(j&&k==='zahl'))f()};
const _throw=throwDart;
throwDart=function(d,src){
  if(G&&G.over===null&&sel!==null&&src!=='bot'&&src!=='cam'&&src!=='net'){
    const i=sel,g=G,alt=G.turn[i],v=stand();_throw.apply(this,arguments);
    if(G===g&&G.turn[i]&&G.turn[i]!==alt){ort(alt,G.turn[i]);saveG();nach(v)}return}
  const n=G?G.turn.length:0,g=G,t=Date.now();
  if(src==='cam'&&Cam.stream&&G&&G.over===null){const b=bild(720,.72);if(b)neu(b)}
  sammeln=true;try{_throw.apply(this,arguments)}finally{sammeln=false}
  if(src==='cam'&&letztes&&letztes.t>=t)merke();
  if(!fahre(g,n,src,t)&&!vorher)leeren(true)};
/* ---------- Korrektur: wird aus 125 eine 140, gibt es Ansage, Zoom und Jubel nachträglich ---------- */
const stand=()=>{if(!G||G.over!==null)return null;const j=judge();return{sum:j.bust?0:j.sum,win:!!j.win,bust:!!j.bust}};
// Ring an die Stelle im richtigen Feld, die der Kamera am nächsten liegt, der Finger tippt ja nur ungefähr
function ort(a,b){if(!a||!b.m||!Number.isFinite(a.x)||!Number.isFinite(a.y))return;let k=null;
  for(let x=-30;x<=30;x++)for(let y=-30;y<=30;y++){const e=Math.hypot(x,y);if(e>30||k&&e>=k.e)continue;const h=hitAt(a.x+x,a.y+y);if(h.n===b.n&&h.m===b.m)k={e,x:a.x+x,y:a.y+y}}
  if(k){b.x=k.x;b.y=k.y}}
function nach(v){
  if(!v||!G||G.over!==null)return;const j=judge();if(!j.done)return;
  if(j.bust){if(!v.bust)say('Überworfen');return}
  const sieg=j.win&&!v.win;if(!sieg&&j.sum===v.sum)return;
  say(sieg?`Game shot! ${cur().name}`:j.sum===180?'Hundert-achtzig!':j.sum?String(j.sum):'No score');
  if(G.mode!=='x01'||!sieg&&(j.sum<v.sum||j.sum<100))return;
  aus();vorher=null;reihe=[];window.jubelAus?.();
  const netz=G.online&&!OnBild.dran(),L=netz?(gast&&gast.von===OnBild.wer()&&gast.s===OnBild.stand()?gast:null):bilder.get(schl());
  if(L&&SET.nah!==false&&(j.win||j.sum>=140))zoom(j,0,()=>L);
  if(j.sum===180)confetti(160);window.jubelFuer?.(j)}
function zoom(j,seit,quelle){
  const turn=G.turn.slice(0,j.used),p=vorher=fahrt(turn,j.win?`Checkout ${j.sum}`:String(j.sum),turn.map(lab).join('  ·  '),seit,quelle);
  p.then(ja=>{if(vorher===p){vorher=null;leeren(ja)}});return true}
function fahre(g,n,src,t){
  const netz=src==='net'&&G?.online&&gast&&gast.von===OnBild.wer()&&gast.s===OnBild.stand();
  if(SET.nah===false||src!=='cam'&&!netz||!G||G!==g||G.mode!=='x01'||G.turn.length<=n)return false;
  const j=judge();if(!j.done||j.bust||!(j.win||j.sum>=140))return false;
  return zoom(j,netz?t-400:Cam.stream?t-50:t,netz?()=>gast:undefined)}
const _undo=undo;undo=function(){aus();vorher=null;reihe=[];sperr=Date.now()+400;return _undo.apply(this,arguments)};
const _go=go;go=function(v){if(v!=='game'&&v!=='summary'){aus();vorher=null;reihe=[]}return _go.apply(this,arguments)};
/* ---------- Online: eigene Scheibe zeigen, fremde ansehen ---------- */
let sendT=0;
async function online(){
  if(!SET.onBild||!G?.online||!window.OnBild?.dran()||!letztes||letztes.t===sendT)return;const L=letztes;sendT=L.t;
  try{const im=new Image();im.src=L.d;await im.decode();if(L!==letztes)return;const c=document.createElement('canvas');c.width=c.height=Math.min(480,im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);OnBild.senden({t:'bild',s:OnBild.stand(),d:c.toDataURL('image/jpeg',.6),q:L.q})}catch{}}
function fremd(m,von){if(!gut(m)||!G?.online)return;gast={d:m.d,q:m.q,von,s:m.s|0,t:Date.now()};zeig()}
function zeig(){
  const r=$('pRight');if(!r)return;const who=G?.online&&G.over===null&&!OnBild.dran()?OnBild.wer():null,an=!!(gast&&who&&gast.von===who&&gast.s===OnBild.stand());let e=$('gegner');
  r.classList.toggle('fremd',an);if(!an){e?.remove();return}
  if(!e){r.insertAdjacentHTML('afterbegin','<figure id="gegner"><img alt=""><figcaption></figcaption></figure>');e=$('gegner')}
  const i=e.querySelector('img'),n=OnBild.name(who);if(i.src!==gast.d)i.src=gast.d;i.alt='Scheibe von '+n;e.querySelector('figcaption').textContent='Scheibe von '+n}
const _upd=updPlay;updPlay=function(){_upd.apply(this,arguments);if(view==='game')zeig()};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  const z=(k,an,n,d)=>`<button class="li ${an?'on':''}" data-act="nahAn" data-k="${k}"><div class="grow"><b>${n}</b><small>${d}</small></div><span class="chip ${an?'acc':''}">${an?'An':'Aus'}</span></button>`;
  l.insertAdjacentHTML('beforeend',z('nah',SET.nah!==false,'Nahaufnahme','Bei Finish, 180 und ab 140 fährt das Kamerabild auf deine Pfeile')+
    z('onBild',!!SET.onBild,'Meine Scheibe online zeigen','Dein Gegner sieht nach jedem Pfeil ein Foto deiner Scheibe. Nur der Bereich um die Scheibe, nichts wird gespeichert.'))};
ACT.nahAn=el=>{const k=el.dataset.k;SET[k]=k==='nah'?SET.nah===false:!SET[k];saveS();if($('onBildS'))go('online');else settingsModal()};
window.Nah={neu,fremd,senden:f=>{const b=bild(640,.68);if(b)f({k:'brett',...b})},stand,nach,laeuft:()=>!!vorher,get bild(){return letztes}};
})();
