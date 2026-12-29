/**
 * Route de callback — échange le code auth après :
 * - Confirmation email
 * - Connexion OAuth (Google, GitHub, Apple)
 * - Magic link WebAuthn
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { isAdminEmail } from "@/lib/admin";
import { cookies } from "next/headers";
import { TERMS_COOKIE } from "@/lib/legal";
import { LANG_COOKIE, cleanLang } from "@/lib/lang-rules";

const MAIN_APP_URL = process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://chainscore-app.vercel.app";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code  = searchParams.get("code");
  const next  = searchParams.get("next") ?? "/";
  const error = searchParams.get("error");

  if (error) {
    console.error("[auth/callback]", error, searchParams.get("error_description"));
    return NextResponse.redirect(`${origin}/login?error=callback_failed`);
  }

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("[auth/callback] Échange échoué:", exchangeError.message);
      return NextResponse.redirect(`${origin}/login?error=exchange_failed`);
    }

    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      // Consentement : cookie posé par signInWithOAuth avant la redirection (jamais fourni par l'URL)
      const jar = await cookies();
      const consent = jar.get(TERMS_COOKIE)?.value;
      const termsAccepted = !!consent;
      jar.delete(TERMS_COOKIE);

      // Compte tout juste créé sans consentement (parcours détourné ou cookie expiré) : on n'ouvre pas de session.
      // Le compte reste sans accès ; au prochain essai, le consentement sera demandé puis enregistré.
      const justCreated = Date.now() - new Date(user.created_at).getTime() < 5 * 60 * 1000;
      // Ne concerne que les fournisseurs OAuth : la confirmation d'e-mail / le lien magique passent par ce même callback,
      // et leur consentement a déjà été exigé et enregistré par le formulaire d'inscription.
      const provider = user.app_metadata?.provider ?? "unknown";
      const isOAuth  = provider !== "email" && provider !== "unknown";
      if (isOAuth && justCreated && !termsAccepted) {
        await logActivity({
          event_type: "oauth_login",
          user_id:    user.id,
          user_email: user.email,
          metadata:   { provider: user.app_metadata?.provider ?? "unknown", terms_accepted: false, refused: "consentement manquant" },
        });
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=terms_required`);
      }

      await logActivity({
        event_type: "oauth_login",
        user_id:    user.id,
        user_email: user.email,
        metadata:   {
          provider: user.app_metadata?.provider ?? "unknown",
          terms_accepted: termsAccepted,
          // version des textes acceptés (celle du cookie, posée au moment du clic) ; absente si aucun consentement
          ...(termsAccepted ? { legal_version: consent } : {}),
        },
      });

      // 1. Routage admin (double vérification : liste ADMIN_EMAILS + rôle DB)
      //    Court-circuit : l'admin ne passe pas par la vérification d'abonnement
      if (isAdminEmail(user.email)) {
        return NextResponse.redirect(`${origin}/admin`);
      }

      // 2. next explicite (ex: magic link WebAuthn avec ?next=/register/checkout)
      if (next === "/register/checkout") {
        return NextResponse.redirect(`${origin}/register/checkout`);
      }

      // 3. Vérifier le statut d'abonnement
      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();

      const hasAccess =
        subscription?.status === "trialing" ||
        subscription?.status === "active";

      if (hasAccess) {
        // Transmettre la session via hash fragment (non logué côté serveur)
        // pour permettre à index.html (domaine différent) d'accéder au token
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          const chosenLang = cleanLang(jar.get(LANG_COOKIE)?.value); // choisie par drapeau
          const hash = `#access_token=${encodeURIComponent(session.access_token)}&refresh_token=${encodeURIComponent(session.refresh_token ?? "")}&expires_in=${session.expires_in ?? 3600}${chosenLang ? `&lang=${chosenLang}` : ""}`;
          return NextResponse.redirect(`${MAIN_APP_URL}/${hash}`);
        }
        return NextResponse.redirect(MAIN_APP_URL);
      }

      // 4. Pas d'abonnement actif → tunnel checkout
      return NextResponse.redirect(`${origin}/register/checkout`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=no_code`);
}
