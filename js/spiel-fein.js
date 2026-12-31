/* 180's Spielansicht, Feinschliff (Entwurf Juri, gehört zu css/spiel-fein.css). Nur Darstellung:
   1. Wer wirft, bekommt die breitere Karte. Ab drei Spielern steht er links groß, die anderen untereinander rechts.
   2. Eine Pfeilreihe: Das leere Feld zeigt das Ziel, nach dem Wurf den Treffer. Die Zeile darüber sagt nur noch, was danach kommt.
   3. Die letzte Aufnahme bleibt an festem Platz stehen, mit „Stimmt nicht“. */
(()=>{
const ruhig=matchMedia('(prefers-reduced-motion:reduce)'),
  platz=matchMedia('(min-width:700px) and (min-height:560px), (orientation:portrait) and (min-height:601px)'),DAUER=280,UM=480;
let W=null,FRAGE=false;   // FRAGE: über „Stimmt nicht“ zurückgeholt, die Zeile sagt, wie es weitergeht
function karten(p,sc){
  const n=G.ps.length,k=String(G.online?.gid||G.t0),viele=n>2&&G.mode==='x01'&&platz.matches&&!$('pad');
  p.classList.toggle('fein',G.mode==='x01'||G.mode==='cricket'&&n>1);p.classList.toggle('fein3',viele);p.classList.toggle('fein-viele',n>2);p.classList.toggle('feintab',G.mode==='cricket'&&n>1&&!(n>2&&quer.matches));
  const start=Reihe.start(),vorn=(G.cur-start+n)%n;sc.classList.toggle('w0',n===2&&vorn===0);sc.classList.toggle('w1',n===2&&vorn===1);
  const F=[...sc.querySelectorAll('.ps')],jetzt=performance.now();
  // --platz: Reihe des Legs (js/reihe.js). --folge: Warteschlange ab dem Werfer, auf den kleinsten Handys und über dem Zahlenfeld (css/klein.css)
  F.forEach((e,i)=>{e.style.setProperty('--platz',(i-start+n)%n);e.style.setProperty('--folge',(i-G.cur+n)%n)});
  if(n>1){const w=F[start]?.querySelector('.who');w?.classList.add('beginnt');w?.setAttribute('role','group');w?.setAttribute('aria-label',G.ps[start].name+' beginnt');if(G.mode==='cricket')document.querySelectorAll('#extra .crk .who')[start]?.classList.add('beginnt')}
  // Neues Leg, jemand anderes beginnt: Alle Kacheln gleiten einmal an ihren neuen Platz, sonst nichts
  if(W?.k===k&&W.viele===viele&&W.start!==start)W={...W,start,cur:G.cur,t:-1e9,um:jetzt,von:W.lage||[]};
  else if(W?.k===k&&W.viele===viele&&W.cur!==G.cur)W={...W,cur:G.cur,t:jetzt,alt:W.neu,war:W.cur};
  else if(W?.k!==k||W.viele!==viele)W={k,viele,start,um:-1e9,von:[],cur:G.cur,t:-1e9,alt:[],war:-1};
  const vor=jetzt-W.t;
  // Der Wechsel ab drei Spielern: neuer Werfer und getauschte Zeile blenden um, verschobene Zeilen gleiten nach
  gleiten(F,vor);
  if(viele)W.neu=F.map(e=>e.offsetTop);if(n>1)W.lage=F.map(e=>[e.offsetLeft,e.offsetTop,e.offsetWidth]);
  const seit=jetzt-W.um;if(seit<UM&&!ruhig.matches&&F.every((e,i)=>+getComputedStyle(e).order===(i-start+n)%n))F.forEach((e,i)=>{const v=W.von[i],z=W.lage[i];if(!v?.[2]||!z[2])return;const x=v[0]-z[0],y=v[1]-z[1];if(x||y)e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:UM,easing:'cubic-bezier(.4,0,.2,1)'}).currentTime=seit});
  if(viele&&vor<DAUER&&!ruhig.matches)F.forEach((e,i)=>{const d=(W.alt[i]??0)-W.neu[i],tausch=i===W.cur||i===W.war;if(!tausch&&!d)return;
    // Die Flächen bleiben stehen, nur Name und Zahl blenden um. So flackert das Rot nicht
    const o={duration:DAUER,easing:'ease-out'};if(tausch)e.querySelectorAll('.pl,.sc,.strip,.lg').forEach(x=>{x.animate([{opacity:0},{opacity:1}],o).currentTime=vor});
    else e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],o).currentTime=vor})}
// Zu zweit gleitet das Rot: aus der alten Karte hinaus, auf derselben Seite in die neue hinein (Idee Ida)
function gleiten(F,vor){if(F.length!==2||!(vor<DAUER)||ruhig.matches||W.war<0||G.over!==null)return;
  const s=(W.cur>W.war)===(W.start===0)?1:-1;F.forEach((e,i)=>{const d=document.createElement('div'),neu=i===W.cur;d.className='glut '+(neu?'weg':'rot');d.setAttribute('aria-hidden','true');e.prepend(d);
    d.animate([{transform:'none'},{transform:`translateX(${s*101}%)`}],{duration:DAUER/2,delay:neu?DAUER/2:0,easing:neu?'ease-out':'ease-in',fill:'both'}).currentTime=vor;setTimeout(()=>d.remove(),DAUER-vor+60)})}
