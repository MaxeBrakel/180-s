-- Prüft Freunde mit mehreren Konten: ganzer Ablauf, Fremde, Blockierte, Beendete, gelöschte Konten, Grenzen, Bilanz, Rückweg. NUR im lokalen Nachbau ausführen, nie am echten Server.
\set ON_ERROR_STOP on
\t on
\o /dev/null
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
create function pg_temp.verboten(q text, t text) returns void language plpgsql as $$ declare n int; begin
  begin execute q; get diagnostics n = row_count; exception when insufficient_privilege or check_violation or raise_exception then raise notice 'ok   % (abgelehnt)', t; return; end;
  if n > 0 then raise exception 'FEHLER %: % Zeilen', t, n; end if; raise notice 'ok   % (0 Zeilen)', t; end $$;
create function pg_temp.k(n text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(to_hex(ascii(n)), 12, '0'))::uuid $$;
create function pg_temp.bin(n text) returns void language sql as $$ select set_config('request.jwt.claim.sub', pg_temp.k(n)::text, false) $$;
-- Als dieses Konto rufen, mit den Rechten der App
create function pg_temp.l(n text) returns jsonb language plpgsql as $$ begin perform pg_temp.bin(n); return public.freunde_liste(); end $$;
create function pg_temp.frag(n text, wen text) returns jsonb language plpgsql as $$ begin perform pg_temp.bin(n); return public.freund_frage(wen); end $$;
create function pg_temp.sagt(n text, art text, i int default 0) returns jsonb language plpgsql as $$ declare q uuid := (pg_temp.l(n)->'ein'->i->>'id')::uuid; begin return public.freund_antwort(q, art); end $$;
create function pg_temp.namen(j jsonb) returns text language sql immutable as $$ select coalesce(string_agg(e->>'name', ',' order by e->>'name'),'') from jsonb_array_elements(j) e $$;
insert into auth.users(id,aud,role,email) select pg_temp.k(n),'authenticated','authenticated',lower(n)||'@spieler.invalid' from unnest(array['L','T','F','B','G','X']) n;
do $$ declare r record; begin for r in select * from (values ('L','Lena'),('T','Tom'),('F','Fremd'),('B','Bodo'),('G','Gerda'),('X','Xaver')) v(k,n) loop
  perform pg_temp.bin(r.k); perform public.create_profile(r.n, '{"skin":1,"hair":"kurz","ts":["geheim"],"foto":"data:x","boese":{"a":1}}', '4711', 'sh_black'); end loop; end $$;
set role authenticated;

-- Direkt ist nichts zu holen
select pg_temp.bin('F');
select pg_temp.verboten('select 1 from public.'||t, 'Tabelle '||t||' ist direkt nicht lesbar') from unnest(array['freunde','freund_anfragen','freund_block','freund_links','freund_zaehler','freund_zeigen','freund_kreis']) t;
select pg_temp.verboten(format('insert into public.freunde(a,b) values(%L,%L)', pg_temp.k('F'), pg_temp.k('L')), 'Niemand trägt sich selbst als Freund ein');
select pg_temp.verboten(format('select public._freund_werte(array[%L]::uuid[])', pg_temp.k('L')), 'Innere Funktion: Werte');
select pg_temp.verboten(format('select public._freund_kopf(%L)', pg_temp.k('L')), 'Innere Funktion: Name und Figur');
select pg_temp.verboten(format('select public._freund_neu(%L,%L)', pg_temp.k('F'), pg_temp.k('L')), 'Innere Funktion: Verbinden');
select pg_temp.verboten(format('select public.player_stats(%L)', pg_temp.k('L')), 'player_stats bleibt zu');
select pg_temp.ok((select string_agg(username,',') from public.profiles) = 'Fremd', 'Direkt liest man nur das eigene Profil');

