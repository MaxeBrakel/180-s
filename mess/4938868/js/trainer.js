/* 180's: Der Coach als Person. Er begrüßt auf der Trainingsseite und steht im Doppel-Fokus neben der Scheibe.
   Die Figur besteht aus fertigen Bildern (avatar/coach, gezeichnet mit tools/coach). Auf dem Gerät wird dafür nichts gerechnet,
   denn die Rechenleistung gehört der Kamera. Beim Werfen steht er still, nur nach einer Aufnahme mit Treffer nickt er einmal.
   Was er sagt, kommt aus js/coach.js, js/wurf.js und aus dem laufenden Spiel. Nach der Übung zeigt er das Wurfbild und höchstens einen Tipp. Drei Stufen: an, leise (Figur ohne Worte), aus (alles wie ohne Coach). */
(function(){
const TYP={hinnerk:{n:'Hinnerk',x:.870,y:.513},jette:{n:'Jette',x:.800,y:.507}};   // x, y: Zeigefinger im Bild „gruss“, in Bildhöhen
const stufe=()=>['leise','aus'].includes(SET.coach)?SET.coach:'an',typ=()=>TYP[SET.coachTyp]?SET.coachTyp:'hinnerk';
const bild=p=>`avatar/coach/${typ()}-${p}.webp`,feld=n=>n===25?'Bull':'Doppel '+n,kurz=n=>n===25?'Bull':'D'+n;

/* ---------- Zielfeld auf der Scheibe ---------- */
const RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],W=n=>RING.indexOf(n)*18,ort=(r,a)=>[r*Math.sin(a*Math.PI/180),-r*Math.cos(a*Math.PI/180)],P=(r,a)=>ort(r,a).map(v=>v.toFixed(1)).join(' ');
const stueck=(a,g,i,o)=>`M${P(i,a-g)}A${i} ${i} 0 0 1 ${P(i,a+g)}L${P(o,a+g)}A${o} ${o} 0 0 0 ${P(o,a-g)}Z`;
function ziel(n){if(n===25)return'<g class="tr-ziel"><circle r="17" fill="#ffc33d" opacity=".45"/><circle r="9" fill="#ffc33d" stroke="#fff" stroke-width="4"/></g>';
  const a=W(n);return`<g class="tr-ziel"><path d="${stueck(a,11.5,150,182)}" fill="#ffc33d" opacity=".45"/><path d="${stueck(a,9,158,174)}" fill="#ffc33d" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></g>`}

/* ---------- Trainingsseite ---------- */
const schalter=()=>`<div class="tr-sw" role="group" aria-label="Coach"><span>Coach</span><div>${[['an','An'],['leise','Leise'],['aus','Aus']].map(([v,t])=>`<button data-act="trainer" data-v="${v}" aria-pressed="${stufe()===v}">${t}</button>`).join('')}</div></div>`;
/* Eigene Doppel im Spiel, nicht nur dieses eine. Unter 40 Versuchen sagt die Zahl noch nichts */
function quote(p){const m=coachAnalyse(p).m,n=Math.round(m.dbA);if(n<40)return`Noch ${40-n} ${40-n===1?'Pfeil':'Pfeile'} auf Doppel im Spiel, dann kenne ich deine Quote.`;
  const z=Math.round(m.db*10);return z?`Im Spiel triffst du Doppel mit etwa ${z} von 10 Pfeilen.`:'Im Spiel triffst du Doppel mit weniger als 1 von 10 Pfeilen.'}
function begruessung(p){const pl=coachPlan(p),H=Schritt.heute(p),n=H.n,T=TYP[typ()],[zx,zy]=n===25?[0,0]:ort(166,W(n));
  // Die Scheibe liegt so, dass sein Finger auf das Zielfeld zeigt. Sie wird kleiner, wenn sonst die Sprechblase die Zahlen oben verdeckt (css)
  const st=`--fx:${(T.x*300).toFixed(1)};--fy:${(138+T.y*300).toFixed(1)};--zx:${(zx/452+.5).toFixed(4)};--zy:${(zy/452+.5).toFixed(4)}`,an=stufe()==='an',satz=H.satz||`Heute ${n===25?'das Bull':'die '+feld(n)}.<br>30 Pfeile.`;
  return`<section class="tr-start"><div class="tr-b tr-gruss${stufe()==='an'?'':' stumm'}"><div class="tr-f" style="${st}"><svg class="tr-sb" viewBox="-226 -226 452 452" aria-hidden="true">${boardSvg(boardTheme())}${H.ziel?ziel(n):''}</svg><img src="${bild('gruss')}" alt="" draggable="false"></div>
    ${an?`<div class="tr-blase"><b>${satz}</b></div>`:''}<button class="tr-name" data-act="trainerTyp" aria-label="Dein Coach ist ${T.n}. Wechseln"><b>${T.n}</b><span>wechseln</span></button></div>
    <div class="tr-neben">${an?`<p>${H.seite?esc(H.seite):quote(p)}</p>`:`<p><b>${satz.replace('<br>',' ').replace('Heute das ','').replace('Heute die ','')}</b></p>`}<button class="btn-acc tr-los" data-act="csgo" data-m="${esc(H.m)}" data-n="${esc(H.o.n)}" data-v="${esc(H.o.v)}">Los</button><!--plan--></div></section>`}
const _vt=vTrain;
vTrain=function(){const h=_vt.apply(this,arguments),p=me();if(!p)return h;try{
    const t=document.createElement('template');t.innerHTML=h;const w=t.content.querySelector('.wrap'),k=w?.querySelector('h1');if(!k)return h;
    const kopf=document.createElement('div');kopf.className='tr-kopf';k.before(kopf);kopf.append(k);kopf.insertAdjacentHTML('beforeend',schalter());k.removeAttribute('style');
    if(stufe()!=='aus'){const plan=w.querySelector('.coachplan'),pl=coachPlan(p);let b=begruessung(p);
      if(plan){plan.remove();b=b.replace('<!--plan-->',`<div class="tr-plan">${klapp('trplan','Plan heute',`${pl.items.filter(i=>i.done).length} von ${pl.items.length}`,plan.outerHTML)}</div>`)}
      kopf.insertAdjacentHTML('afterend',b)}
    const d=document.createElement('div');d.append(t.content);return d.innerHTML}catch(e){console.warn('Coach',e);return h}};
ACT.trainer=el=>{SET.coach=el.dataset.v;saveS();go('train')};
ACT.trainerTyp=()=>{SET.coachTyp=typ()==='hinnerk'?'jette':'hinnerk';saveS();go('train')};

/* ---------- Im Doppel-Fokus: Bühne statt Punktetafel ----------
   Die Tafel bleibt unsichtbar liegen und hält den Platz. So ist die Scheibe genauso groß wie ohne Coach. */
let B=null,spiel=null,war=false,ab=2,TP=null;
function buehne(){if(B)return B;B=document.createElement('div');B.className='tr-b tr-wurf';B.innerHTML='<img alt="" draggable="false"><div class="tr-txt"><b></b><span></span></div>';B.querySelector('img').addEventListener('error',e=>e.target.hidden=true);B.querySelector('img').addEventListener('animationend',e=>e.target.classList.remove('nickt'));B.querySelector('img').addEventListener('load',e=>e.target.hidden=false);return B}
/* Er redet selten: Lob ab zwei Treffern (bei guter Quote ab drei), nie zweimal hintereinander, dazu einmal je Übung ein Satz nach drei leeren Aufnahmen */
const WORT={2:'Zwei<br>von drei.',3:'Alle<br>drei.',leer:'Drei leer.<br>Neu ansetzen.'};
function rede(l,ab){let lob=false,drei=false,t='';l.forEach((h,k)=>{t='';const war=lob;lob=false;if(h>=ab&&!war){t=WORT[h];lob=true}else if(!h&&k>1&&!l[k-1]&&!l[k-2]&&!drei){t=WORT.leer;drei=true}});return t||''}
const setze=(e,t)=>{if(e.innerHTML!==t)e.innerHTML=t};
function masse(){const s=$('scores'),h=$('hint');if(!B?.isConnected||!s||!h)return;const a=s.getBoundingClientRect(),b=h.getBoundingClientRect(),H=Math.round(Math.max(a.bottom,b.height?b.bottom:0)-a.top)+'px';if(B.style.height!==H)B.style.height=H;
  B.style.setProperty('--hin',$('play').classList.contains('tr-hin')?Math.round(b.height+6)+'px':'0px')}
const RO=window.ResizeObserver?new ResizeObserver(masse):null;
const _upd=updPlay;
updPlay=function(){const r=_upd.apply(this,arguments);if(!G||view!=='game')return r;const play=$('play'),s=$('scores');if(!play||!s)return r;
  const da=G.mode==='dfocus'&&G.ps.length===1&&!G.online&&stufe()!=='aus';play.classList.toggle('mit-coach',da);
  if(!da){$('board')?.querySelector('.tr-ziel')?.remove();return r}
  const p=G.ps[0],j=judge(),n=G.o.n,P=G.o.v==='p',over=G.over!==null,fertig=!over&&j.done&&G.turn.length>0,b=buehne(),im=b.querySelector('img'),[gross,rest]=b.querySelector('.tr-txt').children;
  if(spiel!==G.t0){spiel=G.t0;war=false;{const q=me(),m=q&&coachAnalyse(q).m,st=prof(p.pid)?.st;ab=m&&m.dbA>=40&&m.db>.25?3:2;TP=st&&!over?Wurf.tipp(st,wer()):null}for(const q of['nick','schau'])new Image().src=bild(q)}
  // Zeilen unter der Tafel braucht es nur zum Korrigieren, bei unsicheren Pfeilen und solange die Kamera auf leere Scheibe wartet
  const h=$('hint'),hin=!over&&(sel!==null||G.turn.some(unsure)||fertig&&/Pfeile ziehen/.test(h.textContent));play.classList.toggle('tr-hin',hin);if(!hin){h.className='';h.innerHTML='&nbsp;'}
  $('pInfo').textContent=`${p.name} · ${feld(n).replace(' ','\u00a0')} · ${P?(p.pk||0)+(over?0:j.sum):p.h+(over?0:j.h)}\u00a0${P?'Punkte':'Treffer'}`;
  const offen=10-p.vis-(fertig?1:0),an=stufe()==='an',l=G.visits.map(v=>v.hits),wort=an&&fertig?rede([...l,j.h],ab):'',tip=an&&TP&&!over&&!fertig?p.vis===0?[TP.erst,'']:p.vis===TP.ab?[TP.kopf,TP.probier]:null:null,zeit=over||fertig&&!offen;
  // Ab der sechsten Aufnahme gilt der Tipp. Gemerkt wird er nur, wenn er auch zu sehen war
  if(!over){if(p.vis<(TP?.ab??5))delete G.wurfTipp;else if(tip)G.wurfTipp=TP.id}
  setze(gross,over?P?`${G.score} Punkte`:`${G.score} von 30`:tip?tip[0]:wort||kurz(n));gross.className=over||wort||tip?'satz':'';b.classList.toggle('lang',!!tip);
  setze(rest,tip?tip[1]:zeit?'Geschafft.':offen===1?'Letzte<br>drei.':`Noch ${offen}<br>Aufnahmen`);
  const nick=fertig&&j.h>0,q=bild(nick?'nick':'schau');if(im.getAttribute('src')!==q)im.src=q;if(nick!==war){war=nick;im.classList.toggle('nickt',nick)}
  s.prepend(b);const br=$('board'),m=br?.querySelector('.marks');if(m&&br.querySelector('.tr-ziel')?.dataset.n!==String(n)){br.querySelector('.tr-ziel')?.remove();m.insertAdjacentHTML('beforebegin',ziel(n));br.querySelector('.tr-ziel').dataset.n=n}
  masse();if(RO){RO.disconnect();RO.observe(s);RO.observe(h)}
  return r};

/* ---------- Auswertung: das Ergebnis, das Wurfbild und höchstens ein Tipp ----------
   Gerechnet wird in js/wurf.js, vor dem Speichern des Spielers. So nimmt „Rückgängig“ auch das wieder zurück. Bei „aus“ wird nichts gesammelt. */
const wer=()=>typ()==='jette'?'J':'H',mitCoach=g=>g?.mode==='dfocus'&&g.ps.length===1&&!g.online&&g.ps[0].kind==='p'&&stufe()!=='aus';
const _rg=recordGame;
recordGame=function(g){if(mitCoach(g))try{const p=prof(g.ps[0].pid),d=new Date();if(p)g.wurfS=Wurf.danach(p.st,Wurf.einheit(g,0,Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)),wer())}catch(e){console.warn('Coach',e)}return _rg.apply(this,arguments)};
// Nach dem letzten „Weiter“ steht das Ergebnis schon auf der Bühne, bis die Auswertung kommt
const _fg=finishGame;
finishGame=function(){const g=G,r=_fg.apply(this,arguments);if(G===g&&view==='game'&&mitCoach(g))updPlay();return r};
/* Das Wurfbild: Punkte blass, die Mitte klar, ein Pfeil vom Ziel zur Mitte. Punkte in mm vom Ziel aus, y nach oben. mitte null: nur die Punkte */
const klar=s=>!!s.id&&!['frueh','unklar'].includes(s.stand);
function wurfbild(n,s){const[X,Y]=n===25?[0,0]:ort(166,W(n)),L=s.punkte||[],m=klar(s)?s.mitte:null,quer=['hochkant','quer'].includes(s.id);let h=L.map(([x,y])=>`<circle cx="${(X+x).toFixed(1)}" cy="${(Y-y).toFixed(1)}" r="1.9" fill="#fff" stroke="#121b40" stroke-width=".7" opacity=".6"/>`).join('');
  if(m){const mx=X+m[0],my=Y-m[1],strich=d=>`<path d="${d}" stroke="#121b40" stroke-width="5"/><path d="${d}" stroke="#fff" stroke-width="2.4"/>`,g=d=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round">${strich(d)}</g>`,spitze=(x,y,a)=>{const q=w=>`${(x-4.5*Math.cos(a+w)).toFixed(1)} ${(y-4.5*Math.sin(a+w)).toFixed(1)}`;return`M${q(.75)}L${x.toFixed(1)} ${y.toFixed(1)}L${q(-.75)}`};
    if(quer){const v=s.id==='hochkant',k=20,a=v?Math.PI/2:0,dx=v?0:k,dy=v?k:0;h+=g(`M${mx-dx} ${my-dy}L${mx+dx} ${my+dy}`+spitze(mx+dx,my+dy,a)+spitze(mx-dx,my-dy,a+Math.PI))}
    else{const a=Math.atan2(my-Y,mx-X),d=Math.hypot(mx-X,my-Y)-6.5;if(d>3){const x=X+d*Math.cos(a),y=Y+d*Math.sin(a);h+=g(`M${X.toFixed(1)} ${Y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`+spitze(x,y,a))}}
    h+=`<circle class="tr-mitte" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.6" fill="#e0353c" stroke="#fff" stroke-width="1.8"/>`}
  // Das Ziel liegt immer an derselben Stelle der Bühne
  return`<svg class="tr-sb" style="--sx:${(295-(226+X)/452*950).toFixed(1)};--sy:${(225-(226+Y)/452*950).toFixed(1)}" viewBox="-226 -226 452 452" aria-hidden="true">${boardSvg(boardTheme())}${ziel(n).replace('opacity=".45"','opacity=".25"')}${h}</svg>`}
