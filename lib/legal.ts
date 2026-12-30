/**
 * Informations légales de l'éditeur — UN SEUL endroit à maintenir.
 *
 * Règle : rien n'est inventé. Toute information non fournie par l'éditeur reste un marqueur
 * « [à compléter : …] » (affiché en surbrillance sur les pages).
 */
export const LEGAL_VERSION = "2026-12-30-v10";       // incrémenter à chaque modification des CGU / de la confidentialité (enregistré à l'inscription)
export const TERMS_COOKIE = "cs_terms";             // cookie court (httpOnly) posé avant un parcours OAuth : preuve du consentement donné avant la redirection
export const LEGAL_VERSION_LABEL = "30 décembre 2026";

export const SITE = {
  name: "MyChainScore",
  appUrl: "https://mychainscore.vercel.app",
  accessUrl: "https://mychainscore-auth.vercel.app",
};

// Éditeur : la société (et non une personne physique).
// Vérifié sur l'extrait Kbis du 9 juin 2026 : forme (SAS à associé unique), SIREN, SIRET, siège, président.
// TVA : aucun numéro attribué à ce jour, régime non confirmé. Laisser null : la ligne ne s'affiche pas. Ne jamais y mettre un numéro calculé.
export const PUBLISHER = {
  name: "HoldMasto",
  brand: "Pulse Locale PME",
  email: "yacinemerz@gmail.com", // devient contact@mychainscore.com le jour où le domaine est actif (seul endroit à changer sur le site)
  status: "SASU au capital de 10 €",
  address: "2 Impasse Bacouna, 97231 Le Robert, France",
  registration: "RCS Fort-de-France 106 121 536 — SIRET (siège) 106 121 536 00010",
  vat: null as string | null,
  director: "Ludovic Rigah",
  directorRole: "Président",
};

/** Région d'hébergement de la base de données (Supabase). */
export const DB_REGION = "eu-west-1 (Irlande, Union européenne)";

export const HOST = {
  name: "Vercel Inc.",
  address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  url: "https://vercel.com",
};

/**
 * Prix de l'abonnement — SEUL endroit à modifier : présentation, inscription, essai, paramètres, CGU et estimation admin le lisent ici.
 * Seule autre copie : les e-mails de fin d'essai (constante PRICE de api/alerts.js, dépôt mychainscore).
 * ⚠️ Le montant réellement prélevé est celui du tarif Stripe désigné par STRIPE_PRICE_ID (mensuel) ou STRIPE_PRICE_ID_YEARLY (annuel) :
 * la page de paiement refuse de s'ouvrir s'il n'est pas identique.
 */
export const PRICING = {
  monthly: "4,99 €",
  monthlyEn: "€4.99",
  monthlyAmount: 4.99, // en euros, pour les calculs
  yearly: "44,99 €",
  yearlyEn: "€44.99",
  yearlyAmount: 44.99,
  trialDays: 30,
  taxNote: "TTC",
};

export const TODO_RE = /\[à (?:compléter|confirmer|valider)[^\]]*\]/g;

/** Liste des marqueurs « à compléter » d'un texte (utilisé par les tests et le compte rendu). */
export function listTodos(text: string): string[] {
  return text.match(TODO_RE) ?? [];
}
