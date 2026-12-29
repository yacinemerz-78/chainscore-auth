"use client";
import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { confirmEmailLink } from "@/app/api/auth/actions";

const TEXTS = {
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
};

export default function ConfirmLink({ tokenHash, kind }: { tokenHash: string; kind: "email" | "recovery" }) {
  const t = TEXTS[kind];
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
        <h1 className="text-2xl font-bold text-ink-white text-center mb-8">Ce lien n&apos;est plus valable</h1>
        <div className="card space-y-4">
          <p className="text-sm text-ink-light leading-relaxed" role="alert">{t.expired}</p>
          <Link href="/login" className="btn-primary block text-center">Se connecter</Link>
          {kind === "email" && (
            <Link href="/register" className="block text-center text-sm text-gold hover:text-amber-400 transition-colors">Recommencer l&apos;inscription</Link>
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
        {failed === "retry" && <div className="alert-error" role="alert">La confirmation n&apos;a pas abouti. Vérifiez votre connexion et réessayez.</div>}
        <button type="button" onClick={confirm} disabled={pending} className="btn-primary flex items-center justify-center gap-2">
          {pending ? <><Loader2 className="w-4 h-4 animate-spin" />Un instant…</> : t.button}
        </button>
      </div>
    </>
  );
}