-- Anfrage: gleiche Antwort, ob es den Namen gibt oder nicht
select pg_temp.ok(pg_temp.frag('L','tom') = pg_temp.frag('L','Niemand') and pg_temp.frag('L','Niemand') = '{"ok":true}', 'Antwort verrät nicht, ob es den Namen gibt');
select pg_temp.ok(pg_temp.namen(pg_temp.l('L')->'aus') = 'Niemand,tom' and (select bool_and((select count(*) from jsonb_object_keys(e)) = 2) from jsonb_array_elements(pg_temp.l('L')->'aus') e), 'Beide warten gleich, so wie getippt');
select pg_temp.ok(pg_temp.frag('L','LENA') ? 'error' and pg_temp.frag('L','x') ? 'error' and pg_temp.frag('L',null) ? 'error', 'Sich selbst, zu kurz und leer geht nicht');
select pg_temp.ok(jsonb_array_length(pg_temp.l('L')->'freunde') = 0 and jsonb_array_length(pg_temp.l('T')->'freunde') = 0, 'Vor dem Ja sieht keiner Zahlen');
select pg_temp.ok((select e ? 'm' or e ? 'bil' from jsonb_array_elements(pg_temp.l('T')->'ein') e) = false and pg_temp.namen(pg_temp.l('T')->'ein') = 'Lena', 'Die Anfrage zeigt Name und Figur, keine Zahlen');
select pg_temp.ok((pg_temp.l('T')->'ein'->0->'av') = '{"skin":1,"hair":"kurz"}' and (pg_temp.l('T')->'ein'->0->'eq') ? 'shirt', 'Die Figur ist gefiltert');
-- Fremde können die Anfrage nicht beantworten
reset role; create temp table merk(k text primary key, id uuid); insert into merk select 'an', id from public.freund_anfragen where name = 'tom'; grant all on merk to authenticated; set role authenticated;
select pg_temp.bin('F'); select pg_temp.ok(public.freund_antwort((select id from merk where k='an'),'ja') ? 'error', 'Ein Fremder nimmt nicht für Tom an');
select pg_temp.bin('L'); select pg_temp.ok(public.freund_antwort((select id from merk where k='an'),'ja') ? 'error', 'Lena nimmt nicht für Tom an');
-- Ablehnen merkt der andere nicht, und nochmal fragen kommt nicht durch
select pg_temp.ok(pg_temp.sagt('T','nein') = '{"ok":true}' and jsonb_array_length(pg_temp.l('T')->'ein') = 0, 'Tom lehnt ab');
select pg_temp.ok(pg_temp.namen(pg_temp.l('L')->'aus') = 'Niemand,tom', 'Lena sieht davon nichts');
select pg_temp.bin('L'); select public.freund_zurueck((select id from merk where k='an'));
select pg_temp.ok(pg_temp.namen(pg_temp.l('L')->'aus') = 'Niemand' and pg_temp.frag('L','Tom') = '{"ok":true}' and pg_temp.namen(pg_temp.l('L')->'aus') = 'Niemand,Tom' and jsonb_array_length(pg_temp.l('T')->'ein') = 0, 'Zurückgezogen und neu gefragt: Tom wird nicht wieder gestört');
-- Will Tom doch, reicht seine Anfrage nicht allein. Lena muss zustimmen, weil Toms Nein ihre alte Anfrage beendet hat
select pg_temp.ok(pg_temp.frag('T','Lena') = '{"ok":true}' and pg_temp.namen(pg_temp.l('L')->'ein') = 'Tom', 'Tom fragt später selbst');
select pg_temp.ok(pg_temp.sagt('L','ja') = '{"ok":true}' and pg_temp.namen(pg_temp.l('L')->'freunde') = 'Tom' and pg_temp.namen(pg_temp.l('T')->'freunde') = 'Lena', 'Lena sagt Ja, beide sind Freunde');
select pg_temp.ok(pg_temp.namen(pg_temp.l('L')->'aus') = 'Niemand' and pg_temp.frag('L','Tom') ? 'error', 'Alte Anfragen sind weg, nochmal fragen geht nicht');
select pg_temp.ok(jsonb_array_length(pg_temp.l('F')->'freunde') = 0 and jsonb_array_length(pg_temp.l('F')->'ein') = 0, 'Der Fremde sieht nichts');

-- Zahlen: X01 gegen Mensch, gegen Bot, Training, alter Stand, heute
create function pg_temp.spiel(cid text, wer text, art text, pts int, xd int, won boolean, gegen jsonb, gid text default null, multi boolean default true) returns void language plpgsql as $$
begin perform pg_temp.bin(wer); perform public.submit_match(jsonb_build_object('client_id',cid,'mode',art,'multi',multi,'opts',jsonb_build_object('gid',gid),'players',jsonb_build_array(
  jsonb_build_object('player',pg_temp.k(wer),'name',wer,'kind','p','won',won,'summary',jsonb_build_object('thrown',xd,'xd',case when art='x01' then xd else 0 end,'pts',pts,'marks',case when art='cricket' then 9 else 0 end,'coa',10,'coh',3,'v180',1,'hico',100,'multi',multi,'legs',1),
    'visits',(select jsonb_agg('{"darts":[{"n":20,"m":3,"src":"tap"},{"n":20,"m":3,"src":"tap"},{"n":20,"m":3,"src":"tap"}]}'::jsonb) from generate_series(1,xd/3)))) || coalesce(gegen,'[]'::jsonb))); end $$;
