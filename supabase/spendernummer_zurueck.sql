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
