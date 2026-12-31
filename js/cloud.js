/* 180's – Online-Konto, Spielstation, Abgleich.
   Liegt als Schicht über der App: alles läuft auch ohne Netz weiter,
   Ergebnisse warten dann in einer Warteschlange. */
(function(){
const URL_='https://asubokxviovyxrfuygil.supabase.co',KEY='sb_publishable_Rb2fb7kOATJi9rNjgiiWCA_uH3wh2-s';
const sb=window.supabase?.createClient?window.supabase.createClient(URL_,KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'180.auth'}}):null;
const CL=window.CL={sb,planVon:m=>planVon(m),user:null,me:null,station:store.get('station',null),queue:store.get('cq',[]),res:{},busy:false,poll:null,ready:false};
const saveQ=()=>store.set('cq',CL.queue);
const rpc=async(fn,args)=>{if(!sb)throw new Error('Keine Verbindung');const{data,error,status}=await sb.rpc(fn,args||{});if(error)throw Object.assign(new Error(error.message),{code:error.code,status});return data};
const msg=e=>{const m=String(e?.message||e);return /Failed to fetch|NetworkError|Load failed/i.test(m)?'Keine Verbindung zum Server':m.replace(/^.*?: /,'')};

// Meldungen der Anmeldung kommen auf Englisch. Nur für Formulare: flush() prüft den Wortlaut des Servers selbst
const KLAR=[[/only request this after (\d+)/i,(_,s)=>`Du hast das gerade erst gemacht. Warte noch ${mz(s,'Sekunde','Sekunden')} und versuch es dann nochmal.`],
  [/rate limit/i,'Das waren zu viele Versuche. Warte ein paar Minuten und versuch es dann nochmal.'],
  [/different from the old password/i,'Das ist schon dein Passwort. Nimm ein anderes.'],[/password (should|is known)|weak.?password/i,'Dieses Passwort ist zu einfach. Nimm ein längeres mit Buchstaben und Zahlen.'],
  [/already (been )?registered/i,'Diese E-Mail gehört schon zu einem anderen Konto.'],[/email not confirmed/i,'Diese E-Mail ist noch nicht bestätigt. Tippe zuerst auf den Link in der Mail.'],
  [/validate email|email address .*invalid/i,'Diese E-Mail stimmt so nicht. Schau nochmal genau hin.'],[/session.*(missing|not.found|expired)|JWT/i,'Deine Anmeldung ist abgelaufen. Melde dich neu an.']];
const klar=e=>{const m=String(e?.message||e);for(const[r,t]of KLAR){const g=m.match(r);if(g)return typeof t==='string'?t:t(...g)}return msg(e)};