select pg_temp.spiel('probe-spiel-0'||i,'T','x01',501,30,i<3,'[{"name":"Gast","kind":"g","visits":[]}]') from generate_series(1,5) i;
select pg_temp.spiel('probe-bot-001','T','x01',501,30,true,'[{"name":"Bot","kind":"bot","bot":3,"visits":[]}]');
select pg_temp.spiel('probe-train-01','T','dfocus',0,30,false,null,null,false);
select pg_temp.ok((pg_temp.l('L')->'freunde'->0->'m'->>'x')::int = 0, 'Spiele von heute sind noch nicht zu sehen');
reset role; update public.matches set ended_at = now() - interval '1 day' where client_id like 'probe-%'; update public.matches set ended_at = now() - interval '40 days' where client_id = 'probe-spiel-05';
select pg_temp.bin('T'); set role authenticated; select public.import_local('{"coins":0,"xp":0,"summary":{"thrown":900,"xd":900,"pts":9000,"legs":40,"coa":50,"coh":10,"v180":2,"hico":141}}'); reset role; update public.matches set ended_at = now() - interval '1 day' where mode = 'import'; set role authenticated;
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'t' = '{"x":5,"p":2505,"d":150,"da":50,"dh":15,"v":5,"h":100,"s":4,"g":2}', '30 Tage: ohne altes Spiel, ohne Übernahme, Bot zählt nicht zu den Siegen, Training gar nicht');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'m' = '{"x":46,"p":12006,"d":1080,"da":110,"dh":28,"v":8,"h":141,"s":5,"g":2}', 'Gesamt: mit allem');
select pg_temp.ok(pg_temp.l('T')->'ich'->'m' = pg_temp.l('L')->'freunde'->0->'m', 'Tom sieht für sich dieselben Zahlen wie Lena für ihn');
select pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(pg_temp.l('L')->'freunde'->0) k) = array['av','bil','du','eq','id','m','name','t','zeigt'], 'Mehr steht nicht drin');
select pg_temp.ok(pg_temp.l('L')::text not like '%'||pg_temp.k('T')||'%' and pg_temp.l('L')::text not like '%Gast%' and pg_temp.l('L')::text !~ 'mail|coins|geheim|foto|pin', 'Keine Kontonummer, Mail, Münzen, Gastnamen oder Entwürfe');

-- Direkte Bilanz
select pg_temp.spiel('online-lena-1','L','x01',501,30,true,'[{"name":"Tom","kind":"g","won":false,"visits":[]}]','raumspiel-0001');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[0,0]', 'Online: Meldet nur einer, zählt es nicht');
select pg_temp.spiel('online-tom-01','T','x01',400,30,false,'[{"name":"Lena","kind":"g","won":true,"visits":[]}]','raumspiel-0001');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[1,0]' and pg_temp.l('T')->'freunde'->0->'bil' = '[0,1]', 'Online: Beide gemeldet, zählt sofort und auf beiden Seiten gleich');
select pg_temp.spiel('online-lena-2','L','cricket',0,30,true,'[{"name":"Tom","kind":"g","visits":[]}]','raumspiel-0002'), pg_temp.spiel('online-tom-02','T','cricket',0,30,true,'[{"name":"Lena","kind":"g","visits":[]}]','raumspiel-0002');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[1,0]', 'Online: Wollen beide gewonnen haben, zählt es nicht');
select pg_temp.spiel('online-tom-1b','T','x01',400,30,false,'[{"name":"Lena","kind":"g","visits":[]}]','raumspiel-0001');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[1,0]', 'Online: Doppelt gemeldet zählt einmal');
select pg_temp.spiel('online-tom-03','T','x01',501,30,true,'[{"name":"Lena","kind":"g","visits":[]}]','raumspiel-0003');
select pg_temp.ok(pg_temp.l('T')->'freunde'->0->'bil' = '[0,1]', 'Einen Sieg allein erfinden geht nicht');
-- Ein Dritter aus dem Raum kennt die Nummer und will sich Toms Niederlage als Sieg holen
select pg_temp.spiel('online-lena-4','L','x01',501,30,true,'[{"name":"Tom","kind":"g","visits":[]}]','raumspiel-0004'), pg_temp.spiel('online-tom-04','T','x01',400,30,false,'[{"name":"Lena","kind":"g","visits":[]}]','raumspiel-0004');
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[2,0]', 'Noch ein Online-Spiel zählt');
select pg_temp.frag('X','Tom'), pg_temp.sagt('T','ja'), pg_temp.spiel('online-xav-04','X','x01',501,30,true,'[{"name":"Tom","kind":"g","visits":[]}]','raumspiel-0004');
select pg_temp.ok(pg_temp.l('X')->'freunde'->0->'bil' = '[0,0]' and (select bool_and(e->'bil' = '[0,1]') from jsonb_array_elements(pg_temp.l('T')->'freunde') e where e->>'name' = 'Lena'), 'Ein Dritter erschleicht mit der Nummer keinen Sieg');
select public.freund_ende((select (e->>'id')::uuid from jsonb_array_elements(pg_temp.l('X')->'freunde') e));
reset role;
do $$ declare m uuid; begin insert into public.matches(client_id,created_by,mode) values('station-0001',pg_temp.k('L'),'x01') returning id into m;
  insert into public.match_players(match,idx,player,name,kind,won,summary) values(m,0,pg_temp.k('L'),'Lena','p',false,'{"pts":400,"multi":true}'),(m,1,pg_temp.k('T'),'Tom','p',true,'{"pts":501,"multi":true}');
  insert into public.matches(client_id,created_by,mode) values('station-0002',pg_temp.k('L'),'x01') returning id into m;
  insert into public.match_players(match,idx,player,name,kind,won,summary) values(m,0,pg_temp.k('L'),'Lena','p',false,'{"pts":0,"multi":true}'),(m,1,pg_temp.k('T'),'Tom','p',true,'{"pts":501,"multi":true}');
  insert into public.matches(client_id,created_by,mode) values('station-0003',pg_temp.k('L'),'x01') returning id into m;
  insert into public.match_players(match,idx,player,name,kind,won,summary) values(m,0,pg_temp.k('L'),'Lena','p',false,'{"pts":9,"multi":true}'),(m,1,pg_temp.k('T'),'Tom','p',true,'{"pts":501,"multi":true}'),(m,2,null,'Gast','g',false,'{"pts":9,"multi":true}'); end $$;
