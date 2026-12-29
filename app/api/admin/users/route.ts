/**
 * GET  /api/admin/users        — liste des utilisateurs avec abonnement
 * POST /api/admin/users        — actions de support (accès, essai, résiliation, déconnexion, suppression)
 */
export const dynamic = "force-dynamic"; // désactive le cache Vercel sur cette route

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { isAdminEmail, getAdminEmails } from "@/lib/admin";
import { logAdminError } from "@/lib/admin-log";
import { requireAdmin } from "@/lib/admin-auth";
import { cancelNow, liveSubscriptions, moveTrialEnd, stopRenewal, type SubRow } from "@/lib/stripe-admin";

// ── GET — liste utilisateurs ─────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("q") ?? "";
  const page   = parseInt(searchParams.get("page") ?? "1", 10);
  const limit  = 20;
  const from   = (page - 1) * limit;

  const service = createAdminClient();

  // ── 1. Récupérer les profils (sans jointure) ──────────────────────────────
  // La jointure inline `subscriptions(…)` peut silencieusement retourner 0
  // résultats si PostgREST n'a pas détecté la relation (FK pas encore reconnue).
  // On fait deux requêtes séparées pour garantir que les profils sont toujours
  // remontés, même sans abonnement associé.
  let profilesQuery = service
    .from("profiles")
    .select("id, email, full_name, role", { count: "exact" })
    .or("role.is.null,role.neq.admin")
    .order("email", { ascending: true })
    .range(from, from + limit - 1);
  // Les comptes de la liste ADMIN_EMAILS sont aussi des admins, même si leur role en base est NULL.
  // (un « neq » par adresse : syntaxe PostgREST la plus simple, sans liste entre guillemets)
  for (const adminMail of getAdminEmails()) profilesQuery = profilesQuery.neq("email", adminMail);

  if (search) {
    profilesQuery = profilesQuery.ilike("email", `%${search}%`);
  }

  const { data: profiles, count, error } = await profilesQuery;
  if (error) {
    logAdminError("admin/users", "lecture profiles", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!profiles || profiles.length === 0) {
    return NextResponse.json({ users: [], total: count ?? 0, page, limit });
  }

  // ── 2. Récupérer les abonnements pour ces profils ─────────────────────────
  const userIds = profiles.map((p) => p.id);
  const { data: subscriptions, error: subsError } = await service
    .from("subscriptions")
    .select("user_id, status, trial_end, current_period_end, stripe_subscription_id")
    .in("user_id", userIds);
  if (subsError) logAdminError("admin/users", "lecture subscriptions", subsError);

  // ── 3. Compte de connexion (auth.users) : inscription, adresse confirmée ou non, dernière connexion ──
  // Un appel par ligne affichée (20 au plus) : reste juste au-delà de 1 000 comptes, plafond de la liste complète.
  const accounts = await Promise.all(profiles.map(async (p) => {
    const { data, error: accountError } = await service.auth.admin.getUserById(p.id);
    if (accountError) logAdminError("admin/users", "lecture du compte de connexion", accountError);
    return [p.id, data?.user ?? null] as const;
  }));
  const accountById = Object.fromEntries(accounts);

  // Index abonnements par user_id pour lookup O(1)
  const subByUserId = Object.fromEntries(
    (subscriptions ?? []).map((s) => [s.user_id, s])
  );

  // ── 4. Assembler la réponse ───────────────────────────────────────────────
  const users = profiles.map((p) => ({
    ...p,
    created_at: accountById[p.id]?.created_at ?? null,
    login_email: accountById[p.id]?.email ?? null,
    confirmed: accountById[p.id] ? !!accountById[p.id]!.email_confirmed_at : null,
    last_sign_in_at: accountById[p.id]?.last_sign_in_at ?? null,
    subscriptions: subByUserId[p.id] ? [subByUserId[p.id]] : [],
  }));

  return NextResponse.json({ users, total: count ?? 0, page, limit });
}

