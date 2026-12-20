/**
 * GET /auth/reset?code=… — retour du lien « mot de passe oublié » reçu par e-mail.
 *
 * Échange le code contre une session temporaire (PKCE : fonctionne dans le navigateur
 * qui a demandé le lien), puis envoie la personne choisir son nouveau mot de passe.
 * Aucun paramètre de requête n'est ajouté à l'URL de retour (correspondance exacte avec la
 * liste d'URL autorisées de Supabase).
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const failed = NextResponse.redirect(`${origin}/login?error=reset_failed`);

  if (searchParams.get("error") || !code) return failed;

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("[auth/reset] échange du code échoué :", error.status ?? "", error.code ?? error.message);
    return failed;
  }
  return NextResponse.redirect(`${origin}/reset-password`);
}
