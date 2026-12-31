/* 180's – Jubel: die eigene Figur tanzt bei großen Momenten über den Bildschirm.
   Auslöser (X01): 180, 140+, 100+, seltene Finishes (ab 81 oder Bull-Finish) und der Matchgewinn.
   Jeder Jubel ist ein Gegenstand (Typ "cel"). Je Anlass lässt sich ein eigener festlegen, siehe ANLASS.
   Antippen beendet jeden Jubel sofort. Kamera und Zählen laufen dahinter weiter. */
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
  {id:'cel_konfetti',n:'Konfettikanone',c:'karneval',p:4200,r:2,d:'Ohren zu, Rumms, Kamelle für alle. Eine fängt die Figur mit dem Mund.'},
  {id:'cel_funken',n:'Funkenwirbel',c:'zauber',p:3800,r:1,d:'Malt mit dem Stab ein Funkenband um sich und lässt es oben platzen.'},
  {id:'cel_besen',n:'Besenflug',c:'zauber',p:8000,r:2,d:'Springt auf den Besen, dreht eine Runde und bremst scharf vor der Kamera.'},
  {id:'cel_puff',n:'Verschwunden',c:'zauber',p:10000,r:2,d:'Einwickeln, drehen, weg. Kurz ist die Bühne leer, dann ist die Figur mit einem Knall zurück.'},
  {id:'cel_crown',n:'Krönung',c:'masters',p:15000,r:3,lv:10,d:'Schwebt in die Mitte, eine goldene Krone senkt sich herab.'},
  {id:'cel_tanz',n:'Siegertanz',c:'basis',p:0,r:0,d:'Schritt links, Schritt rechts, Finger zur Decke, Pose halten.'},
  {id:'cel_prost',n:'Prost',c:'basis',p:0,r:0,d:'Krug hoch, kräftiger Schluck, Schaumbart. Auf die nächste Runde.'},
  {id:'cel_trikot',n:'Rückennummer',c:'basis',p:0,r:1,d:'Dreht sich um und zeigt mit beiden Daumen auf den Rücken: Name und Nummer oder das Tier vom Umhang.'},
  {id:'cel_mikro',n:'Letzter Ton',c:'premier',p:0,r:1,d:'Singt die Kneipe zusammen und lässt das Mikro fallen.'},
  {id:'cel_ritt',n:'Pfeilritt',c:'basis',p:0,r:2,d:'Reitet auf einem riesigen Pfeil quer durch den Saal.'},
  {id:'cel_pokal',n:'Pokalkuss',c:'masters',p:0,r:2,d:'Fängt den Pokal, stemmt ihn hoch und gibt ihm einen Kuss.'}];
const RUND=!!window.A3D_H?.rund;
// Beschreibungen für die runde Figur
if(RUND){const D={"cel_fist": "Holt tief aus, reißt die Faust hoch und zieht sie zum Körper.", "cel_nod": "Arme verschränkt, Kinn hoch, drei lässige Nicker.", "cel_jump": "Tief in die Knie, dann ein Hampelmann in der Luft.", "cel_spin": "Drei Drehungen auf einem Bein, am Ende etwas schwindelig.", "cel_flex": "Luft holen, beide Bizeps wachsen, dann plumpst der Bauch zurück.", "cel_crowd": "Hand ans Ohr, dann holt die Figur das ganze Publikum dazu.", "cel_slide": "Rutscht auf den Knien herein und schreit die Freude raus.", "cel_fire": "Rechts zünden, links zünden, dann geht alles auf einmal hoch.", "cel_ice": "Kurz bibbern, kalten Atem über die Hand pusten, eiskalt schauen.", "cel_snow": "Tanzt Walzer im Schnee und verbeugt sich. Nur zur Winter-Gala.", "cel_crown": "Eine Krone fällt auf den Kopf, danach wird würdevoll gewinkt."};for(const c of CELS)c.d=D[c.id]||c.d}
/* Diese kennt der Server erst nach supabase/jubel_neu.sql. Bis dahin gehören sie jedem und bleiben nur in der Figur gespeichert */
const NEU=['cel_tanz','cel_prost','cel_trikot','cel_mikro','cel_ritt','cel_pokal'];
for(const c of CELS)if(!item(c.id))ITEMS.push({...c,t:'cel'});for(const n of NEU){const i=item(n);if(i)i.nurHier=true}
const FREE=['cel_fist','cel_nod',...NEU];
/* ---------- Jubel je Anlass ----------
   Fünf Plätze in av.ju, durch Komma getrennt: immer, 180, hohes Finish, Matchgewinn, ab 100. Leer heißt wie immer, bei ab 100 heißt es abwechselnd */
const ANLASS=[['Immer','Bei allem, was du nicht extra festlegst'],['180','Das Maximum'],['Finish','Hohes Finish oder Bull'],['Sieg','Match gewonnen'],['100+','Aufnahme ab 100 Punkten']];
const plaetze=av=>{const l=typeof av?.ju==='string'?av.ju.split(','):[];return ANLASS.map((_,i)=>item(l[i])?.t==='cel'?l[i]:'')};
const jubelVon=(p,a)=>{const l=plaetze(p.av);return[l[a],l[0],p.eq?.cel].find(x=>x&&p.own.includes(x)&&item(x)?.t==='cel')||'cel_fist'};
/* Abwechselnd: alle eigenen Jubel in gemischter Folge, erst danach wieder von vorn, nie zweimal derselbe hintereinander */
const FOLGE=new Map(),wechsel=(k,own)=>{const L=ITEMS.filter(i=>i.t==='cel'&&own.includes(i.id)).map(i=>i.id),f=FOLGE.get(k)||{l:[],z:''};f.l=f.l.filter(x=>L.includes(x));
  if(!f.l.length){f.l=[...L];for(let i=f.l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[f.l[i],f.l[j]]=[f.l[j],f.l[i]]}if(f.l.length>1&&f.l[0]===f.z)f.l.push(f.l.shift())}
  FOLGE.set(k,f);return f.z=f.l.shift()||'cel_fist'};
