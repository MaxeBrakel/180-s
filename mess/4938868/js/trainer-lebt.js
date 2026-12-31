/* 180's: Der Coach lebt. Er grüßt, freut sich, verzieht das Gesicht und geht zum nächsten Feld. Gesprochen wird nie.
   Alles sind fertige Bilder (avatar/coach/lebt, gezeichnet mit tools/coach/lebt.js). Geladen wird nur der gewählte Coach, beim Öffnen des Trainings und nie, während die Kamera im Spiel liest.
   Fehlen die Bilder, bleibt alles wie in js/trainer.js. Solange geworfen wird, wechselt nur ein fertiges Bild. Bewegung gibt es nach dem dritten Pfeil und außerhalb des Wurfs.
   „Leise“: Figur ohne Worte. „Aus“: nichts. Weniger Bewegung: nur ruhige Bilder. Hier wird nichts gespeichert. */
(function(){
// Rahmen [links, oben, breit, hoch] in Anteilen der ganzen Zeichenfläche. k und kz: die Figur in „schau“ und „zeig“ ohne Schatten, f: Fingerspitze
const MASSE={hinnerk:{schau:[0.3236,0.26,0.3455,0.6818],steh:[0.3082,0.2582,0.3609,0.6836],autsch:[0.2736,0.3173,0.4191,0.6245],faust:[0.3,0.24,0.4118,0.7018],zeig:[0.2945,0.2555,0.5818,0.6864],zeigh:[0.2927,0.2545,0.4991,0.6873],zeigo:[0.2927,0.2518,0.4591,0.69],jubel:[0.2673,0.1709,0.46,0.7717],gang:[0.2955,0.2527,0.5396,0.7063],k:[0.3273,0.2636,0.3382,0.6682],kz:[0.2973,0.2591,0.5755,0.6727],f:{zeig:[0.8718,0.5709],zeigh:[0.7855,0.4009],zeigo:[0.7345,0.3482]}},jette:{schau:[0.3073,0.24,0.3791,0.7018],steh:[0.3191,0.2464,0.3318,0.6955],autsch:[0.2873,0.2509,0.4027,0.6909],faust:[0.31,0.2373,0.3845,0.7045],zeig:[0.3264,0.2364,0.5482,0.7055],zeigh:[0.3236,0.2427,0.4636,0.6991],zeigo:[0.32,0.2491,0.4245,0.6927],jubel:[0.3145,0.1291,0.4417,0.8133],gang:[0.3073,0.2291,0.5229,0.7167],k:[0.3109,0.2436,0.3727,0.6882],kz:[0.3291,0.24,0.5427,0.6918],f:{zeig:[0.8709,0.5618],zeigh:[0.7809,0.3882],zeigo:[0.7264,0.3345]}}};
const RUHIG=['schau','steh','autsch','faust','zeig','zeigh','zeigo'],TAKT=1000/12,SP={jubel:5,gang:6},ZL={jubel:3,gang:4};
// Bilder im Bogen „gang“: 0 bis 5 Gruß, dann je zwei zum Zeigen und zum Drehen, ab 14 Gehen
const AB={hebt:6,hebth:8,hebto:10,dreh:12,geh:14},HEB={zeig:'hebt',zeigh:'hebth',zeigo:'hebto'};
const JUBEL={hinnerk:[0,1,2,3,4,5,6,7,8,9,10,11,12,10,11,12,10,11,12],jette:[0,1,2,3,4,5,6,7,8,9,10,10,11,12]},GRUSS={hinnerk:[0,1,2,3,4,5,0,1,2,3,4,5],jette:[0,1,2,3,4,5,5,5,5]};
// Gehen bei 228 px Körperhöhe: px je Schrittfolge (8 Bilder) und px je Sekunde
const GANG={hinnerk:[70,105],jette:[112,165]};
const ruhe=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,typ=()=>Trainer.typ(),an=()=>Trainer.stufe()==='an',da=()=>Trainer.stufe()!=='aus';
const liest=()=>view==='game'&&(Cam.on||!!(window.CamLink?.main?.room&&CamLink.main.st?.armed));

/* Langsames Gerät: Wie lange braucht ein Durchgang der Kamera in der Mitte? Ab 25 ms, oder solange zu wenig gemessen ist, steht der Coach nach dem Pfeil still.
   Dann wechselt nur das fertige Bild. Ohne eigene Kamera (oder wenn ein zweites Handy liest) gibt es nichts zu schonen */
const LANG=25,Dz=[],_loop=Cam.loop;Cam.loop=function(){const t=performance.now(),r=_loop.apply(this,arguments);if(this.on){Dz.push(performance.now()-t);if(Dz.length>60)Dz.shift()}return r};
const langsam=()=>Cam.on&&(Dz.length<20||[...Dz].sort((a,b)=>a-b)[Dz.length>>1]>LANG);

/* ---------- Die Figur: ein Stück, das von Bühne zu Bühne wandert. So sind die Bilder schon entpackt, wenn sie gebraucht werden ---------- */
const FIG={};
function figur(t){const M=MASSE[t],el=document.createElement('div'),I={};el.className='tl '+t;
  const lege=(e,[x,y,w,h])=>Object.assign(e.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'}),neu=n=>{const i=new Image();i.alt='';i.draggable=false;i.decoding='async';i.dataset.q=`avatar/coach/lebt/${t}-${n}.webp`;return i};
  for(const n of RUHIG){const i=I[n]=neu(n);lege(i,M[n]);i.className=n;el.append(i)}
  for(const n in SP){const k=I[n]=document.createElement('div');k.className='tl-bogen';lege(k,M[n]);const i=neu(n);i.style.width=SP[n]*100+'%';i.style.height=ZL[n]*100+'%';k.append(i);el.append(k)}
  let jetzt='';const f={t,M,el,da:false,uhr:0,
    zeige(n,k){const q=n+(k??'');if(q===jetzt)return;for(const m in I)if((m===n)!==I[m].classList.contains('an'))I[m].classList.toggle('an',m===n);if(k!=null)I[n].firstChild.style.transform=`translate(${-k%SP[n]*100/SP[n]}%,${-(k/SP[n]|0)*100/ZL[n]}%)`;jetzt=q},
    halt(){clearTimeout(f.uhr);f.uhr=0;f.nr=(f.nr||0)+1},
    // Bilder nacheinander, je eins im Takt. Danach dann()
    lauf(n,l,dann){f.halt();const nr=f.nr,t0=performance.now();let i=-1;const tick=()=>{if(nr!==f.nr||!el.isConnected)return;const k=(performance.now()-t0)/TAKT|0;if(k>=l.length)return dann?.();if(k!==i)f.zeige(n,l[i=k]);f.uhr=setTimeout(tick,Math.max(8,TAKT-(performance.now()-t0)%TAKT))};tick()},
    nach(ms,g){clearTimeout(f.uhr);const nr=f.nr;f.uhr=setTimeout(()=>{if(nr===f.nr&&el.isConnected)g()},ms)},
    // Die ganze Zeichenfläche so legen, dass die Figur k auf den Rahmen [x,y,Höhe] passt
    passt(k,x,y,h){const w=h/k[3];Object.assign(el.style,{left:x-k[0]*w+'px',top:y-k[1]*w+'px',width:w+'px',height:w+'px'})}};
  // Ein Bild nach dem anderen laden und entpacken. Liest inzwischen die Kamera im Spiel, wartet der Rest, bis das Spiel vorbei ist. So lange steht das ruhige Bild von js/trainer.js da
  f.zeige('schau');f.fertig=(async()=>{await 0;try{for(const i of el.querySelectorAll('img')){while(liest()){if(FIG[t]!==f)return;await new Promise(r=>setTimeout(r,500))}if(FIG[t]!==f)return;i.src=i.dataset.q;await i.decode()}f.da=true}catch{if(FIG[t]===f)delete FIG[t]}})();return f}
// Nur der gewählte Coach bleibt im Speicher
function raeume(ausser){for(const k in FIG)if(k!==ausser){const f=FIG[k];delete FIG[k];f.halt();f.el.remove();for(const i of f.el.querySelectorAll('img'))i.removeAttribute('src')}}
function lade(){const t=typ();raeume(da()?t:'');if(!da()||liest())return null;return FIG[t]||=figur(t)}
const bereit=()=>{const f=FIG[typ()];return f?.da?f:null};

/* ---------- Trainingsseite: Er grüßt einmal, dann zeigt er aufs Feld ---------- */
let gegruesst=0;
function zuletzt(p,n){const h=p?.hist?.find(h=>h.mode==='dfocus'&&String(h.label).startsWith(`Doppel-Fokus · ${n===25?'Bull':'D'+n} `)),z=h&&/^\d+/.exec(h.res);return z?`Zuletzt ${+z[0]} Treffer.`:''}
function training(){if(!da())return raeume('');const S=document.querySelector('.tr-gruss .tr-f'),im=S?.querySelector('img');if(!im||S.querySelector('.tl'))return;const f=lade();if(!f)return;
  const los=()=>{if(!S.isConnected||view!=='train'||f!==FIG[typ()]||!im.offsetHeight)return;const mitten=f.gruss===f.nr&&f.gruss;if(!mitten)f.halt();f.el.className='tl '+f.t;f.el.style.transform='';f.el.style.transition='';
      const lege=()=>f.passt(f.M.kz,im.offsetLeft,im.offsetTop,im.offsetHeight);lege();im.after(f.el);im.style.visibility='hidden';RO?.disconnect();RO?.observe(S);R=lege;if(mitten)return;   // Die Seite wurde beim Grüßen neu gezeichnet (Abgleich mit dem Konto): einfach weitergrüßen
      if(ruhe()||Date.now()-gegruesst<6e5){f.zeige('zeig');return}gegruesst=Date.now();
      const b=document.querySelector('.tr-gruss .tr-blase b'),H=Schritt.heute(me()),z=b&&an()&&!H.satz&&H.m==='dfocus'?zuletzt(me(),H.n):'',alt=b?.innerHTML;
      f.zeige('steh');f.gruss=f.nr;f.nach(250,()=>{f.lauf('gang',[...GRUSS[f.t],AB.hebt,AB.hebt,AB.hebt+1,AB.hebt+1],()=>{f.gruss=0;f.zeige('zeig');if(z)f.nach(900,()=>{b.innerHTML=z;f.nach(2600,()=>{b.innerHTML=alt})})});f.gruss=f.nr})};
  f.da?im.complete&&im.naturalWidth?los():im.addEventListener('load',los,{once:true}):f.fertig.then(()=>f.da&&(im.complete&&im.naturalWidth?los():im.addEventListener('load',los,{once:true})))}
let R=null;const RO=window.ResizeObserver?new ResizeObserver(()=>R?.()):null;

/* ---------- Im Doppel-Fokus ----------
   Pfeil 1 und 2: Treffer Fäuste hoch, daneben höchstens einmal je Aufnahme und nie in zwei Aufnahmen hintereinander das Gesicht verziehen. Nach dem dritten Pfeil: ab zwei Treffern Jubel */
let Z={};
function wurf(){const B=document.querySelector('#play.mit-coach .tr-wurf');if(!B||!G||view!=='game')return;const im=B.querySelector(':scope>img'),f=bereit();if(!im)return;
  if(!f||im.hidden){B.classList.remove('tl-da');if(!f)B.querySelector('.tl')?.remove();return}
  const lege=()=>im.offsetHeight&&f.passt(f.M.k,im.offsetLeft,im.offsetTop,im.offsetHeight);
  if(f.el.parentNode!==B){f.halt();B.querySelector('.tl')?.remove();f.el.className='tl '+f.t;f.el.style.transform='';f.el.style.transition='';im.after(f.el);RO?.disconnect();RO?.observe(B);RO?.observe(im);Z={}}
  R=lege;if(im.complete&&im.naturalWidth){if(!Z.liegt){lege();Z.liegt=1}}else im.addEventListener('load',()=>{lege();Z.liegt=1},{once:true});B.classList.add('tl-da');
  const p=G.ps[0],n=G.o.n,l=G.turn.map(d=>+(d.n===n&&d.m===2)),h=l.reduce((a,b)=>a+b,0),art=G.turn.map(lab).join(),auf=G.t0+':'+p.vis,over=G.over!==null,fertig=!over&&judge().done&&l.length>0;
  const g=(k,a)=>f.el.classList.toggle(k,a);g('nah',!over&&p.vis===9);g('still',langsam());
  if(over){if(Z.auf!=='aus'){const lief=Z.jubelt;Z={auf:'aus',liegt:1};if(!lief){f.halt();g('hoch',false);f.zeige('steh')}}return}
  if(Z.auf!==auf){const neu=Z.spiel!==G.t0;Z={auf,spiel:G.t0,liegt:1,n:0,art:'',sauer:neu?-9:Z.sauer??-9};f.halt();g('hoch',false);f.zeige('schau');
    if(p.vis===9&&!l.length){f.zeige('steh');f.nach(1100,()=>f.zeige('schau'))}}
  if(Z.art===art)return;const dazu=l.length===Z.n+1&&art.startsWith(Z.art);Z.n=l.length;Z.art=art;Z.jubelt=false;f.halt();g('hoch',false);
  if(fertig){if(h>1&&dazu&&!ruhe()&&!langsam()){Z.jubelt=true;g('hoch',true);f.lauf('jubel',JUBEL[f.t])}else if(h)f.zeige('faust');else if(dazu&&p.vis-Z.sauer>1){Z.sauer=p.vis;f.zeige('autsch')}else if(Z.sauer!==p.vis||!dazu)f.zeige('schau');else f.zeige('schau');return}
  if(!dazu){f.zeige('schau');return}
  if(l[l.length-1])f.zeige('faust');else if(p.vis-Z.sauer>1){Z.sauer=p.vis;f.zeige('autsch')}else{f.zeige('schau');return}
  f.nach(850,()=>f.zeige('schau'))}

/* ---------- Nach der Übung: Er geht zum nächsten Feld ----------
   Nur wenn sich das Feld ändert und keine Pause dran ist. Je Übung läuft das einmal, danach steht das Ende da */
let gelaufen=0,BU=null;
const FU=416;   // Fußlinie, die Bühne ist 430 hoch
// Auf welcher Seite der Scheibe liegt das Feld? -1 links, 1 rechts, 0 oben oder unten in der Mitte
const seite=t=>{const x=t===25?0:Trainer.ort(166,Trainer.winkel(t))[0];return x>20?1:x<-20?-1:0};
// b: {W,fh,cx,cy,D}, wo: Seite, auf der er steht. Er steht neben der Scheibe und reicht nur mit der Hand hin. s=-1 zeigt nach links
function platz(f,t,b,wo){const[x,y]=t===25?[0,0]:Trainer.ort(166,Trainer.winkel(t)),k=b.D/452,tx=b.cx+x*k,ty=b.cy+y*k,w=b.fh/f.M.k[3],oben=FU-(f.M.k[1]+f.M.k[3])*w,mitte=f.M.k[0]+f.M.k[2]/2,halb=f.M.k[2]/2*w+2,s=-wo;let gut=null;
  for(const n of['zeig','zeigh','zeigo']){const[fx,fy]=f.M.f[n],X=Math.min(b.W-halb,Math.max(halb,tx-s*((fx-mitte)*w+7))),c=Math.hypot(tx-(X+s*(fx-mitte)*w),ty-(oben+fy*w));if(!gut||c<gut.c)gut={c,s,n,x:X}}return gut}
function schritt(){const E=document.querySelector('.tr-erg');if(!E||E.querySelector('.tl-weg')||!Trainer.mitCoach(G)||G.over===null||!Schritt.leiste(G))return;const p=me(),s=Schritt.naechster(p),alt=G.o.n,neu=s?.m==='dfocus'&&!s.wdh?s.o.n:s?.m==='bobs'?1:0;
  if(!neu||neu===alt||Schritt.amStueck(p)>=150)return;const f=bereit();if(!f)return;
  // Neu gezeichnet, während er geht (Antwort vom Server): dieselbe Bühne weiterverwenden, er geht da weiter, wo er war
  if(BU&&BU.t0===G.t0&&BU.neu===neu&&BU.f===f&&BU.laut===an()&&f.el.closest('.tl-weg')===BU.S){E.querySelector('.tr-bild').before(BU.S);BU.weiter?.();return}
  const S=document.createElement('div');BU={S,t0:G.t0,neu,f,laut:an()};S.className='tr-b tl-weg';S.innerHTML=`<div class="tl-feld"><svg viewBox="-226 -226 452 452" aria-hidden="true">${boardSvg(boardTheme())}${Trainer.ziel(alt)}</svg>${an()?'<div class="tl-blase"><b></b></div>':''}</div>`;E.querySelector('.tr-bild').before(S);
  const F=S.firstChild,sv=F.querySelector('svg'),bl=F.querySelector('b'),H=S.clientHeight,breit=S.clientWidth/H>1.4,sB=seite(neu)||-seite(alt)||1,sA=seite(alt)||-sB,b=breit?{W:688,fh:250,cx:385,cy:182,D:310}:{W:358,fh:205,cx:sB>0?128:230,cy:228,D:220};
  F.style.width=b.W+'px';Object.assign(sv.style,{width:b.D+'px',height:b.D+'px',left:b.cx-b.D/2+'px',top:b.cy-b.D/2+'px'});S.classList.toggle('breit',breit);
  const gr=()=>{const m=Math.min(S.clientHeight/430,S.clientWidth/b.W);F.style.transform=`translateX(-50%) scale(${m})`};gr();RO?.disconnect();RO?.observe(S);R=gr;
  f.halt();f.el.className='tl '+f.t;F.append(f.el);const w=b.fh/f.M.k[3];f.passt(f.M.k,0,FU-b.fh,b.fh);f.el.style.left=-w*(f.M.k[0]+f.M.k[2]/2)+'px';f.el.style.transformOrigin=(f.M.k[0]+f.M.k[2]/2)*100+'% 50%';
  const hin=(x,s,ms)=>{f.el.style.transition=ms?`transform ${ms}ms linear`:'none';f.el.style.transform=`translateX(${x}px) scaleX(${s})`};
  const geh=(x0,x1,s,ms)=>{const t0=performance.now(),D=BU;hin(x1,s,ms);D.weiter=()=>{const k=(performance.now()-t0)/ms;if(k>=1)return;hin(x0+(x1-x0)*k,s);f.el.getBoundingClientRect();hin(x1,s,ms*(1-k))}};
  const A=platz(f,alt,b,sA),B=platz(f,neu,b,sB);
  const sag=t=>{if(bl)bl.innerHTML=t},ziel=n=>{sv.querySelector('.tr-ziel')?.remove();sv.insertAdjacentHTML('beforeend',Trainer.ziel(n))},wort=s.m==='bobs'?'Jetzt alle!':`Jetzt ${neu===25?'Bull':'D'+neu}!`;
  const ende=()=>{hin(B.x,B.s);ziel(neu);sag(wort);f.zeige(B.n)};
  if(ruhe()||gelaufen===G.t0)return ende();gelaufen=G.t0;
  const hb=AB[HEB[A.n]],hb2=AB[HEB[B.n]],P=G.o.v==='p',zwei=s.t!=null&&s.von;hin(A.x,A.s);sag(P?`${G.score} Punkte.`:`${G.score} von 30.`);
  f.lauf('gang',[hb,hb,hb+1,hb+1],()=>{f.zeige(A.n);f.nach(1100,()=>{if(zwei)sag(`${+s.t} von ${+s.von}.`);f.nach(zwei?1700:500,()=>{
    const weg=B.x-A.x,r=Math.sign(weg)||1,[sch,tempo]=GANG[f.t].map(v=>v*b.fh/228),ms=Math.abs(weg)/tempo*1000,N=Math.round(ms/TAKT),dr=AB.dreh;
    const an2=()=>{BU.weiter=null;hin(B.x,B.s);f.lauf('gang',[hb2,hb2,hb2+1,hb2+1],()=>f.zeige(B.n))};
    if(Math.abs(weg)<30){ziel(neu);sag(wort);return an2()}
    hin(A.x,r);f.lauf('gang',[dr,dr+1],()=>{geh(A.x,B.x,r,ms);f.nach2=setTimeout(()=>{if(S.isConnected){ziel(neu);sag(wort)}},Math.min(400,ms/2));
      f.lauf('gang',Array.from({length:N},(_,i)=>AB.geh+Math.floor(i/N*Math.abs(weg)/sch*8)%8),()=>f.lauf('gang',[dr+1,dr],an2))})})})})}

/* ---------- Anschluss ---------- */
const sicher=g=>{try{g()}catch(e){console.warn('Coach',e)}};
const _upd=updPlay;updPlay=function(){const r=_upd.apply(this,arguments);sicher(wurf);return r};
const _go=go;go=function(){const r=_go.apply(this,arguments);if(view==='train')sicher(training);else if(view==='summary')sicher(schritt);if(view!=='summary')BU=null;return r};
// Start ohne den Weg über das Training: nur laden, wenn keine Kamera läuft
const _sg=startGame;startGame=function(m){if(m==='dfocus'&&!Cam.on)sicher(lade);return _sg.apply(this,arguments)};
window.TrainerLebt={langsam,Dz,FIG,lade,platz,seite,zuletzt,MASSE};
if(typeof view!=='undefined'&&view==='train')sicher(training);
})();
