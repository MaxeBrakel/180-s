-- Prüft im Nachbau den Coach-Bonus: supabase/nachbau.sh coach_bonus_test.sql
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok %', t; end $$;
create function pg_temp.hol(k text) returns text language sql as $$ select coalesce(r->>'error', case when (r->>'ok')::boolean then 'ok '||(r->>'amount') else 'dup' end) from (select public.claim_bonus(k) r) x $$;
create function pg_temp.spiel(tag int, dauer interval default '20 min', kam int default null) returns void language sql as $$
  with m as (insert into public.matches(client_id,created_by,mode,started_at,ended_at) select 'probe-'||gen_random_uuid(),auth.uid(),'x01',e-dauer,e
    from (select ((public._today()-coalesce(kam,tag))::timestamp + interval '12 hours') at time zone 'Europe/Berlin' e) x returning id)
  insert into public.match_players(match,idx,player,name,kind) select id,0,auth.uid(),'P','p' from m $$;
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-0000000000c1','authenticated','authenticated','c1@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000c1',false);
select public.create_profile('Probe c1','{}'::jsonb,'4711','sh_black') is not null;
do $$ declare h date := public._today(); i int; b int; begin
  perform pg_temp.ok(pg_temp.hol('plan:'||h) = 'erst spielen', 'Plan wartet auf das Spiel');
  perform pg_temp.spiel(0);
  perform pg_temp.ok(pg_temp.hol('plan:'||h) = 'ok 100' and pg_temp.hol('plan:'||h) = 'dup', 'mit Spiel bezahlt, danach schon erledigt');
  perform pg_temp.ok(pg_temp.hol('plan:'||(h-1)) = 'erst spielen', 'jeder Plan braucht ein eigenes Spiel');
  perform pg_temp.spiel(5); perform pg_temp.ok(pg_temp.hol('plan:'||(h-5)) = 'ok 100', 'fünf Tage alter Plan mit Spiel von damals zahlt');
  perform pg_temp.spiel(9, '9 days', 0); perform pg_temp.ok(pg_temp.hol('plan:'||(h-9)) = 'ok 100', 'ohne Netz gespielt, Tage später übertragen: zahlt');
  perform pg_temp.ok(pg_temp.hol('plan:'||(h-15)) = 'abgelaufen' and pg_temp.hol('plan:'||(h+1)) = 'erst spielen', 'zu alt und morgen: nein');
  perform pg_temp.ok(pg_temp.hol('plan:2026-02-31') = 'unbekannt' and pg_temp.hol('plan:x') = 'unbekannt' and pg_temp.hol('badge:x') = 'unbekannt' and pg_temp.hol(null) = 'unbekannt', 'Unsinn: unbekannt');
  perform pg_temp.ok(pg_temp.hol('badge:plan1') = 'ok 150' and pg_temp.hol('badge:plan7') = 'noch nicht erreicht' and pg_temp.hol('badge:plan30') = 'noch nicht erreicht', 'Erfolge nach Zahl der Pläne');
  perform pg_temp.ok(not exists(select 1 from public.inventory where player = auth.uid() and item = 'ti_pro'), 'Titel erst mit dem Erfolg');
  perform pg_temp.ok(pg_temp.hol('badge:fix45') = 'ok 400' and pg_temp.hol('badge:quiz10') = 'ok 250' and pg_temp.hol('badge:quiz10') = 'dup', 'Verbesserung und Quiz');
  for i in 1..19 loop insert into public.ledger(player,amount,reason) values (auth.uid(),100,'Coach-Tagesplan alt-'||i); end loop;
  perform pg_temp.ok(pg_temp.hol('badge:plan7') = 'ok 500' and pg_temp.hol('badge:plan30') = 'ok 2000', 'viele Pläne: Erfolge');
  perform pg_temp.ok(exists(select 1 from public.inventory where player = auth.uid() and item = 'ti_pro'), 'und der Titel');
end $$;
\setenv H :HOST
select pg_temp.spiel(1) from generate_series(1,25);
\! for i in 1 2 3 4 5 6 7 8; do psql -h "$H" -U postgres -qAt -c "set request.jwt.claim.sub='00000000-0000-4000-8000-0000000000c1'" -c "select public.claim_bonus('plan:'||(public._today()-1))" >/dev/null 2>&1 & done; wait
select pg_temp.ok((select count(*) from public.ledger where reason = 'Coach-Tagesplan '||(public._today()-1)) = 1, 'achtmal zugleich: einmal bezahlt');
set role anon;
do $$ begin begin perform public.claim_bonus('badge:plan1'); exception when insufficient_privilege then return; end; raise exception 'FEHLER ohne Konto erlaubt'; end $$;
reset role;
select 'ALLES OK' as coach_bonus_test;
