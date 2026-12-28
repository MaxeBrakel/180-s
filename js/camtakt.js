/* 180's – Kamera bei wenig Licht: Mit 15 statt 30 Bildern pro Sekunde darf das Handy jedes Bild länger belichten. Ob es das wirklich tut, ist je Handy verschieden.
   Deshalb misst die App selbst: beim Einrichten, bei leerer Scheibe und wenig Licht, erst normal, dann langsam. Nur bei klarem Gewinn bleibt es langsam, sonst geht es zurück.
   Einmal je Kamerastart und nur, bevor die leere Scheibe übernommen ist. Danach bleibt die Rate fest, das Leerbild entsteht also immer schon mit ihr. */
(()=>{
const LANGSAM=15,WARTE=1500,VERSUCHE=3;
const track=()=>Cam.stream?.getVideoTracks?.()[0],pause=ms=>new Promise(r=>setTimeout(r,ms));
let fr=0,lauf=0,fertig=null,n=0,wert=null;   // fr: gewählte Rate, 0 = nichts vorgegeben. fertig: Kamera, für die schon entschieden ist
// Rauschen aus zwei Bildern hintereinander: mittlerer Unterschied auf der Scheibe. null: dazwischen hat sich etwas bewegt oder es ist zweimal dasselbe Bild
function rauschen(a,b,cal){const[x0,y0,x1,y1]=cal.roi,W=x1-x0,H=y1-y0;let s=0,k=0,weg=0;
  for(let i=0;i<4000;i++){const j=((y0+(i*104729)%H)*cal.w+x0+(i*7919)%W)*4+1,d=Math.abs(a[j]-b[j]);if(d>14)weg++;else{s+=d;k++}}
  return!s||weg>200?null:s/k*.886}
const mitte=l=>[...l].sort((a,b)=>a-b)[l.length>>1];
// Darf gerade gemessen werden? Netz sitzt, Scheibe leer, niemand zieht an den Punkten
const geht=s=>view==='camera'&&Cam.stream===s&&!Cam.on&&!Cam.waitT&&Cam.pts&&drag<0&&!document.hidden;
async function messen(s){const cal=Vision.calibrate(Cam.pts,work.width,work.height),L=[],R=[];let vor=null,d=null;
  for(let i=0;i<14&&L.length<6;i++){await pause(100);if(!geht(s)||work.width!==cal.w||work.height!==cal.h)return null;d=wx.getImageData(0,0,cal.w,cal.h).data;if(vor){const r=rauschen(vor,d,cal);if(r!=null){L.push(r);const q=Vision.rauschen?.(vor,d,cal);if(q!=null)R.push(q)}}vor=d}
  if(L.length<4||(Vision.verify(cal,d)??0)<.75||Vision.stuck(cal,d).hit)return null;
  const l=Vision.licht(cal,d,null,R.length?R.reduce((s,v)=>s+v,0)/R.length:undefined);return l&&{rau:+mitte(L).toFixed(2),hell:Math.round(l.hell),wenig:!!(l.dunkel||l.stufe)}}
// Rate setzen, Auflösung und Zoom bleiben. Kommt etwas anderes heraus, gilt es als misslungen
async function setze(t,f,normal){const s=t.getSettings(),z=s.zoom;
  await t.applyConstraints({width:{ideal:s.width},height:{ideal:s.height},...(f?{frameRate:{ideal:f,max:f}}:{frameRate:{ideal:normal}}),...(z?{advanced:[{zoom:z}]}:{})});
  const u=t.getSettings();return u.width===s.width&&u.height===s.height&&(!z||u.zoom==null||Math.abs(u.zoom-z)<=.05)&&(!f||!u.frameRate||u.frameRate<=f+1)}
const besser=(a,b)=>b.rau<=a.rau*.75&&b.hell>=a.hell*.95||b.hell>=a.hell*1.15&&b.rau<=a.rau*1.1;
async function probe(){const s=Cam.stream,t=track();if(lauf||!s||!t||fertig===s||!geht(s))return;
  const c=t.getCapabilities?.().frameRate;if(!c||!(c.min<=LANGSAM&&c.max>LANGSAM+5)||!t.applyConstraints){fertig=s;return}
  lauf=1;let an=false;const normal=Math.round(t.getSettings().frameRate||30);
  try{if(normal<=LANGSAM+2){fertig=s;return}
    const a=await messen(s);if(!a||!a.wenig)return;   // hell genug: nichts anfassen, später noch einmal nachsehen
    n++;an=true;const ok=await setze(t,LANGSAM,normal);if(ok)await pause(WARTE);const b=ok&&geht(s)?await messen(s):null;
    if(b)wert={an:besser(a,b)?1:0,rate:LANGSAM,rauV:a.rau,rauN:b.rau,hellV:a.hell,hellN:b.hell};
    if(b&&wert.an&&geht(s)){fr=LANGSAM;an=false;fertig=s}else if(b||!ok||n>=VERSUCHE)fertig=s;if(an&&wert)wert.an=0}
  catch(e){fertig=s}
  finally{if(an)try{await setze(t,0,normal)}catch{}lauf=0}}
const _start=Cam.start.bind(Cam);Cam.start=async function(){fr=0;n=0;wert=null;fertig=null;return _start()};
setInterval(()=>{if(Cam.stream&&geht(Cam.stream)&&fertig!==Cam.stream&&!lauf)probe()},2000);
window.CamTakt={rauschen,besser,probe,get wert(){return wert},get rate(){return fr?{frameRate:{ideal:fr,max:fr}}:{}}};
})();
