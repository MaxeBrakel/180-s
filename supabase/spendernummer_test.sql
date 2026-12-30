-- Prüft spendernummer.sql und den Rückweg mit zwei Konten. NUR im lokalen Nachbau, nie am echten Server. Ein Fehler bricht ab.
\set ON_ERROR_STOP on
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
-- Der Nachbau enthält spendernummer.sql schon. Also erst zurück, dann prüfen, einspielen, prüfen und wieder zurück
-- Rückweg zu spendernummer.sql: die Funktionen wie vorher. Vergebene Nummern und Bilder bleiben, wie sie sind.
-- Das Kürzel „wer“ wird danach wieder aus der Nummer gerechnet, wechselt also einmal je Spender.
begin;
create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>380000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>300000000 then return 'voll'; end if;
  if h+g>150000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  return 'ok';
end $$;

create or replace function public.sammel_stand(p_token uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('n',count(*),'b',coalesce(sum(groesse),0)) from public.sammel where token=(select token from public.sammel_teil where token=p_token and player=auth.uid()) $$;

create or replace function public.sammel_weg(p_token uuid) returns int language plpgsql security definer set search_path to '' as $$
declare n int; begin
  if not exists(select 1 from public.sammel_teil where token=p_token and player=auth.uid()) then raise exception 'nicht deine Bilder'; end if;
  delete from public.sammel where token=p_token; get diagnostics n=row_count; return n; end $$;

create or replace function public.sammel_hole(p_key text,p_ab bigint default 0,p_n int default 20) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if p_key is null or not exists(select 1 from public.sammel_schluessel where bis>now() and hash=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then raise exception 'kein Zugriff'; end if;
  return (select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) from (select id,left(encode(sha256(convert_to(token::text,'UTF8')),'hex'),8) wer,key,t,d from public.sammel where id>p_ab order by id limit least(p_n,50)) x);
end $$;
drop function public.sammel_neu(uuid);
alter table public.sammel drop constraint sammel_token_fkey, add constraint sammel_token_fkey foreign key(token) references public.sammel_teil(token) on delete cascade;
alter table public.sammel_teil drop column vor, drop column neu, drop column wer;
commit;
create temp table vor as -- Kurzer Abdruck der Datenbank: gleiche Zeilen heißt gleicher Aufbau. Liest nur, enthält keine Spielerdaten.
with r(rolle) as (values ('anon'),('authenticated')), z(art,name,wert) as (
  select 'funktion', p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', md5(regexp_replace(prosrc,'\s+','','g'))||prosecdef||coalesce(proconfig::text,'') from pg_proc p where pronamespace='public'::regnamespace
  union all select 'recht funktion', r.rolle||' '||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', has_function_privilege(r.rolle,p.oid,'execute')::text from pg_proc p, r where pronamespace='public'::regnamespace
  union all select 'recht tabelle', r.rolle||' '||c.relname||' '||v, has_any_column_privilege(r.rolle,c.oid,v)::text from pg_class c, r, unnest(array['select','insert','update']) v where relnamespace='public'::regnamespace and relkind='r'
  union all select 'spalte', table_name||'.'||column_name, data_type||is_nullable||coalesce(column_default,'') from information_schema.columns where table_schema='public'
  union all select 'schutz', relname, relrowsecurity::text from pg_class where relnamespace='public'::regnamespace and relkind='r'
  union all select 'regel', tablename||'.'||policyname, cmd||roles::text||coalesce(qual,'')||coalesce(with_check,'') from pg_policies where schemaname='public'
  union all select 'index', indexname, indexdef from pg_indexes where schemaname='public'
  union all select 'bedingung', conrelid::regclass||'.'||conname, pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace and contype<>'n'
  union all select 'ausloeser', tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relnamespace='public'::regnamespace)
  union all select 'katalog artikel', id, md5(jsonb_strip_nulls(to_jsonb(i))::text) from public.items i
  union all select 'katalog erfolge', id, md5(jsonb_strip_nulls(to_jsonb(a))::text) from public.achievements a
  union all select 'katalog aufgaben', id, md5(jsonb_strip_nulls(to_jsonb(q))::text) from public.quest_defs q)
