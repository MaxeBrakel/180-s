-- Packs, verdiente Stücke mit Stufen und die tägliche Belohnung.
-- Alles Einstellbare steht in Tabellen: ein neues Pack, eine neue Stufe oder andere Chancen sind neue Zeilen, kein neuer Code.
-- Der Server zieht, bezahlt und schreibt gut, alles in einem Schritt. Die App zeigt die Zahlen aus packs_liste(), dieselben, nach denen gezogen wird.
-- PRÜFEN  supabase/nachbau.sh packs_test.sql und supabase/packs_gleichzeitig_test.sql      ZURÜCK  packs_zurueck.sql

-- Woher ein Stück kommt. Nur 'shop' hat einen Preis, alles andere lehnt buy_item dadurch von selbst ab. 'ruht': weder im Shop noch in Packs, wer es hat, behält es
-- Nach einem Rückweg ist die Spalte noch da, dann bleibt ein Stück nur für Packs auch eins
alter table public.items add column if not exists quelle text not null default 'shop';
update public.items set quelle = 'verdient' where price is null and quelle = 'shop';
alter table public.items drop constraint if exists items_quelle_check;
alter table public.items add constraint items_quelle_check check (quelle in ('shop','pack','verdient','ruht') and (quelle = 'shop' or price is null));

create table public.packs(
  id text primary key check (id ~ '^[a-z0-9_]{2,30}$'), name text not null, descr text not null default '',
  preis int not null check (preis > 0), stuecke int not null check (stuecke between 1 and 6),
  garantie_ab int not null default 0 check (garantie_ab between 0 and 3), garantie_n int not null default 0 check (garantie_n between 0 and stuecke),
  fokus_typ text[], fokus_coll text[], fokus_n int not null default 0 check (fokus_n between 0 and stuecke),  -- so viele Stücke kommen sicher aus dem Schwerpunkt
  spaetestens int not null default 20 check (spaetestens > 0),                       -- spätestens im so vielten Pack ein Legendäres
  karte text not null, sort int not null default 0, aktiv boolean not null default true,  -- gleiche karte = eine gemeinsame Karte im Shop
  win_from text check (win_from ~ '^\d\d-\d\d$'), win_to text check (win_to ~ '^\d\d-\d\d$'),
  check ((win_from is null) = (win_to is null)), check ((fokus_n = 0) = (fokus_typ is null and fokus_coll is null)));
create table public.pack_chancen(
  pack text not null references public.packs(id) on delete cascade, rarity int not null check (rarity between 0 and 3),
  promille int not null check (promille between 0 and 1000), zurueck int not null check (zurueck >= 0),   -- zurueck: Münzen, wenn in der Seltenheit nichts mehr fehlt
  primary key(pack, rarity));
create table public.pack_anlass(art text not null check (art in ('level','erfolg')), wert text not null, pack text not null references public.packs(id), primary key(art, wert));
-- Was Spieler schon bekommen haben. Diese Tabellen überstehen den Rückweg, sonst gäbe es beim nächsten Einspielen alles noch einmal. Darum ohne Verweis auf den Katalog
create table if not exists public.pack_ziehungen(
  id uuid primary key default gen_random_uuid(), player uuid not null references public.profiles(id) on delete cascade, key text not null,
  pack text not null, frei boolean not null, preis int not null, ergebnis jsonb not null, at timestamptz not null default now(), unique(player, key));
create table if not exists public.pack_geschenke(
  id bigserial primary key, player uuid not null references public.profiles(id) on delete cascade, pack text not null,
  grund text not null, at timestamptz not null default now(), offen boolean not null default true, ziehung uuid references public.pack_ziehungen(id), unique(player, grund));
create table if not exists public.pack_zaehler(player uuid not null references public.profiles(id) on delete cascade, pack text not null, ohne int not null default 0, primary key(player, pack));
create table if not exists public.tages_abholung(player uuid not null references public.profiles(id) on delete cascade, tag date not null, nr int not null, primary key(player, tag));
create table if not exists public.leistung(player uuid not null references public.profiles(id) on delete cascade, reihe text not null, stand int not null default 0, primary key(player, reihe));

create table public.tages_reihe(nr int primary key check (nr > 0), muenzen int not null default 0 check (muenzen >= 0), pack text references public.packs(id));

-- Reihen: metrik und grenze sagen, was zählt. stufe ohne item zählt schon mit, das Stück kommt nach, sobald es eingetragen wird
create table public.leistungs_reihen(
  id text primary key, name text not null, metrik text not null check (metrik in ('aufnahme','finish','leg','schnitt','sieg')), grenze numeric not null default 0,
  hoehepunkt boolean not null default false, sort int not null default 0);
create table public.leistungs_stufen(
  reihe text not null references public.leistungs_reihen(id) on delete cascade, stufe int not null check (stufe > 0), zahl int not null check (zahl > 0),
  item text references public.items(id), stueck text not null default '', primary key(reihe, stufe), unique(reihe, zahl));

create index if not exists pack_geschenke_offen on public.pack_geschenke(player, pack) where offen;

