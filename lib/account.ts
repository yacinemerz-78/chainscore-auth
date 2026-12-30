/** Données de « Mon compte » (affiché par l'application, préparé ici : seul le site parle à Stripe). Serveur uniquement. */
import { createHash } from "node:crypto";
import type { Lang } from "@/lib/lang-rules";
import { PRICING } from "@/lib/legal";
import { hasAccess, type SubState } from "@/lib/access";
import { cancellationDate } from "@/lib/stripe-admin";

export const NAME_MAX = 80, PSEUDO_MAX = 30;
/** Texte libre saisi par la personne : une seule ligne, sans caractère de contrôle ni chevron. null = vide. */
export const cleanText = (v: unknown, max: number) =>
  (typeof v === "string" ? v : "").replace(/[\p{Cc}\p{Cf}<>]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max).trim() || null;

/**
 * Photo publique liée à l'adresse e-mail (Gravatar), lue par NOTRE serveur : Gravatar reçoit l'empreinte de l'adresse,
 * jamais l'adresse ni l'adresse IP de la personne. null = aucune photo, ou service indisponible : l'app affiche les initiales.
 */
export async function emailPhoto(email: string): Promise<string | null> {
  const hash = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  try {
    const res = await fetch(`https://gravatar.com/avatar/${hash}?s=160&d=404&r=g`, { signal: AbortSignal.timeout(3_000), cache: "no-store" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.length > 0 && bytes.length < 300_000 ? `data:${type};base64,${bytes.toString("base64")}` : null;
  } catch { return null; }
}

/** Situation de l'abonnement, en une phrase, et ce qu'il est possible de faire. */
export async function subscriptionView(sub: SubState | null, failed: boolean, admin: boolean, lang: Lang) {
  const en = lang === "en", t = (fr: string, english: string) => (en ? english : fr);
  if (failed) return { line: t("Ton abonnement est illisible pour le moment. Réessaie dans un instant.", "Your subscription cannot be read right now. Try again in a moment."), subscribe: false, end: false, canceled: false, billing: false };
  const access = hasAccess(sub);
  const subscribed = !!sub?.stripe_subscription_id && sub.status !== "canceled" && sub.status !== "incomplete_expired"; // géré par Stripe
  const price = en ? `${PRICING.monthlyEn} per month` : `${PRICING.monthly} par mois`;
  const day = (iso: string) => new Date(iso).toLocaleDateString(en ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
  const end = sub?.trial_end ? day(sub.trial_end) : null;
  const canceled = access && subscribed ? await cancellationDate(sub!.stripe_subscription_id!) : null; // lu chez Stripe : la base ne le note pas
  const line =
    admin && !subscribed ? t("Compte administrateur : aucun abonnement nécessaire.", "Administrator account: no subscription needed.")
    : canceled ? t(`Résiliation enregistrée : plus aucun prélèvement. Ton accès reste ouvert jusqu'au ${day(canceled)}.`, `Cancellation confirmed: no further payment. Your access stays open until ${day(canceled)}.`)
    : sub?.status === "active" ? (subscribed ? t(`Abonnement actif (${price}).`, `Subscription active (${price}).`) : t("Accès offert : tu n'as rien à payer.", "Free access: you have nothing to pay."))
    : access && subscribed ? t(`Abonnement enregistré (${price}). Premier prélèvement le ${end}.`, `Subscription confirmed (${price}). First payment on ${end}.`)
    : access ? t(`Essai gratuit en cours${end ? ` — jusqu'au ${end}` : ""}. Aucune carte enregistrée, aucun prélèvement prévu.`, `Free trial in progress${end ? ` — until ${end}` : ""}. No card on file, no payment scheduled.`)
    : subscribed ? t("Ton dernier paiement n'a pas abouti. Mets ta carte à jour pour retrouver ton accès complet.", "Your last payment did not go through. Update your card to restore full access.")
    : sub?.status === "trialing" ? t("Ton essai gratuit est terminé. Tes positions sont conservées.", "Your free trial has ended. Your positions are kept.")
    : t("Aucun abonnement en cours.", "No current subscription.");
  return { line, price, subscribe: !admin && !subscribed && sub?.status !== "active", end: subscribed, canceled: !!canceled, billing: !!sub?.stripe_customer_id && !!sub.stripe_subscription_id };
}
