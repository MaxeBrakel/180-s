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
