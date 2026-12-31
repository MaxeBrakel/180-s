-- Sammelbox: Die Tagesmenge zählt jede Übertragung ganz, und Bilder müssen JPEG sein. Die Grenzen selbst bleiben: 2 GB insgesamt, 1 GB je Spieler, 400 MB am Tag.
-- PRÜFEN  supabase/nachbau.sh serverpflege_test.sql      ZURÜCK  sammelbox_tag_zurueck.sql
alter table public.sammel_teil add column if not exists tag_b bigint not null default 0, add column if not exists tag_ab timestamptz;

create or replace function public.sammel_ein(p_token uuid,p_key text,p_d jsonb) returns text language plpgsql security definer set search_path to '' as $$
declare g int:=octet_length(p_d::text); voll int; alt int; m int; s bigint; h bigint;
begin
  if not exists(select 1 from public.sammel_teil where token=p_token and an) then
    -- Vorige Nummer: nimmt nichts mehr an. Drei Tage lang heißt die Antwort „morgen“, dann hebt eine noch offene ältere App ihre Bilder auf, bis sie neu lädt
    if exists(select 1 from public.sammel_teil where vor=p_token and an) then
      return (select case when neu>now()-interval '3 days' then 'morgen' else 'alt' end from public.sammel_teil where vor=p_token); end if;
    return 'aus'; end if;
  if p_key is null or p_key !~ '^[\w-]{4,40}$' or jsonb_typeof(p_d) is distinct from 'object' then return 'falsch'; end if;
  if g>1500000 then return 'gross'; end if;
  -- Bilder sind immer JPEG. „data:,“ schreibt ein Handy, dem beim Packen der Speicher ausgeht: Der Rest der Aufnahme zählt trotzdem
  if jsonb_typeof(p_d->'leer') is distinct from 'string' or jsonb_typeof(p_d->'d') is distinct from 'array' then return 'falsch'; end if;
  if exists(select 1 from (select p_d->'leer' b union all select e->k from jsonb_array_elements(p_d->'d') e, unnest(array['b','nah','nleer']) k where jsonb_typeof(e)='object') x
    where jsonb_typeof(b)<>'null' and (b#>>'{}') !~ '^data:(image/jpeg;base64,/9j/|,$)') then return 'falsch'; end if;
  voll:=g;
  perform pg_advisory_xact_lock(180180);
  select groesse,mal into alt,m from public.sammel where token=p_token and key=p_key;
  if m>=12 then return 'falsch'; end if; g:=g-coalesce(alt,0);
  select coalesce(sum(groesse),0) into s from public.sammel; if s+g>2000000000 then return 'voll'; end if;
  select coalesce(sum(groesse),0) into s from public.sammel where token=p_token;
  -- Der Tag beginnt mit der ersten Aufnahme und dauert 24 Stunden. Jede Übertragung zählt ganz, auch eine berichtigte
  select case when tag_ab>now()-interval '1 day' then tag_b else 0 end into h from public.sammel_teil where token=p_token;
  if s+g>1000000000 then return 'voll'; end if;
  if h+voll>400000000 then return 'morgen'; end if;
  insert into public.sammel(token,key,groesse,d) values(p_token,p_key,g+coalesce(alt,0),p_d) on conflict(token,key) do update set d=excluded.d,groesse=excluded.groesse,t=now(),mal=public.sammel.mal+1;
  update public.sammel_teil set tag_b=case when tag_ab>now()-interval '1 day' then tag_b else 0 end+voll,tag_ab=case when tag_ab>now()-interval '1 day' then tag_ab else now() end where token=p_token;
  return 'ok';
end $$;
