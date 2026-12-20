-- =============================================================================
-- Retour arrière de la migration 003 (alertes e-mail)
-- Supprime les réglages et l'état d'alertes. Idempotent.
-- Les réglages saisis par les utilisateurs sont PERDUS (pensez à exporter avant).
-- =============================================================================
drop table if exists public.alert_state;
drop table if exists public.alert_settings;
-- La fonction public.set_updated_at() est volontairement conservée (réutilisable, sans effet seule).
