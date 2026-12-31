-- Prüft im Nachbau Packs, Stufen und tägliche Belohnung: supabase/nachbau.sh packs_test.sql     Gleichzeitiges Öffnen: supabase/packs_gleichzeitig_test.sql
create function pg_temp.ok(gut boolean, t text) returns void language plpgsql as $$ begin if gut is not true then raise exception 'FEHLER %', t; end if; raise notice 'ok %', t; end $$;
create function pg_temp.geht_nicht(s text, warum text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then perform pg_temp.ok(sqlerrm like warum, s||' -> '||sqlerrm); return; end; raise exception 'FEHLER ging durch: %', s; end $$;
create function pg_temp.als(k text) returns uuid language sql as $$ select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000'||k,false)::uuid $$;
insert into auth.users(id,aud,role,email) select ('00000000-0000-4000-8000-0000000000'||k)::uuid,'authenticated','authenticated',k||'@spieler.invalid' from unnest(array['a1','a2','a3','a4']) k;
do $$ declare k text; begin foreach k in array array['a1','a2','a3','a4'] loop perform pg_temp.als(k); perform public.create_profile('Probe '||k,'{}'::jsonb,'4711','sh_black'); end loop; end $$;

-- Katalog, geprüft mit allen Packs, die es einmal zu kaufen gibt
select pg_temp.ok((select count(*) from public.packs where not aktiv) = 6 and (select sum(muenzen) from public.tages_reihe) = 200, 'Themen, Zauberschule und Tages-Pack sind ausgeschaltet');
select pg_temp.als('a1');
select pg_temp.geht_nicht('select public.pack_oeffnen(''zauber'',''probe-0000'')','%nicht erhältlich'); select pg_temp.geht_nicht('select public.pack_oeffnen(''gruss'',''probe-0000'')','%nicht erhältlich');
update public.packs set aktiv = true where id <> 'gruss';
do $$ declare d date; n int; begin
  perform pg_temp.ok(not exists(select 1 from public.packs p where (select sum(promille) from public.pack_chancen c where c.pack = p.id) is distinct from 1000), 'Chancen jedes Packs ergeben 100 Prozent');
  select max(c) into n from (select g.t, count(distinct p.karte) c from generate_series('2028-01-01'::date,'2028-12-31','1 day') g(t) join public.packs p on p.aktiv and (p.win_from is null
    or case when p.win_from <= p.win_to then to_char(g.t,'MM-DD') between p.win_from and p.win_to else to_char(g.t,'MM-DD') >= p.win_from or to_char(g.t,'MM-DD') <= p.win_to end) group by g.t) x;
  perform pg_temp.ok(n <= 6, 'an keinem Tag mehr als sechs Karten: '||n);
  perform pg_temp.ok(not exists(select 1 from public.packs p cross join lateral public._pack_topf(p.id,false) t join public.items i on i.id = t.item where i.quelle = 'verdient' or i.price = 0), 'nichts Verdientes und nichts Kostenloses in einem Topf');
  perform pg_temp.ok((select max(zurueck) from public.pack_chancen) < 9000 and not exists(select 1 from public.packs p where (select sum(promille*zurueck)/1000.0*p.stuecke from public.pack_chancen c where c.pack=p.id) > p.preis*0.6), 'Münzen zurück bleiben unter dem Preis');
end $$;

-- Rechte
set role authenticated;
do $$ declare t text; begin
  perform pg_temp.als('a1');
  foreach t in array array['pack_ziehungen','pack_geschenke','pack_zaehler','pack_anlass','tages_abholung','leistung'] loop perform pg_temp.geht_nicht('select * from public.'||t,'permission denied%'); end loop;
  foreach t in array array['packs','pack_chancen','tages_reihe','leistungs_reihen','leistungs_stufen'] loop
    execute 'select 1 from public.'||t||' limit 1'; perform pg_temp.geht_nicht('delete from public.'||t,'permission denied%'); end loop;
  perform pg_temp.geht_nicht('select public._pack_schenken(auth.uid(),''tour'',''x'')','permission denied%');
  perform pg_temp.geht_nicht('select public._zufall(3)','permission denied%');
  perform pg_temp.geht_nicht('update public.packs set preis = 1','permission denied%');
end $$;
reset role; set role anon;
select pg_temp.geht_nicht('select public.packs_liste()','permission denied%'); select pg_temp.geht_nicht('select public.pack_oeffnen(''tour'',''probe-0001'')','permission denied%');
select pg_temp.geht_nicht('select * from public.packs','permission denied%');
reset role;

-- Kaufen, Wiederholen, Ablehnen
do $$ declare u uuid := pg_temp.als('a1'); a jsonb; b jsonb; n int; begin
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''tour'',''probe-0001'')','Zu wenig Münzen');
  perform pg_temp.ok((select count(*) from public.pack_ziehungen) = 0 and public.balance(u) = 300, 'abgelehnt kostet nichts');
  insert into public.ledger(player,amount,reason) values (u,100000,'Probe'); select count(*) into n from public.inventory where player = u;
  a := public.pack_oeffnen('tour','probe-0001');
  perform pg_temp.ok(public.balance(u) = 96800 and (select count(*) from public.inventory where player = u) = n + 3 and jsonb_array_length(a->'stuecke') = 3, 'bezahlt einmal, drei neue Stücke');
  b := public.pack_oeffnen('tour','probe-0001');
  perform pg_temp.ok(b->'stuecke' = a->'stuecke' and (b->>'dup')::boolean and public.balance(u) = 96800, 'gleicher Schlüssel: gleiches Ergebnis, nichts bezahlt');
  b := public.pack_oeffnen('meister','probe-0001');
  perform pg_temp.ok(b->>'pack' = 'tour' and public.balance(u) = 96800, 'gleicher Schlüssel mit anderem Pack bleibt das alte Ergebnis');
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''tour'',''kurz'')','Ungültiger%'); perform pg_temp.geht_nicht('select public.pack_oeffnen(''tour'',null)','Ungültiger%');
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''gibtsnicht'',''probe-0002'')','Pack gibt es nicht'); perform pg_temp.geht_nicht('select public.pack_oeffnen(''kneipe'',''probe-0003'',true)','Kein geschenktes%');
  perform pg_temp.als('a2'); b := public.packs_liste(); perform pg_temp.ok(jsonb_array_length(b) >= 8, 'Liste'); perform pg_temp.als('a1');
  -- Zeitraum
  update public.packs set win_from = to_char(public._today()+2,'MM-DD'), win_to = to_char(public._today()+5,'MM-DD') where id = 'saison_karneval';
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''saison_karneval'',''probe-0004'')','%nicht erhältlich');
  perform pg_temp.ok(not exists(select 1 from jsonb_array_elements(public.packs_liste()) e where e->>'id' = 'saison_karneval'), 'außerhalb der Saison nicht im Shop');
  update public.packs set win_from = to_char(public._today()-1,'MM-DD'), win_to = to_char(public._today(),'MM-DD') where id = 'saison_karneval'; update public.items set win_from = to_char(public._today()-1,'MM-DD'), win_to = to_char(public._today(),'MM-DD') where coll = 'karneval';
  a := public.pack_oeffnen('saison_karneval','probe-0005');
  perform pg_temp.ok((select coll from public.items where id = a->'stuecke'->0->>'item') = 'karneval' or a->'stuecke'->0->>'item' is null, 'letzter Tag gilt noch, erstes Stück aus der Saison');
  -- Solange aus der Saison etwas fehlt, ist das versprochene Stück wirklich aus der Saison, danach ein anderes
  n := 1; while public._pack_fehlt('saison_karneval',true,u) > 0 loop n := n + 1;
    insert into public.ledger(player,amount,reason) values (u,5000,'Probe'); a := public.pack_oeffnen('saison_karneval','saison-'||n||'-probe');
    if (select coll from public.items where id = a->'stuecke'->0->>'item') is distinct from 'karneval' then raise exception 'FEHLER kein Saisonstück'; end if; end loop;
  perform pg_temp.ok(n <= (select count(*) from public.items where coll = 'karneval' and quelle in ('shop','pack')), 'Saison nach '||n||' Packs vollständig, jedes Mal ein Stück daraus');
  insert into public.ledger(player,amount,reason) values (u,5000,'Probe'); a := public.pack_oeffnen('saison_karneval','saison-danach-probe'); perform pg_temp.ok(jsonb_array_length(a->'stuecke') = 3, 'danach kommt der Rest aus dem ganzen Schrank');
  -- Schwerpunkt leer räumen: vorher sagen, dann ablehnen, geschenkt geht immer
  insert into public.inventory(player,item) select u, item from public._pack_topf('zauber',true) on conflict do nothing;
  perform pg_temp.ok((select (e->>'voll')::boolean and (e->'fokus'->>'fehlt')::int = 0 from jsonb_array_elements(public.packs_liste()) e where e->>'id' = 'zauber'), 'Liste sagt vorher, dass nichts mehr fehlt');
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''zauber'',''probe-0006'')','Du hast schon alles%');
  perform public._pack_schenken(u,'zauber','Probe'); perform public._pack_schenken(u,'zauber','Probe'); n := public.balance(u);
  a := public.pack_oeffnen('zauber','probe-0007',true);
  perform pg_temp.ok((a->>'preis')::int = 0 and (a->>'zurueck')::int > 0 and public.balance(u) = n + (a->>'zurueck')::int, 'geschenktes Pack ohne Neues bringt Münzen'); 
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''zauber'',''probe-0008'',true)','Kein geschenktes%');
  perform pg_temp.ok((select count(*) from public.pack_ziehungen where key = 'probe-0008') = 0, 'ein Geschenk gilt einmal');
