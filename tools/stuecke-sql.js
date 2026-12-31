// Erzeugt die Serverzeilen der verdienten Stücke aus der Liste VERDIENT in js/stuecke.js: Artikel und die Stufe, zu der sie gehören. Nie von Hand ändern.
// Aufruf: node tools/stuecke-sql.js supabase/migrations/JJJJMMTTHHMMSS_stuecke.sql      schreibt die Datei
//         node tools/stuecke-sql.js --pruefen                                        vergleicht die neueste *_stuecke.sql mit der Liste
// Mit QUELLE=pfad/stuecke.js eine andere Liste. Jede Datei enthält immer alle Stücke. Ist eine schon eingespielt, bekommt der nächste Stand eine neue Datei.
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'..'),M=path.join(W,'supabase/migrations'),L=process.env.QUELLE||path.join(W,'js/stuecke.js');
const ende=t=>{console.error('FEHLER '+t);process.exit(1)};
if(!fs.existsSync(L))ende('Liste fehlt: '+L);
const t=/const VERDIENT=(\[[\s\S]*?\n?\]);/.exec(fs.readFileSync(L,'utf8'));if(!t)ende('VERDIENT nicht gefunden');
const V=new Function('return '+t[1])();
// Reihe und Stufe. Neue Stücke tragen sie besser gleich in der Liste, als Feld stufe:'v140.1'
const ZIEL={hd_v_bronze:'v180.1',hd_v_silber:'v180.2',cel_drei:'v180.3',hd_v_gold:'v180.4',sh_v_koenig:'v180.5',hd_v_lorbeer:'fin100.1',hd_v_silberkranz:'fin100.2',hd_v_goldkranz:'fin100.3',bd_v_finish:'fin100.4',sh_v_finish:'fin150.1',hd_v_fisch:'fin170.1',hd_v_strahlen:'neun.1'};
const q=v=>v==null?'null':typeof v==='number'?String(v):`'${String(v).replace(/'/g,"''")}'`,da=new Set(),zu=new Set();
const Z=V.map(i=>{const s=i.stufe||ZIEL[i.id];if(!s||!/^[a-z0-9]+\.\d+$/.test(s))ende(i.id+': Stufe fehlt, zum Beispiel stufe:\'v140.1\'');if(i.p!=null)ende(i.id+': verdiente Stücke haben keinen Preis');
  if(!/^[a-z0-9_]+$/.test(i.id)||!i.t||!i.n||!(i.r>=0&&i.r<=3))ende((i.id||'?')+': id, t, n oder r stimmt nicht');if(da.has(i.id)||zu.has(s))ende(i.id+' oder Stufe '+s+' doppelt');da.add(i.id);zu.add(s);
  const d={...i};for(const k of['id','t','n','c','p','r','lv','stufe'])delete d[k];const[r,n]=s.split('.');return{i,d,r,n}});
const sql=`-- Automatisch erzeugt aus js/stuecke.js mit tools/stuecke-sql.js, nicht von Hand ändern. Mehrfaches Ausführen schadet nicht. Braucht 20270101090000_packs.sql.
-- Wer eine Stufe schon erreicht hat, bekommt das Stück beim Einspielen. RÜCKWEG  update public.leistungs_stufen set item = null; Verteiltes bleibt im Schrank
insert into public.items(id,type,name,coll,price,rarity,min_level,data,quelle) values
${Z.map(({i,d})=>`(${q(i.id)},${q(i.t)},${q(i.n)},${q(i.c||'ach')},null,${i.r},0,${q(JSON.stringify(d))}::jsonb,'verdient')`).join(',\n')}
on conflict (id) do update set type=excluded.type,name=excluded.name,coll=excluded.coll,price=null,rarity=excluded.rarity,data=excluded.data,quelle=excluded.quelle;
do $$ declare n int; begin
  update public.leistungs_stufen s set item = z.item, stueck = i.name from (values
${Z.map(({i,r,n})=>`    (${q(r)},${n},${q(i.id)})`).join(',\n')}) z(reihe,stufe,item) join public.items i on i.id = z.item where s.reihe = z.reihe and s.stufe = z.stufe;
  get diagnostics n = row_count; if n <> ${Z.length} then raise exception 'Nur % von ${Z.length} Stufen gefunden, nichts geändert', n; end if;
end $$;
`;
const a=process.argv[2];
if(a==='--pruefen'){const f=fs.readdirSync(M).filter(x=>/_stuecke\.sql$/.test(x)).sort().pop();if(!f)ende('keine *_stuecke.sql');if(fs.readFileSync(path.join(M,f),'utf8')!==sql)ende(f+' weicht von der Liste ab, neu erzeugen');console.log(`ok ${f} passt zur Liste, ${Z.length} Stücke`)}
else if(a){fs.writeFileSync(a,sql,{mode:0o644});console.log(`${Z.length} Stücke nach ${a}`)}else process.stdout.write(sql);