/* ---------- Spiegel: Online-Profil als Spieler auf diesem Gerät ---------- */
const known=id=>!!item(id);
function mirror(cp,self){
  if(!cp?.id)return null;
  cp={...cp,id:String(cp.id).replace(/[^\w-]/g,''),username:String(cp.username??'Spieler').slice(0,32),avatar:cleanAv(cp.avatar)};
  const same=P.filter(q=>q.cloud===cp.id);if(same.length>1){const keep=same.find(q=>!q.id.startsWith('c_'))||same[0];P=P.filter(q=>q===keep||q.cloud!==cp.id);if(!P.some(q=>q.id===active))active=keep.id}
  let p=P.find(q=>q.cloud===cp.id)||hol(cp.id);
  if(!p){p=newProfile(cp.username,cp.avatar&&Object.keys(cp.avatar).length?cp.avatar:{skin:1,hair:'kurz',hc:0,beard:'ohne',eyes:'ohne'},'sh_black');p.id='c_'+cp.id.slice(0,8)+uid().slice(0,4);p.cloud=cp.id;P.push(p)}
  p.name=cp.username;if(cp.avatar&&Object.keys(cp.avatar).length)p.av=Trikot.zusammen(p.av,cp.avatar,p.trOffen);
  p.xp=+(cp.xp??p.xp)||0;const vor=p.coins;if(cp.coins!=null)p.coins=+cp.coins||0;aufgabenHolen(p,cp,vor,self);
  if(Array.isArray(cp.inventory))p.own=[...new Set([...cp.inventory.filter(known)])];
  const lo=cp.loadout||{};for(const t of['shirt','flight','board','title','cel','pants','shoes','head','acc'])if(lo[t]!==undefined)p.eq[t]=lo[t]&&known(lo[t])?lo[t]:t==='title'?null:p.eq[t];
  window.celNach?.(p);
  if(cp.achievements)for(const k of Object.keys(cp.achievements)){const a=ACH_SRV[k]||k;p.ach[a]=p.ach[a]||cp.achievements[k]}
  const s=cp.stats;if(s){const st=p.st;Object.assign(st,{darts:s.darts??st.darts,xd:s.xd??st.xd,pts:s.pts??st.pts,f9p:s.f9p??st.f9p,f9d:s.f9d??st.f9d,v100:s.v100??st.v100,v140:s.v140??st.v140,v180:s.v180??st.v180,hiV:s.hiV??st.hiV,coA:s.coA??st.coA,coH:s.coH??st.coH,hiCo:s.hiCo??st.hiCo,legs:s.legs??st.legs,legsW:s.legsW??st.legsW,m:s.m??st.m,w:s.w??st.w,best:s.best||st.best,prN:s.prN??st.prN});
    if(Array.isArray(s.vb)&&s.vb.length===7)st.vb=s.vb;if(Array.isArray(s.avgs)&&s.avgs.length)st.avgs=s.avgs;if(s.prac)st.prac={...st.prac,...s.prac};if(s.botMax)p.botMax=Math.max(p.botMax||0,Math.min(20,+s.botMax||0));p.st=cleanStats(st)}
  if(cp.streak!=null)p.streak={d:dayKey(),n:Math.max(0,+cp.streak||0)};
  if(self){for(const q of P)if(q!==p&&q.self)q.self=false;p.self=true;if(p.trOffen)setTimeout(()=>window.trikotSenden?.(p),1500)}
  saveP();return p;
}
/* ---------- Aufgaben: Mit Konto gilt die Liste vom Server ---------- */
// p.sq ist die letzte Liste vom Server (Tag und Woche). Bezahlt wird nur dort, in submit_match. Der Servertag wechselt um Mitternacht in Berlin
const tagB=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
function wocheB(){const d=new Date(tagB()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const j=d.getUTCFullYear();return j+'-'+String(Math.ceil(((d-Date.UTC(j,0,1))/864e5+1)/7)).padStart(2,'0')}
// Die Texte liegen auf dem Server. Hier bekommen sie die Worte, die der Rest der App benutzt
const inWorten=t=>String(t??'').replace(/\bDoubles\b/g,'Doppel').replace(/\beine (\d+)\+/g,'$1 oder mehr').replace(/(\d)\+/g,'$1 oder mehr').replace(/\bper Kamera\b/g,'mit Kamera');
function aufgabenHolen(p,cp,vor,self){
  if(Array.isArray(cp.quests))p.sq=cp.quests.filter(q=>q&&typeof q==='object').slice(0,20).map(q=>{const g=Math.max(1,+q.goal||1),done=q.done===true;
    return{id:String(q.id??''),period:String(q.period??''),kind:q.kind==='week'?'week':'day',t:String(q.text??'').slice(0,80),g,v:done?g:Math.max(0,Math.min(g,+q.progress||0)),c:Math.max(0,+q.coins||0),done}});
  // Bis zum Update führte die App hier eine eigene Liste und schrieb dafür Münzen gut, die der Server nicht kennt. Sinkt der Stand jetzt, steht einmal dabei, warum
  if(self&&p.q?.day===dayKey()&&p.q.l?.some(q=>q.done)&&p.coins<vor)toast('Deine Tagesaufgaben kommen ab jetzt vom Konto. Münzen gibt es nur für die Aufgaben, die dort stehen.',7000);
  p.q=null}
const vomServer=(p,kind)=>{const per=kind==='week'?'W'+wocheB():'D'+tagB();return(p.sq||[]).filter(q=>q.kind===kind&&q.period===per).map(q=>({...q,t:inWorten(q.t)}))};
const _quests=quests;quests=p=>p?.cloud?vomServer(p,'day'):_quests(p);
// Drei Wochenaufgaben, gleiche Felder wie quests(). Die Startseite zeigt sie unter „Heute“ (wocheHtml in index.html)
window.wochenAufgaben=p=>p?.cloud?vomServer(p,'week'):[];
window.aufgabenHinweis=p=>{if(!p?.cloud)return'';
  // Abgemeldet: Das Profil bleibt mit dem Konto verknüpft, aber von selbst kommt dann nichts. Ohne Netz liegt die Anmeldung noch im Speicher
  const ab=p.self&&CL.ready&&!CL.user&&!localStorage.getItem('180.auth');
  if(!vomServer(p,'day').length)return!p.self?'Die Aufgaben stehen auf dem eigenen Handy.':ab?'Melde dich an, dann kommen deine Aufgaben.':'Deine Aufgaben kommen, sobald du verbunden bist.';
  const n=CL.queue.filter(j=>j.konto===p.cloud).length;return n?`${n===1?'1 Spiel ist':n+' Spiele sind'} noch nicht übertragen und ${n===1?'zählt':'zählen'} erst danach.${ab?' Melde dich dafür an.':''}`:''};
const isOwn=p=>!!(p?.cloud&&CL.user&&p.cloud===CL.user.id);
window.__sb=sb;window.isOwnCloud=isOwn;

// Nach dem Anmelden ist das eigene Konto der aktive Spieler, nicht mehr das alte Profil dieses Geräts. Danach gilt, was der Spieler auswählt
// Meldet sich jemand anderes an, verschwindet das vorige Konto von diesem Gerät. Es wird nur beiseitegelegt und kommt mit seiner Anmeldung zurück
function hol(id){const l=store.get('geparkt',{}),p=l[id];if(!p)return null;delete l[id];store.set('geparkt',l);P.push(p);return p}
function wechsel(p){const vor=store.get('kontoLetzt',null)||prof(active)?.cloud;store.set('kontoLetzt',p.cloud);if(!vor||vor===p.cloud)return;
  const weg=P.filter(q=>q!==p&&q.cloud&&!(q.checked>Date.now()));if(!weg.length)return;const l=store.get('geparkt',{}),ids=weg.map(q=>q.id);for(const q of weg)l[q.cloud]={...q,self:false};store.set('geparkt',l);
  if(G?.online)window.Online?.leave(true);if(G&&G.ps.some(q=>ids.includes(q.pid))){G=null;T=null;saveG()}
  P=P.filter(q=>!weg.includes(q));CL.station=null;store.set('station',null)}
function eigen(p){const alt=active;wechsel(p);active=p.id;store.set('kontoAktiv',p.cloud);
  if(alt!==p.id&&SETUP?.parts){if(SETUP.parts.some(q=>q.pid===p.id))SETUP.parts=SETUP.parts.filter(q=>q.pid!==alt);else for(const q of SETUP.parts)if(q.pid===alt){q.pid=p.id;q.name=p.name}store.set('setup',SETUP)}}

/* ---------- Sitzung ---------- */
async function refresh(){await abgleich();await pendingCheckin()}
/* Fortschritt aus der Zeit ohne Konto: Er bleibt auf dem Gerät gemerkt, bis der Server ihn hat. Fällt das Netz dabei aus, holt der nächste Abgleich es nach.
   Der Server nimmt ihn je Konto nur einmal an, doppelt senden schadet also nicht */
async function nachholen(){await nachholenDaten();await trikotHolen()}
/* Ein neues Konto beginnt mit einem Trikot, das jeder hat. Wer als Gast ein gekauftes trug, bekommt es wieder angezogen, sobald es im neuen Schrank liegt.
   Nur solange noch das Trikot vom Anfang getragen wird: Wer inzwischen etwas anderes gewählt hat, behält es */
async function trikotHolen(){
  const alle=store.get('impTrikot',{})||{},id=CL.user?.id,t=id&&alle[id];if(!t||(store.get('impOffen',{})||{})[id])return;
  const weg=()=>{const a=store.get('impTrikot',{})||{};delete a[id];store.set('impTrikot',a)};
  try{const m=CL.me?.id===id&&CL.me.inventory?.includes(t)?CL.me:await frist(rpc('get_me'));if(m?.id!==id)return;
    if(m.inventory?.includes(t)&&item(m.loadout?.shirt)?.p===0){const lo=await frist(rpc('set_loadout',{p:{shirt:t}}));CL.me={...m,loadout:{...m.loadout,...lo,shirt:t}}}weg()}
  catch(e){if(fehlerArt(e)==='nein')weg();else console.warn(e)}
}
async function nachholenDaten(){
  const alle=store.get('impOffen',{})||{},id=CL.user?.id,d=id&&alle[id];if(!d)return;
  const weg=()=>{const a=store.get('impOffen',{})||{};delete a[id];store.set('impOffen',a)};
  try{const m=await frist(rpc('import_local',{p:d}));if(m)CL.me=m;weg()}catch(e){if(/Schon übernommen|Daten zu groß/.test(e.message))weg();else console.warn(e)}
}
/* Vor dem Anlegen gemerkt, welcher Spieler auf das neue Konto soll (pid) oder dass keiner soll (pid null). So klappt es auch, wenn die Antwort fehlt oder die Seite neu lädt.
   Der Server übernimmt je Konto nur einmal und nichts lässt sich zurücknehmen. Darum gilt das nur für ein Konto, das gerade erst entstanden ist: Wer sich an ein älteres Konto anmeldet, bekommt nie den Fortschritt eines anderen */
const planVon=mail=>{const v=store.get('impPlan',null);return v&&v.mail===String(mail||'').trim().toLowerCase()?v:null};
// Derselbe Spieler auf dieselbe E-Mail: Der erste Versuch zählt für die Zeit, das Konto kann schon da entstanden sein
const planen=(mail,p,uid)=>{const v=planVon(mail),pid=p?.id||null;store.set('impPlan',{mail:String(mail||'').trim().toLowerCase(),pid,uid:uid||null,t:v&&v.pid===pid?v.t:Date.now()})};
const frisch=(u,t)=>new Date(u?.created_at||0).getTime()>t-6e5;
const vorgemerkt=u=>{const v=planVon(u?.email);return v?.pid&&(v.uid?v.uid===u.id:frisch(u,v.t))&&P.find(q=>q.id===v.pid&&!q.cloud)||null};
// Der Haken nennt einen Spieler, und genau der wird genommen
const gewaehlt=id=>{const h=$(id);return h?.checked&&P.find(q=>q.id===h.dataset.pid&&!q.cloud)||null};
async function uebernehmen(p){
  store.set('impPlan',null);
  const st=p.st,id=CL.user.id;store.set('impOffen',{...(store.get('impOffen',{})||{}),[id]:{coins:p.coins,xp:p.xp,own:p.own,summary:{thrown:st.darts,xd:st.xd||0,pts:st.pts,f9p:st.f9p,f9d:st.f9d,v100:st.v100,v140:st.v140,v180:st.v180,hiv:st.hiV,coa:st.coA,coh:st.coH,hico:st.hiCo,legs:st.legs,legsw:st.legsW,best:st.best,vb:st.vb}}});
  if(item(p.eq?.shirt)?.p>0&&p.own.includes(p.eq.shirt))store.set('impTrikot',{...(store.get('impTrikot',{})||{}),[id]:p.eq.shirt});
  await nachholen();
  p.cloud=id;p.self=true;const dup=P.filter(q=>q!==p&&q.cloud===id);if(dup.length){P=P.filter(q=>!dup.includes(q));if(dup.some(q=>q.id===active))active=p.id}
}
async function abgleich(){
  if(!sb)return;
  try{const{data}=await sb.auth.getSession();CL.user=data.session?.user||null;const m=CL.user?.email;if(m)store.set('kontoMail',/@spieler\.invalid$/.test(m)?null:m)}catch{CL.user=null}
  if(CL.user){await nachholen();try{const m=await rpc('get_me');if(m||CL.me?.id!==CL.user?.id){CL.me=m;CL.fehlt=!m}const alt=m&&vorgemerkt(CL.user);if(alt)await uebernehmen(alt);if(CL.me){const p=mirror(CL.me,true);if(p&&(store.get('kontoAktiv',null)!==CL.me.id||!P.some(q=>q.id===active)))eigen(p);saveP()}}catch(e){console.warn(e)}}
  else CL.me=null;
  if(!CL.prices){try{const{data}=await sb.from('items').select('id,price,min_level');(data||[]).forEach(r=>{const i=item(r.id);if(i){i.p=r.price;if(r.min_level)i.lv=r.min_level}});CL.prices=true}catch{}}
  CL.ready=true;await flush();if(CL.me){trefferbild(CL.me.id);window.coachHolen?.()}
  // Beim Einstieg nicht neu zeichnen: Eingabe, Fokus und Tastatur blieben sonst nicht erhalten
  // Läuft gerade Anmelden oder Registrieren, bestimmt das Formular, wie es weitergeht. Sonst blitzt die Startseite auf und eine Einladung überspringt die Figur
  if(view==='onboard'&&window.Start?.laeuft())return drawTop();
  if(view==='onboard'&&window.Start?.zu())return Start.neu();if(view==='onboard'&&window.Start?.haelt())return;
  if(view==='onboard'){if(P.length&&!$('eName')?.value)go('home');return}
  const f=document.activeElement;if(f?.value&&f.matches('#app input'))return drawTop();  // z. B. Raumcode oder Gastname
  if(!['game','camera'].includes(view))go(view);else drawTop();
}
sb?.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY')CL.neuPw=true;if(ev==='SIGNED_IN'||ev==='SIGNED_OUT'||CL.neuPw)setTimeout(()=>refresh().finally(()=>{if(CL.neuPw&&!$('nPw'))ACT.cPw()}),0)});

/* ---------- Trefferbild: liegt je Wurf auf dem Server und kommt auf jedes Gerät zurück ---------- */
// Doppelquote aus gespeicherten Würfen nachrechnen: Legs nachspielen, den Anwerfer je Leg ausprobieren und nur nehmen,
// was mit den gespeicherten Legs und Checkout-Zahlen aller Spieler genau aufgeht. V: je Spieler Aufnahmen, Z: je Spieler {coa,coh,legsw}
function doppelAus(V,Z,start){
  const N=V.length,pos=V.map(()=>0),legs=Array(N).fill(0),D=V.map(()=>[]);let rest=20000;
  const leg=s=>{const rem=Array(N).fill(start);for(let k=s;;k=(k+1)%N){if(--rest<0)return-1;const v=V[k][pos[k]];if(!v)return-1;pos[k]++;let r=rem[k],zu=false,ende=false;
    for(const d of v){if(zu||ende)break;const t=r===50?25:r<=40&&r%2===0?r/2:0;if(t)D[k].push([t,d.m===2&&d.n===t?1:0]);r-=d.n*d.m;if(r===0&&d.m===2)ende=true;else if(r<2)zu=true}
    if(ende){legs[k]++;return k}if(!zu)rem[k]=r}};
  const passt=()=>V.every((v,i)=>pos[i]===v.length&&legs[i]===+Z[i].legsw&&D[i].length===+Z[i].coa&&D[i].reduce((a,x)=>a+x[1],0)===+Z[i].coh);
  const tief=(zuletzt)=>{if(rest<0)return false;if(V.every((v,i)=>pos[i]===v.length))return passt();
    for(let j=1;j<=N;j++){const s=(zuletzt+j)%N,p0=pos.slice(),l0=legs.slice(),d0=D.map(x=>x.length);if(leg(s)>=0&&tief(s))return true;for(let i=0;i<N;i++){pos[i]=p0[i];legs[i]=l0[i];D[i].length=d0[i]}}return false};
  return tief(N-1)?D:null}
window.doppelAus=doppelAus;
async function trefferbild(id){
  if(!sb||meine().length||CL.tbLaeuft)return;CL.tbLaeuft=true;
  try{
    const{data:mp,error}=await sb.from('match_players').select('match,idx,matches(ended_at)').eq('player',id).limit(1000);if(error)throw error;
    const p0=P.find(q=>q.cloud===id);if(!p0||!mp?.length||p0.tbStand==='d'+mp.length)return;
    mp.sort((a,b)=>String(b.matches?.ended_at||'').localeCompare(String(a.matches?.ended_at||'')));
    const je=[],dbl={};let n=0;
    for(let i=0;i<mp.length&&n<1500;i+=8){const teil=mp.slice(i,i+8),idx=new Map(teil.map(m=>[m.match,m.idx])),w=[];
      for(let ab=0;;ab+=1000){const{data,error}=await sb.from('throws').select('id,match,idx,visit,n,m,x,y').in('match',[...idx.keys()]).order('id').range(ab,ab+999);if(error)throw error;w.push(...data);if(data.length<1000)break}
      for(const m of teil){const e=w.filter(t=>t.match===m.match&&t.idx===m.idx);je.unshift(e);n+=e.filter(t=>t.x!=null).length}
      const{data:alleS,error:e2}=await sb.from('match_players').select('match,idx,summary,matches(mode,opts)').in('match',[...idx.keys()]).order('idx');if(e2)throw e2;
      for(const m of teil){const sp=alleS.filter(q=>q.match===m.match),x=sp[0]?.matches;if(x?.mode!=='x01'||+x.opts?.out!==2)continue;
        const V=sp.map(q=>{const a=[];for(const t of w)if(t.match===m.match&&t.idx===q.idx)(a[t.visit]=a[t.visit]||[]).push(t);return a.filter(Boolean)}),i=sp.findIndex(q=>q.idx===m.idx),D=i>=0&&doppelAus(V,sp.map(q=>q.summary||{}),+x.opts.start);
        if(D)for(const[t,h]of D[i]){const e=dbl[t]=dbl[t]||[0,0];e[0]++;e[1]+=h}}}
    // Erst jetzt nachsehen: inzwischen kann ein Spiel dazugekommen sein. Ersetzt wird nur, wenn der Server mehr weiß als dieses Gerät
    const p=P.find(q=>q.cloud===id);if(!p||meine().length)return;const alle=je.flat(),heat=alle.filter(t=>t.x!=null&&t.y!=null).map(t=>[Math.round(t.x),Math.round(t.y)]).slice(-1500);
    if(heat.length>p.st.heat.length)p.st.heat=heat;
    if(alle.length>Object.values(p.st.seg).reduce((a,b)=>a+b,0)){const seg={};for(const t of alle){const k=lab(t);seg[k]=(seg[k]||0)+1}p.st.seg=seg}
    const zahl=o=>Object.values(o||{}).reduce((a,e)=>a+e[0],0);if(zahl(dbl)>zahl(p.st.dbl))p.st.dbl=dbl;
    p.tbStand='d'+mp.length;saveP();if(view==='profile'&&!document.activeElement?.matches('#app input'))go('profile');
  }catch(e){console.warn(e)}finally{CL.tbLaeuft=false}
}
// Für js/packs.js: derselbe Weg zum Server, dieselben Meldungen, derselbe Abgleich
Object.assign(CL,{rpc,msg,fehlerArt:e=>fehlerArt(e),sync:ids=>syncPlayers(ids)});

/* ---------- Ergebnisse übertragen ---------- */
function payload(G){
  const multi=!!MODES[G.mode].multi;
  return{client_id:G.cid,station:CL.station?.id||null,mode:G.mode,multi,started:G.t0,opts:{start:G.o.start||null,out:G.o.out||null,legs:G.o.legs||null,rounds:G.o.rounds||null,v:G.o.v||null,n:G.o.n||null,...(G.online&&window.Bilanz?.zaehlt(G)?{gid:G.online.gid}:{})},   // gid: gemeinsame Nummer im Raum, daran erkennt der Server unter Freunden dasselbe Spiel
    players:G.ps.map((pt,i)=>{
      const p=pt.kind==='p'?prof(pt.pid):null,s=gameStats(G,i),res=!multi&&MODES[G.mode].res?MODES[G.mode].res(G):null;
      const vs=G.visits.filter(v=>v.p===i),ds=G.log.filter(d=>d.p===i),visits=[];let k=0;
      // Double In: Aufnahmen ohne Doppel zählen nicht. Der Server rechnet aus den Pfeilen, für ihn sind sie wie überworfen
      for(const v of vs){const n=v.u??v.n??3;visits.push({bust:!!v.bust||G.o.in===2&&!v.sum,co:v.co||0,darts:ds.slice(k,k+n).map(d=>({n:d.n,m:d.m,x:d.x==null?null:+(+d.x).toFixed(1),y:d.y==null?null:+(+d.y).toFixed(1),src:d.src||'tap'}))});k+=n}
      while(k<ds.length){visits.push({darts:ds.slice(k,k+3).map(d=>({n:d.n,m:d.m,x:d.x??null,y:d.y??null,src:d.src||'tap'}))});k+=3}
      const vb=[0,0,0,0,0,0,0];if(G.mode==='x01')for(const v of vs){const x=v.sum||0;vb[x>=180?6:x>=140?5:x>=100?4:x>=80?3:x>=60?2:x>=40?1:0]++}
      return{player:p?.cloud||null,name:pt.name,kind:pt.kind==='bot'?'bot':p?.cloud?'p':'g',bot:pt.kind==='bot'?Math.max(1,Math.min(20,pt.bot|0)):null,won:multi&&G.over===i,
        summary:{thrown:s.thrown,xd:G.mode==='x01'?s.darts:0,pts:s.pts,f9p:s.f9p,f9d:s.f9d,v100:s.v100,v140:s.v140,v180:s.v180,hiv:s.hiV,coa:s.coA,coh:s.coH,hico:s.hiCo,
          legs:G.mode==='x01'?G.legLog.length:0,legsw:s.legsW,best:s.best,dbl:s.dbl,trip:s.trip,bull:s.bull,t20:s.t20,marks:s.marks,rounds:s.rounds,avg:+(s.avg||0).toFixed(2),vb,multi,label:MODES[G.mode].label(G),res},
        visits};
    })};
}
/* Warteschlange cq: Ein Spiel bleibt, bis der Server es hat oder klar ablehnt. Abgelehntes kommt mit Grund nach cqWeg
   (Konto, „Nicht übertragen“) und lässt sich dort nochmal senden. Jedes Spiel gehört dem Konto, das beim Spielen angemeldet war,
   und wartet auf genau diese Anmeldung. */
const meine=()=>CL.queue.filter(j=>!j.konto||j.konto===CL.user?.id);
const weg=()=>store.get('cqWeg',[]),wegMein=()=>weg().filter(w=>!w.job.konto||w.job.konto===CL.user?.id);
const raus=job=>{CL.queue=CL.queue.filter(j=>j!==job);saveQ()};
// netz: nichts kam an, zu: der Server hat gerade keine Zeit, nein: der Server will dieses Spiel nicht
function fehlerArt(e){const m=msg(e),s=e?.status;
  if(s===0||s===401||s===429||/Verbindung|JWT|fetch|network|nicht angemeldet/i.test(m))return'netz';
  if(s>=500||/^(08|40|53|55|57|58|XX|PGRST0)/.test(e?.code||'')||/timeout|deadlock/i.test(m))return'zu';return'nein'}
let wieder=0,pause=0,nochmal=false;
function spaeter(){clearTimeout(wieder);wieder=setTimeout(flush,pause=Math.min(6e5,pause*2||15e3))}
function ablegen(job,grund){store.set('cqWeg',[...weg().filter(w=>w.job.client_id!==job.client_id),{t:Date.now(),grund,job}]);raus(job);CL.res[job.client_id]={err:grund};
  toast('Ein Spiel wurde nicht übertragen: '+esc(grund)+'. Du findest es unter Konto.',6000)}
async function flush(){
  if(!sb||!CL.user)return;if(CL.busy){nochmal=true;return}
  CL.busy=true;clearTimeout(wieder);let halt=false;const aus=new Set();
  try{
    for(let job;(job=meine().find(j=>!aus.has(j)));){
      let r;const{konto,mal,...p}=job;
      try{r=await rpc('submit_match',{p})}
      catch(e){const m=msg(e),art=fehlerArt(e);
        if(art==='netz'){halt=true;break}
        if(art==='zu'){job.mal=(job.mal||0)+1;if(job.mal>=8)ablegen(job,'Der Server konnte es nicht verarbeiten');else{aus.add(job);halt=true}saveQ();continue}
        // Ein Freund war nicht mehr eingecheckt: Er zählt dann als Gast, damit das Spiel für die anderen nicht verloren geht
        const gast=/nicht eingecheckt/.test(m)&&job.players.some(q=>q.player===CL.user.id)&&job.players.filter(q=>q.player&&q.player!==CL.user.id&&m.includes(`Spieler ${q.name} ist`));
        if(gast&&gast.length){for(const q of gast){q.player=null;q.kind='g'}saveQ();toast(`<b>${esc(gast[0].name)}</b> war nicht mehr eingecheckt. Das Spiel zählt nur für die anderen.`,6000);continue}
        ablegen(job,m);continue}
      pause=0;raus(job);r=r||{};
      // dup: Der Server hatte das Spiel schon, nur die Antwort kam nie an. Die Abrechnung von damals bleibt stehen, sonst holt syncPlayers den Kontostand
      if(!(r.dup&&CL.res[job.client_id]?.players))CL.res[job.client_id]=r.dup?{dup:true}:r;
      for(const pr of r.players||[]){const p=P.find(q=>q.cloud===pr.player);if(p)p.coins=pr.balance;
        // Ist die Ergebnisseite dieses Spiels nicht mehr da, feiert eine Meldung die Aufgaben, sonst steht es dort in der Abrechnung
        if(p?.self&&G?.cid!==job.client_id&&pr.quests?.length)toast(pr.quests.map(q=>`<b>Aufgabe erledigt:</b> ${esc(inWorten(q.text))} +${+q.coins||0}`).join('<br>'),5000)}
      saveP();await syncPlayers(r.players?.length?r.players.map(x=>x.player):null);
      if(view==='summary'&&G?.cid===job.client_id)go('summary');
    }
    if(!halt&&await boni())halt=true;
  }finally{CL.busy=false;if(halt)spaeter();else if(nochmal)setTimeout(flush,50);nochmal=false;drawTop();drawSync()}
}
/* Coach-Bonus (Tagesplan, Erfolge): Der Server zahlt erst, wenn die Spiele dazu bei ihm liegen. Darum merken wir ihn und holen ihn nach der
   Übertragung ab. Er bleibt gemerkt, bis der Server zahlt oder sagt, dass er schon gezahlt hat. So geht ohne Netz nichts verloren und nichts kommt doppelt. */
const TAG=864e5,boniL=()=>{const l=store.get('boni',[]);return Array.isArray(l)?l:[]};
window.bonusMerken=(p,k,cid)=>{if(!p?.cloud||!p.self)return;const l=boniL();if(!l.some(b=>b.u===p.cloud&&b.k===k)){l.push({u:p.cloud,k,cid:cid||null,t:Date.now()});store.set('boni',l)}setTimeout(flush,80)};
async function boni(){
  const u=CL.user?.id;if(!u||!CL.me||meine().length)return false;
  const L=boniL().filter(b=>b.u===u).sort((a,b)=>(a.k.startsWith('plan:')?0:1)-(b.k.startsWith('plan:')?0:1)||a.t-b.t);let neu=false,zu=false;
  for(const b of L){let r;
    try{r=await rpc('claim_bonus',{p_key:b.k})}catch(e){if(fehlerArt(e)!=='nein'){zu=true;break}r={error:msg(e)}}
    const alt=Date.now()-b.t,ende=r?.error==='unbekannt'||alt>90*TAG||alt>16*TAG&&r?.error==='abgelaufen';
    if(!r?.ok&&!r?.dup&&!ende)continue;   // zum Beispiel „erst spielen“: beim nächsten Abgleich wieder
    store.set('boni',boniL().filter(x=>!(x.u===b.u&&x.k===b.k)));if(r?.ok)neu=true;
    if(ende&&!r?.ok&&!r?.dup)toast('Ein Coach-Bonus ließ sich nicht mehr abholen.',5000)}
  if(neu)await syncPlayers([u]);return zu}
async function syncPlayers(ids){
  try{
    if(CL.station){const l=await rpc('station_players',{p_station:CL.station.id});(l||[]).forEach(cp=>mirror(cp,CL.user&&cp.id===CL.user.id))}
    if(CL.user&&(!ids||ids.includes(CL.user.id))){CL.me=await rpc('get_me');mirror(CL.me,true);window.coachHolen?.()}
  }catch(e){console.warn(e)}
}
/* Neuer Tag, App noch offen oder vom Startbildschirm zurückgeholt: Dann fehlt die Liste von heute, und die Startseite holt sie. Höchstens einmal in der Minute */
CL.frisch=0;
async function aufgabenFrisch(){
  const p=me();if(view!=='home'||!p?.self||!CL.ready||CL.busy||vomServer(p,'day').length||Date.now()-CL.frisch<6e4)return;
  if(!CL.user){if(localStorage.getItem('180.auth')){CL.frisch=Date.now();await refresh()}return}
  CL.frisch=Date.now();await syncPlayers([CL.user.id]);if(view==='home'&&vomServer(me(),'day').length)go('home')}
const _vHome=vHome;vHome=function(){setTimeout(aufgabenFrisch,0);return _vHome()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='home'){if(me()?.self&&!vomServer(me(),'day').length)go('home')}});
const _record=recordGame;
recordGame=function(G){
  G.cid=G.cid||(crypto.randomUUID?crypto.randomUUID():uid()+uid());
  // Letzten Pfeil korrigiert: Boni aus dem ersten Ende gelten nicht mehr, das neue Ende merkt sie wieder
  store.set('boni',boniL().filter(b=>b.cid!==G.cid));
  const out=_record(G);
  const hasCloud=G.ps.some(pt=>pt.kind==='p'&&prof(pt.pid)?.cloud);
  if(hasCloud){CL.queue=CL.queue.filter(j=>j.client_id!==G.cid);CL.queue.push({...payload(G),konto:CL.user?.id||P.find(q=>q.self&&q.cloud)?.cloud||null});saveQ();pause=0;CL.res[G.cid]={pending:true};setTimeout(flush,50)}
  return out;
};
// Ohne Netz gestartet, kennt die App die Anmeldung noch nicht: dann erst neu abgleichen
addEventListener('online',()=>{pause=0;if(!CL.user&&localStorage.getItem('180.auth'))refresh();else flush()});

