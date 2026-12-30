-- Rückweg zu migrations/20261230112738_freunde.sql. Löscht alle Freundschaften, Anfragen, Blockierungen und Links. Spiele und Konten bleiben, wie sie sind.
-- Vorher freund_profil_zurueck.sql ausführen, falls das Profil schon eingespielt ist (migrations/20261230140117_freund_profil.sql).
drop function public.freunde_liste(), public.freund_frage(text), public.freund_antwort(uuid,text), public.freund_zurueck(uuid), public.freund_ende(uuid,boolean), public.freund_frei(uuid),
  public.freund_link(), public.freund_link_zeig(text), public.freund_link_ja(text), public._freund_link(uuid,text), public._freund_bilanz(uuid,uuid[]), public._freund_werte(uuid[]),
  public._freund_zu(uuid,uuid), public._freund_neu(uuid,uuid), public._freund_tag(uuid), public._freund_dicht(uuid,uuid), public._freund_sperre(uuid,uuid), public._freund_kopf(uuid), public._freund_ich();
drop index public.matches_gid;
drop table public.freund_zaehler, public.freund_links, public.freund_block, public.freund_anfragen, public.freunde;
