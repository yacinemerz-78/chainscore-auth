/**
 * Rappel avant le renouvellement d'un abonnement ANNUEL (Code de la consommation, L215-1) : e-mail dédié, entre trois mois
 * et un mois avant la date limite, avec cette date dans un encadré. Sans lui, le client pourrait résilier à tout moment après le renouvellement.
 * Un rappel par échéance : la marque (metadata.renewal_notice) est posée chez Stripe, sur l'abonnement lui-même. Rien à ajouter en base.
 */
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { isMissing, planOf, stripe } from "@/lib/stripe-admin";
import { PUBLISHER } from "@/lib/legal";
import { SITE_URL } from "@/lib/site-url";
import { logActivity } from "@/lib/activity";
import type { Lang } from "@/lib/lang-rules";

const DAY = 86_400_000;
export const NOTICE_FROM_DAYS = 60; // premier envoi : deux mois avant, il reste un mois de marge en cas de panne
export const NOTICE_LEGAL_DAYS = 32; // au-delà, le délai légal d'un mois n'est plus tenu : envoyé quand même, et signalé dans le journal
const BUDGET_MS = 45_000;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renewalEmail(renewsAt: Date, cents: number, lang: Lang) {
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const day = (d: Date) => d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
  const price = (cents / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR" });
  const date = day(renewsAt), limit = day(new Date(renewsAt.getTime() - DAY)), link = `${SITE_URL}/resilier?lang=${lang}`;
  const subject = t(`Ton abonnement annuel se renouvelle le ${date}`, `Your yearly subscription renews on ${date}`);
  const first = t(`Ton abonnement annuel MyChainScore arrive à échéance. Sans action de ta part, il est renouvelé pour un an le ${date}, au prix de ${price}.`, `Your yearly MyChainScore subscription is coming to an end. Unless you act, it renews for one year on ${date}, at ${price}.`);
  const box = t(`Date limite pour résilier : ${limit}`, `Last day to cancel: ${limit}`);
  const stop = t("Tu ne veux pas le renouveler ? Résilie en ligne, gratuitement. Ton accès reste ouvert jusqu'à la fin de l'année déjà payée.", "Don't want to renew? Cancel online, free of charge. Your access stays open until the end of the year you have already paid for.");
  const keep = t("Tu veux continuer ? Tu n'as rien à faire.", "Want to continue? There is nothing to do.");
  const button = t("Résilier mon contrat", "Cancel my contract"), contact = t(`Une question ? ${PUBLISHER.email}`, `A question? ${PUBLISHER.email}`), sender = `${PUBLISHER.name}, ${PUBLISHER.address}`;
  const p = (s: string) => `<p style="font-size:15px;line-height:1.55">${esc(s)}</p>`;
  return {
    subject: `MyChainScore — ${subject}`,
    text: [first, `*** ${box} ***`, stop, `${button} : ${link}`, keep, contact, sender].join("\n\n"),
    html: `<!DOCTYPE html><html lang="${lang}"><body style="margin:0;background:#0a0f1e;font-family:Arial,sans-serif;color:#f1f5f9;padding:32px 24px"><div style="max-width:520px;margin:0 auto"><h1 style="font-size:20px">${esc(subject)}</h1>${p(first)}<div style="border:2px solid #f59e0b;border-radius:12px;padding:16px;margin:20px 0;font-size:16px;font-weight:700;text-align:center">${esc(box)}</div>${p(stop)}<p style="text-align:center;margin:20px 0"><a href="${link}" style="display:inline-block;border:1px solid #f59e0b;color:#f59e0b;font-weight:700;font-size:14px;padding:12px 28px;border-radius:12px;text-decoration:none">${esc(button)}</a></p>${p(keep)}<p style="font-size:12px;color:#94a3b8;border-top:1px solid #334155;padding-top:14px">${esc(contact)}<br>${esc(sender)}</p></div></body></html>`,
  };
}

/** Passage quotidien. Un échec n'est jamais marqué comme envoyé : il est repris le lendemain. */
export async function sendRenewalNotices(now = Date.now()) {
  const done = { candidates: 0, sent: 0, late: 0, errors: 0 }, service = createAdminClient(), started = Date.now();
  const { data: rows, error } = await service.from("subscriptions").select("user_id, stripe_subscription_id")
    .eq("status", "active").not("stripe_subscription_id", "is", null)
    .gt("current_period_end", new Date(now).toISOString()).lt("current_period_end", new Date(now + NOTICE_FROM_DAYS * DAY).toISOString())
    .order("current_period_end", { ascending: false }).limit(1000); // les plus éloignées d'abord : les annuels, jamais noyés parmi les mensuels
  if (error) throw new Error("abonnements illisibles : " + error.message);
  for (const row of rows ?? []) {
    if (Date.now() - started > BUDGET_MS) { console.warn("[renouvellement] temps écoulé, suite au prochain passage"); break; }
    try {
      const sub: Stripe.Subscription = await stripe().subscriptions.retrieve(row.stripe_subscription_id);
      const mark = String(sub.current_period_end), left = sub.current_period_end * 1000 - now;
      if (planOf(sub) !== "yearly" || sub.status !== "active" || sub.cancel_at_period_end || sub.cancel_at) continue;
      if (left <= 0 || left > NOTICE_FROM_DAYS * DAY || sub.metadata?.renewal_notice === mark) continue;
      done.candidates++;
      const { data, error: userError } = await service.auth.admin.getUserById(row.user_id);
      const email = data?.user?.email;
      if (userError || !email) throw new Error("adresse introuvable");
      if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY absente");
      const lang: Lang = data.user.user_metadata?.lang === "en" ? "en" : "fr";
      const mail = renewalEmail(new Date(sub.current_period_end * 1000), sub.items.data[0].price.unit_amount ?? 0, lang);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST", signal: AbortSignal.timeout(10_000),
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `renouvellement-${sub.id}-${mark}` },
        body: JSON.stringify({ from: process.env.RESEND_FROM || "MyChainScore <onboarding@resend.dev>", to: [email], ...mail }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}`);
      const late = left < NOTICE_LEGAL_DAYS * DAY;
      done.sent++; if (late) done.late++;
      await stripe().subscriptions.update(sub.id, { metadata: { renewal_notice: mark } });
      await logActivity({ event_type: late ? "error" : "subscription_change", user_id: row.user_id, user_email: email, metadata: { action: "renewal_notice", renews_at: new Date(sub.current_period_end * 1000).toISOString(), late } });
    } catch (err) {
      if (isMissing(err)) continue;
      done.errors++; console.error("[renouvellement]", row.stripe_subscription_id, err instanceof Error ? err.message : err);
    }
  }
  return done;
}
