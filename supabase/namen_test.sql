-- Prüft im Nachbau die Namensprüfung. Aufruf: supabase/nachbau.sh namen_test.sql
-- Die Wörter hier sind harmloser Ersatz. Die echte Liste steht nur in der Datenbank und gehört nicht ins Repo
\pset tuples_only on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if b is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
create function pg_temp.ich(u uuid) returns void language sql as $$ select set_config('request.jwt.claim.sub',u::text,false) $$;
create function pg_temp.profil(n text) returns text language plpgsql as $$ begin return public.create_profile(n,'{"skin":2}','4711','sh_black')->>'username'; exception when raise_exception then return 'NEIN '||sqlerrm; end $$;
insert into auth.users(id,email) values('00000000-0000-4000-8000-0000000000c1','c1@probe.invalid'),('00000000-0000-4000-8000-0000000000c2','c2@probe.invalid');
-- Ein Konto aus der Zeit vor den Regeln
insert into public.profiles(id,username) values('00000000-0000-4000-8000-0000000000c1','Al');
insert into public.namen_sperre(wort,art) values('kartoffel','teil'),('gurke','wort'),('chef','ganz'),('chef7','ganz'),('4711','zahl'),('♣','zeichen'),('kartoffelmann','frei'),('gemuese','teil'),('max7','ganz');
insert into public.namen_sperre values('waechter','wort',true);
do $$ declare r record; m text; begin
  for r in select * from (values
    ('Kartoffel',false),('kartoffel',false),('K4rt0ffel',false),('K.a.r.t.o.ffel',false),('Ka r toffel',false),('Kaartoffell',false),('Kar-toffel',false),('Die Kartoffel',false),('DieKartoffeln',false),('Кartоffеl',false),('ＫＡＲＴＯＦＦＥＬ',false),('Kärtöffel',false),('K*rtoffel',false),('Kartoffel88',false),
    ('Gurke',false),('G.u.r.k.e',false),('G u r k e',false),('Gurk3',false),('GurkeMax',false),('Max Gurke',false),('Gurke 88',false),('Gemüse',false),('Gemuese',false),
    ('Waechter',false),('Wächter Max',false),('Chef',false),('Ch3f 1',false),('Chef7',false),('Max4711',false),('47-11 Max',false),('Max ♣',false),
    ('Kartofel',true),('Kartoffelmann',true),('Kartoffelmann 2',true),('Gurkenmann',true),('Gurkel',true),('Chef Koch',true),('Max88',true),('Max 88',true),('Max471',true),('Rolf',true),('Jürgen',true),('Şahin',true),('Иван',true),('O''Neil',true),
    ('Abc',true),('aaa',false),('AaA',false),('a.a.a',false),('123',false),('1a2',false),('...',false)) v(n,gut) loop
    m := public._name_fehler(r.n);
    perform pg_temp.ok(case when r.gut then m is null else m = 'Dieser Name geht nicht. Nimm bitte einen anderen.' end, r.n||case when r.gut then ' darf' else ' geht nicht' end);
  end loop; end $$;
select pg_temp.ok(public._name_fehler(n) = 'Der Name braucht mindestens 3 Zeichen.', 'zu kurz: '||coalesce(n,'(leer)')) from unnest(array['Al','a','',null]) n;
select pg_temp.ok(public._name_fehler('Abcdefghijklmnopq') = 'Der Name darf höchstens 16 Zeichen haben.', 'zu lang');