select art, count(*) as anzahl, md5(string_agg(name||'='||wert, '|' order by name collate "C")) as abdruck from z group by art order by art collate "C";
create temp table n(name text primary key,v uuid,w text);grant all on n to anon,authenticated;
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-0000000000a1','authenticated','authenticated','a@spieler.invalid'),('00000000-0000-4000-8000-0000000000b2','authenticated','authenticated','b@spieler.invalid');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false) \g /dev/null
insert into n values('A',public.sammel_an(true));
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000b2',false) \g /dev/null
insert into n values('B',public.sammel_an(true));
reset role;set role anon;select set_config('request.jwt.claim.sub','',false) \g /dev/null
select pg_temp.ok(public.sammel_ein((select v from n where name='A'),'bild-1','{"x":1}')='ok' and public.sammel_ein((select v from n where name='B'),'bild-1','{"x":2}')='ok','Vorher: beide spenden');
reset role;insert into public.sammel_schluessel(hash,bis) values(encode(sha256(convert_to('probe-schluessel','UTF8')),'hex'),now()+interval '1 hour');
update n set w=(select z->>'wer' from jsonb_array_elements(public.sammel_hole('probe-schluessel')) z where z->'d'->>'x'=case n.name when 'A' then '1' else '2' end);
-- 180's: Jeder Spender der Sammelbox bekommt einmal eine neue Spendernummer. Eingespielt am 30.12.2026 (Migration spendernummer).
-- WAS     Neue Funktion sammel_neu(): Die App ruft sie nach dem Update einmal angemeldet auf. Beim ersten Aufruf je Konto gibt es eine neue Nummer,
--         jeder weitere (auch von einem anderen Gerät) liefert dieselbe zurück. Wer nicht die eigene Nummer nennt, bekommt nichts. Die gespendeten Bilder wandern mit.
--         Die vorige Nummer nimmt ab dann keine Bilder mehr an. Löschen und Zählen geht mit ihr weiter, aber nur angemeldet und nur für das eigene Konto.
-- APP     Die alte App spielt normal weiter. Ihre Spende setzt aus: Sie bekommt „morgen“, hebt die Bilder auf und fragt stündlich nach, bis sie neu geladen ist.
--         Nach drei Tagen lautet die Antwort „alt“, dann verwirft sie die Bilder einzeln. Die neue App läuft auch ohne diese Datei, sie fragt dann später noch einmal.
-- LERNEN  Das Kürzel „wer“ in sammel_hole bleibt je Spender gleich, damit die Lerndaten zusammenpassen.
-- PRÜFEN  supabase/nachbau.sh spendernummer_test.sql
-- ZURÜCK  spendernummer_zurueck.sql. Schon vergebene neue Nummern gelten weiter.
begin;
alter table public.sammel_teil add column if not exists vor uuid unique, add column if not exists neu timestamptz, add column if not exists wer text;
alter table public.sammel drop constraint sammel_token_fkey, add constraint sammel_token_fkey foreign key(token) references public.sammel_teil(token) on update cascade on delete cascade;

