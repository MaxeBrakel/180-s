// Nachbildung von Supabase für zwei Geräte mit gekoppelter Kamera: Nachrichten und Anwesenheit laufen nur zwischen den Testseiten,
// *.supabase.co ist gesperrt. Aufruf je Browserkontext vor newPage(): await netz.anschliessen(ctx)
module.exports=()=>{const raum=new Map(),R=t=>raum.get(t)||raum.set(t,new Map()).get(t);
  const sende=(e,art,d)=>e.page.evaluate(([k,a,d])=>window.__kanal?.[k]?.[a](d),[e.k,art,d]).catch(()=>{});
  const wer=t=>{const s={};for(const e of R(t).values())if(e.meta)s[e.meta.id]=[e.meta];for(const e of R(t).values())sende(e,'pres',s)};
  const ab=(page,k)=>{for(const[t,r]of raum){let w=false;for(const[i,e]of r)if(e.page===page&&(!k||e.k===k)){r.delete(i);w=true}if(w)wer(t)}};
  const op={open(page,t,k){R(t).set(k,{page,k});sende({page,k},'status','SUBSCRIBED');wer(t)},track(page,t,k,m){const e=R(t).get(k);if(e){e.meta=m;wer(t)}},
    send(page,t,k,m){if(N.loch)return;for(const e of R(t).values())if(e.k!==k)sende(e,'msg',m)},close(page,t,k){ab(page,k)}};
  // loch: Nachrichten gehen verloren, ohne dass es jemand merkt
  const N={loch:false,async anschliessen(ctx){await ctx.route(/supabase\.co\//,r=>r.abort());
    ctx.on('page',p=>{p.on('close',()=>ab(p));p.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame())ab(p)})});
    await ctx.exposeBinding('__kanalRuf',({page},art,...a)=>op[art](page,...a));
    await ctx.route(/vendor\/supabase\.js/,r=>r.fulfill({contentType:'text/javascript',body:`(()=>{window.__kanal={};
const q=()=>{const p=Promise.resolve({data:[],error:null});const o=new Proxy(function(){},{get:(t,k)=>k==='then'?p.then.bind(p):()=>o});return o};
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},signOut:async()=>{}},rpc:async()=>({data:null,error:null}),from:q,
 channel(t){const k=Math.random().toString(36).slice(2);let msg=()=>{},syn=()=>{},st=()=>{},P={};
  const c={on(a,o,f){if(a==='broadcast')msg=f;else syn=f;return c},presenceState:()=>P,subscribe(f){st=f||st;__kanal[k]={msg:p=>msg({payload:p}),pres:s=>{P=s;syn()},status:s=>st(s)};__kanalRuf('open',t,k);return c},
   track:async m=>{__kanalRuf('track',t,k,m)},send:async o=>{__kanalRuf('send',t,k,JSON.parse(JSON.stringify(o.payload)));return'ok'},unsubscribe(){c.zu()},zu(){delete __kanal[k];__kanalRuf('close',t,k)}};return c},removeChannel(c){c.zu()}})}})()`}))}};
  return N};
