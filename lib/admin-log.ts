/**
 * Journalisation des routes admin — jamais d'erreur Supabase avalée en silence.
 * Aucune donnée personnelle (adresse e-mail, jeton) n'est écrite : seulement route, étape,
 * code d'erreur Supabase/PostgREST et message.
 */

type SbError = { code?: string; message?: string; details?: string | null; hint?: string | null } | null | undefined;

export function logAdminError(route: string, step: string, error: SbError | unknown): void {
  const e = (error ?? {}) as NonNullable<SbError>;
  console.error(
    `[${route}] ERREUR ${step} — code=${e.code ?? "?"} message=${e.message ?? String(error)}` +
    (e.details ? ` details=${e.details}` : "") + (e.hint ? ` hint=${e.hint}` : "")
  );
}

export function logAdminInfo(route: string, payload: Record<string, unknown>): void {
  console.log(`[${route}] ${JSON.stringify(payload)}`);
}

/** Message lisible pour l'admin quand la table du journal n'existe pas (Postgres 42P01 / PostgREST PGRST205). */
export function isMissingTable(error: SbError): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205" || /could not find the table|does not exist/i.test(error?.message ?? "");
}

/**
 * Nature de la clé SUPABASE_SERVICE_ROLE_KEY, sans jamais l'exposer :
 *  - clé JWT : on lit uniquement la revendication « role » (service_role attendu ; anon = mauvaise clé collée) ;
 *  - nouveau format sb_secret_… / sb_publishable_… : préfixe seulement.
 */
export function describeServiceKey(key: string | undefined = process.env.SUPABASE_SERVICE_ROLE_KEY): string {
  const k = (key ?? "").trim();
  if (!k) return "absente";
  if (k !== (key ?? "")) { /* espaces ou retour à la ligne collés avec la valeur */ }
  if (k.startsWith("sb_secret_")) return "sb_secret";
  if (k.startsWith("sb_publishable_")) return "sb_publishable (MAUVAISE CLÉ : publique)";
  const parts = k.split(".");
  if (parts.length === 3) {
    try {
      const role = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role;
      return `jwt:${role ?? "?"}${role === "service_role" ? "" : " (MAUVAISE CLÉ)"}${k !== key ? " + espaces parasites" : ""}`;
    } catch { return "jwt illisible"; }
  }
  return `format inconnu (${k.length} car.)`;
}
