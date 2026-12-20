/**
 * GET /api/admin/stats — KPIs du dashboard admin
 * Protégé : service_role + vérification admin en middleware
 */
export const dynamic = "force-dynamic"; // désactive le cache Vercel sur cette route

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminEmail, adminEmailsInFilter } from "@/lib/admin";

export async function GET() {
  // Vérifier que c'est bien l'admin connecté
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  // Liste ADMIN_EMAILS (même logique que middleware et admin/page.tsx)
  const isAdminByEmail = isAdminEmail(user.email);

  if (!isAdminByEmail) {
    // Fallback : vérification rôle en DB via service_role (bypass RLS)
    const service = createAdminClient();
    const { data: profile } = await service.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  // ── Calcul des stats directement en JS (plus fiable que service.rpc) ────────
  // La fonction SQL `get_admin_stats()` peut retourner NULL si elle n'est pas
  // encore déployée sur le projet Supabase. On calcule ici les mêmes valeurs
  // avec des requêtes simples via service_role (bypass RLS garanti).
  // createAdminClient : vraie clé service_role, sans session utilisateur (sinon la RLS
  // de l'admin connecté s'appliquerait et tous les compteurs retomberaient à 0).
  const service = createAdminClient();
  const nowIso = new Date().toISOString();

  const [
    resUsers,
    resTrialing,
    resActive,
    resCanceled,
  ] = await Promise.all([
    // Inscrits = comptes clients : on retire les admins (role='admin' ou adresse de ADMIN_EMAILS)
    // mais PAS les profils à role NULL (en SQL, NULL <> 'admin' n'est pas vrai : d'où le « is.null » explicite).
    (() => {
      let q = service
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .or("role.is.null,role.neq.admin");
      const adminIn = adminEmailsInFilter();
      if (adminIn) q = q.not("email", "in", adminIn);
      return q;
    })(),
    // Essais EN COURS = statut trialing et fin d'essai non dépassée.
    service
      .from("subscriptions")
      .select("*", { count: "exact", head: true })
      .eq("status", "trialing")
      .or(`trial_end.is.null,trial_end.gt.${nowIso}`),
    service
      .from("subscriptions")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    service
      .from("subscriptions")
      .select("*", { count: "exact", head: true })
      .eq("status", "canceled"),
  ]);

  // Log des erreurs éventuelles pour diagnostic
  if (resUsers.error)    console.error("[stats] profiles error:", resUsers.error.message);
  if (resTrialing.error) console.error("[stats] trialing error:", resTrialing.error.message);
  if (resActive.error)   console.error("[stats] active error:", resActive.error.message);
  if (resCanceled.error) console.error("[stats] canceled error:", resCanceled.error.message);

  const stats = {
    total_users:  resUsers.count    ?? 0,
    trialing:     resTrialing.count ?? 0,
    active:       resActive.count   ?? 0,
    canceled:     resCanceled.count ?? 0,
    mrr_estimate: (resActive.count ?? 0) * 2,
  };

  return NextResponse.json(stats);
}
