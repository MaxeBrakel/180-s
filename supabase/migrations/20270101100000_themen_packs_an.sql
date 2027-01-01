-- Die vier Themen-Packs sind im Shop. Zurück: aktiv = false
update public.packs set aktiv = true where id in ('thema_kopf','thema_kleidung','thema_board','thema_jubel') and not aktiv;