do $$ declare t text; begin
  foreach t in array array['packs','pack_chancen','pack_anlass','pack_ziehungen','pack_geschenke','pack_zaehler','tages_reihe','tages_abholung','leistungs_reihen','leistungs_stufen','leistung'] loop
    execute format('alter table public.%I enable row level security', t); end loop;
  -- Der Katalog ist offen, alles Persönliche geht nur über die Funktionen
  foreach t in array array['packs','pack_chancen','tages_reihe','leistungs_reihen','leistungs_stufen'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy lesen on public.%I for select to authenticated using (true)', t); end loop;
end $$;

-- Daten ----------------------------------------------------------------------------------------------------------------
insert into public.packs(id,name,descr,preis,stuecke,garantie_ab,garantie_n,fokus_typ,fokus_coll,fokus_n,karte,sort,win_from,win_to) values
('gruss','Tages-Pack','Ein Stück aus allen Artikeln, nur geschenkt',750,1,0,0,null,null,0,'gruss',0,null,null),
('kneipe','Kneipen-Pack','Zwei Stücke aus allen Artikeln',1500,2,0,0,null,null,0,'kneipe',1,null,null),
('tour','Tour-Pack','Drei Stücke, mindestens eins selten',3500,3,1,1,null,null,0,'tour',2,null,null),
('meister','Meister-Pack','Drei Stücke, mindestens eins episch',9000,3,2,1,null,null,0,'meister',3,null,null),
('thema_kopf','Themen-Pack Kopf','Drei Stücke für Kopf und Extras',4500,3,1,1,'{head,acc}',null,3,'thema',4,null,null),
('thema_kleidung','Themen-Pack Kleidung','Drei Stücke aus Trikots, Hosen und Schuhen',4500,3,1,1,'{shirt,pants,shoes}',null,3,'thema',5,null,null),
('thema_board','Themen-Pack Board','Drei Stücke aus Boards und Flights',4500,3,1,1,'{board,flight}',null,3,'thema',6,null,null),
('thema_jubel','Themen-Pack Jubel','Drei Arten zu jubeln',7000,3,1,1,'{cel}',null,3,'thema',7,null,null),
('zauber','Zauberschul-Pack','Drei Stücke aus der Zauberschule',9000,3,1,1,null,'{zauber}',3,'zauber',8,null,null),
('saison_gala','Saison-Pack Winter-Gala','Drei Stücke, mindestens eins aus der Winter-Gala',5000,3,1,1,null,'{gala}',1,'saison',9,'12-01','01-10'),
('gold_gala','Saison-Pack Gold Winter-Gala','Vier Stücke, zwei aus der Winter-Gala, mindestens eins episch',12000,4,2,1,null,'{gala}',2,'saison',10,'12-01','01-10'),
('saison_karneval','Saison-Pack Karneval','Drei Stücke, mindestens eins aus dem Karneval',5000,3,1,1,null,'{karneval}',1,'saison',11,'01-11','02-10'),
('gold_karneval','Saison-Pack Gold Karneval','Vier Stücke, zwei aus dem Karneval, mindestens eins episch',12000,4,2,1,null,'{karneval}',2,'saison',12,'01-11','02-10');
-- Das Tages-Pack gibt es nur geschenkt. Themen und Zauberschule warten auf den größeren Shop: update public.packs set aktiv = true where karte in ('thema','zauber');
update public.packs set aktiv = false where karte in ('gruss','thema','zauber');
insert into public.pack_chancen(pack,rarity,promille,zurueck)
  select p.id, c.r, c.w, c.z from public.packs p cross join lateral (select * from (values
    ('thema_jubel',0,100,150),('thema_jubel',1,550,400),('thema_jubel',2,300,1200),('thema_jubel',3,50,4000),
    ('zauber',0,80,150),('zauber',1,720,400),('zauber',2,200,1200),
    ('kneipe',0,760,150),('kneipe',1,200,400),('kneipe',2,35,1200),('kneipe',3,5,4000),
    ('meister',0,350,150),('meister',1,400,400),('meister',2,210,1200),('meister',3,40,4000),
    ('',0,620,150),('',1,280,400),('',2,85,1200),('',3,15,4000)) x(k,r,w,z)
    where x.k = case when p.id = 'gruss' then 'kneipe' when p.id in ('kneipe','meister','zauber','thema_jubel') then p.id when p.id like 'gold%' then 'meister' else '' end) c;
insert into public.pack_anlass values ('level','5','kneipe'),('erfolg','w100','tour'),('erfolg','m180b','tour'),('erfolg','co150','tour'),('erfolg','leg12','tour'),('erfolg','bot15','tour'),('erfolg','lv50','tour');
insert into public.tages_reihe values (1,20,null),(2,20,null),(3,30,null),(4,30,null),(5,40,null),(6,60,null),(7,0,'gruss');
insert into public.leistungs_reihen(id,name,metrik,grenze,hoehepunkt,sort) values
('v180','180er','aufnahme',180,false,1),('v140','140 und mehr','aufnahme',140,false,2),('fin100','Finish ab 100','finish',100,false,3),('siege','Siege','sieg',0,false,4),
('fin150','Finish ab 150','finish',150,true,5),('fin170','Finish 170','finish',170,true,6),('leg15','Leg in 15 Pfeilen','leg',15,true,7),('leg12','Leg in 12 Pfeilen','leg',12,true,8),
('avg80','Schnitt ab 80','schnitt',80,true,9),('avg100','Schnitt ab 100','schnitt',100,true,10),('neun','Leg in 9 Pfeilen','leg',9,true,11);
insert into public.leistungs_stufen(reihe,stufe,zahl,stueck) values
('v180',1,1,'Bronzekrone'),('v180',2,10,'Silberkrone'),('v180',3,25,'Eigener Jubel'),('v180',4,50,'Goldkrone mit Steinen'),('v180',5,100,'Goldkrone und Königsumhang'),
('v140',1,10,'Armband'),('v140',2,50,'Handschuh'),('v140',3,200,'Flight'),('v140',4,500,'Rahmen'),
('fin100',1,1,'Lorbeerkranz'),('fin100',2,5,'Silberkranz'),('fin100',3,20,'Goldkranz'),('fin100',4,50,'Board'),
('siege',1,10,'Titel'),('siege',2,50,'Schärpe'),('siege',3,100,'Pokal'),('siege',4,250,'Trikot'),
('fin150',1,1,'Umhang'),('fin170',1,1,'Kopfschmuck Big Fish'),('leg15',1,1,'Schuhe'),('leg12',1,1,'Rahmen'),('avg80',1,1,'Rahmen'),('avg100',1,1,'Trikot'),('neun',1,1,'Strahlenkrone');

-- Packs ----------------------------------------------------------------------------------------------------------------
create function public._im_zeitraum(von text, bis text) returns boolean language sql stable set search_path to '' as $$
  select von is null or case when von <= bis then to_char(public._today(),'MM-DD') between von and bis else to_char(public._today(),'MM-DD') >= von or to_char(public._today(),'MM-DD') <= bis end $$;

-- Zahl von 0 bis n-1 aus dem sicheren Zufall des Servers
create function public._zufall(n int) returns int language sql volatile set search_path to '' as $$
  select ((('x' || encode(extensions.gen_random_bytes(7),'hex'))::bit(56)::bigint) % n)::int $$;

-- Was in einem Pack stecken kann: alles mit Preis und alles nur für Packs, Saisonstücke nur in ihrer Saison. Verdientes und Geschenktes nie
create function public._pack_topf(p_pack text, p_fokus boolean) returns table(item text, rarity int) language sql stable security definer set search_path to '' as $$
  select i.id, i.rarity from public.items i, public.packs p
  where p.id = p_pack and (i.quelle = 'pack' or i.quelle = 'shop' and i.price > 0) and public._im_zeitraum(i.win_from, i.win_to)
    and (not p_fokus or (p.fokus_typ is null or i.type = any(p.fokus_typ)) and (p.fokus_coll is null or i.coll = any(p.fokus_coll))) $$;

-- Schrank eines Spielers für ein Pack, je Seltenheit 0 bis 3 (Stelle 1 bis 4):
-- w Gewicht, da Stücke im Topf, fo davon fehlend im Schwerpunkt (nur wenn nicht das ganze Pack daraus kommt), offen fehlend im Topf, ohne Packs seit dem letzten Legendären
create function public._pack_lage(p public.packs, uid uuid, out w int[], out da int[], out fo int[], out offen int[], out ohne int) language sql stable security definer set search_path to '' as $$
  with t as (select x.*, exists(select 1 from public.inventory v where v.player = uid and v.item = x.item) habe from public._pack_topf(p.id, p.fokus_n = p.stuecke) x),
    f as (select x.rarity from public._pack_topf(p.id, true) x where p.fokus_n between 1 and p.stuecke - 1 and not exists(select 1 from public.inventory v where v.player = uid and v.item = x.item))
  select array_agg(coalesce((select c.promille from public.pack_chancen c where c.pack = p.id and c.rarity = r),0) order by r), array_agg((select count(*)::int from t where t.rarity = r) order by r),
    array_agg((select count(*)::int from f where f.rarity = r) order by r), array_agg((select count(*)::int from t where t.rarity = r and not t.habe) order by r),
    coalesce((select z.ohne from public.pack_zaehler z where z.player = uid and z.pack = p.id),0) from generate_series(0,3) r $$;

-- Kommt Stück i aus dem Schwerpunkt, solange das Pack nicht ganz daraus besteht?
create function public._pack_fokus(p public.packs, fo int[], i int) returns boolean language sql immutable set search_path to '' as $$
  select p.fokus_n < p.stuecke and i <= p.fokus_n and fo[1]+fo[2]+fo[3]+fo[4] > 0 $$;

-- Die eine Rechnung für Anzeige und Ziehung: Gewicht je Seltenheit für Stück i. hoch: Stücke, die schon für die Garantie zählen. leg: schon ein Legendäres dabei.
-- Gibt es eine Seltenheit im Topf nicht, zählt ihr Anteil zur nächsten darunter, sonst darüber. Im Schwerpunkt zählt nur, was dort noch fehlt.
create function public._pack_schritt(p public.packs, w int[], da int[], fo int[], offen int[], ohne int, i int, hoch int, leg boolean) returns int[] language plpgsql immutable set search_path to '' as $$
declare g int[] := '{0,0,0,0}'; topf int[] := case when public._pack_fokus(p,fo,i) then fo else da end; ab int := 1; oben int; von int; z int;
begin
  if p.garantie_n - hoch > p.stuecke - i then ab := p.garantie_ab + 1; end if;
  if i = p.stuecke and not leg and ohne + 1 >= p.spaetestens and w[4] > 0 and offen[4] > 0 then ab := 4; end if;
  select max(r) into oben from generate_series(1,4) r where topf[r] > 0;
  if oben is null then return null; end if;
  ab := least(ab, oben);
  von := case when exists(select 1 from generate_series(ab,4) r where w[r] > 0) then ab else 1 end;
  for r in von..4 loop
    if w[r] = 0 then continue; end if;
    select coalesce(max(x) filter (where x <= r), min(x)) into z from generate_series(ab,4) x where topf[x] > 0;
    g[z] := g[z] + w[r];
  end loop;
  return g;
end $$;

-- Chancen für jedes Stück einzeln, vor dem Öffnen: alle Verläufe mit ihrer Wahrscheinlichkeit durchgerechnet
create function public._pack_aussicht(p public.packs, uid uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare l record; k text[]; q float8[]; nk text[]; nq float8[]; s int[]; g int[]; ges float8; x float8; summe float8[]; erg jsonb := '[]'::jsonb; fok boolean; n int[]; anteil float8;
begin
  select * into l from public._pack_lage(p, uid);
  -- ein Verlauf: fo (4), offen (4), hoch, leg
  k := array[array_to_string(l.fo || l.offen || array[0,0], ',')]; q := array[1.0];
  for i in 1..p.stuecke loop
    summe := '{0,0,0,0}'; nk := '{}'; nq := '{}';
    for j in 1..cardinality(k) loop
      s := string_to_array(k[j], ',')::int[];
      g := public._pack_schritt(p, l.w, l.da, s[1:4], s[5:8], l.ohne, i, s[9], s[10] = 1); if g is null then return '[]'::jsonb; end if;
      fok := public._pack_fokus(p, s[1:4], i); ges := g[1]+g[2]+g[3]+g[4];
      for r in 1..4 loop
        if g[r] = 0 then continue; end if;
        x := q[j] * g[r] / ges; summe[r] := summe[r] + x; if i = p.stuecke then continue; end if;
        n := s; if r > p.garantie_ab then n[9] := least(n[9] + 1, p.garantie_n); end if; if r = 4 then n[10] := 1; end if;
        if n[4+r] = 0 then nk := nk || array_to_string(n, ','); nq := nq || x; continue; end if;
        n[4+r] := n[4+r] - 1; anteil := case when fok then 1 else s[r]::float8 / s[4+r] end;
        if anteil < 1 then nk := nk || array_to_string(n, ','); nq := nq || x * (1 - anteil); end if;
        if anteil > 0 then n[r] := n[r] - 1; nk := nk || array_to_string(n, ','); nq := nq || x * anteil; end if;
      end loop;
    end loop;
    erg := erg || jsonb_build_array((select jsonb_agg(jsonb_build_object('rarity', r-1, 'prozent', round((100*summe[r])::numeric, 2)) order by r) from generate_series(1,4) r where summe[r] > 0));
    select array_agg(a), array_agg(b) into k, q from (select a, sum(b) b from unnest(nk, nq) y(a,b) group by a) y;
  end loop;
  return erg;
end $$;

create function public._pack_fehlt(p_pack text, p_fokus boolean, uid uuid) returns int language sql stable security definer set search_path to '' as $$
  select count(*)::int from public._pack_topf(p_pack, p_fokus) t where not exists(select 1 from public.inventory v where v.player = uid and v.item = t.item) $$;

-- je_stueck: Chancen für jedes Stück einzeln, Garantie und 20er-Regel eingerechnet. chancen: dasselbe im Schnitt über alle Stücke, dazu was es gibt und was schon da ist
create function public.packs_liste() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'descr',p.descr,'preis',p.preis,'stuecke',p.stuecke,'karte',p.karte,'von',p.win_from,'bis',p.win_to,
      'kaufbar', p.aktiv and public._im_zeitraum(p.win_from,p.win_to), 'frei', g.n,
      'fokus', case when p.fokus_n > 0 then jsonb_build_object('stuecke',p.fokus_n,'typ',p.fokus_typ,'coll',p.fokus_coll,'fehlt',public._pack_fehlt(p.id,true,uid)) end,
      'garantie', case when p.garantie_n > 0 then jsonb_build_object('stuecke',p.garantie_n,'ab',p.garantie_ab) end,
      'je_stueck', a.j,
      'chancen', (select coalesce(jsonb_agg(jsonb_build_object('rarity',c.r,'prozent',c.p,'gesamt',l.da[c.r+1],'habe',l.da[c.r+1]-l.offen[c.r+1],
          'zurueck',(select zurueck from public.pack_chancen x where x.pack = p.id and x.rarity = c.r)) order by c.r),'[]'::jsonb)
        from (select (e->>'rarity')::int r, round(sum((e->>'prozent')::numeric)/p.stuecke,2) p from jsonb_array_elements(a.j) s, jsonb_array_elements(s) e group by 1) c),
      'spaetestens', case when l.w[4] > 0 and l.offen[4] > 0 then p.spaetestens end, 'noch', case when l.w[4] > 0 and l.offen[4] > 0 then greatest(1, p.spaetestens - l.ohne) end,
      'voll', l.offen = '{0,0,0,0}') order by p.sort),'[]'::jsonb)
    from public.packs p cross join lateral public._pack_lage(p, uid) l
    cross join lateral (select count(*) n from public.pack_geschenke x where x.player = uid and x.pack = p.id and x.offen) g
    cross join lateral (select public._pack_aussicht(p, uid) j) a
    where p.aktiv and public._im_zeitraum(p.win_from,p.win_to) or g.n > 0);