end $$;

-- Verteilung: 2.000 Tour-Packs, nach jedem Zug wird der Schrank geleert. Danach Garantie und 20er-Regel
do $$ declare u uuid := pg_temp.als('a2'); e jsonb; z int[] := '{0,0,0,0}'; i int; k int; s jsonb; ohne int := 0; maxohne int := 0; ohnegar int := 0; soll numeric; chi numeric := 0; n int := 2000; w record; gruppen int[] := '{0,0,0}'; begin
  insert into public.ledger(player,amount,reason) values (u,2000000000,'Probe');
  for i in 1..n loop
    e := public.pack_oeffnen('tour','v-'||i||'-probe')->'stuecke'; k := 0;
    for s in select * from jsonb_array_elements(e) loop k := greatest(k,(s->>'rarity')::int); end loop;
    if k = 3 then ohne := 0; else ohne := ohne + 1; maxohne := greatest(maxohne, ohne); end if;
    if k = 0 then ohnegar := ohnegar + 1; end if;
    -- die ersten beiden Stücke sind frei gezogen
    for k in 0..1 loop z[(e->k->>'rarity')::int + 1] := z[(e->k->>'rarity')::int + 1] + 1; end loop;
    delete from public.inventory v using public.items x where v.player = u and x.id = v.item and (x.price > 0 or x.quelle = 'pack'); delete from public.ledger where player = u and amount < 0;
  end loop;
  for w in select (x->>'rarity')::int r, (x->>'prozent')::numeric p from jsonb_array_elements(public.packs_liste()) y, jsonb_array_elements(y->'je_stueck'->0) x where y->>'id' = 'tour' loop soll := 2.0*n*w.p/100; chi := chi + (z[w.r+1]-soll)^2/soll; end loop;
  perform pg_temp.ok(chi < 21.1, 'Verteilung passt zu den angezeigten Chancen, Chi-Quadrat '||round(chi,2)||' von '||z::text);
  perform pg_temp.ok(ohnegar = 0, 'jedes Tour-Pack hat mindestens ein Seltenes'); perform pg_temp.ok(maxohne = 19, 'höchstens 19 Packs ohne Legendäres: '||maxohne);