set role authenticated;
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'bil' = '[1,1]', 'An einem Gerät: zu zweit zählt, ohne Treffer oder zu dritt nicht');

-- Duelle: Werte nur aus genau diesen Spielen
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'du' = '{"n":2,"c":0,"ich":{"x":1,"p":501,"d":30,"da":10,"dh":3,"v":1,"h":100,"l":null},"er":{"x":1,"p":400,"d":30,"da":10,"dh":3,"v":1,"h":100,"l":null}}', 'Duelle: nur gemeinsame Spiele, sofort, Legs leer, solange sie fehlen');
select pg_temp.ok(pg_temp.l('T')->'freunde'->0->'du'->'ich' = pg_temp.l('L')->'freunde'->0->'du'->'er' and pg_temp.l('T')->'freunde'->0->'du'->'er' = pg_temp.l('L')->'freunde'->0->'du'->'ich', 'Duelle: beide sehen dasselbe, nur gespiegelt');
reset role;
do $$ declare m uuid; begin insert into public.matches(client_id,created_by,mode) values('station-0004',pg_temp.k('L'),'cricket') returning id into m;
  insert into public.match_players(match,idx,player,name,kind,won,summary) values(m,0,pg_temp.k('L'),'Lena','p',true,'{"marks":30,"pts":200,"v180":5,"hico":170,"legsw":3,"multi":true}'),(m,1,pg_temp.k('T'),'Tom','p',false,'{"marks":20,"pts":90,"legsw":2,"multi":true}'); end $$;
set role authenticated;
select pg_temp.ok((select d->>'n' = '3' and d->>'c' = '1' and d->'ich'->>'x' = '1' and d->'ich'->>'v' = '1' and d->'ich'->>'h' = '100' and d->'ich'->'l' = 'null' from (select pg_temp.l('L')->'freunde'->0->'du' d) q), 'Cricket zählt als Spiel, nicht bei Schnitt, 180er und Finish, und fehlt nur ein Spiel, bleiben die Legs leer');
reset role; create temp table alt as select match, idx, summary from public.match_players; update public.match_players set summary = summary || '{"legsw":2}' where not summary ? 'legsw'; set role authenticated;
select pg_temp.ok((select d->'ich'->>'l' = '7' and d->'er'->>'l' = '6' from (select pg_temp.l('L')->'freunde'->0->'du' d) q) and pg_temp.l('L')->'freunde'->0->'bil' = '[2,1]', 'Legs: aus allen gemeinsamen Spielen, auch Cricket');
reset role; update public.match_players p set summary = a.summary from alt a where a.match = p.match and a.idx = p.idx; delete from public.matches where client_id = 'station-0004'; set role authenticated;

-- Profil: erst nach dem eigenen Ja, nur für Freunde
create function pg_temp.pr(n text, i int default 0) returns jsonb language plpgsql as $$ declare q uuid := (pg_temp.l(n)->'freunde'->i->>'id')::uuid; begin return public.freund_profil(q); end $$;
reset role; insert into merk select 'f0', id from public.freunde;
insert into public.player_achievements(player, ach, at) select pg_temp.k('T'), id, now() - interval '3 days' from public.achievements where id not in (select ach from public.player_achievements where player = pg_temp.k('T')) order by sort, id limit 2;
insert into public.player_achievements(player, ach, at) select pg_temp.k('T'), id, now() from public.achievements where id not in (select ach from public.player_achievements where player = pg_temp.k('T')) order by sort, id limit 1;
insert into public.inventory(player, item, acquired) select pg_temp.k('T'), id, now() - interval '3 days' from public.items where price > 0 order by id limit 3;
insert into public.inventory(player, item, acquired) select pg_temp.k('T'), id, now() from public.items where price > 0 order by id offset 3 limit 1; set role authenticated;
select pg_temp.ok(pg_temp.l('T')->'zeig' = 'null' and pg_temp.l('L')->'freunde'->0->'zeigt' = 'false' and pg_temp.pr('L') = '{"zu":true}', 'Nie gefragt heißt Nein: kein Level, keine Erfolge, keine Skins');
select pg_temp.bin('T'); select public.freund_zeigen(false);
select pg_temp.ok(pg_temp.pr('L') = '{"zu":true}' and pg_temp.l('L')->'freunde'->0->'zeigt' = 'false' and pg_temp.l('T')->'zeig' = 'false', 'Abgelehnt sieht genauso aus wie nie gefragt');
select pg_temp.bin('L'); select public.freund_zeigen(true); select pg_temp.ok(pg_temp.pr('L') = '{"zu":true}', 'Lenas Ja öffnet nur ihr eigenes Profil');
select pg_temp.bin('T'); select public.freund_zeigen(true);
select pg_temp.ok(pg_temp.l('L')->'freunde'->0->'zeigt' = 'true' and (select array_agg(k order by k) from jsonb_object_keys(pg_temp.pr('L')) k) = array['ach','eq','level','own'], 'Nach dem Ja: Level, Erfolge, Skins, mehr nicht');
select pg_temp.ok(jsonb_array_length(pg_temp.pr('L')->'ach') = 2 and jsonb_array_length(pg_temp.pr('L')->'own') = 3 and pg_temp.pr('L')::text !~ '20[0-9][0-9]-|coins|price|xp|mail', 'Ohne Datum, Münzen und Preise. Was heute dazukam, fehlt noch');
select pg_temp.bin('F'); select pg_temp.ok(public.freund_profil((select id from merk where k='f0')) ? 'error' and public.freund_profil(null) ? 'error', 'Ein Fremder kommt auch mit der Nummer nicht an das Profil');
select pg_temp.ok(public.freund_zeigen(null) ? 'error' and pg_temp.l('L')->'zeig' = 'true', 'Leere Antwort ändert nichts');
select pg_temp.bin('T'); select public.freund_zeigen(false); select pg_temp.ok(pg_temp.pr('L') = '{"zu":true}', 'Abgeschaltet gilt sofort'); select pg_temp.bin('T'); select public.freund_zeigen(true);
reset role; delete from merk where k = 'f0'; set role authenticated;

