"use client";
/**
 * Bouton « Gérer / résilier mon abonnement » : ouvre le portail de facturation Stripe (POST /api/stripe/portal).
 * C'est là que se fait la résiliation, en un clic, sans passer par l'e-mail.
 */
import { useState } from "react";
import { Loader2 } from "lucide-react";

export default function ManageSubscription() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setPending(true);
    setError(null);
    try {
      const res  = await fetch("/api/stripe/portal", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.url && typeof json.url === "string") {
        window.location.assign(json.url);
        return;                       // la page quitte : on laisse le bouton en attente
      }
      setError(json?.error || "Impossible d'ouvrir la gestion de l'abonnement. Réessaie dans un instant.");
    } catch {
      setError("Connexion impossible. Vérifie ta connexion internet et réessaie.");
    }
    setPending(false);
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={open}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-xl border border-gold/50 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold transition hover:bg-gold/20 disabled:opacity-60"
      >
        {pending && <Loader2 className="w-4 h-4 animate-spin" />}
        Gérer ou résilier mon abonnement
      </button>
      {error && <p role="alert" className="text-xs text-red-400 leading-relaxed">{error}</p>}
    </div>
  );
}