/* ---------- Abrechnung auf dem Ergebnis-Screen ---------- */
const _vSummary=vSummary;
vSummary=function(){
  const keep=lastRes;if(G?.cid&&Array.isArray(lastRes))lastRes=lastRes.filter(x=>!(x.p&&prof(x.p)?.cloud));
  let h;try{h=_vSummary()}finally{lastRes=keep}if(!G?.cid)return h;const r=CL.res[G.cid];
  const queued=CL.queue.some(j=>j.client_id===G.cid);
  let box='';
  if(queued||r?.pending)box=`<section class="card row" style="gap:10px"><span class="chip">Online</span><span class="soft grow">${CL.user?'Wird übertragen':'Gespeichert. Wird übertragen, sobald du angemeldet bist.'}</span></section>`;
  else if(r?.dup)box=`<section class="card row" style="gap:10px"><span class="chip">Online</span><span class="soft grow">Dieses Spiel ist übertragen. Münzen und Statistik sind auf dem Stand vom Server.</span></section>`;
  else if(r?.err)box=`<section class="card"><b class="hot">Nicht übertragen</b><p class="soft">${esc(r.err)}</p></section>`;
  else if(r?.players){
    box=`<section class="card col" style="gap:12px"><div class="row"><h3 class="grow">Abrechnung</h3>${r.verified?'<span class="chip acc">Mit Kamera gezählt</span>':r.cam_ratio>=.005?`<span class="chip">${Math.round(r.cam_ratio*100)} % mit Kamera gezählt</span>`:''}</div>`+
    r.players.map(pr=>{const p=P.find(q=>q.cloud===pr.player);const b=pr.breakdown||{};
      return`<div class="col" style="gap:6px"><div class="row"><b class="grow">${esc(p?.name||'Spieler')}</b><span class="chip gold">+${pr.coins}</span></div>
      <div class="brk">${Object.entries(b).map(([k,v])=>`<div class="row"><span class="grow soft">${esc(k)}</span><b class="${v<0?'hot':''}">${v>0?'+':''}${v}</b></div>`).join('')||'<small class="soft">Keine Münzen in diesem Spiel.</small>'}
      ${(pr.quests||[]).map(q=>`<div class="row"><span class="grow soft">Aufgabe: ${esc(inWorten(q.text))}</span><b>+${q.coins}</b></div>`).join('')}
      ${(pr.achievements||[]).map(a=>`<div class="row"><span class="grow gold">Erfolg: ${esc(a.name)}</span><b>+${a.coins}</b></div>`).join('')}</div>
      <small class="soft">Kontostand ${pr.balance} · ${pr.lv1>pr.lv0?'<span class="lv-chip">Neues Level: '+pr.lv1+'</span>':'Level '+pr.lv1}${pr.streak>1?' · Serie '+pr.streak+' Tage':''}</small></div>`}).join('')+`</section>`;
  }
  return h.replace('<div class="grid2">',box+'<div class="grid2">');
};

