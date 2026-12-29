/**
 * Abonnements Stripe d'un compte, pour les actions d'administration (serveur uniquement).
 * Règle : si Stripe ne répond pas, l'appelant ne change rien en base — on n'annonce jamais un arrêt qui n'a pas eu lieu.
 */
import Stripe from "stripe";

export interface SubRow { status: string | null; trial_end: string | null; stripe_customer_id?: string | null; stripe_subscription_id?: string | null }

const OVER = ["canceled", "incomplete_expired"];
let client: Stripe | null = null;
const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-02-24.acacia", timeout: 10_000, maxNetworkRetries: 1 }));

/** Tous les abonnements encore en cours du compte : celui noté en base, ceux du même client, et ceux portant l'identifiant du compte. */
export async function liveSubscriptions(userId: string, row: SubRow | null): Promise<Stripe.Subscription[]> {
  const known = !!(row?.stripe_customer_id || row?.stripe_subscription_id);
  if (!process.env.STRIPE_SECRET_KEY) {
    if (known) throw new Error("STRIPE_SECRET_KEY absente");
    return [];
  }
  const found = new Map<string, Stripe.Subscription>();
  const add = (s: Stripe.Subscription) => { if (!OVER.includes(s.status)) found.set(s.id, s); };
  try {
    if (row?.stripe_subscription_id) add(await stripe().subscriptions.retrieve(row.stripe_subscription_id));
    if (row?.stripe_customer_id) for await (const s of stripe().subscriptions.list({ customer: row.stripe_customer_id, status: "all", limit: 100 })) add(s);
    for await (const s of stripe().subscriptions.search({ query: `metadata["supabase_user_id"]:"${userId}"`, limit: 100 })) add(s);
  } catch (err) {
    // Stripe pas encore activé (clé refusée) et aucune trace de paiement en base : il n'y a rien à arrêter
    if (!known && err instanceof Stripe.errors.StripeAuthenticationError) return [];
    throw err;
  }
  return [...found.values()];
}

/** Plus aucun prélèvement ; l'accès reste ouvert jusqu'à la fin de la période déjà payée ou de l'essai. Renvoie cette date. */
export async function stopRenewal(subs: Stripe.Subscription[]): Promise<string | null> {
  let end = 0;
  for (const s of subs) {
    const done = s.cancel_at_period_end ? s : await stripe().subscriptions.update(s.id, { cancel_at_period_end: true });
    end = Math.max(end, done.current_period_end ?? 0);
  }
  return end ? new Date(end * 1000).toISOString() : null;
}

/** Arrêt immédiat (suppression du compte). */
export async function cancelNow(subs: Stripe.Subscription[]) {
  for (const s of subs) await stripe().subscriptions.cancel(s.id);
}

/** Reporte la fin de l'essai chez Stripe, donc le premier prélèvement. */
export async function moveTrialEnd(sub: Stripe.Subscription, end: Date) {
  await stripe().subscriptions.update(sub.id, { trial_end: Math.floor(end.getTime() / 1000), proration_behavior: "none" });
}