-- Freunde von Freunden. Lena und Tom sind Freunde, Tom hat dazu Bodo und Gerda, Gerda ist auch mit Lena befreundet, Xaver hat nur Bodo
create function pg_temp.kreis(n text, an boolean) returns void language plpgsql as $$ begin perform pg_temp.bin(n); perform public.freund_kreis_zeigen(an); end $$;
create function pg_temp.wen(n text) returns text language plpgsql as $$ begin perform pg_temp.bin(n); return coalesce((select string_agg((e->>'name') || '/' || (select string_agg(u, '+' order by u) from jsonb_array_elements_text(e->'ueber') u), ',' order by o) from jsonb_array_elements(public.freunde_kreis()->'l') with ordinality q(e, o)),''); end $$;
create function pg_temp.fl(n text, wer text) returns jsonb language plpgsql as $$ declare q uuid := (select (e->>'id')::uuid from jsonb_array_elements(pg_temp.l(n)->'freunde') e where e->>'name' = wer); begin return public.freund_liste(q); end $$;
reset role; insert into merk select 'k0', id from public.freunde;
insert into public.freunde(a, b) select least(pg_temp.k(p),pg_temp.k(q)), greatest(pg_temp.k(p),pg_temp.k(q)) from (values ('T','B'),('T','G'),('L','G'),('X','B')) v(p,q); set role authenticated;
select pg_temp.ok(pg_temp.wen('L') = '' and pg_temp.fl('L','Tom') = '{"zu":true}' and pg_temp.l('L')->'kreis' = 'null', 'Kreis: nie gefragt heißt Nein');
select pg_temp.kreis('T', false); select pg_temp.ok(pg_temp.fl('L','Tom') = '{"zu":true}', 'Kreis: abgelehnt sieht genauso aus');
select pg_temp.kreis('T', true); select pg_temp.ok(pg_temp.wen('L') = '' and pg_temp.fl('L','Tom') = '{"l":[]}', 'Kreis: Toms Ja allein verrät niemanden, auch keine Zahl');
select pg_temp.kreis('T', false); select pg_temp.kreis('B', true); select pg_temp.kreis('G', true); select pg_temp.ok(pg_temp.wen('L') = '' and pg_temp.fl('L','Tom') = '{"zu":true}', 'Kreis: ohne Toms Ja ist Bodo nicht zu sehen, obwohl er zustimmt');
select pg_temp.kreis('T', true); select pg_temp.ok(pg_temp.wen('L') = 'Bodo/Tom' and pg_temp.namen(pg_temp.fl('L','Tom')->'l') = 'Bodo,Gerda', 'Kreis: beide Ja, Bodo über Tom, gemeinsame Freunde nur in Toms Liste');
select pg_temp.ok((select bool_and(k in ('name','av','eq','ueber')) from jsonb_array_elements(public.freunde_kreis()->'l') e, jsonb_object_keys(e) k) and public.freunde_kreis()::text !~ '0000-4000-8000|geheim|mail', 'Kreis: nur Name, Figur und über wen, keine Nummern');
select pg_temp.ok(pg_temp.wen('B') = 'Gerda/Tom' and pg_temp.wen('X') = 'Tom/Bodo' and pg_temp.fl('B','Tom')::text !~ 'Lena', 'Kreis: Lena hat nicht zugestimmt und steht nirgends');
select pg_temp.kreis('X', true); select pg_temp.ok(pg_temp.wen('L') = 'Bodo/Tom', 'Kreis: nur eine Ecke weit, Xaver ist zu weit weg');
select pg_temp.kreis('L', true); select pg_temp.ok(pg_temp.wen('B') = 'Lena/Tom,Gerda/Tom' or pg_temp.wen('B') = 'Gerda/Tom,Lena/Tom', 'Kreis: nach Lenas Ja sieht Bodo sie'); select pg_temp.ok(public.freund_liste((pg_temp.l('L')->'freunde'->0->>'id')::uuid)::text !~ '"Lena"', 'Kreis: sich selbst sieht man nie');
reset role; insert into public.freunde(a, b) values (least(pg_temp.k('G'),pg_temp.k('B')), greatest(pg_temp.k('G'),pg_temp.k('B'))),(least(pg_temp.k('T'),pg_temp.k('F')), greatest(pg_temp.k('T'),pg_temp.k('F'))); set role authenticated; select pg_temp.kreis('F', true);
select pg_temp.ok(pg_temp.wen('L') = 'Bodo/Gerda+Tom,Fremd/Tom', 'Kreis: jeder einmal, mehr Verbindungen zuerst');
-- Level nur bei Leuten, die auch meine Freunde sind und es zeigen. Bodo und Gerda zeigen es, mit Bodo ist Lena nicht befreundet
create function pg_temp.lv(wo jsonb) returns text language sql as $$ select string_agg((e->>'name') || case when e ? 'level' then '+' else '-' end, ',' order by e->>'name') from jsonb_array_elements(wo) e $$;
select pg_temp.bin('B'); select public.freund_zeigen(true); select pg_temp.bin('G'); select public.freund_zeigen(true);
select pg_temp.bin('L'); select pg_temp.ok(jsonb_array_length(public.freunde_kreis()->'l') = 2 and public.freunde_kreis()::text !~ 'level', 'Kreis: bei Freunden von Freunden nie ein Level, auch wenn sie es Freunden zeigen');
select pg_temp.ok(pg_temp.lv(pg_temp.fl('L','Tom')->'l') = 'Bodo-,Fremd-,Gerda+', 'Liste: Level nur bei der gemeinsamen Freundin, beim Fremden nicht');
select pg_temp.bin('B'); select public.freund_zeigen(false); select pg_temp.bin('G'); select public.freund_zeigen(false); select pg_temp.ok(pg_temp.fl('L','Tom')::text !~ 'level', 'Liste: Level wieder aus, sofort weg');
-- Blockiert, egal von wem: beide sehen sich nicht mehr, die anderen schon
reset role; insert into public.freund_block(von, wen) values (pg_temp.k('F'), pg_temp.k('L')); set role authenticated;
select pg_temp.ok(pg_temp.wen('L') = 'Bodo/Gerda+Tom' and pg_temp.fl('L','Tom')::text !~ 'Fremd' and pg_temp.wen('F') !~ 'Lena' and pg_temp.fl('F','Tom')::text !~ 'Lena' and pg_temp.wen('G') ~ 'Fremd', 'Kreis: Blockierte sehen sich gegenseitig nicht, andere schon');
-- Nur Freunde, und nur solange
reset role; insert into merk select 'k1', id from public.freunde where a = least(pg_temp.k('T'),pg_temp.k('B')) and b = greatest(pg_temp.k('T'),pg_temp.k('B')); set role authenticated;
select pg_temp.bin('L'); select pg_temp.ok(public.freund_liste((select id from merk where k='k1')) ? 'error' and public.freund_liste(null) ? 'error', 'Kreis: mit fremder Nummer kommt man an keine Liste');
select pg_temp.bin('B'); select public.freund_ende((select id from merk where k='k1')); select pg_temp.ok(public.freund_liste((select id from merk where k='k1')) ? 'error' and pg_temp.wen('L') = 'Bodo/Gerda', 'Kreis: nach dem Ende sofort zu, auch die Verbindung über Tom');
select pg_temp.kreis('B', false); select pg_temp.ok(pg_temp.wen('L') = '' and pg_temp.fl('L','Gerda')::text !~ 'Bodo', 'Kreis: abgeschaltet gilt sofort');
select pg_temp.bin('L'); select pg_temp.ok(public.freund_kreis_zeigen(null) ? 'error' and pg_temp.l('L')->'kreis' = 'true', 'Kreis: leere Antwort ändert nichts');
select pg_temp.verboten(format('select * from public._freund_sicht(%L,%L)', pg_temp.k('L'), pg_temp.k('T')), 'Innere Funktion: wer sichtbar ist'); select pg_temp.verboten(format('select public._freund_karte(%L,%L)', pg_temp.k('L'), pg_temp.k('T')), 'Innere Funktion: Karte');
-- Höchstens 50
reset role; insert into auth.users(id,aud,role,email) select ('00000000-0000-4000-8000-0000000a'||lpad(i::text,4,'0'))::uuid,'authenticated','authenticated','v'||i||'@spieler.invalid' from generate_series(1,60) i;
do $$ declare i int; u uuid; begin for i in 1..60 loop u := ('00000000-0000-4000-8000-0000000a'||lpad(i::text,4,'0'))::uuid; perform set_config('request.jwt.claim.sub', u::text, false); perform public.create_profile('Viele'||i, '{"skin":1}', '4711', 'sh_black'); insert into public.freunde(a,b) values (least(u,pg_temp.k('G')), greatest(u,pg_temp.k('G'))); insert into public.freund_kreis values (u, true); end loop; end $$;
set role authenticated; select pg_temp.bin('L'); select pg_temp.ok(jsonb_array_length(public.freunde_kreis()->'l') = 50, 'Kreis: höchstens 50 Personen');
reset role; delete from auth.users where email like 'v%@spieler.invalid'; delete from public.freund_block; delete from public.freund_kreis; delete from public.freunde where id not in (select id from merk where k = 'k0'); delete from merk where k in ('k0','k1'); set role authenticated;

