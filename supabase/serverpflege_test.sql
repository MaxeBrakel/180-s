-- Prüft sammelbox_tag, pin_antwort und neue_tabellen samt Rückwegen. NUR im lokalen Nachbau, nie am echten Server. Ein Fehler bricht ab.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
create function pg_temp.ich(u uuid) returns void language sql as $$ select set_config('request.jwt.claim.sub',u::text,false) $$;
create function pg_temp.bild(n int) returns text language sql as $$ select 'data:image/jpeg;base64,/9j/'||repeat('A',n) $$;
create function pg_temp.auf(leer jsonb, b jsonb) returns jsonb language sql as $$ select jsonb_build_object('id','x','leer',leer,'d',jsonb_build_array(jsonb_build_object('b',b,'read','20'))) $$;
insert into auth.users(id,aud,role,email) select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'authenticated','authenticated','p'||i||'@spieler.invalid' from generate_series(1,3) i;
\set u1 '''00000000-0000-4000-8000-000000000001''::uuid'
\set u2 '''00000000-0000-4000-8000-000000000002''::uuid'
\set u3 '''00000000-0000-4000-8000-000000000003''::uuid'
select pg_temp.ich(:u1); select 1 from public.create_profile('Wirt','{}',null,null);
select pg_temp.ich(:u2); select 1 from public.create_profile('Mitpin','{}','1234',null);
select pg_temp.ich(:u3); select 1 from public.create_profile('Ohnepin','{}',null,null);
select pg_temp.ok((public.get_me()->>'has_pin')='false','im eigenen Profil steht: noch keine PIN');
select pg_temp.ich(:u1); select public.register_station('Test') st \gset
create function pg_temp.pin(st uuid, n text, p text) returns text language sql as $$ select coalesce(public.checkin_pin(st,n,p)->>'error','drin') $$;

-- Sammelbox
select public.sammel_an(true) tk \gset
create function pg_temp.ein(t uuid, k text, d jsonb) returns text language sql as $$ select public.sammel_ein(t,k,d) $$;
select pg_temp.ok(pg_temp.ein(:'tk','gut1',pg_temp.auf(to_jsonb(pg_temp.bild(100)),to_jsonb(pg_temp.bild(100))))='ok','echte Aufnahme');
select pg_temp.ok(pg_temp.ein(:'tk','gut2',pg_temp.auf(to_jsonb(pg_temp.bild(100)),'null'))='ok','Pfeil ohne Bild');
select pg_temp.ok(pg_temp.ein(:'tk','gut3',pg_temp.auf(to_jsonb(pg_temp.bild(100)),'"data:,"'))='ok','Bild, für das der Speicher nicht reichte');
select pg_temp.ok(pg_temp.ein(:'tk','gut4',jsonb_build_object('leer',pg_temp.bild(9),'d','[]'::jsonb))='ok','ohne Pfeile');
-- Eine neuere App schickt am Pfeil Felder mit, die der Server nicht kennt, hier ja: 1 für „vom Spieler bestätigt“
select pg_temp.ok(pg_temp.ein(:'tk','gut5',jsonb_set(pg_temp.auf(to_jsonb(pg_temp.bild(9)),to_jsonb(pg_temp.bild(9))),'{d,0,ja}','1'))='ok','unbekanntes Feld am Pfeil wird angenommen');
select pg_temp.ok((select d->'d'->0->'ja'='1'::jsonb from public.sammel where key='gut5'),'und unverändert abgelegt');
delete from public.sammel where key='gut5';
select pg_temp.ok(pg_temp.ein(:'tk','aus1',x)='falsch','abgelehnt: '||left(coalesce(x::text,'null'),60)) from unnest(array['{"bild":"Text"}','{"leer":"Text","d":[]}','{"leer":"data:image/png;base64,iVBORw0KGgo","d":[]}','{"leer":"data:image/jpeg;base64,PHN2Zz4","d":[]}',
  '{"leer":"data:image/jpeg;base64,/9j/A","d":[{"b":"Text"}]}','{"leer":"data:image/jpeg;base64,/9j/A","d":[{"nah":{"a":1}}]}','{"leer":"data:image/jpeg;base64,/9j/A"}','[]']::jsonb[]) x;
select pg_temp.ok((select count(*)=4 from public.sammel),'Abgelehntes liegt nicht in der Box');
select tag_b vor from public.sammel_teil where token=:'tk' \gset
select pg_temp.ok(pg_temp.ein(:'tk','gut1',pg_temp.auf(to_jsonb(pg_temp.bild(100000)),to_jsonb(pg_temp.bild(100000))))='ok','berichtigt ersetzt') from generate_series(1,5);
select pg_temp.ok(tag_b between :vor+1000000 and :vor+1002000,'fünfmal ersetzt zählt fünfmal: '||tag_b) from public.sammel_teil where token=:'tk';
select pg_temp.ok((select count(*)=4 and sum(groesse)<210000 from public.sammel),'in der Box liegt es einmal');
update public.sammel_teil set tag_b=399990000 where token=:'tk';
select pg_temp.ok(pg_temp.ein(:'tk','gut1',pg_temp.auf(to_jsonb(pg_temp.bild(100000)),'null'))='morgen','Tagesmenge voll: auch Ersetzen wartet');
select 1 from public.sammel_weg(:'tk');
select pg_temp.ok(pg_temp.ein(:'tk','neu1',pg_temp.auf(to_jsonb(pg_temp.bild(100000)),'null'))='morgen','Löschen setzt die Tagesmenge nicht zurück');
update public.sammel_teil set tag_ab=now()-interval '25 hours' where token=:'tk';
select pg_temp.ok(pg_temp.ein(:'tk','neu1',pg_temp.auf(to_jsonb(pg_temp.bild(100000)),'null'))='ok','am nächsten Tag geht es weiter');
select public.sammel_neu(:'tk') tk2 \gset
select pg_temp.ok(tag_b>0 and :'tk2'<>:'tk','die neue Spendernummer behält die Menge') from public.sammel_teil where token=:'tk2';

-- PIN. Unbekannt und ohne PIN müssen über alle Stufen gleich aussehen
create temp table ver(n int, unbek text, ohne text, falsch text);
do $$ declare st uuid := (select id from public.stations limit 1); begin
  for i in 1..21 loop
    insert into ver values(i,pg_temp.pin(st,'GibtEsNicht','0000'),pg_temp.pin(st,'Ohnepin','0000'),pg_temp.pin(st,'Mitpin','0000'));
    if i>=5 then update public.pin_fails set at=at-interval '20 minutes'; end if;
    update public.pin_fails set von=null; -- hier zählt nur die Bremse je Name
  end loop; end $$;
select pg_temp.ok(count(*)=0,'gleiche Antwort über 21 Versuche') from ver where unbek<>ohne or ohne<>falsch;
select pg_temp.ok(count(distinct unbek)>=2,'die Bremse greift: '||string_agg(distinct unbek,' / ')) from ver;
select pg_temp.ok(pg_temp.pin(:'st','GIBTESNICHT ','0000') like 'Zu viele%','Groß, klein und Leerzeichen sind derselbe Name');
select pg_temp.ok(not exists(select 1 from public.pin_fails where name ilike '%gibt%'),'der Name steht nirgends im Klartext');
delete from public.pin_fails;
select count(*) from (select pg_temp.pin(:'st','Frei'||i,'0000') from generate_series(1,10) i) x;
select pg_temp.ok(pg_temp.pin(:'st','Mitpin','1234') like 'Zu viele%','zehn erfundene Namen: dieses Gerät wartet');
delete from public.pin_fails;
select pg_temp.ok(pg_temp.pin(:'st','Mitpin',null) like 'Name oder PIN falsch%','ohne Eingabe kein Zutritt');
select pg_temp.ok(pg_temp.pin(:'st',null,null) like 'Name oder PIN falsch%','ganz leer auch nicht');
select pg_temp.ok(pg_temp.pin(:'st','Mitpin','1234')='drin','richtige PIN geht');
select pg_temp.pin(:'st','Ohnepin','4321') from generate_series(1,5);
select pg_temp.ich(:u3); select pg_temp.ok(public.set_pin('4321'),'PIN festgelegt'); select pg_temp.ok((public.get_me()->>'has_pin')='true','das Profil weiß es');
select pg_temp.ich(:u1); select pg_temp.ok(pg_temp.pin(:'st','Ohnepin','4321')='drin','und sie gilt sofort, ohne zu warten');

-- Neue Tabellen
create table public.probe_neu(id bigserial primary key);
select pg_temp.ok(not has_table_privilege(r,'public.probe_neu',v),'neue Tabelle: '||r||' ohne '||v) from unnest(array['anon','authenticated']) r, unnest(array['select','insert','update','delete','truncate']) v;
select pg_temp.ok(not has_sequence_privilege(r,'public.probe_neu_id_seq','usage'),'neuer Zähler: '||r) from unnest(array['anon','authenticated']) r;
select pg_temp.ok(has_table_privilege('service_role','public.probe_neu','select'),'der Server selbst behält seine Rechte');
grant select on public.probe_neu to authenticated;
select pg_temp.ok(has_table_privilege('authenticated','public.probe_neu','select'),'mit eigenem grant geht es');
drop table public.probe_neu;
\echo RUECKWEG
\ir neue_tabellen_zurueck.sql
\ir pin_antwort_zurueck.sql
\ir sammelbox_tag_zurueck.sql
create table public.probe_neu(id int);
select pg_temp.ok(has_table_privilege('authenticated','public.probe_neu','select'),'Rückweg: wie früher');
drop table public.probe_neu;
\echo ABDRUCK NACH RUECKWEG
\pset fieldsep ' | '
\ir fingerabdruck.sql