end $$;
do $$ declare u uuid := pg_temp.als('a2'); c record; begin
  -- innerhalb einer Seltenheit ist jedes Stück gleich wahrscheinlich
  for c in with g as (select s->>'item' it, (s->>'rarity')::int r from public.pack_ziehungen z, jsonb_array_elements(z.ergebnis->'stuecke') s where z.player = u), h as (select t.item, t.rarity, count(g.it) n from public._pack_topf('tour',false) t left join g on g.it = t.item group by 1,2)
    select rarity, sum((n-m)^2/m) chi, count(*)-1 df from (select *, avg(n) over (partition by rarity) m from h) x group by rarity order by rarity loop
    perform pg_temp.ok(c.chi < c.df + 5*sqrt(2.0*greatest(c.df,1)) + 3, 'gleichmäßig in Seltenheit '||c.rarity||': '||round(c.chi,1)||' bei '||c.df); end loop;
end $$;

-- Angezeigt gegen gezogen: jedes Pack, vier Schränke, jedes Stück einzeln. Öffnet wirklich und stellt den Schrank danach wieder her
do $$ declare u uuid := pg_temp.als('a2'); pk record; art text; j jsonb; e jsonb; i_ int; k int; n int; chi numeric; df int; soll numeric; ist int; zahl int := 0; schlecht text := ''; vorher timestamptz := clock_timestamp();
begin
  create temp table alt_zeit as select 'i' t, id, win_from, win_to from public.items union all select 'p', id, win_from, win_to from public.packs;
  update public.items set win_from = null, win_to = null; update public.packs set win_from = null, win_to = null; update public.packs set aktiv = true;
  create temp table zug(i int, r int);
  foreach art in array array['leer','halb','fast','zwanzig'] loop
    for pk in select p.* from public.packs p order by sort loop
      delete from public.inventory where player = u; delete from public.ledger where player = u; delete from public.pack_zaehler where player = u; truncate zug;
      insert into public.ledger(player,amount,reason) values (u,2000000000,'Probe');
      insert into public.inventory(player,item) select u, x.id from (select i.id, row_number() over (partition by i.rarity, i.coll = 'gala' order by md5(i.id)) nr from public.items i where i.price > 0) x
        where art = 'halb' and x.nr % 2 = 0 or art = 'fast' and x.nr > 1;
      if art = 'zwanzig' then insert into public.pack_zaehler values (u,pk.id,19); end if;
      create temp table schrank as select item from public.inventory where player = u;
      if public._pack_fehlt(pk.id, pk.fokus_n = pk.stuecke, u) = 0 then drop table schrank; continue; end if;
      select x->'je_stueck' into j from jsonb_array_elements(public.packs_liste()) x where x->>'id' = pk.id;
      if (select bool_or(abs(100 - (select sum((y->>'prozent')::numeric) from jsonb_array_elements(x) y)) > 0.03) from jsonb_array_elements(j) x) then raise exception 'FEHLER % % ergibt nicht 100: %', pk.id, art, j; end if;
      n := case when pk.id like 'gold%' then 900 else 250 end;
      for k in 1..n loop
        e := public.pack_oeffnen(pk.id,'a-'||art||'-'||replace(pk.id,'_','-')||'-'||k);
        insert into zug select o, (x->>'rarity')::int from jsonb_array_elements(e->'stuecke') with ordinality y(x,o);
        delete from public.inventory v where v.player = u and not exists(select 1 from schrank s where s.item = v.item);
        update public.pack_zaehler set ohne = case when art = 'zwanzig' then 19 else 0 end where player = u; if k % 50 = 0 then delete from public.ledger where player = u and reason <> 'Probe'; end if;
      end loop;
      drop table schrank; chi := 0; df := 0;
      for i_ in 1..pk.stuecke loop for k in 0..3 loop
        soll := n * coalesce((select (x->>'prozent')::numeric from jsonb_array_elements(j->(i_-1)) x where (x->>'rarity')::int = k),0) / 100; select count(*) into ist from zug where zug.i = i_ and zug.r = k;
        if soll = 0 and ist > 0 then schlecht := schlecht||format(' %s/%s Stück %s: %s nicht angezeigt',pk.id,art,i_,k); end if;
        if soll >= 5 then chi := chi + (ist-soll)^2/soll; df := df + 1; end if;
      end loop; end loop;
      zahl := zahl + 1; if chi > df + 5*sqrt(2.0*df) + 5 then schlecht := schlecht||format(' %s/%s Chi %s bei %s',pk.id,art,round(chi,1),df); end if;
      if pk.id = 'gold_gala' and art = 'leer' then raise notice 'Gold, leerer Schrank, zweites Stück: %', j->1; end if;
    end loop;
  end loop;
  perform pg_temp.ok(schlecht = '', zahl||' Packs und Schränke, angezeigt gleich gezogen'||schlecht);
  update public.items i set win_from = a.win_from, win_to = a.win_to from alt_zeit a where a.t = 'i' and a.id = i.id; update public.packs p set win_from = a.win_from, win_to = a.win_to from alt_zeit a where a.t = 'p' and a.id = p.id;
  update public.packs set aktiv = false where id = 'gruss';
