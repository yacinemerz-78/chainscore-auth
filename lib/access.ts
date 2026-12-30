/**
 * Accès d'un compte : la même règle partout (connexion, ouverture de l'app, page d'abonnement, paramètres).
 * L'application applique la même de son côté (dépôt mychainscore : api/portfolio-sync.js et api/alerts.js).
 */
import { createAdminClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";

export interface SubState { status: string | null; trial_end: string | null; stripe_customer_id: string | null; stripe_subscription_id: string | null }

const CHARGE_GRACE_MS = 24 * 3600_000; // jour du premier prélèvement : un abonné garde son accès le temps que Stripe confirme

/** Abonné, ou essai dont la date n'est pas passée. Un essai terminé garde le statut « trialing » en base : c'est la date qui compte. */
export function hasAccess(sub: Pick<SubState, "status" | "trial_end" | "stripe_subscription_id"> | null | undefined, now = Date.now()): boolean {
  if (!sub) return false;
  if (sub.status === "active") return true;
  return sub.status === "trialing" && (!sub.trial_end || Date.parse(sub.trial_end) + (sub.stripe_subscription_id ? CHARGE_GRACE_MS : 0) > now);
}

/** Abonnement du compte. À n'appeler qu'avec l'identifiant d'un utilisateur déjà vérifié (getUser). */
export async function readSubscription(userId: string): Promise<{ sub: SubState | null; failed: boolean }> {
  const { data, error } = await createAdminClient()
    .from("subscriptions")
    .select("status, trial_end, stripe_customer_id, stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle<SubState>();
  if (error) console.error("[access] abonnement illisible :", error.code, error.message);
  return { sub: data ?? null, failed: !!error };
}

const STRIPE_MIN_TRIAL_MS = 49 * 3600_000; // Stripe refuse une fin d'essai à moins de 48 h : on arrondit en faveur du client

/**
 * Date du premier prélèvement si la personne s'abonne maintenant (null = tout de suite). Les 30 jours d'essai courent
 * depuis l'inscription et ne recommencent jamais. Sans ligne en base (création échouée), on repart de l'inscription.
 */
export function firstCharge(sub: SubState | null, createdAt: string, trialDays: number, now = Date.now()): Date | null {
  const end = sub ? (sub.status === "trialing" && sub.trial_end ? Date.parse(sub.trial_end) : 0) : Date.parse(createdAt) + trialDays * 86_400_000;
  return end > now ? new Date(Math.max(end, now + STRIPE_MIN_TRIAL_MS)) : null;
}

/** Propriétaire (ADMIN_EMAILS) ou administrateur nommé depuis l'espace admin : aucun abonnement nécessaire. */
export async function isAdminAccount(user: { id: string; email?: string }): Promise<boolean> {
  if (isAdminEmail(user.email)) return true;
  const { data, error } = await createAdminClient().from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error) console.error("[access] rôle illisible :", error.code, error.message);
  return data?.role === "admin";
}