// „Zeig es mir“ gibt es nur, wenn der Film den Tipp auch zeigt (s.zeig aus js/wurf.js)
function auswertung(g){const p=g.ps[0],n=g.o.n,s=g.wurfS||Wurf.danach({},Wurf.einheit(g,0,0),wer()),an=stufe()==='an',rec=lastRes?.[0]?.rec,P=g.o.v==='p',best=prof(p.pid)?.st.prac[(P?'dp':'df')+n],zahl=s.punkte?.length||0;
  return`<section class="tr-erg"><div class="tr-ek"><h1>${P?g.score+(g.score===1?' Punkt':' Punkte'):g.score+' von 30'}</h1><p>${esc(p.name)} · ${feld(n)}${P?' mit Punkten':''}<br>${P?p.h+(n===25?' Treffer':' Treffer aufs Doppel'):Math.round(g.score/30*100)+' Prozent getroffen'}</p>${rec?'<span class="chip gold">Neuer Bestwert!</span>':best>g.score?`<span class="chip">Bester Wert ${best}</span>`:''}</div>
    <div class="tr-b tr-bild">${wurfbild(n,s)}<img src="${bild(klar(s)?'gruss':'huefte')}" alt="" draggable="false">${an?`<div class="tr-blase"><b>${esc(s.kopf)}</b>${s.klein?`<p>${esc(s.klein)}</p>`:''}</div>`:''}${zahl&&!(an&&s.klein?.includes(zahl+' Pfeile'))?`<span class="tr-zahl">${zahl===1?'1 Pfeil':zahl+' Pfeile'} mit Kamera</span>`:''}</div>
    ${an&&s.probier?`<div class="tr-tipp"><div><span>Probier mal</span><b>${esc(s.probier)}</b>${s.id==='eng'&&s.achte?`<p>${esc(s.achte)}</p>`:''}${s.vorher?`<p>${esc(s.vorher)}</p>`:''}</div>${FILM[s.zeig]?`<button data-act="trZeig" data-v="${s.zeig}">Zeig es mir</button>`:''}</div>`:''}</section>`}
