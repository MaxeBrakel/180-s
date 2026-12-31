/* 180's Zuletzt dabei: Gäste, die schon mitgespielt haben, stehen beim Spielstart als Knöpfe bereit, der letzte zuerst.
   Eigener kleiner Speicher (180.gaeste), nur auf diesem Gerät. Gemerkt wird beim Anwerfen, einmalig kommen die Namen aus dem alten Verlauf dazu.
   Bots und Spieler mit eigenem Profil auf diesem Gerät stehen nicht darin. „Ändern“ entfernt vertippte Namen. Geht hier etwas schief, bleibt die Seite wie zuvor. */
(function(){
const KEY='180.gaeste',MAX=30,ZEIGE=6,ja=(f,d)=>{try{return f()}catch(e){console.warn('Mitspieler',e);return d}};
const klein=n=>String(n||'').trim().toLowerCase();let D=null,weg=false;
const BOT=new Set();const wieBot=n=>{if(!BOT.size)for(const b of BOTS)if(b)for(const x of[b.n,...(b.namen||[])])BOT.add(klein(x));return BOT.has(klein(n))};
const gut=e=>e&&typeof e.n==='string'&&klein(e.n)&&e.n.length<=16&&Number.isFinite(e.t);   // 16 Zeichen: so lang darf ein Gastname sein
// Ohne store.set: Das wirft bei vollem Speicher „Rückgängig“ weg. Dann gelten die Namen eben bis zum Neuladen
const sichern=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:1,l:D}))}catch{}};
const dazu=(n,t)=>{const k=klein(n),i=D.findIndex(e=>klein(e.n)===k),e={n:String(n).trim(),t};if(!gut(e))return;if(i>=0){if(D[i].t>=t)return;D.splice(i,1)}D.push(e);D.sort((a,b)=>b.t-a.t);D.length=Math.min(D.length,MAX)};
function lies(){if(D)return D;let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(o&&Array.isArray(o.l))return D=o.l.filter(gut).slice(0,MAX);
  D=[];for(const p of P)for(const h of p.hist||[])if(['x01','cricket'].includes(h.mode)&&typeof h.vs==='string')for(const n of h.vs.split(', '))if(!wieBot(n)&&!/\(bot\)$/i.test(n))dazu(n,h.t);
  sichern();return D}
const frei=()=>lies().filter(e=>!P.some(p=>klein(p.name)===klein(e.n))&&!SETUP.parts.some(q=>klein(q.name)===klein(e.n))).slice(0,ZEIGE);
const _sg=startGame;
startGame=function(mode,o,parts){ja(()=>{const L=(parts||[]).filter(q=>q?.kind==='g');if(!L.length)return;lies();
    // „Kim 2“ ist nur die Nummer für den zweiten Kim in derselben Runde
    L.forEach((q,i)=>{const m=/^(.+) \d+$/.exec(q.name);if(!(m&&parts.some(x=>klein(x.name)===klein(m[1]))))dazu(q.name,Date.now()-i)});sichern()});
  return _sg.apply(this,arguments)};
const _vp=vPlay;
vPlay=function(){const h=_vp.apply(this,arguments);return ja(()=>{const L=frei(),i=h.indexOf('<form class="row" data-form="guest">');if(i<0)return h;if(!L.length){weg=false;return h}
  return h.slice(0,i)+`<div class="mi"><div class="row"><span class="label grow">Zuletzt dabei</span><button class="btn-sm btn-ghost" data-act="miAendern">${weg?'Fertig':'Ändern'}</button></div><div class="opts">${L.map(e=>`<button data-act="${weg?'miWeg':'miDazu'}" data-n="${esc(e.n)}" aria-label="${esc(e.n)} ${weg?'aus der Liste entfernen':'hinzufügen'}">${ICON(weg?'close':'add',20)}<span>${esc(e.n)}</span></button>`).join('')}</div></div>`+h.slice(i)},h)};
ACT.miAendern=()=>{weg=!weg;go('play')};
ACT.miWeg=el=>{lies();D=D.filter(e=>klein(e.n)!==klein(el.dataset.n));sichern();go('play')};
ACT.miDazu=el=>{const n=el.dataset.n;if(!SETUP.parts.some(q=>klein(q.name)===klein(n)))SETUP.parts.push({kind:'g',name:n});go('play')};
window.Mitspieler={liste:()=>lies().map(e=>e.n),neu:()=>{D=null}};
if(view==='play')go('play');
})();
