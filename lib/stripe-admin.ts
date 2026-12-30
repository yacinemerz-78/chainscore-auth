/**
 * Abonnements Stripe d'un compte : paiement, notifications Stripe et actions d'administration (serveur uniquement).
 * Règle : si Stripe ne répond pas, l'appelant ne change rien en base — on n'annonce jamais un arrêt qui n'a pas eu lieu.
 */
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { planAmount, type Plan } from "@/lib/plans";

export interface SubRow { status: string | null; trial_end: string | null; stripe_customer_id?: string | null; stripe_subscription_id?: string | null }

const OVER = ["canceled", "incomplete_expired"];
let client: Stripe | null = null;
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-02-24.acacia", timeout: 10_000, maxNetworkRetries: 1 }));

/** Identifiant inconnu de Stripe (créé en mode test, puis passage en mode réel) : il n'y a rien derrière, ce n'est pas une panne. */
export const isMissing = (err: unknown) => err instanceof Stripe.errors.StripeInvalidRequestError && err.code === "resource_missing";
async function ifExists(task: () => Promise<unknown>) { try { await task(); } catch (err) { if (!isMissing(err)) throw err; } }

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
    if (row?.stripe_subscription_id) await ifExists(async () => add(await stripe().subscriptions.retrieve(row.stripe_subscription_id!)));
    if (row?.stripe_customer_id) await ifExists(async () => { for await (const s of stripe().subscriptions.list({ customer: row.stripe_customer_id!, status: "all", limit: 100 })) add(s); });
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

/** Page sécurisée de Stripe pour la carte et les factures. Au retour, /settings ramène à « Mon compte » dans l'application. */
export async function portalUrl(customerId: string, lang: "fr" | "en", origin: string): Promise<string> {
  return (await stripe().billingPortal.sessions.create({ customer: customerId, locale: lang, return_url: `${origin}/settings` })).url;
}

/** Formule d'un abonnement, d'après sa périodicité réelle chez Stripe. */
export const planOf = (s: Stripe.Subscription): Plan => (s.items?.data?.[0]?.price?.recurring?.interval === "year" ? "yearly" : "monthly");

/** Tarifs Stripe : variables Vercel. L'annuel n'est proposé nulle part tant que le sien n'est pas renseigné. */
export const priceId = (plan: Plan) => (plan === "yearly" ? process.env.STRIPE_PRICE_ID_YEARLY : process.env.STRIPE_PRICE_ID) || null;
export const yearlyOffered = () => !!process.env.STRIPE_PRICE_ID_YEARLY;

/** Le tarif Stripe est-il exactement celui affiché (montant, euros, périodicité) ? Sinon on n'encaisse pas. */
export async function priceMatches(id: string, plan: Plan): Promise<boolean> {
  const p = await stripe().prices.retrieve(id);
  return p.active && p.currency === "eur" && p.unit_amount === Math.round(planAmount(plan) * 100) && p.recurring?.interval === (plan === "yearly" ? "year" : "month") && p.recurring.interval_count === 1;
}

/** Ce que la base ne note pas : formule, date de fin si la résiliation est demandée, prochaine échéance. null = Stripe ne répond pas. */
export async function subscriptionState(subscriptionId: string): Promise<{ plan: Plan; endsAt: string | null; renewsAt: string | null } | null> {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  try {
    const s = await stripe().subscriptions.retrieve(subscriptionId, {}, { timeout: 4_000, maxNetworkRetries: 0 });
    return { plan: planOf(s), endsAt: day(s.cancel_at ?? (s.cancel_at_period_end ? s.current_period_end : null)), renewsAt: day(s.current_period_end) };
  } catch (err) {
    console.error("[stripe] abonnement illisible :", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Arrêt immédiat (suppression du compte). */
export async function cancelNow(subs: Stripe.Subscription[]) {
  for (const s of subs) await stripe().subscriptions.cancel(s.id);
}

/** Reporte la fin de l'essai chez Stripe, donc le premier prélèvement. */
export async function moveTrialEnd(sub: Stripe.Subscription, end: Date) {
  await stripe().subscriptions.update(sub.id, { trial_end: Math.floor(end.getTime() / 1000), proration_behavior: "none" });
}

const RANK = ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"];
const day = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);

/**
 * Recopie en base la situation RÉELLE chez Stripe (relue à chaque fois, jamais celle d'une notification : elles peuvent
 * arriver dans le désordre). La fin d'un ancien abonnement ne ferme pas l'accès si un autre est en cours.
 * Lève une erreur si la base ou Stripe échoue. Renvoie null si l'abonnement ne correspond à aucun compte.
 */
export async function syncSubscription(subscriptionId: string): Promise<{ userId: string; status: string; id: string; others: number } | null> {
  const sub = await stripe().subscriptions.retrieve(subscriptionId, { expand: ["customer"] });
  const customer = sub.customer as Stripe.Customer | Stripe.DeletedCustomer;
  const userId = sub.metadata?.supabase_user_id || (customer.deleted ? undefined : customer.metadata?.supabase_user_id);
  if (!userId) return null;

  const service = createAdminClient();
  const { data: profile, error: profileError } = await service.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (profileError) throw new Error("profil illisible : " + profileError.message);
  if (!profile) return null; // compte supprimé : rien à enregistrer

  const live = await liveSubscriptions(userId, { status: null, trial_end: null, stripe_customer_id: customer.id, stripe_subscription_id: sub.id });
  const best = live.sort((a, b) => RANK.indexOf(a.status) - RANK.indexOf(b.status))[0] ?? sub;
  const { error } = await service.from("subscriptions").upsert({
    user_id:                userId,
    stripe_customer_id:     typeof best.customer === "string" ? best.customer : best.customer.id,
    stripe_subscription_id: best.id,
    status:                 best.status,
    trial_end:              day(best.trial_end),
    current_period_end:     day(best.current_period_end),
    updated_at:             new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw new Error("abonnement non enregistré : " + error.message);
  return { userId, status: best.status, id: best.id, others: Math.max(0, live.length - 1) };
}

/** Client Stripe du compte : celui noté en base s'il existe encore chez Stripe, sinon un nouveau, noté aussitôt. */
export async function ensureCustomer(userId: string, email: string | undefined, known: string | null): Promise<string> {
  if (known) {
    let found: Stripe.Customer | Stripe.DeletedCustomer | null = null;
    await ifExists(async () => { found = await stripe().customers.retrieve(known); });
    if (found && !(found as Stripe.DeletedCustomer).deleted) return known;
  }
  // Même clé = même client, même si la demande part deux fois
  const customer = await stripe().customers.create({ email, metadata: { supabase_user_id: userId } }, { idempotencyKey: `client-${userId}-${known ?? "premier"}` });
  const { error } = await createAdminClient().from("subscriptions").update({ stripe_customer_id: customer.id, stripe_subscription_id: null }).eq("user_id", userId);
  if (error) console.error("[stripe] client non noté en base :", error.code, error.message); // sans gravité : retrouvé par ses métadonnées
  return customer.id;
}
