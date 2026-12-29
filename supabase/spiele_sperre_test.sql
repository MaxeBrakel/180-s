-- Prüft spiele_sperre.sql mit zwei Konten. NUR im lokalen Nachbau ausführen, nie am echten Server. Ein Fehler bricht ab.
\set ON_ERROR_STOP on
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
create function pg_temp.verboten(q text, t text) returns void language plpgsql as $$ declare n int; begin
  begin execute q; get diagnostics n = row_count; exception when insufficient_privilege or check_violation then raise notice 'ok   % (abgelehnt)', t; return; end;
  if n > 0 then raise exception 'FEHLER %: % Zeilen', t, n; end if; raise notice 'ok   % (0 Zeilen)', t; end $$;
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-0000000000a1','authenticated','authenticated','a@spieler.invalid'),('00000000-0000-4000-8000-0000000000b2','authenticated','authenticated','b@spieler.invalid');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000b2',false); select public.create_profile('Probe B','{}'::jsonb,'4711','sh_black') is not null;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false); select public.create_profile('Probe A','{}'::jsonb,'4711','sh_black') is not null;
set role authenticated;
select public.submit_match('{"client_id":"probe-training-1","mode":"dfocus","multi":false,"opts":{"n":20},"players":[{"player":"00000000-0000-4000-8000-0000000000a1","name":"Probe A","kind":"p","summary":{"thrown":3},"visits":[{"darts":[{"n":20,"m":2,"src":"tap"},{"n":20,"m":1,"src":"tap"},{"n":5,"m":1,"src":"tap"}]}]}]}'::jsonb) is not null;
select pg_temp.ok((select count(*) from public.match_players)=1 and (select count(*) from public.matches)=1 and (select count(*) from public.throws)=3,'Der Spieler liest seine Übung mit drei Pfeilen');
select pg_temp.ok((public.submit_match('{"client_id":"probe-training-1","mode":"dfocus","players":[{"player":"00000000-0000-4000-8000-0000000000a1","name":"x","kind":"p","visits":[]}]}'::jsonb)->>'dup')='true' and (select count(*) from public.matches)=1,'Zweimal übertragen bleibt eine Übung');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000b2',false);
select pg_temp.ok((select count(*) from public.matches)=0,'Fremdes Konto sieht das Spiel nicht');
select pg_temp.ok((select count(*) from public.match_players)=0,'Fremdes Konto sieht das Ergebnis nicht');
select pg_temp.ok((select count(*) from public.throws)=0,'Fremdes Konto sieht die Pfeile nicht');
select pg_temp.verboten($$update public.match_players set summary='{}'$$,'Fremdes Konto ändert nichts');
select pg_temp.verboten($$delete from public.throws$$,'Fremdes Konto löscht nichts');
do $$ begin begin perform public.submit_match('{"client_id":"probe-fremd-22","mode":"dfocus","players":[{"player":"00000000-0000-4000-8000-0000000000a1","name":"x","kind":"p","visits":[]}]}'::jsonb);
  exception when raise_exception then raise notice 'ok   Fremdes Konto trägt für den Spieler nichts ein (%)', sqlerrm; return; end; raise exception 'FEHLER Fremdes Konto trug etwas ein'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false);
select pg_temp.verboten($$insert into public.match_players(match,idx,name,kind) select id,5,'x','g' from public.matches$$,'Auch der Spieler schreibt nicht direkt, nur über die geprüfte Funktion');
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select pg_temp.verboten('select 1 from public.matches','Ohne Anmeldung ist nichts zu sehen');
reset role;
-- Konto löschen
delete from auth.users where id='00000000-0000-4000-8000-0000000000a1';
select pg_temp.ok((select count(*) from public.matches where client_id='probe-training-1')=0 and (select count(*) from public.throws)=0 and (select count(*) from public.match_players)=0,'Konto gelöscht: Übung und Pfeile sind weg');
-- Rückweg
alter policy "matches lesen" on public.matches using (true); alter policy "match_players lesen" on public.match_players using (true); alter policy "throws lesen" on public.throws using (true);
drop function public._meine_spiele();
select pg_temp.ok((select count(*) from pg_policies where schemaname='public' and tablename in('matches','match_players','throws') and qual='true')=3,'Rückweg stellt die alten Regeln her');
