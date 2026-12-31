-- Rückweg für 20270101090000_packs.sql. Erst die App ohne Packs live stellen. Gezogenes und Verdientes bleibt im Schrank, Münzen bleiben.
-- Offene geschenkte Packs werden in Münzen zum Preis des Packs ausgezahlt und gelten als eingelöst.
-- ES BLEIBEN: pack_ziehungen (Kaufschlüssel), pack_geschenke, pack_zaehler, tages_abholung, leistung und items.quelle. So gibt es nach erneutem Einspielen nichts doppelt,
-- und Stücke nur für Packs bleiben es. Die App kommt an diese Tabellen nicht heran. Nach erneutem Einspielen auch die neueste *_stuecke.sql noch einmal ausführen.
-- PRÜFEN  bash supabase/packs_rueckweg_test.sh
begin;
lock table public.pack_geschenke in exclusive mode;
insert into public.ledger(player,amount,reason) select g.player, sum(p.preis), 'Kauf zurück: geschenkte Packs' from public.pack_geschenke g join public.packs p on p.id = g.pack where g.offen group by g.player;
update public.pack_geschenke set offen = false where offen;
do $do$
declare st text[] := array[
    'submit_match(jsonb)', $b$p := (jsonb_build_object($b$, $a$return public._submit_match_kern(jsonb_build_object($a$,
    'submit_match(jsonb)', $b$
  return public._nach_spiel(public._submit_match_kern(p), p);$b$, '',
    'set_loadout(jsonb)', $b$ and not exists(select 1 from public.items where type = k) then continue; end if;$b$, $a$ then continue; end if;$a$,
    'set_loadout(jsonb)', $b$if k not in ('shirt','flight','board','cel','pants','shoes') then$b$, $a$if k in ('title','frame','voice','head','acc') then$a$];
  i int; def text; f regprocedure;
begin
  for i in 0..array_length(st,1)/3-1 loop
    f := ('public.'||st[i*3+1])::regprocedure; def := pg_get_functiondef(f);
    if position(st[i*3+2] in def) = 0 then raise exception 'In % fehlt die erwartete Stelle, nichts geändert', f; end if;
    execute replace(def, st[i*3+2], st[i*3+3]);
  end loop;
end $do$;
drop function public.packs_liste(), public.pack_oeffnen(text,text,boolean), public.tag_abholen(), public.belohnungen(), public._nach_spiel(jsonb,jsonb), public._leistung_nachzaehlen(uuid);
drop trigger leistungs_stufen_neu on public.leistungs_stufen;
drop function public._stufen_neu(), public._stufen_geben(uuid), public._reihe_passt(public.leistungs_reihen,text,numeric), public._leistung_werte(jsonb,int), public._pack_schenken(uuid,text,text),
  public._pack_aussicht(public.packs,uuid), public._pack_schritt(public.packs,int[],int[],int[],int[],int,int,int,boolean), public._pack_fokus(public.packs,int[],int), public._pack_lage(public.packs,uuid),
  public._pack_fehlt(text,boolean,uuid), public._pack_topf(text,boolean), public._zufall(int), public._im_zeitraum(text,text);
drop table public.leistungs_stufen, public.leistungs_reihen, public.tages_reihe, public.pack_anlass, public.pack_chancen, public.packs;
commit;
