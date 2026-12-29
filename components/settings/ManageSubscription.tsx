"use client";
/**
 * Bouton « Gérer ma carte et mes factures » : ouvre le portail de facturation Stripe (POST /api/stripe/portal).
 * La résiliation et la rétractation se font sur /resilier.
 */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { PUBLISHER } from "@/lib/legal";

export default function ManageSubscription({ lang = "fr", label }: { lang?: "fr" | "en"; label?: string }) {
  const en = lang === "en";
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
      const enMsg = res.status === 404 ? "No subscription found for this account."
        : res.status === 502 ? `Subscription management is temporarily unavailable. Try again later or write to ${PUBLISHER.email}.`
        : null;
      setError((en ? enMsg : json?.error) || (en ? "Unable to open subscription management. Please try again in a moment." : "Impossible d'ouvrir la gestion de l'abonnement. Réessaie dans un instant."));
    } catch {
      setError(en ? "Connection failed. Check your internet connection and try again." : "Connexion impossible. Vérifie ta connexion internet et réessaie.");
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
        {label ?? (en ? "Manage my card and invoices" : "Gérer ma carte et mes factures")}
      </button>
      {error && <p role="alert" className="text-xs text-red-400 leading-relaxed">{error}</p>}
    </div>
  );
}
