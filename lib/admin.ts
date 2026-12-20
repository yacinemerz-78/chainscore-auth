/**
 * Administrateurs de MyChainScore — liste d'adresses e-mail.
 *
 * Source : variable d'environnement ADMIN_EMAILS (adresses séparées par des virgules,
 * points-virgules ou espaces). L'ancienne variable ADMIN_EMAIL (une seule adresse) reste
 * lue en complément pour ne rien casser tant que Vercel n'est pas mis à jour.
 *
 * Aucun droit admin par défaut : une adresse absente de la liste (et dont le profil n'a pas
 * role='admin' en base) n'a aucun accès admin. Aucune adresse n'est écrite en dur dans le code.
 *
 * Module pur (aucun import) : utilisable dans le middleware (Edge) comme dans les routes.
 */

export function parseAdminEmails(...raws: Array<string | undefined | null>): string[] {
  const out = new Set<string>();
  for (const raw of raws) {
    for (const part of (raw ?? "").split(/[,;\s]+/)) {
      const email = part.trim().toLowerCase();
      if (email.includes("@")) out.add(email);
    }
  }
  return [...out];
}

/** Liste courante (lue à chaque appel : ne dépend pas de l'ordre de chargement des modules). */
export function getAdminEmails(): string[] {
  return parseAdminEmails(process.env.ADMIN_EMAILS, process.env.ADMIN_EMAIL);
}

/** Comparaison insensible à la casse et aux espaces. Aucune liste → personne n'est admin. */
export function isAdminEmail(email: string | null | undefined, list: string[] = getAdminEmails()): boolean {
  const e = (email ?? "").trim().toLowerCase();
  return !!e && list.includes(e);
}

/** Valeur PostgREST `in.(...)` pour les adresses admin, ou null s'il n'y en a aucune. */
export function adminEmailsInFilter(list: string[] = getAdminEmails()): string | null {
  if (list.length === 0) return null;
  return `(${list.map((e) => `"${e.replace(/["\\]/g, "")}"`).join(",")})`;
}