-- Beenden
reset role; insert into merk select 'fr', id from public.freunde; set role authenticated;
select pg_temp.bin('F'); select public.freund_ende((select id from merk where k='fr'), true);
select pg_temp.ok(jsonb_array_length(pg_temp.l('L')->'freunde') = 1 and jsonb_array_length(pg_temp.l('F')->'block') = 0, 'Ein Fremder beendet nichts und blockiert so niemanden');
create temp table lk(k text primary key, c text);
select pg_temp.bin('L'); insert into lk select 'alt', public.freund_link()->>'code';
select pg_temp.bin('L'); select public.freund_ende((select id from merk where k='fr'));
select pg_temp.ok(jsonb_array_length(pg_temp.l('L')->'freunde') = 0 and jsonb_array_length(pg_temp.l('T')->'freunde') = 0, 'Beendet: sofort ist für beide nichts mehr zu sehen');
select pg_temp.bin('L'); select pg_temp.ok(public.freund_profil((select id from merk where k='fr')) ? 'error', 'Beendet: auch das Profil ist zu');
select pg_temp.bin('T'); select pg_temp.ok(public.freund_ende((select id from merk where k='fr'), true) ? 'error' and public.freund_ende((select id from merk where k='fr')) = '{"ok":true}' and jsonb_array_length(pg_temp.l('T')->'block') = 0, 'Schon beendet: Blockieren sagt ehrlich, dass niemand blockiert ist');
select pg_temp.bin('T'); select pg_temp.ok(public.freund_link_ja((select c from lk where k='alt')) ? 'error', 'Mit einem alten Link kommt Tom nicht wieder herein');

