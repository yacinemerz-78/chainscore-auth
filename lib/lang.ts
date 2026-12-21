/**
 * Langue de l'interface côté « compte » (pages /settings).
 * Les deux sites ayant des origines différentes (chainscore-app / chainscore-auth), le stockage de l'app n'est pas partagé :
 * la langue se choisit donc ici (bouton FR / EN → cookie `cs_lang`), ou se transmet par le paramètre ?lang=en|fr
 * (prioritaire, pour un lien depuis l'application). Par défaut : français.
 */
import { cookies } from "next/headers";

export type Lang = "fr" | "en";
export const LANG_COOKIE = "cs_lang";

const clean = (v: unknown): Lang | null => (v === "fr" || v === "en" ? v : null);

export async function getLang(searchParamLang?: string | string[]): Promise<Lang> {
  const fromParam = clean(Array.isArray(searchParamLang) ? searchParamLang[0] : searchParamLang);
  if (fromParam) return fromParam;
  const store = await cookies();
  return clean(store.get(LANG_COOKIE)?.value) ?? "fr";
}
