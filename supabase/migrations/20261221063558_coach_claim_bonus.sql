insert into public.items(id,type,name,coll,price,rarity,min_level,data) values ('ti_pro','title','Trainingsweltmeister','ach',null,2,0,'{}'::jsonb) on conflict (id) do nothing;

create or replace function public.claim_bonus(p_key text)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare uid uuid := auth.uid(); amt int; reason text; d text;
begin
  if uid is null then return jsonb_build_object('error','nicht angemeldet'); end if;
  if not exists(select 1 from public.profiles where id = uid) then return jsonb_build_object('error','kein Profil'); end if;
  if p_key like 'plan:%' then
    d := substr(p_key, 6);
    if d not in (to_char(now() at time zone 'Europe/Berlin','YYYY-MM-DD'), to_char((now() - interval '1 day') at time zone 'Europe/Berlin','YYYY-MM-DD')) then
      return jsonb_build_object('error','abgelaufen'); end if;
    amt := 100; reason := 'Coach-Tagesplan '||d;
  elsif p_key like 'badge:%' then
    amt := case substr(p_key,7) when 'plan1' then 150 when 'plan7' then 500 when 'plan30' then 2000 when 'fixdbl' then 400 when 'fix45' then 400
      when 'fixco' then 400 when 'fixtr' then 400 when 'form5' then 400 when 'quiz10' then 250 when 'seg60' then 300 end;
    if amt is null then return jsonb_build_object('error','unbekannt'); end if;
    reason := 'Coach-Erfolg '||substr(p_key,7);
    if substr(p_key,7)='plan30' then insert into public.inventory(player,item) values (uid,'ti_pro') on conflict do nothing; end if;
  else return jsonb_build_object('error','unbekannt'); end if;
  if exists(select 1 from public.ledger where player = uid and ledger.reason = claim_bonus.reason) then return jsonb_build_object('ok',false,'dup',true); end if;
  insert into public.ledger(player, amount, reason) values (uid, amt, reason);
  return jsonb_build_object('ok',true,'amount',amt);
end $$;
revoke execute on function public.claim_bonus(text) from public, anon;
grant execute on function public.claim_bonus(text) to authenticated;
