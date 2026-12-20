-- =============================================================================
-- Migration 004 — Suppression des données Telegram (OPTIONNELLE, IRRÉVERSIBLE)
-- À n'exécuter QU'APRÈS validation du lot 3 : le code n'utilise plus ces colonnes.
-- Idempotent. Retour arrière structurel : voir en bas (les identifiants supprimés
-- ne sont pas récupérables).
-- =============================================================================
drop function if exists public.clean_expired_telegram_tokens();
drop index if exists public.profiles_telegram_chat_id_idx;
drop index if exists public.profiles_telegram_link_token_idx;

alter table public.profiles
  drop column if exists telegram_chat_id,
  drop column if exists telegram_linked_at,
  drop column if exists telegram_link_token,
  drop column if exists telegram_token_expires;

-- Retour arrière STRUCTUREL (sans les données) :
--   alter table public.profiles
--     add column if not exists telegram_chat_id text default null,
--     add column if not exists telegram_linked_at timestamptz default null,
--     add column if not exists telegram_link_token text default null,
--     add column if not exists telegram_token_expires timestamptz default null;