function setzen(p,a,id){const l=plaetze(p.av);l[a]=l[a]===id&&a?'':id;const ju=l.join();p.av={...p.av};if(ju===',,,,')delete p.av.ju;else p.av.ju=ju;if(window.figurAblegen)figurAblegen(p);else saveP()}
/* Bestehende und neue Profile bekommen die Gratis-Jubel */
const fix=p=>{if(!p)return p;p.own=p.own||[];for(const f of FREE)if(!p.own.includes(f))p.own.push(f);p.eq=p.eq||{};const im=plaetze(p.av)[0];if(im&&p.own.includes(im))p.eq.cel=im;if(!p.eq.cel)p.eq.cel='cel_fist';return p};
window.celNach=fix;
P.forEach(fix);saveP();
const _np=newProfile;newProfile=function(){return fix(_np.apply(this,arguments))};
if(SET.cheer==null){SET.cheer=true;saveS()}

/* ---------- Bühne ---------- */
const css=`
#cheer{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
#cheer .dim{position:absolute;inset:0;background:radial-gradient(ellipse 85% 60% at 50% 60%,color-mix(in srgb,var(--c) 34%,#22337a),#22337a 52%,#111a48);opacity:.96;animation:chDim var(--T) ease both}
#cheer.short .dim{opacity:.9}
#cheer .kegel{position:absolute;inset:0;animation:chDim var(--T) ease both}
#cheer .kegel::before,#cheer .kegel::after{content:'';position:absolute;top:-6%;width:70vmax;height:125%;transform-origin:50% 0;background:conic-gradient(from 169deg at 50% 0,transparent 0,rgba(255,255,255,.20) 5deg,rgba(255,255,255,.20) 17deg,transparent 22deg);-webkit-mask:linear-gradient(#000,transparent 88%);mask:linear-gradient(#000,transparent 88%);animation:chKegel 2.1s ease-in-out infinite alternate}
#cheer .kegel::before{left:-22vmax}#cheer .kegel::after{right:-22vmax;animation-direction:alternate-reverse;animation-duration:2.6s}
#cheer .cap{position:absolute;left:0;right:0;top:max(7%,env(safe-area-inset-top));text-align:center;font:900 clamp(104px,33vw,230px)/.95 var(--f-disp);text-transform:uppercase;color:#fff;text-shadow:0 .035em 0 var(--c),0 .07em 0 var(--c),0 .10em 0 #121b40;animation:chCap var(--T) cubic-bezier(.2,1.4,.4,1) both}
#cheer .cap.lang{font-size:clamp(76px,22vw,190px)}
#cheer .cap small{display:block;width:max-content;max-width:86vw;margin:.5em auto 0;padding:.16em .7em .22em;border-radius:99px;font:800 clamp(18px,5vw,30px)/1.15 var(--f-body);text-transform:none;letter-spacing:0;color:#121b40;background:var(--c);text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cheer .volk{position:absolute;left:0;right:0;bottom:0;height:min(9vh,84px);animation:chVolk var(--T) ease both}
#cheer .volk svg{position:absolute;left:0;bottom:0;width:100%;height:calc(100% + 40px);overflow:visible}#cheer .volk svg+svg{display:none}
#cheer .volk g{fill:#0b1236;stroke:#0b1236;animation:chHuepf .52s ease-in-out infinite alternate;transform:translateY(calc(8px - var(--laut,0)*14px))}
#cheer .mit{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);min-width:190px;min-height:56px;padding:0 26px;border:0;border-radius:18px;background:#fff;color:#121b40;font:800 24px/1 var(--f-disp);text-transform:none;pointer-events:auto;touch-action:manipulation;box-shadow:0 6px 0 var(--c);animation:chMit .35s .25s cubic-bezier(.2,1.5,.4,1) both;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#cheer .mit:active{translate:0 4px;box-shadow:0 2px 0 var(--c)}#cheer .mit b{color:#dc343c}#cheer .mit b:not(:empty){margin-left:.35em}
#cheer .dancer{position:absolute;left:0;bottom:4vh;width:min(62vw,360px);aspect-ratio:10/11;animation:var(--path) var(--T) cubic-bezier(.45,.05,.4,1) both}
#cheer .body{width:100%;height:100%;transform-origin:50% 90%;animation:var(--move) var(--beat) ease-in-out infinite}
#cheer .body svg{width:100%;height:100%;filter:drop-shadow(0 18px 18px rgba(0,0,0,.55))}
#cheer .shadow{position:absolute;left:15%;right:15%;bottom:-2%;height:7%;border-radius:50%;background:rgba(0,0,0,.45);filter:blur(6px)}
@media(min-aspect-ratio:1/1){#cheer .cap{right:auto;left:3vw;width:min(34vw,calc(50vw - 200px));top:50%;margin-top:-1.1em;font-size:clamp(72px,15vw,210px)}#cheer .cap.lang{font-size:clamp(48px,8.4vw,130px)}#cheer .cap small{max-width:100%}#cheer .mit{left:auto;right:4vw;bottom:max(34px,env(safe-area-inset-bottom));transform:none}#cheer .volk svg{width:50%}#cheer .volk svg+svg{display:block;left:50%}}
@keyframes chKegel{0%{transform:rotate(-24deg)}100%{transform:rotate(20deg)}}
@keyframes chVolk{0%,100%{transform:translateY(110%)}14%,90%{transform:none}}
@keyframes chHuepf{100%{transform:translateY(calc(-2px - var(--laut,0)*26px))}}
@keyframes chMit{0%{opacity:0;scale:.5}100%{opacity:1;scale:1}}
#cheer i{position:absolute;display:block;pointer-events:none}
@keyframes chDim{0%,100%{opacity:0}12%,85%{opacity:1}}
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
#cheer.rund .body{animation:none}#cheer.szene{pointer-events:auto;touch-action:manipulation}#cheer.szene .dim{animation:chDim2 var(--TG) linear both}#cheer.rund .dancer.d3.voll{inset:0;width:100%;height:100%;aspect-ratio:auto;transform:none;animation:chWeg var(--TG) linear both}
#cheer.rw .dim{animation:chDim2 var(--TG) linear both}#cheer.rw .cap{z-index:1}#cheer.auf{pointer-events:auto;touch-action:manipulation}#cheer .cap,#cheer .volk,#cheer .kegel,#cheer i{pointer-events:none}@keyframes chDim2{0%,100%{opacity:0}3%,95%{opacity:1}}@keyframes chWeg{0%,95%{opacity:1}100%{opacity:0}}
@keyframes mNone{0%,100%{transform:none}}
#cheer .dancer.d3{aspect-ratio:3/4;width:min(72vw,420px)}
#cheer .body canvas{width:100%;height:100%;display:block;filter:drop-shadow(0 18px 18px rgba(0,0,0,.55))}
@keyframes fBlase{0%{transform:translateY(0) scale(.5);opacity:0}15%{opacity:.8}100%{transform:translate(var(--dx),-105vh) scale(1.1);opacity:0}}
@keyframes fLinie{0%{transform:translateX(110vw)}100%{transform:translateX(-60vw)}}
@keyframes fNote{0%{transform:translate(0,0) rotate(-14deg) scale(.3);opacity:0}20%{opacity:1}60%{transform:translate(calc(var(--dx)*.6),-22vh) rotate(12deg) scale(1)}100%{transform:translate(var(--dx),-42vh) rotate(-10deg) scale(1);opacity:0}}
@keyframes fBlitz{0%{opacity:0;transform:scale(.2)}20%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.5)}}
@keyframes fPunkt{0%{opacity:.1}50%{opacity:.55}100%{opacity:.1}}
@keyframes fStrahl{100%{transform:translate(-50%,-50%) rotate(60deg)}}
.cel-prev{position:relative;width:100%;height:100%}.cel-prev img{animation:mHover 1.2s ease-in-out infinite}
@keyframes fFrost{0%,100%{opacity:0}20%,80%{opacity:1}}
.cel-prev{width:100%;height:100%;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cel-prev .body{width:70%;transform-origin:50% 90%;animation:var(--move) var(--beat) ease-in-out infinite}
.cel-prev .body svg{width:100%;height:auto}
@media (prefers-reduced-motion: reduce){#cheer .dancer,#cheer .body,.cel-prev .body{animation-duration:0s!important;animation-iteration-count:1!important}#cheer .dancer:not(.voll){left:50%;transform:translateX(-50%)}#cheer .volk g,#cheer .kegel::before,#cheer .kegel::after{animation:none}#cheer i{display:none}#cheer.szene .dim,#cheer.rund .dancer.d3.voll{animation:none!important}}
`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');

