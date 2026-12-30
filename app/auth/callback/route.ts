/**
 * Route de callback — échange le code auth après :
 * - Confirmation email
 * - Connexion Google, Microsoft ou Facebook (le compte est complété ici : profil, essai gratuit, langue, preuve du consentement)
 * - Magic link WebAuthn
 */
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { cookies } from "next/headers";
import { TERMS_COOKIE } from "@/lib/legal";
import { LOGIN_TARGETS, TARGET_COOKIE } from "@/lib/providers";
import { openAccount, providerName } from "@/lib/new-account";
import { LANG_COOKIE, cleanLang } from "@/lib/lang-rules";
import { getLang } from "@/lib/lang";
import { hasAccess, isAdminAccount, readSubscription } from "@/lib/access";

const MAIN_APP_URL = process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://mychainscore.vercel.app";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code  = searchParams.get("code");
  const next  = searchParams.get("next") ?? "/";
  const error = searchParams.get("error");

  if (error) {
    console.error("[auth/callback]", error, searchParams.get("error_description"));
    // Retour de Google, Microsoft ou Facebook (reconnu au cookie posé au départ) : annulation, ou adresse e-mail non transmise
    const viaProvider = (await cookies()).has(TERMS_COOKIE);
    const why = !viaProvider ? "callback_failed" : error === "access_denied" ? "cancelled" : /email/i.test(searchParams.get("error_description") ?? "") ? "no_email" : "exchange_failed";
    return NextResponse.redirect(`${origin}/login?error=${why}`);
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

      const wanted = jar.get(TARGET_COOKIE)?.value;
      jar.delete(TARGET_COOKIE);

      const provider = user.app_metadata?.provider ?? "unknown";
      const isOAuth  = provider !== "email" && provider !== "unknown"; // la confirmation d'e-mail passe aussi par ici, son consentement est déjà enregistré
      const admin    = await isAdminAccount(user);
      let { sub, failed } = await readSubscription(user.id);

      // Compte jamais ouvert : aucune ligne d'abonnement (l'essai gratuit en crée une). On se fie à cela et non à la date de création :
      // une première tentative refusée ou interrompue est ainsi terminée à la suivante.
      const fresh = !admin && !failed && !sub;
      if (isOAuth && fresh && !termsAccepted) { // parcours détourné ou cookie expiré : pas de session, le consentement sera redemandé
        await logActivity({ event_type: "oauth_login", user_id: user.id, user_email: user.email, metadata: { provider, terms_accepted: false, refused: "consentement manquant" } });
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=terms_required`);
      }
      if (isOAuth && fresh && !user.email) { // sans adresse : ni alertes, ni bilan, ni facture
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=no_email`);
      }

      const lang = cleanLang(jar.get(LANG_COOKIE)?.value); // choisie par drapeau
      let opened = false;
      if (isOAuth && fresh) {
        opened = await openAccount(user, providerName(user));
        ({ sub, failed } = await readSubscription(user.id));
        // Langue des e-mails du compte, comme à l'inscription par e-mail
        const { error: langError } = await createAdminClient().auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, lang: await getLang() } });
        if (langError) console.error("[auth/callback] langue non enregistrée :", langError.message);
      }

      await logActivity({
        event_type: opened ? "signup" : "oauth_login",
        user_id:    user.id,
        user_email: user.email,
        metadata:   {
          provider,
          terms_accepted: termsAccepted,
          // version des textes acceptés (celle du cookie, posée au moment du clic) ; absente si aucun consentement
          ...(termsAccepted ? { legal_version: consent } : {}),
        },
      });

      // 1. Routage admin (double vérification : liste ADMIN_EMAILS + rôle DB)
      //    Court-circuit : l'admin ne passe pas par la vérification d'abonnement
      if (admin) {
        return NextResponse.redirect(`${origin}/admin`);
      }

      // 2. next explicite (ex: magic link WebAuthn avec ?next=/register/checkout)
      if (next === "/register/checkout") {
        return NextResponse.redirect(`${origin}/register/checkout`);
      }

      // Page demandée avant la connexion (résiliation, compte, abonnement)
      if (wanted && Object.hasOwn(LOGIN_TARGETS, wanted)) return NextResponse.redirect(`${origin}${LOGIN_TARGETS[wanted]}`);

      // 3. Statut d'abonnement

      if (failed || hasAccess(sub)) {
        // Transmettre la session via hash fragment (non logué côté serveur)
        // pour permettre à index.html (domaine différent) d'accéder au token
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          const hash = `#access_token=${encodeURIComponent(session.access_token)}&refresh_token=${encodeURIComponent(session.refresh_token ?? "")}&expires_in=${session.expires_in ?? 3600}${lang ? `&lang=${lang}` : ""}`;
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