const _vs=vSummary;
vSummary=function(){const h=_vs.apply(this,arguments);if(!mitCoach(G)||G.over===null)return h;try{const t=document.createElement('template');t.innerHTML=h;const k=t.content.querySelector('.hero');if(!k)return h;
    k.insertAdjacentHTML('beforebegin',auswertung(G));k.remove();const d=document.createElement('div');d.append(t.content);return d.innerHTML}catch(e){console.warn('Coach',e);return h}};

/* ---------- Vormachen: ein Film aus fertigen Bildern, die Kamera ist dabei nicht im Weg ----------
   Bilder und Ablauf zeichnet tools/coach/zeichne.js: 12 Bilder je Sekunde, rund um das Loslassen fünfmal langsamer. bild: Lauf der Bilder [Anzahl, Schritt je Bild] */
const LAUF={wurf:{los:1.62,ende:3.8,n:25,i:[[11,0],[19,1],[8,0],[5,1],[13,0]]},stand:{los:3.62,ende:5.8,n:46,i:[[4,0],[9,1],[6,0],[8,1],[8,0],[23,1],[8,0],[5,1],[13,0]]}};
const AB={hinnerk:[152.8,262.8],jette:[154.2,257.3]},ELL={hinnerk:[103,311],jette:[107,303]};
const FILM={
  durchziehen:{f:'wurf',satz:[[0,'Zielen.'],[.92,'Ruhig zurück.'],[1.46,'Jetzt loslassen.'],[1.76,'Arm ganz durch.'],[2.35,'Die Hand zeigt aufs Ziel.']]},
  ellbogen:{f:'wurf',marke:'ell',satz:[[0,'Der Ellbogen bleibt hier.'],[.92,'Nur der Unterarm geht zurück.'],[1.46,'Jetzt loslassen.'],[1.76,'Danach darf er mitgehen.']]},
  stand:{f:'stand',marke:'fuss',satz:[[0,'Fuß an die Linie.'],[1,'Immer dieselbe Stelle.'],[2.1,'Fest stehen und zielen.'],[3.46,'Werfen, der Fuß bleibt.']]}};