/* Art: Weg, Bewegung, Takt, Effekt */
const STYLE={
  cel_fist:{path:'pCross',move:'mNone',beat:'.42s',fx:'rings',col:'#ff6b5e'},
  cel_nod:{path:'pWalk',move:'mNone',beat:'.6s',fx:'beat',col:'#7cc0ff'},
  cel_jump:{path:'pHop',move:'mNone',beat:'.36s',fx:'dust',col:'#ffc44d'},
  cel_spin:{path:'pCenter',move:'mNone',beat:'.7s',fx:'swirl',col:'#c0a4ff'},
  cel_flex:{path:'pCenter',move:'mNone',beat:'.5s',fx:'bolt',col:'#ff6b5e'},
  cel_crowd:{path:'pCross',move:'mNone',beat:'.5s',fx:'crowd',col:'#4fd6a0'},
  cel_slide:{path:'pSlide',move:'mNone',beat:'.3s',fx:'sparks',col:'#ffc44d'},
  cel_fire:{path:'pZig',move:'mNone',beat:'.34s',fx:'fire',col:'#ffc44d'},
  cel_ice:{path:'pCenter',move:'mNone',beat:'.9s',fx:'ice',col:'#a9defa'},
  cel_snow:{path:'pWaltz',move:'mNone',beat:'.8s',fx:'snow',col:'#dcecff'},
  cel_konfetti:{path:'pCenter',move:'mPump',beat:'.6s',fx:'crowd',col:'#ffd23c'},
  cel_funken:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#ffc65a'},cel_besen:{path:'pCross',move:'mSway',beat:'.6s',fx:'fahrt',col:'#ff9a5a'},cel_puff:{path:'pCenter',move:'mSpin',beat:'.8s',fx:'',col:'#b49cff'},
  cel_crown:{path:'pFloat',move:'mNone',beat:'1s',fx:'crown',col:'#ffc44d'},
  cel_tanz:{path:'pCross',move:'mSway',beat:'.7s',fx:'disko',col:'#4fd6a0'},cel_prost:{path:'pWalk',move:'mPump',beat:'.8s',fx:'blasen',col:'#ffc44d'},cel_trikot:{path:'pCenter',move:'mSpin',beat:'1.6s',fx:'fotos',col:'#7cc0ff'},
  cel_mikro:{path:'pWalk',move:'mSway',beat:'.8s',fx:'noten',col:'#c0a4ff'},cel_ritt:{path:'pCross',move:'mSway',beat:'.5s',fx:'fahrt',col:'#ff6b5e'},cel_pokal:{path:'pFloat',move:'mHover',beat:'1s',fx:'gold',col:'#ffd45e'},
  cel_drei:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#ffd45e'},cel_leinen:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#7cc0ff'},cel_platten:{path:'pCenter',move:'mSway',beat:'.7s',fx:'noten',col:'#c0a4ff'},cel_kissen:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#ffb0a0'},cel_hammer:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#ffc44d'},cel_kufen:{path:'pCenter',move:'mSway',beat:'.7s',fx:'ice',col:'#a9defa'},cel_bienen:{path:'pCenter',move:'mSway',beat:'.7s',fx:'',col:'#ffd23c'},cel_limbo:{path:'pCenter',move:'mSway',beat:'.7s',fx:'disko',col:'#4fd6a0'}};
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
  if(kind==='rings')for(let i=0;i<6;i++)h+=`<i style="left:${rnd(15,85)}vw;top:${rnd(35,75)}vh;width:30vmin;height:30vmin;margin:-15vmin;border-radius:50%;border:5px solid var(--c);opacity:0;animation:fRing 1s ${i*T/6}s ease-out both"></i>`;
  if(kind==='beat'){for(let i=0;i<16;i++)h+=`<i style="left:${i*6.25}vw;bottom:0;width:5vw;height:30vh;transform-origin:bottom;background:var(--c);opacity:.22;animation:fEq ${rnd(.35,.6)}s ${rnd(0,.3)}s ease-in-out infinite alternate"></i>`}
  if(kind==='dust')for(let k=0;k<6;k++){const x=rnd(10,85),d=k*T/6+.25;for(let i=0;i<10;i++)h+=`<i style="left:${x+rnd(-3,3)}vw;bottom:5vh;width:${rnd(14,30)}px;height:${rnd(14,30)}px;border-radius:50%;background:rgba(220,200,160,.55);--dx:${rnd(-14,14)}vw;--dy:${rnd(-12,-3)}vh;animation:fUp .9s ${d}s ease-out both"></i>`}
  if(kind==='swirl'){h+=`<i style="left:50%;top:55%;width:0;height:0;animation:fSpin ${T}s linear both">${Array.from({length:14},(_,i)=>`<b style="position:absolute;left:${Math.cos(i/14*6.283)*34}vmin;top:${Math.sin(i/14*6.283)*34}vmin;font-size:${rnd(22,40)}px;color:var(--c);transform:translate(-50%,-50%)">★</b>`).join('')}</i>`}
  if(kind==='blasen')for(let i=0;i<26;i++){const g=rnd(8,26);h+=`<i style="left:${rnd(0,100)}vw;bottom:-4vh;width:${g}px;height:${g}px;border-radius:50%;background:rgba(255,216,120,.35);border:2px solid rgba(255,240,200,.75);--dx:${rnd(-6,6)}vw;animation:fBlase ${rnd(1.5,2.8)}s ${rnd(0,T*.6)}s ease-in both"></i>`}
  if(kind==='fahrt')for(let i=0;i<22;i++)h+=`<i style="left:0;top:${rnd(24,88)}vh;width:${rnd(14,46)}vw;height:${rnd(3,8)}px;border-radius:9px;background:${i%3?'rgba(255,255,255,.34)':'var(--c)'};animation:fLinie ${rnd(.34,.7)}s ${rnd(0,T*.8)}s linear 3 both"></i>`;
  if(kind==='noten'){const N=['M9 3V15.2A3.6 3 0 1 0 11 18V7L19 5V13.2A3.6 3 0 1 0 21 16V1Z','M10 2V16A4 3.2 0 1 0 12 18.6V8Q18 9 17 15Q21 8 12 2Z'];for(let i=0;i<14;i++){const g=rnd(30,54),l=i%2;h+=`<i style="left:${l?rnd(58,88):rnd(6,34)}vw;top:${rnd(48,66)}vh;width:${g}px;height:${g}px;--dx:${l?rnd(0,12):rnd(-12,0)}vw;animation:fNote 1.5s ${i*T/18}s ease-out both"><svg viewBox="0 0 24 24" style="width:100%;height:100%"><path d="${N[i%2]}" fill="${i%3?'#fff':'var(--c)'}"/></svg></i>`}}
  if(kind==='fotos')for(let i=0;i<16;i++)h+=`<i style="left:${rnd(2,96)}vw;top:${rnd(24,74)}vh;width:70px;height:70px;margin:-35px;background:radial-gradient(circle,#fff 0 9%,rgba(255,255,255,.55) 16%,transparent 62%);animation:fBlitz .38s ${rnd(.5,T*.72)}s ease-out both"></i>`;
  if(kind==='disko'){const F=['#ffc44d','#4fd6a0','#7cc0ff','#c0a4ff'];for(let i=0;i<34;i++){const g=rnd(16,46);h+=`<i style="left:${rnd(0,98)}vw;top:${rnd(0,86)}vh;width:${g}px;height:${g}px;border-radius:50%;background:${F[i%4]};animation:fPunkt .72s ${(i%4)*.18}s ease-in-out infinite both"></i>`}}
  if(kind==='gold'){h+=`<i style="left:50%;top:52%;width:190vmax;height:190vmax;transform:translate(-50%,-50%);background:repeating-conic-gradient(rgba(255,212,94,.22) 0 9deg,transparent 9deg 20deg);-webkit-mask:radial-gradient(#000 12%,transparent 46%);mask:radial-gradient(#000 12%,transparent 46%);animation:fStrahl ${T}s linear both"></i>`;for(let i=0;i<40;i++)h+=`<i style="left:${rnd(0,100)}vw;top:0;width:${rnd(5,11)}px;height:${rnd(9,17)}px;background:${i%3?'#ffc44d':'#fff3cf'};--dx:${rnd(-14,14)}vw;animation:fFall ${rnd(1.6,3)}s ${rnd(.3,T*.6)}s linear both"></i>`}
  if(kind==='bolt'){for(let i=0;i<3;i++)h+=`<i style="left:${[12,70,40][i]}vw;top:0;width:22vw;height:60vh;animation:fBolt ${T}s ${i*.35}s steps(1) both"><svg viewBox="0 0 40 100" style="width:100%;height:100%"><path d="M24 0 L8 46 L20 46 L6 100 L34 38 L21 38 L32 0Z" fill="var(--c)"/></svg></i>`}
  return h;
}
const CROWN=`<svg viewBox="0 0 100 70" style="width:100%"><path d="M8 62 L4 16 L28 38 L50 6 L72 38 L96 16 L92 62Z" fill="#c9a14a" stroke="#7d6126" stroke-width="3"/><circle cx="50" cy="40" r="7" fill="#d3262f"/><circle cx="24" cy="48" r="5" fill="#17885a"/><circle cx="76" cy="48" r="5" fill="#17885a"/><rect x="8" y="56" width="84" height="8" fill="#b48c39"/></svg>`;
function playerLook(pt,a=0){
  if(pt.kind==='bot'){const b=BOTS[pt.bot];return{av:b.av,eq:{shirt:b.sh},cel:'cel_fist'}}
  // Gegner im Onlinespiel: seine Jubelwahl kommt mit der Figur, geprüft in cleanAv
  const p=pt.kind==='p'?prof(pt.pid):null,nl=!p&&window.OnBild?.look(pt);if(nl){const l=plaetze(nl.av);return{...nl,cel:l[a]||(a===4?wechsel('n'+pt.name,[...FREE,...l]):l[0])||'cel_fist'}}
  return p?{av:p.av,eq:p.eq,cel:a===4&&!plaetze(p.av)[4]?wechsel(p.id,p.own):jubelVon(p,a)}:{...Gaeste.figur(pt),cel:'cel_nod'};
}
/* Publikum als Schattenriss am unteren Rand. --laut (0 bis 1) hebt es an */
const volk=(()=>{let h='';for(let i=0;i<17;i++){const x=i*25+(i*7%5)*2,k=.85+(i*5%4)*.1,l=i%3?-.5-(i%4)*.12:-.15,q=i%4?.45+(i%3)*.14:.12;const arm=w=>`<path d="M${x+Math.sign(w)*7} 58Q${x+Math.sign(w)*13} 44 ${(x+Math.sin(w)*34*k).toFixed(1)} ${(58-Math.cos(w)*44*k).toFixed(1)}" fill="none" stroke-width="7" stroke-linecap="round"/>`;h+=`<g style="animation-delay:-${(i*37%52)/100}s"><circle cx="${x}" cy="48" r="${(9*k).toFixed(1)}"/><path d="M${x-14} 110V72Q${x-14} 58 ${x} 58Q${x+14} 58 ${x+14} 72V110Z" stroke="none"/>${arm(l)}${arm(q)}</g>`}const g=`<svg viewBox="0 0 400 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${h}</svg>`;return`<div class="volk">${g+g}</div>`})();
const titel=(cap,sub)=>`<div class="cap${String(cap).length>3?' lang':''}">${esc(cap)}${sub?`<small>${esc(sub)}</small>`:''}</div>`;
const MIT='<button class="mit" type="button" tabindex="-1">Mitjubeln <b></b></button>',still_=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Mitjubeln: jeder Tipp lässt die Figur hüpfen, das Publikum aufstehen und Funken fliegen. Die Dauer ändert sich dadurch nie */
function mitmachen(d,m){let n=0;return e=>{n++;const b=d.querySelector('.mit');b.querySelector('b').textContent=n;m()?.hopsen?.();d.querySelector('.volk')?.style.setProperty('--laut',Math.min(1,n/10));try{navigator.vibrate?.(12)}catch{}if(n%3===1&&typeof sfx==='function')sfx('hit');
  if(still_())return;const q=b.getBoundingClientRect(),F=['var(--c)','#fff','#ff6b5e','#7cc0ff'];let h='';for(let i=0;i<9;i++){const a=-Math.PI*(.12+.76*i/8),w=rnd(16,30);h+=`<i style="left:${q.left+q.width/2}px;top:${q.top}px;width:9px;height:9px;border-radius:${i%2?50:2}%;background:${F[i%4]};--dx:${Math.cos(a)*w}vmin;--dy:${Math.sin(a)*w*1.3}vmin;animation:fUp .6s ease-out both"></i>`}
  const s=document.createElement('div');s.innerHTML=h;d.append(s);setTimeout(()=>s.remove(),650)}}
