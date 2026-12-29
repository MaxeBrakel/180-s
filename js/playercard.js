/* 180's Spielerkarte: eigenes Setup (Pfeile, Spitzname, Einlauf) und TV-Karte mit Karrierewerten.
   Daten liegen optional als p.gear im Profil. Alte Profile ohne gear bleiben gültig.
   Einbau: Karte oben im Profil, Knopf im Spielerwechsel, Einlauf vor X01-Matches mit zwei Spielern. */
(()=>{
if(SET.intro==null)SET.intro=true;

const MAT=[['w80','Tungsten 80 %'],['w90','Tungsten 90 %'],['w95','Tungsten 95 %'],['w97','Tungsten 97 %'],['brass','Messing'],['nisi','Nickel-Silber'],['other','Sonstiges']];
const FORM=[['straight','gerade'],['torpedo','Torpedo'],['bomber','Bomber'],['drop','Tropfen'],['other','Sonstiges']];
const SHAFT=[['short','kurz'],['medium','mittel'],['long','lang']];
const FLIGHT=[['std','Standard'],['slim','Slim'],['kite','Kite'],['pear','Pear'],['small','Small'],['other','Sonstiges']];
const HAND=[['r','rechts'],['l','links']];
const nameOf=(L,k)=>(L.find(x=>x[0]===k)||[])[1]||'';
const NONE='noch keins',KEINE='noch keine';
const txt=(v,max)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max);
const num=v=>String(v).replace('.',',');

/* Setup säubern: nur bekannte Schlüssel, Längen begrenzt, Gewicht 12 bis 50 in halben Gramm */
function clean(g){
  g=g&&typeof g==='object'?g:{};const pick=(L,k)=>L.some(x=>x[0]===k)?k:'';
  let w=parseFloat(String(g.w??'').replace(',','.'));w=isFinite(w)?Math.min(50,Math.max(12,Math.round(w*2)/2)):null;
  return{model:txt(g.model,40),w,mat:pick(MAT,g.mat),form:pick(FORM,g.form),shaft:pick(SHAFT,g.shaft),shaftMat:txt(g.shaftMat,24),
    flight:pick(FLIGHT,g.flight),nick:txt(g.nick,20),hand:pick(HAND,g.hand),music:txt(g.music,60)};
}
const gearOf=p=>clean(p&&p.gear);

/* Zeile unter dem Namen: "23 g · Tungsten 90 % · Torpedo" */
function dartLine(g){
  const a=[];if(g.w)a.push(num(g.w)+' g');if(g.mat&&g.mat!=='other')a.push(nameOf(MAT,g.mat));if(g.form&&g.form!=='other')a.push(nameOf(FORM,g.form));
  return a.join(' · ');
}
function kitLine(g){
  const a=[];if(g.shaft)a.push('Schaft '+nameOf(SHAFT,g.shaft)+(g.shaftMat?' '+g.shaftMat:''));else if(g.shaftMat)a.push('Schaft '+g.shaftMat);
  if(g.flight&&g.flight!=='other')a.push('Flight '+nameOf(FLIGHT,g.flight));if(g.hand)a.push(g.hand==='l'?'Linkshand':'Rechtshand');
  return a.join(' · ');
}

/* Karrierewerte aus den vorhandenen Statistiken, ohne deren Berechnung zu ändern.
   Bester Schnitt: höchster 3-Dart-Schnitt eines einzelnen X01-Matches (st.avgs und Verlauf). */
function figures(p){
  const st=p.st||{},avs=[...(st.avgs||[]).map(x=>x[1]),...(p.hist||[]).filter(h=>h.mode==='x01').map(h=>h.avg)].filter(v=>typeof v==='number'&&v>0);
  const best=avs.length?Math.max(...avs):0;
  return[
    ['Bester Schnitt',best?dec(best):'noch keiner',best>0],
    ['Höchstes Finish',st.hiCo||NONE,!!st.hiCo],
    ['180er',st.v180||KEINE,!!st.v180],
    ['Matches',st.m?`${st.m}<small> ${st.w||0} ${st.w===1?'Sieg':'Siege'}</small>`:KEINE,!!st.m],
    ['Checkout-Quote',st.coA?dec(st.coH/st.coA*100)+' %':KEINE,!!st.coA],
    ['Bestes Leg',st.best?`${st.best}<small> Pfeile</small>`:NONE,!!st.best]];
}

/* Karte für einen Teilnehmer: Profil, Bot oder Gast */
function cardData(pt){
  if(pt&&pt.kind==='bot'){const b=BOTS[pt.bot]||{};return{name:pt.name||b.n,nick:'Stufe '+(b.l||pt.bot),line:b.d||'',kit:'',music:'',av:partVorab(pt),
    figs:[['Schnitt',String(b.a||'').replace('~','um ')||NONE,true]]}}
  const p=pt&&pt.kind==='p'?prof(pt.pid):pt&&pt.st?pt:null;
  if(!p)return{name:pt?.name||'Gast',nick:'',line:'',kit:'',music:'',av:partVorab(pt||{kind:'g'}),figs:[]};
  const g=gearOf(p);
  return{name:p.name,nick:g.nick,model:g.model,line:dartLine(g),kit:kitLine(g),music:g.music,av:prof(p.id)?partVorab({kind:'p',pid:p.id}):avatarSvg(p.av,p.eq),figs:figures(p),own:p.id};
}
function card(pt,o={}){
  const c=cardData(pt);if(o.short)c.figs=c.figs.filter(f=>f[2]);   // Einlauf: nur, was es schon gibt
  return`<article class="pc ${o.cls||''}" data-pc="${esc(c.own||'')}">
    <div class="pc-head"><span class="pc-av" aria-hidden="true">${c.av}</span>
      <div class="pc-id">${c.nick?`<span class="pc-nick">${esc(c.nick)}</span>`:''}<h2 class="pc-name">${esc(c.name)}</h2></div></div>
    <div class="pc-kit">${c.model?`<b>${esc(c.model)}</b>`:''}${c.line?`<span>${esc(c.line)}</span>`:''}${c.kit&&!o.short?`<span class="pc-soft">${esc(c.kit)}</span>`:''}
      ${!c.model&&!c.line&&c.own&&o.edit?`<span class="pc-soft">Trag deine Pfeile ein, dann stehen sie hier.</span>`:''}</div>
    ${c.figs.length?`<dl class="pc-figs">${c.figs.map(([k,v,has])=>`<div class="${has?'':'none'}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`:''}
    ${c.music&&o.music?`<p class="pc-walk"><span>Einlauf</span> ${esc(c.music)}</p>`:''}
    ${o.edit?`<div class="pc-act"><button class="btn-sm" data-act="pcEdit">Mein Setup</button><button class="btn-sm" data-act="pcShow" data-id="${esc(c.own)}">Großansicht</button></div>`:''}
  </article>`;
}

/* Formular "Mein Setup" */
function sel(id,L,v,blank='Keine Angabe'){return`<select id="${id}"><option value="">${blank}</option>${L.map(([k,n])=>`<option value="${k}" ${v===k?'selected':''}>${n}</option>`).join('')}</select>`}
const fld=(lbl,inner,cls='')=>`<label class="pc-f ${cls}"><span>${lbl}</span>${inner}</label>`;
function editModal(){
  const p=me();if(!p)return;const g=gearOf(p);
  openModal(`<h2>Mein Setup</h2><p class="soft pc-lead">Deine Pfeile, dein Spitzname, dein Einlauf. Steht auf deiner Spielerkarte.</p>
  <form class="pc-form" data-form="pcgear" novalidate>
    ${fld('Spitzname',`<input id="pcNick" maxlength="20" autocomplete="off" value="${esc(g.nick)}" placeholder="So ruft man dich am Board">`,'wide')}
    ${fld('Darts, Name oder Modell',`<input id="pcModel" maxlength="40" autocomplete="off" value="${esc(g.model)}">`,'wide')}
    ${fld('Gewicht in g',`<input id="pcW" type="number" inputmode="decimal" min="12" max="50" step="0.5" value="${g.w??''}">`)}
    ${fld('Wurfhand',sel('pcHand',HAND,g.hand))}
    ${fld('Barrel-Material',sel('pcMat',MAT,g.mat))}
    ${fld('Barrel-Form',sel('pcForm',FORM,g.form))}
    ${fld('Schaft',sel('pcShaft',SHAFT,g.shaft))}
    ${fld('Schaft-Material',`<input id="pcShaftMat" maxlength="24" autocomplete="off" value="${esc(g.shaftMat)}">`)}
    ${fld('Flight-Form',sel('pcFlight',FLIGHT,g.flight),'wide')}
    ${fld('Einlaufmusik',`<input id="pcMusic" maxlength="60" autocomplete="off" value="${esc(g.music)}" placeholder="Titel des Songs">`,'wide')}
    <p id="pcMsg" class="hot wide" role="status"></p>
    <button class="btn-acc wide mo-fuss" type="submit">Speichern</button>
  </form>`);
}
function saveGear(){
  const p=me();if(!p)return;const v=id=>document.getElementById(id)?.value??'';
  const raw=v('pcW').trim();
  if(raw&&!(parseFloat(raw.replace(',','.'))>=12&&parseFloat(raw.replace(',','.'))<=50)){document.getElementById('pcMsg').textContent='Gewicht bitte zwischen 12 und 50 g.';return}
  p.gear=clean({nick:v('pcNick'),model:v('pcModel'),w:raw,hand:v('pcHand'),mat:v('pcMat'),form:v('pcForm'),shaft:v('pcShaft'),shaftMat:v('pcShaftMat'),flight:v('pcFlight'),music:v('pcMusic')});
  saveP();closeModal();toast('Setup gespeichert.');if(view==='profile')go('profile');
}
document.addEventListener('submit',e=>{if(e.target.dataset.form!=='pcgear')return;e.preventDefault();saveGear()});

/* Großansicht und Einlauf als Überlagerung */
let introT=null;
function closeStage(){clearTimeout(introT);document.body.classList.remove('intro');const s=document.getElementById('pcStage');if(!s)return;s.classList.add('out');setTimeout(()=>s.remove(),240)}
function stage(html,cls,ms){
  document.getElementById('pcStage')?.remove();clearTimeout(introT);
  document.body.classList.toggle('intro',cls==='duel');  // Einlauf: Bots und Wurfuhr warten (js/match.js halted, js/shotclock.js)
  const s=document.createElement('div');s.id='pcStage';s.className='pc-stage '+cls;s.setAttribute('role','dialog');s.setAttribute('aria-label','Spielerkarte');
  s.innerHTML=html+`<p class="pc-skip">Tippen zum ${ms?'Überspringen':'Schließen'}</p>`;
  s.addEventListener('click',closeStage);document.body.append(s);
  if(ms)introT=setTimeout(closeStage,ms);
}
function showCard(id){const p=prof(id);if(!p)return;closeModal();stage(`<div class="pc-solo">${card({kind:'p',pid:p.id},{cls:'pc-big',music:true})}</div>`,'solo',0)}
function intro(g,ms=3200){
  if(!SET.intro||!g||g.mode!=='x01'||g.ps.length!==2)return;
  if(!g.ps.some(q=>q.kind==='p'||q.kind==='g'))return;
  const meta=g.o.sets?MODES.x01.label(g):`${g.o.start||501} · ${fmtLabel(g.o)}${g.o.legs>1?' Legs':''}`;
  // Eigene Trikots: große Figuren, die kurz den Rücken mit Name und Nummer zeigen
  const E=window.TrikotEinlauf,fig=!!E?.noetig(g),derby=fig&&E.derby(g);
  stage(`<div class="pc-duel${fig?' mit-figur':''}"><p class="pc-meta">${esc(meta)}${derby?'<b class="pc-derby">Derby</b>':''}</p>
    ${card(g.ps[0],{cls:'pc-big pc-l',short:true,music:true})}<b class="pc-vs" aria-hidden="true">gegen</b>${card(g.ps[1],{cls:'pc-big pc-r',short:true,music:true})}</div>`,'duel',fig?7000:ms);
  // Rechnet das Gerät länger an den Figuren, bleibt die Karte stehen, bis der Rücken zu sehen war, höchstens sieben Sekunden
  if(fig){const s=document.getElementById('pcStage'),t0=performance.now(),noch=ms=>{if(!s.isConnected||s.classList.contains('out'))return;clearTimeout(introT);introT=setTimeout(closeStage,ms)};
    zuSehen=()=>!!s.querySelector('.pc-av canvas')?.offsetWidth;
    try{E.zeig(s,g,()=>{if(zuSehen())noch(Math.min(4100,t0+7000-performance.now()))})}catch(e){console.warn(e)}
    if(!zuSehen())noch(4300)}   // Handy quer zeigt nur die Namen
}

/* Einbau */
const _sg=startGame;
startGame=function(){const r=_sg.apply(this,arguments);try{intro(G)}catch(e){console.warn(e)}return r};
const _vProfile=vProfile;
vProfile=function(){const h=_vProfile(),p=me();if(!p)return h;
  return h.replace(/<div class="wrap[^"]*">/,m=>m+`<div id="pcSlot">${card({kind:'p',pid:p.id},{cls:'pc-prof',edit:true,music:true})}</div>`)};
const _sw=switchModal;
switchModal=function(){_sw.apply(this,arguments);document.querySelectorAll('#modal [data-act=pickprof]').forEach(b=>{
  const w=document.createElement('div');w.className='pc-swrow';b.before(w);w.append(b);
  w.insertAdjacentHTML('beforeend',`<button class="btn-sm pc-swcard" data-act="pcShow" data-id="${esc(b.dataset.id)}" aria-label="Karte von ${esc(prof(b.dataset.id)?.name)}">Karte</button>`)})};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  l.insertAdjacentHTML('beforeend',`<button class="li ${SET.intro?'on':''}" data-act="toggle" data-k="intro"><div class="grow"><b>Einlauf vor dem Match</b><small>Beide Spielerkarten kurz zeigen, wie im Fernsehen</small></div><span class="chip ${SET.intro?'acc':''}">${SET.intro?'An':'Aus'}</span></button>`)};
ACT.pcEdit=()=>editModal();
ACT.pcShow=el=>showCard(el.dataset.id);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeStage()});

window.PlayerCard={card,figures,gearOf,clean,dartLine,intro,showCard,close:closeStage};
})();
