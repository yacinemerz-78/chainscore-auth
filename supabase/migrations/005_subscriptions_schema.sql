-- =============================================================================
-- Migration 005 — Aligner public.subscriptions sur ce que le code attend
-- À EXÉCUTER PAR TOI dans Supabase > SQL Editor. IDEMPOTENT.
-- Retour arrière : 005_subscriptions_schema_rollback.sql
--
-- Constat (base de production, 20/12/2026) : subscriptions(id, created_at, user_id,
-- status, trial_end), clé primaire sur id seulement, aucun UNIQUE sur user_id, aucune FK.
-- Or le code fait `upsert(..., { onConflict: "user_id" })` (webhook Stripe x4, inscription,
-- admin x2) et écrit stripe_customer_id, stripe_subscription_id, current_period_end,
-- updated_at : sans ce script ces écritures échouent.
-- =============================================================================

-- ── 0. Garde-fous : on s'arrête AVANT toute modification s'il y a un problème ──
do $$
declare dup text; nul int;
begin
  select string_agg(user_id::text || ' (' || n || ' lignes)', ', ') into dup
  from (select user_id, count(*) n from public.subscriptions where user_id is not null group by user_id having count(*) > 1) d;
  if dup is not null then
    raise exception 'DOUBLONS dans subscriptions.user_id : %. Garde une seule ligne par utilisateur puis relance.', dup;
  end if;
  select count(*) into nul from public.subscriptions where user_id is null;
  if nul > 0 then
    raise exception '% ligne(s) de subscriptions sans user_id. Corrige-les puis relance.', nul;
  end if;
end $$;

-- ── 1. Colonnes écrites par le webhook Stripe et l'admin (absentes en production) ──
alter table public.subscriptions
  add column if not exists stripe_customer_id     text,
  add column if not exists stripe_subscription_id text,
  add column if not exists current_period_end     timestamptz,
  add column if not exists updated_at             timestamptz not null default now();

-- ── 2. Un seul abonnement par utilisateur : indispensable à onConflict "user_id" ──
create unique index if not exists subscriptions_user_id_key on public.subscriptions (user_id);

-- ── 3. Identifiants Stripe uniques (si renseignés), comme dans supabase/schema.sql ──
create unique index if not exists subscriptions_stripe_customer_key
  on public.subscriptions (stripe_customer_id) where stripe_customer_id is not null;
create unique index if not exists subscriptions_stripe_subscription_key
  on public.subscriptions (stripe_subscription_id) where stripe_subscription_id is not null;

-- ── 4. user_id NOT NULL (vérifié en 0 : aucune ligne nulle) ──
alter table public.subscriptions alter column user_id set not null;

-- ── 5. Clé étrangère user_id → profiles (suppression en cascade), seulement si aucun orphelin ──
do $$
declare orph int;
begin
  if exists (select 1 from pg_constraint where conname = 'subscriptions_user_id_fkey' and conrelid = 'public.subscriptions'::regclass) then
    return;
  end if;
  select count(*) into orph from public.subscriptions s
    where not exists (select 1 from public.profiles p where p.id = s.user_id);
  if orph > 0 then
    raise notice 'FK non créée : % abonnement(s) sans profil correspondant. Le reste du script est appliqué.', orph;
  else
    alter table public.subscriptions
      add constraint subscriptions_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
end $$;
