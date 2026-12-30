/* 180's: Wann kommt ein Abflug? Die Szenen selbst stehen in js/abflug-szenen.js, das Fenster dazu in js/cheer.js.
   Mitten im Spiel (kurz): 180 etwa jedes zweite Mal, ab 140 etwa jedes vierte, hohes Finish zum Leg etwa jedes zweite, Cricket ab sieben Treffern etwa jedes vierte.
   Höchstens zweimal je Spiel und nie zwei Aufnahmen hintereinander. Es fliegt, wer vorne liegt, und nicht zweimal derselbe, wenn noch jemand anders da ist.
   Am Ende (lang): immer, wenn es eng war und der Sieg sofort sicher ist. Die 170 behält ihre Angel-Szene.
   Wer wann fliegt, folgt nur aus den gebuchten Aufnahmen und ist online auf beiden Handys gleich. Was berichtigt oder zurückgenommen wird, zählt nicht mit.
   Welche Szene es ist, hängt auch davon ab, was dieses Gerät zuletzt gezeigt hat. Das kann online verschieden sein. */
(function(){
const R=window.RAUSWURF;if(!R)return;
const MAX=2,FLIEGER=3,HOCH=170,store_='abflug';
const look=pt=>pt.kind==='p'?prof(pt.pid):pt.kind==='net'?window.OnBild?.look(pt):null;
/* Nur echte Konten. Wer „Meine Figur macht mit“ ausschaltet, fliegt nicht und wirft auch niemanden hinaus */
const dabei=(g,i)=>{const p=g.ps[i],l=p&&look(p);return!!l&&l.av?.ab!==0&&!g.online?.out?.includes(g.online.seats[i])};
const same=g=>String(g.online?.gid||g.t0);
const wuerfel=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);return(h^h>>>16)>>>0};
const offen=p=>CR.filter(n=>!(p.mk?.[n]>=3)).length;
/* Wer liegt vorne? X01: kleinster Rest. Cricket: mehr Punkte, dann weniger offene Felder */
const vorn=(g,a,b)=>g.mode==='x01'?a.rem-b.rem:b.sc-a.sc||offen(a)-offen(b);
const andere=(g,cur,ps)=>g.ps.map((_,i)=>i).filter(i=>i!==cur&&dabei(g,i)).sort((a,b)=>vorn(g,ps[a],ps[b])||a-b);
/* Jede wievielte Aufnahme dieser Art bekommt einen Abflug? 0: keine */
const oft=(g,v)=>g.mode==='cricket'?v.marks>=7?4:0:v.bust?0:v.co?v.co>=100&&v.co!==HOCH?2:0:v.sum===180?2:v.sum>=140?4:0;
const waehle=(g,wo,liste,nicht)=>{const l=liste.filter(a=>a!==nicht),k=l.length?l:liste;return k[wuerfel(same(g)+'|art|'+wo)%k.length]};
/* Alle kurzen Abflüge dieses Spiels, der Reihe nach. jetzt: die Aufnahme, die gerade steht */
function verlauf(g,jetzt){
  const x=g.mode==='x01',ps=g.ps.map(p=>x?{rem:0}:{mk:Object.fromEntries(CR.map(n=>[n,0])),sc:0}),auf=()=>g.ps.forEach((p,i)=>ps[i].rem=p.hc?Math.max(101,g.o.start-p.hc):g.o.start),raus=[];if(x)auf();
  const kurz=R.ARTEN.filter(R.kann),mem=merke(g);let letzte=mem.l,opfer=-1,wann=-9,ab=0,leg=0;
  const eine=(v,i)=>{const n=oft(g,v);if(!n||raus.length>=MAX||i-wann<2||wuerfel(same(g)+'|'+i)%n||!kurz.length||!dabei(g,v.p))return;
    const l=andere(g,v.p,ps),z=l.length>1&&l[0]===opfer?l[1]:l[0];if(z==null)return;
    letzte=waehle(g,i,kurz,letzte);opfer=z;wann=i;raus.push({i,art:letzte,andere:[z],kurz:true})};
  g.visits.forEach((v,i)=>{
    if(x){if(v.leg!==leg){leg=v.leg;auf()}eine(v,i);if(!v.bust)ps[v.p].rem-=v.sum;return}
    eine(v,i);const n=v.u??v.n,ds=g.log.slice(ab,ab+n);ab+=n;const j=MODES.cricket.run({...g,ps,cur:v.p},ps[v.p],ds);ps[v.p].mk=j.mk;ps[v.p].sc=j.sc});
  if(jetzt){g.ps.forEach((p,i)=>ps[i]=p);eine(jetzt,g.visits.length)}
  return{raus,letzte}}
