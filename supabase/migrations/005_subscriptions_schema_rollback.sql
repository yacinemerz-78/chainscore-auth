-- Retour arrière de 005 : retire les contraintes et index ajoutés.
-- Les colonnes ajoutées (stripe_*, current_period_end, updated_at) sont CONSERVÉES : les supprimer détruirait des données Stripe.
alter table public.subscriptions drop constraint if exists subscriptions_user_id_fkey;
alter table public.subscriptions alter column user_id drop not null;
drop index if exists public.subscriptions_stripe_subscription_key;
drop index if exists public.subscriptions_stripe_customer_key;
drop index if exists public.subscriptions_user_id_key;
