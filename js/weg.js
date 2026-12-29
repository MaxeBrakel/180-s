/* 180's Finish-Weg wie in der TV-Übertragung: über jedem Pfeil-Feld steht, was dort hin muss.
   Nach jedem Pfeil wird neu gerechnet. Geht kein Finish, zeigt die Leiste, was zu stellen ist,
   und bei hohem Rest, wie weit es noch bis zum Finish-Bereich ist. */
(function(){
let vor=[];   // zuletzt gezeigte Felder: nur was sich ändert, klappt um
const names=r=>r.map(lab).join(' · ');
/* Was zeigt die Leiste? {art:'fin'|'stell'|'fern', felder:[{t,k}], kopf, fuss, voll} */
function weg(j){
  const n=G.turn.length,left=3-n,out=G.o.out,hoch=out===2?170:180,alt=[];   // hoch: größtes Finish, ohne Double Out gehen auch 171, 174, 177 und 180
  // geworfene Pfeile: war das der Plan?
  const r0=j.rem+G.turn.reduce((s,x)=>s+val(x),0),erst=n&&r0<=hoch?finish(r0,3,out)||[]:[];
  G.turn.forEach((d,i)=>{const r=j.rem+G.turn.slice(i).reduce((s,x)=>s+val(x),0),f=r<=hoch&&finish(r,3-i,out),s=!f&&out===2&&r<=230&&window.stellTipp?.(r,3-i),z=f?f[0]:s?s.d:null;
    alt.push({t:lab(d),k:[z,erst[i]].some(q=>q&&q.n===d.n&&q.m===d.m)?'ja':'weg'})});
  const f=j.rem<=hoch&&finish(j.rem,left,out);
  if(f){const felder=[...alt,...f.map((d,i)=>({t:lab(d),k:'ziel'+(i===f.length-1?' dop':'')+(i?'':' jetzt')}))];while(felder.length<3)felder.push({t:'',k:'frei'});
    let fuss='';const d1=f[0],mein=out===2&&window.Stil?.grund(j.rem,left);
    if(mein)fuss=`Dein Weg: ${mein.t}. Oder: <b>${names(mein.u)}</b>`;
    if(!fuss&&f.length>1&&d1.m===3){const l=j.rem-d1.n,r=l>1&&finish(l,left-1,out);if(r)fuss=`Bei einfacher ${d1.n}: <b>${names(r)}</b>`}
    if(!fuss&&out===2){const a=window.altRoute?.(j.rem,left);if(a)fuss=`Oder: <b>${names(a)}</b>`}
    return{art:'fin',ziel:f[0],sieg:f.length===1,felder,kopf:'Finish',fuss}}
  const s=out===2&&j.rem<=230&&j.rem>1&&window.stellTipp?.(j.rem,left);
  if(s){const st=window.Stil?.statt(j.rem,left),felder=[...alt,{t:lab(s.d),k:'ziel jetzt'}];while(felder.length<3)felder.push({t:'',k:'frei'});
    return{art:'stell',felder,kopf:'Dann Rest',zahl:s.l,fuss:(j.rem<=hoch&&left===3?'<span class="kf">Kein Finish möglich.</span> ':'')+(st?`<span class="dn">Dein Weg, üblich ist <b>${lab(st)}</b></span>`:s.r?`<span class="dn">Danach: <b>${names(s.r.r)}</b></span>`:'')}}
  if(j.rem>hoch){const p=G.ps[G.cur],start=p.hc?Math.max(101,G.o.start-p.hc):G.o.start;
    return{art:'fern',voll:Math.max(0,Math.min(1,(start-j.rem)/Math.max(1,start-hoch)))}}
  return null}
const _upd=updPlay;
updPlay=function(){_upd.apply(this,arguments);
  if(!G||view!=='game'||G.mode!=='x01'||G.over!==null||sel!==null){vor=[];return}
  const j=judge();if(j.win||j.bust||j.done){vor=[];return}
  const h=$('hint'),w=weg(j);if(!h||!w)return;
  const frage=!window.SiegFrage?.eigen()&&G.turn.some(d=>typeof unsure==='function'&&unsure(d))?'Pfeil mit <b>?</b> antippen und prüfen.':'';
  h.className='wm '+w.art+(w.art!=='fern'&&!frage&&!w.fuss?' gross':'');
  if(w.art==='fern'){vor=[];
    h.innerHTML=`<div class="fernz"><div class="bahn" aria-hidden="true"><i style="width:${(w.voll*100).toFixed(1)}%"></i></div><span>Finish</span></div>${frage?`<small>${frage}</small>`:''}`;return}
  const neu=w.felder.map(x=>x.t+x.k.split(' ')[0]);
  h.innerHTML=w.felder.map((x,i)=>`<span class="wf ${x.k}${vor.length&&vor[i]!==neu[i]?' um':''}" style="--i:${i}">${x.t?`<b>${x.t}</b>`:''}</span>`).join('')+
    `<span class="wk"><i>${w.kopf}</i>${w.zahl?`<b>${w.zahl}</b>`:''}</span>${frage||w.fuss?`<small>${frage||w.fuss}</small>`:''}`;
  vor=neu};
// Für js/zielfeld.js: der Weg, wie ihn die Leiste gerade zeigt
window.Weg={jetzt(){if(!G||G.mode!=='x01'||G.over!==null||sel!==null)return null;const j=judge();return j.win||j.bust||j.done||j.zu?null:weg(j)}};
})();