end $$;
-- Kleiner Topf, keine Zeile für Legendär: auch das zwanzigste Pack geht auf
do $$ declare u uuid := pg_temp.als('a2'); e jsonb; begin
  delete from public.inventory where player = u;
  insert into public.packs(id,name,preis,stuecke,garantie_ab,garantie_n,fokus_typ,fokus_n,karte) values ('probe_klein','Klein',100,2,1,1,'{title}',2,'probe');
  insert into public.pack_chancen values ('probe_klein',0,1000,10); insert into public.pack_zaehler values (u,'probe_klein',25);
  e := public.pack_oeffnen('probe_klein','klein-0001'); perform pg_temp.ok(jsonb_array_length(e->'stuecke') = 2, 'Pack ohne Zeile für Legendär geht auch beim zwanzigsten Mal auf');
  perform pg_temp.ok((select x->'spaetestens' = 'null'::jsonb and jsonb_array_length(x->'je_stueck') = 2 from jsonb_array_elements(public.packs_liste()) x where x->>'id' = 'probe_klein'), 'und verspricht dann auch keins');
  delete from public.packs where id = 'probe_klein';
end $$;

-- Alles sammeln: nie doppelt, solange etwas fehlt, am Ende ist alles da
do $$ declare u uuid := pg_temp.als('a3'); e jsonb; s jsonb; i int := 0; r int; b0 int; begin
  insert into public.ledger(player,amount,reason) values (u,1000000000,'Probe');
  while public._pack_fehlt('tour',false,u) > 0 loop
    i := i + 1; b0 := public.balance(u); e := public.pack_oeffnen('tour','s-'||i||'-probe');
    if public.balance(u) <> b0 - 3500 + (e->>'zurueck')::int then raise exception 'FEHLER Rechnung'; end if;
    for s in select * from jsonb_array_elements(e->'stuecke') loop r := (s->>'rarity')::int;
      if s->>'item' is null and exists(select 1 from public._pack_topf('tour',false) t where t.rarity = r and not exists(select 1 from public.inventory v where v.player = u and v.item = t.item)) then raise exception 'FEHLER Münzen, obwohl noch etwas fehlt'; end if; end loop;
    if i > 3000 then raise exception 'FEHLER endlos'; end if;
  end loop;
  perform pg_temp.ok(true, 'heutiger Katalog nach '||i||' Tour-Packs vollständig, nie doppelt');
  perform pg_temp.geht_nicht('select public.pack_oeffnen(''tour'',''s-ende-probe'')','Du hast schon alles%');
  perform pg_temp.ok((select sum(amount) from public.ledger where player = u and reason not like 'Kauf%' and amount > 0) = 1000000300, 'Münzen zurück zählen nicht als verdient');
