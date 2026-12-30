/**
 * Connexions Google, Microsoft et Facebook, dans cet ordre (Apple retiré pour le lancement). Aucune n'apparaît tant que sa variable ne vaut pas « true » dans Vercel
 * (à poser APRÈS le réglage du fournisseur dans Supabase). Le serveur refuse aussi un fournisseur non activé.
 * Microsoft : couvre les adresses Hotmail, Outlook et Live (nom « azure » chez Supabase).
 */
export type ProviderId = "google" | "azure" | "facebook";
export const PROVIDER_NAMES: Record<ProviderId, string> = { google: "Google", azure: "Microsoft", facebook: "Facebook" };

/** Lu côté serveur à chaque affichage. */
export function enabledProviders(): ProviderId[] {
  const on = { google: process.env.NEXT_PUBLIC_OAUTH_GOOGLE, azure: process.env.NEXT_PUBLIC_OAUTH_MICROSOFT, facebook: process.env.NEXT_PUBLIC_OAUTH_FACEBOOK };
  return (Object.keys(on) as ProviderId[]).filter((p) => on[p] === "true");
}

/** Nom du fournisseur si le compte n'a pas de mot de passe chez nous, sinon null. */
export function passwordlessProvider(meta: { provider?: string; providers?: string[] } | undefined): string | null {
  const all = meta?.providers ?? (meta?.provider ? [meta.provider] : []);
  if (all.length === 0 || all.includes("email")) return null;
  return PROVIDER_NAMES[all[0] as ProviderId] ?? all[0];
}

/** Page demandée avant la connexion (?to=…) : valeurs fixes, jamais une adresse lue dans l'URL. */
export const LOGIN_TARGETS: Record<string, string> = { compte: "/settings", resilier: "/resilier", motdepasse: "/mot-de-passe", abonnement: "/register/checkout" };
export const TARGET_COOKIE = "cs_to";