/* ---------- Konto-Dialog ---------- */
const warten=()=>{const n=meine().length;return n===1?'1 Spiel wartet':n+' Spiele warten'};
function drawSync(){const b=document.getElementById('cloudDot');if(!b)return;b.className='cdot '+(!CL.user?'off':meine().length?'wait':'ok');b.title=!CL.user?'Nicht angemeldet':meine().length?warten():'Online'}

let authTab='in';
const pinF=(id='uPin')=>`<input id="${id}" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="PIN: 4 Ziffern zum Einchecken" required aria-label="PIN" autocomplete="off">`;
function authModal(note){
  const p=me(),imp=p&&!p.cloud;
  const tabs=`<div class="seg"><button data-act="cAuth" data-v="in" aria-pressed="${authTab==='in'}">Anmelden</button><button data-act="cAuth" data-v="up" aria-pressed="${authTab==='up'}">Neues Konto</button></div>`;
  let body='';
  if(authTab==='in')body=`<form class="col" data-form="login" style="gap:10px"><input id="lName" placeholder="Spielername oder E-Mail" autocomplete="username" required aria-label="Spielername oder E-Mail"><input id="lPw" type="password" placeholder="Passwort" autocomplete="current-password" required aria-label="Passwort"><button class="btn-acc">Anmelden</button></form>
    <button class="btn-ghost btn-sm" data-act="cAuth" data-v="reset" style="margin-top:8px">Passwort vergessen?</button>`;
  if(authTab==='up')body=`<form class="col" data-form="signup" style="gap:10px"><input id="uName" maxlength="16" placeholder="Spielername (für immer deiner)" value="${esc(imp?p.name:'')}" autocomplete="username" required aria-label="Spielername">
    <input id="uPw" type="password" minlength="6" placeholder="Passwort (mind. 6 Zeichen)" autocomplete="new-password" required aria-label="Passwort">${pinF()}
    <input id="uMail" type="email" placeholder="E-Mail" autocomplete="email" required aria-label="E-Mail">
    ${imp?`<label class="soft" style="min-height:44px;display:flex;align-items:center;gap:10px;font-size:14px"><input type="checkbox" id="uImp" data-pid="${p.id}" checked style="width:24px;height:24px;min-height:0;flex:none;margin:0"><span>Fortschritt von „${esc(p.name)}“ übernehmen (bis 3.000 Münzen)</span></label>`:''}
    <button class="btn-acc">Konto erstellen</button></form><p class="soft" style="font-size:13px;margin-top:8px">Mit E-Mail und Passwort meldest du dich auf jedem Handy an.</p>`;
  if(authTab==='reset')body=`<form class="col" data-form="reset" style="gap:10px"><input id="rMail" type="email" placeholder="Hinterlegte E-Mail" required aria-label="E-Mail"><button class="btn-acc">Link schicken</button></form><p class="soft" style="font-size:13px;margin-top:8px">Klappt nur, wenn beim Konto eine E-Mail hinterlegt ist. Sonst hilft der Besitzer der App weiter.</p><button class="btn-ghost btn-sm" data-act="cAuth" data-v="in" style="margin-top:6px">Zurück</button>`;
  openModal(`<h2>Dein Konto</h2><p class="soft" style="margin:6px 0 12px">Münzen, Level, Outfits und Statistiken liegen auf dem Server und sind auf jedem Gerät da.</p>${authTab==='reset'?'':tabs}<div style="margin-top:12px">${body}</div><p id="aMsg" class="hot" role="status" style="margin-top:10px">${esc(note||'')}</p>`);
}
// Bleibt die Antwort aus (Funkloch), hängt niemand fest: nach 15 Sekunden eine klare Meldung, dann geht der Knopf wieder.
// Danach ist das Netz bekannt langsam: Ab dann wird 45 Sekunden gewartet, sonst käme man bei dauerhaft trägem Netz nie hinein
let geduld=15e3;
const frist=(v,mind=0)=>{let t;const ms=Math.max(geduld,mind);return Promise.race([v,new Promise((_,n)=>{t=setTimeout(()=>{geduld=45e3;n(Object.assign(new Error('Der Server antwortet nicht. Prüf dein Netz und versuch es nochmal.'),{stumm:true}))},ms)})]).finally(()=>clearTimeout(t))};
// Was sich ohne Server sagen lässt, wie _name_fehler in der Datenbank. Die Liste gesperrter Namen kennt nur der Server
const NEIN='Dieser Name geht nicht. Nimm bitte einen anderen.';
const nameFehler=n=>{n=[...String(n??'').trim()];const z=n.filter(c=>/[\p{L}\p{N}]/u.test(c)).map(c=>c.toLowerCase());
  return n.length<3?'Der Name braucht mindestens 3 Zeichen.':n.filter(c=>/\p{L}/u.test(c)).length<2||z.every(c=>c===z[0])?NEIN:''};