/* ---------- Gemerkt je Runde von Leuten: welche Szene zuletzt kam und wer damit geflogen ist ---------- */
const kennung=(g,i)=>g.online?.seats?.[i]||g.ps[i].net||g.ps[i].pid,runde=g=>g.ps.map((_,i)=>i).filter(i=>dabei(g,i)).map(i=>kennung(g,i)).sort().join('+');
const merke=g=>store.get(store_,{})[runde(g)]||{};
function notiere(g,plan){
  const k=runde(g),m=store.get(store_,{}),alt=merke(g),v=verlauf(g);delete m[k];
  m[k]={l:plan?.art||v.letzte,...(plan?{a:plan.art,v:plan.andere.length===1?kennung(g,plan.andere[0]):''}:alt.a?{a:alt.a,v:alt.v}:{})};
  const l=Object.keys(m);for(const x of l.slice(0,-30))delete m[x];store.set(store_,m)}
/* ---------- Das enge Spielende ---------- */
function ende(g,sieger){
  if(!dabei(g,sieger))return null;const l=andere(g,sieger,g.ps);if(!l.length)return null;const p=l.map(i=>g.ps[i]);
  const eng=g.mode==='cricket'?p.some(q=>offen(q)<=2):p.some(q=>q.rem<=170&&!!finish(q.rem,3,g.o.out))||g.ps.length===2&&(g.o.legs>1||g.o.sets>1)&&canWinMatch(g,p[0]);if(!eng)return null;
  const m=merke(g),ich=kennung(g,sieger),rev=l.length===1&&m.v===ich&&R.ARTEN.includes(m.a);
  return{art:rev?m.a:waehle(g,'ende',R.ARTEN,verlauf(g).letzte),andere:l.slice(0,FLIEGER),kurz:false,rev}}
const geht=()=>SET.cheer&&SET.abflug!==false&&!!window.A3D_H?.rund&&!!window.A3D,spiel=g=>!!g&&g.ps.length>1&&(g.mode==='x01'||g.mode==='cricket');
const alsAufnahme=(g,j)=>({p:g.cur,sum:j.sum,marks:j.marks,bust:!!j.bust,co:j.win&&g.mode==='x01'?j.sum:0});
const matchSieg=(g,j)=>j.win&&(g.mode==='cricket'||canWinMatch(g,g.ps[g.cur]));
/* Eine Szene darf das Spiel nie aufhalten: Geht hier etwas schief, gibt es keine Szene, sondern den gewohnten Jubel, und gebucht wird immer */
const sicher=f=>{try{return f()}catch(x){console.warn('Abflug',x);return null}};
/* Unsicher erkannter Sieg („Stimmt nicht?“): sofort der gewohnte Jubel und kein Abflug, auch nicht nachträglich */
const fraglich=()=>!!(window.SiegFrage?.eigen()||window.OnBild?.fraglich?.());
/* Was kommt nach dieser fertigen Aufnahme? null: der gewohnte Jubel. gezeigt: die Szene am Ende dieses Spiels */
let gezeigt=null;
const plan=j=>{gezeigt=null;return sicher(()=>{
  if(!j||!geht()||!spiel(G)||G.over!==null||!j.done||j.win&&fraglich())return null;
  if(!matchSieg(G,j))return verlauf(G,alsAufnahme(G,j)).raus.find(r=>r.i===G.visits.length)||null;
  const p=G.mode==='x01'&&j.sum===HOCH?null:ende(G,G.cur);if(p)gezeigt={g:G,p};return p})};