end $$;

-- p_key denkt sich das Gerät vor dem ersten Versuch aus und nimmt ihn beim Wiederholen wieder. Derselbe Schlüssel zahlt nie zweimal und bringt dasselbe Ergebnis
create function public.pack_oeffnen(p_pack text, p_key text, p_frei boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); p public.packs; l record; z public.pack_ziehungen; geschenk bigint; zid uuid := gen_random_uuid(); ganz boolean; fok boolean; g int[]; r int; x int;
  it text; n int; stk jsonb := '[]'::jsonb; gut int := 0; hoch int := 0; leg boolean := false; frei boolean := coalesce(p_frei,false); erg jsonb;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9-]{8,80}$' then raise exception 'Ungültiger Schlüssel'; end if;
  -- Ein Konto nach dem anderen: zwei Geräte oder ein Doppeltipp warten hier
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'kein Profil'; end if;
  select * into z from public.pack_ziehungen where player = uid and key = p_key;
  if found then return z.ergebnis || jsonb_build_object('dup',true,'coins',public.balance(uid)); end if;

  select * into p from public.packs where id = p_pack;
  if not found then raise exception 'Pack gibt es nicht'; end if;
  ganz := p.fokus_n = p.stuecke;
  select * into l from public._pack_lage(p, uid);
  if frei then
    select id into geschenk from public.pack_geschenke where player = uid and pack = p.id and offen order by id limit 1;
    if not found then raise exception 'Kein geschenktes Pack da'; end if;
  else
    if not p.aktiv or not public._im_zeitraum(p.win_from, p.win_to) then raise exception 'Pack gerade nicht erhältlich'; end if;
    if l.offen = '{0,0,0,0}' then raise exception 'Du hast schon alles aus diesem Pack'; end if;
    if public.balance(uid) < p.preis then raise exception 'Zu wenig Münzen'; end if;
  end if;
  for i in 1..p.stuecke loop
    fok := public._pack_fokus(p, l.fo, i);
    g := public._pack_schritt(p, l.w, l.da, l.fo, l.offen, l.ohne, i, hoch, leg);
    if g is null then raise exception 'Pack ist gerade leer'; end if;
    x := public._zufall(g[1]+g[2]+g[3]+g[4]); r := 1;
    while x >= g[r] loop x := x - g[r]; r := r + 1; end loop;
    if r > p.garantie_ab then hoch := hoch + 1; end if;
    leg := leg or r = 4;
    if l.offen[r] > 0 then
      n := public._zufall(case when fok then l.fo[r] else l.offen[r] end);
      select t.item into strict it from public._pack_topf(p.id, fok or ganz) t where t.rarity = r - 1 and not exists(select 1 from public.inventory v where v.player = uid and v.item = t.item) order by t.item offset n limit 1;
      insert into public.inventory(player, item) values (uid, it);
      l.offen[r] := l.offen[r] - 1;
      if l.fo[r] > 0 and exists(select 1 from public._pack_topf(p.id, true) t where t.item = it) then l.fo[r] := l.fo[r] - 1; end if;
      stk := stk || jsonb_build_object('item',it,'rarity',r-1);
    else
      select coalesce(max(zurueck),0) into n from public.pack_chancen where pack = p.id and rarity = r - 1;
      gut := gut + n; stk := stk || jsonb_build_object('item',null,'rarity',r-1,'muenzen',n);
    end if;
  end loop;

  erg := jsonb_build_object('id',zid,'pack',p.id,'frei',frei,'preis',case when frei then 0 else p.preis end,'stuecke',stk,'zurueck',gut);
  insert into public.pack_ziehungen(id,player,key,pack,frei,preis,ergebnis) values (zid,uid,p_key,p.id,frei,case when frei then 0 else p.preis end,erg);
  if frei then update public.pack_geschenke set ziehung = zid, offen = false where id = geschenk;
  else insert into public.ledger(player,amount,reason,ref) values (uid,-p.preis,'Kauf: '||p.name,zid); end if;
  -- Der Grund beginnt mit Kauf, damit das Zurückgezahlte nicht als verdient zählt
  if gut > 0 then insert into public.ledger(player,amount,reason,ref) values (uid,gut,'Kauf zurück: '||p.name,zid); end if;
  insert into public.pack_zaehler as c (player,pack,ohne) values (uid,p.id,case when leg then 0 else 1 end) on conflict (player,pack) do update set ohne = case when leg then 0 else c.ohne + 1 end;
  return erg || jsonb_build_object('dup',false,'coins',public.balance(uid));
