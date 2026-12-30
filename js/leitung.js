/* 180's – Leitung zwischen Spielgerät und Kamera-Handy (benutzt von js/camlink.js). Reine Übertragung, kennt weder Spiel noch Kamera.
   Koppeln: QR-Code und Link tragen hinter dem # ein zufälliges Link-Geheimnis. Es gilt zehn Minuten und für ein Handy. Beide Geräte machen damit einmal ein
   neues Dauergeheimnis aus (ECDH P-256, gebunden an das Link-Geheimnis). Ab der ersten bestätigten Verbindung damit gilt nur noch dieses.
   Senden: Der Kanal beim Server heißt nach dem Geheimnis (HKDF). Jede Nachricht ist mit AES-GCM verschlüsselt und geprüft.
   Sitzung: Jedes Laden zieht eine neue zufällige Nummer, nur im Arbeitsspeicher. Der Schlüssel hängt an beiden Nummern und der Richtung, der Startwert ist der Zähler.
   Deshalb darf eine Sitzungsnummer nie gespeichert werden. Eine Sitzung gilt erst, wenn die andere Seite die aktuelle Nummer hier genannt hat.
   Ablage: je Gerät ein einziger Eintrag, damit ein Wechsel nie halb geschrieben ist. Geheimnisse stehen nirgends sonst, auch nicht in Protokollen oder Sicherungen. */
