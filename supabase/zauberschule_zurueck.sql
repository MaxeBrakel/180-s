-- Rückweg zu migrations/20261231120000_zauberschule.sql. Wer etwas gekauft hat, bekommt die gezahlten Münzen zurück und trägt danach wieder das Grundteil.
-- Erst die App ohne Zauberschule live stellen, dann ausführen. Mehrfaches Ausführen schadet nicht.
begin;
-- Niemand kauft, während hier aufgeräumt wird
lock table public.inventory in share row exclusive mode;
-- Der Grund beginnt mit "Kauf": So zählt die Rückzahlung nicht auf das Tageslimit für verdiente Münzen
insert into public.ledger(player, amount, reason)
select l.player, -sum(l.amount), 'Kauf zurück: ' || i.name
from public.ledger l join public.items i on l.reason in ('Kauf: ' || i.name, 'Kauf zurück: ' || i.name)
where i.coll = 'zauber' group by l.player, i.name having sum(l.amount) < 0;
update public.profiles p set loadout = p.loadout || (
  select jsonb_object_agg(e.key, case e.key when 'shirt' then '"sh_black"'::jsonb when 'flight' then '"fl_basic"'::jsonb when 'board' then '"bd_classic"'::jsonb when 'cel' then '"cel_fist"'::jsonb else 'null'::jsonb end)
  from jsonb_each_text(p.loadout) e join public.items i on i.id = e.value and i.coll = 'zauber')
where exists (select 1 from jsonb_each_text(p.loadout) e join public.items i on i.id = e.value and i.coll = 'zauber');
delete from public.inventory v using public.items i where i.id = v.item and i.coll = 'zauber';
delete from public.items where coll = 'zauber';
commit;