end $$;

create function public._pack_schenken(p uuid, p_pack text, p_grund text) returns boolean language plpgsql security definer set search_path to '' as $$
begin insert into public.pack_geschenke(player,pack,grund) values (p,p_pack,p_grund) on conflict do nothing; return found; end $$;

-- Tägliche Belohnung -----------------------------------------------------------------------------------------------------
create function public.tag_abholen() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); heute date; n int; t public.tages_reihe; schon boolean := false;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'kein Profil'; end if;
  heute := public._today();
  select nr into n from public.tages_abholung where player = uid and tag = heute;
  schon := found;
  if not schon then
    -- Gezählt wird, wie oft abgeholt wurde. Ausgelassene Tage kosten nichts
    select 1 + (count(*) % (select count(*) from public.tages_reihe))::int into n from public.tages_abholung where player = uid;
    insert into public.tages_abholung(player,tag,nr) values (uid,heute,n);
  end if;
  select * into t from public.tages_reihe where nr = n;
  if not schon then
    if t.muenzen > 0 then insert into public.ledger(player,amount,reason) values (uid,t.muenzen,'Tägliche Belohnung'); end if;
    if t.pack is not null then perform public._pack_schenken(uid,t.pack,'Tag '||heute); end if;
  end if;
  return jsonb_build_object('nr',n,'muenzen',t.muenzen,'pack',t.pack,'schon',schon,'coins',public.balance(uid));
