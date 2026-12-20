/**
 * Client Supabase côté serveur (Server Components, API Routes, Middleware)
 * Lit et écrit les cookies via next/headers.
 * Note: générique <Database> retiré — l'inférence causait des 'never' sur Vercel.
 */
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createServerClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Parameters<typeof cookieStore.set>[2] }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll appelé depuis un Server Component — ignoré (le middleware gère le refresh)
          }
        },
      },
    }
  );
}

/**
 * Client « administrateur » : clé service_role, SANS aucune session utilisateur.
 *
 * Pourquoi un client à part : createServiceClient() ci-dessous transmet les cookies de
 * l'utilisateur connecté ; supabase-js envoie alors le JWT de cet utilisateur à la place
 * de la clé service_role, et la RLS s'applique comme pour un utilisateur ordinaire
 * (constaté : l'admin ne voyait que sa propre ligne, d'où des compteurs à 0).
 * Ce client-ci ne lit ni n'écrit aucun cookie : toutes les requêtes partent avec la
 * clé service_role (RLS contournée). À n'utiliser qu'APRÈS une vérification d'admin
 * explicite, côté serveur uniquement.
 */
export function createAdminClient() {
  return createSupabaseJsClient<any>( // eslint-disable-line @typescript-eslint/no-explicit-any
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
}

/**
 * Client avec le service_role key — UNIQUEMENT pour les API routes serveur.
 * Ne jamais exposer côté client.
 * ⚠ Reçoit les cookies de la requête : s'il y a une session, la RLS de cet utilisateur
 * s'applique (voir createAdminClient pour un accès réellement service_role).
 */
export async function createServiceClient() {
  const cookieStore = await cookies();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createServerClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Parameters<typeof cookieStore.set>[2] }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );
}
