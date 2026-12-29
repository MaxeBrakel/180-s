/* 180's: Der Coach weiß auf jedem Gerät, was heute schon geübt wurde.
   Jede Übung liegt mit ihren Pfeilen ohnehin im Konto (js/cloud.js überträgt sie). Hier wird sie nur gelesen und in p.st.coach.fern gemerkt:
   u das Konto, bis Zeitstempel des letzten bekannten Spiels, l die Übungen der letzten 14 Tage im Format von js/schritt.js.
   Geschrieben wird am Server nichts. Münzen, Werte und Bestwerte fasst diese Datei nicht an, auch den Tagesplan
   nicht: Dessen Haken zahlen Münzen und bleiben darum je Gerät. */
(function(){
const STUECK=8,HOECHST=120,PAUSE_=6e4;
let laeuft=null,zuletzt=0,wer=null;   // laeuft und zuletzt gelten für das Konto wer
/* Ein Spiel vom Server als Eintrag. w: seine Pfeile. null: kein Training oder kaum selbst geworfen (gleiche Regel wie ownHalf) */
function eintrag(z,w){const m=z.matches,o=m?.opts||{},M=typeof m?.mode==='string'&&Object.hasOwn(MODES,m.mode)&&MODES[m.mode];if(!M||M.multi||typeof m.client_id!=='string')return null;
  const t0=Date.parse(m.started_at),ein=Date.parse(m.ended_at),A=new Map();for(const d of w)A.set(d.visit,(A.get(d.visit)||0)+(d.src!=='auto'?1:0));
  const eigen=[...A.values()].filter(Boolean).length;if(!eigen||eigen*2<A.size)return null;
  // ended_at ist der Moment der Übertragung. Kam das Spiel erst viel später an, war es kurz nach dem Anfang fertig
  const n=o.n==null?undefined:+o.n,e={...Schritt.wahl(m.mode,{n,v:o.v}),id:m.client_id.slice(0,80),t0,t:ein>=t0&&ein-t0<36e5?ein:t0+6e5,
    w:w.filter(d=>d.src!=='auto').length,h:w.filter(d=>d.n===n&&d.m===2).length,f:w.filter(d=>d.n===n&&d.m).length,x:String(z.summary?.res?.txt??'').slice(0,80),a:w.some(d=>d.src==='auto')?1:0};
  return Schritt.heil(e)?e:null}
async function hole(u){
  const sb=window.__sb,p0=P.find(q=>q.cloud===u);if(!sb||!p0)return;coachPlan(p0);
  const f=p0.st.coach.fern,alt=isObj(f)&&f.u===u&&Array.isArray(f.l)?f:{u,bis:'',l:[]},grenze=new Date(Date.now()-Schritt.ALTER).toISOString();
  // Eine Minute Überlappung: Zwei Spiele können gleichzeitig ankommen. Bekannte fallen über ihre Kennung heraus
  const ab=Number.isFinite(Date.parse(alt.bis))?new Date(Date.parse(alt.bis)-6e4).toISOString():'',seit=ab>grenze?ab:grenze;
  const{data,error}=await sb.from('match_players').select('match,idx,summary,matches!inner(client_id,mode,opts,started_at,ended_at)').eq('player',u).gte('matches.ended_at',seit).limit(1000);if(error)throw error;
  const da=new Set(alt.l.map(e=>e?.id)),neu=(data||[]).filter(z=>z.matches&&!da.has(z.matches.client_id)&&Object.hasOwn(MODES,z.matches.mode)&&!MODES[z.matches.mode].multi).sort((a,b)=>Date.parse(b.matches.ended_at)-Date.parse(a.matches.ended_at)).slice(0,HOECHST),l=[];
  for(let i=0;i<neu.length;i+=STUECK){const teil=neu.slice(i,i+STUECK),w=[];
    for(let k=0;;k+=1000){const r=await sb.from('throws').select('id,match,idx,visit,n,m,src').in('match',teil.map(z=>z.match)).order('id').range(k,k+999);if(r.error)throw r.error;w.push(...r.data);if(r.data.length<1000)break}
    for(const z of teil){const e=eintrag(z,w.filter(d=>d.match===z.match&&d.idx===z.idx));if(e)l.push(e)}}
  // Erst jetzt nachsehen: Inzwischen kann hier gespielt oder abgemeldet worden sein
  const p=P.find(q=>q.cloud===u);if(!p||window.CL?.user?.id!==u)return;coachPlan(p);
  const bis=(data||[]).reduce((a,z)=>{const t=Date.parse(z.matches?.ended_at);return t>a?t:a},Date.parse(alt.bis)||0),alle=[...alt.l.filter(Schritt.heil),...l].sort((a,b)=>a.t0-b.t0).filter(e=>Date.now()-e.t<Schritt.ALTER).slice(-HOECHST);
  if(!l.length&&alle.length===alt.l.length&&(bis||'')===(Date.parse(alt.bis)||''))return;
  const vor=JSON.stringify(Schritt.tag(p));p.st.coach.fern={u,bis:bis?new Date(bis).toISOString():'',l:alle};
  saveP();if(JSON.stringify(Schritt.tag(p))!==vor&&p===me()&&['train','home'].includes(view)&&$('modal').hidden&&!document.activeElement?.matches('#app input')){const y=scrollY;go(view);scrollTo(0,y)}}
/* Nie während eines Spiels oder mit laufender Kamera: Die Rechenzeit gehört der Erkennung. gleich: ohne die Pause von einer Minute */
window.coachHolen=(gleich=true)=>{const u=window.CL?.user?.id;if(u!==wer){wer=u;laeuft=null;zuletzt=0}
  if(!u||!CL.me||['game','camera','kitraining','einwerfen'].includes(view)||!gleich&&Date.now()-zuletzt<PAUSE_)return Promise.resolve();
  if(laeuft)return laeuft;zuletzt=Date.now();const l=laeuft=hole(u).catch(e=>console.warn('Coach vom Konto',e?.message||e)).finally(()=>{if(laeuft===l)laeuft=null});return l};
const _vt=vTrain;vTrain=function(){setTimeout(()=>window.coachHolen(false),0);return _vt.apply(this,arguments)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['train','home'].includes(view))window.coachHolen(false)});
})();