let lauf=0;
function vormachen(z){const F=FILM[z],L=LAUF[F.f],n=G?.o?.n||16,[zx,zy]=n===25?[0,0]:ort(166,W(n)),T=TYP[typ()],[ex,ey]=ELL[typ()];
  return`<div class="wrap col tr-vor"><h1>${T.n} zeigt es dir</h1><div class="tr-b tr-film" data-z="${z}" style="--zx:${(319+zx/452*55-27).toFixed(1)};--zy:${(243+zy/452*130).toFixed(1)}"><div class="tr-f">
    <svg class="tr-sb" viewBox="-226 -226 452 452" preserveAspectRatio="none" aria-hidden="true">${boardSvg(boardTheme())}${ziel(n)}</svg>${F.marke==='fuss'?'<i class="tr-linie"></i>':''}
    <div class="tr-bogen" style="--rei:${Math.ceil(L.n/8)}"><img src="avatar/coach/film-${typ()}-${F.f}.webp" alt="" draggable="false"></div>${F.marke==='ell'?`<i class="tr-ell" style="--mx:${ex};--my:${ey}"></i>`:''}<img class="tr-pfeil" src="avatar/coach/pfeil.webp" alt="" hidden></div>
    <div class="tr-blase"><b aria-live="polite"></b></div></div>
    <div class="tr-knopf"><button class="btn-acc" data-act="again">Ich probiere es</button><button data-act="trNoch">Noch mal</button><button data-act="trWeg">Zurück</button></div></div>`}