-- Link
select pg_temp.bin('L'); insert into lk select 'neu', public.freund_link()->>'code';
select pg_temp.ok((select length(c) from lk where k='neu') = 64 and public.freund_link_zeig((select c from lk where k='neu')) ? 'error', 'Der eigene Link geht nicht');
select pg_temp.bin('T'); select pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(public.freund_link_zeig((select c from lk where k='neu'))) k) = array['av','eq','name'] and jsonb_array_length(pg_temp.l('T')->'freunde') = 0, 'Ansehen zeigt nur Name und Figur und verbindet nicht');
select pg_temp.ok(public.freund_link_ja((select c from lk where k='neu')) = '{"ok":true}' and pg_temp.namen(pg_temp.l('L')->'freunde') = 'Tom', 'Zugestimmt: sofort Freunde');
select pg_temp.bin('F'); select pg_temp.ok(public.freund_link_ja((select c from lk where k='neu')) ? 'error' and public.freund_link_zeig('quatsch') ? 'error' and public.freund_link_ja(null) ? 'error', 'Ein Link gilt für eine Person, Quatsch gilt nie');
select pg_temp.bin('L'); insert into lk select 'spaet', public.freund_link()->>'code'; reset role; select pg_temp.ok((select count(*) from public.freund_links where encode(code,'hex') in (select c from lk)) = 0, 'Der Code selbst ist nicht gespeichert');
update public.freund_links set bis = now() - interval '1 second'; set role authenticated;
select pg_temp.bin('F'); select pg_temp.ok(public.freund_link_ja((select c from lk where k='spaet')) ? 'error', 'Nach 7 Tagen gilt er nicht mehr');

-- Blockieren
select pg_temp.bin('L'); insert into lk select 'block', public.freund_link()->>'code';
select pg_temp.ok(public.freund_ende((pg_temp.l('L')->'freunde'->0->>'id')::uuid, true) = '{"ok":true}' and jsonb_array_length(pg_temp.l('T')->'freunde') = 0 and pg_temp.namen(pg_temp.l('L')->'block') = 'Tom', 'Lena blockiert Tom');
select pg_temp.ok(pg_temp.frag('T','Lena') = '{"ok":true}' and pg_temp.namen(pg_temp.l('T')->'aus') = 'Lena' and jsonb_array_length(pg_temp.l('T')->'block') = 0 and jsonb_array_length(pg_temp.l('L')->'ein') = 0, 'Tom merkt nichts, seine Anfrage kommt nicht an');
select pg_temp.bin('T'); select pg_temp.ok(public.freund_link_ja((select c from lk where k='block')) ? 'error', 'Auch über einen Link nicht');
insert into lk select 'tom', public.freund_link()->>'code'; select pg_temp.bin('L'); select pg_temp.ok(public.freund_link_zeig((select c from lk where k='tom'))->>'error' like '%blockiert%' and pg_temp.frag('L','Tom')->>'error' like '%blockiert%', 'Lena erfährt, dass sie ihn selbst blockiert hat');
select pg_temp.bin('T'); select public.freund_frei((pg_temp.l('L')->'block'->0->>'id')::uuid) from (select pg_temp.bin('T')) q where false;
reset role; insert into merk select 'bl', id from public.freund_block; set role authenticated;
select pg_temp.bin('T'); select public.freund_frei((select id from merk where k='bl')); select pg_temp.ok(jsonb_array_length(pg_temp.l('L')->'block') = 1, 'Tom hebt die Sperre nicht selbst auf');
select pg_temp.bin('L'); select public.freund_frei((select id from merk where k='bl')); select pg_temp.ok(jsonb_array_length(pg_temp.l('L')->'block') = 0 and jsonb_array_length(pg_temp.l('L')->'ein') = 0, 'Lena hebt sie auf');
-- Wer eine Anfrage bekommt, kann gleich blockieren
select pg_temp.frag('B','Gerda'); select pg_temp.ok(pg_temp.sagt('G','block') = '{"ok":true}' and pg_temp.namen(pg_temp.l('G')->'block') = 'Bodo' and pg_temp.namen(pg_temp.l('B')->'aus') = 'Gerda', 'Aus der Anfrage heraus blockieren, der andere sieht nichts davon');

