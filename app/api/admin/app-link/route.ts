/**
 * GET /api/admin/app-link — « Accéder à l'application » (administrateur)
 *
 * L'application (chainscore-app) est sur un autre domaine : sa session ne vient pas
 * des cookies d'ici mais d'un jeton transmis dans le fragment d'URL (#access_token=…),
 * exactement comme le fait /auth/callback pour les utilisateurs.
 *
 * Sécurité :
 *  - identité vérifiée côté serveur avec getUser() (pas avec le seul contenu du cookie) ;
 *  - réservé à l'administrateur (liste ADMIN_EMAILS ou rôle « admin » en base), comme les autres routes admin ;
 *  - le jeton voyage dans le fragment (jamais envoyé au serveur de destination, ni dans un Referer),
 *    la réponse n'est jamais mise en cache et n'écrit pas le jeton dans les journaux.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { LANG_COOKIE, cleanLang } from "@/lib/lang-rules";
const MAIN_APP_URL = process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://chainscore-app.vercel.app";

function redirectTo(url: string) {
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirectTo(`${origin}/login`);

  if (!isAdminEmail(user.email)) {
    const { data: profile } = await createAdminClient().from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return redirectTo(`${origin}/login`);
  }

  // Session déjà authentifiée par getUser() ci-dessus : on n'en lit que les jetons à transmettre.
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return redirectTo(`${origin}/login`);

  const expiresIn = session.expires_at
    ? Math.max(60, session.expires_at - Math.floor(Date.now() / 1000))
    : (session.expires_in ?? 3600);
  const chosenLang = cleanLang(request.cookies.get(LANG_COOKIE)?.value); // langue choisie par drapeau
  const hash =
    `#access_token=${encodeURIComponent(session.access_token)}` +
    `&refresh_token=${encodeURIComponent(session.refresh_token ?? "")}` +
    `&expires_in=${expiresIn}` +
    (chosenLang ? `&lang=${chosenLang}` : "") +
    `&admin=1`; // simple indicateur d'affichage côté app (lien « Retour admin ») : aucun droit n'en découle
  return redirectTo(`${MAIN_APP_URL}/${hash}`);
}
