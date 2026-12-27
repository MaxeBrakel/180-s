create table if not exists public.signup_log(at timestamptz not null default now());
alter table public.signup_log enable row level security;
revoke all on public.signup_log from anon, authenticated;

-- Konto ohne E-Mail: Spielername + Passwort. Die Anmelde-Adresse wird aus dem Namen abgeleitet.
create or replace function public.account_email(p_username text)
returns text language sql immutable set search_path to '' as $f$
  select 'u' || encode(convert_to(lower(trim(p_username)),'UTF8'),'hex') || '@spieler.invalid' $f$;

create or replace function public.register_account(p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare n text := trim(p_username); em text; uid uuid := gen_random_uuid(); recent int;
begin
  if n is null or length(n) < 2 or length(n) > 16 then return jsonb_build_object('error','Der Name braucht 2 bis 16 Zeichen.'); end if;
  if n !~ '^[[:alnum:]äöüÄÖÜß _.-]+$' then return jsonb_build_object('error','Bitte nur Buchstaben, Zahlen, Leerzeichen, Punkt, Strich.'); end if;
  if p_password is null or length(p_password) < 6 then return jsonb_build_object('error','Das Passwort braucht mindestens 6 Zeichen.'); end if;
  select count(*) into recent from public.signup_log where at > now() - interval '10 minutes';
  if recent >= 40 then return jsonb_build_object('error','Gerade zu viele neue Konten – bitte gleich nochmal.'); end if;
  if exists(select 1 from public.profiles where lower(username) = lower(n)) then return jsonb_build_object('error','Den Namen gibt es schon.'); end if;
  em := public.account_email(n);
  if exists(select 1 from auth.users where email = em) then return jsonb_build_object('error','Den Namen gibt es schon.'); end if;
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
  values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf')),now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('username',n), now(), now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at,last_sign_in_at)
  values(gen_random_uuid(),uid,uid::text,'email',jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),now(),now(),now());
  insert into public.signup_log default values;
  return jsonb_build_object('email',em);
end $f$;
revoke execute on function public.register_account(text,text) from public;
grant execute on function public.register_account(text,text) to anon, authenticated;
grant execute on function public.account_email(text) to anon, authenticated;