window.Leitung=(()=>{
const URL_='https://asubokxviovyxrfuygil.supabase.co',KEY='sb_publishable_Rb2fb7kOATJi9rNjgiiWCA_uH3wh2-s';
const GILT=6e5,FRISCH=12e4,NEU=1500,RUHIG=10000,STUMM=12000,HAENGT=8000,VIELE=3,FENSTER=64;
const C=window.crypto?.subtle,enc=s=>new TextEncoder().encode(s),dec=u=>new TextDecoder().decode(u),wuerfel=n=>crypto.getRandomValues(new Uint8Array(n));
const hex=u=>[...u].map(v=>v.toString(16).padStart(2,'0')).join('');
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const b64u=u=>b64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unu=s=>un(s.replace(/-/g,'+').replace(/_/g,'/'));
const LINK=/^[\w-]{22}$/,DAUER=/^[\w-]{43}$/,SITZ=/^[0-9a-f]{32}$/;
// Nur die Art des Fehlers, nie den Inhalt
const warn=e=>console.warn('leitung',e?.name||'Fehler');
const still=f=>(...a)=>{try{return f?.(...a)}catch(e){console.warn('leitung',e)}};

/* ---------- Schlüssel ---------- */
const gemerkt=new Map;
function ableiten(s){let v=gemerkt.get(s);if(!v){v=(async()=>{const k=await C.importKey('raw',unu(s),'HKDF',false,['deriveBits','deriveKey']),p=(info,salt)=>({name:'HKDF',hash:'SHA-256',salt:enc(salt||''),info:enc(info)});
  const aes=(info,salt)=>C.deriveKey(p(info,salt),k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return{kanal:hex(new Uint8Array(await C.deriveBits(p('kanal'),k,128))),aes}})();gemerkt.set(s,v);if(gemerkt.size>12)gemerkt.delete(gemerkt.keys().next().value)}return v}
// Mit zufälligem Startwert, für alles vor der Sitzung
const zu=async(k,art,o)=>{const iv=wuerfel(12),c=new Uint8Array(await C.encrypt({name:'AES-GCM',iv,additionalData:enc(art)},k,enc(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)};
const auf=async(k,art,s)=>{if(typeof s!=='string'||s.length>4000)return null;try{const u=un(s);return JSON.parse(dec(await C.decrypt({name:'AES-GCM',iv:u.subarray(0,12),additionalData:enc(art)},k,u.subarray(12))))}catch{return null}};
// Bilder reisen als Bytes: vorn die Länge des Textes, dann der Text, dann das Bild
const BILD=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
function pack(p){const m=typeof p.d==='string'&&p.d.length>200?p.d.match(BILD):null,t=enc(JSON.stringify(m?{...p,d:{b:m[1]}}:p)),b=m?un(m[2]):new Uint8Array(0),r=new Uint8Array(4+t.length+b.length);new DataView(r.buffer).setUint32(0,t.length);r.set(t,4);r.set(b,4+t.length);return r}
function aus(u){const n=new DataView(u.buffer,u.byteOffset).getUint32(0),p=JSON.parse(dec(u.subarray(4,4+n)));if(p?.d?.b)p.d='data:'+p.d.b+';base64,'+b64(u.subarray(4+n));return p}

/* ---------- Ein Kanal beim Server: Nachrichten und Anwesenheit, baut sich selbst wieder auf ---------- */
let sb=null;
const client=()=>sb||(sb=window.supabase?.createClient?window.supabase.createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'180.camlink',detectSessionInUrl:false},realtime:{params:{eventsPerSecond:20}}}):null);
// role null: nur nachsehen, wer da ist
function Kanal(name,role,on){let ch=null,lebt=true,state='off',retry=0,timer=0;const ich=hex(wuerfel(6));
  const set=s=>{if(s!==state){state=s;on.status?.(s)}},weg=()=>{if(ch){const o=ch;ch=null;try{client().removeChannel(o)}catch{}}};
  function open(){clearTimeout(timer);if(!lebt)return;const c=client();if(!c){set('error');return}weg();
    const m=c.channel(name,{config:{broadcast:{self:false,ack:false},presence:{key:ich}}});ch=m;
    m.on('broadcast',{event:'m'},({payload:p})=>{if(m===ch&&p&&typeof p==='object')on.msg?.(p)}).on('presence',{event:'sync'},()=>{if(m===ch)on.da?.(Object.values(m.presenceState()).flat().map(x=>x.role))});
    m.subscribe(async s=>{if(m!==ch)return;
      if(s==='SUBSCRIBED'){retry=0;set('on');if(role)try{await m.track({role,id:ich})}catch{}}
      else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED'){set('off');if(lebt){clearTimeout(timer);timer=setTimeout(open,Math.min(8000,700*2**retry++))}}})}
  open();
  return{get state(){return state},send(p){if(state!=='on'||!ch)return false;try{const r=ch.send({type:'broadcast',event:'m',payload:p});r?.catch?.(()=>{})}catch{return false}return true},
    drop(v){if(v){lebt=false;clearTimeout(timer);weg();set('off')}else{lebt=true;open()}},wake(){if(lebt&&state!=='on')open()},close(){lebt=false;clearTimeout(timer);weg();state='off'}}}

/* ---------- Sitzung mit einem Dauergeheimnis ---------- */
function Sitzung(s,role,on){const ander=role==='main'?'cam':'main',ich=hex(wuerfel(16)),alt=new Set;
  let K=null,kan=null,P=null,da=false,ende=false,dort=false,zuEnde=false,grussT=0,rein=Promise.resolve(),raus=Promise.resolve();
  const setDa=v=>{v=!!(v&&P);if(v===da||ende)return;da=v;on.da(v)};
  // o: die Nummer der anderen Seite, wie sie zuletzt zu hören war
  const gruss=o=>{if(ende||!K||kan?.state!=='on')return;grussT=Date.now();raus=raus.then(async()=>{const g=await zu(K.g,'gruss|'+role,{s:ich,o:o||null});kan?.send({g})}).catch(warn)};
  async function nimm(id){if(P)alt.add(P.id);const[sk,ek]=await Promise.all([K.aes('sitzung|'+role,ich+id),K.aes('sitzung|'+ander,id+ich)]);if(ende)return;P={id,tx:0,sk,ek,max:0,sah:new Set};da=false;setDa(true)}
  async function lies(p){if(ende)return;
    if(p.g){const h=await auf(K.g,'gruss|'+ander,p.g);if(!h||!SITZ.test(h.s)||alt.has(h.s))return;
      if(h.o!==ich){if(Date.now()-grussT>150||h.s!==P?.id)gruss(h.s);return}
      if(P?.id!==h.s){await nimm(h.s);gruss(h.s)}else setDa(true);return}
    const n=p.n;if(typeof p.a!=='string'||typeof p.d!=='string'||!Number.isSafeInteger(n)||n<1)return;
    if(P?.id!==p.a){if(!alt.has(p.a)&&SITZ.test(p.a)&&Date.now()-grussT>1000)gruss(p.a);return}
    if(n<=P.max-FENSTER||P.sah.has(n))return;let q;
    try{q=aus(new Uint8Array(await C.decrypt({name:'AES-GCM',iv:start(n),additionalData:enc(p.a+'|'+ich+'|'+n)},P.ek,un(p.d))))}catch{return}
    if(ende)return;P.sah.add(n);if(n>P.max){P.max=n;for(const x of P.sah)if(x<=n-FENSTER)P.sah.delete(x)}
    setDa(true);if(q&&typeof q==='object')still(on.msg)(q)}
  const start=n=>{const iv=new Uint8Array(12);new DataView(iv.buffer).setBigUint64(4,BigInt(n));return iv};
  ableiten(s).then(async k=>{K={...k,g:await k.aes('gruss')};if(ende)return;
    // Streng der Reihe nach, sonst überholt eine kurze Nachricht ein Bild
    kan=Kanal('kam:'+k.kanal,role,{msg:p=>{rein=rein.then(()=>lies(p)).catch(warn)},status:s=>{if(ende)return;if(s==='on')gruss(P?.id);else setDa(false);on.status?.(s)},
      da:l=>{dort=l.includes(ander);if(!dort)setDa(false);else if(!da)gruss(P?.id)}});if(zuEnde)kan.drop(true)}).catch(warn);
  // Ist die andere Seite nicht da, reicht selten: Jede Nachricht zählt beim Server
  const uhr=setInterval(()=>{if(!da&&Date.now()-grussT>(dort?NEU:RUHIG))gruss(P?.id)},500);
  return{s,get state(){return kan?.state||'off'},get da(){return da},
    send(p){if(!P||ende||kan?.state!=='on')return false;const q=P,n=++q.tx;let u;try{u=pack(p)}catch{return false}
      raus=raus.then(async()=>{const d=b64(new Uint8Array(await C.encrypt({name:'AES-GCM',iv:start(n),additionalData:enc(ich+'|'+q.id+'|'+n)},q.sk,u)));kan?.send({a:ich,n,d})}).catch(warn);return true},
    fertig:()=>raus,wake(){kan?.wake()},drop(v){zuEnde=!!v;kan?.drop(v);if(v)setDa(false)},close(){ende=true;clearInterval(uhr);kan?.close()},
    get test(){return{ich,P,kan,lies:p=>{rein=rein.then(()=>lies(p)).catch(warn);return rein}}}}}

/* ---------- Koppeln: aus dem Link-Geheimnis wird ein Dauergeheimnis ---------- */
const paar=()=>C.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']),oeff=async k=>b64u(new Uint8Array(await C.exportKey('raw',k.publicKey)));
async function dauer(k,fremd,l,c,pk,ps){const o=await C.importKey('raw',unu(fremd),{name:'ECDH',namedCurve:'P-256'},false,[]),z=await C.deriveBits({name:'ECDH',public:o},k.privateKey,256),h=await C.importKey('raw',z,'HKDF',false,['deriveBits']);
  return b64u(new Uint8Array(await C.deriveBits({name:'HKDF',hash:'SHA-256',salt:unu(l),info:enc('dauer|'+c+'|'+pk+'|'+ps)},h,256)))}
const PUB=/^[\w-]{87}$/;

/* ---------- Ablage: schreiben, zurücklesen ---------- */
const lade=k=>{try{const v=JSON.parse(localStorage.getItem('180.'+k));return v?.v===2?v:null}catch{return null}};
const lege=(k,v)=>{try{if(!v){localStorage.removeItem('180.'+k);return localStorage.getItem('180.'+k)===null}const t=JSON.stringify({v:2,...v});localStorage.setItem('180.'+k,t);return localStorage.getItem('180.'+k)===t}catch{return false}};
/* Sind mehrere Tabs offen, führt nur einer die Leitung: der zuletzt geöffnete, danach der, den man ansieht */
function fuehrung(name,an,ab){if(!navigator.locks?.request){an(false);return{hol(){},los(){}}}
  let hab=false,will=false,sichtT=0;const N='180.'+name;
  // an(true): Ein anderer Tab hat bis eben geführt
  const halt=war=>{will=false;hab=true;an(war);return new Promise(()=>{})},aus=e=>{will=false;if(hab){hab=false;ab();
      // Im Hintergrund eingefroren und erst nach dem Zurückkommen erfahren, dass ein anderer übernommen hat
      if(!document.hidden&&Date.now()-sichtT<1500)hol()}else if(e?.name!=='AbortError')halt(false)};
  const hol=()=>{if(hab||will)return;will=true;navigator.locks.request(N,{ifAvailable:true},l=>{if(l)return halt(false);
    if(document.hidden){will=false;ab();return}
    navigator.locks.request(N,{steal:true},()=>halt(true)).catch(aus)}).catch(aus)};
  // Es führt der Tab, den man gerade sieht. Sind zwei Fenster nebeneinander offen, der zuletzt angetippte
  const da=e=>{if(document.hidden)return;if(e.type==='visibilitychange'||e.type==='pageshow')sichtT=Date.now();hol()};
  hol();document.addEventListener('visibilitychange',da);addEventListener('pageshow',da);addEventListener('focus',da);addEventListener('pointerdown',da,true);return{hol,get hab(){return hab}}}

/* ======================================================================
   SPIELGERÄT. on: {msg, da, status, neu, voll, tab, altDa}
   Ablage „kamPaar“: a gültiges Dauergeheimnis, w noch unbestätigte, l offene Links
   ====================================================================== */
function haupt(on){let A=null,fuehrt=false,letztS='off',vorab=[];const F='kamPaar',W=new Map,L=new Map;let akt=null,alt=null;
  const gut=v=>({a:DAUER.test(v?.a||'')?v.a:null,w:(v?.w||[]).filter(x=>DAUER.test(x?.s||'')&&Date.now()-x.t<864e5).slice(-VIELE),l:(v?.l||[]).filter(x=>LINK.test(x?.s||'')&&x.bis>Date.now()&&x.bis-Date.now()<=GILT)});
  const sicher=()=>{if(!fuehrt)return false;const leer=!A.a&&!A.w.length&&!A.l.length,o=lege(F,leer?null:A);if(!o)on.voll?.();return o};
  const status=()=>{const s=akt?akt.state:[...W.values(),...L.values()].some(x=>x.state==='on')?'on':'off';if(s!==letztS){letztS=s;on.status(s)}};
  function sitz(s,wartet){const z=Sitzung(s,'main',{msg:p=>{if(akt===z)on.msg(p)},status,da:v=>{if(wartet&&v)bestaetigt(z);if(akt===z)on.da(v)}});return z}
  // Das Kamera-Handy hat sich mit dem neuen Geheimnis gemeldet: Ab jetzt gilt nur noch dieses, Link und Vorgänger sind weg
  function bestaetigt(z){if(akt===z||!W.has(z.s))return;const v=akt;W.delete(z.s);A={a:z.s,w:[],l:[]};akt=z;sicher();for(const x of W.values())x.close();W.clear();for(const x of L.values())x.close();L.clear();altZu();
    if(v){v.send({k:'bye'});v.fertig().then(()=>setTimeout(()=>v.close(),300))}status();on.neu()}
  function offen(l){if(L.has(l.s))return;let K=null,rein=Promise.resolve(),k=null,ende=false;const z={get state(){return k?.state||'off'},wake(){k?.wake()},close(){ende=true;k?.close()}};L.set(l.s,z);
    ableiten(l.s).then(async a=>{K=await a.aes('koppeln');if(ende)return;k=Kanal('kam:'+a.kanal,'main',{status,msg:p=>{rein=rein.then(()=>antwort(p)).catch(warn)}})}).catch(warn);
    async function antwort(p){const m=await auf(K,'eins',p.e);if(ende||!m||!SITZ.test(m.c)||!PUB.test(m.p))return;if(l.bis<=Date.now()){raeum();return}
      let w=A.w.find(x=>x.c===m.c);if(w&&w.p!==m.p)return;
      if(!w){const kp=await paar(),q=await oeff(kp);let s;try{s=await dauer(kp,m.p,l.s,m.c,m.p,q)}catch{return}if(ende)return;w={s,c:m.c,p:m.p,q,t:Date.now()};
        // Erst sicher ablegen, dann antworten: Lädt dieses Gerät jetzt neu, kennt es das Geheimnis noch
        A.w=[...A.w,w].slice(-VIELE);sicher();for(const[x,y]of W)if(!A.w.some(v=>v.s===x)){y.close();W.delete(x)}W.set(s,sitz(s,true))}
      const e=await zu(K,'zwei',{c:m.c,q:w.q});k.send({e2:e})}}
  // Meldet sich unter der Zahl im Link ein Gerät mit alter Fassung? Nur nachsehen, nichts senden, nichts annehmen
  function altZu(){alt?.k.close();alt=null}
  function altSchau(z){if(alt?.z===z)return;altZu();if(z)alt={z,k:Kanal('camlink:'+z,null,{da:l=>on.altDa?.(l.includes('cam'))})}}
  function raeum(){if(!A)return;const n=A.l.filter(x=>x.bis>Date.now());if(n.length!==A.l.length){A.l=n;sicher();for(const[s,z]of L)if(!n.some(x=>x.s===s)){z.close();L.delete(s)}status()}}
  function starte(){A=gut(lade(F));if(vorab.length){A.l=[...A.l,...vorab].slice(-2);vorab=[];sicher()}if(A.a)akt=sitz(A.a);for(const w of A.w)W.set(w.s,sitz(w.s,true));for(const l of A.l)offen(l);status()}
  function schluss(){for(const x of[akt,...W.values(),...L.values()])x?.close();akt=null;W.clear();L.clear();altZu();status();on.da(false)}
  A=gut(lade(F));const T=fuehrung(F,()=>{fuehrt=true;on.tab?.(true);starte()},()=>{fuehrt=false;schluss();on.tab?.(false)});setInterval(raeum,5000);
  return{get da(){return!!akt?.da},get state(){return letztS},get gekoppelt(){return!!A.a},get offen(){return!!(A.a||A.w.length||A.l.length)},get fuehrt(){return fuehrt},hol:()=>T.hol(),
    // Gültiger Link fürs Koppelfenster. Läuft er bald ab, kommt ein frischer. Der vorige gilt noch zu Ende, vielleicht wird er gerade gescannt
    link(frisch){raeum();let l=A.l[A.l.length-1];if(frisch||!l||l.bis-Date.now()<FRISCH){let z;do{z=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0')}while(/^(\d)\1{5}$/.test(z));
        l={s:b64u(wuerfel(16)),z,bis:Date.now()+GILT};A.l=[...A.l,l].slice(-2);if(fuehrt){sicher();for(const[s,y]of L)if(!A.l.some(x=>x.s===s)){y.close();L.delete(s)}offen(l)}else{vorab=[...vorab,l].slice(-2);T.hol()}}
      return location.origin+location.pathname+'?cam='+l.z+'#k='+l.s},
    schau(v){altSchau(v&&A.l.length?A.l[A.l.length-1].z:null)},
    send:p=>!!akt?.send(p),wake(){for(const x of[akt,...W.values(),...L.values()])x?.wake()},drop(v){for(const x of[akt,...W.values()])x?.drop(v)},
    trennen(){const v=akt;akt=null;if(v){v.send({k:'bye'});v.fertig().then(()=>setTimeout(()=>v.close(),300))}A={a:null,w:[],l:[]};lege(F,null);schluss()},
    get test(){return{akt,W,L,get A(){return A}}}}}

/* ======================================================================
   KAMERA-HANDY. on: {msg, da, status, lage, neu, voll, tab}
   Ablage „kamGeraet“: d gültiges Dauergeheimnis, n noch unbestätigte, l Link-Geheimnis, solange nichts bestätigt ist
   lage: '' alles gut, 'ohne' nie gekoppelt, 'stumm' keine Antwort, 'tab' ein anderer Tab führt, 'getrennt'
   ====================================================================== */
function kamera(link,on){const F='kamGeraet',N=new Map;let A,akt=null,V=null,fuehrt=false,lage='',seit=Date.now(),letztS='off',neuL=LINK.test(link||'')?link:null;
  const gut=v=>({d:DAUER.test(v?.d||'')?v.d:null,n:(v?.n||[]).filter(s=>DAUER.test(s)).slice(-VIELE),l:LINK.test(v?.l||'')?v.l:null});
  const sicher=()=>{if(!fuehrt)return false;const o=lege(F,A.d||A.n.length||A.l?A:null);if(!o)on.voll?.();return o};
  const setL=s=>{if(s!==lage){lage=s;on.lage(s)}},status=()=>{const s=[akt,...N.values(),V].some(x=>x?.state==='on')?'on':'off';if(s!==letztS){letztS=s;if(s==='on')seit=Date.now();on.status(s)}};
  function sitz(s,neu){const z=Sitzung(s,'cam',{msg:p=>{if(akt!==z)return;if(p.k==='bye'){if(!N.size)return weg('getrennt');/* Die neue Kopplung läuft schon an, nur die alte ist vorbei */akt=null;z.close();A.d=null;sicher();on.da(false);return}on.msg(p)},status,da:v=>{if(neu&&v)bestaetigt(z);if(akt===z){if(v)setL('');else seit=Date.now();on.da(v)}}});return z}
  function bestaetigt(z){if(akt===z||!N.has(z.s))return;const v=akt;N.delete(z.s);A={d:z.s,n:[],l:null};akt=z;sicher();for(const x of N.values())x.close();N.clear();v?.close();V?.close();V=null;status();on.neu()}
  // Ein Versuch: eigene Nummer und eigenes Schlüsselpaar. Bleibt er ohne Verbindung, kommt nach acht Sekunden ein neuer
  function versuch(){V?.close();const l=A.l;let k=null,ende=false,rein=Promise.resolve(),uhr=0,fertig=false,dort=false,fragT=0;const t0=Date.now(),z={t0,get fertig(){return fertig},get state(){return k?.state||'off'},wake(){k?.wake()},close(){ende=true;clearInterval(uhr);k?.close()}};V=z;
    ableiten(l).then(async a=>{const K=await a.aes('koppeln'),kp=await paar(),p=await oeff(kp),c=hex(wuerfel(16));if(ende)return;
      const frag=async()=>{fragT=Date.now();if(!fertig)k?.send({e:await zu(K,'eins',{c,p})})};
      k=Kanal('kam:'+a.kanal,'cam',{status:s=>{status();if(s==='on')frag().catch(warn)},da:r=>{dort=r.includes('main');if(dort)frag().catch(warn)},msg:m=>{rein=rein.then(async()=>{const r=await auf(K,'zwei',m.e2);if(ende||fertig||!r||r.c!==c||!PUB.test(r.q))return;let s;try{s=await dauer(kp,r.q,l,c,p,r.q)}catch{return}if(ende)return;
        fertig=true;A.n=[...A.n,s].slice(-VIELE);sicher();for(const[x,y]of N)if(!A.n.includes(x)){y.close();N.delete(x)}N.set(s,sitz(s,true))}).catch(warn)}});
      uhr=setInterval(()=>{if(Date.now()-fragT>(dort?2000:RUHIG))frag().catch(warn)},500)}).catch(warn)}
  function zuAlle(){for(const x of[akt,...N.values(),V])x?.close();akt=V=null;N.clear();status()}
  function weg(l){const war=akt;zuAlle();A={d:null,n:[],l:null};lege(F,null);if(war)on.da(false);setL(l)}
  function starte(){A=gut(lade(F));
    // Frisch gescannt: Der neue Link geht vor. Was vorher galt, bleibt, bis der neue bestätigt ist
    if(neuL){A.l=neuL;neuL=null;sicher()}seit=Date.now();
    if(!C){setL('ohne');return}if(A.d)akt=sitz(A.d);for(const s of A.n)N.set(s,sitz(s,true));if(A.l)versuch();setL(A.d||A.n.length||A.l?'':'ohne');status()}
  A=gut(lade(F));const T=fuehrung(F,war=>{fuehrt=true;on.tab?.(true,war);starte()},()=>{fuehrt=false;on.tab?.(false);zuAlle();on.da(false);setL('tab')});
  setInterval(()=>{if(!fuehrt||akt?.da||letztS!=='on'||lage==='ohne'||lage==='getrennt')return;if(V?.fertig&&Date.now()-V.t0>HAENGT)versuch();if(Date.now()-seit>STUMM)setL('stumm')},1000);
  return{get da(){return!!akt?.da},get state(){return letztS},get lage(){return lage},get gekoppelt(){return!!A.d},hol:()=>T.hol(),send:p=>!!akt?.send(p),fertig:()=>akt?akt.fertig():Promise.resolve(),wake(){seit=Date.now();for(const x of[akt,...N.values(),V])x?.wake()},
    drop(v){for(const x of[akt,...N.values()])x?.drop(v)},trennen(){const v=akt;if(v)v.send({k:'los'});(v?v.fertig():Promise.resolve()).then(()=>setTimeout(()=>weg('getrennt'),200))},
    get test(){return{akt,N,V,get A(){return A}}}}}

/* Das Geheimnis kommt aus der Adresse, bevor irgendetwas anderes läuft. Die Zahl hinter ?cam= bleibt stehen: Sie macht dieses Handy nach dem Neuladen wieder zur Kamera */
const qs=new URLSearchParams(location.search),zahl=(qs.get('cam')||'').replace(/\D/g,'').slice(0,6);let ausLink=null;
if(zahl.length===6&&/[#&]k=/.test(location.hash)){ausLink=(location.hash.match(/[#&]k=([\w-]+)/)||[])[1]||null;try{history.replaceState(history.state,'',location.pathname+'?cam='+zahl)}catch{}}
/* Ein Kamera-Handy, das seit vor der Umstellung offen ist, hört noch auf den alten Kanal. Ihm wird nur gesagt, dass die Kopplung vorbei ist, dann steht es dort groß.
   Angenommen wird nichts, und es geht nichts weiter hin */
function altEnde(z,on){let da=false;const sag=()=>{if(da)k.send({k:'bye'})},k=Kanal('camlink:'+z,null,{da:l=>{const v=l.includes('cam');if(v&&!da){da=true;sag();on()}da=v}}),u=setInterval(sag,4000);return()=>{clearInterval(u);k.close()}}
return{haupt,kamera,altEnde,zahl,nimmLink(){const l=ausLink;ausLink=null;return l},kann:()=>!!C,GILT}})();
