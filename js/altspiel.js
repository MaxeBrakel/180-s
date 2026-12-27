/* 180's Altes Spiel ansehen: Ein Tipp auf ein Spiel im Verlauf oder unter „Letzte Spiele“ öffnet das Ergebnis noch einmal.
   Beim Spielende wird eine kurze Zusammenfassung gemerkt (180.spiele), nur auf diesem Gerät. Die Kennung ist der Beginn des Spiels (G.t0), sie steht im Verlauf als g.
   Ältere Spiele haben keine, dann steht im Fenster nur, was der Verlauf weiß. Geht hier etwas schief, läuft alles andere weiter. */
(function(){
const KEY='180.spiele',MAX=200,ja=(f,d)=>{try{return f()}catch(e){console.warn('Altes Spiel',e);return d}};
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),z=v=>Number.isFinite(v)?v:0;let D=null;
// Alles aus dem Speicher wird geprüft: Er kann aus einer Sicherung stammen
const spieler=q=>obj(q)&&typeof q.n==='string'?{n:q.n.slice(0,60),e:z(q.e),s:obj(q.s)?Object.fromEntries(Object.entries(q.s).filter(([,v])=>Number.isFinite(v))):{},...(typeof q.pid==='string'?{pid:q.pid}:{}),...(BOTS[q.bot]?{bot:q.bot}:{}),...(obj(q.l)&&obj(q.l.av)?{l:q.l}:{})}:null;
const spiel=s=>{if(!obj(s)||!Number.isFinite(s.t)||!Array.isArray(s.ps))return null;const ps=s.ps.map(spieler);if(!ps.length||ps.includes(null))return null;
  return{t:s.t,m:String(s.m),w:ps[s.w]?s.w:-1,sz:s.sz?1:0,ps,legs:Array.isArray(s.legs)?s.legs.filter(l=>Array.isArray(l)&&ps[l[0]]).map(l=>[l[0],z(l[1]),z(l[2])]):[]}};
function lies(){if(D)return D;let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}return D=(obj(o)&&Array.isArray(o.s)?o.s:[]).map(spiel).filter(Boolean).slice(-MAX)}
const sichern=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:1,s:D}))}catch{}};
const rund=v=>Math.round(z(v)*100)/100;
function kurz(g){const x=g.mode==='x01',c=g.mode==='cricket',co=x?g.visits.filter(v=>v.co):[];
  return spiel({t:g.t0,m:g.mode,w:g.over,sz:g.o.sets?1:0,ps:g.ps.map((q,i)=>{const s=gameStats(g,i),l=q.kind!=='p'&&q.kind!=='bot'&&window.OnBild?.look(q);
    return{n:q.name,e:x?(g.o.sets?q.sets:q.legs)||0:c?q.sc:0,s:x?{avg:rund(s.avg),f9:rund(s.f9),v100:s.v100,v180:s.v180,hiV:s.hiV,hiCo:s.hiCo,coA:s.coA,coH:s.coH}:c?{mpr:s.rounds?rund(s.marks/s.rounds):0}:{d:s.thrown},
      ...(q.kind==='p'?{pid:q.pid}:q.kind==='bot'?{bot:q.bot}:l?{l:{av:l.av,eq:{shirt:l.eq?.shirt}}}:{})}}),
    legs:x?g.legLog.map((l,k)=>[l.p,l.darts,co.length===g.legLog.length?co[k].co:0]):[]})}
const _fin=finishGame;
finishGame=function(){const g=G,neu=!!g&&!g.rec,r=_fin.apply(this,arguments);
  if(neu)ja(()=>{const s=kurz(g);if(!s)return;lies();D=D.filter(e=>e.t!==s.t);D.push(s);D=D.slice(-MAX);sichern()});return r};   // Nach einer Korrektur ersetzt das Spiel seinen Eintrag