/* Cricket hat sonst keinen Jubel, daher kommt hier alles selbst: sieben Treffer, enger Sieg, auch der nach der letzten Runde */
const buehne=(g,p,wer,cap,sub)=>window.cheer(g.ps[wer],cap,sub,!p.kurz,undefined,{rw:p,spiel:g},3);
let uhr=0;const cricket=j=>sicher(()=>{const p=j?.done&&plan(j);if(!p)return;const g=G,k=Leer.key(),wer=g.cur;
  if(!p.kurz)return jubelGleich(()=>buehne(g,p,wer,'Sieg',g.ps[wer].name));
  clearTimeout(uhr);uhr=setTimeout(()=>{if(G===g&&Leer.key()===k)buehne(g,p,wer,String(j.marks),'Treffer')},150)});
/* Gebucht: jetzt steht der Sieg fest und wird gemerkt. Vor dem Buchen wird nur geschaut, ob das Cricket nach der letzten Runde endet */
const fertig=new WeakSet();
const _next=next;next=function(){
  const g=G,vor=!!g&&g.over===null,limit=vor&&sicher(()=>spiel(g)&&g.mode==='cricket'&&!judge().win),r=_next.apply(this,arguments);
  if(vor&&G===g&&g.over!==null&&!fertig.has(g))sicher(()=>{if(!spiel(g))return;fertig.add(g);
    const e=limit?ende(g,g.over):gezeigt?.g===g?gezeigt.p:null;notiere(g,e);if(limit&&e&&geht())buehne(g,e,g.over,'Sieg',g.ps[g.over].name)});
  return r};
/* Ein Pfeil wird berichtigt: Die Szene gehört nicht mehr dazu */
const _throw=throwDart;throwDart=function(){const neu=sel!==null,r=_throw.apply(this,arguments);if(neu&&sel===null&&document.querySelector('#cheer.rw'))jubelAus();return r};
window.Abflug={plan,cricket,verlauf,ende,dabei};
/* ---------- Einstellungen und Vorschau ---------- */
const TOM={kind:'g',name:'Tom',bild:{av:{skin:2,hair:'locken',hc:2,beard:'ohne',eyes:'ohne'},eq:{shirt:'sh_red'}}};
const zeile=(act,an,n,d)=>`<button class="li ${an?'on':''}" role="switch" aria-checked="${an}" data-act="${act}"><div class="grow"><b>${n}</b><small>${d}</small></div><span class="chip fa-sw ${an?'acc':''}">${an?'An':'Aus'}</span></button>`;
ACT.abflug=()=>{const p=me();openModal(`<h2>Abflug</h2><p class="soft" style="margin:4px 0 14px">Ist es knapp, fliegt der andere aus dem Bild. Nur Spaß, das Spiel geht normal weiter.</p><div class="list fa-set">${zeile('abflugAn',SET.abflug!==false,'Abflug zeigen','Auf diesem Gerät')}${p?zeile('abflugMit',p.av?.ab!==0,'Meine Figur macht mit','Aus: Du fliegst nicht und wirfst niemanden raus'):''}</div>${p?`<div class="ab-wahl">${R.ARTEN.map(a=>`<button data-act="abflugSehen" data-id="${a}"><b>${esc(R.name(a))}</b><small>Ansehen</small></button>`).join('')}</div>`:''}`)};
ACT.abflugAn=()=>{SET.abflug=SET.abflug===false;saveS();ACT.abflug()};
ACT.abflugMit=()=>{const p=me();if(!p)return;p.av={...p.av};if(p.av.ab===0)delete p.av.ab;else p.av.ab=0;if(window.figurAblegen)figurAblegen(p);else saveP();ACT.abflug()};
ACT.abflugSehen=el=>{const p=me();if(!p||!R.ARTEN.includes(el.dataset.id))return;cheer({kind:'p',pid:p.id,name:p.name},'Sieg',p.name,true,'cel_fist',{rw:{art:el.dataset.id,andere:[TOM],kurz:false}},3)};
})();