end $$;

-- Tägliche Belohnung, Tage durch Zurückdatieren
do $$ declare u uuid := pg_temp.als('a4'); a jsonb; i int; b0 int := public.balance(u); begin
  for i in 1..8 loop
    a := public.tag_abholen(); perform pg_temp.ok((a->>'nr')::int = (i-1) % 7 + 1 and not (a->>'schon')::boolean, 'Tag '||i||' gibt Nummer '||(a->>'nr'));
    a := public.tag_abholen(); if not (a->>'schon')::boolean then raise exception 'FEHLER zweimal am Tag'; end if;
    update public.tages_abholung set tag = tag - 3 where player = u; update public.pack_geschenke set grund = grund||'-'||i where player = u;
  end loop;
  perform pg_temp.ok(public.balance(u) - b0 = (select sum(muenzen) from public.tages_reihe) + 20, 'Münzen stimmen, Pausen kosten nichts');
  perform pg_temp.ok((public.belohnungen()->'geschenke'->>'gruss')::int = 1 and exists(select 1 from jsonb_array_elements(public.packs_liste()) e where e->>'id' = 'gruss' and not (e->>'kaufbar')::boolean), 'am siebten Tag ein Tages-Pack, nicht zu kaufen');
  a := public.pack_oeffnen('gruss','tag-0001-probe',true); perform pg_temp.ok(jsonb_array_length(a->'stuecke') = 1 and public.belohnungen()->'geschenke' = '{}'::jsonb, 'geschenktes Pack geöffnet');
end $$;

-- Tägliche Belohnung und Münzen aus Packs verkleinern den Verdienst aus Spielen nicht
do $$ declare u uuid := pg_temp.als('a3'); r jsonb; begin
  delete from public.ledger where player = u; insert into public.ledger(player,amount,reason) values (u,3000,'Tägliche Belohnung'),(u,3000,'Kauf zurück: Tour-Pack');
  r := public.submit_match(jsonb_build_object('client_id','limit-01','mode','x01','multi',true,'started',0,'opts','{"start":501}'::jsonb,'players',jsonb_build_array(jsonb_build_object('player',u,'name','P','kind','p','won',true,'summary','{"legsw":1,"legs":1,"multi":true}'::jsonb,'visits','[{"darts":[{"n":1,"m":1}]}]'::jsonb))));
  perform pg_temp.ok(not (r->'players'->0->'breakdown' ? 'Tageslimit'), 'kein Tageslimit durch Belohnung oder Rückzahlung');
