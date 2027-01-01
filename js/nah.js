/* 180's Nahaufnahme: Nach jedem Kamera-Pfeil gibt es ein scharfes Bild der Scheibe.
   Bei Leg-Gewinn und Aufnahmen ab 100 läuft eine Wiederholung, Pfeil für Pfeil, erst danach kommt der Jubel.
   Online kann man seine Scheibe zeigen (freiwillig, ab Werk aus): der Gegner sieht nach jedem Pfeil ein Standbild.
   Sehen alle im Raum das Livebild (js/gegner.js), kommt es daraus. Sonst geht ein Foto über den Raum an alle, auch an Zuschauer. Nichts wird gespeichert. */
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
function neu(p){if(!gut(p))return;letztes={d:p.d,q:p.q,t:Date.now(),s:G?.online?window.OnBild?.stand():null};merke();online()}
// Bild je Aufnahme, damit eine Korrektur auch nach dem Weiterschalten das richtige findet
const bilder=new Map(),schl=()=>[G.t0,G.leg,G.cur,cur().rem,G.log?.length].join('|');
function merke(){if(!G||G.over!==null||!G.turn.length)return;const k=schl();bilder.delete(k);bilder.set(k,letztes);if(bilder.size>4)bilder.delete(bilder.keys().next().value);foto(letztes)}
/* ---------- Verlauf der Aufnahme: wann kam welcher Pfeil, welches Foto gehört dazu ---------- */
const verlauf=new Map();
function spur(){const k=schl();let v=verlauf.get(k);if(!v){verlauf.set(k,v={t:[],b:[]});if(verlauf.size>4)verlauf.delete(verlauf.keys().next().value)}return v}
function foto(b){if(!G||G.over!==null)return;const v=spur();if(v.b.at(-1)?.t!==b.t)v.b.push(b);if(v.b.length>8)v.b.shift()}
// Foto, auf dem Pfeil i schon steckt und der nächste noch nicht. Von Hand getippte Pfeile haben keine Zeit, dann gilt der nächste mit Zeit. Ohne passendes Foto bleibt das letzte Bild stehen
function fotos(v,n,ende){const l=[];for(let i=0;i<n;i++){const a=v?.t[i],z=v?.t.slice(i+1,n).find(t=>t!=null)??Infinity;l.push(i===n-1||a==null?ende:v.b.filter(b=>b.t>=a-60&&b.t<z-60).at(-1)||null)}return l}
// Double In: Pfeile vor dem ersten Doppel zählen nicht, sonst liefe die Summe über das Ergebnis hinaus
function zaehlt(turn,sum){let zuviel=turn.reduce((a,d)=>a+d.n*d.m,0)-sum;return turn.map(d=>{const w=d.n*d.m,x=zuviel>0?0:w;zuviel-=w;return x})}
/* ---------- Wiederholung: Pfeil für Pfeil, die Summe zählt mit, am Ende alle zusammen ---------- */
let lauf=0,jetzt=null;
const SCHRITT=820,VORLAUF=420;
function aus(){lauf++;document.getElementById('nah')?.remove();const f=jetzt;jetzt=null;f?.(false)}
async function fahrt(turn,j,name,v,seit,quelle=()=>letztes){
  aus();const nr=lauf;let fertig;const p=new Promise(r=>fertig=r);jetzt=fertig;
  const t0=Date.now();while(!(quelle()?.t>=seit)&&Date.now()-t0<1800){await new Promise(r=>setTimeout(r,60));if(nr!==lauf)return p}
  const L=quelle()?.t>=seit?quelle():null,nix=()=>{jetzt=null;fertig(true);return p};if(!L)return nix();
  // Ein Bild je Pfeil. Lädt eins nicht, zeigt dieser Schritt das letzte
  const F=fotos(v,turn.length,L),lade=async b=>{if(!b||b.q.length!==4)return null;const im=new Image();im.alt='';im.src=b.d;try{await im.decode();return im}catch{return null}};
  const im=await lade(L);if(!im)return nix();const B=await Promise.all(F.map((b,i)=>b===L?null:lade(b)));if(nr!==lauf)return p;
  const H=Vision.homog(Vision.ref,L.q),P=turn.map(d=>d.m&&Number.isFinite(d.x)&&Number.isFinite(d.y)?Vision.map(H,d.x,d.y):null),da=P.filter(Boolean);
  if(!da.length)return nix();
  const X=da.map(v=>v[0]),Y=da.map(v=>v[1]),sp=Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y));
  const sicht=(cx,cy,z)=>({z,x:Math.min(0,Math.max(1-z,.5-cx*z)),y:Math.min(0,Math.max(1-z,.5-cy*z))}),tr=q=>`translate(${(q.x*100).toFixed(2)}%,${(q.y*100).toFixed(2)}%) scale(${q.z.toFixed(3)})`;
  const alle=sicht((Math.min(...X)+Math.max(...X))/2,(Math.min(...Y)+Math.max(...Y))/2,Math.max(1.35,Math.min(3.2,.62/Math.max(.05,sp+.1))));
  const n=turn.length,still=ruhig(),wert=zaehlt(turn,j.sum),T=i=>still?0:VORLAUF+i*SCHRITT,ENDE=T(n),dauer=still?2600:ENDE+1900;
  const el=document.createElement('div');el.id='nah';el.setAttribute('role','img');el.setAttribute('aria-label',`Wiederholung: ${turn.map(lab).join(', ')}, zusammen ${j.sum}`);
  el.className=(still?'ruhig ':'')+(j.win?'sieg':j.sum===180?'max':'');el.style.setProperty('--ende',ENDE+'ms');
  // Die Summe zählt mit: Alle Zwischenstände liegen übereinander, jeder kommt und geht als Animation wie die Felder.
  // So passt sie auch dann, wenn das Handy hakt
  let summe=0;const zahlen=still?j.sum:[0,...wert].map((w,i)=>`<span>${i===n?j.sum:summe+=w}</span>`).join('');
  const titel=j.win?`Checkout ${j.sum}`:String(j.sum); // steht am Ende da, für Vorleser und Tests
  el.innerHTML=`<div class="nw" aria-hidden="true"><s></s><s></s></div>
    <div class="nk"><b>Wiederholung</b><span>${esc(name)}</span></div>
    <div class="nr"><div class="nf"><div class="nb">${P.map((q,i)=>q?`<i style="left:${(q[0]*100).toFixed(2)}%;top:${(q[1]*100).toFixed(2)}%;--t:${T(i)+300}ms;--z:${alle.z.toFixed(3)}"></i>`:'').join('')}</div></div><em></em><em></em><em></em><em></em></div>
    <div class="nt"><div class="np">${turn.map((d,i)=>`<span><div style="--t:${T(i)+330}ms"><b>${esc(lab(d))}</b><small>${wert[i]}</small></div></span>`).join('')}</div><div class="ns" data-soll="${esc(titel)}"><small>${j.win?'Checkout':'Aufnahme'}</small><strong>${zahlen}</strong></div></div>`;
  const nb=el.querySelector('.nb');nb.prepend(im);
  // Frühere Fotos liegen über dem letzten und verschwinden, sobald der nächste Pfeil dran ist
  if(!still)for(let i=0;i<n-1;i++)if(B[i]){im.after(B[i]);const w=B[i],t=T(i+1)+260;w.animate([{opacity:1},{opacity:0}],{duration:90,delay:t,fill:'both'})}
  document.body.append(el);
  if(still)nb.style.transform=tr(alle);else{
    const g=dauer,K=[{transform:tr({x:0,y:0,z:1}),offset:0,easing:'cubic-bezier(.5,0,.1,1)'}],E='cubic-bezier(.5,0,.1,1)';let l=K[0].transform;
    P.forEach((q,i)=>{const z=q?tr(sicht(q[0],q[1],Math.max(alle.z*1.25,3.1))):l;K.push({transform:l,offset:(T(i)-60)/g,easing:E},{transform:z,offset:(T(i)+340)/g,easing:'linear'});l=z});
    K.push({transform:l,offset:(ENDE-40)/g,easing:E},{transform:tr(alle),offset:(ENDE+480)/g},{transform:tr(alle),offset:1});nb.animate(K,{duration:g,fill:'both'})}
  // Je Zwischenstand genau eine Animation: Zwei auf derselben Eigenschaft rechnet der Browser im Hauptteil, und der steht beim Haken
  if(!still)[...el.querySelectorAll('.ns strong span')].forEach((e,i)=>{const g=dauer,a=i?(T(i-1)+430)/g:0,w=i<n?(T(i)+430)/g:1,K=[],k=(offset,opacity,z,easing='linear')=>K.push({offset,opacity,transform:`scale(${z})`,easing});
    if(i){k(0,0,1.22);k(a,0,1.22);k(a,1,1.22,'ease-out');k(a+260/g,1,1)}else k(0,1,1);
    k(w,1,1);if(i<n){k(w,0,1);k(1,0,1)}e.animate(K,{duration:g,fill:'both'})});
  // Gelber Schluss und Ende richten sich nach der Uhr der Felder: Hakt das Handy schon beim ersten Bild, starten auch die Felder später.
  // Im Hintergrund steht diese Uhr, dann zählt die Zeit. Länger als vier Sekunden wartet das Spiel nie
  const uhr=still?null:el.animate([],{duration:dauer+9e3}),t1=Date.now();
  const zur=(ms,f)=>{const c=()=>{if(nr!==lauf)return;const r=!uhr||document.hidden||Date.now()-t1>ms+4000?0:ms-(uhr.currentTime||0);if(r>8)setTimeout(c,r);else f()};setTimeout(c,ms)};
  zur(ENDE+150,()=>el.classList.add('fertig'));
  const ende=()=>{if(nr!==lauf)return;el.remove();jetzt=null;fertig(true)};
  // Antippen überspringt; erst nach dem Loslassen entfernen, damit kein Knopf darunter ausgelöst wird
  el.addEventListener('click',ende);zur(dauer,ende);return p}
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
  const alt=reihe.length,fahrtAlt=vorher;sammeln=true;try{_throw.apply(this,arguments)}finally{sammeln=false}
  if((src==='cam'||src==='net')&&G===g&&G&&G.over===null&&G.turn.length>n)spur().t[n]=t;
  if(src==='cam'&&letztes&&letztes.t>=t)merke();
  const neue=fahre(g,n,src,t);
  // Löst eine neue Wiederholung die laufende ab, ist der Jubel der alten Aufnahme vorbei. Sonst käme die 180 erst nach dem Sieg, statt des Siegjubels
  if(neue&&fahrtAlt)reihe.splice(0,alt);
  if(!neue&&!vorher)leeren(true)};
