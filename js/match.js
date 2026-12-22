/* 180's – Matchformate (First to / Best of, Sätze wie bei der WM) und Bots mit echtem Spielgefühl:
   Tagesform, heiße und kalte Phasen, Nerven auf dem Doppel, wechselnde Wege, Ausrutscher, Bedenkzeit. */
(function(){
/* ---------- Formate ---------- */
const FT=[1,2,3,4,5,6,7,8,9,10,11],BO=[3,5,7,9,11,13,15,17,19,21],SETS=[0,2,3,4,5,6,7];
const legsOf=S=>S.lm==='bo'?Math.ceil((S.ln||3)/2):(S.ln||S.legs||1);
// Best of gibt es nur im Duell (oder im Turnier, dort sind es Duelle). Ab drei Spielern wird daraus First to.
const duel=S=>S.fmt!=='single'||(S.parts||[]).length<3;
const noBo=S=>{if(S.lm==='bo'&&!duel(S)){S.ln=legsOf(S);S.lm='ft'}};
const _def=defSetup;
defSetup=function(){return{..._def(),lm:'ft',ln:1,sets:0}};
const fmtLabel=o=>{const lg=o.bo?`Best of ${o.bo}`:o.legs>1?`First to ${o.legs}`:'1 Leg';return o.sets?`Sätze: First to ${o.sets} · Legs je Satz: ${o.bo?'Best of '+o.bo:'First to '+o.legs}`:lg};
const _vPlay=vPlay;
vPlay=function(){const S=SETUP||(SETUP=defSetup());if(S.lm==null){S.lm='ft';S.ln=S.legs||1;S.sets=0}
  noBo(S);const two=duel(S);
  let h=_vPlay();const i=h.indexOf('<span class="label">Legs zum Sieg</span>');if(i<0)return h;
  const a=h.lastIndexOf('<div class="col"',i),b=h.indexOf('</div></div>',i)+12;
  const opt=(k,vals,lbl,sub)=>`<div class="col" style="gap:6px"><span class="label">${lbl}${sub?` <span class="soft" style="text-transform:none;letter-spacing:0">${sub}</span>`:''}</span><div class="opts">${vals.map(([v,n])=>`<button data-act="setopt" data-k="${k}" data-v="${v}" aria-pressed="${S[k]==v}">${n}</button>`).join('')}</div></div>`;
  const list=S.lm==='bo'?BO:FT;if(!list.includes(+S.ln))S.ln=list[0];
  const box=`<div class="col fmtbox" style="gap:12px">${opt('lm',two?[['ft','First to'],['bo','Best of']]:[['ft','First to']],S.sets?'Legs je Satz':'Spiellänge')}
    ${opt('ln',list.map(v=>[v,v===1&&S.lm==='ft'?'1 Leg':v]),'Legs',S.lm==='bo'?`= wer zuerst ${Math.ceil(S.ln/2)} Legs hat`:two&&S.ln>1?`= Best of ${S.ln*2-1}`:'')}
    ${opt('sets',SETS.map(v=>[v,v?v:'Aus']),'Sätze',S.sets?`wer zuerst ${S.sets} Sätze hat, wie bei der WM`:'Aus = nur Legs zählen')}
    <div class="opts presets"><span class="label" style="width:100%">Schnellwahl</span>${[['ft',3,0,'First to 3'],...(two?[['bo',5,0,'Best of 5']]:[]),['ft',5,0,'First to 5'],['ft',10,0,'First to 10'],['ft',3,3,'3 Sätze (WM)'],['ft',3,7,'7 Sätze (WM-Finale)']].map(([lm,ln,st,n])=>`<button data-act="fmtpre" data-lm="${lm}" data-ln="${ln}" data-s="${st}" aria-pressed="${S.lm===lm&&S.ln==ln&&S.sets==st}">${n}</button>`).join('')}</div></div>`;
  return h.slice(0,a)+box+h.slice(b)};
ACT.fmtpre=el=>{Object.assign(SETUP,{lm:el.dataset.lm,ln:+el.dataset.ln,sets:+el.dataset.s});go('play')};
let PEND=null;window.fmtPend=()=>PEND;
const _sg=startGame;
startGame=function(mode,o,parts,tag){if(mode==='x01'&&PEND){o={...o,...PEND}}return _sg(mode,o,parts,tag)};
const _ss=startSetup;
startSetup=function(){const S=SETUP;if(S&&S.mode==='x01'){noBo(S);S.legs=legsOf(S);PEND={sets:S.sets||0,bo:S.lm==='bo'?S.ln:0}}
  try{_ss()}finally{const p=PEND;PEND=null;if(T&&p&&!G&&view==='tour'){T.o={...T.o,...p};store.set('tour',T);go('tour')}}};
/* Turnierspiele: Satz-Info weitergeben */
const _again=again;
again=function(){if(G?.mode==='x01')PEND={sets:G.o.sets||0,bo:G.o.bo||0};try{_again()}finally{PEND=null}};
const _tr=tourResult;
tourResult=function(g0){if(T&&T.o?.sets&&!g0.o.sets)g0.o.sets=T.o.sets;_tr(g0);if(g0.o.sets){const g=tGame(g0.tag);[g.sa,g.sb]=[g.a,g.b].map(n=>g0.ps.find(p=>p.name===n).sets||0);if(T.mode==='ko')spread(T.rounds)}};
/* Turnier startet Spiele mit T.o – Sätze mitnehmen */
const _sg2=startGame;
startGame=function(mode,o,parts,tag){if(mode==='x01'&&tag!=null&&T?.o?.sets&&o&&o.sets==null)o={...o,sets:T.o.sets,bo:T.o.bo||0};return _sg2(mode,o,parts,tag)};
const _vTour=vTour;
vTour=function(){let h=_vTour();if(T?.o&&(T.o.sets||T.o.bo))h=h.replace(/(<p class="soft">[^<]*Out · )(First to \d+|1 Leg)(<\/p>)/,(m,a,b,c)=>a+fmtLabel(T.o)+c);return h};
/* Regeln: Sätze */
const X=MODES.x01,_ap=X.apply;
X.apply=function(G,p,j){
  if(!G.o.sets||!j.win)return _ap.call(this,G,p,j);
  const per=G.o.legs,keep=G.o.legs;G.o.legs=1e9;try{_ap.call(this,G,p,j)}finally{G.o.legs=keep}
  const i=G.ps.indexOf(p),n=G.ps.length;G.set=G.set||0;
  if(p.legs>=per){p.sets=(p.sets||0)+1;(G.setLog=G.setLog||[]).push({p:i,legs:G.ps.map(q=>q.legs)});G.ps.forEach(q=>q.legs=0);
    if(p.sets>=G.o.sets){p.rem=0;G.over=i;return}
    G.set++;G.cur=G.set%n;sayLater(`Satz für ${p.name}`,900,true);G.setFlash=Date.now()}
  else{const played=G.ps.reduce((s,q)=>s+q.legs,0);G.cur=(G.set+played)%n}};
X.label=G=>G.o.sets?`${G.o.start} · ${['','S','D','M'][G.o.out]}O · Sätze FT ${G.o.sets} · Legs ${G.o.bo?'BO '+G.o.bo:'FT '+G.o.legs}`:`${G.o.start} · ${['','Single','Double','Master'][G.o.out]} Out · ${fmtLabel(G.o)}`;
/* Anzeige: Sätze im Scoreboard */
const _upd=updPlay;
updPlay=function(){_upd();if(!G||view!=='game'||G.mode!=='x01'||!G.o.sets)return;
  document.querySelectorAll('#scores .ps').forEach((el,i)=>{const p=G.ps[i];el.classList.add('sets');let lg=el.querySelector('.lg');
    if(!lg){lg=document.createElement('div');lg.className='lg';el.insertBefore(lg,el.querySelector('.sc'))}
    lg.innerHTML=`<b>${p.legs}</b><small>Legs</small>`;const s=document.createElement('div');s.className='lg st';s.innerHTML=`<b>${p.sets||0}</b><small>Sätze</small>`;el.insertBefore(s,lg)})};

/* ---------- Bots mit Spielgefühl ---------- */
function bs(G,i,lv){G.bs=G.bs||{};let b=G.bs[i];if(!b){const pr=botPers(lv)||{nv:1.1,hs:.16,sl:.025};b=G.bs[i]={f:Math.exp(gauss()*.12),z:gauss()*.5,bx:gauss()*.25,by:gauss()*.25,v:-1};b.pr=pr}return b}
function canWinMatch(G,p){return G.mode==='x01'&&(G.o.sets?(p.sets||0)+1>=G.o.sets&&p.legs+1>=G.o.legs:p.legs+1>=G.o.legs)}
function botAim(G,p,j){const m=MODES[G.mode];let t=(m.aim||MODES.x01.aim).call(m,G,p,j);
  if(G.mode!=='x01')return t;const left=3-G.turn.length;
  // abwechselnde Wege: mal die Alternative, mal sicherer Aufbau statt Bull
  if(j.rem<=170&&left>=2&&window.altRoute&&Math.random()<.22){const a=altRoute(j.rem,left);if(a)t=a[0]}
  if(t.n===25&&t.m===2&&left>1&&j.rem>50&&Math.random()<.35){t={n:25,m:1}}
  // Scoring: nach zwei Pfeilen in der 20 manchmal auf die 19 ausweichen (Deckung)
  if(j.rem>170&&t.n===20&&t.m===3&&G.turn.length===2&&G.turn.filter(d=>d.n===20&&d.m===3).length===2&&Math.random()<.18)t={n:19,m:3};
  if(j.rem>170&&t.n===20&&t.m===3&&G.turn.length>=1&&G.turn.slice(-1)[0].n!==20&&[1,5].includes(G.turn.slice(-1)[0].n)&&Math.random()<.12)t={n:19,m:3};
  return t}
botTick=function(){clearTimeout(botTimer);if(!G||G.over!==null||cur().kind!=='bot'||view!=='game')return;
  const j0=judge(),fin=G.mode==='x01'&&!j0.done&&j0.rem<=170&&finish(j0.rem,3-G.turn.length,G.o.out);
  const d=j0.done?1100+Math.random()*700:fin?(G.turn.length===0?1100:800)+Math.random()*900:550+Math.random()*650;
  botTimer=setTimeout(()=>{if(botStep())botTick()},d)};
// Offenes Menü/Dialog, laufender Jubel (#cheer) oder Spielerkarten-Einlauf (body.intro): Bot wartet, statt dahinter weiterzuwerfen
const halted=()=>!$('modal').hidden||!!document.getElementById('cheer')||document.body.classList.contains('intro');
function botStep(){if(!G||G.over!==null||cur().kind!=='bot')return false;if(halted())return true;const j=judge();if(j.done){next();return false}
    const p=cur(),lv=p.bot,B=BOTS[lv],b=bs(G,G.cur,lv);
    if(G.turn.length===0&&b.v!==G.visits.length){b.v=G.visits.length;b.z=.62*b.z+.78*gauss()*.6}  // Rhythmus: heiße/kalte Phasen
    const t=botAim(G,p,j),[x,y]=aimPoint(t);
    let s=B.s*b.f*Math.exp(b.pr.hs*b.z);
    if(t.m===2){s*=b.pr.nv;if(canWinMatch(G,p))s*=1.08+Math.random()*.1}
    if(t.m===2&&G.mode==='x01'&&G.turn.length===0&&b.z<-.4)s*=1.08;
    if(Math.random()<b.pr.sl)s*=2.6;  // Ausrutscher
    throwDart(hitAt(x+b.bx*B.s*.4+gauss()*s,y+b.by*B.s*.4+gauss()*s),'bot');return true}
window.botStep=botStep;
})();
