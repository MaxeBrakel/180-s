-- Sammelbox: freiwillig gespendete Kamera-Aufnahmen (js/sammel.js). Niemand kann die Tabellen direkt lesen oder schreiben, alles läuft über die Funktionen.
-- Obergrenzen, damit die App-Datenbank nie vollläuft: 1,5 MB je Aufnahme, 400 MB je Tag und 1 GB je Spieler, 2 GB insgesamt.
-- Diese Zahlen setzt migrations/20261231153245_sammelbox_mehr_platz.sql. Unten stehen noch die ersten.
create table public.sammel_teil(token uuid primary key default gen_random_uuid(), player uuid not null unique references auth.users(id) on delete cascade, an boolean not null default true, seit timestamptz not null default now());
create table public.sammel(id bigint generated always as identity primary key, token uuid not null references public.sammel_teil(token) on delete cascade, key text not null, t timestamptz not null default now(), groesse int not null, d jsonb not null, unique(token,key));
alter table public.sammel alter column d set storage external;
create table public.sammel_schluessel(eins boolean primary key default true check(eins), hash text not null, bis timestamptz not null);
alter table public.sammel_teil enable row level security;alter table public.sammel enable row level security;alter table public.sammel_schluessel enable row level security;
revoke all on public.sammel_teil,public.sammel,public.sammel_schluessel from anon,authenticated;

create function public.sammel_an(p_an boolean) returns uuid language plpgsql security definer set search_path to '' as $$
declare r uuid;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  insert into public.sammel_teil(player,an) values(auth.uid(),p_an) on conflict(player) do update set an=excluded.an returning token into r;
  return r;
end $$;

-- Das Kamera-Handy hat kein Konto, deshalb genügt hier die geheime Nummer des Spielers
create function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d)<>'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>380000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>300000000 then return 'voll'; end if;
  if h+g>150000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g,p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now();
  return 'ok';
end $$;

create function public.sammel_stand(p_token uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('n',count(*),'b',coalesce(sum(groesse),0)) from public.sammel where token=p_token $$;

create function public.sammel_weg(p_token uuid) returns int language plpgsql security definer set search_path to '' as $$
declare n int; begin delete from public.sammel where token=p_token; get diagnostics n=row_count; return n; end $$;

-- Abholen zur Auswertung: nur mit einem Schlüssel, der vorher per SQL befristet hinterlegt wird (tools/sammelbox.py zeigt wie)
create function public.sammel_hole(p_key text,p_ab bigint default 0,p_n int default 20) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists(select 1 from public.sammel_schluessel where bis>now() and hash=encode(sha256(convert_to(p_key,'UTF8')),'hex')) then perform pg_sleep(0.5); raise exception 'kein Zugriff'; end if;
  return (select coalesce(jsonb_agg(x order by x.id),'[]'::jsonb) from (select id,left(encode(sha256(convert_to(token::text,'UTF8')),'hex'),8) wer,key,t,d from public.sammel where id>p_ab order by id limit least(p_n,50)) x);
end $$;

revoke all on function public.sammel_an(boolean),public.sammel_ein(uuid,text,jsonb),public.sammel_stand(uuid),public.sammel_weg(uuid),public.sammel_hole(text,bigint,int) from public,anon,authenticated;
grant execute on function public.sammel_an(boolean) to authenticated;
grant execute on function public.sammel_ein(uuid,text,jsonb),public.sammel_stand(uuid),public.sammel_weg(uuid),public.sammel_hole(text,bigint,int) to anon,authenticated;
