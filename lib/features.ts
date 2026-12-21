/**
 * Fonctions activables. La connexion biométrique (WebAuthn) est MASQUÉE tant que sa mise en place n'est pas terminée
 * (tables webauthn_credentials / webauthn_challenges et routes /api/webauthn/authenticate/* à livrer dans un lot dédié).
 * Pour la réactiver un jour : NEXT_PUBLIC_BIOMETRICS=true dans Vercel, après ce lot.
 */
export const BIOMETRICS_ENABLED = process.env.NEXT_PUBLIC_BIOMETRICS === "true";
