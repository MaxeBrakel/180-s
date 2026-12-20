// Erzeugt supabase/seed.sql aus js/catalog.js. Aufruf: node tools/seed.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','js','catalog.js'),'utf8');
const C=new Function(src+';return{ITEMS,ACH,QUESTS,COLLS}')();
const q=v=>v==null?'null':typeof v==='number'?String(v):`'${String(v).replace(/'/g,"''")}'`;
let s='-- automatisch erzeugt aus js/catalog.js\n';
s+='insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to) values\n'+C.ITEMS.map(i=>{const w=C.COLLS[i.c]?.win;const data={...i};for(const k of['id','t','n','c','p','r','lv'])delete data[k];
  return `(${q(i.id)},${q(i.t)},${q(i.n)},${q(i.c)},${q(i.p)},${i.r},${i.lv||0},${q(JSON.stringify(data))}::jsonb,${q(w?.[0])},${q(w?.[1])})`}).join(',\n')+
  '\non conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=excluded.price,rarity=excluded.rarity,min_level=excluded.min_level,data=excluded.data,win_from=excluded.win_from,win_to=excluded.win_to;\n';
s+='insert into public.achievements(id,name,descr,metric,threshold,coins,title_item,sort,op) values\n'+C.ACH.map(a=>`(${q(a.id)},${q(a.n)},${q(a.d)},${q(a.metric)},${a.th},${a.c},${q(a.ti)},${a.sort},${q(a.op)})`).join(',\n')+
  '\non conflict (id) do update set name=excluded.name,descr=excluded.descr,metric=excluded.metric,threshold=excluded.threshold,coins=excluded.coins,title_item=excluded.title_item,sort=excluded.sort,op=excluded.op;\n';
s+='insert into public.quest_defs(id,text,metric,goal,coins,kind) values\n'+C.QUESTS.map(x=>`(${q(x.id)},${q(x.t)},${q(x.k)},${x.g},${x.c},${q(x.kind)})`).join(',\n')+
  '\non conflict (id) do update set text=excluded.text,metric=excluded.metric,goal=excluded.goal,coins=excluded.coins,kind=excluded.kind;\n';
fs.writeFileSync(path.join(__dirname,'..','supabase','seed.sql'),s);console.log(s.length,'bytes');