// Farbe des getroffenen Felds auf der Scheibe (Idee Ida)
const feld=d=>{if(!d?.m)return'';if(d.n===25)return d.m===2?'rot':'gruen';const k=ORDER.indexOf(d.n)%2===0;return d.m===1?(k?'schwarz':'hell'):k?'rot':'gruen'};
// iPad quer mit Kamera: Die Tafel bekommt den Platz, die Scheibe wird zum Kontrollbild. Ein Tipp macht sie groß, bis der Nächste dran ist. Solange die Kamera die Scheibe noch sucht, bleibt sie groß zum Tippen, ebenso solange der Kamera-Balken steht
const quer=matchMedia('(min-width:700px) and (min-height:560px) and (orientation:landscape)');let GROSS='';
function kamera(p){const zug=G.t0+'/'+G.cur+'/'+(G.visits?.length||0)+'/'+(G.leg||0),kam=!!Cam.on&&Cam.st!=='init'&&quer.matches&&!$('pad')&&!$('camAlarm')&&!G.online&&p.classList.contains('fein')&&G.over===null,klein=kam&&sel===null&&GROSS!==zug,r=$('pRight');
  p.classList.toggle('feinkam',klein);if(!r)return;let k=$('brettGross');
  if(!k){k=document.createElement('button');k.id='brettGross';k.type='button';k.setAttribute('aria-label','Scheibe groß zeigen');r.append(k)}
  k.hidden=!klein;k.onclick=()=>{GROSS=zug;updPlay();window.Passt?.lauf(true)}}
function pfeile(){
  const h=$('hint'),B=[...$('turn').querySelectorAll('button')],F=h.classList.contains('wm')&&sel===null?[...h.querySelectorAll('.wf')]:[];
  B.forEach((b,i)=>{const f=F[i],c=f?.classList,t=f?.textContent,ziel=!!(t&&c.contains('ziel')&&!G.turn[i]);
    b.classList.toggle('ziel',ziel);b.classList.toggle('zdop',ziel&&c.contains('dop'));b.classList.toggle('zjetzt',ziel&&c.contains('jetzt'));
    const x=sel===i||b.classList.contains('unsure')?'':feld(G.turn[i]);if(x)b.dataset.f=x;else delete b.dataset.f;
    if(ziel){b.dataset.ziel=t;b.setAttribute('aria-label',`Pfeil ${i+1}, Ziel ${t}`)}else delete b.dataset.ziel})}
/* Ein Tipp auf einen Pfeil der letzten Aufnahme holt sie zurück und öffnet gleich die Auswahl, der zweite Tipp ändert ihn.
   Die Scheibe ist da längst leer, es zieht also niemand mehr. Darum geht es danach von selbst beim Nächsten weiter. Ein Leg-Ende bleibt stehen, das bestätigt man mit Weiter */
let NACH=null,ZUL={},FRISCH=null;   // ZUL: gezeigte Aufnahmen, FRISCH: der Pfeil, der sich darin gerade geändert hat
const aufn=()=>G?[G.t0,G.leg,G.log.length].join('|'):'';
ACT.zulPf=el=>{const i=+el.dataset.i;if(!G||G.online)return;undo();if(!G||G.over!==null||!G.turn[i])return;NACH=aufn();sel=i;updPlay()};
// Kurz Zeit für den nächsten falschen Pfeil: Wer ihn antippt, hält das Weiterschalten an, danach läuft die Zeit neu
// Ist ein Fenster offen oder wird gerade ein fehlender Pfeil gesucht, wartet es, sonst landete der Pfeil beim Nächsten
let nachT=0,nachZ='';const besetzt=()=>!!window.Fehlt?.wahl||!$('modal').hidden,halt=()=>{clearTimeout(nachT);nachT=0};
function nachher(){if(!NACH)return;if(sel!==null)return halt();if(!G||view!=='game'||G.over!==null||NACH!==aufn()||!G.turn.length||judge().win){halt();NACH=null;return}
  const z=NACH+G.turn.map(lab);if(nachT&&z===nachZ)return;halt();nachZ=z;nachT=setTimeout(ab,2000)}
function ab(){nachT=0;if(besetzt()){nachT=setTimeout(function auf(){if(besetzt())nachT=setTimeout(auf,300);else{nachT=0;nachher()}},300);return}
  nachher();if(!NACH||sel!==null)return;halt();NACH=null;next()}