let busy=0,szEnde=null;
/* Gemeinsames Fenster für alles: baut auf, räumt auf. Es ist nie mehr als eines offen */
function fenster(klasse,stil,html,ms,gross){
  szEnde?.();document.getElementById('cheer')?.remove();const d=document.createElement('div');d.id='cheer';d.className=klasse+(RUND?' rund':'');d.setAttribute('aria-hidden','true');d.style.cssText=stil;d.innerHTML=html;document.body.append(d);
  const w={d,m:null,aus:false};let uhr=0;const taste=()=>ende(),durch=()=>{busy=0;ende()};
  function ende(){if(w.aus)return;w.aus=true;clearTimeout(uhr);if(szEnde===ende)szEnde=null;removeEventListener('keydown',taste,true);removeEventListener('pointerdown',durch,true);d.remove();w.m?.stop?.()}
  w.ende=szEnde=ende;uhr=setTimeout(ende,ms);const mach=mitmachen(d,()=>w.m);
  // Großer Jubel: erst unsichtbar machen, nach dem Loslassen entfernen, so trifft das Antippen keinen Knopf darunter. Kurzer Jubel: der Tipp beendet ihn und gilt sofort für das Spiel
  if(gross){d.classList.add('auf');d.addEventListener('pointerdown',e=>{if(e.target.closest('.mit'))return mach(e);d.style.opacity=0;busy=0;setTimeout(ende,400)});d.addEventListener('click',e=>{if(!e.target.closest('.mit'))ende()});addEventListener('keydown',taste,true)}
  else addEventListener('pointerdown',durch,true);
  return w}