const pruefName=n=>{const f=nameFehler(n);if(f)throw new Error(f)};
// Einen unpassenden Namen auf dem Trikot leert der Server. gesendet: Figur von hier, cp: Antwort, p: Spieler auf diesem Gerät
function trikotName(gesendet,cp,p){const neu=cp?.avatar,n=t=>Trikot.lesen(t)?.n,leer=new Map();if(!gesendet||!neu)return;
  for(const[a,b]of[[gesendet.tr,neu.tr],...(gesendet.ts||[]).map((t,i)=>[t,neu.ts?.[i]])])if(n(a)&&n(b)==='')leer.set(a,b);
  if(!leer.size)return;
  if(p?.av){const g=t=>leer.get(t)??t;p.av={...p.av,...(p.av.tr&&{tr:g(p.av.tr)}),...(p.av.ts&&{ts:p.av.ts.map(g)})};saveP();if($('modal').hidden&&!['game','camera','onboard'].includes(view))go(view)}
  toast('Der Name auf deinem Trikot geht nicht. Er ist jetzt leer, der Rest ist gespeichert.',5000)}
/* Konto anlegen (auch mit zweitem Client an der Station) */
async function createAccount(client,{name,pw,pin,email,av,shirt}){
  pruefName(name);
  if(pin&&!/^\d{4}$/.test(pin))throw new Error('Die PIN braucht genau 4 Ziffern.');
  const{data:r,error}=await frist(sb.rpc('register_account',{p_username:name,p_password:pw,p_email:email||null}));if(error)throw new Error(error.message);
  // Kam beim ersten Versuch nur die Antwort nicht an, gibt es das Konto schon. Mit derselben E-Mail und demselben Passwort geht es dort weiter
  const da=r?.error&&email&&/gibt es schon/.test(r.error);if(r?.error&&!da)throw new Error(r.error);
  const si=await frist(client.auth.signInWithPassword({email:da?email.toLowerCase():r.email,password:pw}));if(si.error)throw new Error(da&&/Invalid login/i.test(si.error.message)?r.error:si.error.message);
  const profil=async()=>{const{data,error:e}=await frist(client.rpc('get_me'));if(e)throw new Error(e.message);return data};
  if(da){const alt=await profil();if(alt)return{...alt,altes:true}}
  const{data:me_,error:e2}=await frist(client.rpc('create_profile',{p_username:name,p_avatar:av||{},p_pin:pin||null,p_shirt:shirt||'sh_black'}));if(e2)throw new Error(e2.message);trikotName(av,me_);
  return me_;
}
async function loginEmail(v){v=v.trim();if(v.includes('@'))return v;const{data,error}=await sb.rpc('login_email',{p_username:v});if(error)throw new Error(error.message);
  if(data==='EMAIL')throw new Error('Bei diesem Konto bitte die E-Mail statt des Namens eingeben.');return data}
function accountModal(note){
  if(!sb)return openModal(`<h2>Online-Konto</h2><p class="soft">Die Online-Bibliothek konnte nicht geladen werden.</p>`);
  if(!CL.user)return authModal(note);
  if(!CL.me){const p=me();return openModal(`<h2>Profil anlegen</h2><p class="soft" style="margin:6px 0 14px">Dein Spielername ist eindeutig. Mit der 4-stelligen PIN checkst du dich an fremden Geräten ein.</p>
    <form class="col" data-form="cprof" style="gap:10px"><input id="cName" maxlength="16" placeholder="Spielername" value="${esc(p&&!p.cloud?p.name:'')}" required aria-label="Spielername"><input id="cPin" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="PIN (4 Ziffern)" required aria-label="PIN">
    ${p&&!p.cloud?`<label class="row soft" style="gap:8px"><input type="checkbox" id="cImp" data-pid="${p.id}" checked style="width:auto"> Fortschritt von „${esc(p.name)}“ übernehmen (bis 3.000 Münzen)</label>`:''}
    <button class="btn-acc">Profil anlegen</button></form><p id="aMsg" class="hot" role="status" style="margin-top:10px"></p><button class="btn-ghost btn-sm" data-act="cOut" style="margin-top:8px">Abmelden</button>`)}
  const m=CL.me;
  openModal(`<h2>Online-Konto</h2><div class="li" style="margin:12px 0"><div class="grow"><b>${esc(m.username)}</b><small>${/@spieler\.invalid$/.test(CL.user.email||'')?'Anmeldung mit Name':esc(CL.user.email||'')} · Level ${m.level} · ${mz(m.coins,'Münze','Münzen')}</small></div><span class="cdot ${meine().length?'wait':'ok'}"></span></div>
    ${note?`<p class="acc">${esc(note)}</p>`:''}
    <div class="list">
    <button class="li" data-act="cStation"><div class="grow"><b>${CL.station?'Spielstation: '+esc(CL.station.name):'Dieses Gerät als Spielstation'}</b><small>${CL.station?'Freunde mit PIN oder QR-Code einchecken':'Freunde spielen hier mit ihrem eigenen Konto'}</small></div></button>
    <button class="li" data-act="cLedger"><div class="grow"><b>Münz-Verlauf</b><small>Woher deine Münzen kommen</small></div></button>
    <button class="li" data-act="cPin"><div class="grow"><b>PIN ${m.has_pin?'ändern':'festlegen'}</b><small>Zum Einchecken an Spielstationen</small></div></button>
    <button class="li" data-act="cMail"><div class="grow"><b>${/@spieler\.invalid$/.test(CL.user.email||'')?'E-Mail hinterlegen':'E-Mail ändern'}</b><small>Für ein vergessenes Passwort</small></div></button>
    <button class="li" data-act="cPw"><div class="grow"><b>Passwort ändern</b></div></button>
    <button class="li" data-act="cSync"><div class="grow"><b>Jetzt abgleichen</b><small>${meine().length?warten():'Alles übertragen'}</small></div></button>
    ${wegMein().length?`<button class="li" data-act="cWeg"><div class="grow"><b>Nicht übertragen</b><small>${wegMein().length===1?'1 Spiel':wegMein().length+' Spiele'} ansehen und nochmal senden</small></div></button>`:''}
    <button class="li" data-act="cOut"><div class="grow"><b class="hot">Abmelden</b></div></button></div>`);
}
/* Einchecken: Ein Link fragt immer erst nach, wer sich wo eincheckt. Wer den Code selbst eintippt, hat sich schon entschieden */
async function pendingCheckin(){
  const code=store.get('pendingCheckin',null);if(!code||!CL.user||!CL.me||view==='onboard')return;
  store.set('pendingCheckin',null);let o={};
  try{o=await rpc('checkin_token_info',{p_token:code})||{}}
  catch(e){if(/abgelaufen|ungültig/i.test(msg(e)))return toast('Der Code zum Einchecken ist abgelaufen. Lass dir einen neuen zeigen.',5000);
    if(fehlerArt(e)!=='nein')return toast('Einchecken geht gerade nicht, die Verbindung fehlt. Scanne den Code gleich nochmal.',5000)}   // Auskunft fehlt noch auf dem Server: ohne Namen fragen
  const wo=o.owner?`<b>${esc(o.station||'Spielstation')}</b><small>gehört ${esc(o.owner)}</small>`:`<b>Spielstation</b><small>Code ${esc(code)}</small>`;
  openModal(`<h2>Hier einchecken?</h2><div class="list" style="margin:12px 0"><div class="li"><div class="grow"><small>Wer</small><b>${esc(CL.me.username)}</b></div></div><div class="li"><div class="grow"><small>Wo</small>${wo}</div></div></div>
    <p class="soft" style="margin-bottom:14px">Spiele an dieser Station zählen dann 12 Stunden lang für dein Konto. Mach das nur bei Leuten, die du kennst.</p>
    <div class="grid2"><button data-act="cEinNein">Nicht einchecken</button><button class="btn-acc" data-act="cEinJa" data-c="${esc(code)}">Einchecken</button></div>`)}
