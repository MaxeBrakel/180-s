/* 180's – Look: 3D-Figur überall, Garderobe mit neuen Kategorien, freier Charakter-Editor. */
(function(){
/* ---------- Neue Gegenstände ---------- */
const NEW=[
  // Hosen
  {id:'pa_dark',t:'pants',n:'Anthrazit',c:'basis',p:0,r:0,c1:'#2f3a4c'},{id:'pa_black',t:'pants',n:'Schwarz',c:'basis',p:0,r:0,c1:'#1b1d22'},
  {id:'pa_jeans',t:'pants',n:'Jeans',c:'basis',p:400,r:0,c1:'#2d4a7a'},{id:'pa_khaki',t:'pants',n:'Chino',c:'basis',p:600,r:0,c1:'#a88a5a'},
  {id:'pa_white',t:'pants',n:'Weiß',c:'basis',p:900,r:0,c1:'#e9e6df'},{id:'pa_red',t:'pants',n:'Bühnenrot',c:'premier',p:1500,r:1,c1:'#b3122e'},
  {id:'pa_green',t:'pants',n:'Tannengrün',c:'gala',p:1200,r:1,c1:'#0f5132'},{id:'pa_gold',t:'pants',n:'Goldlamé',c:'masters',p:7500,r:2,c1:'#c9a23a'},
  // Schuhe
  {id:'sx_white',t:'shoes',n:'Weiße Sneaker',c:'basis',p:0,r:0,c1:'#f2f2f2',c2:'#1b1e24'},{id:'sx_black',t:'shoes',n:'Schwarze Sneaker',c:'basis',p:0,r:0,c1:'#1b1d22',c2:'#e9e9e9'},
  {id:'sx_red',t:'shoes',n:'Rote Kicks',c:'basis',p:500,r:0,c1:'#e0312f',c2:'#ffffff'},{id:'sx_neon',t:'shoes',n:'Neon-Runner',c:'premier',p:1200,r:1,c1:'#2fe08b',c2:'#111111'},
  {id:'sx_gala',t:'shoes',n:'Gala-Treter',c:'gala',p:1600,r:1,c1:'#b3122e',c2:'#ffffff'},{id:'sx_garde',t:'shoes',n:'Gardestiefel',c:'karneval',p:1600,r:1,c1:'#1b1b22',c2:'#f2b632'},{id:'sx_gold',t:'shoes',n:'Goldene Treter',c:'masters',p:7000,r:2,c1:'#e7b83c',c2:'#3a2a08'},
  // Kopf
  {id:'hd_band',t:'head',n:'Stirnband',c:'basis',p:300,r:0,k:'band',c1:'#e0312f'},{id:'hd_cap_black',t:'head',n:'Cap Schwarz',c:'basis',p:450,r:0,k:'cap',c1:'#1b1d22',c2:'#e0312f'},
  {id:'hd_cap_green',t:'head',n:'Cap Oche-Grün',c:'basis',p:450,r:0,k:'cap',c1:'#138a52',c2:'#0b3d22'},{id:'hd_beanie',t:'head',n:'Wollmütze',c:'nordic',p:700,r:0,k:'beanie',c1:'#d3262f',c2:'#efe7d4'},
  {id:'hd_phones',t:'head',n:'Kopfhörer',c:'premier',p:2500,r:1,k:'phones',c1:'#22262e'},{id:'hd_santa',t:'head',n:'Weihnachtsmütze',c:'gala',p:1500,r:1,k:'santa',c1:'#c41a32'},
  {id:'hd_narr',t:'head',n:'Narrenkappe',c:'karneval',p:3500,r:1,k:'narr',c1:'#d3262f',c2:'#6b35b8'},{id:'hd_wig',t:'head',n:'Bunte Perücke',c:'karneval',p:1800,r:1,k:'wig',c1:'#ff4fa0'},
  {id:'hd_zauber',t:'head',n:'Zauberhut',c:'zauber',p:3500,r:1,k:'zauber',c1:'#2b2350',c2:'#c8743a'},{id:'hd_kauz',t:'head',n:'Käuzchen',c:'zauber',p:5500,r:2,k:'kauz',c1:'#8a5f3c',c2:'#f0dfbd'},
  {id:'hd_crown',t:'head',n:'Krone',c:'masters',p:22000,r:3,lv:15,k:'crown',c1:'#f5b93d'},
  // Extras
  {id:'ac_wrist',t:'acc',n:'Schweißbänder',c:'basis',p:300,r:0,k:'wrist',c1:'#ffffff'},{id:'ac_chain',t:'acc',n:'Goldkette',c:'premier',p:3500,r:1,k:'chain',c1:'#f5b93d'},
  {id:'ac_nase',t:'acc',n:'Rote Nase',c:'karneval',p:400,r:0,k:'nase',c1:'#e01b2b'},{id:'ac_slang',t:'acc',n:'Luftschlangen',c:'karneval',p:1200,r:1,k:'slang',c1:'#ffd23c'},
  {id:'ac_stab',t:'acc',n:'Zauberstab',c:'zauber',p:2800,r:1,k:'stab',c1:'#6b3f22',c2:'#ffc65a'},
  {id:'ac_medal',t:'acc',n:'Siegermedaille',c:'masters',p:10000,r:2,k:'medal',c1:'#f5b93d'}];
for(const i of NEW)if(!item(i.id))ITEMS.push(i);
const FREE=['pa_dark','pa_black','sx_white','sx_black'],OPT=['head','acc','title'];
const fix=p=>{if(!p)return p;p.own=p.own||[];for(const f of FREE)if(!p.own.includes(f))p.own.push(f);p.eq=p.eq||{};if(!p.eq.pants)p.eq.pants='pa_dark';if(!p.eq.shoes)p.eq.shoes='sx_white';return p};
P.forEach(fix);saveP();
const _np=newProfile;newProfile=function(){return fix(_np.apply(this,arguments))};
window.CATS=[['shirt','Shirts'],['pants','Hosen'],['shoes','Schuhe'],['head','Kopf'],['acc','Extras'],['flight','Flights'],['board','Boards'],['title','Titel'],['cel','Jubel']];

/* ---------- 3D statt SVG ---------- */
const _svg=avatarSvg;
avatarSvg=function(av,eq,cls=''){return(window.A3D&&A3D.img(av,eq,'bust',cls))||_svg(av,eq,cls)};
window.avatarFull=(av,eq,cls='',pose)=>(window.A3D&&A3D.img(av,eq,'full',cls,pose))||_svg(av,eq,cls);
const _prev=itemPreview;
itemPreview=function(it,p){
  if(['shirt','pants','shoes','head','acc'].includes(it.t))return avatarFull(it.t==='shirt'||it.t==='pants'?Trikot.ohne(p?.av,['tr']):p?.av,{...p?.eq,[it.t]:it.id},'',it.pat==='umhang'||it.hinten?'hinten':undefined);
  return _prev(it,p)};

/* Shop-Reiter: alle Kategorien */
const _vShop=vShop;
vShop=function(){let h=_vShop();const seg=h.match(/<div class="seg">[\s\S]*?<\/div>/);
  if(seg)h=h.replace(seg[0],`<div class="seg">${CATS.map(([v,n])=>`<button data-act="shopcat" data-v="${v}" aria-pressed="${shopCat===v}">${n}</button>`).join('')}</div>`);return h};
/* An-/Ablegen: Kopf, Extras und Titel lassen sich ablegen */
ACT.equip=el=>{const i=item(el.dataset.id),p=me();if(!i||!p.own.includes(i.id))return;p.eq[i.t]=OPT.includes(i.t)&&p.eq[i.t]===i.id?null:i.id;saveP();closeModal();go(view)};
const _modal=itemModal;
itemModal=function(id){_modal(id);const i=item(id),p=me();
  const b=document.querySelector('#modal [data-act=equip]');if(b&&OPT.includes(i.t)&&p.eq[i.t]===id){b.disabled=false;b.textContent='Ablegen'}
  if(window.A3D&&['shirt','pants','shoes','head','acc','cel'].includes(i.t)){const pv=document.querySelector('#modal .pv');if(pv){pv.innerHTML='<canvas class="c3" style="width:100%;height:100%;display:block"></canvas>';
    const m=A3D.mount(pv.firstChild,{av:i.t==='shirt'||i.t==='pants'?Trikot.ohne(p.av,['tr']):p.av,eq:i.t==='cel'?p.eq:{...p.eq,[i.t]:id},anim:i.t==='cel'?id:'idle',rot:i.pat==='umhang'||i.hinten?A3D_H?.RUECK||0:0,orbit:true,mode:'full',...(i.t==='cel'&&A3D_H?.rund?{buehne:JubelFarbe(id),eng:true,mode:'jubel'}:{})});if(i.t==='cel')window.celSchau=m;pv.insertAdjacentHTML('beforeend','<span class="hint3d" style="position:absolute;z-index:2;color:#fff">Zum Drehen wischen</span>')}}};

/* Garderobe im Profil: alle Kategorien */
const _vProfile=vProfile;
vProfile=function(){let h=_vProfile();if(profTab!=='ward')return h;const p=me();
  const a=h.indexOf('<section class="col" style="gap:8px"><h3>'),b=h.lastIndexOf('</div>');if(a<0)return h;
  const body=CATS.filter(([t])=>t!=='board').map(([t,n])=>{const l=ITEMS.filter(i=>i.t===t&&p.own.includes(i.id));return l.length?`<section class="col" style="gap:8px"><h3>${n}</h3><div class="shop">${l.map(i=>itemCard(i,p,'')).join('')}</div></section>`:''}).join('');
  return h.slice(0,a)+body+'</div>'};

/* ---------- Freier Editor ---------- */
const SKINS=['#fbe3d0','#f6d5bc','#efc19e','#e2a97f','#d39a70','#c08356','#a86b43','#8d5634','#744328','#5c341f','#45271a','#2f1b12'];
const HCOL=['#0f0d0c','#2a1f18','#4a2f1d','#6b4428','#8a5a2b','#b07a3c','#c99a4b','#e8d6a0','#f4ecd8','#9aa0a6','#d9d9d9','#b33a2a','#e0312f','#ff7ab8','#7a4dff','#2a5bd7','#2fe08b','#ffd23c'];
const ECOL=['#3a2a1e','#6b4a2a','#2f6b3a','#3a7bd5','#5f8fa8','#7a7f87','#1e1e1e','#9b5de5'];
const HAIR2=[['kurz','Kurz'],['buzz','Raspel'],['seite','Scheitel'],['locken','Locken'],['afro','Afro'],['spikes','Spikes'],['lang','Lang'],['maehne','Mähne'],['zopf','Zopf'],['dutt','Dutt'],['bob','Bob'],['cap','Kappe'],['glatze','Glatze']];
const GEN=[['m','Mann'],['f','Frau']];
const BEARD2=[['ohne','Ohne'],['stoppel','Stoppeln'],['schnauz','Schnauzer'],['kinn','Kinnbart'],['voll','Vollbart']];
const GLS=[['ohne','Ohne'],['brille','Brille'],['sonne','Sonnenbrille']];
let edTab='body',edLive=null;
const norm=av=>{av={...av};if(typeof av.skin==='number')av.skin=SKINS[[1,2,4,6,8,10][av.skin]??1];if(typeof av.hc==='number')av.hc=['#1d1a17','#4a2f1d','#8a5a2b','#c99a4b','#e8d6a0','#b33a2a','#9aa0a6','#ececec','#3b6cff','#2fe08b'][av.hc]??'#1d1a17';
  if(av.eyes&&!av.glasses)av.glasses=av.eyes;delete av.eyes;av.ec=av.ec||'#3a2a1e';av.w=av.w??.5;av.h=av.h??.5;av.eye=av.eye??.5;av.jaw=av.jaw??.5;av.g=av.g||'m';return av};window.avNorm=norm;
const eqOf=()=>{const p=EDIT.id?prof(EDIT.id):null;return p?{...p.eq}:{shirt:EDIT.shirt||'sh_black',pants:EDIT.pants||'pa_dark',shoes:'sx_white'}};
const sw=(k,cols)=>`<div class="swatches">${cols.map(c=>`<button style="background:${c}" data-act="ed" data-k="${k}" data-v="${c}" aria-pressed="${(EDIT.av[k]||'').toLowerCase()===c}" aria-label="Farbe"></button>`).join('')}<label class="swpick" aria-label="Eigene Farbe"><input type="color" data-ed="${k}" value="${esc(EDIT.av[k]||'#888888')}"></label></div>`;
const op=(k,l)=>`<div class="opts${l.length<=4?' segmented':''}">${l.map(([v,n])=>`<button data-act="ed" data-k="${k}" data-v="${v}" aria-pressed="${EDIT.av[k]===v}">${n}</button>`).join('')}</div>`;
const sl=(k,a,b)=>`<div class="sl"><span class="soft">${a}</span><input type="range" min="0" max="100" value="${Math.round((EDIT.av[k]??.5)*100)}" data-ed="${k}"><span class="soft">${b}</span></div>`;
function controls(isNew){
  const f=(l,c)=>`<div class="ed-f"><span class="ed-l">${l}</span>${c}</div>`;
  const tabs=[['body','Körper'],['face','Gesicht'],['hair','Haare']].concat(isNew?[['fit','Outfit']]:[]);
  let body='';
  if(edTab==='body')body=f('Typ',op('g',GEN))+f('Hautton',sw('skin',SKINS))+f('Statur',sl('w','schlank','kräftig'))+f('Größe',sl('h','klein','groß'));
  if(edTab==='face')body=f('Augenfarbe',sw('ec',ECOL))+f('Augen',sl('eye','klein','groß'))+f('Gesicht',sl('jaw','schmal','breit'))+f('Bart',op('beard',BEARD2))+f('Brille',op('glasses',GLS));
  if(edTab==='hair')body=f('Frisur',op('hair',HAIR2))+f('Haarfarbe',sw('hc',HCOL));
  if(edTab==='fit')body=f('Start-Shirt',`<div class="opts segmented">${['sh_black','sh_white','sh_red'].map(id=>`<button data-act="edfit" data-k="shirt" data-v="${id}" aria-pressed="${EDIT.shirt===id}">${item(id).n}</button>`).join('')}</div>`)+f('Hose',`<div class="opts segmented">${['pa_dark','pa_black'].map(id=>`<button data-act="edfit" data-k="pants" data-v="${id}" aria-pressed="${(EDIT.pants||'pa_dark')===id}">${item(id).n}</button>`).join('')}</div>`)+'<p class="soft ed-note">Mehr Outfits, Schuhe, Mützen und Jubel gibt es im Shop.</p>';
  return`<div class="seg ed-tabs">${tabs.map(([v,n])=>`<button data-act="edtab" data-v="${v}" aria-pressed="${edTab===v}">${n}</button>`).join('')}</div><div class="ed-body">${body}</div>`;
}
editorHtml=function(isNew){EDIT.av=norm(EDIT.av);
  return`<div class="editor"><div class="stage3d">${window.A3D?'<canvas id="edCv"></canvas><span class="hint3d">Zum Drehen wischen</span>':_svg(EDIT.av,{shirt:EDIT.shirt})}</div>
  <div class="col" style="gap:14px"><input id="eName" value="${esc(EDIT.name)}" maxlength="16" placeholder="Dein Spielername" autocomplete="off" aria-label="Spielername">
  <div id="edCtl">${controls(isNew)}</div><p id="eMsg" class="hot" role="status"></p>
  <button class="btn-acc${view==='onboard'?'':' mo-fuss'}" data-act="esave">${view==='onboard'?'Los geht’s':isNew?'Spieler erstellen':'Speichern'}</button></div></div>`};
function mountEd(){const c=document.getElementById('edCv');if(c&&window.A3D&&!c.dataset.on){c.dataset.on=1;edLive=A3D.mount(c,{av:EDIT.av,eq:eqOf(),anim:'idle',orbit:true,mode:'full'})}}
const _ref=refreshEditor;
refreshEditor=function(){edTab='body';_ref();requestAnimationFrame(mountEd)};
function redraw(){const n=$('eName')?.value;if(n!=null)EDIT.name=n;const c=document.getElementById('edCtl');if(c)c.innerHTML=controls(!EDIT.id);edLive?.update(EDIT.av,eqOf())}
ACT.ed=el=>{const k=el.dataset.k,v=el.dataset.v;EDIT.av[k]=v;redraw();if(k==='hair'&&edLive&&!window.A3D_H?.rund)edLive.play('cel_nod'),setTimeout(()=>edLive?.play('idle'),900)};
ACT.edtab=el=>{edTab=el.dataset.v;redraw()};
ACT.edfit=el=>{EDIT[el.dataset.k]=el.dataset.v;redraw()};
document.addEventListener('input',e=>{const k=e.target.dataset?.ed;if(!k||!EDIT)return;EDIT.av[k]=e.target.type==='range'?e.target.value/100:e.target.value;edLive?.update(EDIT.av,eqOf());if(e.target.type==='color')e.target.closest('.swatches')?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'))});
const _save=saveEditor;
saveEditor=function(){const pants=EDIT?.pants,isNew=EDIT&&!EDIT.id;_save.apply(this,arguments);if(isNew&&pants){const p=me();if(p){p.eq.pants=pants;saveP()}}};
/* Startseite beim ersten Mal: Editor live */
const _go=go;go=function(v,a){_go(v,a);if(view==='onboard')requestAnimationFrame(mountEd)};
if(view==='onboard')go('onboard');
else if(!['game','camera'].includes(view))go(view);else drawTop();
/* Echte Figuren nachgeladen: Bilder neu zeichnen, ohne offene Fenster oder Spiele zu stören */
let rdT=0;window.addEventListener('a3d-ready',()=>{clearTimeout(rdT);rdT=setTimeout(()=>{try{if(!$('modal').hidden||['game','camera','onboard'].includes(view)||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){drawTop();return}go(view)}catch(e){}},120)});
try{window.A3D_H&&A3D_H.preload(me()?.av)}catch(e){}
})();
