-- Beide Funktionen rufen nur andere Serverfunktionen auf, die laufen mit eigenen Rechten. Die App braucht sie nicht direkt.
-- ZURÜCK  grant execute on function public.player_stats(uuid), public.get_profile(uuid) to authenticated;
revoke execute on function public.player_stats(uuid) from public, anon, authenticated;
revoke execute on function public.get_profile(uuid) from public, anon, authenticated;