async function einchecken(code){
  try{const r=await rpc('checkin_token_use',{p_token:code});toast(`Eingecheckt bei <b>${esc(r.owner)}</b>. Viel Glück!`,5000)}catch(e){toast('Einchecken fehlgeschlagen: '+esc(msg(e)),5000)}
}
// Neue Spieler stellen erst ihre Figur ein, danach kommt die Frage
const _go=go;go=function(v){const r=_go.apply(this,arguments);if(v!=='onboard'&&store.get('pendingCheckin',null))setTimeout(pendingCheckin,300);return r};

/* ---------- Spielstation ---------- */
function stationModal(tab){
  stopPoll();
  const here=P.filter(p=>p.cloud&&!p.self&&p.checked&&p.checked>Date.now());
  openModal(`<h2>Spielstation</h2><p class="soft" style="margin:4px 0 12px">${esc(CL.station.name)} · eingecheckte Spieler spielen 12 Stunden mit ihrem Konto.</p>
    <div class="seg"><button data-act="cTab" data-v="pin" aria-pressed="${tab==='pin'||!tab}">Mit PIN</button><button data-act="cTab" data-v="qr" aria-pressed="${tab==='qr'}">QR-Code</button><button data-act="cTab" data-v="new" aria-pressed="${tab==='new'}">Neues Konto</button></div>
    <div id="stBody" style="margin-top:12px">${tab==='qr'?'<p class="soft">Code wird erstellt</p>':tab==='new'?`<form class="col" data-form="snew" style="gap:10px"><input id="nName" maxlength="16" placeholder="Spielername" autocomplete="off" required aria-label="Spielername"><input id="nPw2" type="password" minlength="6" placeholder="Passwort (mind. 6 Zeichen)" autocomplete="new-password" required aria-label="Passwort">${pinF('nPin2')}<input id="nMail2" type="email" placeholder="E-Mail" autocomplete="off" required aria-label="E-Mail"><button class="btn-acc">Konto erstellen &amp; einchecken</button></form><p id="sMsg" class="hot" role="status" style="margin-top:8px"></p><p class="soft" style="font-size:13px;margin-top:6px">Mit E-Mail und Passwort meldet sich der Spieler später auf seinem eigenen Handy an. Das Konto gehört ihm dauerhaft. Aussehen ändern und einkaufen geht später auf dem eigenen Handy.</p>`:`<form class="col" data-form="cpin" style="gap:10px"><input id="sName" placeholder="Spielername" maxlength="16" autocomplete="off" required aria-label="Spielername"><input id="sPin" type="password" inputmode="numeric" maxlength="4" placeholder="PIN" required aria-label="PIN"><button class="btn-acc">Einchecken</button></form><p id="sMsg" class="hot" role="status" style="margin-top:8px"></p><p class="soft" style="font-size:13px;margin-top:6px">Noch keine PIN? Die legst du auf deinem eigenen Handy fest: Profil, Konto, PIN festlegen. Ohne PIN geht es mit dem QR-Code.</p>`}</div>
    <h3 style="margin-top:16px">Eingecheckt</h3><div class="list" id="stList">${stList(here)}</div>`);
  if(tab==='qr')qrToken();
}
const stList=l=>l.map(p=>`<div class="li"><span style="width:40px;height:40px;flex:none">${avatarSvg(p.av,p.eq)}</span><div class="grow"><b>${esc(p.name)}</b><small>Level ${lvl(p.xp).l} · ${mz(p.coins,'Münze','Münzen')}</small></div><button class="btn-sm btn-ghost" data-act="cOutP" data-id="${p.id}">Auschecken</button></div>`).join('')||'<p class="soft">Noch niemand.</p>';
function stopPoll(){clearInterval(CL.poll);CL.poll=null}
async function qrToken(){
  const b=document.getElementById('stBody'),weg=()=>document.getElementById('stBody')!==b; // Reiter inzwischen gewechselt: späte Antwort verwerfen
  try{
    const code=await rpc('checkin_token_create',{p_station:CL.station.id});
    const link=location.origin+location.pathname+'?checkin='+code;
    let svg='';try{const q=qrcode(0,'M');q.addData(link);q.make();svg=q.createSvgTag({cellSize:6,margin:2,scalable:true})}catch{}
    if(!b||weg())return;
    b.innerHTML=`<div class="col" style="align-items:center;gap:10px"><div class="qr">${svg}</div><b class="cond" style="font-size:34px;letter-spacing:.12em">${esc(code)}</b><small class="soft" style="text-align:center">Mit dem eigenen Handy scannen und anmelden. Oder in der App im Profil auf „Code“ tippen und ihn dort eingeben. Gültig 10 Minuten.</small></div>`;
    const before=new Set(P.filter(p=>p.checked>Date.now()).map(p=>p.cloud));
    CL.poll=setInterval(async()=>{if($('modal').hidden)return stopPoll();try{const l=await rpc('station_players',{p_station:CL.station.id});
      for(const cp of l||[]){if(CL.user&&cp.id===CL.user.id)continue;const p=mirror(cp);p.checked=Date.parse(cp.expires)||Date.now()+432e5;if(!before.has(cp.id)){before.add(cp.id);toast(`<b>${esc(cp.username)}</b> ist eingecheckt.`);sfx('hit')}}
      saveP();const s=document.getElementById('stList');if(s)s.innerHTML=stList(P.filter(p=>p.cloud&&!p.self&&p.checked>Date.now()))}catch{}},3000);
  }catch(e){if(b&&!weg())b.innerHTML=`<p class="hot">${esc(msg(e))}</p>`}
}

