/**
 * Messages d'erreur « propres » pour la connexion biométrique.
 * Fonctions pures (aucune dépendance) : testables seules.
 *
 * Règle : on n'affiche JAMAIS à l'utilisateur un message technique brut
 * (JSON, HTML, « Unexpected token », « Failed to fetch »…).
 */

export const BIOMETRIC_GENERIC =
  "La connexion biométrique n'est pas disponible pour le moment. Connectez-vous avec votre mot de passe.";
export const BIOMETRIC_CANCELLED = "Authentification annulée.";
export const BIOMETRIC_NETWORK =
  "Connexion impossible. Vérifiez votre connexion internet et réessayez.";
export const BIOMETRIC_NO_KEY =
  "Aucune clé biométrique n'est enregistrée sur cet appareil. Connectez-vous avec votre mot de passe.";

/** Erreur dont le message est déjà destiné à l'utilisateur. */
export class BiometricUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BiometricUserError";
  }
}

/** Lit le corps d'une réponse en JSON ; renvoie null si ce n'est pas du JSON (page HTML 404, corps vide…). */
export async function readJsonSafe(res: { text: () => Promise<string> }): Promise<unknown> {
  try {
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  } catch {
    return null;
  }
}

/** Une phrase simple, sans structure technique, de longueur raisonnable. */
function isPlainSentence(v: unknown): v is string {
  return (
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= 160 &&
    !/[{}<>[\]]|^\s*(error|exception)\b/i.test(v)
  );
}

/**
 * Message à afficher quand le serveur répond mal.
 * Le message du serveur n'est repris que s'il s'agit d'une phrase simple (erreur métier 4xx, hors 404).
 */
export function friendlyServerError(status: number, data: unknown, fallback = BIOMETRIC_GENERIC): string {
  const serverMsg = data && typeof data === "object" ? (data as { error?: unknown }).error : undefined;
  if (status >= 400 && status < 500 && status !== 404 && isPlainSentence(serverMsg)) return serverMsg;
  return fallback;
}

/** Message à afficher pour une exception levée pendant le parcours biométrique. */
export function friendlyBiometricError(err: unknown): string {
  if (err instanceof BiometricUserError) return err.message;
  const name = err && typeof err === "object" ? String((err as { name?: unknown }).name ?? "") : "";
  if (name === "NotAllowedError" || name === "AbortError") return BIOMETRIC_CANCELLED;
  if (name === "InvalidStateError") return BIOMETRIC_NO_KEY;
  if (name === "TypeError") return BIOMETRIC_NETWORK; // fetch() sans réseau : « Failed to fetch »
  return BIOMETRIC_GENERIC;
}
