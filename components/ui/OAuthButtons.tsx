"use client";
/**
 * Boutons OAuth — Google, GitHub, Apple
 * Appelle la Server Action signInWithOAuth via une soumission de formulaire.
 *
 * Chaque bouton n'est affiché que si la variable d'environnement correspondante
 * est définie à "true" dans Vercel :
 *   NEXT_PUBLIC_OAUTH_GOOGLE=true
 *   NEXT_PUBLIC_OAUTH_GITHUB=true
 *   NEXT_PUBLIC_OAUTH_APPLE=true
 *
 * Cela évite l'erreur Supabase "Unsupported provider" quand un provider
 * n'est pas activé dans Authentication → Providers.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { signInWithOAuth } from "@/app/api/auth/actions";
import type { Lang } from "@/lib/lang-rules";
import type { Provider } from "@supabase/supabase-js";

interface OAuthProvider {
  id:      Provider;
  label:   string;
  envKey:  string;          // variable NEXT_PUBLIC_OAUTH_<PROVIDER>
  icon:    React.ReactNode;
}

const ALL_PROVIDERS: OAuthProvider[] = [
  {
    id:     "google",
    label:  "Google",
    envKey: process.env.NEXT_PUBLIC_OAUTH_GOOGLE ?? "",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
    ),
  },
  {
    id:     "github",
    label:  "GitHub",
    envKey: process.env.NEXT_PUBLIC_OAUTH_GITHUB ?? "",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
      </svg>
    ),
  },
  {
    id:     "apple",
    label:  "Apple",
    envKey: process.env.NEXT_PUBLIC_OAUTH_APPLE ?? "",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
      </svg>
    ),
  },
];

// N'affiche que les providers activés explicitement via les variables d'environnement
const ENABLED_PROVIDERS = ALL_PROVIDERS.filter((p) => p.envKey === "true");

interface Props {
  onError: (message: string) => void;
  lang?: Lang;
}

export default function OAuthButtons({ onError, lang = "fr" }: Props) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const [pending, startTransition] = useTransition();
  const [accepted, setAccepted] = useState(false);   // consentement CGU + confidentialité (obligatoire)

  // Si aucun provider n'est activé, ne rien rendre (évite une section vide)
  if (ENABLED_PROVIDERS.length === 0) return null;

  const handleOAuth = (provider: Provider) => {
    startTransition(async () => {
      const result = await signInWithOAuth(provider, accepted);
      if (result?.error) onError(result.error);
    });
  };

  return (
    <div className="space-y-2">
      {ENABLED_PROVIDERS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => handleOAuth(p.id)}
          disabled={pending || !accepted}
          className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? (
            <Loader2 className="w-4 h-4 animate-spin text-gold" />
          ) : (
            p.icon
          )}
          <span>{t("Continuer avec", "Continue with")} {p.label}</span>
        </button>
      ))}
      <div className="flex items-start gap-3 pt-1">
        <input
          id="oauth_accept_terms"
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-line bg-panel-2 accent-gold"
        />
        <label htmlFor="oauth_accept_terms" className="text-xs text-ink leading-relaxed cursor-pointer">
          {t("J'ai lu et j'accepte les", "I have read and accept the")}{" "}
          <Link href="/cgu" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("CGU", "terms of use")}</Link>{" "}
          {t("et la", "and the")}{" "}
          <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("politique de confidentialité", "privacy policy")}</Link>{" "}
          {t("(nécessaire pour créer un compte).", "(both in French; required to create an account).")}
        </label>
      </div>
    </div>
  );
}
