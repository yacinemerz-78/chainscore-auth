"use server";
/**
 * Server Actions d'authentification
 * - Email / password (signIn, signUp, signOut)
 * - OAuth (signInWithOAuth) → Google, GitHub, Apple
 * - Routage admin intelligent (liste ADMIN_EMAILS + rôle DB via service_role)
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { getAdminEmails, isAdminEmail } from "@/lib/admin";
import { LEGAL_VERSION, TERMS_COOKIE } from "@/lib/legal";
import type { Provider } from "@supabase/supabase-js";

const APP_URL      = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// Alerte au démarrage si aucune adresse admin n'est configurée sur Vercel (ADMIN_EMAILS).
if (getAdminEmails().length === 0) {
  console.warn(
    "[auth/actions] ⚠️  ADMIN_EMAILS est vide ou manquant. " +
    "Les administrateurs seront redirigés vers /register/checkout au lieu de /admin. " +
    "Configure cette variable dans Vercel → Settings → Environment Variables."
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function translateAuthError(message: string): string {
  const map: Record<string, string> = {
    "Invalid login credentials":          "Email ou mot de passe incorrect.",
    "Email not confirmed":                 "Ton email n'est pas encore confirmé. Vérifie ta boîte mail.",
    "Too many requests":                   "Trop de tentatives. Attends quelques minutes avant de réessayer.",
    "User already registered":             "Cet email est déjà utilisé. Essaie de te connecter.",
    "Password should be at least 6 characters": "Le mot de passe doit faire au moins 8 caractères.",
    "Email rate limit exceeded":           "Trop d'emails envoyés. Réessaie dans une heure.",
  };
  return map[message] ?? "Erreur de connexion. Réessaie.";
}

/** Vérifie si l'utilisateur a un abonnement actif ou en essai */
async function hasActiveSubscription(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("user_id", userId)
    .maybeSingle();

  return data?.status === "trialing" || data?.status === "active";
}

/** Détermine où rediriger après connexion selon le rôle et le statut d'abonnement */
async function getPostLoginRedirect(userId: string, email: string): Promise<string> {
  // 1. Admin → /admin
  //    Liste ADMIN_EMAILS (comparaison insensible à la casse et aux espaces).
  //    Court-circuit ABSOLU : on retourne /admin sans aucune condition DB.
  if (isAdminEmail(email)) {
    console.log(`[auth/actions] ✅ Admin identifié par la liste ADMIN_EMAILS — redirection /admin forcée`);

    // Lecture DB pour le log uniquement (n'affecte PAS la redirection)
    try {
      const serviceSupabase = await createServiceClient();
      const { data, error } = await serviceSupabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      if (error) {
        console.warn(`[auth/actions][diag] Profil DB illisible (${error.message}) — redirection /admin quand même`);
      } else {
        console.log(`[auth/actions][diag] Profil DB lu — role="${data?.role ?? "null"}"`);
      }
    } catch (err) {
      console.warn("[auth/actions][diag] Exception lecture DB :", err);
    }

    return "/admin"; // ← ABSOLU : jamais de checkout pour l'admin
  }

  // 2. Utilisateur avec abonnement actif/essai → app principale, avec sa session
  const active = await hasActiveSubscription(userId);
  if (active) return "/api/auth/app-session";

  // 3. Pas d'abonnement actif → tunnel checkout
  return "/register/checkout";
}

// ── Connexion email/password ───────────────────────────────────────────────────
// Retourne { redirect: string } au lieu d'appeler redirect() directement.
// Raison : redirect() dans une Server Action appelée via startTransition depuis
// un Client Component lève NEXT_REDIRECT qui est silencieusement avalé par React —
// la navigation n'a jamais lieu. Le client doit naviguer lui-même via router.push().
export async function signIn(formData: FormData): Promise<{ error: string } | { redirect: string }> {
  const supabase = await createClient();
  const email    = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) return { error: "Email et mot de passe requis." };

  console.log(`[auth/actions] signIn appelé pour "${email}"`);

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    console.warn(`[auth/actions] signInWithPassword échoué : ${error.message}`);
    return { error: translateAuthError(error.message) };
  }

  console.log(`[auth/actions] signInWithPassword OK — user.id=${data.user.id}`);

  await logActivity({
    event_type: "login",
    user_id:    data.user.id,
    user_email: data.user.email,
    metadata:   { method: "password" },
  });

  revalidatePath("/", "layout");
  const dest = await getPostLoginRedirect(data.user.id, data.user.email ?? "");
  console.log(`[auth/actions] redirection calculée → "${dest}"`);
  // On retourne l'URL — le client appellera router.push(dest) ou window.location.href
  return { redirect: dest };
}