/* Ton zum Jubel: JUBEL.id.ton ist eine Liste aus Zeit und Geräusch (js/caller.js). Gefragt wird die Uhr der Bühne, so passt er auch, wenn das Gerät ruckelt.
   zeit rechnet die Uhr der Bühne in die Zeit des Jubels um */
function klang(w,id,zeit=t=>t){const L=RUND&&A3D_H.JUBEL[id]?.ton;if(!L||still_())return;let i=0;const u=setInterval(()=>{if(w.aus||i>=L.length||!w.m)return clearInterval(u);const t=zeit(w.m.uhr());while(i<L.length&&L[i][0]<=t){const[z,k]=L[i++];if(t-z<.3&&typeof sfx==='function')sfx(k)}},40)}
/* Szene mit der Zahl (js/zahlen.js), danach der gewählte Jubel im selben Fenster */
function szene(pt,cap,sub,sz,a){
  const L=playerLook(pt,a),id=L.cel,st=STYLE[id]||STYLE.cel_fist,still=still_(),TJ=2.05,TT=ZAHLEN.dauer[sz.art]+TJ-ZAHLEN.titelAb[sz.art],TG=still?2.4:ZAHLEN.dauer[sz.art]+TJ;busy=Date.now()+TG*1000;
  const w=fenster('big szene',`--T:${TT}s;--TG:${TG}s;--c:${st.col}`,'<div class="dim"></div><div class="dancer d3 voll"><div class="body"><canvas></canvas></div></div>',(TG+(still?0:2.5))*1000,true),d=w.d;
  const jubel_=()=>{if(w.aus)return;d.querySelector('.dancer').insertAdjacentHTML('beforebegin',`<div class="kegel"></div>${fx(st.fx,TT,.2,1.2)}${titel(cap,sub)}`);d.insertAdjacentHTML('beforeend',volk+MIT);if(typeof confetti==='function')confetti(st.fx==='fire'?60:120)};
  try{w.m=A3D.mount(d.querySelector('canvas'),{av:L.av,eq:L.eq,anim:id,mode:'jubel',buehne:st.col,szene:{...sz,jubel:id,TJ,ruhig:still,jubel_,ende_:w.ende}});klang(w,id,t=>.2+(t-ZAHLEN.dauer[sz.art])*1.2)}catch(e){console.warn(e);w.ende();return false}
  return true}
