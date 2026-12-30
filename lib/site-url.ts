/** Adresses du site : UN SEUL endroit. Le jour du domaine : NEXT_PUBLIC_APP_URL dans Vercel, et SITE.accessUrl dans lib/legal.ts. */
import { headers } from "next/headers";
import { SITE } from "@/lib/legal";

/** Adresse officielle. Sans variable, la vraie adresse du site (jamais « localhost » en ligne : un client y serait renvoyé après son paiement). */
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : SITE.accessUrl)).replace(/\/+$/, "");

/** Adresses où le site répond réellement. Une adresse absente de cette liste n'est jamais utilisée (en-tête falsifié). */
const OWN_HOSTS = ["mychainscore.com", "www.mychainscore.com", "mychainscore-auth.vercel.app", "chainscore-auth.vercel.app"];

/** Adresse où se trouve la personne : une connexion ou un paiement commencé sur une adresse doit s'y terminer (les cookies n'en changent pas). */
export async function visitedUrl(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").toLowerCase();
  return OWN_HOSTS.includes(host) ? `https://${host}` : SITE_URL;
}

/** Présentation visible sur Google, plan du site et robots.txt : à activer le jour du domaine (SITE_INDEXABLE=true dans Vercel). */
export const indexable = () => process.env.SITE_INDEXABLE === "true";
