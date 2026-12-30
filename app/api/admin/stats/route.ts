/**
 * GET /api/admin/stats — KPIs du dashboard admin
 * Protégé : service_role + vérification admin en middleware
 */
export const dynamic = "force-dynamic"; // désactive le cache Vercel sur cette route

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminEmail, getAdminEmails } from "@/lib/admin";
import { logAdminError, logAdminInfo, describeServiceKey } from "@/lib/admin-log";
import { PRICING } from "@/lib/legal";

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

  // ── Calcul des stats ───────────────────────────────────────────────────────
  // On lit les lignes (profiles : id, email, role ; subscriptions : status, trial_end) et on compte
  // en JS : aucun filtre PostgREST subtil (or / not.in) qui pourrait renvoyer 0 sans erreur, et le
  // détail sert au journal serveur. createAdminClient : vraie clé service_role, sans session
  // utilisateur (sinon la RLS de l'admin connecté s'appliquerait et tout retomberait à 0).
  const service = createAdminClient();
  const now = Date.now();
  const adminEmails = getAdminEmails();

  const [profiles, subs, authTotal] = await Promise.all([
    readAll<{ id: string; email: string | null; role: string | null }>(service, "profiles", "id, email, role"),
    readAll<{ status: string | null; trial_end: string | null; stripe_subscription_id: string | null; current_period_end: string | null }>(service, "subscriptions", "status, trial_end, stripe_subscription_id, current_period_end"),
    service.auth.admin.listUsers({ page: 1, perPage: 1 }),
  ]);

  if (profiles.error) logAdminError("admin/stats", "lecture profiles", profiles.error);
  if (subs.error)     logAdminError("admin/stats", "lecture subscriptions", subs.error);
  if (authTotal.error) logAdminError("admin/stats", "listUsers (auth)", authTotal.error);

  // auth-js ne renseigne `total` que s'il y a plusieurs pages : on prend le plus grand de « total » et du nombre lu.
  const authData = authTotal.data as { total?: number; users?: unknown[] } | null;
  const authUsers = authTotal.error ? null : Math.max(authData?.total ?? 0, authData?.users?.length ?? 0);
  const keyKind = describeServiceKey();

  if (profiles.error || subs.error) {
    return NextResponse.json(
      { error: "Lecture des compteurs impossible : " + ((profiles.error ?? subs.error)?.message ?? "erreur inconnue"), diagnostic: { clé_service: keyKind } },
      { status: 500 }
    );
  }

  // Garde-fou 1 : Supabase Auth refuse la clé « admin » → ce n'est pas la vraie clé service_role (ou elle est périmée).
  // Dans ce cas la RLS s'applique aux lectures de tables et les compteurs seraient à 0 sans la moindre erreur.
  if (authTotal.error) {
    return NextResponse.json(
      { error: `La clé SUPABASE_SERVICE_ROLE_KEY est refusée par Supabase (${authTotal.error.message}) : compteurs non fiables. Vérifie la variable dans Vercel (nature détectée : ${keyKind}).`, diagnostic: { clé_service: keyKind } },
      { status: 500 }
    );
  }

  // Garde-fou 2 : des comptes existent dans Supabase Auth mais aucun profil n'est lisible → ce n'est pas « 0 inscrit »,
  // c'est une lecture bloquée (mauvaise clé, droits de table). On le dit au lieu d'afficher des zéros.
  if (profiles.rows.length === 0 && (authUsers ?? 0) > 0) {
    logAdminError("admin/stats", "profiles illisible", { code: "EMPTY_READ", message: `${authUsers} comptes Auth mais 0 profil lu — clé=${keyKind}` });
    return NextResponse.json(
      { error: `Aucun profil lisible alors que ${authUsers} comptes existent : clé service_role ou droits de la table profiles à vérifier.`, diagnostic: { clé_service: keyKind, comptes_auth: authUsers } },
      { status: 500 }
    );
  }

  const isAdminRow = (p: { email: string | null; role: string | null }) => p.role === "admin" || isAdminEmail(p.email, adminEmails);
  const customers = profiles.rows.filter((p) => !isAdminRow(p)); // role NULL compté, admins retirés
  const byStatus: Record<string, number> = {};
  for (const s of subs.rows) byStatus[s.status ?? "null"] = (byStatus[s.status ?? "null"] ?? 0) + 1;
  const trialingNow = subs.rows.filter((s) => s.status === "trialing" && (!s.trial_end || new Date(s.trial_end).getTime() > now)).length;

  // Revenu : seulement les abonnements payés par Stripe (un accès offert par un administrateur ne rapporte rien)
  // Annuel : reconnu à son échéance, à plus d'un mois (la base ne note pas la formule). Compté pour un douzième.
  const paying = subs.rows.filter((s) => s.status === "active" && s.stripe_subscription_id);
  const monthly = paying.reduce((sum, s) => sum + (Date.parse(s.current_period_end ?? "") > now + 32 * 86_400_000 ? PRICING.yearlyAmount / 12 : PRICING.monthlyAmount), 0);

  const stats = {
    total_users:  customers.length,
    trialing:     trialingNow,
    active:       byStatus["active"] ?? 0,
    canceled:     byStatus["canceled"] ?? 0,
    mrr_estimate: Math.round(monthly * 100) / 100,
  };

  const diagnostic = {
    profils_lus: profiles.rows.length,
    dont_admins: profiles.rows.length - customers.length,
    comptes_auth: authUsers,
    abonnements_lus: subs.rows.length,
    abonnements_par_statut: byStatus,
    essais_expirés: subs.rows.filter((s) => s.status === "trialing").length - trialingNow,
    clé_service: keyKind,
  };
  logAdminInfo("admin/stats", { ...stats, ...diagnostic });

  return NextResponse.json({ ...stats, diagnostic });
}

/** Lit toutes les lignes d'une table par pages de 1000 (plafond PostgREST) et remonte l'erreur Supabase telle quelle. */
async function readAll<T>(service: ReturnType<typeof createAdminClient>, table: string, columns: string) {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await service.from(table).select(columns).range(from, from + 999);
    if (error) return { rows, error };
    rows.push(...((data ?? []) as unknown as T[]));
    if (!data || data.length < 1000) return { rows, error: null };
  }
}
