/* 180's: Licht-Check. Reicht das Licht auch für dunkle Pfeile? Gemessen wird in Vision.licht (index.html), hier steht, was man davon sieht.
   Beim Einrichten: Zeile über „Leere Scheibe übernehmen“, auch am Kamera-Handy. Im Spiel: der Balken der Kamera-Ampel (js/camlicht.js).
   Es bleibt ein Hinweis. Übernehmen und spielen geht immer. */
(()=>{
let alt=null,altP='',st=null,rl=[],war=false,bis=0,verT=0,sitzt=false;
// Ein voller Balken heißt: reicht. Die Marke zeigt, wo das ist
const anzeige=p=>`<i class="li-b" aria-hidden="true"><i style="width:${Math.round(p*100)}%"></i></i>`;
const pegel=(e,p)=>{const b=e?.querySelector('.li-b>i');if(b){const w=Math.round(p*100)+'%';if(b.style.width!==w)b.style.width=w}};
// Von oben gesehen: Eine Lampe direkt beim Handy wirft den Schatten hinter den Pfeil, dort sieht ihn die Kamera kaum. Steht sie nur gegenüber, liegt er
// frei daneben, und die App kann ihn für einen Pfeil halten. Zwei Lampen von beiden Seiten hellen sich die Schatten gegenseitig auf
const BILD=`<svg class="li-bild" viewBox="0 0 320 206" role="img" aria-label="Von oben gesehen: Das Handy steht schräg links vor der Scheibe, eine Lampe gleich daneben. Eine zweite Lampe kann auf der anderen Seite stehen. Dazwischen ist die Flugbahn frei.">
<path class="kegel" d="M40 124 124 27H196Z"/><path class="kegel zwei" d="M262 112 124 27H196Z"/><path class="bahn" d="M160 166V62"/><path class="wand" d="M12 14H308"/><rect class="scheibe" x="118" y="17" width="84" height="9" rx="3"/>
<circle class="lampe" cx="40" cy="124" r="14"/><g transform="rotate(45 66 104)"><rect class="handy" x="48" y="98" width="36" height="12" rx="4"/></g><path class="blick" d="M77 92 128 41"/>
<circle class="lampe zwei" cx="262" cy="112" r="14"/><circle class="kopf" cx="160" cy="184" r="11"/>
<text x="160" y="48">Scheibe</text><text x="84" y="124" class="l">Handy</text><text x="40" y="158">Lampe</text><text x="258" y="146">Zweite Lampe,</text><text x="258" y="163">wenn du hast</text><text x="180" y="189" class="l">Du</text></svg>`;
ACT.lichtHilfe=()=>openModal(`<h2>So steht die Lampe gut</h2><p class="soft" style="margin:6px 0 12px">Zu wenig Licht und Schatten neben dem Pfeil machen der Kamera Mühe.</p>${BILD}
  <ol class="steps li-schritte"><li>Am besten zwei Lampen von beiden Seiten oder ein Lichtring.</li><li>Nur eine Lampe? Stell sie nah ans Handy, etwas darüber.</li><li>Nicht in die Flugbahn und nicht in die Kamera leuchten.</li><li>Erst die Lampe an, dann die leere Scheibe übernehmen.</li></ol>
  <button class="btn-acc" data-act="closeM" style="width:100%">Alles klar</button>`);
// Beim Einrichten: etwa alle 0,6 Sekunden (js/camcheck.js). Nur wenn das Netz auf der Scheibe liegt, sonst wäre die Zahl geraten
function messen(){
  if(!Cam.stream||!Cam.pts||!work.width)return weg();
  const w=work.width,h=work.height,k=w+'x'+h+Cam.pts.map(p=>p.map(Math.round)).join();let l=null;
  try{const cal=Vision.calibrate(Cam.pts,w,h),[x0,y0,x1,y1]=cal.roi,box=[x0,y0,x1-x0,y1-y0],d=wx.getImageData(...box).data;
    if(k!==altP||Date.now()-verT>4000){verT=Date.now();sitzt=(Vision.verify(cal,wx.getImageData(0,0,w,h).data)??0)>=.7}
    if(k!==altP){alt=null;altP=k}
    if(sitzt){const r=alt&&Vision.rauschen(alt,d,cal,box);if(r!=null&&r<8)rl=[...rl,r].slice(-6);
      // Einzelne Werte sind ganze Zahlen, erst das Mittel ist mit der Grenze vergleichbar
      if(rl.length>1)l=Vision.licht(cal,d,st,rl.reduce((a,b)=>a+b)/rl.length,box);
      else{const n=Vision.licht(cal,d,st,0,box);if(n?.dunkel)l=n}}   // zu dunkel ist auch ohne Rauschwert klar
    alt=d}catch(e){return}
  if(l)st=l;zeig()}
function weg(){alt=st=null;rl=[];war=false;bis=0;altP='';const e=document.getElementById('camLicht');if(e)e.hidden=true}
const stufe=()=>view==='camera'&&sitzt&&st?.fest!=null?st.fest:null;
function zeig(){const e=document.getElementById('camLicht'),s=stufe();if(!e)return;
  if(e.hidden&&(window.Scan?.gross()||$('scanSuch')))return;   // „Scheibe erkannt“ (js/scan.js) darf erst ausspielen
  // Kurz bestätigen, dass es jetzt reicht, dann ist die Zeile wieder weg
  if(s===0&&war){war=false;bis=Date.now()+5000}
  const k=s>0?String(s):Date.now()<bis?'gut':'';if(s>0){war=true;bis=0}
  if(e.dataset.k!==k){e.dataset.k=k;e.className=k==='gut'?'gut':'';e.hidden=!k;
    e.innerHTML=!k?'':k==='gut'?`<div><b>Jetzt reicht das Licht</b>${anzeige(1)}</div>`:`<div><b>${s>1?'Zu dunkel<span> für die Kamera</span>':'Etwas dunkel<span>. Eine Lampe auf die Scheibe hilft.</span>'}</b>${anzeige(st.pegel)}</div><button data-act="lichtHilfe">So geht’s</button>`;window.CamFit?.()}
  else if(s>0)pegel(e,Math.min(st.pegel,.9))}
const _stop=Cam.stop.bind(Cam);Cam.stop=function(){weg();return _stop.apply(this,arguments)};
window.Licht={bild:BILD,messen,stufe,anzeige,pegel};
})();