end $$;

-- Verdiente Stücke -------------------------------------------------------------------------------------------------------
-- Was in einem Spiel steckt, gerechnet aus den Pfeilen. Eine Aufnahme zählt, wenn die Kamera sie gezählt hat, höchstens ein Pfeil darin korrigiert.
-- Ein Leg zählt nur, wenn seine Aufnahmen genau 501 ergeben, höchstens ein Pfeil je neun korrigiert.
create function public._leistung_werte(p_visits jsonb, p_start int) returns table(metrik text, wert numeric) language plpgsql immutable set search_path to '' as $$
declare v jsonb; s int; nd int; nc int; letzt int; weg boolean; ss int[] := '{}'; dd int[] := '{}'; cc int[] := '{}'; pk int := 0; pf int := 0; j int; su int; d int; c int; i int := 0; grenz int := 0;
begin
  for v in select value from jsonb_array_elements(p_visits) loop
    select coalesce(sum(case when a.n between 1 and 20 or a.n = 25 then a.n * least(case when a.n = 25 then 2 else 3 end, greatest(0,a.m)) else 0 end),0), count(*), count(*) filter (where a.src = 'cam'),
      coalesce((array_agg(a.m order by a.o desc))[1],0) into s, nd, nc, letzt
      from (select (e.x->>'n')::int n, (e.x->>'m')::int m, e.x->>'src' src, e.o from jsonb_array_elements(v->'darts') with ordinality e(x,o)) a;
    i := i + 1; weg := coalesce(v->'bust' = 'true'::jsonb,false); if weg then s := 0; end if;
    ss := ss || s; dd := dd || nd; cc := cc || nc; pk := pk + s; pf := pf + nd;
    if s = 0 or s > 180 or nd > 3 then continue; end if;
    if nc >= greatest(1, nd - 1) then metrik := 'aufnahme'; wert := s; return next; end if;
    if v->'co' is distinct from to_jsonb(s) or letzt <> 2 or s > 170 then continue; end if;
    if nc >= greatest(1, nd - 1) then metrik := 'finish'; wert := s; return next; end if;
    if p_start = 501 then
      su := 0; d := 0; c := 0; j := i;
      while j > grenz and su < 501 loop su := su + ss[j]; d := d + dd[j]; c := c + cc[j]; j := j - 1; end loop;
      if su = 501 and d >= 9 and (d - c) * 9 <= d then metrik := 'leg'; wert := d; return next; end if;
    end if;
    grenz := i;
  end loop;
  if pf >= 15 then metrik := 'schnitt'; wert := round(3.0 * pk / pf, 2); return next; end if;
