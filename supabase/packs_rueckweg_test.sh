#!/bin/bash
# Prüft im Nachbau: Packs benutzen, Rückweg, noch einmal einspielen. Nichts darf doppelt kommen. Aufruf: bash supabase/packs_rueckweg_test.sh
set -e
cd "$(dirname "$0")"; T=$(mktemp); trap 'rm -f "$T"' EXIT
{ cat <<'SQL'
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok %', t; end $$;
insert into auth.users(id,aud,role,email) values ('00000000-0000-4000-8000-0000000000e1','authenticated','authenticated','e1@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000e1',false);
select public.create_profile('Probe e1','{}'::jsonb,'4711','sh_black') is not null;
insert into public.ledger(player,amount,reason) values (auth.uid(),20000,'Probe');
insert into public.items(id,type,name,coll,price,rarity,quelle) values ('pr_nur','acc','Nur im Pack','probe',null,1,'pack');
update public.profiles set xp = 5000 where id = auth.uid();
insert into public.pack_geschenke(player,pack,grund) select auth.uid(),'kneipe','Level '||k from unnest(array[5,10,15]) k;
select public.tag_abholen(); select public.pack_oeffnen('kneipe','rueck-0001',true); select public.pack_oeffnen('tour','rueck-0002');
insert into public.leistung values (auth.uid(),'v180',7);
create temp table vorher as select public.balance(auth.uid()) m, (select count(*) from public.inventory where player = auth.uid()) i, (select count(*) from public.ledger) l, public.pack_oeffnen('tour','rueck-0002') z;
SQL
cat packs_zurueck.sql
cat <<'SQL'
select pg_temp.ok(public.balance(auth.uid()) = (select m from vorher) + 3000 and (select reason from public.ledger order by id desc limit 1) like 'Kauf%', 'zwei offene Geschenke ausgezahlt, zählt nicht ins Tageslimit');
select pg_temp.ok((select count(*) from public.inventory where player = auth.uid()) = (select i from vorher) and to_regprocedure('public.pack_oeffnen(text,text,boolean)') is null, 'Schrank bleibt, Packs sind weg');
select pg_temp.ok(not has_table_privilege('authenticated','public.pack_geschenke','select') and not has_table_privilege('anon','public.leistung','select'), 'übrige Tabellen bleiben gesperrt');
do $$ begin begin perform public.buy_item('pr_nur'); raise exception 'FEHLER gekauft'; exception when others then perform pg_temp.ok(sqlerrm = 'Nicht kaufbar', 'Stück nur für Packs bleibt unverkäuflich'); end; end $$;
select pg_temp.ok((public.submit_match(jsonb_build_object('client_id','rueck-spiel','mode','x01','multi',true,'started',0,'players',jsonb_build_array(jsonb_build_object('player',auth.uid(),'name','P','kind','p','won',true,'summary','{"legsw":1}'::jsonb,'visits','[]'::jsonb))))->'players'->0 ? 'verdient') is false, 'Spiele speichern geht wie früher');
create temp table mitte as select public.balance(auth.uid()) m;
SQL
cat migrations/20270101090000_packs.sql
cat <<'SQL'
select pg_temp.ok(public.belohnungen()->'geschenke' = '{}'::jsonb and (select count(*) from public.pack_geschenke) = 3, 'kein Level-Pack doppelt');
select pg_temp.ok((public.tag_abholen()->>'schon')::boolean and public.balance(auth.uid()) = (select m from mitte), 'heutige Belohnung bleibt abgeholt');
select pg_temp.ok(public.pack_oeffnen('tour','rueck-0002')->'stuecke' = (select z->'stuecke' from vorher) and public.balance(auth.uid()) = (select m from mitte), 'alter Kaufschlüssel zahlt nicht noch einmal');
select pg_temp.ok((select stand from public.leistung where reihe = 'v180') = 7, 'Zähler bleiben');
select pg_temp.ok((select quelle from public.items where id = 'pr_nur') = 'pack' and exists(select 1 from public._pack_topf('tour',false) where item = 'pr_nur'), 'Stück nur für Packs ist wieder im Pack');
SQL
cat migrations/*_stuecke.sql packs_zurueck.sql; echo "select 'ALLES OK' as packs_rueckweg;"; } > "$T"
chmod 644 "$T"; bash nachbau.sh "$T" 2>&1 | grep -E "NOTICE:  ok|FEHLER|ERROR|ALLES|ANDERS|GLEICH"
