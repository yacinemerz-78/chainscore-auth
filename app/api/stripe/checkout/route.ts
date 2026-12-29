/**
 * POST /api/stripe/checkout — ouvre la page de paiement Stripe de l'abonnement mensuel.
 * Montant : tarif Stripe STRIPE_PRICE_ID, à garder égal à PRICING (lib/legal.ts).
 *
 * Règles :
 *  - 30 jours d'essai AU TOTAL : ils courent depuis l'inscription. S'abonner pendant l'essai garde sa date de fin
 *    (premier prélèvement ce jour-là) ; s'abonner après, c'est payer tout de suite. Aucun nouvel essai.
 *  - Un seul abonnement par compte : refus si Stripe en a déjà un en cours, et les pages de paiement restées ouvertes sont fermées.
 *  - La carte est toujours demandée.
 *
 * Répond toujours en JSON : { url } ou { error, code? } (code "already" : gérer l'abonnement existant dans les Paramètres).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { firstCharge, isAdminAccount, readSubscription } from "@/lib/access";
import { ensureCustomer, liveSubscriptions, stripe } from "@/lib/stripe-admin";
import { PRICING } from "@/lib/legal";

export async function POST() {
  const lang = await getLang();
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const fail = (status: number, fr: string, en: string, code?: string) => NextResponse.json({ error: t(fr, en), ...(code ? { code } : {}) }, { status });
  try {
    if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PRICE_ID) {
      console.error("[stripe/checkout] STRIPE_SECRET_KEY ou STRIPE_PRICE_ID manquante");
      return fail(500, "Le paiement n'est pas encore disponible. Réessayez plus tard.", "Payment is not available yet. Please try again later.");
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return fail(401, "Votre session a expiré. Reconnectez-vous.", "Your session has expired. Please sign in again.");
    if (await isAdminAccount(user)) return fail(409, "Un compte administrateur n'a pas besoin d'abonnement.", "An administrator account does not need a subscription.");

    const { sub, failed } = await readSubscription(user.id);
    if (failed) return fail(503, "Votre compte est illisible pour le moment. Réessayez dans un instant.", "Your account cannot be read right now. Please try again in a moment.");
    if (sub?.status === "active" && !sub.stripe_subscription_id) return fail(409, "Votre accès est déjà offert : vous n'avez rien à payer.", "Your access is already free: you have nothing to pay.");

    // « incomplete » : premier paiement jamais abouti, il ne doit pas empêcher de réessayer
    const live = (await liveSubscriptions(user.id, sub)).filter((s) => s.status !== "incomplete");
    if (live.length > 0) return fail(409, "Vous avez déjà un abonnement en cours.", "You already have a subscription.", "already");

    const customer = await ensureCustomer(user.id, user.email, sub?.stripe_customer_id ?? null);
    for await (const s of stripe().checkout.sessions.list({ customer, status: "open", limit: 100 })) await stripe().checkout.sessions.expire(s.id);

    const charge = firstCharge(sub, user.created_at, PRICING.trialDays); // null : essai terminé, premier paiement tout de suite

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const session = await stripe().checkout.sessions.create({
      customer,
      client_reference_id:       user.id,
      mode:                      "subscription",
      payment_method_types:      ["card"],
      payment_method_collection: "always",
      line_items:                [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      subscription_data:         { ...(charge ? { trial_end: Math.ceil(charge.getTime() / 1000) } : {}), metadata: { supabase_user_id: user.id } },
      metadata:                  { supabase_user_id: user.id },
      custom_text:               { submit: { message: t(
        `Abonnement avec obligation de paiement : ${PRICING.monthly} par mois, sans engagement, résiliable à tout moment depuis vos Paramètres.`,
        `Subscription with an obligation to pay: ${PRICING.monthlyEn} per month, no commitment, cancel anytime from your Settings.`) } },
      success_url:               `${appUrl}/api/auth/app-session?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:                `${appUrl}/register/checkout?canceled=1`,
      locale:                    lang,
    });
    if (!session.url) throw new Error("session sans adresse");
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/checkout]", err instanceof Error ? err.message : err); // détail pour nous, message simple pour la personne
    return fail(502, "Le paiement est momentanément indisponible. Rien n'a été débité. Réessayez dans un instant.", "Payment is temporarily unavailable. You have not been charged. Please try again in a moment.");
  }
}
