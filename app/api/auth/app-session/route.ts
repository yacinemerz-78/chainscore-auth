/**
 * GET /api/auth/app-session — ouvre l'application avec la session du compte connecté.
 *
 * L'application (mychainscore) est sur un autre domaine : elle ne voit pas les cookies d'ici.
 * Le jeton d'accès lui est transmis dans le fragment d'URL, comme le fait déjà /auth/callback.
 *
 *   (sans paramètre)   arrivée après connexion
 *   ?from=settings     lien des Paramètres
 *   ?free=1            « Continuer sans abonnement » : essai terminé, l'application s'ouvre quand même
 *   ?renew=1           renouvellement demandé par l'application : on revient TOUJOURS à l'application,
 *                      avec un jeton neuf, ou avec #session=none si une reconnexion est nécessaire
 *   ?checkout=success  retour de paiement : l'abonnement est enregistré tout de suite, sans attendre la notification Stripe
 *
 * Sans abonnement ni essai en cours, l'arrivée après connexion passe d'abord par la page d'abonnement. Dans les autres cas
 * l'application s'ouvre avec la session : elle est consultable, et c'est elle qui ferme le portefeuille synchronisé et les e-mails.
 *
 * Sécurité : identité vérifiée avec getUser() ; destination fixe (jamais lue dans l'URL) ; jeton dans le
 * fragment (ni envoyé au serveur, ni dans un Referer) ; réponse jamais mise en cache.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { LANG_COOKIE, cleanLang } from "@/lib/lang-rules";
import { hasAccess, isAdminAccount, readSubscription } from "@/lib/access";
import { stripe, syncSubscription } from "@/lib/stripe-admin";

const MAIN_APP_URL = (process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://mychainscore.vercel.app").replace(/\/+$/, "");
const MIN_REMAINING_S = 15 * 60; // en dessous, on renouvelle le jeton avant de le transmettre

function redirectTo(url: string) {
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** Le paiement vient d'être fait : on l'enregistre maintenant. En cas d'échec, la notification Stripe s'en chargera. */
async function recordPayment(sessionId: string | null, userId: string) {
  if (!sessionId || !/^cs_[\w]{10,250}$/.test(sessionId) || !process.env.STRIPE_SECRET_KEY) return;
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.client_reference_id !== userId || session.status !== "complete" || !session.subscription) return;
    await syncSubscription(typeof session.subscription === "string" ? session.subscription : session.subscription.id);
  } catch (err) {
    console.error("[app-session] paiement non enregistré tout de suite :", err instanceof Error ? err.message : err);
  }
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const renew    = searchParams.get("renew") === "1";
  const checkout = searchParams.get("checkout") === "success";
  const direct   = renew || checkout || searchParams.get("from") === "settings" || searchParams.get("free") === "1";
  const refuse   = (path: string) => redirectTo(renew ? `${MAIN_APP_URL}/#session=none` : `${origin}${path}`);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return refuse("/login");

  const admin = await isAdminAccount(user);

  if (checkout) await recordPayment(searchParams.get("session_id"), user.id);

  // Même règle d'accès que la connexion
  if (!admin && !direct) {
    const { sub, failed } = await readSubscription(user.id);
    if (!failed && !hasAccess(sub)) return redirectTo(`${origin}/register/checkout`);
  }

  const now = Math.floor(Date.now() / 1000);
  let { data: { session } } = await supabase.auth.getSession();
  if (session && (session.expires_at ?? 0) - now < MIN_REMAINING_S) {
    const { data } = await supabase.auth.refreshSession();
    if (data.session) session = data.session;
  }
  const expiresIn = session ? (session.expires_at ?? now + (session.expires_in ?? 3600)) - now : 0;
  if (!session?.access_token || expiresIn <= 60) return refuse("/login");

  // Langue choisie par drapeau : l'app la reprend. Pas lors d'un renouvellement, pour ne pas annuler un choix fait depuis dans l'app.
  const chosenLang = renew ? null : cleanLang(request.cookies.get(LANG_COOKIE)?.value);
  const hash =
    `#access_token=${encodeURIComponent(session.access_token)}` +
    `&expires_in=${expiresIn}` +
    (chosenLang ? `&lang=${chosenLang}` : "") +
    (searchParams.get("from") === "settings" ? "&view=compte" : "") + // ouvre directement « Mon compte » dans l'app
    (admin ? "&admin=1" : ""); // simple indicateur d'affichage côté app (lien « Retour admin »)
  return redirectTo(`${MAIN_APP_URL}/${checkout ? "?checkout=success" : ""}${hash}`);
}
