/* 180's Scheibe des Gegners live: Wer wirft und es erlaubt hat, zeigt den Mitspielern den Ausschnitt seiner Scheibe als laufendes Bild.
   Weg 1: direkt von Handy zu Handy (WebRTC). Das Bild geht dabei nie über den Server, über den Raum laufen nur Angebot und Antwort.
   Weg 2, wenn das Netz keine direkte Verbindung zulässt oder der Zuschauer sie nicht will: alle paar Sekunden ein Foto über den Raum.
   Für die Wiederholung braucht es nach jedem Pfeil ein Bild (js/nah.js). Sehen alle im Raum live zu, nimmt es jeder aus seinem Livebild. Sonst geht ein Foto über den Raum.
   Läuft die Kamera auf einem zweiten Handy (js/camlink.js), sendet dieses selbst. Das Spielhandy reicht nur die Absprache durch.
   Grundsätze: ohne Zustimmung geht nichts raus, nur die Scheibe, nie Ton, nichts wird gespeichert, und ein Fehler hier darf das Spiel nie aufhalten. */
(function(){
const DEV=!!window.CamLink?.dev,PX=640,TAKTE=[12,8,5,3,1],MAXZ=3,FOTO=6000,FOTOS=8;
// Nur die eigene Adresse nach außen erfragen, darüber läuft kein Bild. Für Tests austauschbar
const eis=()=>({iceServers:window.GegnerEis||[{urls:'stun:stun.cloudflare.com:3478'}]});
const kann=()=>typeof RTCPeerConnection==='function'&&!!HTMLCanvasElement.prototype.captureStream;
const still=f=>{try{const r=f();r?.catch?.(e=>console.warn('gegner',e));return r}catch(e){console.warn('gegner',e)}};

/* ---------- Was aus dem Netz kommt, streng prüfen ---------- */
const idOk=v=>typeof v==='string'&&/^\w{8,24}$/.test(v);
// Genau eine Bildspur, kein Ton, kein Datenkanal
const sdpOk=s=>typeof s==='string'&&s.length>40&&s.length<16000&&s.startsWith('v=0')&&(s.match(/^m=/gm)||[]).length===1&&/^m=video /m.test(s);
const qOk=q=>Array.isArray(q)&&q.length===4&&q.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>-1&&v<2));
const bildOk=d=>typeof d==='string'&&d.length<160000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d);
// Alle Wege ins Netz auf einmal einsammeln: So reichen zwei Nachrichten je Verbindung
const gesammelt=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});

/* ======================================================================
   GEBER: läuft auf dem Gerät mit der Kamera
   ====================================================================== */
const Z=new Map(),mess={bilder:0,ms:0,takt:TAKTE[0]};
let cv=null,cx=null,spur=null,rand=null,uhr=0,an=false,raus=()=>{},stufe=0,fotoAn=false,fotoT=0,fotoN=0,qk='',camT=0,camF=0,msE=0,msS=0,engT=0;
// Steht die Kamera sicher auf der Scheibe? Verrutscht oder nicht eingerichtet könnte der Ausschnitt den Raum zeigen
/* „Verrutscht“ meldet der Wächter erst bei ruhigem Bild. Wer das Handy in die Hand nimmt, zeigte bis dahin den Raum (Fund von Karl). Deshalb geht nur etwas raus,
   wenn das Bild zur eingerichteten Scheibe passt und sich darin wenig bewegt, und nach einer Störung erst wieder, wenn das 600 ms lang so ist */
let los=0,blick0=null,blicke=0;const passt=()=>{const w=DEV?window.CamLink.devState.w:Cam.w,S=w?.stab,l=w?.last;if(l&&l!==blick0){blick0=l;blicke++}if(!S?.ok||l&&l.mv>l.n*.04||S.disp>(rand?.r||1e9)*.2){los=Date.now();return false}return Date.now()-los>600};
const steht=()=>!!(passt()&&Cam.stream&&Cam.on&&Cam.pts&&!Cam.lost&&(DEV?window.CamLink.devState.w&&window.CamLink.devState.wst:Cam.st)!=='shift'&&video.readyState>1&&!document.hidden);
function ausschnitt(){
  const xs=Cam.pts.map(p=>p[0]),ys=Cam.pts.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2,r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*.64;
  // Kleine Nachführungen der Kamera sollen das Bild nicht zappeln lassen
  if(!rand||rand.w!==work.width||Math.hypot(rand.x-x,rand.y-y)>r*.02||Math.abs(rand.r-r)>r*.02)rand={x,y,r,w:work.width};return r>10?rand:null}
const ecken=a=>Cam.pts.map(p=>[+((p[0]-a.x+a.r)/(2*a.r)).toFixed(4),+((p[1]-a.y+a.r)/(2*a.r)).toFixed(4)]);
function malen(x,px,a){const k=video.videoWidth/work.width,m=px/(2*a.r),x0=a.x-a.r,y0=a.y-a.r,l=Math.max(0,x0),o=Math.max(0,y0),re=Math.min(work.width,a.x+a.r),u=Math.min(work.height,a.y+a.r);
  if(l>x0||o>y0||re<a.x+a.r||u<a.y+a.r){x.fillStyle='#121b40';x.fillRect(0,0,px,px)}
  x.drawImage(video,l*k,o*k,(re-l)*k,(u-o)*k,(l-x0)*m,(o-y0)*m,(re-l)*m,(u-o)*m)}