/* ---------- Formulare ---------- */
document.addEventListener('submit',async e=>{
  const f=e.target,k=f.dataset.form;if(!['login','signup','reset','cmail','cpw','snew','cprof','cpin','ccode','cpinset'].includes(k))return;
  e.preventDefault();const out=t=>{const m=document.getElementById('aMsg')||document.getElementById('sMsg');if(m)m.textContent=t};
  const tor=!!window.Start?.zu();if(tor){Start.arbeit(true);out('')}
  const btn=e.submitter,btxt=btn?.innerHTML;f.querySelectorAll('button').forEach(b=>b.disabled=true);
  if(btn&&['login','signup','cprof'].includes(k))btn.textContent={login:'Wird angemeldet',signup:'Konto wird erstellt',cprof:'Wird gespeichert'}[k];
  try{
    if(k==='login'){
      const email=await frist(loginEmail($('lName').value)),{error}=await frist(sb.auth.signInWithPassword({email,password:$('lPw').value}));
      if(error)throw new Error(/Invalid login/i.test(error.message)?'E-Mail oder Passwort falsch':error.message);
      await frist(refresh(),25e3);if(tor){if(CL.me){go('home');toast(`Willkommen zurück, <b>${esc(CL.me.username)}</b>.`)}else if(!CL.fehlt)throw new Error('Keine Verbindung zum Server');return}
      if(CL.me)accountModal('Angemeldet. Willkommen zurück!');else accountModal();
    }
    if(k==='signup'){
      if(!$('uMail').value.trim())throw new Error('Bitte gib deine E-Mail an.');
      const mail=$('uMail').value,imp=gewaehlt('uImp'),vorher=planVon(mail);planen(mail,imp);
      try{CL.me=await createAccount(sb,{name:$('uName').value.trim(),pw:$('uPw').value,pin:$('uPin')?.value.trim()||'',email:$('uMail').value.trim(),av:imp?.av,shirt:imp?.eq?.shirt})}
      // Klar abgelehnt (Name vergeben, Konto gibt es schon): Dieser Versuch hat nichts angelegt, also gilt auch sein Haken nicht
      catch(e){if(!e.stumm&&!/fetch|network|load failed/i.test(e.message))store.set('impPlan',vorher);throw e}
      const{data}=await frist(sb.auth.getSession());CL.user=data.session?.user||null;
      if(CL.me.altes){CL.fehlt=false;{const alt=vorgemerkt(CL.user);if(alt)await uebernehmen(alt)}await frist(refresh(),25e3);
        if(tor&&geduld>15e3&&!imp){const mp=mirror(CL.me,true);eigen(mp);saveP();return Start.figur(mp)}  // Konto eben erst angelegt, nur die Antwort kam nicht: Die Figur fehlt noch
        if(tor){go('home');toast(`Willkommen zurück, <b>${esc(CL.me.username)}</b>.`)}else accountModal('Das Konto gab es schon. Du bist angemeldet.');return}
      if(imp)await uebernehmen(imp);
      try{CL.me=await frist(rpc('get_me'))}catch{}
      CL.fehlt=false;const mp=mirror(CL.me,true);eigen(mp);saveP();if(tor)return Start.figur(mp);accountModal('Konto erstellt. Viel Spaß!');go(['game','camera'].includes(view)?view:view);
    }
    if(k==='reset'){const{error}=await sb.auth.resetPasswordForEmail($('rMail').value.trim(),{redirectTo:location.origin+location.pathname});if(error)throw new Error(/not authorized|sending|rate limit/i.test(error.message)?'Die Mail konnte gerade nicht verschickt werden. Versuch es später nochmal.':error.message);out('Falls es ein Konto mit dieser E-Mail gibt, kommt gleich ein Link. Schau auch im Spam nach.')}
    if(k==='cmail'){const{error}=await sb.auth.updateUser({email:$('nMail').value.trim()});if(error)throw new Error(error.message);accountModal('Bestätigungs-Link ist unterwegs. Erst nach dem Klick gilt die neue E-Mail.')}
    if(k==='cpw'){const pw=$('nPw').value;if(pw.length<6)throw new Error('Mindestens 6 Zeichen.');const{error}=await sb.auth.updateUser({password:pw});if(error)throw new Error(error.message);CL.neuPw=false;accountModal('Passwort geändert.')}
    if(k==='snew'){
      const tmp=window.supabase.createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'180.tmp',detectSessionInUrl:false}});
      const name=$('nName').value.trim(),pin=$('nPin2').value.trim();if(!$('nMail2').value.trim())throw new Error('Bitte gib die E-Mail des Spielers an.');
      await createAccount(tmp,{name,pw:$('nPw2').value,pin,email:$('nMail2').value.trim(),av:{skin:Math.random()*6|0,hair:['kurz','locken','seite','buzz','lang'][Math.random()*5|0],hc:Math.random()*5|0,beard:'ohne'},shirt:['sh_black','sh_white','sh_red'][Math.random()*3|0]});
      try{await tmp.auth.signOut()}catch{}
      const r=await rpc('checkin_pin',{p_station:CL.station.id,p_username:name,p_pin:pin});if(r?.error)throw new Error(r.error);
      const p=mirror(r);p.checked=Date.now()+432e5;saveP();toast(`Konto <b>${esc(p.name)}</b> erstellt und eingecheckt.`,4500);sfx('hit');confetti(60);
      if(view==='play'&&SETUP&&!SETUP.parts.some(q=>q.pid===p.id))SETUP.parts.push({kind:'p',pid:p.id,name:p.name});
      stationModal('pin');go(view==='game'?'game':view);
    }
    if(k==='cprof'){
      const name=$('cName').value.trim(),pin=$('cPin')?.value.trim()||'';pruefName(name);if(pin&&!/^\d{4}$/.test(pin))throw new Error('Die PIN braucht genau 4 Ziffern.');
      const imp=gewaehlt('cImp');planen(CL.user?.email,imp,CL.user?.id);
      CL.me=await frist(rpc('create_profile',{p_username:name,p_avatar:imp?.av||{},p_pin:pin||null,p_shirt:imp?.eq?.shirt||'sh_black'}));trikotName(imp?.av,CL.me);
      if(imp)await uebernehmen(imp);
      CL.fehlt=false;const mp=mirror(CL.me,true);eigen(mp);saveP();if(tor)return Start.figur(mp);accountModal('Profil angelegt.');go(view==='game'?'game':view);
    }
    if(k==='cpinset'){const pin=$('nPin').value.trim();if(!/^\d{4}$/.test(pin))throw new Error('Genau 4 Ziffern.');await rpc('set_pin',{p_pin:pin});CL.me.has_pin=true;accountModal('PIN gespeichert.')}
    if(k==='cpin'){
      const r=await rpc('checkin_pin',{p_station:CL.station.id,p_username:$('sName').value.trim(),p_pin:$('sPin').value.trim()});
      if(r?.error){out(r.error);$('sPin').value='';return}
      const p=mirror(r);p.checked=Date.now()+432e5;saveP();toast(`<b>${esc(p.name)}</b> ist eingecheckt.`);sfx('hit');
      if(view==='play'&&SETUP&&!SETUP.parts.some(q=>q.pid===p.id))SETUP.parts.push({kind:'p',pid:p.id,name:p.name});
      stationModal('pin');go(view==='game'?'game':view);
    }
    if(k==='ccode'){const code=$('cCode').value.trim().toUpperCase();closeModal();await einchecken(code)}
  }catch(er){out(klar(er))}
  finally{if(tor){Start.arbeit(false);Start.neu()}f.querySelectorAll('button').forEach(b=>b.disabled=false);if(btn)btn.innerHTML=btxt}
},true);