end $$;

create function public._reihe_passt(r public.leistungs_reihen, p_metrik text, w numeric) returns boolean language sql immutable set search_path to '' as $$
  select r.metrik = p_metrik and case when r.metrik = 'leg' then w <= r.grenze else w >= r.grenze end $$;

create function public._stufen_geben(p uuid) returns void language sql security definer set search_path to '' as $$
  insert into public.inventory(player,item) select l.player, s.item from public.leistung l join public.leistungs_stufen s on s.reihe = l.reihe and s.zahl <= l.stand
  where s.item is not null and (p is null or l.player = p) on conflict do nothing $$;

-- Kommt ein Stück oder eine Stufe dazu, bekommen es alle, die sie schon erreicht haben
create function public._stufen_neu() returns trigger language plpgsql security definer set search_path to '' as $$ begin
  if exists(select 1 from public.leistungs_stufen s join public.items i on i.id = s.item where i.quelle <> 'verdient') then raise exception 'Stufen geben nur Stücke mit quelle verdient'; end if;
  perform public._stufen_geben(null); return null; end $$;
create trigger leistungs_stufen_neu after insert or update on public.leistungs_stufen for each statement execute function public._stufen_neu();

-- Zählt gespeicherte Spiele nach. Nur nach oben, darum schadet Wiederholen nicht. Alte Spiele kennen nur das höchste Finish und das beste Leg
create function public._leistung_nachzaehlen(p uuid) returns void language sql security definer set search_path to '' as $$
  with s as (select m.id, mp.idx, m.mode, m.verified ver, m.opts->>'start' st, mp.won, mp.summary su, (select count(*) from public.match_players o where o.match = m.id) np
      from public.match_players mp join public.matches m on m.id = mp.match where mp.player = p and m.mode <> 'import'),
    a as (select s.id, s.su, sum(t.n * t.m) w, count(*) nd, count(*) filter (where t.src = 'cam') nc, (array_agg(t.m order by t.id desc))[1] letzt
      from s join public.throws t on t.match = s.id and t.idx = s.idx where s.mode = 'x01' group by s.id, s.idx, s.su, t.visit),
    w(metrik,wert) as (
      select 'aufnahme', a.w::numeric from a where a.nd <= 3 and a.nc >= greatest(1,a.nd-1)
      union all select 'finish', x.w from (select distinct a.id, a.w::numeric w from a where a.w between 2 and 170 and a.letzt = 2 and a.nc >= greatest(1,a.nd-1) and a.su->'hico' = to_jsonb(a.w)) x
      union all select 'leg', (su->>'best')::numeric from s where ver and mode = 'x01' and st = '501' and (su->>'best')::numeric >= 9
      union all select 'schnitt', (su->>'avg')::numeric from s where ver and mode = 'x01' and (su->>'xd')::numeric >= 15
      union all select 'sieg', 1 from s where ver and won and np > 1 and su->'multi' = 'true'::jsonb)
  insert into public.leistung(player,reihe,stand) select p, r.id, count(*) from public.leistungs_reihen r join w on public._reihe_passt(r, w.metrik, w.wert) group by r.id
  on conflict (player,reihe) do update set stand = greatest(public.leistung.stand, excluded.stand) $$;

