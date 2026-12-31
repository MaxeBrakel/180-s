/* 180's – Wurfuhr: Zeit pro Aufnahme in Spielen mit mehreren Menschen (Einstellungen: Aus/30/45/60/90 s, Warnen oder Rest als Daneben) */
(()=>{
if(SET.clock==null)SET.clock=0;if(!SET.clockAct)SET.clockAct='warn';
const OPTS=[0,30,45,60,90];
let key=null,left=0,last=0,beeped=-1,expired=false;
const piep=(a,t,f,len,vol)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)};
const beep=(f,len=.12,vol=.18)=>{if(!SET.sfx)return;try{if(window.TonWeg?.an)return void TonWeg.klang(['piep',f,len,vol].join(),len,(a,t)=>piep(a,t,f,len,vol));AC=AC||new(window.AudioContext||window.webkitAudioContext)();piep(AC,AC.currentTime,f,len,vol)}catch{}};
// Gilt nur, wenn mindestens zwei Spieler und kein Bot mitspielt (online hat der Raum seine eigene Wurfuhr)
const active=()=>SET.clock>0&&G&&!G.online&&G.over===null&&MODES[G.mode]?.multi&&G.ps.length>1&&!G.ps.some(p=>p.kind==='bot');
const turnKey=()=>`${G.t0||0}|${G.leg||0}|${G.set||0}|${G.cur}|${(G.visits&&G.visits.length)??G.log.length}`;
function el(){let c=$('clock');if(!c&&$('turn')){c=document.createElement('div');c.id='clock';c.innerHTML='<div class="clock-bar"><i></i></div><b></b>';$('turn').before(c)}return c}
function show(){const c=el();if(!c)return;const on=active();c.hidden=!on;if(!on)return;
  const s=Math.max(0,Math.ceil(left)),done=G.turn.length&&judge().done;
  c.querySelector('b').innerHTML=done?ICON('check',20):`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
  c.querySelector('i').style.width=(done?0:Math.max(0,left/SET.clock*100))+'%';
  c.className=done?'done':left<=0?'out':left<=10?'warn':''}
function tick(){
  const now=performance.now(),dt=last?Math.min(1,(now-last)/1000):0;last=now;
  if(!active()){key=null;show();return}
  // Andere Ansicht (Kamera, Menü): Uhr hält an und läuft beim Zurückkommen weiter, statt neu zu starten
  if(view!=='game')return;
  const k=turnKey();if(k!==key){key=k;left=SET.clock;beeped=-1;expired=false}
  const paused=document.hidden||!$('modal').hidden||document.body.classList.contains('intro')||(G.turn.length&&judge().done);
  if(!paused&&left>0){left-=dt;const s=Math.ceil(left);
    if(s<=10&&s>0&&s!==beeped){beeped=s;beep(s<=3?990:740,.09,s<=3?.25:.15)}
    if(left<=0&&!expired){expired=true;beep(330,.5,.3);
      if(SET.clockAct==='miss'){toast('Zeit abgelaufen. Die restlichen Pfeile zählen als Daneben.');next()}
      else{toast('Zeit abgelaufen!');try{say('Zeit')}catch{}}}}
  show()}
setInterval(tick,200);

// Einstellungen
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  l.insertAdjacentHTML('beforeend',`<div class="li" style="display:block"><b>Wurfuhr</b><small style="display:block;margin:2px 0 8px">Zeit pro Aufnahme, nur bei Spielen mit mehreren Menschen (nicht gegen Bots).</small>
    <div class="row" style="gap:6px;flex-wrap:wrap">${OPTS.map(o=>`<button class="btn-sm${SET.clock===o?' on':''}" data-act="clockSet" data-v="${o}">${o?o+' s':'Aus'}</button>`).join('')}</div>
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap" ${SET.clock?'':'hidden'}><span class="soft" style="font-size:13px;align-self:center">Bei Ablauf:</span>
      <button class="btn-sm${SET.clockAct==='warn'?' on':''}" data-act="clockAct" data-v="warn">nur warnen</button><button class="btn-sm${SET.clockAct==='miss'?' on':''}" data-act="clockAct" data-v="miss">Rest = Daneben</button></div></div>`)};
ACT.clockSet=el=>{SET.clock=+el.dataset.v;saveS();key=null;settingsModal()};
ACT.clockAct=el=>{SET.clockAct=el.dataset.v;saveS();settingsModal()};
window.ShotClock={left:()=>left,active};
})();