/* ---------- Aktionen ---------- */
Object.assign(ACT,{
  cloud:()=>accountModal(),
  cEinNein:()=>{closeModal();toast('Nicht eingecheckt.')},cEinJa:async el=>{const c=el.dataset.c;el.disabled=true;await einchecken(c);closeModal()},
  cAuth:el=>{authTab=el.dataset.v;authModal()},
  cMail:()=>openModal(`<h2>E-Mail</h2><p class="soft" style="margin:6px 0 12px">Damit du ein vergessenes Passwort zurücksetzen kannst. Du bekommst einen Bestätigungs-Link.</p><form class="col" data-form="cmail" style="gap:10px"><input id="nMail" type="email" required placeholder="E-Mail" aria-label="E-Mail"><button class="btn-acc">Speichern</button></form><p id="aMsg" class="hot" role="status"></p>`),
  cPw:()=>openModal(`<h2>Passwort ändern</h2><form class="col" data-form="cpw" style="gap:10px;margin-top:12px"><input id="nPw" type="password" minlength="6" required placeholder="Neues Passwort" autocomplete="new-password" aria-label="Neues Passwort"><button class="btn-acc">Speichern</button></form><p id="aMsg" class="hot" role="status"></p>`),
  cEigen:()=>{const p=P.find(isOwn);if(p){active=p.id;saveP();go('profile')}},
  cOut:async()=>{await sb.auth.signOut();store.set('kontoAktiv',null);CL.user=null;CL.me=null;closeModal();toast('Abgemeldet.');go(view)},
  cWeg:()=>openModal(`<h2>Nicht übertragen</h2><p class="soft" style="margin:6px 0 12px">Der Server hat diese Spiele abgelehnt. Sie zählen dort bisher nicht.</p>
    <div class="list">${wegMein().map(w=>`<div class="li"><div class="grow"><b>${esc(w.job.players?.[0]?.summary?.label||'Spiel')}</b><small>${new Date(+w.job.started||w.t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} · ${esc(w.grund)}</small></div><button class="btn-sm btn-ghost" data-act="cWegX" data-id="${esc(w.job.client_id)}">Löschen</button></div>`).join('')||'<p class="soft">Alles übertragen.</p>'}</div>
    <div class="grid2" style="margin-top:14px"><button data-act="cloud">Zurück</button><button class="btn-acc" data-act="cWegNeu" ${wegMein().length?'':'disabled'}>Senden</button></div>`),
  cWegX:el=>{if(!confirm('Dieses Spiel endgültig löschen?'))return;store.set('cqWeg',weg().filter(w=>w.job.client_id!==el.dataset.id));ACT.cWeg()},
  cWegNeu:async()=>{const l=wegMein();for(const w of l){delete w.job.mal;CL.queue.push(w.job);CL.res[w.job.client_id]={pending:true}}saveQ();store.set('cqWeg',weg().filter(w=>!l.some(x=>x.job.client_id===w.job.client_id)));await flush();ACT.cWeg()},
  cSync:async()=>{pause=0;await flush();await syncPlayers();accountModal(meine().length?'Server nicht erreichbar. Versuch es später nochmal.':'Abgeglichen.')},
  cPin:()=>openModal(`<h2>PIN</h2><form class="col" data-form="cpinset" style="gap:10px;margin-top:12px"><input id="nPin" type="password" inputmode="numeric" maxlength="4" placeholder="Neue PIN (4 Ziffern)" required aria-label="Neue PIN"><button class="btn-acc">Speichern</button></form><p id="aMsg" class="hot" role="status"></p>`),
  cCode:()=>openModal(`<h2>An Station einchecken</h2><p class="soft" style="margin:6px 0 12px">Code von der Spielstation eingeben. Den Raumcode für ein Online-Spiel gibst du auf der Startseite unter Online ein.</p><form class="col" data-form="ccode" style="gap:10px"><input id="cCode" maxlength="8" placeholder="CODE" autocapitalize="characters" required aria-label="Code" style="text-transform:uppercase;letter-spacing:.15em"><button class="btn-acc">Einchecken</button></form>`),
  cLedger:()=>{const l=CL.me?.ledger||[];openModal(`<h2>Münz-Verlauf</h2><div class="list" style="margin-top:12px">${l.map(x=>`<div class="li"><div class="grow"><b>${esc(/^Aufgabe: /.test(x.r)?inWorten(x.r):x.r)}</b><small>${new Date(x.t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})}</small></div><b class="${x.a<0?'hot':'gold'}">${x.a>0?'+':''}${x.a}</b></div>`).join('')||'<p class="soft">Noch nichts.</p>'}</div>`)},
  cStation:async el=>{
    if(!CL.station){try{const name=(CL.me?.username||'Meine')+'s Scheibe';const id=await rpc('register_station',{p_name:name});CL.station={id,name};store.set('station',CL.station)}catch(e){return toast(esc(msg(e)))}}
    stationModal('pin')},
  checkin:()=>{if(!CL.user)return accountModal('Die Spielstation braucht ein angemeldetes Konto auf diesem Gerät.');if(!CL.me)return accountModal();ACT.cStation()},
  cTab:el=>stationModal(el.dataset.v),
  cOutP:async el=>{const p=prof(el.dataset.id);if(!p)return;try{await rpc('checkout_player',{p_station:CL.station.id,p_player:p.cloud})}catch{}
    p.checked=0;P=P.filter(q=>q.id!==p.id);if(active===p.id)active=P[0]?.id??null;saveP();stationModal('pin');go(view==='game'?'game':view)},
  backup:()=>{const o={app:"180's",v:1,t:Date.now(),data:{}};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('180.')&&!['180.abend','180.auth','180.tmp','180.cq','180.cqWeg','180.boni','180.packs','180.packOffen','180.impTrikot','180.pendingCheckin','180.frLink','180.freunde','180.frAlt','180.dienst','180.sammel','180.sammelQ','180.camlink','180.kamPaar','180.kamGeraet','180.livebild','180.coachchat'].includes(k))o.data[k]=localStorage.getItem(k)}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='180s-backup-'+dayKey()+'.json';a.click();toast('Sicherung gespeichert.')},
  restore:()=>{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const f=i.files[0];if(!f||f.size>25e6)throw 0;const o=JSON.parse(await f.text());if(o?.app!=="180's"||!o.data||typeof o.data!=='object'||Array.isArray(o.data))throw 0;
    /* nur eigene App-Schlüssel, nur Text, nie die Anmeldung oder die Online-Warteschlange */
    const ent=Object.entries(o.data).filter(([k,v])=>/^180\.[\w.-]{1,40}$/.test(k)&&!['180.abend','180.auth','180.tmp','180.cq','180.cqWeg','180.boni','180.packs','180.packOffen','180.impTrikot','180.station','180.pendingCheckin','180.frLink','180.freunde','180.frAlt','180.dienst','180.sammel','180.sammelQ','180.camlink','180.kamPaar','180.kamGeraet','180.livebild','180.coachchat'].includes(k)&&typeof v==='string');if(!ent.length)throw 0;
    if(!confirm('Sicherung einspielen? Die Daten auf diesem Gerät werden ersetzt.'))return;for(const[k,v]of ent)localStorage.setItem(k,v);location.reload()}catch{toast('Das ist keine gültige Sicherung.')}};i.click()}
});
/* Kaufen: Online-Profile kaufen über den Server – und nur auf dem eigenen Gerät */
const _buy=ACT.buy;
ACT.buy=async el=>{const p=me();if(!p?.cloud)return _buy(el);
  if(!isOwn(p))return toast('Einkaufen geht nur auf dem eigenen Handy mit eigenem Konto.');
  const i=item(el.dataset.id);try{CL.me=await rpc('buy_item',{p_item:i.id});await rpc('set_loadout',{p:{[i.t]:i.id}}).catch(()=>{});CL.me=await rpc('get_me');mirror(CL.me,true);closeModal();sfx('hit');confetti(60);toast(`<b>${esc(i.n)}</b> gekauft und angelegt.`);go(view)}
  catch(e){toast(esc(msg(e)))}};
const _equip=ACT.equip;
ACT.equip=async el=>{const p=me();_equip(el);if(isOwn(p)){const i=item(el.dataset.id);if(i?.nurHier)return;try{await rpc('set_loadout',{p:{[i.t]:p.eq[i.t]}})}catch(e){console.warn(e)}}};
window.figurSenden=async p=>{if(!isOwn(p))return false;const av=p.av,j=JSON.stringify(av);CL.me=await rpc('create_profile',{p_username:p.name,p_avatar:av,p_pin:null,p_shirt:p.eq.shirt});if(JSON.stringify(p.av)===j)p.trOffen=false;trikotName(av,CL.me,p);return true};
const _save=saveEditor;
saveEditor=function(){const e=EDIT,ich=e?.id&&prof(e.id),neuN=($('eName')?.value||'').trim();
  // Nur ein neuer Name wird geprüft, ein alter bleibt gültig
  if(neuN&&ich&&isOwn(ich)&&neuN!==ich.name){const f=nameFehler(neuN);if(f){$('eMsg').textContent=f;$('eName')?.focus();return}}
  const r=_save.apply(this,arguments);if(EDIT&&EDIT===e)return r;   // Fenster noch offen: nichts gespeichert, also auch nichts senden
  const p=me(),av=p?.av;if(isOwn(p))rpc('create_profile',{p_username:p.name,p_avatar:av,p_pin:null,p_shirt:p.eq.shirt}).then(x=>{CL.me=x;trikotName(av,x,p)}).catch(async er=>{
    // Name vergeben oder gesperrt: alten Namen behalten, die Figur trotzdem speichern
    const alt=CL.me?.username,weg=/Name vergeben/.test(String(er?.message));if(!weg&&!/Der Name |Dieser Name /.test(String(er?.message))||!alt||alt===p.name)return toast(esc(msg(er)));
    const neu=p.name;p.name=alt;saveP();toast(`${weg?`<b>${esc(neu)}</b> gehört schon einem anderen Konto.`:esc(msg(er))} Du heißt weiter ${esc(alt)}.`,5000);if(!['game','camera'].includes(view))go(view);
    try{CL.me=await rpc('create_profile',{p_username:alt,p_avatar:av,p_pin:null,p_shirt:p.eq.shirt});trikotName(av,CL.me,p)}catch(e2){toast(esc(msg(e2)))}});
  return r};

/* ---------- Einbau in Profil, Spielen, Einstellungen ---------- */
const _vProfile=vProfile;
vProfile=function(){const h=_vProfile(),p=me();
  const fremd=CL.me&&!isOwn(p);
  const bar=`<section class="card row" style="gap:10px"><span id="cloudDot" class="cdot ${!CL.user?'off':meine().length?'wait':'ok'}"></span><div class="grow"><b>${CL.me?(fremd?'Angemeldet als ':'')+esc(CL.me.username)+(fremd?'':' · online'):'Online-Konto'}</b><small class="soft" style="display:block">${fremd?`Du siehst gerade ${esc(p?.name||'')}, ${p?.cloud?'ein anderes Konto':'nur auf diesem Gerät gespeichert'}`:p?.cloud&&!isOwn(p)?'Gerade nicht angemeldet':CL.me?'Fortschritt wird gesichert':'Anmelden, um überall mit deinem Fortschritt zu spielen'}</small></div>
    ${fremd?`<button class="btn-sm btn-acc" data-act="cEigen">Zu ${esc(CL.me.username)}</button>`:`<button class="btn-sm" data-act="cloud">${CL.user?'Konto':'Anmelden'}</button>${CL.me?'<button class="btn-sm" data-act="cCode">Code</button>':''}`}</section>`;
  return h.replace('<div class="seg">',bar+'<div class="seg">')};
const _vPlay=vPlay;
vPlay=function(){const h=_vPlay();return h.replace('<button data-act="newprof">','<button data-act="checkin">'+ICON('add',20)+'Mit Konto einchecken (PIN / QR)</button><button data-act="newprof">')};
const _set=settingsModal;
settingsModal=function(){_set();const l=document.querySelector('#modal .list');
  // Das eigene Konto löscht man nicht aus Versehen vom Gerät: dafür gibt es Abmelden
  if(isOwn(me()))l?.querySelector('[data-act=delprof]')?.remove();if(l)l.insertAdjacentHTML('beforeend',`<button class="li" data-act="backup"><div class="grow"><b>Sicherung speichern</b><small>Alle Spieler, Statistiken und Einstellungen als Datei</small></div></button><button class="li" data-act="restore"><div class="grow"><b>Sicherung einspielen</b><small>Daten aus einer gespeicherten Datei zurückholen</small></div></button>`)};
/* Abgelaufene Gäste aufräumen */
P=P.filter(p=>!p.cloud||p.self||!p.checked||p.checked>Date.now());saveP();

/* ---------- Start ---------- */
const ein=new URLSearchParams(location.search).get('checkin');
if(ein){store.set('pendingCheckin',ein.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8));history.replaceState(null,'',location.pathname)}
refresh().finally(()=>{if(!ein||window.Start?.zu())return;if(!CL.user)accountModal('Melde dich an, um dich an der Spielstation einzuchecken.');else if(!CL.me)accountModal()});
})();
