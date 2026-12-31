-- Öffnet Packs aus mehreren Verbindungen zugleich, wie zwei Geräte oder ein Doppeltipp: supabase/nachbau.sh packs_gleichzeitig_test.sql
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok %', t; end $$;
insert into auth.users(id,aud,role,email) values ('00000000-0000-4000-8000-0000000000b1','authenticated','authenticated','b1@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000b1',false);
select public.create_profile('Probe b1','{}'::jsonb,'4711','sh_black') is not null;
insert into public.ledger(player,amount,reason) values ('00000000-0000-4000-8000-0000000000b1',10500-300,'Probe');
\setenv H :HOST
\setenv U '00000000-0000-4000-8000-0000000000b1'
\! ruf(){ psql -h "$H" -U postgres -qAt -c "set request.jwt.claim.sub='$U'" -c "$1" >/dev/null 2>&1; }; for i in 1 2 3 4 5 6 7 8; do ruf "select public.pack_oeffnen('tour','doppelt-0001')" & done; wait
select pg_temp.ok((select count(*) from public.pack_ziehungen) = 1 and public.balance(auth.uid()) = 7000, 'achtmal zugleich, gleicher Schlüssel: einmal bezahlt');
\! ruf(){ psql -h "$H" -U postgres -qAt -c "set request.jwt.claim.sub='$U'" -c "$1" >/dev/null 2>&1; }; for i in 1 2 3 4 5 6 7 8; do ruf "select public.pack_oeffnen('tour','einzeln-000$i')" & ruf "select public.buy_item('fl_zauber')" & done; wait
select pg_temp.ok(public.balance(auth.uid()) >= 0 and (select count(*) from public.pack_ziehungen) in (2,3) and (select sum(amount) from public.ledger where reason like 'Kauf%') = -(10500 - public.balance(auth.uid())), 'acht Packs und acht Käufe zugleich: Konto nie im Minus');
select pg_temp.ok((select count(*) from public.pack_ziehungen z, jsonb_array_elements(z.ergebnis->'stuecke') s where s->>'item' is not null) = (select count(distinct s->>'item') from public.pack_ziehungen z, jsonb_array_elements(z.ergebnis->'stuecke') s), 'kein Stück doppelt');
\! ruf(){ psql -h "$H" -U postgres -qAt -c "set request.jwt.claim.sub='$U'" -c "$1" >/dev/null 2>&1; }; for i in 1 2 3 4 5 6 7 8; do ruf "select public.tag_abholen()" & done; wait
select pg_temp.ok((select count(*) from public.tages_abholung) = 1 and (select count(*) from public.ledger where reason = 'Tägliche Belohnung') = 1, 'achtmal zugleich abgeholt: einmal bekommen');
select public._pack_schenken(auth.uid(),'kneipe','Probe');
\! ruf(){ psql -h "$H" -U postgres -qAt -c "set request.jwt.claim.sub='$U'" -c "$1" >/dev/null 2>&1; }; for i in 1 2 3 4 5 6 7 8; do ruf "select public.pack_oeffnen('kneipe','geschenk-000$i',true)" & done; wait
select pg_temp.ok((select count(*) from public.pack_ziehungen where frei) = 1, 'ein Geschenk, acht Versuche: einmal geöffnet');
select 'ALLES OK' as gleichzeitig;
