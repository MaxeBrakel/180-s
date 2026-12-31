// Erzeugt die Serverzeilen aus den Listen der App (tools/liste.js): alle Preise und die neuen Artikel aus js/welle1.js und den folgenden Wellen. Nie von Hand ändern.
// Aufruf: node tools/artikel-sql.js supabase/migrations/JJJJMMTTHHMMSS_artikel.sql      schreibt die Datei
//         node tools/artikel-sql.js --pruefen                                         vergleicht die neueste *_artikel.sql mit den Listen
// Jede Datei enthält immer alles. Ist eine schon eingespielt, bekommt der nächste Stand eine neue Datei.
const fs=require('fs'),path=require('path'),M=path.join(__dirname,'../supabase/migrations'),{ALT,WELLE,VERDIENT,COLLS}=require('./liste.js')();
const ende=t=>{console.error('FEHLER '+t);process.exit(1)},q=v=>v==null?'null':typeof v==='number'?String(v):`'${String(v).replace(/'/g,"''")}'`,da=new Set([...ALT,...VERDIENT].map(i=>i.id)),mt=w=>w&&w.map(n=>String(n).padStart(2,'0')).join('-');
const Z=WELLE.map(i=>{const pack=i.wo==='P',w=COLLS[i.c]?.win;
  if(!/^[a-z0-9_]+$/.test(i.id||'')||!i.t||!i.n||!(i.r>=0&&i.r<=3))ende((i.id||'?')+': id, t, n oder r stimmt nicht');if(da.has(i.id))ende(i.id+' doppelt');da.add(i.id);
  if(!COLLS[i.c])ende(i.id+': Kollektion '+i.c+' fehlt in COLLS');if(!pack&&i.wo!=='S')ende(i.id+": wo muss 'P' oder 'S' sein");
  if(pack?i.p!=null:!(Number.isInteger(i.p)&&i.p>0))ende(i.id+(pack?': nur im Pack, also ohne Preis':': Preis fehlt'));
  const d={...i};for(const k of['id','t','n','c','p','r','lv','wo','farbe'])delete d[k];
  return`(${q(i.id)},${q(i.t)},${q(i.n)},${q(i.c)},${q(i.p)},${i.r},${i.lv||0},${q(JSON.stringify(d))}::jsonb,${q(mt(w?.[0]))},${q(mt(w?.[1]))},${pack?"'pack'":"'shop'"})`});
const P=ALT.filter(i=>i.p>0);
const sql=`-- Automatisch erzeugt aus den Listen der App mit tools/artikel-sql.js, nicht von Hand ändern. Mehrfaches Ausführen schadet nicht. Braucht 20270101090000_packs.sql.
-- VOR der App einspielen, die diese Artikel zeigt. RÜCKWEG  supabase/artikel_zurueck.sql
insert into public.items(id,type,name,coll,price,rarity,min_level,data,win_from,win_to,quelle) values
${Z.join(',\n')}
on conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=excluded.price,rarity=excluded.rarity,min_level=excluded.min_level,data=excluded.data,win_from=excluded.win_from,win_to=excluded.win_to,quelle=excluded.quelle;
do $$ declare n int; preise jsonb := '{${P.map(i=>`"${i.id}":${i.p}`).join(', ')}}'; neu text[] := '{${WELLE.map(i=>i.id).join(',')}}'; begin
  select count(*) into n from public.items i where preise ? i.id and i.quelle in ('shop','ruht'); if n <> ${P.length} then raise exception 'Nur % von ${P.length} Artikeln gefunden, nichts geändert', n; end if;
  update public.items i set price = (preise->>i.id)::int, quelle = 'shop' where preise ? i.id and (i.price, i.quelle) is distinct from ((preise->>i.id)::int, 'shop');
  -- Was die App nicht zeichnen kann, darf niemand kaufen oder ziehen
  update public.items i set price = null, quelle = 'ruht' where i.quelle in ('shop','pack') and i.price is distinct from 0 and not preise ? i.id and i.id <> all(neu);
end $$;
`;
const a=process.argv[2];
if(a==='--pruefen'){const f=fs.readdirSync(M).filter(x=>/_artikel\.sql$/.test(x)).sort().pop();if(!f)ende('keine *_artikel.sql');if(fs.readFileSync(path.join(M,f),'utf8')!==sql)ende(f+' weicht von den Listen ab, neu erzeugen');console.log(`ok ${f} passt zu den Listen, ${Z.length} neue Artikel und ${P.length} Preise`)}
else if(a){fs.writeFileSync(a,sql,{mode:0o644});console.log(`${Z.length} neue Artikel und ${P.length} Preise nach ${a}`)}else process.stdout.write(sql);