// ── POST — actions de support ─────────────────────────────────────────────────
// Chaque action répond { message } : ce qui a réellement été fait, affiché tel quel à l'administrateur.
const DAY = 86_400_000;
const fmtDay = (d: string | Date) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
const refuse = (error: string, status = 409) => NextResponse.json({ error }, { status });
const done = (message: string) => NextResponse.json({ success: true, message });

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return refuse("Accès refusé", 403);

  const { action, userId, payload } = (await request.json().catch(() => ({}))) as { action?: string; userId?: string; payload?: { days?: number } };
  if (!action || typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) return refuse("action et userId requis", 400);

  const service = createAdminClient();
  const { data: target, error: targetError } = await service.from("profiles").select("email, role").eq("id", userId).maybeSingle();
  if (targetError) { logAdminError("admin/users", "lecture du compte", targetError); return refuse("Compte illisible pour le moment. Rien n'a été modifié.", 500); }
  if (!target) return refuse("Ce compte n'existe plus. Actualise la liste.", 404);
  if (target.role === "admin" || isAdminEmail(target.email)) return refuse("Ce compte est administrateur : retire-lui d'abord ce rôle.", 403);

  const log = (event_type: "subscription_change" | "admin_action" | "passkey_reset" | "account_deleted", metadata: Record<string, unknown>) =>
    logActivity({ event_type, user_id: event_type === "account_deleted" ? null : userId, user_email: target.email, metadata: { action, ...metadata, by_admin: admin.email } });
  const failed = (step: string, error: unknown, message: string) => { logAdminError("admin/users", step, error); return refuse(message, 502); };

  // ── Actions sans rapport avec l'abonnement ──────────────────────────────
  if (action === "reset_passkeys") {
    const { error } = await service.from("webauthn_credentials").delete().eq("user_id", userId);
    if (error) return failed(action, error, "Réinitialisation impossible : " + error.message);
    await log("passkey_reset", {});
    return done("Connexions biométriques effacées.");
  }

  if (action === "force_signout") {
    // Fonction de la migration 007 : Supabase n'offre pas d'autre moyen de fermer les sessions d'un tiers
    const { data: count, error } = await service.rpc("admin_revoke_sessions", { target: userId });
    if (error) return failed(action, error, error.code === "PGRST202" || error.code === "42883" ? "Déconnexion indisponible : le script 007 n'a pas encore été exécuté dans Supabase." : "Déconnexion impossible pour le moment.");
    await log("admin_action", { sessions: count });
    return done(count ? "Déconnecté de tous ses appareils." : "Aucune session ouverte : cette personne est déjà déconnectée.");
  }

  if (!["give_access", "extend_trial", "cancel_subscription", "delete_user"].includes(action)) return refuse("Action inconnue", 400);

  // ── Actions liées à l'abonnement : la situation réelle chez Stripe d'abord ──
  const { data: row, error: rowError } = await service.from("subscriptions").select("status, trial_end, stripe_customer_id, stripe_subscription_id").eq("user_id", userId).maybeSingle<SubRow>();
  if (rowError) return failed("lecture abonnement", rowError, "Abonnement illisible pour le moment. Rien n'a été modifié.");
  let live;
  try { live = await liveSubscriptions(userId, row); }
  catch (err) { return failed("lecture Stripe", err, "Stripe ne répond pas. Rien n'a été modifié, réessaie dans un instant."); }

  const save = (values: Record<string, unknown>) => service.from("subscriptions").upsert({ user_id: userId, ...values, updated_at: new Date().toISOString() }, { onConflict: "user_id" });

  if (action === "give_access") {
    if (live.length > 0) return refuse("Cette personne a déjà un abonnement Stripe : son accès suit ses paiements.");
    const { error } = await save({ status: "active", trial_end: null, stripe_subscription_id: null }); // aucun abonnement Stripe en cours (vérifié ci-dessus)
    if (error) return failed(action, error, "Accès non enregistré : " + error.message);
    await log("subscription_change", { new_status: "active", offered: true });
    return done("Accès offert, sans paiement et sans date de fin.");
  }

  if (action === "extend_trial") {
    const days = payload?.days ?? 7;
    if (!Number.isInteger(days) || days < 1 || days > 90) return refuse("Durée invalide", 400);
    const paying = live.find((s) => s.status !== "trialing");
    if (paying) return refuse("Cette personne est déjà abonnée : il n'y a plus d'essai à prolonger.");
    if (row?.status === "active") return refuse("Cette personne a un accès offert sans date de fin : le prolonger le raccourcirait.");

    // On ajoute les jours à la fin prévue ; on repart d'aujourd'hui seulement si l'essai est terminé
    const ends = [Date.now(), row?.status === "trialing" && row.trial_end ? Date.parse(row.trial_end) : 0, ...live.map((s) => (s.trial_end ?? 0) * 1000)];
    const newEnd = new Date(Math.max(...ends) + days * DAY);
    try { for (const s of live) await moveTrialEnd(s, newEnd); }
    catch (err) { return failed("report de l'essai Stripe", err, "Stripe a refusé de reporter l'essai. Rien n'a été modifié."); }
    const { error } = await save({ status: "trialing", trial_end: newEnd.toISOString() });
    if (error) return failed(action, error, "Prolongation non enregistrée : " + error.message);
    await log("admin_action", { days, new_trial_end: newEnd.toISOString() });
    return done(`Essai prolongé de ${days} jours, jusqu'au ${fmtDay(newEnd)}.`);
  }

  if (action === "cancel_subscription") {
    if (live.length > 0) {
      let end: string | null;
      try { end = await stopRenewal(live); }
      catch (err) { return failed("résiliation Stripe", err, "Stripe n'a pas confirmé la résiliation. Vérifie cet abonnement dans Stripe avant de réessayer."); }
      await log("subscription_change", { stripe: live.map((s) => s.id), access_until: end });
      return done(`Abonnement résilié : plus aucun prélèvement.${end ? ` Accès ouvert jusqu'au ${fmtDay(end)}.` : ""}`); // le statut en base suivra, par Stripe, à cette date
    }
    const { error } = await save({ status: "canceled" });
    if (error) return failed(action, error, "Fermeture non enregistrée : " + error.message);
    await log("subscription_change", { new_status: "canceled" });
    return done("Accès fermé. Aucun abonnement Stripe n'était en cours.");
  }

  // ── Suppression du compte : arrêt des prélèvements d'abord ──────────────
  try { await cancelNow(live); }
  catch (err) { return failed("arrêt Stripe avant suppression", err, "Stripe n'a pas confirmé l'arrêt des prélèvements : le compte n'est pas supprimé. Vérifie dans Stripe."); }

  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) return failed(action, error, (live.length ? "Prélèvements arrêtés, mais le compte n'a pas pu être supprimé : " : "Suppression impossible : ") + error.message);

  // La base supprime normalement ces lignes avec le compte ; on s'en assure, sans dépendre de sa configuration
  let left = 0;
  for (const [table, column] of [["portfolios", "user_id"], ["alert_state", "user_id"], ["alert_settings", "user_id"], ["subscriptions", "user_id"], ["profiles", "id"]]) {
    const { error: e } = await service.from(table).delete().eq(column, userId);
    if (e) { left++; logAdminError("admin/users", `suppression ${table}`, e); }
  }
  await log("account_deleted", { deleted_id: userId, stripe: live.map((s) => s.id) });
  return done("Compte supprimé" + (live.length ? ", prélèvements arrêtés." : ".") + (left ? " Des données restent à effacer : voir les journaux Vercel." : ""));
}
