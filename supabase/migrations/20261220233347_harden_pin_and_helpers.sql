create table if not exists public.pin_fails(player uuid not null references public.profiles(id) on delete cascade, at timestamptz not null default now());
create index if not exists pin_fails_idx on public.pin_fails(player, at);
alter table public.pin_fails enable row level security;
revoke all on public.pin_fails from anon, authenticated;

create or replace function public.checkin_pin(p_station uuid, p_username text, p_pin text)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare pr public.profiles; nf int;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = auth.uid()) then raise exception 'Keine eigene Station'; end if;
  select * into pr from public.profiles where lower(username) = lower(trim(p_username));
  if pr.id is null then perform pg_sleep(0.6); return jsonb_build_object('error','Name oder PIN falsch'); end if;
  select count(*) into nf from public.pin_fails where player = pr.id and at > now() - interval '15 minutes';
  if nf >= 5 then return jsonb_build_object('error','Zu viele Fehlversuche – in 15 Minuten nochmal oder per QR einchecken'); end if;
  if pr.pin_hash is null then return jsonb_build_object('error','Keine PIN gesetzt – per QR einchecken'); end if;
  if pr.pin_hash <> extensions.crypt(p_pin, pr.pin_hash) then
    insert into public.pin_fails(player) values (pr.id);
    perform pg_sleep(0.6); return jsonb_build_object('error','Name oder PIN falsch'); end if;
  delete from public.pin_fails where player = pr.id;
  insert into public.station_sessions(station, player, expires) values (p_station, pr.id, now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return public.get_profile(pr.id);
end $f$;

revoke execute on function public._ensure_quests(uuid), public._may_play(uuid,uuid), public._streak(uuid), public.balance(uuid), public._co_coins(int), public._today() from public, anon, authenticated;
