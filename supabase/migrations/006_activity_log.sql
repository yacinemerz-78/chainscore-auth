-- =============================================================================
-- Migration 006 — Créer public.activity_log (journal d'activité de l'admin)
-- À EXÉCUTER PAR TOI dans Supabase > SQL Editor. IDEMPOTENT (peut être relancée sans risque).
-- Retour arrière : 006_activity_log_rollback.sql
--
-- Constat (base de production, 20/12/2026) : la table n'existe pas ; /api/admin/activity
-- répondait 500 et logActivity() échouait sans bruit. Colonnes = celles que le code lit
-- et écrit (lib/activity.ts, app/api/admin/activity/route.ts, types/supabase.ts).
--
-- Sécurité : RLS activée SANS aucune policy et aucun droit pour anon / authenticated.
-- Seul le serveur (clé service_role, qui contourne la RLS) lit et écrit le journal.
-- user_id n'a volontairement PAS de clé étrangère : un journal ne doit jamais faire échouer
-- une action (inscription, connexion) parce qu'un profil n'existe pas encore ou n'existe plus.
-- =============================================================================

create table if not exists public.activity_log (
  id          uuid primary key default gen_random_uuid(),
  event_type  text        not null,   -- signup, login, oauth_login, subscription_change, admin_action, passkey_reset, account_deleted, error
  user_id     uuid,                   -- utilisateur concerné (sans FK, voir plus haut)
  user_email  text,                   -- dénormalisé pour l'affichage admin
  metadata    jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists activity_log_created_idx    on public.activity_log (created_at desc);
create index if not exists activity_log_event_type_idx on public.activity_log (event_type);
create index if not exists activity_log_user_id_idx    on public.activity_log (user_id);

-- Serveur uniquement : RLS active, aucune policy => ni anon ni authenticated ne voient rien.
alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
grant  all on public.activity_log to service_role;

-- Nettoyage conseillé à terme (non activé) : delete from public.activity_log where created_at < now() - interval '90 days';