-- Nach dem Speichern eines Spiels: Stufen und geschenkte Packs. Die Antwort nennt nur, was wirklich im Schrank liegt
create function public._nach_spiel(r jsonb, p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare e jsonb; pl jsonb; pid uuid; neu jsonb := '[]'::jsonb; ve jsonb; pa jsonb; q record; ver boolean := coalesce((r->>'verified')::boolean,false);
begin
  if coalesce((r->>'dup')::boolean,false) or jsonb_typeof(r->'players') is distinct from 'array' then return r; end if;
  for e in select value from jsonb_array_elements(r->'players') loop
    pid := (e->>'player')::uuid; pl := p->'players'->((e->>'idx')::int); ve := '[]'::jsonb; pa := '[]'::jsonb;
    for q in with w as (select * from public._leistung_werte(pl->'visits', case when p->'opts'->>'start' = '501' then 501 end) x where p->>'mode' = 'x01' and (ver or x.metrik <> 'schnitt')
          union all select 'sieg', 1 where ver and p->'multi' = 'true'::jsonb and pl->'won' = 'true'::jsonb and jsonb_array_length(p->'players') > 1)
        select x.id, count(*)::int n from public.leistungs_reihen x join w on public._reihe_passt(x, w.metrik, w.wert) group by x.id, x.sort order by x.sort loop
      insert into public.leistung(player,reihe,stand) values (pid,q.id,q.n) on conflict (player,reihe) do update set stand = public.leistung.stand + excluded.stand;
      ve := ve || coalesce((select jsonb_agg(jsonb_build_object('reihe',s.reihe,'stufe',s.stufe,'zahl',s.zahl,'item',s.item) order by s.stufe)
        from public.leistungs_stufen s join public.leistung l on l.player = pid and l.reihe = s.reihe where s.reihe = q.id and s.item is not null and s.zahl <= l.stand and s.zahl > l.stand - q.n),'[]'::jsonb);
    end loop;
    perform public._stufen_geben(pid);
    -- höchstens drei Level-Packs am Tag
    for q in select k, a.pack from public.pack_anlass a, generate_series((e->>'lv0')::int + 1, (e->>'lv1')::int) k where a.art = 'level' and k % a.wert::int = 0 order by k
        limit greatest(0, 3 - (select count(*) from public.pack_geschenke g where g.player = pid and g.grund like 'Level %' and g.at >= (public._today()::timestamp at time zone 'Europe/Berlin'))) loop
      if public._pack_schenken(pid, q.pack, 'Level '||q.k) then pa := pa || jsonb_build_object('pack',q.pack,'grund','Level '||q.k); end if; end loop;
    for q in select a.wert, a.pack, x.name from public.pack_anlass a join public.achievements x on x.id = a.wert
        where a.art = 'erfolg' and e->'achievements' @> jsonb_build_array(jsonb_build_object('id',a.wert)) order by a.wert loop
      if public._pack_schenken(pid, q.pack, 'Erfolg '||q.wert) then pa := pa || jsonb_build_object('pack',q.pack,'grund','Erfolg: '||q.name); end if; end loop;
    neu := neu || jsonb_build_array(e || jsonb_build_object('verdient',ve,'packs',pa));
  end loop;
  return r || jsonb_build_object('players',neu);
end $$;

-- Alles für Startseite und Profil: heutige Belohnung, geschenkte Packs, Stand und nächste Stufe je Reihe
create function public.belohnungen() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'nicht angemeldet'; end if;
  select nr into n from public.tages_abholung where player = uid and tag = public._today();
  return jsonb_build_object(
    'tag', jsonb_build_object('abgeholt', n is not null, 'nr', coalesce(n, (select 1 + (count(*) % (select count(*) from public.tages_reihe))::int from public.tages_abholung where player = uid)),
      'reihe', (select jsonb_agg(jsonb_build_object('nr',nr,'muenzen',muenzen,'pack',pack) order by nr) from public.tages_reihe)),
    'geschenke', coalesce((select jsonb_object_agg(pack,c) from (select pack, count(*) c from public.pack_geschenke where player = uid and offen group by pack) x),'{}'::jsonb),
    'stufen', (select jsonb_agg(jsonb_build_object('reihe',r.id,'name',r.name,'hoehepunkt',r.hoehepunkt,'stand',coalesce(l.stand,0),
        'stufe',(select coalesce(max(s.stufe),0) from public.leistungs_stufen s where s.reihe = r.id and s.zahl <= coalesce(l.stand,0)),
        'naechste',(select jsonb_build_object('stufe',s.stufe,'zahl',s.zahl,'fehlt',s.zahl-coalesce(l.stand,0),'item',s.item) from public.leistungs_stufen s where s.reihe = r.id and s.zahl > coalesce(l.stand,0) order by s.zahl limit 1),
        'stufen',(select jsonb_agg(jsonb_build_object('stufe',s.stufe,'zahl',s.zahl,'item',s.item,'stueck',s.stueck) order by s.stufe) from public.leistungs_stufen s where s.reihe = r.id)) order by r.sort)
      from public.leistungs_reihen r left join public.leistung l on l.player = uid and l.reihe = r.id));
end $$;

-- Vorhandene Funktionen: je eine Stelle ------------------------------------------------------------------------------------
do $do$
declare st text[] := array[
    'submit_match(jsonb)', $a$return public._submit_match_kern(jsonb_build_object($a$, $b$p := (jsonb_build_object($b$,
    'submit_match(jsonb)', $a$else '{}'::jsonb end,'players',neu));$a$, $b$else '{}'::jsonb end,'players',neu));
  return public._nach_spiel(public._submit_match_kern(p), p);$b$,
    -- Die tägliche Belohnung verkleinert den Verdienst aus Spielen nicht. Das bleibt auch nach dem Rückweg
    '_submit_match_kern(jsonb)', $a$and reason not like 'Kauf%'$a$, $b$and reason not like 'Kauf%' and reason <> 'Tägliche Belohnung'$b$,
    -- Neue Arten von Stücken brauchen hier keine neue Liste mehr
    'set_loadout(jsonb)', $a$'shoes','head','acc') then continue; end if;$a$, $b$'shoes','head','acc') and not exists(select 1 from public.items where type = k) then continue; end if;$b$,
    'set_loadout(jsonb)', $a$if k in ('title','frame','voice','head','acc') then$a$, $b$if k not in ('shirt','flight','board','cel','pants','shoes') then$b$];
  i int; def text; f regprocedure;
