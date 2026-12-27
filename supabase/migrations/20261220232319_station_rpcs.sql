
create or replace function public.register_station(p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select id into sid from public.stations where owner = auth.uid() order by created_at limit 1;
  if sid is null then insert into public.stations(owner, name) values (auth.uid(), coalesce(nullif(trim(p_name),''),'Spielstation')) returning id into sid; end if;
  insert into public.station_sessions(station, player, expires) values (sid, auth.uid(), now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return sid;
end $$;

create or replace function public.checkin_pin(p_station uuid, p_username text, p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare pr public.profiles;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = auth.uid()) then raise exception 'Keine eigene Station'; end if;
  select * into pr from public.profiles where lower(username) = lower(trim(p_username));
  if pr.id is null or pr.pin_hash is null or pr.pin_hash <> extensions.crypt(p_pin, pr.pin_hash) then
    perform pg_sleep(0.6); raise exception 'Name oder PIN falsch'; end if;
  insert into public.station_sessions(station, player, expires) values (p_station, pr.id, now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  return public.get_profile(pr.id);
end $$;

create or replace function public.checkin_token_create(p_station uuid) returns text language plpgsql security definer set search_path='' as $$
declare t text;
begin
  if not exists(select 1 from public.stations where id = p_station and owner = auth.uid()) then raise exception 'Keine eigene Station'; end if;
  delete from public.checkin_tokens where expires < now();
  t := upper(substr(encode(extensions.gen_random_bytes(6),'hex'),1,8));
  insert into public.checkin_tokens(token, station, expires) values (t, p_station, now() + interval '10 minutes');
  return t;
end $$;

create or replace function public.checkin_token_use(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare sid uuid; own text;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select station into sid from public.checkin_tokens where token = upper(trim(p_token)) and expires > now();
  if sid is null then raise exception 'Code abgelaufen oder ungültig'; end if;
  insert into public.station_sessions(station, player, expires) values (sid, auth.uid(), now() + interval '12 hours')
    on conflict (station, player) do update set expires = excluded.expires;
  select p.username into own from public.stations s join public.profiles p on p.id = s.owner where s.id = sid;
  return jsonb_build_object('station', sid, 'owner', own);
end $$;

create or replace function public.station_players(p_station uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.stations where id = p_station and owner = auth.uid()) then raise exception 'Keine eigene Station'; end if;
  return coalesce((select jsonb_agg(public.get_profile(ss.player) || jsonb_build_object('coins', public.balance(ss.player), 'expires', ss.expires) order by ss.expires)
    from public.station_sessions ss where ss.station = p_station and ss.expires > now()),'[]'::jsonb);
end $$;

create or replace function public.checkout_player(p_station uuid, p_player uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  delete from public.station_sessions where station = p_station and player = p_player
    and (player = auth.uid() or exists(select 1 from public.stations where id = p_station and owner = auth.uid()));
end $$;

create or replace function public.buy_item_for(p_station uuid, p_player uuid, p_item text) returns jsonb language plpgsql security definer set search_path='' as $$
begin raise exception 'Kaufen nur am eigenen Handy'; end $$;
