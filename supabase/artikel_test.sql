-- Prüft im Nachbau die neuen Artikel, Preise und den Rückweg: supabase/nachbau.sh artikel_test.sql   Ob Liste und Datei gleich sind, prüft test/preise.js
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok %', t; end $$;
create function pg_temp.neu() returns text[] language sql as $$ select '{hd_leucht,sx_plusch,ac_koecher,fl_rochen,bd_vinyl,bd_bullauge,bd_kompass,ac_anker,ac_fernrohr,sx_gummi,hd_suedwester,fl_graete,sh_seemann,sh_anker,cel_leinen,bd_baum,bd_bauplan,ac_werkzeug,ac_kreide,sx_arbeit,hd_helm,hd_papier,fl_saege,sh_holz,sh_latz,pa_arbeit,bd_flicken,bd_deckel,bd_retro,ac_decke,ac_tee,sx_karo,hd_wickler,hd_schlaf,sh_schlaf,pa_schlaf,cel_kissen,ac_rekorder,ac_nieten,sx_roll,sx_plateau,hd_platte,fl_gabel,sh_noten,pa_schlag,cel_platten,cel_hammer,cel_kufen,cel_bienen,cel_limbo,bd_eisblume,bd_lebkuchen,ac_kugel,ac_faust,sx_fell,sx_schlitt,hd_geweih,hd_schnee,fl_zucker,fl_kristall,sh_rentier,bd_regen,sx_clown,hd_spitz,fl_herz,sh_frack}'::text[] $$;
-- Ohne Zeitraum, damit die Probe an jedem Tag läuft
update public.items set win_from = null, win_to = null where id = any(pg_temp.neu());
insert into auth.users(id,aud,role,email) values ('00000000-0000-4000-8000-0000000000f1','authenticated','authenticated','f1@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000f1',false);
select public.create_profile('Probe f1','{}'::jsonb,'4711','sh_black') is not null;
insert into public.ledger(player,amount,reason) values (auth.uid(),1000000,'Probe'); update public.profiles set xp = 1000000 where id = auth.uid();
select pg_temp.ok((select count(*) filter (where quelle='shop' and price>0) = 43 and count(*) filter (where quelle='pack' and price is null) = 23 and count(*) = 66 from public.items where id = any(pg_temp.neu())), '66 neue Artikel: 43 im Shop, 23 nur in Packs');
select pg_temp.ok((select count(*) = 8 and bool_and(price is null) from public.items where quelle='ruht'), 'acht Artikel ohne Bild in der App ruhen');
select pg_temp.ok(not exists(select 1 from public.packs p cross join lateral public._pack_topf(p.id,false) t join public.items i on i.id=t.item where i.quelle not in ('shop','pack') or i.type='frame'), 'nichts Ruhendes in einem Pack');
select pg_temp.ok((select count(*) from public._pack_topf('kneipe',false) t join public.items i on i.id=t.item where i.id = any(pg_temp.neu())) = 66, 'alle neuen liegen im Pack');
-- Preisordnung: keine Seltenheit ist billiger als die darunter
select pg_temp.ok((select bool_and(coalesce(vor,0) < von) from (select min(price) von, lag(max(price)) over (order by rarity) vor from public.items where price > 0 group by rarity) x), 'jede Seltenheit kostet mehr als die darunter');
do $$ declare r record; n int := 0; b int; begin
  for r in select * from public.items where id = any(pg_temp.neu()) order by id loop b := public.balance(auth.uid());
    begin perform public.buy_item(r.id); assert r.quelle = 'shop' and public.balance(auth.uid()) = b - r.price, r.id; n := n + 1; perform public.set_loadout(jsonb_build_object(r.type,r.id)); exception when raise_exception then assert r.quelle = 'pack' and sqlerrm = 'Nicht kaufbar', r.id||' '||sqlerrm; end; end loop;
  perform pg_temp.ok(n = 43, '43 zum Listenpreis gekauft und angelegt, 23 Pack-Stücke abgelehnt');
  begin perform public.buy_item('fr_gold'); assert false; exception when raise_exception then perform pg_temp.ok(sqlerrm = 'Nicht kaufbar', 'Ruhendes ist nicht zu kaufen'); end; end $$;
insert into public.inventory(player,item) values (auth.uid(),'hd_platte'),(auth.uid(),'fr_gold');
delete from public.inventory where item = 'bd_kompass'; update public.profiles set loadout = loadout||'{"board":"bd_classic"}' where id = auth.uid();
create temp table vorher as select (select count(*) from public.inventory where player = auth.uid()) i, public.balance(auth.uid()) m;
create temp table stand as select id, price, quelle from public.items;
\i artikel_zurueck.sql
\i artikel_zurueck.sql
select pg_temp.ok((select count(*) from public.inventory where player = auth.uid()) = (select i from vorher) and public.balance(auth.uid()) = (select m from vorher), 'Rückweg: Schrank und Münzen bleiben');
select pg_temp.ok(not exists(select 1 from public.items where id in ('bd_kompass','fl_saege')) and (select quelle from public.items where id='hd_platte') = 'ruht', 'Rückweg: was niemand hat, ist weg, der Rest ruht');
select pg_temp.ok((select price from public.items where id='hd_crown') = 25000 and (select price from public.items where id='cel_konfetti') = 3500 and (select price from public.items where id='fr_gold') = 20000 and (select count(*) from public.items where price>0) = 95, 'Rückweg: alle alten Preise');
create temp table alt as select id, price from public.items where price > 0;
\i migrations/20270101095000_artikel.sql
\i migrations/20270101095000_artikel.sql
select pg_temp.ok(not exists(select 1 from stand full join public.items i using (id) where (stand.price,stand.quelle) is distinct from (i.price,i.quelle)), 'erneut eingespielt: gleicher Stand');
select pg_temp.ok(not exists(select 1 from alt join public.items i using (id) where i.price > alt.price*1.2), 'kein alter Artikel wird mehr als 20 Prozent teurer');
select 'ALLES OK' as artikel;
