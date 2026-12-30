/**
 * /api/account — « Mon compte » de l'application (autre adresse : jeton dans l'en-tête Authorization, jamais de cookie).
 *   GET  ?lang=fr|en                               profil, abonnement
 *   POST { action: "profile", name, pseudo }       nom et pseudo
 *   POST { action: "portal" }                      page Stripe (carte et factures)
 * Sécurité : identité vérifiée auprès de Supabase à chaque appel ; seule l'application peut lire la réponse ; jamais mise en cache.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isAdminAccount, readSubscription } from "@/lib/access";
import { portalUrl } from "@/lib/stripe-admin";
import { passwordlessProvider } from "@/lib/providers";
import { visitedUrl } from "@/lib/site-url";
import { cleanLang, type Lang } from "@/lib/lang-rules";
import { NAME_MAX, PSEUDO_MAX, cleanText, subscriptionView } from "@/lib/account";

const APP_ORIGIN = new URL(process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://mychainscore.vercel.app").origin;
const HEADERS = { "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "600", "Cache-Control": "no-store", Vary: "Origin" };
const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: HEADERS });

export function OPTIONS() { return new NextResponse(null, { status: 204, headers: HEADERS }); }

async function account(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return null;
  const { data: { user } } = await createAdminClient().auth.getUser(token);
  return user;
}

export async function GET(request: NextRequest) {
  const user = await account(request);
  if (!user) return json(401, { error: "UNAUTHENTICATED" });
  const lang: Lang = cleanLang(request.nextUrl.searchParams.get("lang")) ?? "fr";
  const email = user.email ?? "";
  const [{ data: profile, error }, { sub, failed }, admin] = await Promise.all([
    createAdminClient().from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    readSubscription(user.id), isAdminAccount(user),
  ]);
  if (error) { console.error("[account] profil illisible :", error.code, error.message); return json(503, { error: "UNAVAILABLE" }); }
  return json(200, { email, name: profile?.full_name ?? "", pseudo: cleanText(user.user_metadata?.pseudo, PSEUDO_MAX) ?? "", signInWith: passwordlessProvider(user.app_metadata), subscription: await subscriptionView(sub, failed, admin, lang) });
}

export async function POST(request: NextRequest) {
  const user = await account(request);
  if (!user) return json(401, { error: "UNAUTHENTICATED" });
  const body = await request.json().catch(() => null);

  if (body?.action === "profile") {
    const name = cleanText(body.name, NAME_MAX), pseudo = cleanText(body.pseudo, PSEUDO_MAX), service = createAdminClient();
    // Le pseudo est rangé avec le compte (Supabase Auth) : aucune colonne à ajouter en base. Les autres informations du compte (langue) sont conservées.
    const meta = await service.auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, full_name: name, pseudo } });
    const row = meta.error ? null : await service.from("profiles").update({ full_name: name }).eq("id", user.id);
    const failed = meta.error ?? row?.error;
    if (failed) { console.error("[account] profil non enregistré :", failed.message); return json(502, { error: "SAVE_FAILED" }); }
    return json(200, { name: name ?? "", pseudo: pseudo ?? "" });
  }

  if (body?.action === "portal") {
    const { sub } = await readSubscription(user.id);
    if (!sub?.stripe_customer_id) return json(404, { error: "NO_SUBSCRIPTION" });
    try { return json(200, { url: await portalUrl(sub.stripe_customer_id, cleanLang(body.lang) ?? "fr", await visitedUrl()) }); }
    catch (err) { console.error("[account] portail Stripe :", err instanceof Error ? err.message : err); return json(502, { error: "PORTAL_FAILED" }); }
  }
  return json(400, { error: "UNKNOWN_ACTION" });
}
