/**
 * GET /api/auth/app-session — ouvre l'application avec la session du compte connecté.
 *
 * L'application (chainscore-app) est sur un autre domaine : elle ne voit pas les cookies d'ici.
 * Le jeton d'accès lui est transmis dans le fragment d'URL, comme le fait déjà /auth/callback.
 *
 *   (sans paramètre)   arrivée après connexion
 *   ?from=settings     lien des Paramètres : sans abonnement actif, l'application s'ouvre sans session (comme avant)
 *   ?renew=1           renouvellement demandé par l'application : on revient TOUJOURS à l'application,
 *                      avec un jeton neuf, ou avec #session=none si une reconnexion est nécessaire
 *   ?checkout=success  retour de paiement : l'abonnement peut ne pas être encore enregistré (webhook)
 *
 * Sécurité : identité vérifiée avec getUser() ; destination fixe (jamais lue dans l'URL) ; jeton dans le
 * fragment (ni envoyé au serveur, ni dans un Referer) ; réponse jamais mise en cache.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { LANG_COOKIE, cleanLang } from "@/lib/lang-rules";

const MAIN_APP_URL = (process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://chainscore-app.vercel.app").replace(/\/+$/, "");
const MIN_REMAINING_S = 15 * 60; // en dessous, on renouvelle le jeton avant de le transmettre

function redirectTo(url: string) {
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const renew    = searchParams.get("renew") === "1";
  const checkout = searchParams.get("checkout") === "success";
  const settings = searchParams.get("from") === "settings";
  const refuse   = (path: string) => redirectTo(renew ? `${MAIN_APP_URL}/#session=none` : `${origin}${path}`);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return refuse("/login");

  let admin = isAdminEmail(user.email);
  if (!admin) {
    const { data: profile } = await createAdminClient().from("profiles").select("role").eq("id", user.id).maybeSingle();
    admin = profile?.role === "admin";
  }

  // Même règle d'accès que /auth/callback
  if (!admin && !checkout) {
    const { data: sub } = await supabase.from("subscriptions").select("status").eq("user_id", user.id).maybeSingle();
    if (sub?.status !== "trialing" && sub?.status !== "active") return settings ? redirectTo(MAIN_APP_URL) : refuse("/register/checkout");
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
    (admin ? "&admin=1" : ""); // simple indicateur d'affichage côté app (lien « Retour admin »)
  return redirectTo(`${MAIN_APP_URL}/${checkout ? "?checkout=success" : ""}${hash}`);
}
