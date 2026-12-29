"use server";
/** Mémorise la langue choisie (cookie sans donnée personnelle, 1 an) puis revient sur /settings sans paramètre. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LANG_COOKIE, LANG_COOKIE_OPTIONS } from "@/lib/lang-rules";

export async function setLang(lang: string) {
  if (lang !== "fr" && lang !== "en") return;
  const store = await cookies();
  store.set(LANG_COOKIE, lang, LANG_COOKIE_OPTIONS);
  redirect("/settings");
}
