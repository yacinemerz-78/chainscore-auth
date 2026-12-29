/**
 * POST /api/stripe/webhook — notifications Stripe (signature vérifiée).
 *
 * Événements à activer dans Stripe :
 *   checkout.session.completed, customer.subscription.created, customer.subscription.updated,
 *   customer.subscription.deleted, invoice.payment_failed
 *
 * Chaque notification déclenche la même opération : relire l'abonnement chez Stripe et le recopier en base.
 * Si l'enregistrement échoue, on répond 500 : Stripe renvoie alors la notification (pendant 3 jours). Répondre 200 malgré
 * l'échec laisserait un client payant sans accès.
 *
 * IMPORTANT : le corps doit rester brut pour valider la signature.
 */
import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { logActivity } from "@/lib/activity";
import { isMissing, stripe, syncSubscription } from "@/lib/stripe-admin";

export const runtime = "nodejs";

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id ?? null);

function subscriptionOf(event: Stripe.Event): string | null {
  switch (event.type) {
    case "checkout.session.completed":    return idOf(event.data.object.subscription);
    case "invoice.payment_failed":        return idOf(event.data.object.subscription);
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": return event.data.object.id;
    default:                              return null;
  }
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  if (!process.env.STRIPE_WEBHOOK_SECRET || !process.env.STRIPE_SECRET_KEY) {
    console.error("[webhook] STRIPE_WEBHOOK_SECRET ou STRIPE_SECRET_KEY manquante");
    return NextResponse.json({ error: "Configuration manquante" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    console.error("[webhook] signature invalide");
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  const subscriptionId = subscriptionOf(event);
  if (!subscriptionId) return NextResponse.json({ received: true }); // autre événement, ou facture sans abonnement

  try {
    const done = await syncSubscription(subscriptionId);
    if (!done) { console.warn("[webhook]", event.type, ": aucun compte correspondant"); return NextResponse.json({ received: true }); }
    if (done.others > 0) console.error("[webhook] ⚠️ plusieurs abonnements en cours pour le compte", done.userId);
    await logActivity({
      event_type: event.type === "invoice.payment_failed" ? "error" : "subscription_change",
      user_id:    done.userId,
      metadata:   { stripe_event: event.type, status: done.status, subscription: done.id, ...(done.others > 0 ? { autres_abonnements: done.others } : {}) },
    });
    return NextResponse.json({ received: true });
  } catch (err) {
    if (isMissing(err)) return NextResponse.json({ received: true }); // abonnement inconnu de ce compte Stripe : le renvoyer n'y changerait rien
    console.error("[webhook]", event.type, "non enregistré, Stripe va réessayer :", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Non enregistré" }, { status: 500 });
  }
}
