-- Rückweg zu migrations/20261231163246_pin_antwort.sql
begin;
create or replace function public.checkin_pin(p_station uuid, p_username text, p_pin text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); pr public.profiles; n15 int; n24 int;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = uid) then raise exception 'Keine eigene Station'; end if;
  if (select count(*) from public.pin_fails where von = uid and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('error','Zu viele Fehlversuche. Versuch es später nochmal oder nimm den QR-Code'); end if;
  select * into pr from public.profiles where lower(username) = lower(trim(p_username));
  if pr.id is null then return jsonb_build_object('error','Name oder PIN falsch'); end if;
  if not pg_try_advisory_xact_lock(hashtextextended(pr.id::text,181)) then return jsonb_build_object('error','Gerade läuft schon ein Versuch. Gleich nochmal'); end if;
  delete from public.pin_fails where at < now() - interval '2 days';
  select count(*) filter (where at > now() - interval '15 minutes'), count(*) filter (where at > now() - interval '1 day') into n15, n24 from public.pin_fails where player = pr.id;
  if n15 >= 5 or n24 >= 20 then return jsonb_build_object('error',case when n24 >= 20 then 'Zu viele Fehlversuche heute. Bitte per QR-Code einchecken' else 'Zu viele Fehlversuche. In 15 Minuten nochmal oder per QR einchecken' end); end if;
  if pr.pin_hash is null then return jsonb_build_object('error','Keine PIN gesetzt. Bitte per QR einchecken'); end if;
  if p_pin is null or pr.pin_hash <> extensions.crypt(p_pin, pr.pin_hash) then
    insert into public.pin_fails(player, von) values (pr.id, uid);
    return jsonb_build_object('error','Name oder PIN falsch'); end if;
  delete from public.pin_fails where player = pr.id and von = uid;
  insert into public.station_sessions(station, player, expires) values (p_station, pr.id, now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return public.get_profile(pr.id);
end $$;

create or replace function public.set_pin(p_pin text) returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_pin !~ '^\d{4}$' then raise exception 'PIN muss 4 Ziffern haben'; end if;
  update public.profiles set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')) where id = auth.uid();
  return found;
end $$;
drop index if exists public.pin_fails_name;
delete from public.pin_fails where player is null;
alter table public.pin_fails alter column player set not null, drop column if exists name;
commit;
