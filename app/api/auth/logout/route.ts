/**
 * GET /api/auth/logout — « Se déconnecter » (application et page Mon compte).
 *
 * Ferme la session de CET appareil seulement, puis revient à l'application avec #session=out : elle efface alors
 * sa propre session et sa copie du portefeuille. Même si Supabase ne répond pas, les cookies d'ici sont effacés.
 * Seule une vraie navigation déconnecte : une image ou un préchargement vers cette adresse est ignoré.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

const MAIN_APP_URL = (process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://chainscore-app.vercel.app").replace(/\/+$/, "");

export async function GET(request: NextRequest) {
  const dest = request.headers.get("sec-fetch-dest");
  if ((dest && dest !== "document") || /prefetch/.test(request.headers.get("sec-purpose") ?? request.headers.get("purpose") ?? "")) return new NextResponse(null, { status: 204 });

  try {
    const { error } = await (await createClient()).auth.signOut({ scope: "local" });
    if (error) console.error("[logout] session non fermée chez Supabase :", error.status ?? "", error.code ?? error.message);
  } catch (err) {
    console.error("[logout]", err instanceof Error ? err.message : err);
  }
  const jar = await cookies();
  for (const { name } of jar.getAll()) if (/^sb-.*auth-token/.test(name)) jar.delete(name);

  const res = NextResponse.redirect(`${MAIN_APP_URL}/#session=out`);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
