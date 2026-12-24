// Vorspann für Tests, die sonst den echten Server brauchen: supabase.js läuft unverändert, spricht aber mit einem Realtime-Nachbau
// in diesem Prozess (Kanäle, Broadcast, Presence). Alle übrigen Anfragen an supabase.co werden abgebrochen, nichts verlässt den Rechner.
// Aufruf: node -r ./test/ohne-internet.js test/camlink.js http://localhost:8101/
let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const kanal=new Map(),KEIN=/supabase\.co/;let nr=0;const D=new TextDecoder(),E=new TextEncoder();
const schick=(k,ereignis,inhalt,ref=null)=>{try{k.ws.send(JSON.stringify([k.jr,ref,k.thema,ereignis,inhalt]))}catch{}};
const rein=(t,e,j)=>Buffer.concat([Buffer.from([4,E.encode(t).length,E.encode(e).length,0,1]),Buffer.from(t),Buffer.from(e),j]);
function weg(k){const r=kanal.get(k.thema);if(!r?.delete(k))return;if(k.meta)for(const x of r)schick(x,'presence_diff',{joins:{},leaves:{[k.key]:{metas:[k.meta]}}})}
function leitung(ws){const meine=new Map();
  ws.onClose(()=>{for(const k of meine.values())weg(k);meine.clear()});
  ws.onMessage(m=>{
    if(typeof m!=='string'){const b=Buffer.from(m);if(b[0]!==3)return;let p=7;const s=b.subarray(1,6),t=[...s].map(n=>{const v=D.decode(b.subarray(p,p+n));p+=n;return v}),k=meine.get(t[2]);if(!k)return;
      const aus=rein(t[2],t[3],b.subarray(p));for(const x of kanal.get(k.thema))if(x!==k)try{x.ws.send(aus)}catch{}
      return k.ack&&schick(k,'phx_reply',{status:'ok',response:{}},t[1])}
    const[jr,ref,thema,ereignis,inhalt]=JSON.parse(m),gut=()=>{try{ws.send(JSON.stringify([jr,ref,thema,'phx_reply',{status:'ok',response:{postgres_changes:[]}}]))}catch{}};let k=meine.get(thema);
    if(ereignis==='phx_join'){if(k)weg(k);k={ws,jr,thema,key:inhalt.config?.presence?.key||'k'+(++nr),ack:!!inhalt.config?.broadcast?.ack,meta:null};meine.set(thema,k);const r=kanal.get(thema)||kanal.set(thema,new Set()).get(thema);r.add(k);gut();
      const s={};for(const x of r)if(x.meta)(s[x.key]=s[x.key]||{metas:[]}).metas.push(x.meta);return schick(k,'presence_state',s)}
    if(ereignis==='phx_leave'){if(k){meine.delete(thema);weg(k)}return gut()}
    if(ereignis==='presence'&&k){const alt=k.meta;k.meta=inhalt.event==='track'?{...inhalt.payload,phx_ref:'r'+(++nr)}:null;
      for(const x of kanal.get(thema))schick(x,'presence_diff',{joins:k.meta?{[k.key]:{metas:[k.meta]}}:{},leaves:alt?{[k.key]:{metas:[alt]}}:{}})}
    gut()})}
const sperren=async c=>{await c.route(KEIN,r=>r.abort());await c.routeWebSocket(KEIN,leitung);return c};
const T=pw.chromium,_l=T.launch.bind(T);
T.launch=async o=>{const{args,...rest}=o||{},b=await _l({...rest,args:(args||[]).filter(a=>!/^--proxy/.test(a))}),_c=b.newContext.bind(b),_p=b.newPage.bind(b);
  b.newContext=async o=>sperren(await _c({...o,serviceWorkers:'block'}));b.newPage=async o=>sperren(await _p({...o,serviceWorkers:'block'}));return b};