/* ---------- Korrektur: wird aus 85 eine 100, gibt es Ansage, Zoom und Jubel nachträglich ---------- */
const stand=()=>{if(!G||G.over!==null)return null;const j=judge();return{sum:j.bust?0:j.sum,win:!!j.win,bust:!!j.bust}};
// Ring an die Stelle im richtigen Feld, die der Kamera am nächsten liegt, der Finger tippt ja nur ungefähr
function ort(a,b){if(!a||!b.m||!Number.isFinite(a.x)||!Number.isFinite(a.y))return;let k=null;
  for(let x=-30;x<=30;x++)for(let y=-30;y<=30;y++){const e=Math.hypot(x,y);if(e>30||k&&e>=k.e)continue;const h=hitAt(a.x+x,a.y+y);if(h.n===b.n&&h.m===b.m)k={e,x:a.x+x,y:a.y+y}}
  // Ohne Tipp auf die Scheibe (js/feldwahl.js) kann das richtige Feld weiter weg liegen: dann die nächste Stelle darin
  if(!k&&b.x==null)for(let x=-168;x<=168;x+=3)for(let y=-168;y<=168;y+=3){const e=Math.hypot(x-a.x,y-a.y);if(k&&e>=k.e)continue;const h=hitAt(x,y);if(h.n===b.n&&h.m===b.m)k={e,x,y}}
  if(k){b.x=k.x;b.y=k.y}}
