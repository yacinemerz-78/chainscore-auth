/**
 * POST /api/stripe/end — { kind: "resiliation" | "retractation", name, email } : fin de contrat demandée par le client connecté.
 * Répond { lines, mailed } (l'accusé de réception) ou { error }. Si Stripe ne confirme pas l'arrêt, rien n'est annoncé.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { readSubscription } from "@/lib/access";
import { cancelNow, liveSubscriptions, planOf, stopRenewal, syncSubscription } from "@/lib/stripe-admin";
import { canWithdraw, receiptLines, refundAll, sendReceipt, type EndKind, type Receipt } from "@/lib/contract-end";
import { logActivity } from "@/lib/activity";

export async function POST(request: NextRequest) {
  const lang = await getLang(), t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const fail = (status: number, fr: string, en: string) => NextResponse.json({ error: t(fr, en) }, { status });
  const b = (await request.json().catch(() => null)) as { kind?: string; name?: string; email?: string } | null;
  const kind = b?.kind as EndKind, name = String(b?.name ?? "").trim().slice(0, 120), email = String(b?.email ?? "").trim().toLowerCase();
  if (kind !== "resiliation" && kind !== "retractation") return fail(400, "Demande invalide.", "Invalid request.");
  if (!name) return fail(400, "Indique ton nom et ton prénom.", "Enter your first and last name.");
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, "Saisis une adresse e-mail valide.", "Enter a valid email address.");

  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) return fail(401, "Ta session a expiré. Reconnecte-toi.", "Your session has expired. Please sign in again.");
  const { sub, failed } = await readSubscription(user.id);
  if (failed) return fail(503, "Ton compte est illisible pour le moment. Rien n'a été modifié, réessaie dans un instant.", "Your account cannot be read right now. Nothing has changed, please try again in a moment.");

  const receipt: Receipt = { kind, name, email, lang, at: new Date(), accessUntil: null, refunded: 0, refundPending: false, plan: "monthly" };
  let ids: string[] = [];
  try {
    const live = await liveSubscriptions(user.id, sub);
    if (live.length === 0) return fail(404, "Aucun abonnement en cours pour ce compte.", "No current subscription for this account.");
    if (kind === "retractation" && !live.every((s) => canWithdraw(s))) return fail(409, "Le délai de rétractation de 14 jours est passé. Tu peux résilier à tout moment.", "The 14-day withdrawal period has ended. You can cancel at any time.");
    ids = live.map((s) => s.id);
    receipt.plan = planOf(live[0]);
    // Rétractation pendant l'essai : rien n'a été payé, l'essai offert avant l'abonnement reste acquis
    if (kind === "resiliation" || live.every((s) => s.status === "trialing")) receipt.accessUntil = await stopRenewal(live);
    else await cancelNow(live);
  } catch (err) {
    console.error("[stripe/end]", kind, err instanceof Error ? err.message : err);
    return fail(502, "Ta demande n'a pas pu être confirmée. Réessaie dans un instant ou écris-nous.", "Your request could not be confirmed. Please try again in a moment or write to us.");
  }

  // À partir d'ici l'arrêt est acquis : un incident est journalisé et rattrapé, jamais présenté comme un refus
  if (kind === "retractation" && !receipt.accessUntil) {
    try { for (const id of ids) receipt.refunded += await refundAll(id); }
    catch (err) { receipt.refundPending = true; console.error("[stripe/end] ⚠️ REMBOURSEMENT À FAIRE À LA MAIN, abonnement", ids.join(), err instanceof Error ? err.message : err); }
  }
  for (const id of ids) await syncSubscription(id).catch((err) => console.error("[stripe/end] base non à jour, la notification Stripe s'en chargera :", err instanceof Error ? err.message : err));
  const mailed = await sendReceipt(receipt);
  await logActivity({ event_type: receipt.refundPending ? "error" : "subscription_change", user_id: user.id, user_email: user.email,
    metadata: { action: kind, access_until: receipt.accessUntil, refunded: receipt.refunded, refund_pending: receipt.refundPending, receipt_sent: mailed } });
  return NextResponse.json({ lines: receiptLines(receipt), mailed });
}