select pg_temp.ich('00000000-0000-4000-8000-0000000000c1');
select pg_temp.ok(pg_temp.profil('Al') = 'Al', 'Altes Konto behält den kurzen Namen');
select pg_temp.ok((select avatar->>'skin' from public.profiles where username='Al') = '2', 'und speichert die Figur');
select pg_temp.ok(pg_temp.profil('Kartoffel') = 'NEIN Dieser Name geht nicht. Nimm bitte einen anderen.' and exists(select 1 from public.profiles where username='Al'), 'Umbenennen auf einen gesperrten Namen geht nicht');
select pg_temp.ok(pg_temp.profil(E'Gur\u00ADke') like 'NEIN %' and pg_temp.profil(E'Gur\u200Bke') like 'NEIN %', 'Unsichtbare Zeichen helfen nicht');
select pg_temp.ok(pg_temp.profil('Alfred') = 'Alfred', 'Umbenennen auf einen guten Namen geht');
select pg_temp.ok(pg_temp.profil('Al') like 'NEIN Der Name braucht%', 'Zurück zum kurzen Namen geht nicht mehr');
select pg_temp.ich('00000000-0000-4000-8000-0000000000c2');
select pg_temp.ok(pg_temp.profil('Bo') like 'NEIN Der Name braucht%' and pg_temp.profil('Gurke') like 'NEIN Dieser%', 'Neues Profil: beides abgelehnt');
select pg_temp.ok(not exists(select 1 from public.profiles where id='00000000-0000-4000-8000-0000000000c2'), 'dabei entsteht kein Profil');

