/* 180's – Jubel: die eigene Figur tanzt bei großen Momenten über den Bildschirm.
   Auslöser (X01): 180, 140+, 100+, seltene Finishes (ab 81 oder Bull-Finish).
   Jeder Jubel ist ein Gegenstand (Typ "cel"); zwei gibt es gratis. */
(function(){
const CELS=[
  {id:'cel_fist',n:'Siegerfaust',c:'basis',p:0,r:0,d:'Springt mit geballter Faust quer über die Bühne.'},
  {id:'cel_nod',n:'Cooler Nicker',c:'basis',p:0,r:0,d:'Schlendert lässig durchs Bild und nickt in die Kamera.'},
  {id:'cel_jump',n:'Luftsprung',c:'basis',p:600,r:0,d:'Hüpft in großen Sätzen von links nach rechts.'},
  {id:'cel_spin',n:'Pirouette',c:'basis',p:1500,r:1,d:'Dreht sich tanzend einmal quer durchs Bild.'},
  {id:'cel_flex',n:'Muskelprotz',c:'basis',p:2000,r:1,d:'Stampft in die Mitte, wird riesig und lässt die Muskeln spielen.'},
  {id:'cel_crowd',n:'Publikum anheizen',c:'premier',p:2500,r:1,d:'Läuft am Publikum entlang, alle Arme gehen hoch.'},
  {id:'cel_slide',n:'Kniefall',c:'matchplay',p:5000,r:2,d:'Rutscht auf den Knien quer über den Bildschirm.'},
  {id:'cel_fire',n:'Feuerwerk',c:'masters',p:7000,r:2,d:'Tanzt im Zickzack, hinter ihm geht ein Feuerwerk hoch.'},
  {id:'cel_ice',n:'Eiskalt',c:'nordic',p:5500,r:2,d:'Gleitet eiskalt durchs Bild, Frost überzieht den Rand.'},
  {id:'cel_snow',n:'Schneegestöber',c:'gala',p:1800,r:1,d:'Tanzt Walzer im Schneegestöber. Nur zur Winter-Gala.'},
  {id:'cel_crown',n:'Krönung',c:'masters',p:16000,r:3,lv:10,d:'Schwebt in die Mitte, eine goldene Krone senkt sich herab.'}];
const RUND=!!window.A3D_H?.rund;
// Beschreibungen für die runde Figur
if(RUND){const D={"cel_fist": "Holt tief aus, reißt die Faust hoch und zieht sie zum Körper.", "cel_nod": "Arme verschränkt, Kinn hoch, drei lässige Nicker.", "cel_jump": "Tief in die Knie, dann ein Hampelmann in der Luft.", "cel_spin": "Drei Drehungen auf einem Bein, am Ende etwas schwindelig.", "cel_flex": "Luft holen, beide Bizeps wachsen, dann plumpst der Bauch zurück.", "cel_crowd": "Hand ans Ohr, dann holt die Figur das ganze Publikum dazu.", "cel_slide": "Rutscht auf den Knien herein und schreit die Freude raus.", "cel_fire": "Rechts zünden, links zünden, dann geht alles auf einmal hoch.", "cel_ice": "Kurz bibbern, kalten Atem über die Hand pusten, eiskalt schauen.", "cel_snow": "Tanzt Walzer im Schnee und verbeugt sich. Nur zur Winter-Gala.", "cel_crown": "Eine Krone fällt auf den Kopf, danach wird würdevoll gewinkt."};for(const c of CELS)c.d=D[c.id]||c.d}
for(const c of CELS)if(!item(c.id))ITEMS.push({...c,t:'cel'});
const FREE=['cel_fist','cel_nod'];
/* Bestehende und neue Profile bekommen die Gratis-Jubel */
const fix=p=>{if(!p)return p;p.own=p.own||[];for(const f of FREE)if(!p.own.includes(f))p.own.push(f);p.eq=p.eq||{};if(!p.eq.cel)p.eq.cel='cel_fist';return p};
P.forEach(fix);saveP();
const _np=newProfile;newProfile=function(){return fix(_np.apply(this,arguments))};
if(SET.cheer==null){SET.cheer=true;saveS()}

/* ---------- Bühne ---------- */
const css=`
#cheer{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
#cheer .dim{position:absolute;inset:0;background:rgba(14,15,13,.80);animation:chDim var(--T) ease both}
#cheer .spot{position:absolute;left:50%;top:-10%;width:90vmin;height:130vh;transform:translateX(-50%);background:conic-gradient(from 160deg at 50% 0,transparent 0 10deg,rgba(255,255,230,.16) 18deg 42deg,transparent 50deg);filter:blur(6px);animation:chSpot var(--T) ease-in-out both}
#cheer .cap{position:absolute;left:0;right:0;top:9%;text-align:center;font-family:var(--disp);font-weight:900;line-height:.85;text-transform:uppercase;color:var(--acc);text-shadow:0 6px 0 rgba(0,0,0,.45);font-size:clamp(84px,24vw,220px);animation:chCap var(--T) cubic-bezier(.2,1.4,.4,1) both}
#cheer .cap small{display:block;font-size:.26em;letter-spacing:.08em;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.5);margin-top:.25em}
#cheer .cap.gold{color:var(--gold);text-shadow:0 6px 0 rgba(0,0,0,.45)}
#cheer .dancer{position:absolute;left:0;bottom:4vh;width:min(62vw,360px);aspect-ratio:10/11;animation:var(--path) var(--T) cubic-bezier(.45,.05,.4,1) both}
#cheer .body{width:100%;height:100%;transform-origin:50% 90%;animation:var(--move) var(--beat) ease-in-out infinite}
#cheer .body svg{width:100%;height:100%;filter:drop-shadow(0 18px 18px rgba(0,0,0,.55))}
#cheer .shadow{position:absolute;left:15%;right:15%;bottom:-2%;height:7%;border-radius:50%;background:rgba(0,0,0,.45);filter:blur(6px)}
#cheer i{position:absolute;display:block;pointer-events:none}
#cheer.short .cap{font-size:clamp(70px,19vw,170px)}
@keyframes chDim{0%,100%{opacity:0}12%,85%{opacity:1}}
@keyframes chSpot{0%{opacity:0;transform:translateX(-90%) rotate(-12deg)}15%{opacity:1}50%{transform:translateX(-10%) rotate(10deg)}85%{opacity:1}100%{opacity:0;transform:translateX(-50%)}}
@keyframes chCap{0%{opacity:0;transform:scale(.2) rotate(-10deg)}14%{opacity:1;transform:scale(1.1) rotate(-4deg)}22%,82%{transform:scale(1) rotate(-4deg);opacity:1}100%{opacity:0;transform:scale(1.5) rotate(-4deg)}}
/* Wege über den Bildschirm */
@keyframes pCross{0%{transform:translateX(-70vw)}20%{transform:translateX(5vw)}45%{transform:translateX(calc(100vw - 105%))}70%{transform:translateX(8vw)}100%{transform:translateX(120vw)}}
@keyframes pHop{0%{transform:translate(-70vw,0)}12%{transform:translate(0,-28vh)}24%{transform:translate(18vw,0)}36%{transform:translate(32vw,-30vh)}48%{transform:translate(calc(100vw - 110%),0)}62%{transform:translate(45vw,-32vh)}76%{transform:translate(20vw,0)}100%{transform:translate(120vw,-10vh)}}
@keyframes pCenter{0%{transform:translateX(-70vw) scale(.8)}22%{transform:translateX(calc(50vw - 50%)) scale(1)}35%,78%{transform:translateX(calc(50vw - 50%)) translateY(-4vh) scale(1.35)}100%{transform:translateX(130vw) scale(1)}}
@keyframes pZig{0%{transform:translate(-70vw,0)}15%{transform:translate(4vw,-30vh)}30%{transform:translate(calc(100vw - 110%),-8vh)}45%{transform:translate(10vw,-42vh)}60%{transform:translate(calc(100vw - 105%),-26vh)}78%{transform:translate(calc(50vw - 50%),-10vh) scale(1.15)}100%{transform:translate(130vw,0)}}
@keyframes pSlide{0%{transform:translateX(-80vw) rotate(-8deg)}10%{transform:translateX(-10vw) rotate(-14deg)}55%{transform:translateX(calc(100vw - 100%)) rotate(-4deg)}62%{transform:translateX(calc(100vw - 105%)) rotate(6deg)}80%{transform:translateX(calc(100vw - 105%)) rotate(0)}100%{transform:translateX(130vw)}}
@keyframes pFloat{0%{transform:translate(calc(50vw - 50%),70vh) scale(.6)}30%,82%{transform:translate(calc(50vw - 50%),-6vh) scale(1.2)}100%{transform:translate(calc(50vw - 50%),-120vh) scale(1)}}
/* Bewegungen der Figur */
@keyframes mPump{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-14%) rotate(5deg) scale(1.04)}}
@keyframes mNod{0%,100%{transform:rotate(0)}30%{transform:rotate(-6deg) translateY(2%)}60%{transform:rotate(4deg)}}
@keyframes mSquash{0%,100%{transform:scale(1.12,.86)}40%{transform:scale(.92,1.1) translateY(-6%)}70%{transform:scale(1,1)}}
@keyframes mSpin{0%{transform:rotateY(0) rotate(-6deg)}50%{transform:rotateY(180deg) rotate(6deg) translateY(-8%)}100%{transform:rotateY(360deg) rotate(-6deg)}}
@keyframes mFlex{0%,100%{transform:scale(1) rotate(0)}25%{transform:scale(1.06) rotate(-3deg)}50%{transform:scale(1.12) rotate(3deg);}75%{transform:scale(1.06) rotate(-2deg)}}
@keyframes mSway{0%,100%{transform:rotate(-10deg) translateY(0)}50%{transform:rotate(10deg) translateY(-8%)}}
@keyframes mKnee{0%,100%{transform:rotate(-6deg) translateY(4%)}50%{transform:rotate(-2deg) translateY(6%) scale(1.02,.98)}}
@keyframes mWaltz{0%{transform:rotate(-12deg) translateX(-6%)}50%{transform:rotate(12deg) translateX(6%) translateY(-6%)}100%{transform:rotate(-12deg) translateX(-6%)}}
@keyframes mHover{0%,100%{transform:translateY(0)}50%{transform:translateY(-6%)}}
@keyframes fUp{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
@keyframes fFall{0%{transform:translate(0,-10vh) rotate(0)}100%{transform:translate(var(--dx),115vh) rotate(360deg)}}
@keyframes fArm{0%,100%{transform:translateY(60%)}30%,70%{transform:translateY(0)}}
@keyframes fCrown{0%{transform:translate(-50%,-80vh) rotate(-20deg)}45%{transform:translate(-50%,0) rotate(0)}52%{transform:translate(-50%,-6%) rotate(4deg)}60%,100%{transform:translate(-50%,0) rotate(0)}}
@keyframes fRing{0%{transform:scale(.1);opacity:1}100%{transform:scale(1.6);opacity:0}}
@keyframes fEq{0%{transform:scaleY(.15)}100%{transform:scaleY(1)}}
@keyframes fSpin{0%{transform:rotate(0) scale(.2);opacity:0}15%{opacity:1;transform:rotate(90deg) scale(1)}85%{opacity:1}100%{transform:rotate(540deg) scale(1.4);opacity:0}}
@keyframes fFlash{0%,9%,15%,40%,46%,100%{opacity:0}10%,41%{opacity:.85}}
@keyframes fBolt{0%{opacity:0}10%{opacity:1}22%{opacity:0}40%{opacity:1}52%,100%{opacity:0}}
@keyframes pWalk{0%{transform:translateX(-60vw)}30%,70%{transform:translateX(calc(50vw - 50%))}100%{transform:translateX(120vw)}}
@keyframes pWaltz{0%{transform:translate(-60vw,0)}25%{transform:translate(10vw,-6vh)}50%{transform:translate(calc(100vw - 110%),0)}75%{transform:translate(20vw,-6vh)}100%{transform:translate(120vw,0)}}
@keyframes pBleib{0%{transform:translate(calc(50vw - 50%),70vh)}8%,93%{transform:translate(calc(50vw - 50%),0)}100%{transform:translate(calc(50vw - 50%),90vh)}}
@keyframes pRutsch{0%{transform:translate(-90vw,0)}25%,93%{transform:translate(calc(50vw - 50%),0)}100%{transform:translate(calc(50vw - 50%),90vh)}}
#cheer.rund .dancer.d3{width:min(100vw,460px);aspect-ratio:4/5;animation-timing-function:cubic-bezier(.2,.8,.3,1)}#cheer.rund .shadow,#cheer.rund .spot{display:none}#cheer.rund .body canvas{filter:none}
#cheer.szene{pointer-events:auto;touch-action:manipulation}#cheer.szene .dim{animation:chDim2 var(--TG) linear both}#cheer.rund .dancer.d3.voll{inset:0;width:100%;height:100%;aspect-ratio:auto;transform:none;animation:chWeg var(--TG) linear both}
#cheer.szene .dim{background:rgba(14,15,13,.9)}@keyframes chDim2{0%,100%{opacity:0}3%,95%{opacity:1}}@keyframes chWeg{0%,95%{opacity:1}100%{opacity:0}}
@keyframes mNone{0%,100%{transform:none}}
#cheer .dancer.d3{aspect-ratio:3/4;width:min(72vw,420px)}
#cheer .body canvas{width:100%;height:100%;display:block;filter:drop-shadow(0 18px 18px rgba(0,0,0,.55))}
#cheer .cap{color:var(--c)!important;text-shadow:0 6px 0 rgba(0,0,0,.45)!important}
.cel-prev{position:relative;width:100%;height:100%}.cel-prev img{animation:mHover 1.2s ease-in-out infinite}
@keyframes fFrost{0%,100%{opacity:0}20%,80%{opacity:1}}
.cel-prev{width:100%;height:100%;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cel-prev .body{width:70%;transform-origin:50% 90%;animation:var(--move) var(--beat) ease-in-out infinite}
.cel-prev .body svg{width:100%;height:auto}
@media (prefers-reduced-motion: reduce){#cheer .dancer,#cheer .body,.cel-prev .body{animation-duration:0s!important;animation-iteration-count:1!important}#cheer .dancer:not(.voll){left:50%;transform:translateX(-50%)}#cheer.szene .dim,#cheer.rund .dancer.d3.voll{animation:none!important}}
`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');

/* Art: Weg, Bewegung, Takt, Effekt */
const STYLE={
  cel_fist:{path:'pCross',move:'mNone',beat:'.42s',fx:'rings',col:'#d3262f'},
  cel_nod:{path:'pWalk',move:'mNone',beat:'.6s',fx:'beat',col:'#efe7d4'},
  cel_jump:{path:'pHop',move:'mNone',beat:'.36s',fx:'dust',col:'#c9a14a'},
  cel_spin:{path:'pCenter',move:'mNone',beat:'.7s',fx:'swirl',col:'#efe7d4'},
  cel_flex:{path:'pCenter',move:'mNone',beat:'.5s',fx:'bolt',col:'#d3262f'},
  cel_crowd:{path:'pCross',move:'mNone',beat:'.5s',fx:'crowd',col:'#17885a'},
  cel_slide:{path:'pSlide',move:'mNone',beat:'.3s',fx:'sparks',col:'#d3262f'},
  cel_fire:{path:'pZig',move:'mNone',beat:'.34s',fx:'fire',col:'#c9a14a'},
  cel_ice:{path:'pCenter',move:'mNone',beat:'.9s',fx:'ice',col:'#f7f4ec'},
  cel_snow:{path:'pWaltz',move:'mNone',beat:'.8s',fx:'snow',col:'#f7f4ec'},
  cel_crown:{path:'pFloat',move:'mNone',beat:'1s',fx:'crown',col:'#c9a14a'}};
if(RUND)for(const k in STYLE)STYLE[k].path=k==='cel_slide'?'pRutsch':'pBleib';
const rnd=(a,b)=>a+Math.random()*(b-a);
const zeiten=RUND?[.60,1.0,1.42,1.48,1.62,1.95,2.2]:[.1,.4,.8,1.1,1.5,1.8,2.1];
function fx(kind,T,ab=0,f=1){
  let h='';
  if(kind==='fire'||kind==='sparks'){const cols=kind==='fire'?['#d3262f','#c9a14a','#efe7d4','#17885a']:['#c9a14a','#f7f4ec'];
    for(let k=0;k<(kind==='fire'?zeiten.length:1);k++){const x=rnd(10,90),y=rnd(20,55),d=kind==='fire'?Math.max(0,(zeiten[k]-ab)/f):rnd(0,T*.7);
      for(let i=0;i<26;i++){const a=Math.random()*Math.PI*2,r=rnd(12,34);h+=`<i style="left:${x}vw;top:${y}vh;width:7px;height:7px;border-radius:50%;background:${cols[i%cols.length]};--dx:${Math.cos(a)*r}vmin;--dy:${Math.sin(a)*r}vmin;animation:fUp 1.1s ${d}s ease-out both"></i>`}}}
  if(kind==='snow'||kind==='ice')for(let i=0;i<60;i++)h+=`<i style="left:${rnd(0,100)}vw;top:0;width:${rnd(5,12)}px;height:${rnd(5,12)}px;border-radius:50%;background:#fff;opacity:${rnd(.5,1)};--dx:${rnd(-20,20)}vw;animation:fFall ${rnd(2,4)}s ${rnd(0,T*.6)}s linear both"></i>`;
  if(kind==='ice')h+=`<i style="inset:0;border:14px solid rgba(247,244,236,.55);animation:fFrost ${T}s ease both"></i>`;
  if(kind==='crowd'){const arms=[];for(let i=0;i<22;i++)arms.push(`<i style="left:${i*4.7}vw;bottom:0;width:4vw;height:${rnd(14,24)}vh;border-radius:2vw 2vw 0 0;background:#2a2c27;animation:fArm ${T}s ${rnd(0,.4)}s ease-in-out both"></i>`);h+=arms.join('')}
  if(kind==='rings')for(let i=0;i<6;i++)h+=`<i style="left:${rnd(15,85)}vw;top:${rnd(35,75)}vh;width:30vmin;height:30vmin;margin:-15vmin;border-radius:50%;border:6px solid var(--c);animation:fRing 1s ${i*T/6}s ease-out both"></i>`;
  if(kind==='beat'){for(let i=0;i<16;i++)h+=`<i style="left:${i*6.25}vw;bottom:0;width:5vw;height:30vh;transform-origin:bottom;background:var(--c);opacity:.22;animation:fEq ${rnd(.35,.6)}s ${rnd(0,.3)}s ease-in-out infinite alternate"></i>`}
  if(kind==='dust')for(let k=0;k<6;k++){const x=rnd(10,85),d=k*T/6+.25;for(let i=0;i<10;i++)h+=`<i style="left:${x+rnd(-3,3)}vw;bottom:5vh;width:${rnd(14,30)}px;height:${rnd(14,30)}px;border-radius:50%;background:rgba(220,200,160,.55);--dx:${rnd(-14,14)}vw;--dy:${rnd(-12,-3)}vh;animation:fUp .9s ${d}s ease-out both"></i>`}
  if(kind==='swirl'){h+=`<i style="left:50%;top:55%;width:0;height:0;animation:fSpin ${T}s linear both">${Array.from({length:14},(_,i)=>`<b style="position:absolute;left:${Math.cos(i/14*6.283)*34}vmin;top:${Math.sin(i/14*6.283)*34}vmin;font-size:${rnd(22,40)}px;color:var(--c);transform:translate(-50%,-50%)">★</b>`).join('')}</i>`}
  if(kind==='bolt'){for(let i=0;i<3;i++)h+=`<i style="left:${[12,70,40][i]}vw;top:0;width:22vw;height:60vh;animation:fBolt ${T}s ${i*.35}s steps(1) both"><svg viewBox="0 0 40 100" style="width:100%;height:100%"><path d="M24 0 L8 46 L20 46 L6 100 L34 38 L21 38 L32 0Z" fill="var(--c)"/></svg></i>`}
  return h;
}
const CROWN=`<svg viewBox="0 0 100 70" style="width:100%"><path d="M8 62 L4 16 L28 38 L50 6 L72 38 L96 16 L92 62Z" fill="#c9a14a" stroke="#7d6126" stroke-width="3"/><circle cx="50" cy="40" r="7" fill="#d3262f"/><circle cx="24" cy="48" r="5" fill="#17885a"/><circle cx="76" cy="48" r="5" fill="#17885a"/><rect x="8" y="56" width="84" height="8" fill="#b48c39"/></svg>`;
function playerLook(pt){
  if(pt.kind==='bot'){const b=BOTS[pt.bot];return{av:b.av,eq:{shirt:b.sh},cel:'cel_fist'}}
  const p=pt.kind==='p'?prof(pt.pid):null,nl=!p&&window.OnBild?.look(pt);if(nl)return{...nl,cel:'cel_fist'};
  return p?{av:p.av,eq:p.eq,cel:p.eq.cel&&p.own.includes(p.eq.cel)?p.eq.cel:'cel_fist'}:{av:{skin:1,hair:'cap',hc:0,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_white'},cel:'cel_nod'};
}
let busy=0;
/* Szene mit der Zahl (js/zahlen.js), danach der gewählte Jubel im selben Fenster. Antippen beendet sofort. */
let szEnde=null;
function szene(pt,cap,sub,sz){
  const L=playerLook(pt),id=L.cel,st=STYLE[id]||STYLE.cel_fist,still=matchMedia('(prefers-reduced-motion: reduce)').matches,TJ=2.05,TG=still?2.4:(sz.art==='sz_180'?3.45:3.15)+TJ;busy=Date.now()+TG*1000;
  szEnde?.();document.getElementById('cheer')?.remove();const d=document.createElement('div');d.id='cheer';d.className='big rund szene';d.setAttribute('aria-hidden','true');
  d.style.cssText=`--T:${TJ}s;--TG:${TG}s;--c:${st.col||'var(--acc)'}`;d.innerHTML='<div class="dim"></div><div class="dancer d3 voll"><div class="body"><canvas></canvas></div></div>';document.body.append(d);
  let m=null,aus=false;const ende=()=>{if(aus)return;aus=true;clearTimeout(uhr);if(szEnde===ende)szEnde=null;d.remove();m?.stop?.()},uhr=setTimeout(ende,(TG+(still?0:2.5))*1000);szEnde=ende;
  // Erst unsichtbar machen, nach dem Loslassen entfernen: so trifft das Antippen keinen Knopf darunter
  d.addEventListener('pointerdown',()=>{d.style.opacity=0;busy=0;setTimeout(ende,400)});d.addEventListener('click',ende);
  const jubel_=()=>{if(aus)return;d.querySelector('.dancer').insertAdjacentHTML('beforebegin',`${fx(st.fx,TJ,.2,1.2)}<div class="cap gold">${esc(cap)}${sub?`<small>${esc(sub)}</small>`:''}</div>`);if(typeof confetti==='function')confetti(st.fx==='fire'?60:120)};
  try{m=A3D.mount(d.querySelector('canvas'),{av:L.av,eq:L.eq,anim:id,mode:'jubel',szene:{...sz,jubel:id,TJ,ruhig:still,jubel_,ende_:ende}})}catch(e){console.warn(e);ende();return false}
  return true}
/* Rückgängig oder Verlassen des Spiels beendet die Szene. Die Auswertung am Matchende gehört noch dazu */
const abbruch=()=>{if(szEnde){szEnde();busy=0}},_undoSz=undo,_goSz=go;
undo=function(){abbruch();return _undoSz.apply(this,arguments)};
go=function(v){if(v!=='game'&&v!=='summary')abbruch();return _goSz.apply(this,arguments)};
window.jubelAus=()=>{abbruch();document.getElementById('cheer')?.remove();busy=0};
window.cheer=function(pt,cap,sub,big,force,sz){
  if(!SET.cheer&&!force)return;
  if(Date.now()<busy&&!force)return;
  if(sz&&RUND&&window.ZAHLEN&&window.A3D&&szene(pt,cap,sub,sz))return;
  const L=playerLook(pt),id=force||L.cel,st=STYLE[id]||STYLE.cel_fist,T=big?(RUND&&A3D_H.JUBEL[id]?.T||3.2):2.2;busy=Date.now()+T*1000;
  document.getElementById('cheer')?.remove();
  const d=document.createElement('div');d.id='cheer';d.className=(big?'big':'short')+(RUND?' rund':'');d.setAttribute('aria-hidden','true');
  d.style.cssText=`--T:${T}s;--path:${st.path};--move:${st.move};--beat:${st.beat};--c:${st.col||'var(--acc)'}`;const d3=!!window.A3D;
  d.innerHTML=`<div class="dim"></div><div class="spot"></div>${fx(st.fx,T)}
    <div class="cap ${big?'gold':''}">${esc(cap)}${sub?`<small>${esc(sub)}</small>`:''}</div>
    <div class="dancer ${d3?'d3':''}"><div class="shadow"></div><div class="body">${d3?'<canvas></canvas>':avatarSvg(L.av,L.eq)}</div>${st.fx==='crown'&&!RUND?`<i style="left:50%;top:-3%;width:40%;animation:fCrown ${T}s ease-out both">${CROWN}</i>`:''}</div>`;
  document.body.append(d);
  if(d3){const c=d.querySelector('.body canvas');try{A3D.mount(c,{av:L.av,eq:L.eq,anim:id,mode:RUND?'jubel':'full'})}catch(e){console.warn(e)}}
  if(big&&typeof confetti==='function')setTimeout(()=>confetti(st.fx==='fire'?60:120),T*400);
  setTimeout(()=>d.remove(),T*1000+80);
};

/* ---------- Auslöser im Spiel ---------- */
const _throw=throwDart;
throwDart=function(d,src){
  const before=G?G.turn.length:0,g0=G;
  _throw.apply(this,arguments);
  if(!G||G!==g0||G.mode!=='x01'||G.turn.length<=before)return;
  jubelFuer(judge())};
// Auch nach einer Korrektur aufrufbar (js/nah.js)
window.jubelFuer=function(j){
  if(!j.done)return;const pt=cur(),last=G.turn[j.used-1]||{};
  if(j.win){const bull=last.n===25&&last.m===2,co=j.sum;
    if(co>=81||bull)setTimeout(()=>cheer(pt,co===170?'Big Fish':co+'',bull?'Bull-Finish':'Checkout',true,undefined,co>=100?{art:'sz_fin',zahl:co}:undefined),250);return}
  if(j.bust)return;
  if(j.sum===180)setTimeout(()=>cheer(pt,'180',pt.name,true,undefined,{art:'sz_180'}),150);
  else if(j.sum>=140)setTimeout(()=>cheer(pt,String(j.sum),pt.name,false),150);
  else if(j.sum>=100)setTimeout(()=>cheer(pt,String(j.sum),pt.name,false),150);
};

/* ---------- Shop, Garderobe, Vorschau, Einstellungen ---------- */
const _prev=itemPreview;
itemPreview=function(it,p){if(it.t!=='cel')return _prev(it,p);const st=STYLE[it.id]||STYLE.cel_fist;
  if(window.A3D){const im=A3D.img(p?.av,p?.eq,'full','',it.id);if(im)return`<div class="cel-prev">${im}</div>`}
  return`<div class="cel-prev" style="--move:${st.move};--beat:${st.beat}"><div class="body">${avatarSvg(p?.av,p?.eq)}</div></div>`};
const _vShop=vShop;
vShop=function(){const h=_vShop();if(h.includes('data-v="cel"'))return h;return h.replace(/(data-v="title"[^>]*>Titel<\/button>)/,`$1<button data-act="shopcat" data-v="cel" aria-pressed="${shopCat==='cel'}">Jubel</button>`)};
const _modal=itemModal;
itemModal=function(id){_modal(id);const i=item(id);if(i?.t!=='cel')return;
  const box=document.querySelector('#modal h2');if(box)box.insertAdjacentHTML('afterend',`<p class="soft" style="margin-top:4px">${esc(i.d||'')}</p><button class="btn-ghost" data-act="celTry" data-id="${id}" style="width:100%;margin:6px 0 8px">Vorschau abspielen</button>`)};
const _vProfile=vProfile;
vProfile=function(){let h=_vProfile();if(profTab!=='ward'||h.includes('<h3>Jubel</h3>'))return h;const p=me();const l=ITEMS.filter(i=>i.t==='cel'&&p.own.includes(i.id));
  return h.replace(/<\/div>\s*$/,`<section class="col" style="gap:8px"><h3>Jubel</h3><div class="shop">${l.map(i=>itemCard(i,p,'')).join('')}</div></section></div>`)};
const _set=settingsModal;
settingsModal=function(){_set();const l=document.querySelector('#modal .list');if(l)l.insertAdjacentHTML('afterbegin',`<button class="li ${SET.cheer?'on':''}" data-act="toggle" data-k="cheer"><div class="grow"><b>Jubel</b><small>Figur tanzt bei 100+, 140+, 180 und großen Finishes</small></div><span class="chip ${SET.cheer?'acc':''}">${SET.cheer?'An':'Aus'}</span></button>`)};
ACT.celTry=el=>{const p=me();closeModal();cheer({kind:'p',pid:p.id,name:p.name},'180',p.name,true,el.dataset.id)};
})();
