"use client";
/**
 * Page de connexion — email/password + OAuth (Google, Microsoft, Facebook) + WebAuthn
 *
 * Composant client (useSearchParams), enveloppé dans <Suspense> par page.tsx, qui lui donne la langue.
 */
import { useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Mail, Lock } from "lucide-react";
import { signIn, requestPasswordReset } from "@/app/api/auth/actions";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import BiometricButton from "@/components/ui/BiometricButton";
import { BIOMETRICS_ENABLED } from "@/lib/features";
import OAuthButtons from "@/components/ui/OAuthButtons";
import LegalLinks from "@/components/legal/LegalLinks";
import { LOGIN_TARGETS, type ProviderId } from "@/lib/providers";
import type { Lang } from "@/lib/lang-rules";

export default function LoginClient({ lang, providers }: { lang: Lang; providers: ProviderId[] }) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [email,      setEmail]      = useState("");
  const [password,   setPassword]   = useState("");
  const [remember,   setRemember]   = useState(false);
  const [showPass,   setShowPass]   = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [infoMsg,    setInfoMsg]    = useState<string | null>(null);
  const [resetPending, startResetTransition] = useTransition();
  const [resetCooldownUntil, setResetCooldownUntil] = useState(0);

  useEffect(() => {
    const err = searchParams.get("error");
    if (err === "callback_failed") setError(t("Lien de confirmation invalide ou expiré.", "This confirmation link is invalid or has expired."));
    if (err === "exchange_failed")  setError(t("Erreur d'authentification. Réessaie.", "Authentication error. Please try again."));
    if (err === "cancelled")        setInfoMsg(t("Connexion annulée. Tu peux réessayer ou utiliser ton adresse e-mail.", "Sign-in cancelled. You can try again or use your email address."));
    if (err === "no_email")         setError(t("Ce service ne nous a pas transmis d'adresse e-mail. Inscris-toi avec ton adresse e-mail.", "This service did not share an email address with us. Sign up with your email address instead."));
    if (err === "terms_required")   setError(t("Pour créer ton compte, accepte d'abord les CGU et la politique de confidentialité, puis réessaie.", "To create your account, first accept the terms of use and the privacy policy, then try again."));
    if (err === "reset_failed")     setError(t("Ce lien de réinitialisation est invalide ou a expiré. Demandes-en un nouveau avec « Mot de passe oublié ? ».", "This reset link is invalid or has expired. Request a new one with “Forgot password?”."));
    if (searchParams.get("reset") === "ok") setInfoMsg(t("Mot de passe mis à jour. Connecte-toi avec ton nouveau mot de passe.", "Password updated. Sign in with your new password."));
  }, [searchParams, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  // « Mot de passe oublié ? » : envoie le lien à l'adresse saisie ci-dessus.
  const handleForgotPassword = () => {
    setError(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setError(t("Saisis d'abord ton adresse e-mail ci-dessus, puis clique sur « Mot de passe oublié ? ».", "First enter your email address above, then click “Forgot password?”."));
      return;
    }
    if (Date.now() < resetCooldownUntil) {
      setError(t("Un e-mail vient d'être demandé. Patiente une minute avant d'en redemander un.", "An email has just been requested. Wait a minute before requesting another."));
      return;
    }
    startResetTransition(async () => {
      const result = await requestPasswordReset(email);
      if ("error" in result) { setError(result.error); return; }
      setResetCooldownUntil(Date.now() + 60_000);
      // Même message que le compte existe ou non (aucune fuite d'information).
      setInfoMsg(t("Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient d'être envoyé. Pense à vérifier tes courriers indésirables.", "If an account exists for this address, an email with a reset link has just been sent. Remember to check your spam folder."));
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    if (remember) formData.set("remember", "on");
    startTransition(async () => {
      const result = await signIn(formData);
      if (!result) return;
      if ("error" in result) {
        setError(result.error);
        return;
      }
      // Server Action retourne { redirect: dest } — on navigue côté client.
      // IMPORTANT : window.location.replace() AVANT tout setState.
      // setSuccessMsg() déclenche un re-render React qui peut interrompre
      // l'exécution du callback avant que la navigation ne parte.
      // On navigue d'abord (synchrone), puis on met à jour l'UI.
      // Venu s'abonner (?to=abonnement) ou voir son compte (?to=compte) : retour à cette page. Valeurs fixes, jamais une adresse lue dans l'URL.
      const to = searchParams.get("to");
      const dest = to && Object.hasOwn(LOGIN_TARGETS, to) && (to !== "abonnement" || result.redirect === "/api/auth/app-session") ? LOGIN_TARGETS[to] : result.redirect;
      window.location.replace(dest);
    });
  };

  const handleBiometricSuccess = (redirectUrl: string) => {
    setSuccessMsg(t("Authentification réussie ! Redirection...", "Signed in! Redirecting..."));
    setTimeout(() => { window.location.href = redirectUrl || "/api/auth/app-session"; }, 800);
  };

  return (
    <main lang={lang} className="min-h-screen bg-bg bg-grid-pattern flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div aria-hidden className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(ellipse, #f5a623 0%, transparent 70%)" }} />

      <div className="w-full max-w-md animate-slide-up">
        <div className="flex justify-center mb-8"><Link href="/" aria-label={t("MyChainScore — page de présentation", "MyChainScore — home page")}><Logo size="lg" lang={lang} /></Link></div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-ink-white">{t("Bon retour ! 👋", "Welcome back! 👋")}</h1>
          <p className="text-ink text-sm mt-2">{t("Connecte-toi pour accéder à ton tableau de bord crypto.", "Sign in to access your crypto dashboard.")}</p>
        </div>

        <div className="card">
          {error && <div className="alert-error mb-5" role="alert">{error}</div>}
          {infoMsg && <div className="alert-success mb-5" role="status">{infoMsg}</div>}
          {successMsg && (
            <div className="alert-success mb-5 flex items-center gap-2" role="status">
              <Loader2 className="w-4 h-4 animate-spin" />{successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-ink-light uppercase tracking-wider">
                {t("Adresse e-mail", "Email address")}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
                <input id="email" name="email" type="email" autoComplete="email" required
                  placeholder={t("toi@exemple.com", "you@example.com")} value={email}
                  onChange={(e) => setEmail(e.target.value)} className="input-base pl-10" />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-ink-light uppercase tracking-wider">
                {t("Mot de passe", "Password")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
                <input id="password" name="password" type={showPass ? "text" : "password"}
                  autoComplete="current-password" required placeholder="••••••••"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="input-base pl-10 pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink hover:text-ink-light transition-colors"
                  aria-label={showPass ? t("Masquer", "Hide") : t("Afficher", "Show")}>
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember + forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" name="remember" checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-line bg-panel-2 text-gold focus:ring-gold/30 focus:ring-1" />
                <span className="text-sm text-ink">{t("Se souvenir de moi", "Remember me")}</span>
              </label>
              <button type="button" onClick={handleForgotPassword} disabled={resetPending}
                className="text-sm text-gold hover:text-amber-400 transition-colors disabled:opacity-60">
                {resetPending ? t("Envoi…", "Sending…") : t("Mot de passe oublié ?", "Forgot password?")}
              </button>
            </div>

            <button type="submit" disabled={isPending || !email || !password}
              className="btn-primary flex items-center justify-center gap-2 mt-6">
              {isPending
                ? <><Loader2 className="w-4 h-4 animate-spin" />{t("Connexion en cours...", "Signing in...")}</>
                : t("Se connecter", "Sign in")}
            </button>
          </form>

          {/* WebAuthn : masqué tant que la fonction n'est pas livrée (voir lib/features.ts) */}
          {BIOMETRICS_ENABLED && (
            <BiometricButton email={email} onSuccess={handleBiometricSuccess}
              onError={(msg) => msg && setError(msg)} />
          )}

          {/* Google, Microsoft, Facebook : n'apparaissent que si un fournisseur est activé (lib/providers.ts) */}
          <OAuthButtons providers={providers} lang={lang} to={searchParams.get("to")} onError={(msg) => setError(msg)} />
        </div>

        <p className="text-center text-sm text-ink mt-6">
          {t("Pas encore de compte ?", "No account yet?")}{" "}
          <Link href="/register" className="text-gold hover:text-amber-400 font-medium transition-colors">
            {t("Essayer gratuitement 30 jours →", "Try it free for 30 days →")}
          </Link>
        </p>
        <p className="text-center text-sm mt-3">
          <Link href="/" className="text-ink hover:text-ink-white transition-colors">
            {t("Découvrir MyChainScore", "Discover MyChainScore")}
          </Link>
        </p>
        <LegalLinks className="mt-6" lang={lang} />
      </div>
    </main>
  );
}
