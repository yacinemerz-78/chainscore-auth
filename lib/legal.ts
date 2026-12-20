/**
 * Informations légales de l'éditeur — UN SEUL endroit à compléter.
 *
 * Règle : rien n'est inventé. Toute information non fournie par l'éditeur est un marqueur
 * « [à compléter : …] » (affiché en surbrillance sur les pages). Pour publier la version
 * définitive : remplacer les marqueurs ci-dessous, puis relire les pages avec un juriste si besoin.
 */
export const LEGAL_VERSION = "2026-12-21";          // incrémenter à chaque modification des CGU / de la confidentialité
export const LEGAL_VERSION_LABEL = "21 décembre 2026";

export const SITE = {
  name: "MyChainScore",
  appUrl: "https://chainscore-app.vercel.app",
  accessUrl: "https://chainscore-auth.vercel.app",
};

export const PUBLISHER = {
  name: "Yacine Merzoug",                            // éditeur et directeur de la publication
  email: "yacinemerz@gmail.com",
  status: "[à compléter : statut juridique — par ex. entrepreneur individuel / micro-entrepreneur / société]",
  address: "[à compléter : adresse postale de l'éditeur]",
  registration: "[à compléter : numéro SIRET / SIREN, ou mention « non applicable »]",
  vat: "[à compléter : numéro de TVA intracommunautaire, ou mention « TVA non applicable »]",
};

export const HOST = {
  name: "Vercel Inc.",
  address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  url: "https://vercel.com",
};

/** Prix de l'abonnement (affiché sur la page d'inscription : 2 € / mois après 30 jours d'essai). */
export const PRICING = {
  monthly: "2 €",
  trialDays: 30,
  taxNote: "[à compléter : prix TTC ou HT, et TVA applicable]",
};

export const TODO_RE = /\[à (?:compléter|confirmer|valider)[^\]]*\]/g;

/** Liste des marqueurs « à compléter » d'un texte (utilisé par les tests et le compte rendu). */
export function listTodos(text: string): string[] {
  return text.match(TODO_RE) ?? [];
}
