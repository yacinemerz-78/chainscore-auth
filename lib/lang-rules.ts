/** Règles de langue, sans dépendance (utilisées aussi par le middleware). */
export type Lang = "fr" | "en";
export const LANG_COOKIE = "cs_lang";
export const LANG_COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;

export const cleanLang = (v: unknown): Lang | null => (v === "fr" || v === "en" ? v : null);

/** Langue préférée du téléphone (en-tête Accept-Language). On lit la langue, pas le pays : « de-FR » est de l'allemand. */
export function phoneLang(acceptLanguage: string | null | undefined): Lang {
  const first = (acceptLanguage ?? "").split(",")[0].split(";")[0].trim().toLowerCase();
  if (!first || first === "*") return "fr";
  return first.split("-")[0] === "fr" ? "fr" : "en";
}