// Die Scheibe ist schon leer: Meldet die Kamera jetzt einen Pfeil, gehört er dem Nächsten. Also gleich weiterschalten, sonst ginge er in der vollen Aufnahme verloren.
// Bei voller Aufnahme gilt das für jeden Pfeil: Den ersten kann die Kamera übersehen haben
const _cam=camDart;camDart=function(d,erst){
  if(NACH&&G&&human()&&NACH===aufn()&&G.turn.length&&(erst||judge().done)&&!judge().win){halt();NACH=null;if(sel!==null){sel=null;window.tippZu?.()}if(besetzt()){Fehlt.ende();if($('fehltF'))closeModal()}next();if(!human())return}
  return _cam.apply(this,arguments)};
const _upd=updPlay;
updPlay=function(){const r=_upd.apply(this,arguments),p=$('play'),sc=$('scores');if(!G||view!=='game'||!p||!sc)return r;
  kamera(p);karten(p,sc);pfeile();
  // Nur die allerletzte Aufnahme, auch bei Spieler fünf bis acht. Auf dem Handy teilt sie sich den Platz mit der Zeile zum Finish
  const l=$('letzte'),b=l?.querySelector('[data-act=undo]'),z=G.mode==='x01'&&G.over===null&&G.zul?.[G.zulP],zeig=!!z&&!(G.turn.length&&G.zulP===G.cur);
  if(l&&zeig){l.hidden=false;(l.querySelector('div')||l.insertAdjacentElement('afterbegin',document.createElement('div'))).innerHTML=`<span class="neu"><small>${esc(G.ps[G.zulP].name).replace(/^(\S+)(\s.+)$/,'$1<em>$2</em>')}</small> ${z.d.map((t,i)=>b&&!G.online&&G.ps[G.zulP].kind!=='bot'&&t!=='–'?`<button class="zp" data-act="zulPf" data-i="${i}" aria-label="${esc(t)} ändern">${esc(t)}</button>`:`<i>${esc(t)}</i>`).join(' ')} <b${isNaN(z.s)?' class="wort"':''}>${esc(String(z.s))}</b></span>`}
  // Kommt in der letzten Aufnahme ein Pfeil dazu oder ändert er sich, leuchtet er dort kurz auf. Einen gelben Hinweis braucht es dafür nicht
  if(l&&zeig){const k=[G.t0,G.leg,G.zulP,G.log.length].join('|'),d=z.d.join(),v=ZUL[k];if(v&&v!==d){const a=v.split(',');FRISCH={k,i:z.d.findIndex((t,i)=>t!==a[i]),bis:Date.now()+1600};setTimeout(()=>$('letzte')?.querySelectorAll('.frisch').forEach(e=>e.classList.remove('frisch')),1600)}
    if(!v&&Object.keys(ZUL).length>9)ZUL={};ZUL[k]=d;if(FRISCH?.k===k&&Date.now()<FRISCH.bis)l.querySelectorAll('.neu .zp,.neu i')[FRISCH.i]?.classList.add('frisch')}
  if(b){b.textContent='Stimmt nicht';b.onclick=()=>{FRAGE=true}}
  nachher();
  if(!G.turn.length)FRAGE=false;else if(FRAGE&&sel===null&&!$('hint').querySelector('.btn-sm'))$('hint').innerHTML='<span><b>Pfeil antippen</b>, der nicht stimmt. Sonst Weiter.</span>';
  sc.querySelectorAll('.strip span').forEach(e=>{if(/\s[-–]\s*$/.test(e.textContent))e.style.visibility='hidden'});   // noch kein Wert: nichts zeigen, der Platz bleibt
  p.classList.toggle('korr',!!b);
  // Hochkant weicht die Finish-Zeile der letzten Aufnahme. „Kein Finish möglich“ zieht dann in deren Zeile um, so bleibt es lesbar und nichts verrutscht. Andere Hinweise bleiben stehen
  const h=$('hint');p.classList.toggle('zeilefrei',!!b&&h.classList.contains('wm'));
  if(b&&/kein finish möglich/i.test(h.textContent)&&matchMedia('(orientation:portrait)').matches)l.querySelector('div').innerHTML=`<span class="neu"><b>Kein Finish möglich.</b> <small>Zuletzt ${esc(String(z?.s??''))}</small></span>`;
  return r};
// Die Kamera meldet nicht, wenn sie bereit ist: zwischen zwei Aufnahmen kurz nachsehen
setInterval(()=>{const p=$('play');if(!G||view!=='game'||!p||G.turn.length&&!$('camAlarm')||!(Cam.on||p.classList.contains('feinkam')))return;const v=p.classList.contains('feinkam');kamera(p);if(v!==p.classList.contains('feinkam'))window.Passt?.lauf(true)},1000);
// Namen neu einpassen, sobald die Karten ihre Breite haben
document.addEventListener('transitionend',e=>{if(e.target.id==='scores'&&e.propertyName==='grid-template-columns')window.Passt?.lauf(true)});
for(const m of[platz,quer])m.addEventListener('change',()=>{if(G&&view==='game')updPlay()});
})();
