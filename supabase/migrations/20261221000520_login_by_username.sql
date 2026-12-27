-- Anmeldung mit Spielername: liefert die Anmelde-Adresse, aber nur die automatisch erzeugte (echte E-Mails bleiben privat)
create or replace function public.login_email(p_username text)
returns text language sql stable security definer set search_path to '' as $f$
  select coalesce(
    (select u.email from public.profiles p join auth.users u on u.id = p.id where lower(p.username) = lower(trim(p_username)) and u.email like '%@spieler.invalid'),
    public.account_email(p_username)) $f$;
revoke execute on function public.login_email(text) from public;
grant execute on function public.login_email(text) to anon, authenticated;
delete from auth.users where email = public.account_email('Testö Kalle');
