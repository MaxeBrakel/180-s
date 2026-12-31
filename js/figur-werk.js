/* 180's: Zeichenhelfer. Zeichnet die Standbilder der Figuren in einem eigenen Rechenfaden, damit die App dabei bedienbar bleibt.
   Benutzt dieselben Dateien wie die App, das Bild ist also dasselbe. Auftraggeber ist js/avatar3d.js. Kann das Gerät das nicht, sagt er „nein“
   und die App zeichnet wie früher selbst. */
self.window=self;self.devicePixelRatio=1;self.FIGUR='rund';self.A3D_HELFER=true;
const dinge=new Map();self.item=id=>dinge.get(id);
self.document={hidden:false,fonts:self.fonts,createElement:()=>new OffscreenCanvas(1,1),createElementNS:()=>new OffscreenCanvas(1,1),querySelector:()=>null,querySelectorAll:()=>[]};
let schrift=null;
const antwort=m=>self.postMessage(m);
try{
  const p=new OffscreenCanvas(1,1).getContext('webgl2');if(!p||!self.fonts)throw new Error('kein WebGL im Helfer');p.getExtension('WEBGL_lose_context')?.loseContext();
  // Schriften für Name und Nummer auf dem Trikot, gleiche Angaben wie in css/fonts.css
  const F=(n,d,w,g)=>{const f=new FontFace(n,`url(../css/fonts/${d}.woff2)`,{weight:w});if(g){if(!('sizeAdjust'in f))throw new Error('Schriftmaß fehlt');f.sizeAdjust=g}self.fonts.add(f)};
  F('Sofia Sans Extra Condensed','SofiaSansExtraCondensed-var','100 1000');F('Anton 180','Anton','100 1000','82%');F('Figtree 180','Figtree-600','501 1000','98%');
  schrift=Promise.all(['Sofia Sans Extra Condensed','Anton 180','Figtree 180'].map(n=>self.fonts.load(`900 60px "${n}"`,'AZ180')));schrift.catch(()=>{});
  const v=self.location.search;importScripts('../vendor/three.min.js','trikot.js'+v,'avatar3d.js'+v,'rund.js'+v,'zahlen.js'+v,'jubel.js'+v,'zauber.js'+v,'stuecke.js'+v,'welle1.js'+v,'welle2.js'+v);
  if(!self.A3D||!self.A3D_H?.rund)throw new Error('Figur fehlt');
  self.onmessage=async e=>{const{key,av,eq,mode,pose,gr,d}=e.data;try{
    await schrift;for(const i of d)dinge.set(i.id,i);
    const c=A3D.malen(av,eq,mode,pose,gr);if(!c)throw new Error('kein Bild');
    const url=await new Promise(async(ja,nein)=>{const r=new FileReader();r.onload=()=>ja(r.result);r.onerror=nein;try{r.readAsDataURL(await c.convertToBlob({type:'image/png'}))}catch(x){nein(x)}});
    antwort({key,url})}catch(x){antwort({key,fehler:String(x&&x.message||x).slice(0,140)})}};
  antwort({bereit:true});
}catch(x){antwort({nein:String(x&&x.message||x).slice(0,140)})}
