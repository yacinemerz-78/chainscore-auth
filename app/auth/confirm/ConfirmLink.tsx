"use client";
import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { confirmEmailLink } from "@/app/api/auth/actions";
import type { Lang } from "@/lib/lang-rules";

const TEXTS = {
  fr: {
    email: {
      title:   "Confirmez votre adresse",
      intro:   "Un dernier clic pour activer votre compte MyChainScore.",
      button:  "Confirmer mon adresse",
      expired: "Ce lien a expiré ou a déjà servi. Si vous avez déjà confirmé votre adresse, connectez-vous. Sinon, recommencez l'inscription avec la même adresse pour recevoir un nouveau lien.",
    },
    recovery: {
      title:   "Nouveau mot de passe",
      intro:   "Cliquez sur le bouton pour choisir un nouveau mot de passe.",
      button:  "Choisir un nouveau mot de passe",
      expired: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau depuis la page de connexion, avec « Mot de passe oublié ? ».",
    },
    invalid: "Ce lien n'est plus valable", signIn: "Se connecter", again: "Recommencer l'inscription", wait: "Un instant…",
    retry: "La confirmation n'a pas abouti. Vérifiez votre connexion et réessayez.",
  },
  en: {
    email: {
      title:   "Confirm your address",
      intro:   "One last click to activate your MyChainScore account.",
      button:  "Confirm my address",
      expired: "This link has expired or has already been used. If you have already confirmed your address, sign in. Otherwise, sign up again with the same address to receive a new link.",
    },
    recovery: {
      title:   "New password",
      intro:   "Click the button to choose a new password.",
      button:  "Choose a new password",
      expired: "This link has expired or has already been used. Request a new one from the sign-in page, with “Forgot password?”.",
    },
    invalid: "This link is no longer valid", signIn: "Sign in", again: "Sign up again", wait: "One moment…",
    retry: "The confirmation did not go through. Check your connection and try again.",
  },
};

export default function ConfirmLink({ tokenHash, kind, lang }: { tokenHash: string; kind: "email" | "recovery"; lang: Lang }) {
  const c = TEXTS[lang];
  const t = c[kind];
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<"expired" | "retry" | null>(tokenHash ? null : "expired");

  const confirm = async () => {
    setPending(true);
    setFailed(null);
    try {
      const result = await confirmEmailLink(tokenHash, kind);
      if ("redirect" in result) { window.location.replace(result.redirect); return; } // le bouton reste inactif jusqu'à l'arrivée
      setFailed(result.failed);
    } catch {
      setFailed("retry"); // réseau coupé
    }
    setPending(false);
  };

  if (failed === "expired") {
    return (
      <>
        <h1 className="text-2xl font-bold text-ink-white text-center mb-8">{c.invalid}</h1>
        <div className="card space-y-4">
          <p className="text-sm text-ink-light leading-relaxed" role="alert">{t.expired}</p>
          <Link href="/login" className="btn-primary block text-center">{c.signIn}</Link>
          {kind === "email" && (
            <Link href="/register" className="block text-center text-sm text-gold hover:text-amber-400 transition-colors">{c.again}</Link>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-ink-white">{t.title}</h1>
        <p className="text-ink text-sm mt-2">{t.intro}</p>
      </div>
      <div className="card space-y-4">
        {failed === "retry" && <div className="alert-error" role="alert">{c.retry}</div>}
        <button type="button" onClick={confirm} disabled={pending} className="btn-primary flex items-center justify-center gap-2">
          {pending ? <><Loader2 className="w-4 h-4 animate-spin" />{c.wait}</> : t.button}
        </button>
      </div>
    </>
  );
}
