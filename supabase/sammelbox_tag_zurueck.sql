-- Rückweg zu migrations/20261231163201_sammelbox_tag.sql. Die Bilder bleiben, wie sie sind.
-- REIHENFOLGE: Muss vor sammelbox_mehr_platz_zurueck.sql und sammelbox_platz_zurueck.sql laufen. Mit den anderen beiden Rückwegen hat es nichts zu tun.
begin;
create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then
    -- Vorige Nummer: nimmt nichts mehr an. Drei Tage lang heißt die Antwort „morgen“, dann hebt eine noch offene ältere App ihre Bilder auf, bis sie neu lädt
    if exists(select 1 from public.sammel_teil where vor=p_token and an) then
      return (select case when neu>now()-interval '3 days' then 'morgen' else 'alt' end from public.sammel_teil where vor=p_token); end if;
    return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>2000000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0),coalesce(sum(groesse) filter(where t>now()-interval '1 day'),0) into s,h from public.sammel where token=p_token;
  if s+g>1000000000 then return 'voll'; end if;
  if h+g>400000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  return 'ok';
end $$;
alter table public.sammel_teil drop column if exists tag_b, drop column if exists tag_ab;
commit;
