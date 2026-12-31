-- Einchecken mit PIN: eine Antwort für jeden Fehlversuch, und jeder zählt mit. Im eigenen Profil steht weiter, ob schon eine PIN da ist.
-- PRÜFEN  supabase/nachbau.sh serverpflege_test.sql      ZURÜCK  pin_antwort_zurueck.sql
alter table public.pin_fails alter column player drop not null, add column if not exists name text;
create index if not exists pin_fails_name on public.pin_fails(name, at) where name is not null;

create or replace function public.checkin_pin(p_station uuid, p_username text, p_pin text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); pr public.profiles; n15 int; n24 int; h text; gut boolean;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = uid) then raise exception 'Keine eigene Station'; end if;
  if (select count(*) from public.pin_fails where von = uid and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('error','Zu viele Fehlversuche. Versuch es später nochmal oder nimm den QR-Code'); end if;
  select * into pr from public.profiles where lower(username) = lower(trim(p_username));
  -- Zu einem Namen ohne Konto steht nur ein Prüfwert da, nie der Text
  if pr.id is null then h := encode(sha256(convert_to(lower(trim(coalesce(left(p_username,200),''))),'UTF8')),'hex'); end if;
  if not pg_try_advisory_xact_lock(hashtextextended(coalesce(pr.id::text,h),181)) then return jsonb_build_object('error','Gerade läuft schon ein Versuch. Gleich nochmal'); end if;
  delete from public.pin_fails where at < now() - interval '2 days';
  select count(*) filter (where at > now() - interval '15 minutes'), count(*) filter (where at > now() - interval '1 day') into n15, n24 from public.pin_fails where player = pr.id or name = h;
  if n15 >= 5 or n24 >= 20 then return jsonb_build_object('error',case when n24 >= 20 then 'Zu viele Fehlversuche heute. Bitte per QR-Code einchecken' else 'Zu viele Fehlversuche. In 15 Minuten nochmal oder per QR einchecken' end); end if;
  -- Gerechnet wird immer, auch ohne Konto oder ohne PIN. Der Festwert gehört zu keiner PIN
  gut := extensions.crypt(coalesce(p_pin,''), coalesce(pr.pin_hash,'$2a$06$abcdefghijklmnopqrstuuabcdefghijklmnopqrstuabcdefghijk')) = pr.pin_hash;
  if gut is not true or p_pin is null then
    insert into public.pin_fails(player, von, name) values (pr.id, uid, h);
    return jsonb_build_object('error','Name oder PIN falsch. Wer noch keine PIN hat, nimmt den QR-Code'); end if;
  delete from public.pin_fails where player = pr.id and von = uid;
  insert into public.station_sessions(station, player, expires) values (p_station, pr.id, now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return public.get_profile(pr.id);
end $$;

create or replace function public.set_pin(p_pin text) returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_pin !~ '^\d{4}$' then raise exception 'PIN muss 4 Ziffern haben'; end if;
  update public.profiles set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf')) where id = auth.uid();
  if not found then return false; end if;
  -- Neue PIN, neuer Anfang: Wer sie gerade erst festlegt, muss nicht warten
  delete from public.pin_fails where player = auth.uid();
  return true;
end $$;
