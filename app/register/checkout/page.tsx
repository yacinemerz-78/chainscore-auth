/** Page d'abonnement : dit à la personne où elle en est (essai en cours, terminé, paiement refusé, déjà abonnée) et ce qu'elle paiera, quand. */
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { accountMetadata, getLang } from "@/lib/lang";
import { createClient } from "@/lib/supabase/server";
import { firstCharge, hasAccess, isAdminAccount, readSubscription } from "@/lib/access";
import { PRICING } from "@/lib/legal";
import { yearlyOffered } from "@/lib/stripe-admin";
import CheckoutClient, { type Situation } from "./CheckoutClient";

export const generateMetadata = accountMetadata;

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ canceled?: string }> }) {
  const lang = await getLang();
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/login?to=abonnement"); // retour ici après la connexion (lien reçu par e-mail)
  if (await isAdminAccount(user)) redirect("/admin");

  const { sub } = await readSubscription(user.id);
  const charge = firstCharge(sub, user.created_at, PRICING.trialDays);
  const stripeSub = !!sub?.stripe_subscription_id;
  const situation: Situation =
    sub?.status === "active" ? (stripeSub ? "subscribed" : "offered")
    : hasAccess(sub) && stripeSub ? "subscribed"
    : stripeSub && (sub?.status === "past_due" || sub?.status === "unpaid") ? "unpaid"
    : charge ? "trial"
    : stripeSub ? "ended"
    : "trialEnded";
  const chargeDate = charge?.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }) ?? null;

  return <CheckoutClient lang={lang} yearly={yearlyOffered()} situation={situation} chargeDate={chargeDate} canceled={(await searchParams).canceled === "1"} />;
}