function nach(v){
  if(!v||!G||G.over!==null)return;sperr=0;const j=judge();if(!j.done)return;   // sperr: Der Jubel gehört zur Korrektur, nicht zum Rückgängig davor
  if(j.bust){if(!v.bust)say('Überworfen');return}
  const sieg=j.win&&!v.win;if(!sieg&&j.sum===v.sum)return;
  say(sieg?`Game shot! ${cur().name}`:j.sum===180?'Hundert-achtzig!':j.sum?String(j.sum):'No score');
  if(G.mode!=='x01'||!sieg&&(j.sum<v.sum||j.sum<100))return;
  aus();vorher=null;reihe=[];window.jubelAus?.();
  const netz=G.online&&!OnBild.dran(),L=netz?(gast&&gast.von===OnBild.wer()&&gast.s===OnBild.stand()?gast:null):bilder.get(schl());
  if(L&&SET.nah!==false&&(j.win||j.sum>=100))zoom(j,0,()=>L);
  if(j.sum===180)confetti(160);window.jubelFuer?.(j)}
function zoom(j,seit,quelle){
  const turn=G.turn.slice(0,j.used),p=vorher=fahrt(turn,{sum:j.sum,win:!!j.win},cur().name,verlauf.get(schl()),seit,quelle);
  p.then(ja=>{if(vorher===p){vorher=null;leeren(ja)}});return true}
