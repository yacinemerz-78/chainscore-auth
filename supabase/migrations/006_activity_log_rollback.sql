-- Retour arrière de la migration 006 : supprime le journal d'activité (DESTRUCTIF : les lignes sont perdues).
drop table if exists public.activity_log;
