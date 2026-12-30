/** Journal d'activité : chaque entrée en une phrase claire, avec l'heure. Une donnée inconnue n'est jamais affichée brute. */
export interface JournalEntry { event_type: string; user_email: string | null; metadata: unknown; created_at: string }

const PARIS = { timeZone: "Europe/Paris" } as const;
const day = (v: unknown) => {
  const d = new Date(String(v ?? ""));
  return isNaN(d.getTime()) ? null : d.toLocaleDateString("fr-FR", { ...PARIS, day: "numeric", month: "long", year: "numeric" });
};
export const journalTime = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fr-FR", { ...PARIS, day: "2-digit", month: "short", year: "numeric" }) + " à " + d.toLocaleTimeString("fr-FR", { ...PARIS, hour: "2-digit", minute: "2-digit" });
};

const STATUS: Record<string, string> = {
  active: "actif", trialing: "en essai", canceled: "terminé", past_due: "paiement en retard", unpaid: "impayé",
  incomplete: "premier paiement non abouti", incomplete_expired: "premier paiement abandonné", paused: "en pause",
};
const PROVIDER: Record<string, string> = { google: "Google", github: "GitHub", azure: "Microsoft", facebook: "Facebook" };

export function journalText({ event_type, metadata }: Pick<JournalEntry, "event_type" | "metadata">): string {
  const m = (metadata && typeof metadata === "object" ? metadata : {}) as Record<string, unknown>;
  const by = typeof m.by_admin === "string" ? `, par ${m.by_admin}` : "";
  const status = STATUS[String(m.status ?? m.new_status ?? "")];
  const until = (v: unknown) => (day(v) ? `, jusqu'au ${day(v)}` : "");
  const stripe = Array.isArray(m.stripe) && m.stripe.length > 0;

  switch (m.action) {
    case "give_access":         return `Accès offert, sans date de fin${by}`;
    case "extend_trial":        return `Essai prolongé${typeof m.days === "number" ? ` de ${m.days} jours` : ""}${until(m.new_trial_end)}${by}`;
    case "cancel_subscription": return (stripe ? `Abonnement résilié : plus aucun prélèvement${day(m.access_until) ? `, accès ouvert jusqu'au ${day(m.access_until)}` : ""}` : "Accès fermé") + by;
    case "resiliation":         return `Résiliation demandée par le client${until(m.access_until)}`;
    case "retractation":        return "Rétractation demandée par le client" + (m.refund_pending ? " : ⚠️ REMBOURSEMENT À FAIRE dans Stripe" : typeof m.refunded === "number" && m.refunded > 0 ? ` : ${(m.refunded / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} remboursés` : " : rien n'avait été débité");
    case "force_signout":       return (m.sessions === 0 ? "Déconnexion demandée : aucune session ouverte" : "Déconnecté de tous ses appareils") + by;
    case "reset_passkeys":      return `Connexions biométriques effacées${by}`;
    case "delete_user":         return `Compte supprimé${stripe ? ", prélèvements arrêtés" : ""}${by}`;
    case "add_admin":           return `Nommé administrateur${by}`;
    case "remove_admin":        return `Retiré des administrateurs${by}`;
  }
  switch (event_type) {
    case "signup": {
      const how = PROVIDER[String(m.provider ?? m.method ?? "")];
      return `Compte créé ${how ? `avec ${how}` : "par e-mail"}${m.terms_accepted === true ? ", conditions acceptées" : ""}`;
    }
    case "login":
    case "oauth_login": {
      if (m.refused) return "Connexion refusée : conditions d'utilisation non acceptées";
      if (m.method === "email_confirmation") return "Adresse confirmée, puis connexion";
      const how = PROVIDER[String(m.provider ?? m.method ?? "")];
      return how ? `Connexion avec ${how}` : m.method === "webauthn" ? "Connexion biométrique" : m.method === "password" ? "Connexion avec le mot de passe" : "Connexion";
    }
    case "subscription_change":
      if (m.stripe_event === "checkout.session.completed") return `Abonnement souscrit${status ? ` (${status})` : ""}`;
      return status ? `Abonnement mis à jour par Stripe : ${status}` : "Abonnement mis à jour";
    case "error":
      return m.stripe_event === "invoice.payment_failed" ? `Paiement refusé${status ? ` (abonnement : ${status})` : ""}` : "Erreur technique : détail dans les journaux Vercel";
    case "passkey_reset":   return `Connexions biométriques effacées${by}`;
    case "account_deleted": return `Compte supprimé${by}`;
  }
  return `Action enregistrée${by}`;
}
