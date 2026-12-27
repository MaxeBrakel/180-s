drop function if exists public.register_account(text,text);
create or replace function public.register_account(p_username text, p_password text, p_email text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare n text := trim(p_username); em text; uid uuid := gen_random_uuid(); recent int; real boolean := false;
begin
  if n is null or length(n) < 2 or length(n) > 16 then return jsonb_build_object('error','Der Name braucht 2 bis 16 Zeichen.'); end if;
  if n !~ '^[[:alnum:]äöüÄÖÜß _.-]+$' then return jsonb_build_object('error','Bitte nur Buchstaben, Zahlen, Leerzeichen, Punkt, Strich.'); end if;
  if p_password is null or length(p_password) < 6 then return jsonb_build_object('error','Das Passwort braucht mindestens 6 Zeichen.'); end if;
  select count(*) into recent from public.signup_log where at > now() - interval '10 minutes';
  if recent >= 40 then return jsonb_build_object('error','Gerade zu viele neue Konten – bitte gleich nochmal.'); end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n)) or exists(select 1 from auth.users where email = public.account_email(n)) then
    return jsonb_build_object('error','Den Namen gibt es schon.'); end if;
  if nullif(trim(p_email),'') is not null then
    em := lower(trim(p_email));
    if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('error','Die E-Mail sieht nicht richtig aus.'); end if;
    if exists(select 1 from auth.users where email = em) then return jsonb_build_object('error','Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.'); end if;
    real := true;
  else em := public.account_email(n); end if;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf')),now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('username',n), now(), now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at,last_sign_in_at)
  values(gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),now(),now(),now());
  insert into public.signup_log default values;
  return jsonb_build_object('email',em,'real',real);
end $f$;
revoke execute on function public.register_account(text,text,text) from public;
grant execute on function public.register_account(text,text,text) to anon, authenticated;
-- Anmeldung per Name: nur für Konten ohne echte E-Mail; sonst Hinweis "mit E-Mail anmelden"
create or replace function public.login_email(p_username text)
returns text language sql stable security definer set search_path to '' as $f$
  select case
    when exists(select 1 from public.profiles p join auth.users u on u.id=p.id where lower(p.username)=lower(trim(p_username)) and u.email not like '%@spieler.invalid') then 'EMAIL'
    else coalesce((select u.email from public.profiles p join auth.users u on u.id = p.id where lower(p.username) = lower(trim(p_username))), public.account_email(p_username)) end $f$;
