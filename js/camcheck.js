/* 180's – Kamera-Assistent: prüft beim Einrichten live Licht, Schatten, Schärfe, Bildgröße, Winkel und Ruhe
   und sagt konkret, was zu tun ist. Läuft nur auf der Kamera-Seite. */
(()=>{
let prev=null,timer=0,last=null;
const lum=(d,i)=>d[i]*.299+d[i+1]*.587+d[i+2]*.114;
function measure(){
  if(!Cam.stream||!Cam.pts||!work.width)return null;
  const w=work.width,h=work.height,P=Cam.pts;
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);
  const d1=Math.hypot(P[0][0]-P[2][0],P[0][1]-P[2][1]),d2=Math.hypot(P[1][0]-P[3][0],P[1][1]-P[3][1]);
  // Bereich der Scheibe (Double-Ring + etwas Rand), auf Bild begrenzt
  const cx=xs.reduce((a,b)=>a+b)/4,cy=ys.reduce((a,b)=>a+b)/4,r=Math.max(d1,d2)/2;
  const x0=Math.max(0,Math.floor(cx-r)),x1=Math.min(w-1,Math.ceil(cx+r)),y0=Math.max(0,Math.floor(cy-r)),y1=Math.min(h-1,Math.ceil(cy+r));
  if(x1-x0<20||y1-y0<20)return null;
  const img=wx.getImageData(x0,y0,x1-x0,y1-y0),d=img.data,W=img.width,H=img.height;
  const step=Math.max(1,Math.round(Math.min(W,H)/160));
  let sum=0,n=0,grad=0,gn=0,mv=0,mn=0;const q=[0,0,0,0],qn=[0,0,0,0];const cur=[];
  for(let y=step;y<H-step;y+=step)for(let x=step;x<W-step;x+=step){
    const dx=x-W/2,dy=y-H/2;if(dx*dx+dy*dy>(W/2)*(H/2))continue;
    const i=(y*W+x)*4,L=lum(d,i);sum+=L;n++;
    const k=(dx<0?0:1)+(dy<0?0:2);q[k]+=L;qn[k]++;
    // Schärfe: Kontrast zum direkten Nachbarn (Kanten der Drähte und Zahlen)
    grad+=Math.abs(L-lum(d,i+4))+Math.abs(L-lum(d,i+W*4));gn++;
    cur.push(L);
  }
  if(!n)return null;
  if(prev&&prev.length===cur.length){for(let i=0;i<cur.length;i++){mv+=Math.abs(cur[i]-prev[i]);mn++}}
  prev=cur;
  const qm=q.map((s,i)=>s/Math.max(1,qn[i]));
  return{light:sum/n,even:Math.min(...qm)/Math.max(1,Math.max(...qm)),sharp:grad/gn,size:Math.max(d1,d2)/Math.min(w,h),angle:Math.min(d1,d2)/Math.max(d1,d2),move:mn?mv/mn:null};
}
// Ampel: 2 = gut, 1 = geht so, 0 = schlecht
function rate(m){
  const r=[];
  // Sitzt das Netz, zählt die genaue Messung (js/licht.js): Die Kamera hellt auf, das ganze Bild sieht dann hell genug aus
  const st=window.Licht?.stufe();
  r.push(['Licht',st===2||m.light<45?0:st||m.light<70?1:m.light>215?0:m.light>195?1:2,st===1?'Etwas dunkel. Dunkle Pfeile sieht die Kamera schlechter, eine Lampe auf die Scheibe hilft.':st===2||m.light<70?'Zu dunkel. Mach mehr Licht an, am besten eine Lampe nah am Handy.':m.light>195?'Zu hell. Direktes Licht und Blitz-Reflexe vermeiden.':'Hell genug.']);
  r.push(['Schatten',m.even<.45?0:m.even<.62?1:2,m.even<.62?'Eine Seite ist deutlich dunkler. Stell die Lampe nah ans Handy oder nimm zwei Lampen, eine von jeder Seite.':'Gleichmäßig ausgeleuchtet.']);
  r.push(['Schärfe',m.sharp<3.5?0:m.sharp<6?1:2,m.sharp<6?'Bild unscharf. Linse putzen und zum Fokussieren auf die Scheibe tippen.':'Drähte gut erkennbar.']);
  r.push(['Größe',m.size<.35?0:m.size<.55?1:m.size>.98?1:2,m.size<.55?'Scheibe zu klein im Bild. Näher ran oder zoomen.':m.size>.98?'Etwas weiter weg, die ganze Scheibe muss ins Bild.':'Scheibe füllt das Bild gut.']);
  r.push(['Winkel',m.angle<.6?0:m.angle<.75?1:2,m.angle<.75?'Zu schräg. Handy weiter nach vorn, höchstens ca. 45° seitlich.':'Winkel passt.']);
  if(m.move!=null)r.push(['Ruhe',m.move>9?0:m.move>4?1:2,m.move>4?'Das Bild wackelt. Stativ oder Halterung benutzen.':'Steht ruhig.']);
  return r;
}
function render(){
  const box=document.getElementById('camCheck');if(!box)return;
  if(!Cam.stream){box.hidden=true;return}
  const m=measure();if(!m){box.hidden=true;return}
  window.Licht?.messen();
  const r=rate(m);last={m,r};
  const col=['#ff3d5e','#ffb020','#2fe08b'],bad=r.filter(x=>x[1]<2);
  const score=r.reduce((a,x)=>a+x[1],0)/(r.length*2);
  box.hidden=false;
  // Der Knopf darf beim Messen nicht neu entstehen, sonst geht ein Tipp darauf verloren
  if(!box.querySelector('.cc-t'))box.innerHTML='<div class="cc-t"></div><button class="cc-lampe" data-act="lichtHilfe" hidden>So steht die Lampe gut</button>';
  box.querySelector('.cc-lampe').hidden=!bad.some(x=>x[0]==='Schatten');
  box.querySelector('.cc-t').innerHTML=`<div class="row" style="align-items:center;gap:10px;margin-bottom:10px"><h3 class="grow">Kamera-Check</h3><b class="mono" style="color:${col[score>.85?2:score>.6?1:0]}">${Math.round(score*100)}%</b></div>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:${bad.length?10:0}px">${r.map(([t,v])=>`<div style="display:flex;align-items:center;gap:6px;font-size:13px"><span style="width:9px;height:9px;border-radius:50%;background:${col[v]};flex:none"></span>${t}</div>`).join('')}</div>
   ${bad.length?`<ul class="soft" style="margin:0;padding-left:18px;font-size:13px;line-height:1.45">${bad.slice(0,3).map(x=>`<li>${x[2]}</li>`).join('')}</ul>`:`<p class="soft" style="margin:0;font-size:13px">Bild passt. Liegt das gelbe Netz auf den Drähten, „Leere Scheibe übernehmen“ tippen.</p>`}`;
}
const _dc=drawCam;
drawCam=function(msg){_dc(msg);const cb=document.getElementById('camBox');if(cb&&!document.getElementById('camCheck')){const d=document.createElement('section');d.id='camCheck';d.className='card';d.style.marginTop='12px';d.hidden=true;cb.after(d)}
  clearInterval(timer);prev=null;if(Cam.stream){render();timer=setInterval(()=>{if(view!=='camera'||!Cam.stream){clearInterval(timer);return}render()},600)}};
window.CamCheck={measure,rate,last:()=>last};
/* ---------- Lernaufnahmen an 180's senden ---------- */
// Beim Übernehmen der leeren Scheibe ein Gesamtbild merken (hilft beim Auswerten von Licht und Winkel)
const _arm=Cam.arm.bind(Cam);
try{if(!localStorage.getItem('180.camFrameBox'))localStorage.removeItem('180.camFrame')}catch(e){} // alte Vollbilder (mit Raum) nicht hochladen
// Datenschutz: nur den Ausschnitt um die Scheibe speichern (Mitte + 1,35 × Double-Radius), nie das ganze Kamerabild mit Raum oder Personen
Cam.arm=function(){_arm();try{const P=Cam.pts;if(!P||P.length<4||!work.width)return;
  const cx=P.reduce((a,p)=>a+p[0],0)/P.length,cy=P.reduce((a,p)=>a+p[1],0)/P.length,r=Math.max(...P.map(p=>Math.hypot(p[0]-cx,p[1]-cy)))*1.35;
  const x0=Math.max(0,Math.floor(cx-r)),y0=Math.max(0,Math.floor(cy-r)),x1=Math.min(work.width,Math.ceil(cx+r)),y1=Math.min(work.height,Math.ceil(cy+r)),sw=x1-x0,sh=y1-y0;if(sw<20||sh<20)return;
  const c=document.createElement('canvas'),k=Math.min(1,720/Math.max(sw,sh));c.width=Math.round(sw*k);c.height=Math.round(sh*k);c.getContext('2d').drawImage(work,x0,y0,sw,sh,0,0,c.width,c.height);
  localStorage.setItem('180.camFrame',c.toDataURL('image/jpeg',.78));localStorage.setItem('180.camFrameBox',JSON.stringify([x0,y0,sw,sh]))}catch(e){}};
ACT.recUpload=()=>{const fix=REC.filter(r=>r.fix).length;
  openModal(`<h2>An 180's senden</h2><p class="soft" style="margin:6px 0 12px">${REC.length} erkannte Pfeile, davon ${fix} von dir korrigiert, dazu ein Bild der leeren Scheibe. Damit wird die Erkennung für deine Scheibe verbessert. Es werden nur Bilder der Scheibe gesendet.</p>
   <label class="label" for="recNote">Was ist dir aufgefallen? (freiwillig)</label><textarea id="recNote" rows="3" maxlength="900" style="width:100%;margin:6px 0 12px" placeholder="z. B. Pfeile im Triple 20 werden oft als 1 erkannt"></textarea>
   <button class="btn-acc" data-act="recSend" style="width:100%">Jetzt senden</button>`)};
ACT.recSend=async el=>{const sb=window.__sb;if(!sb){toast('Keine Verbindung zum Server.');return}
  el.disabled=true;el.textContent='Wird gesendet …';
  const shots=REC.slice(),note=(document.getElementById('recNote')?.value||'').trim().slice(0,900)||null;
  let user_id=null;try{user_id=(await sb.auth.getUser()).data?.user?.id||null}catch{}
  const row={user_id,device:(navigator.userAgent||'').slice(0,280),cal:(()=>{try{const c=JSON.parse(localStorage.getItem('180.cal')||'null');return c&&{...c,crop:JSON.parse(localStorage.getItem('180.camFrameBox')||'null')}}catch{return null}})(),
    frame:localStorage.getItem('180.camFrame'),shots,n:shots.length,nfix:shots.filter(r=>r.fix).length,note};
  const{error}=await sb.from('cam_uploads').insert(row);
  if(error){el.disabled=false;el.textContent='Nochmal versuchen';toast(/Zu viele/.test(error.message)?'Zu viele Uploads. Versuch es später nochmal.':'Senden fehlgeschlagen. Internet da?');return}
  REC.length=0;recSave();closeModal();toast('Danke! '+mz(shots.length,'Aufnahme ist','Aufnahmen sind')+' angekommen.');if(view==='camera')go('camera')};

})();
