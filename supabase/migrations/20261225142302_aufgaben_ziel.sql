set local lock_timeout = '3s';

do $do$ declare m text := (select md5(prosrc) from pg_proc where oid = to_regprocedure('public._ensure_quests(uuid)')); begin
  -- erst die Fassung aus haertung.sql, dann die aus aufgaben_ziel.sql
  if m is null or m not in ('99649359440a19b0d7fc3149a4b3429e','ea4d82d0e1e0732073e78336956951da') then raise exception '_ensure_quests ist eine unbekannte Fassung (%), nichts geändert', m; end if;
end $do$;

alter table public.player_quests add column if not exists goal int, add column if not exists lv int;
alter table public.player_quests drop constraint if exists player_quests_ziel_check;
alter table public.player_quests add constraint player_quests_ziel_check check ((goal is null or goal > 0) and (lv is null or lv between 1 and 20));

-- Alte Zeilen können noch kaputte Werte haben (Text, NaN, riesige Zahl). Solche Spiele zählen hier nicht, sonst lädt das Konto nicht mehr
-- Spielstärke wie qSkill() und die Bot-Stufe wie quests() in index.html
create or replace function public._quest_staerke(p uuid, out schnitt numeric, out stufe int)
language plpgsql stable security definer set search_path to '' as $$
declare n int; b int;
begin
  select count(*), avg(a) into n, schnitt from (
    select (mp.summary->>'avg')::numeric a from public.match_players mp join public.matches m on m.id = mp.match
    where mp.player = p and m.mode = 'x01' and public._zahl(mp.summary->'xd',0,1000000) > '0'::jsonb
      and case when jsonb_typeof(mp.summary->'avg') = 'number' then (mp.summary->>'avg')::numeric between 0 and 180 else false end
    order by m.ended_at desc limit 10) x;
  select coalesce(max((public._zahl(mp.summary->'botwin',0,20)#>>'{}')::int),0) into b from public.match_players mp where mp.player = p and mp.won;
  if n < 3 then schnitt := case when b > 0 then 25 + (b-1)*80/19.0 else 0 end; end if;
  stufe := least(20, greatest(1, case when b > 0 then b else floor(1 + (schnitt-25)*19/80)::int - 1 end));
end $$;

-- Text zum eigenen Ziel, wie QT() und QBOT() in index.html. Ohne eigenes Ziel der Text aus dem Katalog
create or replace function public._quest_text(id text, t text, g int, l int) returns text
language sql immutable set search_path to '' as $$
  select case
    when id = 'bot3' and l is not null then case when l >= 20 then 'Schlage den Bot der Stufe 20' else 'Schlage einen Bot ab Stufe ' || l end
    when g is null then t
    when id = 'ton' then case when g = 1 then 'Wirf 100 oder mehr' else 'Wirf ' || g || '× 100 oder mehr' end
    when id = 'dbl' then case when g = 1 then 'Triff ein Doppel' else 'Triff ' || g || ' Doppel' end
    when id = 'trip' then case when g = 1 then 'Triff ein Triple' else 'Triff ' || g || ' Triples' end
    when id = 'bull' then case when g = 1 then 'Triff einmal das Bull' else 'Triff ' || g || '× das Bull' end
    else t end $$;
revoke all on function public._quest_staerke(uuid), public._quest_text(text,text,int,int) from public,anon,authenticated;

create or replace function public._ensure_quests(p uuid) returns void language plpgsql security definer set search_path to '' as $$
declare dper text := 'D' || to_char(public._today(),'YYYY-MM-DD'); wper text := 'W' || to_char(public._today(),'IYYY-IW');
  gestern text := 'D' || to_char(public._today()-1,'YYYY-MM-DD'); s record; beg boolean;
begin
  if not exists(select 1 from public.player_quests where player = p and period = dper) then
    -- Die Auswahl hängt jetzt an der Spielstärke. Zwei Aufrufe zugleich könnten verschieden wählen, darum wartet der zweite und schaut noch mal nach
    perform pg_advisory_xact_lock(hashtextextended(p::text || dper, 181));
    if not exists(select 1 from public.player_quests where player = p and period = dper) then
      select * into s from public._quest_staerke(p); beg := s.schnitt < 40;
      insert into public.player_quests(player, period, quest, goal, lv)
        with topf as (select d.id from public.quest_defs d where d.kind = 'day' and not (beg and d.id in ('t140','t20','co60'))),
          frisch as (select t.id from topf t where not exists(select 1 from public.player_quests g where g.player = p and g.period = gestern and g.quest = t.id))
        select p, dper, t.id,
          case when beg then case t.id when 'ton' then 1 when 'dbl' then 8 when 'trip' then 10 when 'bull' then 3 end end,
          case when t.id = 'bot3' then s.stufe end
        from topf t where t.id in (select f.id from frisch f) or (select count(*) from frisch) < 3
        order by md5(p::text || dper || t.id) limit 3 on conflict do nothing;
    end if;
  end if;
  if not exists(select 1 from public.player_quests where player = p and period = wper) then
    insert into public.player_quests(player, period, quest)
      select p, wper, id from public.quest_defs where kind = 'week' order by md5(p::text || wper || id) limit 3 on conflict do nothing;
  end if;
end $$;
revoke all on function public._ensure_quests(uuid) from public,anon,authenticated;

-- get_me und _submit_match_kern: nur diese Stellen tauschen
do $do$
declare
  st text[] := array[
    'get_me()', $a$'text', d.text, 'goal', d.goal,$a$, $b$'text', public._quest_text(d.id, d.text, q.goal, q.lv), 'goal', coalesce(q.goal, d.goal),$b$,
    '_submit_match_kern(jsonb)', $a$pq.progress, d2.goal, d2.coins, d2.text, d2.metric from$a$,
      $b$pq.progress, pq.lv, coalesce(pq.goal, d2.goal) as goal, d2.coins, public._quest_text(d2.id, d2.text, pq.goal, pq.lv) as text, d2.metric from$b$,
    '_submit_match_kern(jsonb)', $a$val := coalesce((mvals->>q.metric)::int,0);$a$,
      $b$val := case when q.metric = 'bot3' and q.lv is not null then case when won and coalesce(botw,0) >= q.lv then 1 else 0 end else coalesce((mvals->>q.metric)::int,0) end;$b$];
  i int; def text; n int; f regprocedure;
begin
  for i in 0..array_length(st,1)/3-1 loop
    f := to_regprocedure('public.' || st[i*3+1]);
    if f is null then raise exception 'Funktion % fehlt, nichts geändert', st[i*3+1]; end if;
    def := pg_get_functiondef(f);
    if position(st[i*3+3] in def) > 0 then continue; end if;
    n := (length(def) - length(replace(def, st[i*3+2], ''))) / length(st[i*3+2]);
    if n <> 1 then raise exception 'In % steht die erwartete Stelle % mal statt einmal, nichts geändert', f, n; end if;
    execute replace(def, st[i*3+2], st[i*3+3]);
  end loop;
end $do$;

-- Selbstprüfung: jedes Konto einmal laden, mit den Listen von heute und mit frisch ausgelosten. Der innere Block rollt alles zurück.
do $p$ declare u record; j jsonb; q jsonb; r int; n int := 0; begin
  begin
    for u in select id from auth.users loop
      perform set_config('request.jwt.claims', json_build_object('sub',u.id,'role','authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', u.id::text, true);
      for r in 1..2 loop
        if r = 2 then delete from public.player_quests where player = u.id and period = 'D' || to_char(public._today(),'YYYY-MM-DD'); end if;
        j := to_jsonb(public.get_me());
        if j is null or jsonb_typeof(j->'quests') is distinct from 'array' then continue; end if;
        if r = 2 and (select count(*) from public.player_quests where player = u.id and period = 'D' || to_char(public._today(),'YYYY-MM-DD')) <> 3 then raise exception 'Probe: keine drei Tagesaufgaben'; end if;
        for q in select * from jsonb_array_elements(j->'quests') loop
          if not (q ?& array['id','period','kind','text','goal','progress','coins','done']) or q->>'text' is null or coalesce((q->>'goal')::int,0) < 1 then raise exception 'Probe: Feld fehlt'; end if;
          n := n + 1;
        end loop;
      end loop;
    end loop;
    if n = 0 then raise exception 'Probe: nichts geprüft'; end if;
    raise exception 'PROBE_OK';
  exception when others then
    if sqlerrm <> 'PROBE_OK' then raise exception 'Selbstprüfung gescheitert, nichts geändert: %', sqlerrm; end if;
  end;
end $p$;
