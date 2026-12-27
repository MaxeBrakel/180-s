-- Nachtrag vom 27.12.2026: Diese Korrektur lief direkt am Live-Server und fehlte in der Liste der Migrationen.
-- _submit_match_kern nutzte eine Variable namens xp, so wie die Spalte. Postgres kann beides nicht unterscheiden. Live heißt sie v_xp.
-- Am Live-Server ist nichts zu tun. Mehrfaches Einspielen schadet nicht.
do $do$
declare def text := pg_get_functiondef('public._submit_match_kern(jsonb)'::regprocedure); i int;
  st text[] := array[
    $a$  xp int; lv0 int;$a$, $a$  v_xp int; lv0 int;$a$,
    $a$    xp := coalesce((su->>'thrown')$a$, $a$    v_xp := coalesce((su->>'thrown')$a$,
    $a$    xp := least(xp, 2000);$a$, $a$    v_xp := least(v_xp, 2000);$a$,
    $a$set xp = profiles.xp + xp where$a$, $a$set xp = profiles.xp + v_xp where$a$,
    $a$set coins = total, xp = xp where$a$, $a$set coins = total, xp = v_xp where$a$,
    $a$'xp', xp, 'lv0'$a$, $a$'xp', v_xp, 'lv0'$a$];
begin
  if position('v_xp int;' in def) > 0 then return; end if;
  for i in 0..5 loop
    if position(st[i*2+1] in def) = 0 then raise exception 'Stelle % nicht gefunden, nichts geändert', i+1; end if;
    def := replace(def, st[i*2+1], st[i*2+2]);
  end loop;
  execute def;
end $do$;
