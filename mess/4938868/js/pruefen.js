/* 180's – Spiel prüfen (Testmodus): Nach dem Spiel jede Aufnahme am Foto durchgehen. Stimmt alles, reicht ein Tipp.
   Sonst Pfeil wählen und die echte Spitze im Foto antippen: Daraus wird die Wahrheit, an der die Erkennung gemessen und später trainiert wird. */
(()=>{
let S=null;
const bild=u=>new Promise((r,n)=>{const i=new Image;i.onload=()=>r(i);i.onerror=n;i.src=u});
async function start(){await CamLog.sichern();const l=CamLog.liste().filter(x=>x.n);if(!l.length)return toast('Noch keine Aufnahmen gespeichert.');const o=l.filter(x=>!x.ok);S={l:o.length?o:l,i:0};await lade()}
async function lade(){const v=await CamLog.hole(S.l[S.i].id).catch(()=>null);if(!v){if(S.i+1<S.l.length){S.i++;return lade()}return ende()}
  S.v=v;v.fehlt=v.fehlt||[];S.im=[];const W=v.box[2]-v.box[0],H=v.box[3]-v.box[1];let c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(await bild(v.leer),0,0);
  for(const q of v.d){const n=document.createElement('canvas');n.width=W;n.height=H;const x=n.getContext('2d');x.drawImage(c,0,0);x.drawImage(await bild(q.b),q.bx?q.bx[0]:0,q.bx?q.bx[1]:0);S.im.push(n);c=n}
  S.cal=Vision.calibrate(v.pts,v.w,v.h);S.p=v.d.map((q,i)=>i).filter(i=>v.d[i].k!=='bild'&&!v.d[i].zurueck&&v.d[i].summe==null);S.sel=-1;S.neu=false;S.z=null;S.b=letztes();zeig()}
const letztes=()=>S.p[S.p.length-1]??S.v.d.length-1; // das Foto mit allen Pfeilen
const wort=q=>q.k==='hand'?(q.true==='kein'?'von Hand → kein Pfeil':'von Hand '+q.true):q.true==='kein'?q.read+' → kein Pfeil':q.true!=null?(q.k==='unklar'?'?':q.read)+' → '+q.true:q.k==='unklar'?'?':q.read;
// Im Spiel schon geändert: das Feld stimmt, der Kreis sitzt aber noch dort, wo die Kamera falsch lag
const ohne=q=>q.true!=null&&q.true!=='kein'&&!q.tip;
function hinweis(){return S.z?'Jetzt genau auf die Spitze tippen.':S.neu?'Wo steckt der fehlende Pfeil? Tippe ungefähr auf die Spitze.':S.sel>=0?'Tippe im Foto ungefähr auf die Spitze dieses Pfeils.':'Stimmen alle Pfeile? Sonst den falschen antippen.'}
function zeig(){const v=S.v,so=soll();
  openModal(`<div id="prf"><div class="row" style="align-items:baseline;gap:10px"><h2 class="grow">Spiel prüfen</h2><small class="soft num">${S.i+1} von ${S.l.length}</small></div>
  <canvas id="prfC" aria-label="Foto der Aufnahme"></canvas><p id="prfH" class="soft" role="status">${hinweis()}</p>
  <div class="prfP">${S.p.map((i,k)=>`<button class="btn-sm${S.sel===i?' btn-acc':''}" data-act="prfSel" data-i="${i}"><small>${k+1}</small> ${esc(wort(v.d[i]))}${ohne(v.d[i])?' (Spitze noch antippen)':''}</button>`).join('')}${v.fehlt.map((f,k)=>`<button class="btn-sm" data-act="prfWeg" data-i="${k}" aria-label="Nachgetragenen Pfeil ${esc(f.l)} entfernen">+ ${esc(f.l)}</button>`).join('')}<button class="btn-sm btn-ghost${S.neu?' btn-acc':''}" data-act="prfNeu">Pfeil fehlt</button></div>
  ${v.d.some(q=>q.true!=null)?'<small class="soft">Links vom Pfeil → steht, was die App gelesen hat, rechts deine Korrektur.</small>':''}
  ${so?`<small class="soft">Endstand im Spiel, mit deinen Korrekturen: ${esc(so)}</small>`:''}
  ${S.sel>=0?'<button class="btn-sm btn-ghost" data-act="prfKein">Da steckt gar kein Pfeil</button>':''}
  <div class="row" style="gap:8px;margin-top:10px"><button class="btn-ghost" data-act="prfZur" ${S.i?'':'disabled'}>Zurück</button><button class="btn-acc grow" data-act="prfOk">${v.d.some(q=>q.true!=null)||v.fehlt.length?'Fertig, weiter':'Alles richtig'}</button></div></div>`);mal();$('prfC').onclick=tipp}
// Was im Spiel eingetragen wurde: die nächste Aufnahme nach diesen Bildern
function soll(){const v=S.v,e=v.t+(v.d[v.d.length-1]?.t||0),s=store.get('camSoll',[]).filter(x=>x.t>=e-1500&&x.t<e+90000).sort((a,b)=>a.t-b.t)[0];return s?s.l.map(x=>x.replace(/\(.*/,'')).join(' '):''}
const px=(x,y)=>{const p=Vision.map(S.cal.H,x,y);return[p[0]-S.v.box[0],p[1]-S.v.box[1]]};
function mal(){const c=$('prfC');if(!c)return;const k=S.im[S.b],z=S.z,s=z?Math.min(k.width,k.height)/5:0,r=z?[z[0]-s/2,z[1]-s/2,s,s]:[0,0,k.width,k.height];S.r=r;c.width=900;c.height=Math.round(900*r[3]/r[2]);const x=c.getContext('2d'),f=900/r[2];x.fillStyle='#111';x.fillRect(0,0,c.width,c.height);x.drawImage(k,r[0],r[1],r[2],r[3],0,0,c.width,c.height);
  const ring=(p,t,on)=>{const X=(p[0]-r[0])*f,Y=(p[1]-r[1])*f;x.lineWidth=on?6:4;x.strokeStyle='#000';x.beginPath();x.arc(X,Y,z?26:17,0,7);x.stroke();x.lineWidth-=2.5;x.strokeStyle=on?'#d6262f':'#ffe03a';x.stroke();x.font='700 30px sans-serif';x.lineWidth=6;x.strokeStyle='#000';x.strokeText(t,X+24,Y-16);x.fillStyle='#fff';x.fillText(t,X+24,Y-16)};
  S.p.forEach((i,n)=>{const q=S.v.d[i];if(i<=S.b&&q.true!=='kein'&&(q.tip||q.x!=null))ring(px(...(q.tip||[q.x,q.y])),String(n+1),S.sel===i)});S.v.fehlt.forEach(q=>ring(px(...q.tip),'+',false))}
function tipp(e){if(S.sel<0&&!S.neu)return;const c=$('prfC'),b=c.getBoundingClientRect(),X=S.r[0]+(e.clientX-b.left)/b.width*S.r[2],Y=S.r[1]+(e.clientY-b.top)/b.height*S.r[3];
  if(!S.z){S.z=[X,Y];$('prfH').textContent=hinweis();return mal()}
  const m=Vision.map(S.cal.inv,X+S.v.box[0],Y+S.v.box[1]).map(v=>+v.toFixed(1)),l=lab(hitAt(m[0],m[1]));
  if(S.neu)S.v.fehlt.push({tip:m,l});else{const q=S.v.d[S.sel];q.tip=m;q.true=q.read===l?null:l}
  S.z=null;S.neu=false;S.sel=-1;S.b=letztes();zeig()}
async function weiter(){const v=S.v;v.gepr=1;for(const i of S.p)v.d[i].ok=v.d[i].true==null;await CamLog.put(v);if(++S.i>=S.l.length)return ende();return lade()}
function ende(){S=null;openModal(`<h2>Alles geprüft</h2><p class="soft" style="margin:6px 0 14px">Danke. Erstelle jetzt die Kamera-Datei und schick sie los.</p><div class="col" style="gap:8px"><button class="btn-acc" data-act="camLog">Spiel verschicken</button><button class="btn-ghost" data-act="closeM">Später</button></div>`)}
Object.assign(ACT,{prfStart:()=>start(),prfSel:e=>{const i=+e.dataset.i;S.sel=S.sel===i?-1:i;S.neu=false;S.z=null;S.b=S.sel>=0?i:letztes();zeig()},prfNeu:()=>{S.neu=!S.neu;S.sel=-1;S.z=null;S.b=S.im.length-1;zeig()},prfWeg:e=>{S.v.fehlt.splice(+e.dataset.i,1);zeig()},
  prfKein:()=>{S.v.d[S.sel].true='kein';delete S.v.d[S.sel].tip;S.sel=-1;S.z=null;S.b=letztes();zeig()},prfOk:()=>weiter(),prfZur:()=>{if(S.i){S.i--;return lade()}}});
window.Pruefen={start,get s(){return S}};
})();
