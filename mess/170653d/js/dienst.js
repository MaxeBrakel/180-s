/* 180's – Servicemodus: Nur auf Wunsch gehen die Kamerabilder jedes Wurfs direkt an die Entwicklung, damit Lesefehler sofort sichtbar sind.
   Eingeschaltet wird über einen Link mit geheimem Schlüssel (?dienst=…), er läuft nach zwei Tagen von selbst ab.
   Übertragung über einen Realtime-Kanal, jedes Stück ist mit dem Schlüssel verschlüsselt (AES-GCM). Auf dem Server bleibt nichts liegen.
   Bis zur Bestätigung liegt alles in IndexedDB: Hört gerade niemand zu, geht es später raus.
   Mit zweitem Handy gibt das Spielgerät den Schlüssel weiter, denn die Bilder liegen auf dem Kamera-Handy. */
(()=>{
const URL_='https://asubokxviovyxrfuygil.supabase.co',KEY='sb_publishable_Rb2fb7kOATJi9rNjgiiWCA_uH3wh2-s';
const PART=110000,MAXQ=350,DAUER=2*864e5,enc=new TextEncoder;
const S={k:null,bis:0,on:false,peer:false,n:0};let sb=null,ch=null,aes=null,busy=false,wait=null,timer=0,retry=0,ordn=0;
const okKey=k=>typeof k==='string'&&/^[0-9a-f]{32}$/.test(k);
const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const seal=async u=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,u)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return b64(o)};