function fahre(g,n,src,t){
  const netz=src==='net'&&G?.online&&gast&&gast.von===OnBild.wer()&&gast.s===OnBild.stand();
  if(SET.nah===false||src!=='cam'&&!netz||!G||G!==g||G.mode!=='x01'||G.turn.length<=n)return false;
  const j=judge();if(!j.done||j.bust||!(j.win||j.sum>=100))return false;
  return zoom(j,netz?t-400:Cam.stream?t-50:t,netz?()=>gast:undefined)}
const _undo=undo;undo=function(){aus();vorher=null;reihe=[];sperr=Date.now()+900;return _undo.apply(this,arguments)};
// Die große Zahl gehört zur Spielansicht und geht mit ihr. Der Siegjubel darf noch ins Ergebnis hinein
const _go=go;go=function(v){if(v!=='game'){document.querySelectorAll('.flash').forEach(e=>e.remove());reihe=reihe.filter(x=>x[0]!=='zahl')}
  if(v!=='game'&&v!=='summary'){aus();vorher=null;reihe=[]}return _go.apply(this,arguments)};
/* ---------- Online: eigene Scheibe zeigen, fremde ansehen ---------- */
let sendT=0;
async function online(){
  if(!SET.onBild||!G?.online||!window.OnBild?.dran()||!letztes||letztes.t===sendT||letztes.s!==OnBild.stand())return;
  if(window.Gegner?.alleLive?.())return;   // alle sehen das Livebild und holen sich ihr Bild daraus, dann geht nichts über den Server
  const L=letztes;sendT=L.t;
  try{const im=new Image();im.src=L.d;await im.decode();if(L!==letztes)return;const c=document.createElement('canvas');c.width=c.height=Math.min(480,im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);OnBild.senden({t:'bild',s:OnBild.stand(),d:c.toDataURL('image/jpeg',.6),q:L.q})}catch{}}
// t: Zeit des Pfeils, wenn das Bild aus dem eigenen Livebild stammt (js/gegner.js)
function fremd(m,von,t){if(!gut(m)||!G?.online)return;gast={d:m.d,q:m.q,von,s:m.s|0,t:t||Date.now()};if(!OnBild.dran()&&gast.von===OnBild.wer()&&gast.s===OnBild.stand())foto(gast);zeig()}
function zeig(){
  const r=$('pRight');if(!r)return;const who=G?.online&&G.over===null&&!OnBild.dran()?OnBild.wer():null,an=!!(gast&&who&&gast.von===who&&gast.s===OnBild.stand());let e=$('gegner');
  r.classList.toggle('fremd',an);if(!an){e?.remove();return}
  if(!e){r.insertAdjacentHTML('afterbegin','<figure id="gegner"><img alt=""><figcaption></figcaption></figure>');e=$('gegner')}
  const i=e.querySelector('img'),n=OnBild.name(who);if(i.src!==gast.d)i.src=gast.d;i.alt='Scheibe von '+n;e.querySelector('figcaption').textContent='Scheibe von '+n}
const _upd=updPlay;updPlay=function(){_upd.apply(this,arguments);if(view==='game')zeig()};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  const z=(k,an,n,d)=>`<button class="li ${an?'on':''}" data-act="nahAn" data-k="${k}"><div class="grow"><b>${n}</b><small>${d}</small></div><span class="chip ${an?'acc':''}">${an?'An':'Aus'}</span></button>`;
  l.insertAdjacentHTML('beforeend',z('nah',SET.nah!==false,'Wiederholung','Bei Finish und ab 100 Punkten zeigt die App deine drei Pfeile noch einmal ganz nah')+
    z('onBild',!!SET.onBild,'Meine Scheibe online zeigen','Dein Gegner sieht nach jedem Pfeil ein Foto deiner Scheibe. Nur der Bereich um die Scheibe, nichts wird gespeichert.'))};
ACT.nahAn=el=>{const k=el.dataset.k;SET[k]=k==='nah'?SET.nah===false:!SET[k];saveS();if($('onBildS'))go('online');else settingsModal()};
window.Nah={neu,fremd,nachreichen:online,senden:f=>{const b=bild(640,.68);if(b)f({k:'brett',...b})},stand,nach,laeuft:()=>!!vorher,aus:()=>{aus();vorher=null;reihe=[]},get bild(){return letztes}};
})();