function leinwand(){if(spur&&spur.readyState==='live')return;cv=document.createElement('canvas');cv.width=cv.height=PX;cx=cv.getContext('2d',{alpha:false});cx.fillStyle='#121b40';cx.fillRect(0,0,PX,PX);spur=cv.captureStream().getVideoTracks()[0];try{spur.contentHint='detail'}catch{}}
/* Takt: Die Erkennung hat Vorrang. Kommt das Handy nicht nach, gibt es weniger Bilder in der Sekunde */
/* Jedes Bild wartet, bis die Erkennung danach noch einmal ganz hingeschaut und die Scheibe wiedergefunden hat. Erst dann geht es raus, sonst fällt es weg.
   So verlässt auch das erste verwackelte Bild das Handy nicht. Zwei Blicke, weil der erste einen beginnenden Schwenk noch durchgehen lassen kann.
   Schaut die Erkennung gerade nicht hin, geht auch nichts raus */
const wart=[],leer3=[];let malT=0;const weg3=()=>{while(wart.length)leer3.push(wart.pop().c)};
/* Gemalt wird nur direkt nach einem Blick der Erkennung (Cam.loop ruft nach(t0)), in der Pause bis zu ihrem nächsten Blick 80 ms nach t0. Dazwischen gemalt, käme ihr nächster Blick zu spät.
   Reicht die Pause nicht, fällt das Bild aus, höchstens zwei Sekunden lang */
function nach(t0){if(an)lauf(80-(performance.now()-t0))}
function lauf(pause){clearTimeout(uhr);uhr=0;if(!an)return;const soll=1000/TAKTE[stufe],t=performance.now(),dran=pause!==undefined&&(pause>msE*1.2||t-malT>2000);
  still(()=>{if(!steht())return weg3();if(!dran)return;const a=ausschnitt();if(!a)return weg3();let ms=0;
    const direkt=[...Z.values()].some(z=>z.pc.connectionState==='connected'),foto=fotoAn&&fotoN<FOTOS&&Date.now()-fotoT>FOTO,F=blicke;
    let b=null;while(wart.length&&F>=wart[0].F+2){if(b)leer3.push(b.c);b=wart.shift()}
    if(b){if(direkt&&cx){cx.drawImage(b.c,0,0);mess.bilder++}
      if(foto){fotoT=Date.now();fotoN++;const c=document.createElement('canvas');c.width=c.height=Math.min(480,Math.round(2*b.a.r*video.videoWidth/work.width));c.getContext('2d').drawImage(b.c,0,0,c.width,c.width);raus({a:'bild',d:c.toDataURL('image/jpeg',.55),q:b.q})}
      leer3.push(b.c)}
    if((direkt||foto)&&t-malT>=soll-25&&wart.length<4){malT=t;let c=leer3.pop();if(!c){c=document.createElement('canvas');c.width=c.height=PX}malen(c.getContext('2d',{alpha:false}),PX,a);wart.push({c,a,F,q:ecken(a)})}
    ms=performance.now()-t;mess.ms+=ms;msS+=ms;
    // Das Zeigen darf höchstens ein Achtel der Rechenzeit nehmen. Schaut die Erkennung zu selten hin (üblich sind gut 12 Bilder in der Sekunde),
    // nur noch ein Fünfundzwanzigstel, bis sie sich 20 Sekunden lang erholt hat
    if(malT===t){msE=msE?msE*.9+msS*.1:msS;msS=0}
    if(t-camT>2000){const f=Cam.dbg?.fr||0,je=(f-camF)/(t-camT)*1000;if(camT&&t-camT<4000){if(je<10)engT=t;const eng=engT&&t-engT<20000;let b=0;while(b<TAKTE.length-1&&msE*TAKTE[b]>(eng?40:125))b++;stufe=b}camT=t;camF=f}
    mess.takt=TAKTE[stufe];
    const q=ecken(a),k=q.flat().map(v=>v.toFixed(2)).join();if(k!==qk){qk=k;for(const[v,z]of Z)raus({a:'q',v,n:z.n,q})}});
  // Öfter nachsehen als malen, damit keine Störung zwischen zwei Bildern durchrutscht
  uhr=setTimeout(lauf,60)}
const Geber={
  // dran: Der Spieler hat zugestimmt und wirft gerade
  an(d,f){if(d&&!an){fotoN=0;fotoT=0;camT=0}an=d;raus=f||raus;if(d&&!uhr)lauf();if(!d){clearTimeout(uhr);uhr=0;weg3()}},
  foto(f){fotoAn=f},
  async will(v,n,f){raus=f||raus;if(!kann()||!Cam.stream||!Cam.on)return;Geber.zu(v);if(Z.size>=MAXZ)return;leinwand();
    const pc=new RTCPeerConnection(eis()),z={pc,n};Z.set(v,z);
    const ende=()=>{if(Z.get(v)===z)Geber.zu(v)};
    pc.onconnectionstatechange=()=>{clearTimeout(z.t);if(pc.connectionState==='failed'||pc.connectionState==='closed')ende();else if(pc.connectionState!=='connected')z.t=setTimeout(ende,12000)};z.t=setTimeout(ende,20000);
    pc.addTransceiver(spur,{direction:'sendonly',sendEncodings:[{maxBitrate:800000,maxFramerate:TAKTE[0]}]});
    await pc.setLocalDescription(await pc.createOffer());await gesammelt(pc);if(Z.get(v)!==z)return;
    const a=steht()&&ausschnitt();raus({a:'offer',v,n,sdp:pc.localDescription.sdp,q:a?ecken(a):null})},
  async antwort(v,n,sdp){const z=Z.get(v);if(!z||z.n!==n||!sdpOk(sdp)||z.pc.signalingState!=='have-local-offer')return;await z.pc.setRemoteDescription({type:'answer',sdp})},
  zu(v){const z=Z.get(v);if(!z)return;Z.delete(v);clearTimeout(z.t);try{z.pc.close()}catch{}},
  nur(l){for(const v of[...Z.keys()])if(!l.includes(v))Geber.zu(v)},
  alleZu(){Geber.an(false);fotoAn=false;for(const v of[...Z.keys()])Geber.zu(v);leer3.length=0;if(spur){spur.stop();spur=cv=cx=null}},
  get zahl(){return Z.size}};

