-- Auskunft zu einem Check-in-Code: wessen Station ist das? Checkt niemanden ein, ändert nichts.
-- REIHENFOLGE  Kann jederzeit eingespielt werden, vor oder nach der App. Fehlt die Funktion, fragt die App nur mit dem Code statt mit Namen.
-- ZURÜCK       drop function public.checkin_token_info(text);
create or replace function public.checkin_token_info(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare r jsonb;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select jsonb_build_object('station',s.name,'owner',p.username) into r
    from public.checkin_tokens t join public.stations s on s.id = t.station join public.profiles p on p.id = s.owner
   where t.token = upper(trim(p_token)) and t.expires > now();
  if r is null then raise exception 'Code abgelaufen oder ungültig'; end if;
  return r;
end $$;
revoke all on function public.checkin_token_info(text) from public,anon,authenticated;
grant execute on function public.checkin_token_info(text) to authenticated;
