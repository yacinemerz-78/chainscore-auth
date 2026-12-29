/**
 * Langue des pages de compte (connexion, inscription, essai, mot de passe, confirmation, paramètres).
 * Ordre : choix explicite (?lang=fr|en, mémorisé par le middleware dans le cookie `cs_lang`, ou bouton FR / EN des
 * paramètres), puis langue du téléphone : français → français, toute autre langue → anglais. Inconnue → français.
 */
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, cleanLang, phoneLang, type Lang } from "@/lib/lang-rules";

export { LANG_COOKIE, type Lang };

export async function getLang(searchParamLang?: string | string[]): Promise<Lang> {
  const fromParam = cleanLang(Array.isArray(searchParamLang) ? searchParamLang[0] : searchParamLang);
  if (fromParam) return fromParam;
  return cleanLang((await cookies()).get(LANG_COOKIE)?.value) ?? phoneLang((await headers()).get("accept-language"));
}

/** Titre et description des pages de compte, dans la langue affichée. */
export async function accountMetadata(): Promise<Metadata> {
  return (await getLang()) === "en"
    ? { title: "MyChainScore — Account", description: "Sign in to access your MyChainScore crypto dashboard." }
    : { title: "MyChainScore — Accès", description: "Connectez-vous pour accéder à votre tableau de bord crypto MyChainScore." };
}
