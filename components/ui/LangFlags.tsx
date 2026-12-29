"use client";
/**
 * Choix manuel de la langue : drapeau français / drapeau anglais.
 * Mémorisé un an dans le cookie `cs_lang`, il passe avant la langue du téléphone (voir lib/lang.ts) et suit la
 * personne dans l'application (voir /api/auth/app-session). La page est relue sur place : la saisie en cours est gardée.
 * Drapeaux dessinés (SVG) : les drapeaux « emoji » ne s'affichent pas sous Windows.
 */
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, LANG_COOKIE_OPTIONS, type Lang } from "@/lib/lang-rules";

const FLAGS: Record<Lang, { name: string; svg: React.ReactNode }> = {
  fr: { name: "Français", svg: <><path fill="#fff" d="M0 0h60v40H0z" /><path fill="#0055a4" d="M0 0h20v40H0z" /><path fill="#ef4135" d="M40 0h20v40H40z" /></> },
  en: { name: "English", svg: (
    <g transform="scale(1 1.3333)">
      <path fill="#012169" d="M0 0h60v30H0z" />
      <path stroke="#fff" strokeWidth="6" d="M0 0l60 30M60 0L0 30" />
      <path fill="#c8102e" d="M0 0l30 15h-4.5L0 2.24zM60 0L30 15v-2.24L55.5 0zM60 30L30 15h4.5L60 27.76zM0 30l30-15v2.24L4.5 30z" />
      <path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" />
      <path stroke="#c8102e" strokeWidth="6" d="M30 0v30M0 15h60" />
    </g>
  ) },
};

export default function LangFlags({ lang, className = "" }: { lang: Lang; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const choose = (l: Lang) => {
    if (l === lang) return;
    document.cookie = `${LANG_COOKIE}=${l}; path=${LANG_COOKIE_OPTIONS.path}; max-age=${LANG_COOKIE_OPTIONS.maxAge}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    const url = new URL(window.location.href);
    startTransition(() => {
      if (url.searchParams.has("lang")) { url.searchParams.delete("lang"); router.replace(url.pathname + url.search, { scroll: false }); } // sinon l'adresse l'emporterait
      router.refresh();
    });
  };

  return (
    <div role="group" aria-label={lang === "en" ? "Language" : "Langue"} data-testid="lang-flags" className={"flex items-center gap-0.5 " + className}>
      {(["fr", "en"] as const).map((l) => (
        <button key={l} type="button" lang={l} onClick={() => choose(l)} disabled={pending} aria-label={FLAGS[l].name} title={FLAGS[l].name} aria-pressed={lang === l} className="group p-2">
          <svg viewBox="0 0 60 40" aria-hidden className={"block h-4 w-6 rounded-[3px] transition " + (lang === l ? "ring-2 ring-gold ring-offset-2 ring-offset-bg" : "opacity-50 group-hover:opacity-100")}>
            {FLAGS[l].svg}
          </svg>
        </button>
      ))}
    </div>
  );
}
