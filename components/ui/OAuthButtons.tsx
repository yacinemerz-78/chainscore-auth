"use client";
/**
 * Boutons Google, Apple et Microsoft. Le serveur donne la liste des fournisseurs activés (lib/providers.ts) : liste vide, rien ne s'affiche.
 * accepted : consentement déjà recueilli par la page (inscription). Sinon, la case s'affiche ici.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { signInWithOAuth } from "@/app/api/auth/actions";
import { PROVIDER_NAMES, type ProviderId } from "@/lib/providers";
import type { Lang } from "@/lib/lang-rules";

const ICONS: Record<ProviderId, React.ReactNode> = {
  google: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  ),
  apple: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>
  ),
  azure: (
    <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true">
      <path fill="#f25022" d="M0 0h10v10H0z"/><path fill="#7fba00" d="M11 0h10v10H11z"/><path fill="#00a4ef" d="M0 11h10v10H0z"/><path fill="#ffb900" d="M11 11h10v10H11z"/>
    </svg>
  ),
};

interface Props { providers: ProviderId[]; onError: (message: string) => void; lang?: Lang; to?: string | null; accepted?: boolean }

export default function OAuthButtons({ providers, onError, lang = "fr", to = null, accepted: given }: Props) {
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState<ProviderId | null>(null);
  const [own, setOwn] = useState(false); // consentement CGU + confidentialité (obligatoire)
  const accepted = given ?? own;
  if (providers.length === 0) return null;

  const start = (p: ProviderId) => {
    setChosen(p);
    startTransition(async () => {
      const r = await signInWithOAuth(p, accepted, to);
      if ("url" in r) { window.location.assign(r.url); return; } // navigation côté navigateur : redirect() serait avalé par startTransition
      onError(r.error);
    });
  };

  return (
    <div className="mt-6 space-y-2" data-testid="fournisseurs">
      <div className="mb-4 flex items-center gap-3 text-xs text-ink"><span className="h-px flex-1 bg-line" />{t("ou", "or")}<span className="h-px flex-1 bg-line" /></div>
      {providers.map((p) => (
        <button key={p} type="button" onClick={() => start(p)} disabled={pending || !accepted} className="btn-secondary flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
          {pending && chosen === p ? <Loader2 className="w-4 h-4 animate-spin text-gold" /> : ICONS[p]}
          <span>{t("Continuer avec", "Continue with")} {PROVIDER_NAMES[p]}</span>
        </button>
      ))}
      {given === undefined ? (
        <div className="flex items-start gap-3 pt-1">
          <input id="oauth_accept_terms" type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)}
            className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-line bg-panel-2 accent-gold" />
          <label htmlFor="oauth_accept_terms" className="text-xs text-ink leading-relaxed cursor-pointer">
            {t("J'ai lu et j'accepte les", "I have read and accept the")}{" "}
            <Link href="/cgu" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("CGU", "terms of use")}</Link>{" "}
            {t("et la", "and the")}{" "}
            <Link href="/confidentialite" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">{t("politique de confidentialité", "privacy policy")}</Link>{" "}
            {t("(nécessaire pour ces boutons).", "(both in French; required for these buttons).")}
          </label>
        </div>
      ) : !given && <p className="text-xs text-ink">{t("Coche d'abord la case ci-dessus pour utiliser ces boutons.", "First tick the box above to use these buttons.")}</p>}
    </div>
  );
}