/* ---------- Kamera-Handy: tut nur, was das Spielhandy sagt, und hört von selbst auf, wenn es schweigt ---------- */
if(DEV){let sagT=0,frei=false;const hin=m=>window.CamLink.zumHaupt?.({k:'gg',...m});
  const schild=()=>{const t=document.querySelector('#clRun .cl-top');let e=$('ggKam');if(!frei||!t)return void e?.remove();if(!e){$('clDConn')?.insertAdjacentHTML('afterend','<b id="ggKam" role="status"></b>');e=$('ggKam')}if(!e)return;const s=an?'Wird gezeigt':'Zeigen an';if(e.textContent!==s)e.textContent=s;e.classList.toggle('an',an)};
  setInterval(()=>{if(frei&&Date.now()-sagT>10000){frei=false;Geber.alleZu()}schild()},500);
  window.Gegner={nach,amKam(p){still(()=>{
    if(p.a==='an'){sagT=Date.now();frei=!!p.frei;if(!frei)Geber.alleZu();else{if(Array.isArray(p.nur))Geber.nur(p.nur);Geber.an(!!p.dran,hin);Geber.foto(!!p.foto)}return schild()}
    if(!frei||!idOk(p.v)||!idOk(p.n))return;
    if(p.a==='will')return Geber.will(p.v,p.n,hin);if(p.a==='answer')return Geber.antwort(p.v,p.n,p.sdp);if(p.a==='zu'&&Z.get(p.v)?.n===p.n)Geber.zu(p.v)})},geber:Geber,mess};
  return}

/* ======================================================================
   SPIELHANDY
   ====================================================================== */
/* Hauptschalter für alle: livebild.json neben index.html. Steht dort "an": false, ist das Livebild überall aus, spätestens eine Minute nachdem die Datei online ist.
   Dann gilt wieder allein, was es vorher gab: nach jedem Pfeil ein Foto, wenn man es erlaubt. Ohne Antwort bleibt es aus, ein Aussetzer im laufenden Spiel ändert fünf Minuten lang nichts */
/* Probe: Steht dort dazu "probe": true, läuft es auf Geräten, die einmal mit ?livebild=an geöffnet wurden. Aus geht es mit ?livebild=aus oder in den Einstellungen,
   und für alle Probegeräte mit "probe": false. Liegt die App auf dem Startbildschirm, erreicht der Aufruf sie nicht: Dann die Überschrift der Einstellungen drei Sekunden halten.
   Zu sehen ist davon nichts. Die Zustimmungen im Raum braucht es genauso */
let AN=false,anT=0,fragT=0,PROBE=store.get('livebild',0)===1,letzt=null;
const gilt=()=>!!letzt&&(letzt.an||PROBE&&letzt.probe===true);
const probe=v=>{PROBE=v;store.set('livebild',v?1:0);setze(gilt());toast(v?'Livebild: Dieses Gerät ist bei der Probe dabei. Zeigen und Zusehen erlaubst du im Online-Raum.':'Livebild: Die Probe ist auf diesem Gerät aus.',6000)};
{const q=new URLSearchParams(location.search).get('livebild');if(q==='an'||q==='aus'){history.replaceState(history.state,'',location.pathname);setTimeout(()=>probe(q==='an'),600)}}
ACT.ggProbeAus=()=>{closeModal();probe(false)};
function halten(h){if(!h)return;let t=0;const los=()=>clearTimeout(t);h.style.cssText+=';-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';h.addEventListener('pointerdown',()=>{los();t=setTimeout(()=>{if(h.isConnected&&!PROBE){closeModal();probe(true)}},3000)});for(const e of['pointerup','pointercancel','pointerleave'])h.addEventListener(e,los)}
function haupt(){const jetzt=Date.now();if(anT&&AN&&jetzt-anT>300000)setze(false);if(!window.ON?.code||jetzt-fragT<(anT?60000:10000))return;fragT=jetzt;
  fetch('livebild.json?nc='+jetzt,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(typeof j?.an!=='boolean')return;anT=Date.now();letzt=j;setze(gilt())}).catch(()=>{})}
