/* 180's Vergrößert mit zwei Fingern: Dann liegen feste Ebenen (Wiederholung, Jubel, große Zahl, Konfetti, Leg-Balken) zum Teil außerhalb des Bilds.
   Hier rücken sie genau über den Teil, den man gerade sieht, und haben dort ihre normale Größe. Vergrößern bleibt erlaubt.
   Benutzt translate und scale als eigene Eigenschaften: Sie wirken vor dem transform der Ebene, deren eigene Bewegungen laufen also unverändert. */
(()=>{
const v=window.visualViewport;if(!v||!CSS.supports('translate','1px'))return;
const EBENEN='#nah,#cheer,.flash,#fx,#legBild,#sgJ';let war=false;
function lauf(){const an=v.scale>1.01;if(!an&&!war)return;war=an;
  for(const e of document.querySelectorAll(EBENEN)){const s=e.style;if(e.parentElement!==document.body)continue;   // steckt eine Ebene in einer anderen, rückt die äußere sie mit
    if(!an){s.removeProperty('translate');s.removeProperty('scale');s.removeProperty('transform-origin');continue}
    // Ursprung ist die linke obere Ecke der Seite, auch bei Ebenen, die nicht bildfüllend sind
    s.transformOrigin=`${-e.offsetLeft}px ${-e.offsetTop}px`;s.translate=`${v.offsetLeft}px ${v.offsetTop}px`;s.scale=String(1/v.scale)}}
v.addEventListener('resize',lauf);v.addEventListener('scroll',lauf);
new MutationObserver(lauf).observe(document.body,{childList:true});
window.Vergroessert={lauf}})();
