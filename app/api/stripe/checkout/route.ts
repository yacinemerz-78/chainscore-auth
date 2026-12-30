/**
 * POST /api/stripe/checkout { plan: "monthly" | "yearly" } — ouvre la page de paiement Stripe.
 * Montant : tarif Stripe STRIPE_PRICE_ID ou STRIPE_PRICE_ID_YEARLY, vérifié égal au prix affiché (lib/legal.ts) avant chaque paiement.
 *
 * Règles :
 *  - 30 jours d'essai AU TOTAL : ils courent depuis l'inscription. S'abonner pendant l'essai garde sa date de fin
 *    (premier prélèvement ce jour-là) ; s'abonner après, c'est payer tout de suite. Aucun nouvel essai.
 *  - Un seul abonnement par compte : refus si Stripe en a déjà un en cours, et les pages de paiement restées ouvertes sont fermées.
 *  - La carte est toujours demandée.
 *
 * Répond toujours en JSON : { url } ou { error, code? } (code "already" : gérer l'abonnement existant dans les Paramètres).
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { firstCharge, isAdminAccount, readSubscription } from "@/lib/access";
import { ensureCustomer, liveSubscriptions, priceId, priceMatches, stripe } from "@/lib/stripe-admin";
import { isPlan, priceText } from "@/lib/plans";
import { visitedUrl } from "@/lib/site-url";
import { PRICING } from "@/lib/legal";

export async function POST(request: NextRequest) {
  const lang = await getLang();
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const fail = (status: number, fr: string, en: string, code?: string) => NextResponse.json({ error: t(fr, en), ...(code ? { code } : {}) }, { status });
  try {
    const body = await request.json().catch(() => null);
    const plan = body?.plan === undefined ? "monthly" : body.plan;
    if (!isPlan(plan)) return fail(400, "Formule inconnue.", "Unknown plan.");
    const price = priceId(plan);
    if (!process.env.STRIPE_SECRET_KEY || !price) {
      console.error("[stripe/checkout] STRIPE_SECRET_KEY ou tarif manquant, formule", plan);
      return fail(500, "Le paiement n'est pas encore disponible. Réessaie plus tard.", "Payment is not available yet. Please try again later.");
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return fail(401, "Ta session a expiré. Reconnecte-toi.", "Your session has expired. Please sign in again.");
    if (await isAdminAccount(user)) return fail(409, "Un compte administrateur n'a pas besoin d'abonnement.", "An administrator account does not need a subscription.");

    const { sub, failed } = await readSubscription(user.id);
    if (failed) return fail(503, "Ton compte est illisible pour le moment. Réessaie dans un instant.", "Your account cannot be read right now. Please try again in a moment.");
    if (sub?.status === "active" && !sub.stripe_subscription_id) return fail(409, "Ton accès est déjà offert : tu n'as rien à payer.", "Your access is already free: you have nothing to pay.");

    // « incomplete » : premier paiement jamais abouti, il ne doit pas empêcher de réessayer
    const live = (await liveSubscriptions(user.id, sub)).filter((s) => s.status !== "incomplete");
    if (live.length > 0) return fail(409, "Tu as déjà un abonnement en cours.", "You already have a subscription.", "already");

    if (!(await priceMatches(price, plan))) {
      console.error("[stripe/checkout] ⚠️ le tarif Stripe ne correspond pas au prix affiché, formule", plan);
      return fail(500, "Le paiement n'est pas encore disponible. Réessaie plus tard.", "Payment is not available yet. Please try again later.");
    }

    const customer = await ensureCustomer(user.id, user.email, sub?.stripe_customer_id ?? null);
    for await (const s of stripe().checkout.sessions.list({ customer, status: "open", limit: 100 })) await stripe().checkout.sessions.expire(s.id);

    const charge = firstCharge(sub, user.created_at, PRICING.trialDays); // null : essai terminé, premier paiement tout de suite

    const appUrl = await visitedUrl();
    const session = await stripe().checkout.sessions.create({
      customer,
      client_reference_id:       user.id,
      mode:                      "subscription",
      payment_method_types:      ["card"],
      payment_method_collection: "always",
      line_items:                [{ price, quantity: 1 }],
      subscription_data:         { ...(charge ? { trial_end: Math.ceil(charge.getTime() / 1000) } : {}), metadata: { supabase_user_id: user.id } },
      metadata:                  { supabase_user_id: user.id },
      custom_text:               { submit: { message: t(
        `Abonnement avec obligation de paiement : ${priceText(plan, "fr")}, ${plan === "yearly" ? "renouvelé chaque année, sauf résiliation depuis Mon compte." : "sans engagement, résiliable à tout moment depuis Mon compte."}`,
        `Subscription with an obligation to pay: ${priceText(plan, "en")}, ${plan === "yearly" ? "renewed every year unless you cancel from My account." : "no commitment, cancel anytime from My account."}`) } },
      success_url:               `${appUrl}/api/auth/app-session?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:                `${appUrl}/register/checkout?canceled=1`,
      locale:                    lang,
    });
    if (!session.url) throw new Error("session sans adresse");
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/checkout]", err instanceof Error ? err.message : err); // détail pour nous, message simple pour la personne
    return fail(502, "Le paiement est momentanément indisponible. Rien n'a été débité. Réessaie dans un instant.", "Payment is temporarily unavailable. You have not been charged. Please try again in a moment.");
  }
}