/* ---------- Ablage bis zur Bestätigung ---------- */
const dbo=()=>new Promise((ok,no)=>{const r=indexedDB.open('180dienst',1);r.onupgradeneeded=()=>r.result.createObjectStore('q',{keyPath:'o'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function tx(mode,f){const d=await dbo();try{return await new Promise((ok,no)=>{const t=d.transaction('q',mode),r=f(t.objectStore('q'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}}
let chain=Promise.resolve();
const put=(kopf,bild)=>{if(!S.on)return;const o=Math.max(Date.now()*1000,ordn+1);ordn=o;chain=chain.then(async()=>{const f=await bild,b=f?await f.arrayBuffer():null;
  await tx('readwrite',s=>s.put({o,kopf,b}));const ks=await tx('readonly',s=>s.getAllKeys());S.n=ks.length;
  if(ks.length>MAXQ){await tx('readwrite',s=>s.delete(IDBKeyRange.upperBound(ks[ks.length-MAXQ-1])));S.n=MAXQ}}).catch(()=>{}).then(pump)};

/* ---------- Kanal ---------- */
async function open(){clearTimeout(timer);if(!S.on||!window.supabase?.createClient)return;
  sb=sb||window.supabase.createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'180.dienst',detectSessionInUrl:false},realtime:{params:{eventsPerSecond:20}}});
  const h=await sha('kanal'+S.k),name='dienst:'+[...h.subarray(0,12)].map(v=>v.toString(16).padStart(2,'0')).join('');aes=await crypto.subtle.importKey('raw',await sha('bild'+S.k),'AES-GCM',false,['encrypt']);
  if(ch){const o=ch;ch=null;try{sb.removeChannel(o)}catch{}}
  const c=ch=sb.channel(name,{config:{broadcast:{self:false,ack:false},presence:{key:'app'+Math.random().toString(36).slice(2,8)}}});
  c.on('broadcast',{event:'ok'},({payload:p})=>{if(wait&&p?.o===wait.o)wait.f(true)})
   .on('presence',{event:'sync'},()=>{if(c!==ch)return;S.peer=Object.values(c.presenceState()).flat().some(x=>x.role==='claude');if(S.peer)pump()});
  c.subscribe(s=>{if(c!==ch)return;if(s==='SUBSCRIBED'){retry=0;c.track({role:'app'}).catch(()=>{})}
    else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED'){S.peer=false;clearTimeout(timer);timer=setTimeout(open,Math.min(30000,1500*2**retry++))}})}
const zu=()=>{clearTimeout(timer);S.peer=false;if(ch){const o=ch;ch=null;try{sb.removeChannel(o)}catch{}}};
// Eins nach dem anderen, gelöscht wird erst nach der Bestätigung
async function pump(){if(busy||!S.on||!S.peer||!ch)return;busy=true;
  try{while(S.on&&S.peer&&ch){const k=(await tx('readonly',s=>s.getAllKeys()))[0];if(k===undefined)break;const e=await tx('readonly',s=>s.get(k));
      const kopf=enc.encode(JSON.stringify({...e.kopf,o:e.o})),bild=new Uint8Array(e.b||0),u=new Uint8Array(4+kopf.length+bild.length);new DataView(u.buffer).setUint32(0,kopf.length);u.set(kopf,4);u.set(bild,4+kopf.length);
      const z=await seal(u),n=Math.ceil(z.length/PART),okk=new Promise(f=>{wait={o:e.o,f}});
      for(let i=0;i<n&&ch;i++){await ch.send({type:'broadcast',event:'t',payload:{o:e.o,i,n,d:z.slice(i*PART,(i+1)*PART)}});await new Promise(r=>setTimeout(r,60))}
      const got=await Promise.race([okk,new Promise(r=>setTimeout(r,9000,false))]);wait=null;if(got){await tx('readwrite',s=>s.delete(k));S.n=Math.max(0,S.n-1)}else await new Promise(r=>setTimeout(r,1500))}
  }catch(e){console.warn('dienst',e)}busy=false}

/* ---------- Ein und aus ---------- */
function set(k,bis,still){const an=okKey(k)&&bis>Date.now();if(an===S.on&&(!an||k===S.k)){if(an&&bis!==S.bis){S.bis=bis;store.set('dienst',{k,bis,f:2})}return}
  S.on=an;S.k=an?k:null;S.bis=an?bis:0;store.set('dienst',an?{k,bis,f:2}:null);if(an)open();else{zu();chain=chain.then(()=>tx('readwrite',s=>s.clear())).catch(()=>{});S.n=0}
  if(!still)toast(an?'Du teilst jetzt deine Würfe. Die Kamerabilder gehen an die Entwicklung.':'Deine Würfe werden nicht mehr geteilt.')}
// Schlüssel aus früheren Fassungen (ohne f) gelten nicht mehr. Wer den Servicemodus noch braucht, bekommt einen neuen Link
const alt=store.get('dienst',null);if(alt&&alt.f!==2){store.set('dienst',null);tx('readwrite',s=>s.clear()).catch(()=>{})}
else if(alt&&okKey(alt.k)&&alt.bis>Date.now()){tx('readonly',s=>s.count()).then(n=>{S.n=n}).catch(()=>{});set(alt.k,alt.bis,true)}
setInterval(()=>{if(S.on&&Date.now()>S.bis)set(null,0);else pump()},5000);
addEventListener('online',()=>{if(S.on)open()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.on&&!S.peer)open()});

// Aus js/camlog.js: v Aufnahme, q Pfeil. Bilder sind dort schon fertig gerechnet
const kopf=v=>({v:v.id,t:v.t,build:BUILD,box:v.box,w:v.w,h:v.h,pts:v.pts,zoom:v.zoom,shift:v.shift});
window.Dienst={get on(){return S.on},state:S,set,key:()=>S.on?{k:S.k,bis:S.bis}:null,
  wurf(v,q){if(!S.on)return;const i=v.d.indexOf(q);if(!i)put({a:'leer',...kopf(v)},v.leer);put({a:'wurf',v:v.id,i,t:Date.now(),k:q.k,x:q.x,y:q.y,conf:q.conf,read:q.read},q.b)},
  richtig(v,q){if(S.on)put({a:'richtig',v:v.id,i:v.d.indexOf(q),t:Date.now(),read:q.read,true:q.true})}};

// Für die Auswertung des Wurfbilds: Platz des Spielers (kein Name), Ziel und Abweichung, so wie js/coach.js sie misst
const _wirf=throwDart;
throwDart=function(){const i=typeof G==='object'&&G?G.cur:0,g=G,n=S.on&&G?.co?.[i]?.length||0,r=_wirf.apply(this,arguments);
  try{const l=S.on&&G===g&&G?.co?.[i];if(l&&l.length===n+1){const[z,q,h,,,f]=l[n];put({a:'ziel',t:Date.now(),sp:g.t0||g.id||0,p:i,ziel:z,quer:q,hoch:h,feld:f})}}catch{}return r};

/* ---------- Bedienung ---------- */
const text='Hilf mit, dass 180’s deine Pfeile besser erkennt: Jeder Wurf vor der Kamera wird mit Bild und Ziel verschlüsselt an die Entwicklung geschickt. Zu sehen ist nur der Ausschnitt um die Scheibe, Namen gehen nicht mit. Auf dem Server bleibt nichts gespeichert. Das Teilen endet nach zwei Tagen von selbst, du kannst es in den Einstellungen jederzeit ausschalten.';
const neu=new URLSearchParams(location.search).get('dienst');
if(okKey(neu)){history.replaceState(null,'',location.pathname);setTimeout(()=>openModal(`<h2>Würfe teilen</h2><p class="soft" style="margin:6px 0 14px">${text}</p><div class="row" style="gap:8px"><button class="btn-ghost" data-act="closeM">Abbrechen</button><button class="btn-acc grow" data-act="dienstAn">Einschalten</button></div>`),600)}
ACT.dienstAn=()=>{closeModal();set(neu,Date.now()+DAUER)};
ACT.dienstAus=()=>{set(null,0);closeModal()};
const _set=settingsModal;
settingsModal=function(){_set.apply(this,arguments);if(S.on)document.querySelector('#modal .list')?.insertAdjacentHTML('afterbegin',`<button class="li on" data-act="dienstAus"><div class="grow"><b>Würfe teilen</b><small>${window.CamLink?.main?.peer?'Das Kamera-Handy schickt die Bilder. ':S.n?mz(S.n,'Bild wartet','Bilder warten')+' noch. ':S.peer?'Verbunden, alles übertragen. ':'Wartet auf die Gegenstelle. '}Tippen zum Ausschalten</small></div><span class="chip acc">An</span></button>`)};
})();
