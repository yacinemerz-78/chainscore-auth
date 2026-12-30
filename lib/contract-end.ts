/**
 * Fin de contrat demandée par le client (serveur uniquement).
 *  - Résiliation (Code de la consommation, L215-1-1) : plus aucun prélèvement, accès ouvert jusqu'à la fin de la période payée.
 *  - Rétractation (L221-18, L221-21) : pendant 14 jours après la souscription, arrêt immédiat et remboursement intégral.
 * Dans les deux cas, un accusé de réception part par e-mail avec le contenu, la date et l'heure de la demande.
 */
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe-admin";
import { PUBLISHER } from "@/lib/legal";
import { priceText, type Plan } from "@/lib/plans";

const DAY = 86_400_000;
export const WITHDRAWAL_DAYS = 14;
const MARGIN_DAYS = 3; // jour de fin entier, week-end ou jour férié : toute hésitation profite au client

export const withdrawalEnd = (sub: Stripe.Subscription) => new Date(sub.created * 1000 + WITHDRAWAL_DAYS * DAY);
export const canWithdraw = (sub: Stripe.Subscription, now = Date.now()) => now < sub.created * 1000 + (WITHDRAWAL_DAYS + MARGIN_DAYS) * DAY;

/** Rembourse tout ce qui a été payé pour cet abonnement. Peut être relancé : ce qui l'est déjà n'est jamais remboursé deux fois. Renvoie le total en centimes. */
export async function refundAll(subscriptionId: string): Promise<number> {
  let total = 0;
  for await (const invoice of stripe().invoices.list({ subscription: subscriptionId, status: "paid", limit: 100 })) {
    const chargeId = typeof invoice.charge === "string" ? invoice.charge : invoice.charge?.id;
    if (!chargeId || !invoice.amount_paid) continue;
    const charge = await stripe().charges.retrieve(chargeId);
    const left = charge.amount - charge.amount_refunded;
    if (left > 0) await stripe().refunds.create({ charge: chargeId, amount: left, reason: "requested_by_customer" }, { idempotencyKey: `retractation-${chargeId}` });
    total += charge.amount;
  }
  return total;
}

export type EndKind = "resiliation" | "retractation";
export interface Receipt { kind: EndKind; name: string; email: string; lang: "fr" | "en"; at: Date; accessUntil: string | null; refunded: number; refundPending: boolean; plan: Plan }

const dayText = (d: string | Date, en: boolean) => new Date(d).toLocaleDateString(en ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
export const money = (cents: number, en: boolean) => (cents / 100).toLocaleString(en ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR" });

/** Texte de l'accusé : le même à l'écran et dans l'e-mail. */
export function receiptLines(r: Receipt): string[] {
  const en = r.lang === "en", t = (fr: string, english: string) => (en ? english : fr);
  const time = r.at.toLocaleTimeString(en ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
  const price = priceText(r.plan, r.lang);
  const when = t(`Demande de ${r.name}, reçue le ${dayText(r.at, en)} à ${time} (heure de Paris).`, `Request from ${r.name}, received on ${dayText(r.at, en)} at ${time} (Paris time).`);
  const contract = t(`Contrat concerné : abonnement MyChainScore, ${price}.`, `Contract: MyChainScore subscription, ${price}.`);
  const until = r.accessUntil ? dayText(r.accessUntil, en) : null;
  if (r.kind === "resiliation") return [when, contract,
    t("Ta résiliation est enregistrée : plus aucun prélèvement.", "Your cancellation is confirmed: no further payment.") + (until ? " " + t(`Ton accès reste ouvert jusqu'au ${until}, puis le contrat prend fin.`, `Your access stays open until ${until}, then the contract ends.`) : ""),
    t("Tes positions sont conservées.", "Your positions are kept.")];
  return [when, contract,
    t("Ta rétractation est enregistrée.", "Your withdrawal is confirmed.") + " " + (until
      ? t(`Rien n'a été débité et rien ne le sera. Ton essai gratuit continue jusqu'au ${until}.`, `Nothing has been charged and nothing will be. Your free trial continues until ${until}.`)
      : r.refundPending
        ? t("L'abonnement est arrêté. Ton remboursement intégral sera fait au plus tard dans les 14 jours.", "The subscription has ended. Your full refund will be made within 14 days at the latest.")
        : t(`L'abonnement est arrêté. ${money(r.refunded, en)} te sont remboursés sur ta carte, en général sous 5 à 10 jours.`, `The subscription has ended. ${money(r.refunded, en)} is being refunded to your card, usually within 5 to 10 days.`)),
    t("Tes positions sont conservées.", "Your positions are kept.")];
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Envoie l'accusé de réception. Renvoie false si l'e-mail n'est pas parti (l'écran le dit alors). */
export async function sendReceipt(r: Receipt): Promise<boolean> {
  const en = r.lang === "en";
  const subject = r.kind === "resiliation" ? (en ? "Your cancellation is confirmed" : "Ta résiliation est enregistrée") : en ? "Your withdrawal is confirmed" : "Ta rétractation est enregistrée";
  const lines = receiptLines(r), contact = en ? `A question? ${PUBLISHER.email}` : `Une question ? ${PUBLISHER.email}`;
  if (!process.env.RESEND_API_KEY) { console.error("[contrat] RESEND_API_KEY absente : accusé non envoyé"); return false; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "MyChainScore <onboarding@resend.dev>", to: [r.email], subject: `MyChainScore — ${subject}`,
        text: [subject, ...lines, contact, `${PUBLISHER.name}, ${PUBLISHER.address}`].join("\n\n"),
        html: `<!DOCTYPE html><html lang="${r.lang}"><body style="margin:0;background:#0a0f1e;font-family:Arial,sans-serif;color:#f1f5f9;padding:32px 24px"><div style="max-width:520px;margin:0 auto"><h1 style="font-size:20px">${esc(subject)}</h1>${lines.map((l) => `<p style="font-size:15px;line-height:1.55">${esc(l)}</p>`).join("")}<p style="font-size:12px;color:#94a3b8;border-top:1px solid #334155;padding-top:14px">${esc(contact)}<br>${esc(`${PUBLISHER.name}, ${PUBLISHER.address}`)}</p></div></body></html>`,
      }),
    });
    if (!res.ok) console.error("[contrat] accusé refusé par Resend :", res.status);
    return res.ok;
  } catch (err) { console.error("[contrat] accusé non envoyé :", err instanceof Error ? err.message : err); return false; }
}