function setze(v){if(AN===v)return;AN=v;still(()=>{takt();if(view==='online'&&$('modal').hidden)go('online');else if(view==='game')updPlay()})}
const frei=()=>AN&&!!(SET.onBild&&SET.onLive&&SET.onRaum===window.ON?.code),B=window.OnBild,spielt=()=>!!(G?.online&&G.over===null&&B.gid()===G.online.gid);
// Wo steckt die Kamera? hier, auf dem zweiten Handy oder nirgends
const wo=()=>Cam.stream?Cam.on?'hier':null:window.CamLink?.hold()&&window.CamLink.main.st?.armed&&!window.CamLink.main.st.lost?'kam':null;
const bereit=()=>frei()&&spielt()&&!!wo();
const zuKam=m=>window.CamLink?.zumKam?.({k:'gg',...m});
const fotoV={},willT={};let kamT=0,kamK='',kamAn=false,gid=null,meld=null;
/* ---------- Selbst zeigen ---------- */
// Alles, was das Gerät mit der Kamera verschickt, geht hier durch: nur an Mitspieler, nur solange es erlaubt ist
function vomGeber(m){if(!bereit())return;
  if(m.a==='bild'){if(B.dran()&&bildOk(m.d)&&qOk(m.q))B.senden({t:'bild',s:B.stand(),d:m.d,q:m.q});return}
  if(!idOk(m.v)||!idOk(m.n)||!B.mit(m.v))return;
  if(m.a==='offer'&&sdpOk(m.sdp))B.senden({t:'gg',a:'offer',to:m.v,n:m.n,sdp:m.sdp,q:qOk(m.q)?m.q:null});
  else if(m.a==='q'&&qOk(m.q))B.senden({t:'gg',a:'q',to:m.v,n:m.n,q:m.q})}
// Wer meldet, dass er live zusieht. Gilt nur für diese Aufnahme, danach meldet er sich neu
const siehtV={},fortT={};
const alleLive=()=>{if(!bereit()||!B.dran())return false;const l=B.raum(),jetzt=Date.now();return l.length>0&&l.every(id=>siehtV[id]===B.stand()&&!(jetzt-(fotoV[id]||0)<5000))};
// Wer ausscheidet, dessen Verbindung schließt der Zeigende selbst. Wer nur kurz kein Netz hat, behält sie 15 Sekunden
function erlaubt(){const jetzt=Date.now();return B.andere().filter(id=>{if(B.mit(id)){delete fortT[id];return true}if(!B.am(id))return false;fortT[id]=fortT[id]||jetzt;return jetzt-fortT[id]<15000})}
function geben(){
  const b=bereit(),w=b?wo():null,d=b&&B.dran(),jetzt=Date.now(),foto=Object.entries(fotoV).some(([id,t])=>jetzt-t<22000&&B.mit(id));
  if(b!==meld){meld=b;if(G?.online)B.hallo()}   // die anderen erfahren sofort, ob es etwas zu sehen gibt
  const darf=b?erlaubt():[];Geber.nur(darf);
  if(w==='hier'){Geber.an(d,vomGeber);Geber.foto(d&&foto)}else if(Geber.zahl||an)Geber.alleZu();
  if(w==='kam'){const k=d+'|'+foto+'|'+darf;if(k!==kamK||jetzt-kamT>3000){kamK=k;kamT=jetzt;kamAn=true;zuKam({a:'an',frei:true,dran:d,foto,nur:darf})}}
  else if(kamAn){kamAn=false;kamK='';zuKam({a:'an',frei:false})}}

/* ---------- Zuschauen ---------- */
const S=new Map(),fehl={};
const sehen=()=>AN&&!!SET.onSehen&&SET.onRaum===window.ON?.code&&typeof RTCPeerConnection==='function';
function schau(id){const n=uid()+uid(),s={n,pc:null,v:null,q:null,seit:Date.now(),zahl:0,bytes:0,bildT:0};S.set(id,s);B.senden({t:'gg',a:'will',to:id,n})}
function weg(id,sagen){const s=S.get(id);if(!s)return;S.delete(id);if(s.v){s.v.srcObject=null;s.v.remove()}try{s.pc?.close()}catch{}if(sagen)B.senden({t:'gg',a:'zu',to:id,n:s.n})}
function daneben(id){weg(id,true);const f=fehl[id]=fehl[id]||{n:0};f.n++;f.bis=Date.now()+(f.n<4?1000:60000)}   // danach nur noch jede Minute versuchen, bis dahin Fotos
async function angebot(id,m){const s=S.get(id);if(!s||s.n!==m.n||s.pc||!sehen()||!sdpOk(m.sdp))return;
  const pc=s.pc=new RTCPeerConnection(eis());if(qOk(m.q))s.q=m.q;
  pc.ontrack=e=>{if(e.track.kind!=='video')return daneben(id);const v=s.v=document.createElement('video');v.muted=v.playsInline=v.autoplay=true;v.setAttribute('playsinline','');v.setAttribute('disablepictureinpicture','');v.setAttribute('aria-hidden','true');v.srcObject=new MediaStream([e.track]);
    const neu=()=>{s.neu=Date.now();if(S.get(id)===s)v.requestVideoFrameCallback(neu)};v.requestVideoFrameCallback?.(neu);zeigen()};
  pc.onconnectionstatechange=()=>{if(S.get(id)!==s)return;const c=pc.connectionState;if(c==='connected'){s.an=true;delete fehl[id]}else if(c==='failed'||c==='closed')daneben(id);s.stockt=c==='disconnected'?Date.now():0};
  await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await pc.setLocalDescription(await pc.createAnswer());await gesammelt(pc);
  if(S.get(id)===s)B.senden({t:'gg',a:'answer',to:id,n:s.n,sdp:pc.localDescription.sdp})}