/* Abflug (js/abflug-szenen.js, wann: js/abflug.js): der Werfer befördert die anderen aus dem Bild. Kurz mitten im Spiel, lang am engen Spielende */
const rauswurf=window.rauswurf=function(pt,andere,cap,sub,art,kurz,a){
  const L=playerLook(pt,a),st=STYLE[L.cel]||STYLE.cel_fist,still=still_()||RAUSWURF.grenze<1,TG=still?Math.min(2.4,kurz||9):RAUSWURF.dauer(art,kurz),TT=TG-RAUSWURF.titelAb(art,kurz)*(still?0:1);busy=Date.now()+TG*1000;
  const w=fenster(kurz?'short rw':'big szene rw',`--T:${TT}s;--TG:${TG}s;--c:${st.col}`,'<div class="dim"></div><div class="dancer d3 voll"><div class="body"><canvas></canvas></div></div>',(TG+(still?0:2.5))*1000,!kurz),d=w.d;
  const jubel_=()=>{if(w.aus)return;d.querySelector('.dancer').insertAdjacentHTML('beforebegin',`<div class="kegel"></div>${titel(cap,sub)}`);d.insertAdjacentHTML('beforeend',volk);if(!kurz&&typeof confetti==='function')confetti(90)};
  try{w.m=A3D.mount(d.querySelector('canvas'),{av:L.av,eq:L.eq,andere:andere.slice(0,Math.max(1,RAUSWURF.grenze)).map(q=>q.bild||playerLook(q)),anim:L.cel,mode:'jubel',buehne:st.col,takt:true,szene:{art:'rw_'+art,kurz,ruhig:still,jubel_,ende_:w.ende}})}catch(e){console.warn(e);w.ende();return false}
  return true};
