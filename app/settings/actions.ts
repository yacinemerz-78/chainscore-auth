"use server";
/** Mémorise la langue choisie (cookie sans donnée personnelle, 1 an) puis revient sur /settings sans paramètre. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LANG_COOKIE } from "@/lib/lang";

export async function setLang(lang: string) {
  if (lang !== "fr" && lang !== "en") return;
  const store = await cookies();
  store.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  redirect("/settings");
}