let fotoBitte=0,wK='';
function schauen(){const jetzt=Date.now(),l=spielt()?B.andere():[];
  for(const[id,s]of S){if(!l.includes(id)||!B.mit(id)||!sehen()||!B.zeigt(id)){weg(id,true);continue}
    if(!s.an&&jetzt-s.seit>(s.pc?14000:5000)||s.stockt&&jetzt-s.stockt>6000){daneben(id);continue}
    // Kommen wirklich neue Bilder? Ein stehendes Bild ist kein Beweis und wird nicht gezeigt
    if(s.an&&s.v){s.pc.getStats().then(r=>r.forEach(x=>{if(x.type==='inbound-rtp'&&x.framesDecoded>s.zahl){s.zahl=x.framesDecoded;s.bytes=x.bytesReceived;s.bildT=Date.now()}})).catch(()=>{});if(s.v.paused&&s.v.isConnected)s.v.play().catch(()=>{})}}
  if(sehen()&&document.visibilityState==='visible')for(const id of l)if(!S.has(id)&&B.mit(id)&&B.zeigt(id)&&!(fehl[id]?.bis>jetzt))schau(id);
  // Kein laufendes Bild vom Werfer: um Fotos bitten
  const w=l.length&&!B.dran()?B.wer():null,k=w+'|'+B.stand();if(w&&w!==B.ich&&B.zeigt(w)&&!laeuft(w)&&(k!==wK||jetzt-fotoBitte>15000)&&jetzt-dranT>1500&&!(S.get(w)?.pc&&jetzt-Math.max(dranT,S.get(w).seit)<6000)){wK=k;fotoBitte=jetzt;B.senden({t:'gg',a:'foto',to:w})}}
let dranK='',dranT=0;
const laeuft=id=>{const s=S.get(id);return!!(s?.an&&s.v?.readyState>1&&s.bildT>dranT&&Date.now()-s.bildT<3500)};

/* ---------- Bild je Pfeil aus dem Livebild, für die Wiederholung (js/nah.js) ----------
   Ein Livebild ist unterwegs, wenn der Pfeil gemeldet wird. Deshalb zählt erst ein Bild, das deutlich nach der Meldung ankam.
   Kommt keins oder ist es zu klein, sagt der Zuschauer Bescheid und der Werfer schickt doch ein Foto */
let pfK='',pfN=0,anfang='',sagK='';const WARTE=600,ENDE=1700;
const reicht=(id,s=S.get(id))=>laeuft(id)&&s.v.videoWidth>=400&&!!s.q&&!(s.blind&&(s.neu||s.bildT)<=s.blind);
function sag(){const w=spielt()&&!B.dran()?B.wer():null;if(!w||!B.zeigt(w)||!B.andere().includes(w)){sagK='';return}
  const ja=reicht(w),k=w+'|'+B.stand()+'|'+ja;if(k===sagK)return;const vorher=sagK;sagK=k;if(!ja&&!vorher.endsWith('true'))return;B.senden({t:'gg',a:'sieht',to:w,s:B.stand(),ja})}
function nimm(w,s,t){const c=document.createElement('canvas');c.width=c.height=Math.min(640,s.v.videoWidth);c.getContext('2d',{alpha:false}).drawImage(s.v,0,0,c.width,c.height);window.Nah?.fremd({d:c.toDataURL('image/jpeg',.75),q:s.q,s:B.stand()},w,t)}
function pfeile(){const w=spielt()&&!B.dran()?B.wer():null,s=w&&S.get(w);if(!s?.v)return void(pfK='');
  const n=G.turn.length,t=Date.now();if(pfK!==dranK){pfK=dranK;pfN=n}
  if(anfang!==dranK&&reicht(w)){anfang=dranK;nimm(w,s,t)}   // auch der erste Pfeil kann schon das Finish sein
  if(n<=pfN){pfN=n;return}pfN=n;const k=dranK;if(!reicht(w))return;
  const uhr=setInterval(()=>still(()=>{const a=Date.now()-t;if(k!==dranK||S.get(w)!==s||!s.v)return clearInterval(uhr);
    if(a>=WARTE&&(s.neu||s.bildT)-t>=WARTE*.7){clearInterval(uhr);return nimm(w,s,t)}
    if(a>ENDE){clearInterval(uhr);s.blind=Date.now();sag()}}),60)}

/* ---------- Näher heran: das nächste Ziel beim Finish, die Triple 20 bei zwei Treffern ---------- */
function ziel(){if(G.mode!=='x01')return null;const j=judge(),n=G.turn.length;if(j.done)return null;
  const f=j.rem<=180&&!(G.o.in===2&&!cur().drin)&&finish(j.rem,3-n,G.o.out);
  if(n===2&&f?.length!==1&&G.turn.every(d=>d.n===20&&d.m===3))return{d:G.turn[0],z:2.6,ab:.032,t:'180 möglich'};
  if(!f?.length)return null;
  return{d:f[0],z:f.length===1?2.6:1.55,t:'Finish '+f.map(lab).join(' ')}}
