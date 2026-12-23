// Nachbildung des Online-Kanals (window.OnlineTransport) für Tests: Nachrichten und Anwesenheit laufen nur zwischen den Testseiten,
// nichts geht an den echten Server. Aufruf je Browserkontext: await netz.anschliessen(ctx)
module.exports=()=>{const raum=new Map(),von=c=>raum.get(c)||raum.set(c,new Map()).get(c);
  const sende=(e,art,d)=>e.page.evaluate(([k,a,d])=>window.__netz?.[k]?.[a](d),[e.k,art,d]).catch(()=>{});
  const wer=c=>{const s={};for(const e of von(c).values())if(e.meta)s[e.meta.id]=[e.meta];for(const e of von(c).values())sende(e,'pres',s)};
  const ab=(page,k)=>{for(const[c,r]of raum){let w=false;for(const[i,e]of r)if(e.page===page&&(!k||e.k===k)){r.delete(i);w=true}if(w)wer(c)}};
  const op={neu(page){ab(page)},open(page,c,k){von(c).set(k,{page,k});sende({page,k},'status','SUBSCRIBED');wer(c)},track(page,c,k,m){const e=von(c).get(k);if(e){e.meta=m;wer(c)}},
    send(page,c,k,m){for(const e of von(c).values())if(e.k!==k)sende(e,'msg',m)},close(page,c,k){ab(page,k)}};
  return{async anschliessen(ctx){
    await ctx.route(u=>/supabase\.co$/.test(u.hostname),r=>r.abort());
    ctx.on('page',p=>{p.on('close',()=>ab(p))});
    await ctx.exposeBinding('__netzRuf',({page},art,...a)=>op[art](page,...a));
    await ctx.addInitScript(()=>{window.__netz={};__netzRuf('neu');window.OnlineTransport={open(c,h){const k=Math.random().toString(36).slice(2);__netz[k]=h;__netzRuf('open',c,k);
      return{send:async m=>{__netzRuf('send',c,k,m);return'ok'},track:async m=>__netzRuf('track',c,k,m),close:()=>{delete __netz[k];__netzRuf('close',c,k)}}}}})}}};