/* Rückgängig oder Verlassen des Spiels beendet den Jubel. Die Auswertung am Matchende gehört noch dazu */
let siegT=0;const abbruch=()=>{clearTimeout(siegT);siegT=0;if(szEnde){szEnde();busy=0}},_undoSz=undo,_goSz=go;
undo=function(){abbruch();return _undoSz.apply(this,arguments)};
go=function(v){if(v!=='game'&&v!=='summary')abbruch();return _goSz.apply(this,arguments)};
window.jubelAus=()=>{abbruch();document.getElementById('cheer')?.remove();busy=0};
/* anlass: 1 180, 2 Finish, 3 Match gewonnen, 4 Aufnahme ab 100. force spielt einen bestimmten Jubel (Vorschau) */
window.cheer=function(pt,cap,sub,big,force,sz,anlass){
  if(!SET.cheer&&!force)return;
  if(Date.now()<busy&&!force)return;document.querySelectorAll('.flash').forEach(e=>e.remove());   // die Figur bringt die Zahl selbst mit
  const a=anlass??(cap==='180'?1:big?2:4);
  // Abflug: Die anderen fliegen aus dem Bild. Klappt das nicht, kommt der gewohnte Jubel
  if(sz?.rw){const q=sz.rw;try{if(RUND&&window.RAUSWURF&&window.A3D&&rauswurf(pt,q.andere.map(i=>typeof i==='number'?sz.spiel.ps[i]:i),cap,sub,q.art,q.kurz&&(big?2.5:2.2),a))return}catch(e){console.warn('Abflug',e)}sz=sz.sonst}
  if(sz&&RUND&&window.ZAHLEN&&window.A3D&&szene(pt,cap,sub,sz,a))return;
  const L=playerLook(pt,a),id=force||L.cel,st=STYLE[id]||STYLE.cel_fist,J=RUND?A3D_H.JUBEL[id]:null,T=big?J?.T||3.2:2.2,still=still_(),d3=!!window.A3D,voll=d3&&RUND;busy=Date.now()+T*1000;
  const w=fenster(big?'big':'short',`--T:${T}s;--TG:${T}s;--path:${st.path};--move:${st.move};--beat:${st.beat};--c:${st.col}`,`<div class="dim"></div><div class="kegel"></div>${fx(st.fx,T,big?0:.1,big?1:1.25)}${titel(cap,sub)}
    <div class="dancer ${d3?'d3':''} ${voll?'voll':''}"><div class="shadow"></div><div class="body">${d3?'<canvas></canvas>':avatarSvg(L.av,L.eq)}</div>${st.fx==='crown'&&!RUND?`<i style="left:50%;top:-3%;width:40%;animation:fCrown ${T}s ease-out both">${CROWN}</i>`:''}</div>${volk}${big?MIT:''}`,T*1000+80,big);
  // Kurzer Jubel: etwas schneller, damit der Höhepunkt immer zu sehen ist
  if(d3)try{w.m=A3D.mount(w.d.querySelector('.body canvas'),{av:L.av,eq:L.eq,anim:id,mode:RUND?'jubel':'full',buehne:st.col,ruhig:still,tempo:big?1:1.25,ab:big?0:.1});klang(w,id)}catch(e){console.warn(e)}
  if(big&&typeof confetti==='function')setTimeout(()=>{if(!w.aus)confetti(st.fx==='fire'?60:120)},T*400);
};
window.JubelFarbe=id=>(STYLE[id]||STYLE.cel_fist).col;

/* ---------- Auslöser im Spiel ---------- */
// Beim Sieg läuft erst die Restzahl auf null (js/runter.js), dann kommt sofort die Bühne
const SIEG_AB=700,gleich=f=>{clearTimeout(siegT);siegT=setTimeout(()=>{siegT=0;f()},SIEG_AB)};window.jubelKommt=()=>!!siegT;window.jubelGleich=gleich;   // Berichtigen, Rückgängig und Verlassen nehmen auch den Jubel weg, der erst noch kommt
// Die Bühne wird einmal vorbereitet, nach der ersten Aufnahme oder sobald ein Finish möglich ist, am Anfang einer Aufnahme, wenn noch keiner wirft
let warmT=0;const _updW=updPlay;
updPlay=function(){const r=_updW.apply(this,arguments);
  if(RUND&&SET.cheer&&!warmT&&!still_()&&view==='game'&&G?.over===null&&G.mode==='x01'&&!G.turn.length&&(cur().rem<=230||G.log.length>0)&&A3D?.vorwaermen){warmT=setTimeout(()=>{warmT=0;if(view!=='game'||!G||document.getElementById('cheer')||document.getElementById('pcStage'))return;const L=playerLook(cur(),2);A3D.vorwaermen({av:L.av,eq:L.eq,anim:L.cel,buehne:JubelFarbe(L.cel)})},250)}
  return r};
const _throw=throwDart;
throwDart=function(d,src){
  const before=G?G.turn.length:0,g0=G;
  _throw.apply(this,arguments);
  if(!G||G!==g0||G.turn.length<=before)return;if(G.mode==='cricket')return void window.Abflug?.cricket(judge());if(G.mode!=='x01')return;
  jubelFuer(judge())};
// Auch nach einer Korrektur aufrufbar (js/nah.js)
window.jubelFuer=function(j){
  if(!j.done)return;const pt=cur(),last=G.turn[j.used-1]||{},g=G,A=j.bust?null:window.Abflug?.plan(j)||null,rw=sonst=>A?{rw:A,spiel:g,sonst}:sonst;
  if(j.win){const bull=last.n===25&&last.m===2,co=j.sum,o=G.o,p=pt,match=G.ps.length>1&&p.legs+1>=(o.legs||1)&&(!o.sets||(p.sets||0)+1>=o.sets),a=match?3:2;
    if(co>=81||bull)gleich(()=>cheer(pt,co===170?'Big Fish':co+'',match?'Match gewonnen':bull?'Bull-Finish':'Checkout',true,undefined,rw(co>=100?{art:co===170&&window.FISCH?'sz_fisch':'sz_fin',zahl:co}:undefined),a));
    else if(match&&pt.kind!=='bot')gleich(()=>cheer(pt,'Sieg',pt.name,true,undefined,rw(),3));return}
  if(j.bust)return;
  if(j.sum===180)setTimeout(()=>cheer(pt,'180',pt.name,true,undefined,rw({art:'sz_180'})),150);
  else if(j.sum>=100)setTimeout(()=>cheer(pt,String(j.sum),pt.name,false,undefined,rw()),150);
};

/* ---------- Shop, Garderobe, Vorschau, Einstellungen ---------- */
const _prev=itemPreview;
itemPreview=function(it,p){if(it.t!=='cel')return _prev(it,p);const st=STYLE[it.id]||STYLE.cel_fist;
  if(window.A3D){const im=A3D.img(p?.av,p?.eq,'full','',it.id);if(im)return`<div class="cel-prev">${im}</div>`}
  return`<div class="cel-prev" style="--move:${st.move};--beat:${st.beat}"><div class="body">${avatarSvg(p?.av,p?.eq)}</div></div>`};