// ── Inscription ────────────────────────────────────────────────────────────────
export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const email    = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = (formData.get("full_name") as string) || null;

  if (!email || !password) return { error: "Email et mot de passe requis." };
  if (password.length < 8)  return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  // Consentement obligatoire, vérifié côté serveur (le bouton désactivé côté client ne suffit pas)
  const accepted = formData.get("accept_terms");
  if (accepted !== "on" && accepted !== "true") {
    return { error: "Merci d'accepter les conditions générales d'utilisation et la politique de confidentialité pour créer ton compte." };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${APP_URL}/auth/callback`,
    },
  });

  if (error) return { error: translateAuthError(error.message) };

  if (data.user) {
    await logActivity({
      event_type: "signup",
      user_id:    data.user.id,
      user_email: data.user.email,
      // Preuve du consentement : version des textes acceptés (la date est celle de l'événement)
      metadata:   { method: "email", terms_accepted: true, legal_version: LEGAL_VERSION },
    });

    // Filet de sécurité : s'assure qu'une ligne existe dans profiles même si le
    // trigger Supabase `on_auth_user_created` n'a pas tourné (schéma non appliqué,
    // projet réinitialisé, etc.). on_conflict: id → no-op si la ligne existe déjà.
    try {
      const service = await createServiceClient();
      const { error: profileError } = await service.from("profiles").upsert(
        {
          id:        data.user.id,
          email:     data.user.email ?? "",
          full_name: fullName,
          role:      "user",
        },
        { onConflict: "id", ignoreDuplicates: true }
      );
      // Supabase ne lève pas d'exception : l'échec est dans `error`
      if (profileError) console.error(`[auth/actions] ❌ Profil NON créé pour ${data.user.id} :`, profileError.code, profileError.message);
    } catch (err) {
      // Non bloquant : le trigger a peut-être déjà inséré la ligne
      console.warn("[auth/actions] upsert profiles fallback échoué :", err);
    }

    // Crée automatiquement un essai gratuit de 30 jours pour tout nouvel utilisateur.
    // ignoreDuplicates: true → no-op si une ligne existe déjà (re-inscription même email,
    // webhook Stripe qui aurait déjà tourné, etc.). Ne remplace jamais un abonnement actif.
    try {
      const service = await createServiceClient();
      const trialEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error: trialError } = await service.from("subscriptions").upsert(
        {
          user_id:   data.user.id,
          status:    "trialing",
          trial_end: trialEnd,
        },
        { onConflict: "user_id", ignoreDuplicates: true }
      );
      if (trialError) console.error(`[auth/actions] ❌ Essai gratuit NON créé pour ${data.user.id} :`, trialError.code, trialError.message);
      else console.log(`[auth/actions] ✅ Essai gratuit créé jusqu'au ${trialEnd} pour ${data.user.email}`);
    } catch (err) {
      // Non bloquant : l'essai peut déjà exister ou la table peut être indisponible
      console.warn("[auth/actions] upsert subscriptions (trial) échoué :", err);
    }
  }

  if (data.session) {
    revalidatePath("/", "layout");
    // On retourne l'URL plutôt que d'appeler redirect() directement.
    // redirect() dans une Server Action + startTransition est silencieusement
    // avalé par React, et l'ID d'action devient périmé après un redéploiement
    // ("Failed to find Server Action"). La navigation est déléguée au composant client.
    return { success: true, redirect: "/register/checkout" };
  }

  return { success: true, message: "Un email de confirmation t'a été envoyé. Vérifie ta boîte mail." };
}