create or replace function public.sammel_neu(p_token uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare r uuid;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  perform pg_advisory_xact_lock(180180);
  update public.sammel_teil set wer=left(encode(sha256(convert_to(token::text,'UTF8')),'hex'),8),vor=token,token=gen_random_uuid(),neu=now() where player=auth.uid() and token=p_token and neu is null;
  select token into r from public.sammel_teil where player=auth.uid() and (token=p_token or vor=p_token);
  return r;
end $$;
revoke all on function public.sammel_neu(uuid) from public,anon,authenticated;
grant execute on function public.sammel_neu(uuid) to authenticated;

create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then
    -- Vorige Nummer: nimmt nichts mehr an. Drei Tage lang heißt die Antwort „morgen“, dann hebt eine noch offene ältere App ihre Bilder auf, bis sie neu lädt
    if exists(select 1 from public.sammel_teil where vor=p_token and an) then
      return (select case when neu>now()-interval '3 days' then 'morgen' else 'alt' end from public.sammel_teil where vor=p_token); end if;
    return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>380000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>300000000 then return 'voll'; end if;
  if h+g>150000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  return 'ok';
end $$;

create or replace function public.sammel_stand(p_token uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('n',count(*),'b',coalesce(sum(groesse),0)) from public.sammel where token=(select token from public.sammel_teil where (token=p_token or vor=p_token) and player=auth.uid()) $$;

create or replace function public.sammel_weg(p_token uuid) returns int language plpgsql security definer set search_path to '' as $$
declare n int; begin
  if not exists(select 1 from public.sammel_teil where (token=p_token or vor=p_token) and player=auth.uid()) then raise exception 'nicht deine Bilder'; end if;
  delete from public.sammel where token=(select token from public.sammel_teil where player=auth.uid()); get diagnostics n=row_count; return n; end $$;

create or replace function public.sammel_hole(p_key text,p_ab bigint default 0,p_n int default 20) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if p_key is null or not exists(select 1 from public.sammel_schluessel where bis>now() and hash=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then raise exception 'kein Zugriff'; end if;
  return (select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) from (select id,coalesce((select z.wer from public.sammel_teil z where z.token=s.token),left(encode(sha256(convert_to(s.token::text,'UTF8')),'hex'),8)) wer,key,t,d from public.sammel s where id>p_ab order by id limit least(p_n,50)) x);
end $$;
commit;

set role anon;
select pg_temp.ok(public.sammel_ein((select v from n where name='A'),'bild-2','{"x":3}')='ok','Eingespielt, App noch alt: spenden geht weiter');
do $$ begin begin perform public.sammel_neu((select v from n where name='A')); exception when insufficient_privilege then raise notice 'ok   Ohne Anmeldung keine neue Nummer'; return; end; raise exception 'FEHLER ohne Anmeldung'; end $$;
reset role;set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false) \g /dev/null
select pg_temp.ok(public.sammel_neu((select v from n where name='B')) is null,'Mit der Nummer eines anderen gibt es nichts');
insert into n values('A2',public.sammel_neu((select v from n where name='A')));
select pg_temp.ok((select v from n where name='A2')<>(select v from n where name='A') and public.sammel_neu((select v from n where name='A'))=(select v from n where name='A2') and public.sammel_neu((select v from n where name='A2'))=(select v from n where name='A2') and public.sammel_an(true)=(select v from n where name='A2'),'Neue Nummer, beim zweiten Gerät dieselbe');
select pg_temp.ok((public.sammel_stand((select v from n where name='A2'))->>'n')::int=2,'Beide Bilder sind mitgewandert');
reset role;set role anon;select set_config('request.jwt.claim.sub','',false) \g /dev/null
select pg_temp.ok(public.sammel_ein((select v from n where name='A'),'bild-3','{"x":4}')='morgen','Vorige Nummer nimmt nichts mehr an, die alte App hebt die Bilder auf');
select pg_temp.ok(public.sammel_ein((select v from n where name='A2'),'bild-3','{"x":4}')='ok','Neue Nummer nimmt an, auch vom Kamera-Handy ohne Konto');
select pg_temp.ok(public.sammel_ein((select v from n where name='B'),'bild-2','{"x":5}')='ok','Der andere Spender merkt nichts');
select pg_temp.ok(public.sammel_ein(gen_random_uuid(),'bild-9','{"x":6}')='aus','Unbekannte Nummer: aus');
reset role;
select pg_temp.ok((select count(*) from public.sammel where d->>'x'='4')=1,'Unter der vorigen Nummer liegt nichts Neues');
select pg_temp.ok((select bool_and(z->>'wer'=(select w from n where name='A')) and count(*)=3 from jsonb_array_elements(public.sammel_hole('probe-schluessel')) z where z->'d'->>'x' in('1','3','4')),'Das Kürzel für die Lerndaten bleibt gleich');
select pg_temp.ok((select z->>'wer'=(select w from n where name='B') from jsonb_array_elements(public.sammel_hole('probe-schluessel')) z where z->'d'->>'x'='2'),'auch beim Spender ohne neue Nummer');
update public.sammel_teil set neu=now()-interval '4 days' where vor is not null;
select pg_temp.ok(public.sammel_ein((select v from n where name='A'),'bild-4','{"x":7}')='alt','Nach drei Tagen: alt');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000b2',false) \g /dev/null
do $$ begin begin perform public.sammel_weg((select v from n where name='A')); exception when raise_exception then raise notice 'ok   Fremdes Konto löscht nichts, auch nicht mit der vorigen Nummer'; return; end; raise exception 'FEHLER fremd gelöscht'; end $$;
select pg_temp.ok((public.sammel_stand((select v from n where name='A'))->>'n')::int=0,'und sieht nichts');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000a1',false) \g /dev/null
select pg_temp.ok(public.sammel_an(false) is not null and public.sammel_ein((select v from n where name='A'),'bild-5','{"x":8}')='aus' and public.sammel_ein((select v from n where name='A2'),'bild-5','{"x":8}')='aus','Ausgeschaltet gilt für beide Nummern');
select pg_temp.ok(public.sammel_weg((select v from n where name='A'))=3,'Löschen geht in der alten App noch, und zwar alles');
reset role;
-- Rückweg
-- Rückweg zu spendernummer.sql: die Funktionen wie vorher. Vergebene Nummern und Bilder bleiben, wie sie sind.
-- Das Kürzel „wer“ wird danach wieder aus der Nummer gerechnet, wechselt also einmal je Spender.
begin;
create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>380000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>300000000 then return 'voll'; end if;
  if h+g>150000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  return 'ok';
end $$;

create or replace function public.sammel_stand(p_token uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('n',count(*),'b',coalesce(sum(groesse),0)) from public.sammel where token=(select token from public.sammel_teil where token=p_token and player=auth.uid()) $$;

create or replace function public.sammel_weg(p_token uuid) returns int language plpgsql security definer set search_path to '' as $$
declare n int; begin
  if not exists(select 1 from public.sammel_teil where token=p_token and player=auth.uid()) then raise exception 'nicht deine Bilder'; end if;
  delete from public.sammel where token=p_token; get diagnostics n=row_count; return n; end $$;

create or replace function public.sammel_hole(p_key text,p_ab bigint default 0,p_n int default 20) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if p_key is null or not exists(select 1 from public.sammel_schluessel where bis>now() and hash=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then raise exception 'kein Zugriff'; end if;
  return (select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) from (select id,left(encode(sha256(convert_to(token::text,'UTF8')),'hex'),8) wer,key,t,d from public.sammel where id>p_ab order by id limit least(p_n,50)) x);
end $$;
drop function public.sammel_neu(uuid);
alter table public.sammel drop constraint sammel_token_fkey, add constraint sammel_token_fkey foreign key(token) references public.sammel_teil(token) on delete cascade;
alter table public.sammel_teil drop column vor, drop column neu, drop column wer;
commit;

set role anon;select pg_temp.ok(public.sammel_ein((select v from n where name='B'),'bild-6','{"x":9}')='ok','Zurück: spenden geht');reset role;
update public.sammel_teil set an=true;
select pg_temp.ok(public.sammel_ein((select v from n where name='A2'),'bild-7','{"x":10}')='ok','Zurück: Die schon vergebene neue Nummer gilt weiter');
delete from auth.users where id='00000000-0000-4000-8000-0000000000a1';select pg_temp.ok((select count(*) from public.sammel_teil)=1 and not exists(select 1 from public.sammel where d->>'x'='10'),'Konto gelöscht: Nummer und Bilder sind weg');
create temp table nach as -- Kurzer Abdruck der Datenbank: gleiche Zeilen heißt gleicher Aufbau. Liest nur, enthält keine Spielerdaten.
with r(rolle) as (values ('anon'),('authenticated')), z(art,name,wert) as (
  select 'funktion', p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', md5(regexp_replace(prosrc,'\s+','','g'))||prosecdef||coalesce(proconfig::text,'') from pg_proc p where pronamespace='public'::regnamespace
  union all select 'recht funktion', r.rolle||' '||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')', has_function_privilege(r.rolle,p.oid,'execute')::text from pg_proc p, r where pronamespace='public'::regnamespace
  union all select 'recht tabelle', r.rolle||' '||c.relname||' '||v, has_any_column_privilege(r.rolle,c.oid,v)::text from pg_class c, r, unnest(array['select','insert','update']) v where relnamespace='public'::regnamespace and relkind='r'
  union all select 'spalte', table_name||'.'||column_name, data_type||is_nullable||coalesce(column_default,'') from information_schema.columns where table_schema='public'
  union all select 'schutz', relname, relrowsecurity::text from pg_class where relnamespace='public'::regnamespace and relkind='r'
  union all select 'regel', tablename||'.'||policyname, cmd||roles::text||coalesce(qual,'')||coalesce(with_check,'') from pg_policies where schemaname='public'
  union all select 'index', indexname, indexdef from pg_indexes where schemaname='public'
  union all select 'bedingung', conrelid::regclass||'.'||conname, pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace and contype<>'n'
  union all select 'ausloeser', tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relnamespace='public'::regnamespace)
  union all select 'katalog artikel', id, md5(jsonb_strip_nulls(to_jsonb(i))::text) from public.items i
  union all select 'katalog erfolge', id, md5(jsonb_strip_nulls(to_jsonb(a))::text) from public.achievements a
  union all select 'katalog aufgaben', id, md5(jsonb_strip_nulls(to_jsonb(q))::text) from public.quest_defs q)
select art, count(*) as anzahl, md5(string_agg(name||'='||wert, '|' order by name collate "C")) as abdruck from z group by art order by art collate "C";
select pg_temp.ok(not exists(select * from vor except select * from nach) and not exists(select * from nach except select * from vor),'Der Rückweg stellt den Aufbau genau wieder her');
