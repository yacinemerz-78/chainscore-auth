"use client";
/**
 * Page d'inscription — MyChainScore Auth
 * Crée un compte → redirige vers la page de paiement Stripe (Bloc 2)
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Mail, Lock, User, CheckCircle2 } from "lucide-react";
import { signUp } from "@/app/api/auth/actions";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import LegalLinks from "@/components/legal/LegalLinks";
import OAuthButtons from "@/components/ui/OAuthButtons";
import { PRICING } from "@/lib/legal";
import { priceText } from "@/lib/plans";
import type { ProviderId } from "@/lib/providers";
import type { Lang } from "@/lib/lang-rules";

export default function RegisterClient({ lang, providers, yearly }: { lang: Lang; providers: ProviderId[]; yearly: boolean }) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const [isPending, startTransition] = useTransition();

  const [email,     setEmail]    = useState("");
  const [password,  setPassword] = useState("");
  const [fullName,  setFullName] = useState("");
  const [showPass,  setShowPass] = useState(false);
  const [accepted,  setAccepted] = useState(false);   // consentement CGU + confidentialité (obligatoire)
  const [error,     setError]    = useState<string | null>(null);
  const [success,   setSuccess]  = useState<string | null>(null);

  // Indicateur de force du mot de passe
  const passwordStrength = (() => {
    if (password.length === 0) return null;
    if (password.length < 8)   return { level: 0, label: t("Trop court", "Too short"), color: "bg-down" };
    if (password.length < 12 && !/[A-Z]/.test(password)) return { level: 1, label: t("Faible", "Weak"), color: "bg-warn" };
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) return { level: 3, label: t("Fort", "Strong"), color: "bg-up" };
    return { level: 2, label: t("Correct", "Fair"), color: "bg-gold" };
  })();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await signUp(formData);
      if (!result) return;
      if (result.error) { setError(result.error); return; }
      // Session créée immédiatement (pas de confirmation email requise) :
      // window.location.replace() AVANT tout setState — même pattern que signIn.
      if ("redirect" in result && result.redirect) {
        window.location.replace(result.redirect);
        return;
      }
      // Email de confirmation envoyé → afficher le message, pas de redirection
      if (result.success) setSuccess(result.message ?? t("Vérifie ta boîte mail !", "Check your inbox!"));
    });
  };

  return (
    <main lang={lang} className="min-h-screen bg-bg bg-grid-pattern flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />

      {/* Halo */}
      <div
        aria-hidden
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(ellipse, #f5a623 0%, transparent 70%)" }}
      />

      <div className="w-full max-w-md animate-slide-up">

        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Link href="/" aria-label={t("MyChainScore — page de présentation", "MyChainScore — home page")}><Logo size="lg" lang={lang} /></Link>
        </div>

        {/* Avantages de l'essai */}
        <div className="card mb-6 bg-gold/5 border-gold/20">
          <h2 className="text-gold font-semibold text-sm mb-3 uppercase tracking-wider">
            {t("🎁 Essai gratuit de 30 jours", "🎁 30-day free trial")}
          </h2>
          <ul className="space-y-2">
            {[
              t("Scores automatiques pour tes cryptos", "Automatic scores for your cryptos"),
              t("Bilan crypto quotidien par e-mail", "Daily crypto summary by email"),
              t("Météo du marché simplifiée", "Simplified market weather"),
              t("Aucun débit pendant 30 jours", "No charge for 30 days"),
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-ink-light">
                <CheckCircle2 className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink mt-3 border-t border-line pt-3">
            {t("Après l'essai :", "After the trial:")} <span className="text-ink-white font-medium">{lang === "en" ? `${PRICING.monthlyEn} / month` : `${PRICING.monthly} / mois`}{yearly && t(` ou ${priceText("yearly", "fr")}`, ` or ${priceText("yearly", "en")}`)}</span> — {t("résiliable à tout moment.", "cancel anytime.")}
          </p>
        </div>

        {/* Formulaire */}
        <div className="card">

          <h1 className="text-xl font-bold text-ink-white mb-6">{t("Créer mon compte", "Create my account")}</h1>

          {error && (
            <div className="alert-error mb-5" role="alert">{error}</div>
          )}

          {success && (
            <div className="alert-success mb-5 flex items-start gap-2" role="status">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>

            {/* Prénom (optionnel) */}
            <div className="space-y-1.5">
              <label htmlFor="full_name" className="text-xs font-medium text-ink-light uppercase tracking-wider">
                {t("Prénom", "First name")} <span className="text-ink normal-case">{t("(optionnel)", "(optional)")}</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  autoComplete="given-name"
                  placeholder={t("Ton prénom", "Your first name")}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-base pl-10"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-ink-light uppercase tracking-wider">
                {t("Adresse e-mail", "Email address")}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder={t("toi@exemple.com", "you@example.com")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-base pl-10"
                />
              </div>
            </div>

            {/* Mot de passe */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-ink-light uppercase tracking-wider">
                {t("Mot de passe", "Password")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
                <input
                  id="password"
                  name="password"
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  placeholder={t("8 caractères minimum", "At least 8 characters")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-base pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink hover:text-ink-light transition-colors"
                  aria-label={showPass ? t("Masquer", "Hide") : t("Afficher", "Show")}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Barre de force du mot de passe */}
              {passwordStrength && (
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex gap-1 flex-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          i < passwordStrength.level ? passwordStrength.color : "bg-line"
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs ${
                    passwordStrength.level === 3 ? "text-up" :
                    passwordStrength.level === 2 ? "text-gold" :
                    passwordStrength.level === 1 ? "text-warn" : "text-down"
                  }`}>
                    {passwordStrength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Consentement : case à cocher obligatoire, liens réels vers les pages légales */}
            <div className="flex items-start gap-3">
              <input
                id="accept_terms"
                name="accept_terms"
                type="checkbox"
                required
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-line bg-panel-2 accent-gold"
              />
              <label htmlFor="accept_terms" className="text-xs text-ink leading-relaxed cursor-pointer">
                {t("J'ai lu et j'accepte les", "I have read and accept the")}{" "}
                <Link href="/cgu" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("conditions générales d'utilisation", "terms of use")}</Link>{" "}
                {t("et la", "and the")}{" "}
                <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("politique de confidentialité", "privacy policy")}</Link>{t(".", " (both in French).")}{" "}
                {t("Tes données servent uniquement à te fournir le service ; aucune revente.", "Your data is used only to provide the service; it is never resold.")}
              </label>
            </div>

            {/* Bouton */}
            <button
              type="submit"
              disabled={isPending || !email || !password || password.length < 8 || !accepted}
              className="btn-primary flex items-center justify-center gap-2 mt-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("Création du compte...", "Creating your account...")}
                </>
              ) : (
                t("Commencer l'essai gratuit →", "Start the free trial →")
              )}
            </button>
          </form>

          {/* Même consentement que le formulaire : la case ci-dessus */}
          <OAuthButtons providers={providers} lang={lang} accepted={accepted} onError={(msg) => setError(msg)} />
        </div>

        <LegalLinks className="mt-6" lang={lang} />

        {/* Lien connexion */}
        <p className="text-center text-sm text-ink mt-6">
          {t("Déjà un compte ?", "Already have an account?")}{" "}
          <Link href="/login" className="text-gold hover:text-amber-400 font-medium transition-colors">
            {t("Se connecter", "Sign in")}
          </Link>
        </p>

      </div>
    </main>
  );
}