// ── OAuth (Google / GitHub / Apple) ───────────────────────────────────────────
export async function signInWithOAuth(provider: Provider, acceptedTerms?: boolean) {
  // Consentement obligatoire AVANT de partir chez Google / GitHub / Apple (vérifié côté serveur).
  if (acceptedTerms !== true) {
    return { error: "Merci d'accepter les conditions générales d'utilisation et la politique de confidentialité pour continuer." };
  }
  // Preuve du consentement : cookie court (httpOnly) relu par /auth/callback, qui l'enregistre avec la version des textes.
  // (Pas de paramètre dans l'URL de retour : Supabase exige une correspondance exacte avec la liste d'URL autorisées.)
  const jar = await cookies();
  jar.set(TERMS_COOKIE, LEGAL_VERSION, {
    httpOnly: true,
    sameSite: "lax",
    secure:   process.env.NODE_ENV === "production",
    path:     "/",
    maxAge:   30 * 60,
  });

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${APP_URL}/auth/callback`,
      // Scopes utiles pour chaque provider
      scopes: provider === "google" ? "email profile" : undefined,
    },
  });

  if (error) return { error: "Impossible de démarrer la connexion OAuth. Réessaie." };

  // Redirige vers l'URL OAuth du provider (gérée côté client)
  if (data.url) redirect(data.url);
}

// ── Mot de passe oublié ───────────────────────────────────────────────────────
// Envoie le lien de réinitialisation. La réponse ne dit jamais si le compte existe
// (Supabase répond « ok » pour une adresse inconnue) : pas d'énumération de comptes.
// URL de retour à autoriser dans Supabase → Authentication → URL Configuration :
//   ${APP_URL}/auth/reset   (sans paramètre de requête : correspondance exacte)
export async function requestPasswordReset(emailRaw: string): Promise<{ ok: true } | { error: string }> {
  const email = (typeof emailRaw === "string" ? emailRaw : "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Saisis une adresse e-mail valide." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${APP_URL}/auth/reset` });

  if (error) {
    // L'adresse n'est volontairement pas journalisée.
    console.error("[auth/actions] reset password :", error.status ?? "", error.code ?? error.message);
    if (error.status === 429 || /rate limit|too many/i.test(error.message)) {
      return { error: "Trop de demandes. Réessaie dans quelques minutes." };
    }
    return { error: "Impossible d'envoyer l'e-mail pour le moment. Réessaie plus tard." };
  }
  return { ok: true };
}

// ── Lien reçu par e-mail : validation au clic sur le bouton de /auth/confirm ──
// Le jeton (token_hash) se suffit à lui-même : le lien fonctionne depuis n'importe quel appareil ou navigateur.
// expired : lien expiré ou déjà utilisé ; retry : service momentanément indisponible, le lien reste valable.
export async function confirmEmailLink(tokenHash: string, kind: string): Promise<{ redirect: string } | { failed: "expired" | "retry" }> {
  if (typeof tokenHash !== "string" || !/^[\w-]{10,200}$/.test(tokenHash) || (kind !== "email" && kind !== "recovery")) return { failed: "expired" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: kind });

  if (error || !data.user || !data.session) {
    // Ni le jeton ni l'adresse ne sont journalisés
    console.error(`[auth/actions] lien ${kind} refusé :`, error?.status ?? "", error?.code ?? error?.message ?? "pas de session");
    const temporary = !!error && (!error.status || error.status === 429 || error.status >= 500);
    return { failed: temporary ? "retry" : "expired" };
  }

  if (kind === "recovery") return { redirect: "/reset-password" };

  await logActivity({
    event_type: "login",
    user_id:    data.user.id,
    user_email: data.user.email,
    metadata:   { method: "email_confirmation" },
  });
  revalidatePath("/", "layout");
  return { redirect: await getPostLoginRedirect(data.user.id, data.user.email ?? "") };
}

// ── Nouveau mot de passe (après clic sur le lien reçu par e-mail) ─────────────
export async function updatePassword(password: string, confirm: string): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Ce lien a expiré. Redemande un lien de réinitialisation depuis la page de connexion." };

  if (typeof password !== "string" || password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };
  if (password.length > 72) return { error: "Le mot de passe est trop long (72 caractères maximum)." };
  if (password !== confirm) return { error: "Les deux mots de passe ne correspondent pas." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[auth/actions] update password :", error.status ?? "", error.code ?? error.message);
    if (error.code === "same_password") return { error: "Le nouveau mot de passe doit être différent de l'ancien." };
    if (error.code === "weak_password") return { error: "Ce mot de passe est trop faible. Choisis-en un plus long ou plus varié." };
    return { error: "Impossible de modifier le mot de passe. Redemande un lien et réessaie." };
  }

  // Toutes les sessions sont fermées : la personne se reconnecte avec le nouveau mot de passe.
  await supabase.auth.signOut();
  return { ok: true };
}

// ── Déconnexion ────────────────────────────────────────────────────────────────
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