end $$;

-- Stufen
create function pg_temp.auf(d text, src text default 'cam', co int default 0) returns jsonb language sql as $$
  select jsonb_build_object('bust',false,'co',co,'darts',jsonb_agg(jsonb_build_object('n',substr(x,2)::int,'m',case left(x,1) when 'T' then 3 when 'D' then 2 else 1 end,'src',case when o = 1 then src else 'cam' end) order by o)) from unnest(string_to_array(d,' ')) with ordinality y(x,o) $$;
create function pg_temp.spiel(cid text, v jsonb, won boolean, extra jsonb default '{}') returns jsonb language sql as $$
  select public.submit_match(jsonb_build_object('client_id',cid,'mode','x01','multi',true,'started',0,'opts','{"start":501,"out":2}'::jsonb,'players',jsonb_build_array(
    jsonb_build_object('player',auth.uid(),'name','P','kind','p','won',won,'summary','{"thrown":30,"xd":9,"avg":60,"multi":true}'::jsonb||extra,'visits',v),jsonb_build_object('kind','g','name','Gast','visits','[]'::jsonb)))) $$;
do $$ declare u uuid := pg_temp.als('a4'); r jsonb; e jsonb; i int; T text := 'T20 T20 T20'; begin
  update public.leistungs_stufen set item = null;
  insert into public.items(id,type,name,coll,price,rarity,quelle) values ('pr_krone1','head','Probe 1','probe',null,1,'verdient'),('pr_krone2','head','Probe 2','probe',null,2,'verdient'),('pr_neun','cape','Probe 9','probe',null,3,'verdient'),('pr_pack','acc','Probe Pack','probe',null,1,'pack');
  perform pg_temp.geht_nicht('select public.buy_item(''pr_krone1'')','Nicht kaufbar'); perform pg_temp.geht_nicht('select public.buy_item(''pr_pack'')','Nicht kaufbar');
  perform pg_temp.ok(exists(select 1 from public._pack_topf('tour',false) where item = 'pr_pack') and not exists(select 1 from public._pack_topf('tour',false) where item like 'pr_krone%'), 'nur für Packs ist drin, Verdientes nicht');
  perform pg_temp.geht_nicht('update public.leistungs_stufen set item = ''pr_pack'' where reihe = ''v180'' and stufe = 1','Stufen geben nur%');
  update public.leistungs_stufen set item = 'pr_krone1' where reihe = 'v180' and stufe = 1; update public.leistungs_stufen set item = 'pr_neun' where reihe = 'neun';
  r := pg_temp.spiel('stufe-01',jsonb_build_array(pg_temp.auf(T),pg_temp.auf(T),pg_temp.auf('T20 T19 D12','cam',141)),true); e := r->'players'->0;
  perform pg_temp.ok(jsonb_array_length(e->'verdient') = 2 and exists(select 1 from public.inventory where player = u and item = 'pr_neun'), 'neun Pfeile und erste 180: '||(e->>'verdient'));
  perform pg_temp.ok((select jsonb_object_agg(reihe,stand) from public.leistung where player = u) = '{"v180":2,"v140":3,"fin100":1,"siege":1,"neun":1,"leg12":1,"leg15":1}'::jsonb, 'Zähler nach einem Spiel: '||(select jsonb_object_agg(reihe,stand)::text from public.leistung where player = u));
  r := pg_temp.spiel('stufe-01',jsonb_build_array(pg_temp.auf(T)),true); perform pg_temp.ok((r->>'dup')::boolean and (select stand from public.leistung where player = u and reihe = 'v180') = 2, 'dasselbe Spiel zählt einmal');
  r := pg_temp.spiel('stufe-02',jsonb_build_array(pg_temp.auf(T,'fix'),jsonb_set(pg_temp.auf(T,'tap'),'{darts,1,src}','"tap"'),pg_temp.auf(T)||'{"bust":true}',pg_temp.auf('T20 T20 S20','cam',140),pg_temp.auf('T20 T20 D10','cam',120)),false);
  perform pg_temp.ok((select jsonb_object_agg(reihe,stand) from public.leistung where player = u) = '{"v180":3,"v140":6,"fin100":1,"siege":1,"neun":1,"leg12":1,"leg15":1}'::jsonb, 'ein Pfeil korrigiert zählt, zwei getippte und überworfen nicht: '||(select jsonb_object_agg(reihe,stand)::text from public.leistung where player = u));
  perform pg_temp.ok((select stand from public.leistung where player = u and reihe='leg12') = 1, 'ein Leg ohne 501 Punkte zählt nicht'); perform pg_temp.ok((select stand from public.leistung where player = u and reihe='siege') = 1, 'verloren zählt nicht als Sieg');
  for i in 3..4 loop perform pg_temp.spiel('stufe-0'||i,(select jsonb_agg(pg_temp.auf(T)) from generate_series(1,4)),false); end loop;
  e := (select x from jsonb_array_elements(public.belohnungen()->'stufen') x where x->>'reihe' = 'v180');
  perform pg_temp.ok((e->>'stand')::int = 11 and (e->>'stufe')::int = 2 and e->'naechste'->>'fehlt' = '14', 'Stand und nächste Stufe: '||(e->>'naechste'));
  perform pg_temp.ok(not exists(select 1 from public.inventory where player = u and item = 'pr_krone2'), 'Stück noch nicht eingetragen');
  update public.leistungs_stufen set item = 'pr_krone2' where reihe = 'v180' and stufe = 2; perform pg_temp.ok(exists(select 1 from public.inventory where player = u and item = 'pr_krone2'), 'nachgetragenes Stück kommt bei allen an, die es schon haben müssten');
  insert into public.leistungs_stufen(reihe,stufe,zahl,item) values ('v180',6,5,'pr_krone2'); perform pg_temp.ok((select count(*) from public.leistungs_stufen where reihe='v180') = 6, 'neue Stufe ist nur eine Zeile');
  -- Neue Art anlegen und ausziehen
  perform pg_temp.ok(public.set_loadout('{"cape":"pr_neun"}')->>'cape' = 'pr_neun' and public.set_loadout('{"cape":null}')->'cape' = 'null'::jsonb and public.set_loadout('{"quatsch":"pr_neun"}')->'quatsch' is null, 'neue Art von Stück lässt sich anziehen');
  perform pg_temp.geht_nicht('select public.set_loadout(''{"cape":"pr_krone1"}'')','Gegenstand%');
  -- Nachzählen ändert nichts nach unten und findet dasselbe wieder
  delete from public.leistung where player = u; perform public._leistung_nachzaehlen(u); perform public._leistung_nachzaehlen(u);
  perform pg_temp.ok((select stand from public.leistung where player = u and reihe = 'v180') between 11 and 12 and (select stand from public.leistung where player = u and reihe = 'siege') = 1, 'nachgezählt aus gespeicherten Spielen');