do $$ declare v bigint := (select count(*) from auth.users); r jsonb; begin
  r := public.register_account('Kartoffel','geheim7','k@probe.invalid'); perform pg_temp.ok(r->>'error' = 'Dieser Name geht nicht. Nimm bitte einen anderen.', 'Registrieren: gesperrter Name');
  r := public.register_account('Bo','geheim7','k@probe.invalid'); perform pg_temp.ok(r->>'error' = 'Der Name braucht mindestens 3 Zeichen.', 'Registrieren: zu kurz');
  for r in select to_jsonb(x) from unnest(array['ab'||chr(12644), 'a'||chr(4448)||'bc', chr(65440)||'Emil', 'Em'||chr(4447)||'il']) x loop
    perform pg_temp.ok(public.register_account(r#>>'{}','geheim7','k@probe.invalid')->>'error' like 'Bitte nur Buchstaben%', 'Registrieren: unsichtbares Zeichen '||ascii(regexp_replace(r#>>'{}','[a-zA-Z]','','g'))); end loop;
  perform pg_temp.ok((select count(*) from auth.users) = v, 'dabei entsteht kein Konto');
  r := public.register_account('Berta','geheim7','k@example.com'); perform pg_temp.ok(r->>'email' = 'k@example.com', 'Registrieren mit gutem Namen geht'); end $$;
-- Die Bremse je Adresse: Gesperrte Namen zählen mit, nach 20 in der Stunde ist Schluss, auch für gute Namen. Eine falsche Form kostet nichts und zählt nicht
do $$ declare r jsonb; i int; begin
  perform set_config('request.headers','{"cf-connecting-ip":"203.0.113.7"}',true); delete from public.signup_log;
  for i in 1..30 loop perform public.register_account('Bo','geheim7'); end loop;
  perform pg_temp.ok((select count(*) from public.signup_log) = 0, 'Bremse: zu kurze Namen zählen nicht');
  for i in 1..20 loop r := public.register_account('Kartoffel','geheim7'); perform 1/(r->>'error' like 'Dieser Name%')::int; end loop;
  perform pg_temp.ok((select count(*) from public.signup_log where art = 'treffer' and ip is not null) = 20, 'Bremse: gesperrte Namen werden gezählt');
  r := public.register_account('Kartoffel','geheim7'); perform pg_temp.ok(r->>'error' like 'Gerade zu viele%', 'Bremse: nach 20 ist Schluss, die Liste antwortet nicht mehr');
  r := public.register_account('Emil','geheim7'); perform pg_temp.ok(r->>'error' like 'Gerade zu viele%', 'Bremse: das gilt dann auch für gute Namen');
  perform pg_temp.ok((select count(*) from public.signup_log) = 20, 'Bremse: danach wächst die Tabelle nicht weiter');
  perform set_config('request.headers','{"cf-connecting-ip":"203.0.113.8"}',true);
  r := public.register_account('Kartoffel','geheim7'); perform pg_temp.ok(r->>'error' like 'Dieser Name%', 'Bremse: andere Adressen trifft es nicht');
  perform set_config('request.headers','',true); delete from public.signup_log; end $$;

-- Trikot: Muster wie aus js/trikot.js, Fassung 1 und 2. Die Nummer ist Feld 15
create function pg_temp.tr(n text, z text default '') returns text language sql as $$ select '1|1f4fb4|f7f4ec|14224d|uni|v|1|schild|schlaegel|f7f4ec|1f4fb4|f7f4ec|1f4fb4|0|'||z||'|'||n $$;
create function pg_temp.tr2(n text, z text default '') returns text language sql as $$ select '2|1f4fb4|f7f4ec|14224d|uni|v|1|schild|schlaegel|f7f4ec|1f4fb4|f7f4ec|1f4fb4|0|'||z||'||||||||'||n $$;
create function pg_temp.av() returns jsonb language sql volatile as $$ select avatar from public.profiles where id = auth.uid() $$;
select pg_temp.ich('00000000-0000-4000-8000-0000000000c1');
select public.create_profile('Alfred', jsonb_build_object('skin',4,'tr',pg_temp.tr('Kartoffel','7'),'ts',jsonb_build_array(pg_temp.tr('ALFRED'),pg_temp.tr2('K4rt0ffel'),''),'ju','fist,,,,'), null, 'sh_black') is not null;
select pg_temp.ok(pg_temp.av() = jsonb_build_object('skin',4,'tr',pg_temp.tr('','7'),'ts',jsonb_build_array(pg_temp.tr('ALFRED'),pg_temp.tr2(''),''),'ju','fist,,,,'), 'Trikot über create_profile: nur der gesperrte Name wird geleert, alles andere bleibt');
set role authenticated;
update public.profiles set avatar = jsonb_build_object('skin',5,'tr',pg_temp.tr2('Gurke','12'),'ts',jsonb_build_array(pg_temp.tr('Gur|Gurke'),pg_temp.tr('Berta'))) where id = auth.uid();
reset role;
select pg_temp.ok(pg_temp.av() = jsonb_build_object('skin',5,'tr',pg_temp.tr2('','12'),'ts',jsonb_build_array(pg_temp.tr('Gur|'),pg_temp.tr('Berta'))), 'Trikot über direktes Schreiben: genauso');
select pg_temp.ok(public._trikot_sauber(t) = case when gut then t else left(t, length(t) - length(substring(t from '[^|]*$'))) end, 'Trikot „'||t||'“') from (values
  (pg_temp.tr('Wächter'),true),(pg_temp.tr('Al'),true),(pg_temp.tr('X'),true),(pg_temp.tr(''),true),(pg_temp.tr('Max','8'),true),(pg_temp.tr('Max','7'),false),(pg_temp.tr('47','11'),false),(pg_temp.tr('Kart_offel'),false),(pg_temp.tr('Gurke123456789'),false),(pg_temp.tr('Berta'),true),('Gurke',false),('',true)) v(t,gut);
select public.create_profile('Alfred', '{"tr":7,"ts":["a","b","c","d",3],"skin":1}', null, 'sh_black') is not null;
select pg_temp.ok(pg_temp.av() = '{"tr":7,"ts":["a","b","c"],"skin":1}', 'Kaputte Angaben stören nicht, mehr als drei Trikots gibt es nicht');
select pg_temp.ok(pg_temp.profil('Alfred') = 'Alfred', 'Figur ohne Trikot geht');
do $$ begin perform public.create_profile('Alfred', jsonb_build_object('ts',(select jsonb_agg(pg_temp.tr('Berta')) from generate_series(1,200))), null, 'sh_black'); raise exception 'FEHLER zu groß ging durch'; exception when check_violation then raise notice 'ok   Zu große Figur wird weiter abgelehnt'; end $$;

-- Geprüft wird jedes Trikot nur einmal: kein doppelter Lauf bei create_profile, und nichts für Trikots, die schon so gespeichert sind
do $$ declare w text; v text := pg_get_functiondef('public._trikot_sauber(text)'::regprocedure); n bigint;
begin
  create temp sequence zaehl; perform nextval('zaehl');
  -- Zählende Fassung an Stelle der echten, danach wieder zurück
  execute replace(v, 'begin'||chr(10), 'begin'||chr(10)||'  perform nextval(''pg_temp.zaehl'');'||chr(10));
  perform public.create_profile('Alfred', jsonb_build_object('skin',1,'tr',pg_temp.tr('Berta','3'),'ts',jsonb_build_array(pg_temp.tr('Emil'),pg_temp.tr('Anton'))), null, 'sh_black');
  n := currval('zaehl'); perform pg_temp.ok(n = 4, 'Drei neue Trikots über create_profile: jedes einmal geprüft ('||n-1||')');
  perform public.create_profile('Alfred', jsonb_build_object('skin',2,'tr',pg_temp.tr('Emil'),'ts',jsonb_build_array(pg_temp.tr('Berta','3'),pg_temp.tr('Anton'))), null, 'sh_black');
  update public.profiles set avatar = jsonb_set(avatar,'{skin}','6') where id = auth.uid();
  perform pg_temp.ok(currval('zaehl') = n, 'Hautton geändert, Trikots nur getauscht: nichts geprüft');
  perform public.create_profile('Alfred', jsonb_set(pg_temp.av(),'{tr}',to_jsonb(pg_temp.tr('Gurke'))), null, 'sh_black');
  perform pg_temp.ok(currval('zaehl') = n+1 and pg_temp.av()->>'tr' = pg_temp.tr('') and pg_temp.av()->'ts'->>0 = pg_temp.tr('Berta','3'), 'Ein neues Trikot: nur das wird geprüft und geleert');
  perform public.create_profile('Alfred', pg_temp.av()||jsonb_build_object('ts',jsonb_build_array(pg_temp.tr('Gurke'))), null, 'sh_black');
  perform pg_temp.ok(pg_temp.av()->'ts'->>0 = pg_temp.tr(''), 'Ein eben abgelehntes Trikot geht auch als gespeichertes nicht durch');
  execute v; end $$;
-- Neues Konto mit gesperrtem Trikotnamen: Dort prüft der erste Lauf
insert into auth.users(id,aud,role,email) values('00000000-0000-4000-8000-0000000000c9','authenticated','authenticated','c9@spieler.invalid');
select pg_temp.ich('00000000-0000-4000-8000-0000000000c9');
select public.create_profile('Neuling', jsonb_build_object('tr',pg_temp.tr('Gurke','5')), null, 'sh_black') is not null;
select pg_temp.ok(pg_temp.av()->>'tr' = pg_temp.tr('','5'), 'Neues Profil: Trikot wird geprüft');
delete from auth.users where id = '00000000-0000-4000-8000-0000000000c9';
select pg_temp.ich('00000000-0000-4000-8000-0000000000c1');

select public.register_station('Kartoffels Scheibe') is not null;
select pg_temp.ok((select name from public.stations where owner = auth.uid()) = 'Spielstation', 'Unpassender Stationsname wird zu Spielstation');
delete from public.stations where owner = auth.uid(); select public.register_station('Alfreds Scheibe') is not null;
select pg_temp.ok((select name from public.stations where owner = auth.uid()) = 'Alfreds Scheibe', 'Guter Stationsname bleibt');

select pg_temp.ok(not has_table_privilege(r,'public.namen_sperre',x), r||' darf die Liste nicht: '||x) from unnest(array['anon','authenticated']) r, unnest(array['select','insert','update','delete']) x;
select pg_temp.ok(not has_function_privilege(r,f,'execute'), r||' darf nicht direkt '||f) from unnest(array['anon','authenticated']) r, unnest(array['public._name_fehler(text)','public._name_form(text)','public._name_gesperrt(text,boolean)','public._trikot_sauber(text)','public._name_muster(text,text)','public._name_glatt(text,boolean)']) f;
truncate public.namen_sperre;
select pg_temp.ok(public._name_fehler('Kartoffel') is null and public._name_fehler('Al') is not null, 'Ohne Liste gelten nur die Regeln zur Form');
\ir namen_zurueck.sql
select pg_temp.ok(to_regclass('public.namen_sperre') is null and not exists(select 1 from pg_proc where proname like '\_name\_%' or proname in ('_trikot_sauber','_figur_pruefen')) and pg_temp.profil('Bo') = 'Bo', 'Rückweg räumt alles weg, die alte Prüfung gilt wieder');