-- Beide fragen sich gegenseitig
select pg_temp.frag('X','Bodo'); select pg_temp.ok(pg_temp.frag('B','Xaver') = '{"ok":true,"freund":true}' and pg_temp.namen(pg_temp.l('X')->'freunde') = 'Bodo', 'Wollen es beide, sind sie gleich Freunde');
-- Gelöschtes Konto
select pg_temp.frag('F','Bodo'); reset role; delete from auth.users where id = pg_temp.k('B'); set role authenticated;
select pg_temp.ok(jsonb_array_length(pg_temp.l('X')->'freunde') = 0 and jsonb_array_length(pg_temp.l('G')->'block') = 0, 'Konto gelöscht: bei Freunden und Blockierten verschwunden');
select pg_temp.ok(pg_temp.namen(pg_temp.l('F')->'aus') = 'Bodo', 'Wer noch wartet, merkt am Warten nicht, dass es das Konto nicht mehr gibt');
select pg_temp.bin('B'); select pg_temp.verboten('select public.freunde_liste()', 'Das gelöschte Konto selbst kommt nicht mehr herein');

-- Grenzen am Tag
do $$ declare r jsonb; i int; begin for i in 1..12 loop r := pg_temp.frag('G','Name'||i); if (i <= 10) <> (r = '{"ok":true}'::jsonb) then raise exception 'FEHLER Tagesgrenze bei %: %', i, r; end if; end loop; raise notice 'ok   Zehn Anfragen am Tag, dann ist Schluss'; end $$;
select pg_temp.bin('G'); select pg_temp.ok(public.freund_link() ? 'error', 'Links zählen mit');
reset role; update public.freund_zaehler set tag = tag - 1; set role authenticated; select pg_temp.ok(pg_temp.frag('G','Morgen') = '{"ok":true}', 'Am nächsten Tag geht es weiter');
do $$ declare i int; r jsonb; begin for i in 1..9 loop perform pg_temp.frag('G','Mehr'||i); end loop; end $$;
reset role; update public.freund_zaehler set tag = tag - 1; set role authenticated; select pg_temp.ok(pg_temp.frag('G','Zuviel')->>'error' like '%20%', 'Mehr als 20 offene Anfragen gehen nicht');
-- Ohne Anmeldung
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select pg_temp.verboten('select public.'||f, 'Ohne Anmeldung: '||f) from unnest(array['freunde_liste()','freund_frage(''Lena'')','freund_link()','freund_link_zeig(''x'')','freund_zeigen(true)','freund_profil(null)','freund_kreis_zeigen(true)','freund_liste(null)','freunde_kreis()']) f;
reset role;
-- Rückweg
\ir freundesfreunde_zurueck.sql
select set_config('request.jwt.claim.sub', pg_temp.k('L')::text, false); set role authenticated;
select pg_temp.ok(not (public.freunde_liste() ? 'kreis') and public.freunde_liste() ? 'zeig' and (select count(*) from pg_proc where pronamespace='public'::regnamespace and proname in ('freund_liste','freunde_kreis','freund_kreis_zeigen','_freund_sicht','_freund_karte')) = 0, 'Rückweg nur für Freunde von Freunden: das Profil läuft weiter'); reset role;
\ir freund_profil_zurueck.sql
select set_config('request.jwt.claim.sub', pg_temp.k('L')::text, false); set role authenticated;
select pg_temp.ok(not (public.freunde_liste() ? 'zeig') and (select count(*) from pg_proc where pronamespace='public'::regnamespace and proname in ('freund_profil','freund_zeigen','_freund_duelle')) = 0 and (select count(*) from pg_proc where proname = '_freund_bilanz') = 1, 'Rückweg nur für das Profil: Freunde läuft wie vorher weiter');
select pg_temp.verboten(format('select * from public._freund_bilanz(%L,array[%L]::uuid[])', pg_temp.k('L'), pg_temp.k('T')), 'Und die innere Funktion ist wieder zu'); reset role;
\ir freunde_zurueck.sql
alter policy "profiles lesen" on public.profiles using (true); alter policy "inventar lesen" on public.inventory using (true); alter policy "erfolge lesen" on public.player_achievements using (true);
select pg_temp.ok((select count(*) from pg_class where relnamespace='public'::regnamespace and relname like 'freund%') = 0 and (select count(*) from pg_proc where pronamespace='public'::regnamespace and proname ~ '^_?freund') = 0, 'Rückweg räumt alles weg');
select pg_temp.ok((select count(*) from public.matches) > 0 and (select count(*) from public.profiles) = 5, 'Spiele und Konten bleiben');
