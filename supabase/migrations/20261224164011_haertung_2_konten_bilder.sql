create or replace function public.cam_uploads_limit() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  new.created_at := now();
  if pg_total_relation_size('public.cam_uploads') > 60000000 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  if new.user_id is not null then
    if (select count(*) from cam_uploads where user_id=new.user_id and created_at>now()-interval '1 hour')>=20 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  else
    if (select count(*) from cam_uploads where user_id is null and created_at>now()-interval '1 hour')>=40 then raise exception 'Zu viele Uploads, bitte später.'; end if;
  end if;
  return new;
end $$;
revoke all on public.cam_uploads from anon,authenticated;
grant insert(user_id,device,cal,frame,shots,n,nfix,note) on public.cam_uploads to anon,authenticated;

revoke all on function public.submit_learning(uuid,jsonb) from public,anon,authenticated;

alter table public.profiles drop constraint if exists profiles_avatar_groesse;
alter table public.profiles add constraint profiles_avatar_groesse check (jsonb_typeof(avatar)='object' and octet_length(avatar::text) <= 4096) not valid;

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

alter table public.pin_fails add column if not exists von uuid;
create index if not exists pin_fails_von on public.pin_fails(von, at);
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

alter table public.sammel add column if not exists mal int not null default 1;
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
revoke all on function public.sammel_weg(uuid),public.sammel_stand(uuid) from public,anon;

alter table public.signup_log add column if not exists ip text, add column if not exists art text not null default 'neu';
create index if not exists signup_log_at on public.signup_log(at);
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