function blick(e,s){const z=s.q&&ziel();let t='none',txt='';
  if(z){const[ax,ay]=aimPoint(z.d),[x,y]=Vision.map(Vision.homog(Vision.ref,s.q),ax,ay),l=c=>Math.min(0,Math.max(1-z.z,.5-c*z.z))*100;if(Number.isFinite(x)&&Number.isFinite(y)){t=`translate(${l(x).toFixed(1)}%,${l(y+(z.ab||0)).toFixed(1)}%) scale(${z.z})`;txt=z.t}}
  const b=e.querySelector('.gg-b'),c=e.querySelector('.gg-z');if(b.style.transform!==t)b.style.transform=t;if(c.textContent!==txt)c.textContent=txt;e.classList.toggle('nah',!!txt)}
function zeigen(){
  const r=$('pRight');if(view!=='game'||!r)return;
  const k=spielt()?B.wer()+'|'+B.stand():'';if(k!==dranK){dranK=k;dranT=Date.now()}
  const w=spielt()&&!B.dran()?B.wer():null,s=w&&S.get(w);let e=$('ggLive');
  if(!s?.v){e?.remove();r.classList.remove('live')}
  else{
    if(!e){r.insertAdjacentHTML('afterbegin','<figure id="ggLive"><div class="gg-b"></div><b class="gg-l">Live</b><span class="gg-z"></span></figure>');e=$('ggLive')}
    const b=e.querySelector('.gg-b');if(s.v.parentNode!==b){b.replaceChildren(s.v);s.v.play().catch(()=>{})}
    r.classList.toggle('live',laeuft(w));still(()=>blick(e,s))}
  // Aus ist aus: Auch das letzte Foto verschwindet, sobald der andere abschaltet
  r.classList.toggle('ggaus',!!(w&&ausV[w]===B.stand()&&!B.zeigt(w)));
  // Der andere zeigt seine Scheibe live, hier fehlt noch die Zustimmung. Der Knopf steht oben in der Leiste, auf dem Bild würde er Pfeile verdecken
  const g=$('gegner'),kn=schild()&&$('ggSeh'),will=!!(w&&B.zeigt(w)&&AN&&!SET.onSehen&&kann());if(kn&&kn.hidden===will)kn.hidden=!will;
  const bild=r.classList.contains('live')||!!g&&!r.classList.contains('ggaus');ruhe(bild);if(warBild&&!bild)wechsel=Date.now();warBild=bild;
  // Wessen Scheibe das ist, steht unter dem Bild: Darauf würde der Name Zahlen verdecken
  let m=$('ggName');if(!bild)m?.remove();else{if(!m){r.insertAdjacentHTML('beforeend','<p id="ggName"></p>');m=$('ggName')}const n='Scheibe von '+B.name(w);if(m.textContent!==n)m.textContent=n}r.classList.toggle('ggname',bild);
  marke()}
const ausV={};
/* Hochkant bekommt das Bild des Gegners den Platz der Knopfreihe, solange dort nichts zu bedienen ist (css/gegner.css). Kommen Knöpfe und Scheibe zurück,
   sind sie sofort zu sehen, nehmen aber einen Tipp, der noch dem Bild galt, nicht an */
let warBild=false,wechsel=0,ab=0,zuFrueh=false;const SCHUTZ=350,ZIEL='#play .ctl,#board';
function ruhe(da){const p=$('play'),c=p?.querySelector('.ctl');if(!c)return;const j=da&&sel===null&&!$('pad')&&[...c.querySelectorAll('button')].every(b=>b.disabled);if(p.classList.contains('ggruhe')&&!j)wechsel=Date.now();p.classList.toggle('ggruhe',j)}
addEventListener('pointerdown',e=>{ab=Date.now();zuFrueh=ab-wechsel<SCHUTZ;if(zuFrueh&&e.target.closest?.(ZIEL))e.stopImmediatePropagation()},true);
addEventListener('click',e=>{if(e.detail&&(zuFrueh||ab<wechsel)&&e.target.closest?.(ZIEL)){e.stopImmediatePropagation();e.preventDefault()}},true);

/* ---------- Post aus dem Raum. Der Absender ist schon geprüft: Kennung, Raum, Empfänger (js/online.js) ---------- */
function netz(m,from){still(()=>{
  if(!spielt()||m.gid!==B.gid()||from===B.ich||!B.mit(from))return;neuesSpiel();
  if(m.a==='foto'){fotoV[from]=Date.now();delete siehtV[from];window.Nah?.nachreichen();return}
  if(m.a==='sieht'){if(m.ja===true&&m.s===B.stand())siehtV[from]=m.s;else{delete siehtV[from];window.Nah?.nachreichen()}return}
  if(m.a==='aus'){weg(from);ausV[from]=B.stand();B.zeigt(from,false);return zeigen()}
  if(!idOk(m.n))return;const w=bereit()?wo():null;
  switch(m.a){
    case'will':if(!w||Date.now()-(willT[from]||0)<2000)return;willT[from]=Date.now();return w==='hier'?Geber.will(from,m.n,vomGeber):zuKam({a:'will',v:from,n:m.n});
    case'answer':if(!w||!sdpOk(m.sdp))return;delete fotoV[from];return w==='hier'?Geber.antwort(from,m.n,m.sdp):zuKam({a:'answer',v:from,n:m.n,sdp:m.sdp});
    case'zu':if(Z.get(from)?.n===m.n)Geber.zu(from);if(w==='kam')zuKam({a:'zu',v:from,n:m.n});return;
    case'offer':return angebot(from,m);
    case'q':{const s=S.get(from);if(s?.n===m.n&&qOk(m.q))s.q=m.q;return}}})}
