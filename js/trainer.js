/* 180's: Der Coach als Person. Er begrüßt auf der Trainingsseite und steht im Doppel-Fokus neben der Scheibe.
   Die Figur besteht aus fertigen Bildern (avatar/coach, gezeichnet mit tools/coach). Auf dem Gerät wird dafür nichts gerechnet,
   denn die Rechenleistung gehört der Kamera. Beim Werfen steht er still, nur nach einer Aufnahme mit Treffer nickt er einmal.
   Was er sagt, kommt aus js/coach.js und aus dem laufenden Spiel. Drei Stufen: an, leise (Figur ohne Worte), aus (alles wie ohne Coach). */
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
function begruessung(p){const pl=coachPlan(p),n=pl.items.find(i=>i.mode==='dfocus')?.o.n||coachDoppel(p),T=TYP[typ()],[zx,zy]=n===25?[0,0]:ort(166,W(n)),f=270/452;
  // Die Scheibe liegt so, dass sein Finger auf das Zielfeld zeigt
  const st=`--sx:${(T.x*300-zx*f-135).toFixed(1)};--sy:${(138+T.y*300-zy*f-135).toFixed(1)}`,an=stufe()==='an',satz=`Heute ${n===25?'das Bull':'die '+feld(n)}.<br>30 Pfeile.`;
  return`<section class="tr-start"><div class="tr-b tr-gruss"><div class="tr-f" style="${st}"><svg class="tr-sb" viewBox="-226 -226 452 452" aria-hidden="true">${boardSvg(boardTheme())}${ziel(n)}</svg><img src="${bild('gruss')}" alt="" draggable="false"></div>
    ${an?`<div class="tr-blase"><b>${satz}</b></div>`:''}<button class="tr-name" data-act="trainerTyp" aria-label="Dein Coach ist ${T.n}. Wechseln"><b>${T.n}</b><span>wechseln</span></button></div>
    <div class="tr-neben">${an?`<p>${quote(p)}</p>`:`<p><b>${satz.replace('<br>',' ').replace('Heute das ','').replace('Heute die ','')}</b></p>`}<button class="btn-acc tr-los" data-act="pracgo" data-id="dfocus" data-v="${n}">Los</button><!--plan--></div></section>`}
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
let B=null,spiel=null,war=false;
function buehne(){if(B)return B;B=document.createElement('div');B.className='tr-b tr-wurf';B.innerHTML='<img alt="" draggable="false"><div class="tr-txt"><b></b><span></span></div>';B.querySelector('img').addEventListener('error',e=>e.target.hidden=true);B.querySelector('img').addEventListener('load',e=>e.target.hidden=false);return B}
const WORT=['Weiter<br>geht es.','Einer<br>drin.','Zwei<br>von drei.','Alle<br>drei.'];
const setze=(e,t)=>{if(e.innerHTML!==t)e.innerHTML=t};
function masse(){const s=$('scores'),h=$('hint');if(!B?.isConnected||!s||!h)return;const a=s.getBoundingClientRect(),b=h.getBoundingClientRect(),H=Math.round(Math.max(a.bottom,b.height?b.bottom:0)-a.top)+'px';if(B.style.height!==H)B.style.height=H;
  B.style.setProperty('--hin',$('play').classList.contains('tr-hin')?Math.round(b.height+6)+'px':'0px')}
const RO=window.ResizeObserver?new ResizeObserver(masse):null;
const _upd=updPlay;
updPlay=function(){const r=_upd.apply(this,arguments);if(!G||view!=='game')return r;const play=$('play'),s=$('scores');if(!play||!s)return r;
  const da=G.mode==='dfocus'&&G.ps.length===1&&!G.online&&stufe()!=='aus';play.classList.toggle('mit-coach',da);
  if(!da){$('board')?.querySelector('.tr-ziel')?.remove();return r}
  const p=G.ps[0],j=judge(),n=G.o.n,over=G.over!==null,fertig=!over&&j.done&&G.turn.length>0,b=buehne(),im=b.querySelector('img'),[gross,rest]=b.querySelector('.tr-txt').children;
  if(spiel!==G.t0){spiel=G.t0;war=false;for(const q of['nick','schau'])new Image().src=bild(q)}
  // Zeilen unter der Tafel braucht es nur zum Korrigieren, bei unsicheren Pfeilen und solange die Kamera auf leere Scheibe wartet
  const h=$('hint'),hin=!over&&(sel!==null||G.turn.some(unsure)||fertig&&/Pfeile ziehen/.test(h.textContent));play.classList.toggle('tr-hin',hin);if(!hin){h.className='';h.innerHTML='&nbsp;'}
  $('pInfo').textContent=`${p.name} · ${feld(n).replace(' ','\u00a0')} · ${p.h+(over?0:j.h)}\u00a0Treffer`;
  const offen=10-p.vis-(fertig?1:0),reden=stufe()==='an'&&fertig,zeit=over||fertig&&!offen;
  setze(gross,over?`${G.score} von 30`:reden?WORT[j.h]:kurz(n));gross.className=over||reden?'satz':'';
  setze(rest,zeit?'Geschafft':offen===1?'Letzte<br>Aufnahme':`Noch ${offen}<br>Aufnahmen`);
  const nick=fertig&&j.h>0,q=bild(nick?'nick':'schau');if(im.getAttribute('src')!==q)im.src=q;if(nick!==war){war=nick;im.classList.toggle('nickt',nick)}
  s.prepend(b);const br=$('board'),m=br?.querySelector('.marks');if(m&&br.querySelector('.tr-ziel')?.dataset.n!==String(n)){br.querySelector('.tr-ziel')?.remove();m.insertAdjacentHTML('beforebegin',ziel(n));br.querySelector('.tr-ziel').dataset.n=n}
  masse();if(RO){RO.disconnect();RO.observe(s);RO.observe(h)}
  return r};
window.Trainer={stufe,typ,quote};
if(typeof view!=='undefined'&&(view==='train'||view==='game'&&G))view==='train'?go('train'):updPlay();
})();
