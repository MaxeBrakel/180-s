/* 180's – Leg oder Satz gewonnen: breiter Balken quer über das Bild mit Figur, Finish und neuem Spielstand.
   Nur Darstellung, bewegt wird nur transform und opacity. Fängt keine Berührung ab und verschwindet mit dem ersten Pfeil des nächsten Legs.
   Läuft gerade die große Jubelszene, wartet der Balken, bis sie vorbei ist. */
(()=>{
const DAUER=4600;let el=null,uhr=0,warte=0;
const weg=sofort=>{clearTimeout(uhr);clearInterval(warte);warte=0;const e=el;el=null;if(!e)return;if(sofort)return e.remove();e.classList.add('zu');setTimeout(()=>e.remove(),380)};
const look=p=>{if(p.kind==='bot'){const b=BOTS[p.bot];return{av:b.av,eq:{shirt:b.sh}}}const q=p.kind==='p'?prof(p.pid):null;return q?{av:q.av,eq:q.eq}:window.OnBild?.look(p)||null};
const figur=p=>{const l=look(p);return l&&window.avatarFull?avatarFull(l.av,l.eq,'','cel_fist'):partAv(p)};
// d: {satz,i (Gewinner),pfeile,finish,stand:[Zahl je Spieler],matt} Der Sieger steht im Stand schon mit der neuen Zahl
function zeig(d){
  const w=G.ps[d.i],zwei=G.ps.length===2,wort=d.satz?'Satz':'Leg',e=document.createElement('div');e.id='legBild';e.setAttribute('role','status');if(d.finish>=100)e.className='gross';
  const zahl=i=>i===d.i?`<span class="lb-z neu"><i>${d.stand[i]-1}</i><b>${d.stand[i]}</b></span>`:`<span class="lb-z"><b>${d.stand[i]}</b></span>`;
  const stand=zwei?`<span class="lb-n${d.i===0?' s':''}">${esc(G.ps[0].name)}</span>${zahl(0)}<span class="lb-d">:</span>${zahl(1)}<span class="lb-n r${d.i===1?' s':''}">${esc(G.ps[1].name)}</span>`
    :G.ps.map((p,i)=>`<span class="lb-p${i===d.i?' s':''}"><span class="lb-n">${esc(p.name)}</span>${zahl(i)}</span>`).join('');
  e.innerHTML=`<div class="lb-band"><div class="lb-in"><div class="lb-f">${figur(w)}</div><div class="lb-t"><span class="lb-w">${wort} für</span><strong>${esc(w.name)}</strong><span class="lb-i">mit ${d.pfeile} Pfeilen</span></div>${d.finish?`<div class="lb-c"><b>${d.finish}</b><span>Finish</span></div>`:''}</div></div>
    <div class="lb-u${zwei?'':' viele'}"><div class="lb-s">${stand}</div><div class="lb-a"><b>${esc(cur().name)}</b> wirft an</div></div>`;
  document.getElementById('legBild')?.remove();document.body.append(e);el=e;
  const n=e.querySelector('strong');if(n.scrollWidth>n.clientWidth+1)n.style.fontSize=Math.max(.5,n.clientWidth/n.scrollWidth)*parseFloat(getComputedStyle(n).fontSize)+'px';
  uhr=setTimeout(weg,DAUER)}
window.LegBild={zeig(d){weg(true);const g=G,leg=G.leg,n=G.log.length+G.turn.length,t0=Date.now(),frei=()=>!document.getElementById('cheer'),gilt=()=>G===g&&view==='game'&&G.over===null&&!G.turn.length;
    if(frei())return zeig(d);warte=setInterval(()=>{if(!gilt()||Date.now()-t0>12000){clearInterval(warte);warte=0}else if(frei()){clearInterval(warte);warte=0;zeig(d)}},150)},weg};
const _upd=updPlay;updPlay=function(){if((el||warte)&&G?.turn.length)weg();return _upd.apply(this,arguments)};
const _undo=undo;undo=function(){weg(true);return _undo.apply(this,arguments)};
const _go=go;go=function(v){if(v!=='game')weg(true);return _go.apply(this,arguments)};
})();