/* Die Zustimmung gilt für diesen Raum, auch nach Neuladen und Revanche. In einem anderen Raum sitzen andere Leute: Dort wird neu gefragt */
function jeRaum(){const c=window.ON?.code;if(!AN||!c||SET.onRaum===c)return;SET.onRaum=c;if(SET.onBild||SET.onLive||SET.onSehen){SET.onBild=SET.onLive=SET.onSehen=false}saveS()}
// Neues Spiel: alte Verbindungen zu. Das muss vor jeder Nachricht geschehen. Kam die Bitte des Zuschauers vor dem nächsten Takt, wurde sonst die eben geöffnete Verbindung gleich wieder geschlossen, und er sah rund zwölf Sekunden nichts
function neuesSpiel(){const g=G?.online?.gid||null;if(g!==gid){gid=g;if(g&&SET.onTipp!==window.ON?.code){SET.onTipp=window.ON?.code;saveS()}for(const id of[...S.keys()])weg(id);for(const o of[fotoV,willT,fehl,ausV,siehtV,fortT])for(const k in o)delete o[k];Geber.alleZu()}}
function takt(){still(()=>{haupt();jeRaum();neuesSpiel();
  geben();schauen();zeigen();pfeile();sag()})}
setInterval(takt,500);
const _upd=updPlay;updPlay=function(){_upd.apply(this,arguments);still(()=>{neuesSpiel();geben();zeigen();pfeile();sag()})};

/* ---------- Anzeige und Schalter: gut sichtbar, solange die eigene Scheibe zu sehen ist, ein Tipp beendet es ---------- */
// Nach dem Neuladen kann die Spielansicht schon stehen, bevor diese Datei geladen ist: Die Anzeige baut sich deshalb selbst ein
function schild(){const o=$('onBar');if(!$('ggAn')&&o){const l=document.createElement('div');l.className='gg-leiste';o.before(l);l.append(o);l.insertAdjacentHTML('afterbegin','<button id="ggAn" data-act="ggAus" hidden><i></i><span></span></button><button id="ggSeh" data-act="ggSehen" hidden>Live ansehen</button>')}
  // iPad hochkant: Der Kameraknopf liegt oben rechts über dieser Zeile, je nach Meldung verschieden breit. Platz lassen
  const l=o?.parentNode,k=$('camPill');if(k&&l?.classList.contains('gg-leiste')){const p=k.getBoundingClientRect(),q=l.getBoundingClientRect(),w=p.width&&p.top<q.bottom&&p.bottom>q.top&&p.left<q.right&&p.right>q.left?Math.ceil(q.right-p.left+6)+'px':'';if(l.style.paddingRight!==w)l.style.paddingRight=w}
  return $('ggAn')}
function marke(){const e=schild();if(!e)return;const da=!!(AN&&SET.onBild&&G?.online&&G.over===null&&G.online.seats.includes(B.ich)&&wo()),jetzt=da&&B.dran();
  if(e.hidden===da)e.hidden=!da;
  // Die Frage „Aufnahme fertig?“ bleibt stehen, bis jemand antwortet. Sie rückt unter den Ausschalter, der muss immer zu erreichen sein
  let y='';if(da){const q=e.getBoundingClientRect(),m=innerWidth/2;if(q.width&&q.left<m+235&&q.right>m-235)y=Math.round(q.bottom)+'px'}const st=document.body.style;if(st.getPropertyValue('--gg-u')!==y)st.setProperty('--gg-u',y);
  if(!da)return;const t=jetzt?'Wird gezeigt':'Zeigen an';e.classList.toggle('an',!!jetzt);const s=e.querySelector('span');if(s.textContent!==t){s.textContent=t;e.setAttribute('aria-label',jetzt?'Deine Scheibe wird gerade gezeigt. Antippen beendet es.':'Deine Scheibe wird gezeigt, wenn du dran bist. Antippen schaltet es ab.')}}
