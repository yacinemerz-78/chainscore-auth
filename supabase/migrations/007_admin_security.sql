-- =============================================================================
-- Migration 007 — Admin : déconnexion à distance et second verrou sur les droits
-- À EXÉCUTER PAR YAYOU dans Supabase > SQL Editor. IDEMPOTENT (peut être relancée sans risque).
-- Retour arrière : 007_admin_security_rollback.sql
-- Aucune donnée n'est modifiée.
-- =============================================================================

-- ── 1. Déconnecter une personne de tous ses appareils (bouton « Déco. ») ──
create or replace function public.admin_revoke_sessions(target uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  delete from auth.sessions where user_id = target;   -- les jetons de renouvellement partent avec la session
  get diagnostics n = row_count;
  return n;
end;
$$;
-- Réservée au serveur
revoke all on function public.admin_revoke_sessions(uuid) from public, anon, authenticated;
grant execute on function public.admin_revoke_sessions(uuid) to service_role;

-- ── 2. Second verrou : seul le serveur écrit les rôles et les abonnements ──
-- Les règles d'accès l'interdisent déjà ; ce verrou protège même si une règle était ajoutée par erreur.
revoke insert, update, delete, truncate on public.profiles      from anon, authenticated;
revoke insert, update, delete, truncate on public.subscriptions from anon, authenticated;

-- ── 3. Reste de l'ancien système Telegram ──
drop function if exists public.clean_expired_telegram_tokens();

-- ── Contrôle : les 6 colonnes doivent afficher « true » ──
select
  has_function_privilege('service_role', 'public.admin_revoke_sessions(uuid)', 'execute')          as serveur_peut_deconnecter,
  not has_function_privilege('authenticated', 'public.admin_revoke_sessions(uuid)', 'execute')     as utilisateur_ne_peut_pas,
  not has_table_privilege('authenticated', 'public.profiles', 'insert, update, delete')            as roles_verrouilles,
  not has_table_privilege('authenticated', 'public.subscriptions', 'insert, update, delete')       as abonnements_verrouilles,
  has_table_privilege('service_role', 'public.profiles', 'update')                                 as serveur_ecrit,
  (select count(*) = 4 from information_schema.columns where table_schema = 'public' and table_name = 'subscriptions'
     and column_name in ('stripe_customer_id', 'stripe_subscription_id', 'current_period_end', 'updated_at')) as colonnes_stripe_presentes;
