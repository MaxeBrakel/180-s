/* 180's Ton auf iPhone und iPad: Web-Apps schweigen dort, sobald der Stumm-Modus an ist.
   Als „Wiedergabe" angemeldet (ab iOS 16.4) spielt der Ton trotzdem. Dazu: nach Anruf, Sperre oder
   Kamerastart wieder aufwecken und ein Testknopf in den Einstellungen. */
(function(){
const S=()=>navigator.audioSession;
window.tonArt=function(art){try{const s=S();if(!s)return;const t=art||((SET.voice||SET.sfx)&&SET.laut!==false?'playback':'auto');if(s.type!==t)s.type=t}catch{}};
tonArt();
/* Safari kennt neben suspended auch interrupted: beides wecken */
const weck=()=>{try{if(AC&&AC.state!=='running'&&AC.state!=='closed')AC.resume().catch?.(()=>{})}catch{}};
addEventListener('pointerdown',()=>{tonArt();weck()},{capture:true,passive:true});
addEventListener('pageshow',weck);
/* War die App im Hintergrund oder hat das iPhone den Ton unterbrochen, kann der alte Kanal hängen: Er meldet „läuft" und bleibt trotzdem still.
   Deshalb baut die nächste Berührung ihn einmal neu auf. Losgelassen, nicht aufgesetzt: Erst dann erlaubt Safari neuen Ton. Bloßes Wischen zählt nicht, danach bliebe er gesperrt */
let alt=false,horcht=null;
const lauscht=()=>{if(AC&&AC!==horcht){horcht=AC;const a=AC;a.addEventListener?.('statechange',()=>{if(a===AC&&a.state==='interrupted')alt=true})}};
const neu=()=>{lauscht();if(!alt)return;alt=false;const a=AC;if(!a)return;try{hush();AC=null;a.close?.()?.catch?.(()=>{})}catch{}tonArt();if(typeof unlockAudio==='function')unlockAudio();lauscht()};
for(const e of['pointerup','keydown'])addEventListener(e,neu,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){alt=!!AC;return}
  // Neu anmelden, auch wenn die Art gleich geblieben ist: Eine andere App hatte den Ton inzwischen
  try{const s=S();if(s&&s.type==='playback')s.type='auto'}catch{}tonArt();weck();
  const a=AC,t=a?.currentTime;if(a&&(SET.voice||SET.sfx)&&!window.CamLink?.dev)setTimeout(()=>{if(alt&&a===AC&&!document.hidden&&(a.state!=='running'||a.currentTime===t))toast('Tipp einmal auf den Bildschirm, dann ist der Ton wieder da.',6000)},1500)});
const _say=say;say=function(){weck();return _say.apply(this,arguments)};
const _sfx=sfx;sfx=function(){weck();return _sfx.apply(this,arguments)};
/* ---------- Einstellungen ---------- */
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);const l=document.querySelector('#modal .list');if(!l)return;
  l.insertAdjacentHTML('afterbegin',`<button class="li" data-act="tonTest"><div class="grow"><b>Ton testen</b><small id="tonS" role="status">Tippen, dann ruft der Caller die 180</small></div><span class="chip acc">Abspielen</span></button>`+
    (S()?`<button class="li ${SET.laut!==false?'on':''}" data-act="tonLaut"><div class="grow"><b>Ton trotz Stumm-Modus</b><small>Spielt Ansagen auch, wenn das Gerät stumm ist. Musik aus anderen Apps kann dadurch pausieren.</small></div><span class="chip ${SET.laut!==false?'acc':''}">${SET.laut!==false?'An':'Aus'}</span></button>`:''))};
ACT.tonLaut=()=>{SET.laut=SET.laut===false;saveS();tonArt();settingsModal()};
ACT.tonTest=async()=>{const z=t=>{const e=document.getElementById('tonS');if(e)e.textContent=t};
  if(!SET.voice){SET.voice=true;saveS();if(view==='game')updPlay();settingsModal()}
  tonArt();if(typeof unlockAudio==='function')unlockAudio();z('Einen Moment');hush();say('Hundert-achtzig!',.95,1.15);
  await new Promise(r=>setTimeout(r,3500));
  z(!AC||AC.state!=='running'?'Das Gerät hat den Ton gesperrt. App ganz schließen, neu öffnen und nochmal tippen.':iOS&&!S()?'Nichts gehört? Stumm-Modus ausschalten und lauter stellen.':'Nichts gehört? Lauter stellen und prüfen, ob Kopfhörer oder eine Box verbunden sind.')};
})();