function aus(){SET.onBild=SET.onLive=false;saveS();if(G?.online)B.senden({t:'gg',a:'aus'});still(geben);if(view==='game')updPlay()}
// Ein Doppeltipp auf den Knopf, der das Fenster öffnet, darf darin nicht gleich zustimmen
let offenT=0;const frage=h=>{openModal(h);offenT=Date.now()},reif=()=>Date.now()-offenT>600&&!!window.ON?.code;
const ADR='Eure Handys verbinden sich direkt und kennen dann die Internetadresse des anderen. Beim Verbinden sieht sie auch ein Vermittlungsdienst (Cloudflare), eure Bilder laufen nicht darüber.';
Object.assign(ACT,{
  ggTippWeg:()=>{SET.onTipp=window.ON?.code;saveS();document.querySelector('.gg-tipp')?.remove()},
  ggAus:()=>{aus();if($('onBildS'))go('online');toast('Deine Scheibe wird nicht mehr gezeigt.')},
  ggFrage:()=>{jeRaum();if(SET.onBild){closeModal();aus();toast('Deine Scheibe wird nicht mehr gezeigt.');if($('onBildS'))go('online');return}
    frage(`<h2>Meine Scheibe zeigen</h2><p style="margin:6px 0 12px">Wenn du wirfst, sehen deine Mitspieler live den Ausschnitt mit deiner Scheibe. Ohne Ton, 180's speichert nichts davon.</p><p class="soft gg-klein">${ADR} Sieht jemand im Raum das Livebild nicht, auch ein Zuschauer, gehen nach jedem Pfeil und zwischendurch Fotos über unseren Server an alle im Raum. Zeigen die anderen auch, siehst du ihre Scheibe genauso. Gilt nur für diesen Raum.</p><div class="list"><button class="btn-acc" data-act="ggJa">Scheibe zeigen</button><button data-act="closeM">Nicht zeigen</button></div>`)},
  ggJa:()=>{if(!reif())return;jeRaum();SET.onBild=SET.onLive=SET.onSehen=true;saveS();closeModal();still(geben);if($('onBildS'))go('online');else if(view==='game')updPlay();toast(wo()||!G?.online?'Deine Scheibe wird gezeigt, wenn du wirfst.':'Erlaubt. Sobald deine Kamera zählt, sehen die anderen deine Scheibe.')},
  ggSehen:()=>frage(`<h2>Live ansehen</h2><p style="margin:6px 0 12px">Du siehst die Scheibe als laufendes Bild statt als Fotos.</p><p class="soft gg-klein">${ADR}</p><div class="list"><button class="btn-acc" data-act="ggSehenJa">Live ansehen</button><button data-act="closeM">Bei Fotos bleiben</button></div>`),
  ggSehenAn:()=>{if(!SET.onSehen)return ACT.ggSehen();SET.onSehen=false;saveS();settingsModal()},
  ggSehenJa:()=>{if(!reif())return;jeRaum();SET.onSehen=true;saveS();closeModal();takt()}});
// Der bisherige Schalter gilt jetzt für beides, Fotos und Live. Wer früher nur Fotos erlaubt hat, wird neu gefragt
const _an=ACT.nahAn;ACT.nahAn=function(el){return AN&&el.dataset.k==='onBild'?ACT.ggFrage():_an.apply(this,arguments)};
const stand=()=>!AN?SET.onBild?'An':'Aus':frei()?'An':SET.onBild?'Fotos':'Aus',TXT="Nur der Ausschnitt mit der Scheibe, ohne Ton. 180's speichert nichts davon. Sieht jemand im Raum nicht live zu, gehen Fotos über unseren Server an alle im Raum, auch an Zuschauer.";
const _set=settingsModal;settingsModal=function(){_set.apply(this,arguments);halten(document.querySelector('#modal h2'));if(PROBE)document.querySelector('#modal .list')?.insertAdjacentHTML('afterbegin','<button class="li on" data-act="ggProbeAus"><div class="grow"><b>Livebild testen</b><small>Dieses Gerät ist bei der Probe dabei. Tippen zum Ausschalten</small></div><span class="chip acc">An</span></button>');if(!AN)return;const b=document.querySelector('#modal [data-act=nahAn][data-k=onBild]');if(!b)return;if(!window.ON?.code)return b.remove();   // gilt je Raum
  b.querySelector('small').textContent=`Deine Mitspieler sehen live, was deine Kamera sieht, wenn du wirfst. ${TXT}`;b.querySelector('.chip').textContent=stand();
  b.insertAdjacentHTML('afterend',`<button class="li ${SET.onSehen?'on':''}" data-act="ggSehenAn"><div class="grow"><b>Scheiben der anderen live</b><small>Laufendes Bild statt einzelner Fotos. ${ADR}</small></div><span class="chip ${SET.onSehen?'acc':''}">${SET.onSehen?'An':'Aus'}</span></button>`)};
const _quit=ACT.quitGame;ACT.quitGame=function(){_quit.apply(this,arguments);if(!AN||!G?.online||!G.online.seats.includes(B.ich))return;document.querySelector('#modal .list>button')?.insertAdjacentHTML('afterend',`<button data-act="ggFrage">${SET.onBild?'Scheibe nicht mehr zeigen':'Meine Scheibe zeigen'}</button>`)};
/* Hinweis im Warteraum, ab zwei Spielern. Wer zeigt, sieht das dort und kann es abschalten. Weg ist er nach dem X oder dem Spielstart, je Raum einmal */
function tipp(n){const c=window.ON?.code;if(!AN||!c||n<2||!kann()||SET.onTipp===c||G?.online)return'';const an=SET.onRaum===c&&frei();
  return`<div class="gg-tipp"><div class="grow"><b>${an?'Deine Scheibe wird gezeigt':'Zeigt euch eure Scheiben'}</b><small>Live im Spiel, wenn du wirfst.</small></div><button data-act="${an?'ggAus':'ggFrage'}">${an?'Aus':'Zeigen'}</button><button class="gg-x" data-act="ggTippWeg" aria-label="Hinweis ausblenden">×</button></div>`}
window.Gegner={get an(){return AN},schalter:()=>{fragT=0;haupt()},tipp,alleLive,netz,vomKam:m=>still(()=>vomGeber(m)),bereit,nach,stand,text:()=>!AN?'Mit Kamera: Die anderen sehen nach jedem Pfeil ein Foto deiner Scheibe. Nichts wird gespeichert.':`Mit Kamera: Die anderen sehen live, was sie sieht, wenn du wirfst. ${TXT}`,laeuft,geber:Geber,mess,sitz:S,takt,wechsel:t=>{wechsel=t}};
})();
