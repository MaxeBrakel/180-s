-- Rückweg für 20270101080000_coach_bonus.sql: die Fassung davor. Bezahltes bleibt, die App versucht Offenes weiter
create or replace function public.claim_bonus(p_key text)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare uid uuid := auth.uid(); amt int; v_reason text; d text;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  if not exists(select 1 from public.profiles where id = uid) then return jsonb_build_object('error','kein Profil'); end if;
  if p_key like 'plan:%' then
    d := substr(p_key, 6);
    if d not in (to_char(now() at time zone 'Europe/Berlin','YYYY-MM-DD'), to_char((now() - interval '1 day') at time zone 'Europe/Berlin','YYYY-MM-DD')) then
      return jsonb_build_object('error','abgelaufen'); end if;
    amt := 100; v_reason := 'Coach-Tagesplan '||d;
  elsif p_key like 'badge:%' then
    amt := case substr(p_key,7) when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    v_reason := 'Coach-Erfolg '||substr(p_key,7);
    if substr(p_key,7)='plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  else return jsonb_build_object('error','unbekannt'); end if;
  if exists(select 1 from public.ledger l where l.player = uid and l.reason = v_reason) then return jsonb_build_object('ok',false,'dup',true); end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, v_reason);
  return jsonb_build_object('ok',true,'amount',amt);
end $$;
revoke execute on function public.claim_bonus(text) from public, anon;
grant execute on function public.claim_bonus(text) to authenticated;
