-- Prüft die Grenzen der Sammelbox: 2 GB insgesamt, 1 GB je Spieler, 400 MB am Tag. NUR im lokalen Nachbau, nie am echten Server. Die Größen sind eingetragen, nicht wirklich belegt
\set ON_ERROR_STOP on
\pset tuples_only on
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok   %', t; end $$;
create function pg_temp.ein(t uuid, k text) returns text language sql as $$ select public.sammel_ein(t,k,jsonb_build_object('leer','data:image/jpeg;base64,/9j/'||repeat('A',650000),'d','[]'::jsonb)) $$;
insert into auth.users(id,aud,role,email) select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'authenticated','authenticated','p'||i||'@spieler.invalid' from generate_series(1,3) i;
insert into public.sammel_teil(player) select id from auth.users;
select token t1 from public.sammel_teil where player='00000000-0000-4000-8000-000000000001' \gset
select token t2 from public.sammel_teil where player='00000000-0000-4000-8000-000000000002' \gset
select token t3 from public.sammel_teil where player='00000000-0000-4000-8000-000000000003' \gset
insert into public.sammel(token,key,groesse,d,t) values(:'t1','alt0',999000000,'{}',now()-interval '2 days');
select pg_temp.ok(pg_temp.ein(:'t1','neu1')='ok','je Spieler: bis 1 GB passt es');
select pg_temp.ok(pg_temp.ein(:'t1','neu2')='voll','je Spieler: darüber nicht');
insert into public.sammel(token,key,groesse,d,t) values(:'t2','alt0',500000000,'{}',now()-interval '2 days'),(:'t3','alt0',499500000,'{}',now()-interval '2 days');
select pg_temp.ok(pg_temp.ein(:'t2','neu1')='ok','insgesamt: bis 2 GB passt es');
select pg_temp.ok(pg_temp.ein(:'t3','neu1')='voll','insgesamt: darüber nicht');
delete from public.sammel;
-- Mit sammelbox_tag steht die Tagesmenge am Spieler, ohne an den Aufnahmen
insert into public.sammel(token,key,groesse,d) values(:'t1','heute',399000000,'{}');
do $$ begin if exists(select 1 from information_schema.columns where table_name='sammel_teil' and column_name='tag_b') then execute 'update public.sammel_teil set tag_b=399000000,tag_ab=now()'; end if; end $$;
select pg_temp.ok(pg_temp.ein(:'t1','mehr1')='ok','am Tag: bis 400 MB passt es');
select pg_temp.ok(pg_temp.ein(:'t1','mehr2')='morgen','am Tag: darüber morgen');