const gilt=(p,a,id)=>a?plaetze(p.av)[a]===id:jubelVon(p,0)===id;
/* Deine Jubel: vier farbige Kacheln, eine je Anlass */
const tafel=p=>`<section class="ju-tafel"><h3>Dein Jubel je Anlass</h3><div>${[1,2,3,4].map(a=>{const id=jubelVon(p,a);return`<button data-act="celWahl" data-i="${a}" class="ju-${a}"><span>${itemPreview(item(id),p)}</span><b>${ANLASS[a][0]}</b><small>${a===4&&!plaetze(p.av)[4]?'Abwechselnd':esc(item(id).n)}</small></button>`}).join('')}</div></section><button class="ab-tafel" data-act="abflug"><b>Abflug</b><small>Der andere fliegt aus dem Bild. Alle ansehen</small></button>`;
const _vShop=vShop;
vShop=function(){let h=_vShop();if(shopCat==='cel')h=h.replace('<div class="shop">',()=>tafel(me())+'<div class="shop">');if(h.includes('data-v="cel"'))return h;return h.replace(/(data-v="title"[^>]*>Titel<\/button>)/,`$1<button data-act="shopcat" data-v="cel" aria-pressed="${shopCat==='cel'}">Jubel</button>`)};
const _modal=itemModal;
itemModal=function(id){_modal(id);const i=item(id);if(i?.t!=='cel')return;
  const box=document.querySelector('#modal h2');if(box)box.insertAdjacentHTML('afterend',`<p class="soft" style="margin-top:4px">${esc(i.d||'')}</p><div class="ju-knopf"><button data-act="celTry" data-id="${id}">Im Spiel ansehen</button><button data-act="celTempo" aria-pressed="false">Zeitlupe</button></div>${me().own.includes(id)?`<div class="ju-fuer" role="group" aria-label="Nimm ihn für"><span>Nimm ihn für</span>${ANLASS.map((A,k)=>`<button data-act="celFuer" data-i="${k}" data-id="${id}" aria-pressed="${gilt(me(),k,id)}">${A[0]}</button>`).join('')}</div>`:''}`);
  // Der Knopf Anlegen wäre hier doppelt
  if(me().own.includes(id))document.querySelector('#modal .buybar')?.remove()};
const _vProfile=vProfile;
vProfile=function(){let h=_vProfile();if(profTab!=='ward'||h.includes('<h3>Jubel</h3>'))return h;const p=me();const l=ITEMS.filter(i=>i.t==='cel'&&p.own.includes(i.id));
  return h.replace(/<\/div>\s*$/,`<section class="col" style="gap:8px"><h3>Jubel</h3><div class="shop">${l.map(i=>itemCard(i,p,'')).join('')}</div></section></div>`)};
const _set=settingsModal;
settingsModal=function(){_set();const l=document.querySelector('#modal .list');if(l)l.insertAdjacentHTML('afterbegin',`<button class="li ${SET.cheer?'on':''}" data-act="toggle" data-k="cheer"><div class="grow"><b>Jubel</b><small>Figur feiert ab 100 Punkten, bei 180, großen Finishes und Siegen</small></div><span class="chip ${SET.cheer?'acc':''}">${SET.cheer?'An':'Aus'}</span></button><button class="li" data-act="abflug"><div class="grow"><b>Abflug</b><small>Ist es knapp, fliegt der andere aus dem Bild</small></div><span class="chev">${ICON('chevron-right',20)}</span></button>`)};
ACT.celTry=el=>{const p=me();closeModal();cheer({kind:'p',pid:p.id,name:p.name},'180',p.name,true,el.dataset.id)};
/* Anlegen: neue Jubel kennt der Server noch nicht, sie werden mit der Figur gespeichert */
const _equip=ACT.equip;ACT.equip=el=>{const i=item(el.dataset.id),p=me();if(i?.t!=='cel'||!p?.own.includes(i.id))return _equip(el);const l=plaetze(p.av);p.eq.cel=i.id;if(l[0]!==i.id)setzen(p,0,i.id);return _equip(el)};
ACT.celFuer=el=>{const p=me(),a=+el.dataset.i,id=el.dataset.id;if(!p.own.includes(id)||!ANLASS[a])return;if(a)setzen(p,a,id);else ACT.equip({dataset:{id}});if(!$('modal').hidden){if(el.dataset.w){closeModal();go(view)}else document.querySelectorAll('#modal .ju-fuer button').forEach(b=>b.setAttribute('aria-pressed',gilt(p,+b.dataset.i,id)))}};
ACT.celLeer=el=>{const p=me(),a=+el.dataset.i,l=plaetze(p.av);if(a&&l[a])setzen(p,a,l[a]);closeModal();go(view)};
ACT.celTempo=el=>{const m=window.celSchau;if(!m)return;const an=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',an);const t=m.uhr();m.tempo=an?.35:1;m.play(m.anim,t)};
/* Auswahl für einen Anlass: nur was dir gehört */
ACT.celWahl=el=>{const p=me(),a=+el.dataset.i,l=plaetze(p.av),A=ANLASS[a];if(!A)return;const L=ITEMS.filter(i=>i.t==='cel'&&p.own.includes(i.id));
  openModal(`<h2>Jubel für ${esc(A[0])}</h2><p class="soft" style="margin:4px 0 14px">${esc(A[1])}.${a===4?' Lass sie wechseln oder nimm einen, der immer kommt.':''}</p>${a?`<button class="btn-ghost ju-wie" data-act="celLeer" data-i="${a}" aria-pressed="${!l[a]}">${a===4?'Abwechselnd, jedes Mal ein anderer':'Wie immer: '+esc(item(jubelVon(p,0)).n)}</button>`:''}<div class="ju-wahl">${L.map(i=>`<button data-act="celFuer" data-w="1" data-i="${a}" data-id="${i.id}" aria-pressed="${gilt(p,a,i.id)}" style="--c:${STYLE[i.id]?.col}"><span>${itemPreview(i,p)}</span><b>${esc(i.n)}</b></button>`).join('')}</div>`)};
})();
