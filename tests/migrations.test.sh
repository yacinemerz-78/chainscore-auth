#!/bin/bash
# Script 007 exécuté sur une vraie base Postgres jetable (données fictives) : bash tests/migrations.test.sh
set -e; cd "$(dirname "$0")/.."; BIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); chmod 777 "$D"; RUN=""; [ "$(id -u)" = 0 ] && RUN="runuser -u postgres --"
trap '$RUN $BIN/pg_ctl -D $D/db stop -m immediate >/dev/null 2>&1; rm -rf "$D"' EXIT
$RUN $BIN/initdb -D $D/db -A trust -U postgres >/dev/null; $RUN $BIN/pg_ctl -D $D/db -o "-k $D -p 55432 -c listen_addresses=''" -w start >/dev/null
Q() { psql -h $D -p 55432 -U postgres -v ON_ERROR_STOP=1 -qAt "$@"; }; n=0; ok() { if [ "$2" = "$3" ]; then n=$((n+1)); echo "  ✔ $1"; else echo "  ✘ $1 → « $2 » au lieu de « $3 »"; exit 1; fi; }
Q <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);
create table auth.sessions(id int primary key, user_id uuid references auth.users); create table auth.refresh_tokens(id int, session_id int references auth.sessions on delete cascade);
create table profiles(id uuid primary key, role text default 'user'); create table subscriptions(user_id uuid unique, status text, stripe_customer_id text, stripe_subscription_id text, current_period_end timestamptz, updated_at timestamptz);
grant all on profiles, subscriptions to anon, authenticated, service_role; grant usage on schema public to anon, authenticated, service_role;
create function clean_expired_telegram_tokens() returns void language sql as 'select 1';
insert into auth.users values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002'); insert into auth.sessions values (1,'00000000-0000-4000-8000-000000000001'),(2,'00000000-0000-4000-8000-000000000001'),(3,'00000000-0000-4000-8000-000000000002'); insert into auth.refresh_tokens values (1,1),(2,2),(3,3); insert into profiles select id from auth.users;
SQL
ok "script 007 : contrôle final, 6 fois vrai" "$(Q -f supabase/migrations/007_admin_security.sql)" "t|t|t|t|t|t"; ok "…relancé sans erreur" "$(Q -f supabase/migrations/007_admin_security.sql 2>/dev/null)" "t|t|t|t|t|t"
ok "serveur : ferme les 2 sessions de la personne" "$(Q -c "set role service_role; select admin_revoke_sessions('00000000-0000-4000-8000-000000000001')")" "2"; ok "…et elles seules" "$(Q -c "select (select count(*) from auth.sessions) || '|' || (select count(*) from auth.refresh_tokens)")" "1|1"
for r in anon authenticated; do ok "$r : ne peut pas déconnecter quelqu'un" "$(Q -c "set role $r; select admin_revoke_sessions('00000000-0000-4000-8000-000000000002')" 2>&1 | grep -c 'permission denied')" 1; ok "$r : ne peut pas se nommer admin" "$(Q -c "set role $r; update profiles set role='admin'" 2>&1 | grep -c 'permission denied')" 1; ok "$r : ne peut pas s'offrir un abonnement" "$(Q -c "set role $r; insert into subscriptions(status) values ('active')" 2>&1 | grep -c 'permission denied')" 1; ok "$r : lecture inchangée" "$(Q -c "set role $r; select count(*) from profiles")" 2; done
ok "serveur : écrit toujours les rôles" "$(Q -c "set role service_role; update profiles set role='admin' where id::text like '%2' returning role")" admin
Q -f supabase/migrations/007_admin_security_rollback.sql; ok "retour arrière : droits d'origine" "$(Q -c "select has_table_privilege('authenticated','profiles','update') and to_regprocedure('admin_revoke_sessions(uuid)') is null")" t
echo; echo "$n réussis, 0 échoués"
