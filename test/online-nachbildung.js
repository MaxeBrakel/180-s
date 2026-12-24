// Nachbildung des Online-Kanals (window.OnlineTransport) für Tests: Nachrichten und Anwesenheit laufen nur zwischen den Testseiten,
// nichts geht an den echten Server. Aufruf je Browserkontext: await netz.anschliessen(ctx)
// Störungen: netz.trenne(page) kappt die Seite, die anderen sehen sie weiter als anwesend, bis netz.vergiss(page) kommt.
// netz.verbinde(page) gibt das Netz zurück (die Seite baut neu auf, mit {still:true} läuft der alte Kanal einfach weiter).
// SPAET=ms verzögert die Anwesenheit gegenüber den Nachrichten. Beim echten Server ist die Reihenfolge nicht fest, die App muss beides können.
// netz.filter=(m,von,an)=>false verwirft einzelne Nachrichten. Wie supabase.js meldet close() sofort CLOSED.
module.exports=()=>{const raum=new Map(),taub=new Set(),SPAET=+process.env.SPAET||0,netz={filter:null},von=c=>raum.get(c)||raum.set(c,new Map()).get(c);
  const sende=(e,art,d)=>taub.has(e.page)?0:e.page.evaluate(([k,a,d])=>window.__netz?.[k]?.[a](d),[e.k,art,d]).catch(()=>{});
  const wer=c=>SPAET?setTimeout(()=>werJetzt(c),SPAET):werJetzt(c);
  const werJetzt=c=>{const s={};for(const e of von(c).values())if(e.meta)(s[e.meta.id]=s[e.meta.id]||[]).push(e.meta);for(const e of von(c).values())sende(e,'pres',s)};
  const ab=(page,k)=>{for(const[c,r]of raum){let w=false;for(const[i,e]of r)if(e.page===page&&(!k||e.k===k)){r.delete(i);w=true}if(w)wer(c)}};
  const op={neu(page){ab(page)},
    open(page,c,k){if(taub.has(page))return page.evaluate(k=>window.__netz?.[k]?.status('TIMED_OUT'),k).catch(()=>{});von(c).set(k,{page,k});sende({page,k},'status','SUBSCRIBED');wer(c)},
    track(page,c,k,m){const e=von(c).get(k);if(e&&!taub.has(page)){e.meta=m;wer(c)}},
    send(page,c,k,m){if(taub.has(page)||!von(c).has(k))return;for(const e of von(c).values())if(e.k!==k&&(!netz.filter||netz.filter(m,page,e.page)!==false))sende(e,'msg',m)},
    close(page,c,k){if(!taub.has(page))ab(page,k)}};
  return Object.assign(netz,{
    trenne(page){taub.add(page)},vergiss(page){for(const[c,r]of raum){for(const e of r.values())if(e.page===page&&e.meta){e.alt=e.meta;e.meta=null}wer(c)}},
    async verbinde(page,{still}={}){taub.delete(page);if(still){for(const[c,r]of raum){for(const e of r.values())if(e.page===page&&e.alt){e.meta=e.alt;e.alt=null}wer(c)}return}ab(page);await page.evaluate(()=>{for(const h of Object.values(window.__netz))h.status('CHANNEL_ERROR')})},
    async anschliessen(ctx){
      await ctx.route(u=>/supabase\.co$/.test(u.hostname),r=>r.abort());
      ctx.on('page',p=>{p.on('close',()=>ab(p))});
      await ctx.exposeBinding('__netzRuf',({page},art,...a)=>op[art](page,...a));
      await ctx.addInitScript(()=>{window.__netz={};__netzRuf('neu');window.OnlineTransport={open(c,h){const k=Math.random().toString(36).slice(2);__netz[k]=h;__netzRuf('open',c,k);
        return{send:async m=>{__netzRuf('send',c,k,m);return'ok'},track:async m=>__netzRuf('track',c,k,m),close:()=>{if(!__netz[k])return;delete __netz[k];__netzRuf('close',c,k);h.status('CLOSED')}}}}})}})};