/* ---------- Fenster ---------- */
const figur=q=>{const p=q.pid&&prof(q.pid),b=q.bot&&BOTS[q.bot],f=p||(b?{av:b.av,eq:{shirt:b.sh}}:q.l||Gaeste.figur({kind:'g',name:q.n}));return avatarSvg(f.av,f.eq)};
const name=q=>q.pid&&q.pid===me()?.id?'Du':q.n,hat=k=>q=>q.s[k]||null;
const ZEILEN={x01:[['Schnitt',hat('avg'),v=>dec(v)],['Erste 9',hat('f9'),v=>dec(v)],['Höchste Aufnahme',hat('hiV'),v=>v],['100 und mehr',q=>q.s.v100||0,v=>v],['180',q=>q.s.v180||0,v=>v],['Höchstes Finish',hat('hiCo'),v=>v],['Doppelquote',q=>q.s.coA?q.s.coH/q.s.coA*100:null,v=>Math.round(v)+'\u00a0%']],
  cricket:[['Treffer je Runde',hat('mpr'),v=>dec(v,2)]]};
const zwei=(s,a,b)=>`<div class="bi-k">${[a,null,b].map(q=>q?`<div><i>${figur(q)}</i><b>${esc(name(q))}</b></div>`:`<strong aria-label="${a.e} zu ${b.e}">${a.e} : ${b.e}</strong>`).join('')}</div>
  <table class="bi-t">${ZEILEN[s.m].map(([t,f,w])=>{const x=f(a),y=f(b);return x==null&&y==null?'':`<tr><td${x!=null&&(y==null||x>y)?' class="best"':''}>${x==null?'–':w(x)}</td><th scope="row">${t}</th><td${y!=null&&(x==null||y>x)?' class="best"':''}>${y==null?'–':w(y)}</td></tr>`}).join('')}</table>`;
const viele=s=>{const L=s.ps.map((q,i)=>({q,i})).sort((a,b)=>(b.i===s.w)-(a.i===s.w)||b.q.e-a.q.e),x=s.m==='x01';
  return`<div class="list as-l">${L.map(({q,i})=>`<div class="li"><i>${figur(q)}</i><div class="grow"><b>${esc(name(q))}</b><small>${x?`Schnitt ${dec(q.s.avg||0)}${q.s.v180?` · ${q.s.v180} mal 180`:''}${q.s.hiCo?` · Finish ${q.s.hiCo}`:''}`:`${dec(q.s.mpr||0,2)} Treffer je Runde`}</small></div>${i===s.w&&s.ps.length>1?'<span class="chip acc">Sieg</span>':''}${s.ps.length>1?`<strong>${q.e}</strong>`:''}</div>`).join('')}</div>`};
const legs=s=>s.legs.length?`<h3>${s.legs.length>1?'Die Legs':'Das Leg'}</h3><div class="list as-legs">${s.legs.map(([p,d,co],k)=>`<div class="li"><small>Leg ${k+1}</small><b class="grow">${esc(name(s.ps[p]))}</b><span class="bi-s">${mz(d,'Pfeil','Pfeile')}${co?` · Finish ${co}`:''}</span></div>`).join('')}</div>`:'';
ACT.altspiel=el=>{const h=me()?.hist.find(h=>h.t===+el.dataset.t);if(!h)return;const s=h.g&&lies().find(e=>e.t===h.g);let mitte='';
  if(s)mitte=ja(()=>{if(!ZEILEN[s.m])return`<p class="as-e">${esc(h.res??'')}</p>${s.ps[0].s.d?`<p class="soft">${mz(s.ps[0].s.d,'Pfeil','Pfeile')} geworfen</p>`:''}`;
    if(s.ps.length!==2)return viele(s)+legs(s);const[a,b]=s.ps[1].pid&&s.ps[1].pid===me().id?[s.ps[1],s.ps[0]]:s.ps;return zwei(s,a,b)+legs(s)},'');
  if(!mitte)mitte=`<p class="as-e">${esc(h.res??'')}</p>${h.vs?`<p>gegen ${esc(h.vs)}</p>`:''}${h.avg!=null?`<p>Dein Schnitt: ${dec(h.avg)}</p>`:''}<p class="soft bi-h">Mehr ist von diesem Spiel auf diesem Gerät nicht gespeichert.</p>`;
  openModal(`<h2>${h.res==='Sieg'?'Gewonnen':h.res==='Niederlage'?'Verloren':'Ergebnis'}</h2><p class="soft as-k">${esc(h.label)}<br>${new Date(h.t).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}, ${new Date(h.t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr</p>${mitte}`)};
window.Altspiel={lies:()=>lies(),neu:()=>{D=null}};
})();