begin
  for i in 0..array_length(st,1)/3-1 loop
    f := ('public.'||st[i*3+1])::regprocedure; def := pg_get_functiondef(f);
    if position(st[i*3+3] in def) > 0 then continue; end if;
    if (length(def) - length(replace(def, st[i*3+2], ''))) / length(st[i*3+2]) <> 1 then raise exception 'In % fehlt die erwartete Stelle, nichts geändert', f; end if;
    execute replace(def, st[i*3+2], st[i*3+3]);
  end loop;
end $do$;

do $$ declare f regprocedure; begin
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('_im_zeitraum','_zufall','_pack_topf','_pack_lage','_pack_fokus','_pack_schritt','_pack_aussicht','_pack_fehlt','_pack_schenken',
    '_leistung_werte','_reihe_passt','_stufen_geben','_stufen_neu','_leistung_nachzaehlen','_nach_spiel','packs_liste','pack_oeffnen','tag_abholen','belohnungen') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text !~ '(^|\.)_' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop;
end $$;

-- Einmal rückwirkend: Zähler aus den gespeicherten Spielen, Packs für schon erreichte Level und Erfolge
select public._leistung_nachzaehlen(id) from public.profiles;
select public._stufen_geben(null);
insert into public.pack_geschenke(player,pack,grund)
  select p.id, a.pack, 'Level '||k from public.pack_anlass a, public.profiles p, generate_series(1, public.level_of(p.xp)) k where a.art = 'level' and k % a.wert::int = 0
  union all select x.player, a.pack, 'Erfolg '||a.wert from public.pack_anlass a join public.player_achievements x on x.ach = a.wert where a.art = 'erfolg'
  on conflict do nothing;
