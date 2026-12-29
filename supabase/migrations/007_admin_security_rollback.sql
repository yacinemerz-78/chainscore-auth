-- Retour arrière de la migration 007 (l'ancienne fonction Telegram, inutilisée, n'est pas recréée)
drop function if exists public.admin_revoke_sessions(uuid);
grant insert, update, delete, truncate on public.profiles      to anon, authenticated;
grant insert, update, delete, truncate on public.subscriptions to anon, authenticated;
