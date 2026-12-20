-- =============================================================================
-- DIAGNOSTIC (lecture seule — ne modifie rien) : pourquoi les compteurs admin pourraient être à 0
-- À coller dans Supabase > SQL Editor et à me renvoyer le résultat des 4 blocs.
-- =============================================================================

-- 1. Combien de lignes existent VRAIMENT (le SQL Editor tourne avec les droits du propriétaire)
select 'profiles' as table_name, count(*) as lignes from public.profiles
union all select 'subscriptions', count(*) from public.subscriptions
union all select 'auth.users', count(*) from auth.users;

-- 2. Statuts réels des abonnements (aucune donnée personnelle)
select status, (trial_end > now()) as essai_non_expire, count(*) from public.subscriptions group by 1, 2 order by 1, 2;

-- 3. Policies RLS réelles sur les tables lues par l'admin
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies where schemaname = 'public' and tablename in ('profiles', 'subscriptions', 'activity_log')
order by tablename, policyname;

-- 4. RLS activée ? et droits de table pour service_role / authenticated
select c.relname as table_name, c.relrowsecurity as rls_active, c.relforcerowsecurity as rls_forcee
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('profiles', 'subscriptions', 'activity_log');

select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as droits
from information_schema.role_table_grants
where table_schema = 'public' and table_name in ('profiles', 'subscriptions', 'activity_log')
  and grantee in ('anon', 'authenticated', 'service_role')
group by 1, 2 order by 1, 2;