function spiele(){const S=document.querySelector('.tr-film'),nr=++lauf;if(!S)return;const F=FILM[S.dataset.z],L=LAUF[F.f],im=S.querySelector('.tr-bogen img'),pf=S.querySelector('.tr-pfeil'),b=S.querySelector('.tr-blase b'),ell=S.querySelector('.tr-ell'),[ax,ay]=AB[typ()],zx=+S.style.getPropertyValue('--zx'),zy=+S.style.getPropertyValue('--zy');
  const B=[];{let k=0;for(const[a,d]of L.i)for(let q=0;q<a;q++)B.push(k+=B.length?d:0)}const Z=[];for(let t=0;t<L.ende;)Z.push(t),t+=(t>=L.los-.12&&t<L.los+.16?.2:1)/12;
  const zeige=k=>{const t=Z[k],c=B[Math.min(k,B.length-1)];im.style.transform=`translate(${-c%8*12.5}%,${-(c>>3)*100/Math.ceil(L.n/8)}%)`;const f=Math.min(1,(t-L.los)/.2);pf.hidden=f<0;
      if(f>=0){pf.style.setProperty('--px',(ax+(zx-ax)*f).toFixed(1));pf.style.setProperty('--py',(ay+(zy-ay)*f-14*4*f*(1-f)).toFixed(1))}
      if(ell)ell.hidden=t>L.los+.1;const w=F.satz.filter(q=>q[0]<=t+1e-6).pop()[1];if(b.textContent!==w)b.textContent=w};
  // Wer weniger Bewegung möchte, bekommt je Schritt ein ruhiges Bild
  const ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches,plan=ruhig?F.satz.map((q,i)=>{const bis=F.satz[i+1]?.[0]??L.ende;let k=0;Z.forEach((t,j)=>{if(t<bis)k=j});return k}):Z.map((_,k)=>k),takt=ruhig?2200:1000/12;let i=0;
  zeige(plan[0]);im.decode().catch(()=>{}).then(()=>{const t0=performance.now(),tick=()=>{if(nr!==lauf||!S.isConnected)return;const k=Math.min(plan.length-1,(performance.now()-t0)/takt|0);if(k!==i)zeige(plan[i=k]);if(k<plan.length-1)requestAnimationFrame(tick);else S.dataset.fertig=1};delete S.dataset.fertig;requestAnimationFrame(tick)})}
ACT.trZeig=el=>{$('app').innerHTML=vormachen(el.dataset.v);document.body.dataset.bereich='training';scrollTo(0,0);spiele()};
// Der Abgleich mit dem Konto zeichnet die Auswertung neu, das darf den laufenden Film nicht schließen. Nur „Zurück“ schließt ihn
let zu=false;const _go=go;go=function(v){if(v==='summary'&&view==='summary'&&G&&!zu&&document.querySelector('.tr-film'))return drawTop();return _go.apply(this,arguments)};
ACT.trNoch=spiele;ACT.trWeg=()=>{zu=true;try{go('summary')}finally{zu=false}};

window.Trainer={stufe,typ,quote,rede,LAUF,ziel,ort,winkel:W,mitCoach};
if(typeof view!=='undefined'&&(view==='train'||view==='game'&&G))view==='train'?go('train'):updPlay();
})();
