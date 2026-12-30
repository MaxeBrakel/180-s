-- Rückweg zu migrations/20261230142058_namen.sql. Die Liste der gesperrten Namen geht dabei verloren. Konten bleiben, wie sie sind.
create or replace function public.create_profile(p_username text, p_avatar jsonb, p_pin text, p_shirt text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n text := trim(regexp_replace(left(p_username,200),'[<>"&`[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]','','g'));
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if n is null or length(n) not between 2 and 16 then raise exception 'Der Name braucht 2 bis 16 Zeichen'; end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n) and id <> uid)
    or exists(select 1 from auth.users where email = public.account_email(n) and id <> uid) then raise exception 'Name vergeben'; end if;
  insert into public.profiles(id, username, avatar, pin_hash, loadout)
  values (uid, n, coalesce(p_avatar,'{}'::jsonb),
          case when p_pin ~ '^\d{4}$' then extensions.crypt(p_pin, extensions.gen_salt('bf')) end,
          jsonb_build_object('shirt', coalesce((select id from public.items where id = p_shirt and type = 'shirt'),'sh_black'), 'flight','fl_basic','board','bd_classic','title',null,'pants','pa_dark','shoes','sx_white'))
  on conflict (id) do update set username = excluded.username, avatar = excluded.avatar;
  insert into public.inventory(player, item) select uid, id from public.items where price = 0 on conflict do nothing;
  perform 1 from public.profiles where id = uid for no key update;
  if not exists(select 1 from public.ledger where player = uid and reason = 'Willkommen') then
    insert into public.ledger(player, amount, reason) values (uid, 300, 'Willkommen');
  end if;
  return public.get_me();
end $$;

create or replace function public.register_account(p_username text, p_password text, p_email text default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare n text := trim(p_username); em text; uid uuid := gen_random_uuid(); real boolean := false; ip0 text; r record; fehl text;
begin
  if n is null or length(n) < 2 or length(n) > 16 then return jsonb_build_object('error','Der Name braucht 2 bis 16 Zeichen.'); end if;
  if n !~ '^[[:alnum:]äöüÄÖÜß _.-]+$' then return jsonb_build_object('error','Bitte nur Buchstaben, Zahlen, Leerzeichen, Punkt, Strich.'); end if;
  if p_password is null or length(p_password) < 6 then return jsonb_build_object('error','Das Passwort braucht mindestens 6 Zeichen.'); end if;
  if octet_length(p_password) > 72 then return jsonb_build_object('error','Das Passwort ist zu lang.'); end if;
  if length(p_email) > 200 then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
  begin ip0 := nullif(nullif(current_setting('request.headers',true),'')::json->>'cf-connecting-ip',''); exception when others then ip0 := null; end;
  if ip0 is not null then ip0 := left(encode(sha256(convert_to('180'||ip0,'UTF8')),'hex'),24); perform pg_advisory_xact_lock(hashtextextended(ip0,182)); end if;
  delete from public.signup_log where at < now() - interval '2 days';
  select count(*) filter (where art='neu' and at > now() - interval '10 minutes') alle, count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 hour') std,
    count(*) filter (where ip=ip0 and art='neu' and at > now() - interval '1 day') tag, count(*) filter (where ip=ip0 and art='treffer' and at > now() - interval '1 hour') tr into r from public.signup_log;
  if r.alle >= (case when ip0 is null then 40 else 120 end) or r.std >= 15 or r.tag >= 30 or r.tr >= 20 then return jsonb_build_object('error','Gerade zu viele neue Konten. Bitte später nochmal.'); end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n)) or exists(select 1 from auth.users where email = public.account_email(n)) then fehl := 'Den Namen gibt es schon.'; end if;
  if fehl is null and nullif(trim(p_email),'') is not null then
    em := lower(trim(p_email));
    if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or em like '%@spieler.invalid' then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
    if exists(select 1 from auth.users where email = em) then fehl := 'Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.'; end if;
    real := true;
  else em := coalesce(em, public.account_email(n)); end if;
  if fehl is not null then insert into public.signup_log(ip,art) values (ip0,'treffer'); return jsonb_build_object('error',fehl); end if;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf',10)),now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('username',n), now(), now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at,last_sign_in_at)
  values(gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),now(),now(),now());
  insert into public.signup_log(ip) values (ip0);
  return jsonb_build_object('email',em,'real',real);
end $$;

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

drop trigger figur_pruefen on public.profiles;
drop function public._figur_pruefen(), public._trikot_sauber(text), public._name_fehler(text), public._name_form(text), public._name_gesperrt(text,boolean), public._name_muster(text,text), public._name_glatt(text,boolean);
drop table public.namen_sperre;
