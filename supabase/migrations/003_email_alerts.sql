-- =============================================================================
-- Migration 003 — Alertes e-mail (remplace Telegram)
-- À exécuter dans Supabase > SQL Editor. IDEMPOTENT : réexécutable sans erreur
-- ni doublon. Retour arrière : 003_email_alerts_rollback.sql
-- =============================================================================

-- ── 0. Fonction de mise à jour de updated_at ────────────────────────────────
-- Absente de la base de production (constaté à l'exécution) : créée ici.
-- `create or replace` : sans effet si elle existe déjà avec le même rôle.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 1. Réglages d'alertes (un enregistrement par utilisateur) ────────────────
create table if not exists public.alert_settings (
  user_id        uuid        primary key references public.profiles(id) on delete cascade,
  alt_email      text        default null,                 -- adresse alternative (sinon l'e-mail du compte)
  score_enabled  boolean     not null default true,        -- token détenu sous 40/100
  meteo_enabled  boolean     not null default true,        -- chute de la Météo Globale
  price_enabled  boolean     not null default true,        -- seuils de prix par actif
  daily_enabled  boolean     not null default true,        -- bilan quotidien de 8 h (Paris)
  price_rules    jsonb       not null default '[]'::jsonb, -- [{id, coin, name, dir:'above'|'below', value, quote:'eur'|'usd'}]
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint alert_settings_alt_email_chk
    check (alt_email is null or (char_length(alt_email) <= 254 and alt_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  constraint alert_settings_rules_chk
    check (jsonb_typeof(price_rules) = 'array' and jsonb_array_length(price_rules) <= 20)
);

drop trigger if exists alert_settings_updated_at on public.alert_settings;
create trigger alert_settings_updated_at
  before update on public.alert_settings
  for each row execute function public.set_updated_at();

alter table public.alert_settings enable row level security;

-- Chaque utilisateur ne voit et ne modifie QUE ses propres réglages
drop policy if exists "alert_settings: SELECT propre" on public.alert_settings;
create policy "alert_settings: SELECT propre"
  on public.alert_settings for select using (auth.uid() = user_id);

drop policy if exists "alert_settings: INSERT propre" on public.alert_settings;
create policy "alert_settings: INSERT propre"
  on public.alert_settings for insert with check (auth.uid() = user_id);

drop policy if exists "alert_settings: UPDATE propre" on public.alert_settings;
create policy "alert_settings: UPDATE propre"
  on public.alert_settings for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "alert_settings: DELETE propre" on public.alert_settings;
create policy "alert_settings: DELETE propre"
  on public.alert_settings for delete using (auth.uid() = user_id);

-- ── 2. État du moteur d'alertes (anti-doublon, verrou) — serveur uniquement ──
-- Écrit uniquement par la clé service_role (qui contourne la RLS). Les
-- utilisateurs peuvent seulement LIRE leur propre ligne (aucune écriture).
create table if not exists public.alert_state (
  user_id          uuid        primary key references public.profiles(id) on delete cascade,
  state            jsonb       not null default '{}'::jsonb,  -- référence Météo, scores sous le seuil, seuils de prix déclenchés
  last_daily_on    date        default null,                  -- dernier jour (Paris) où le bilan quotidien est parti
  lock_until       timestamptz default null,                  -- verrou : deux exécutions ne traitent jamais le même utilisateur
  last_run_at      timestamptz default null,
  last_alert_at    timestamptz default null,
  last_alert_text  text        default null,
  last_manual_at   timestamptz default null,                  -- limite d'envois manuels (bilan / test)
  updated_at       timestamptz not null default now()
);

alter table public.alert_state enable row level security;

drop policy if exists "alert_state: SELECT propre" on public.alert_state;
create policy "alert_state: SELECT propre"
  on public.alert_state for select using (auth.uid() = user_id);
-- (aucune politique INSERT / UPDATE / DELETE : écriture réservée à service_role)