end $$;
-- Geschenke bei Leveln und Erfolgen
do $$ declare u uuid := pg_temp.als('a4'); r jsonb; begin
  delete from public.pack_geschenke where player = u; update public.profiles set xp = 700 where id = u;
  r := pg_temp.spiel('stufe-05',(select jsonb_agg(pg_temp.auf('S1 S1 S1')) from generate_series(1,4)),false,'{"legsw":4,"v180":4,"v140":4,"v100":4}'); r := r->'players'->0;
  perform pg_temp.ok((r->>'lv0')::int < 5 and (r->>'lv1')::int >= 5 and r->'packs' @> '[{"pack":"kneipe","grund":"Level 5"}]', 'Level 5 schenkt ein Pack: '||(r->>'packs'));
  for k in 2..6 loop update public.profiles set xp = 150*(5*k-1) + 10*(5*k-1)*(5*k-2) - 10 where id = u; perform pg_temp.spiel('stufe-1'||k,(select jsonb_agg(pg_temp.auf('S1 S1 S1')) from generate_series(1,4)),false); end loop;
  perform pg_temp.ok((select count(*) from public.pack_geschenke where player = u and grund like 'Level %') = 3, 'höchstens drei Level-Packs am Tag');
end $$;
select pg_temp.ok((select count(*) from public.pack_geschenke g group by player, grund having count(*) > 1) is null, 'kein Geschenk doppelt');
select 'ALLES OK' as packs_test;
