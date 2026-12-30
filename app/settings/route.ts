/** /settings — « Mon compte » vit dans l'application : cette adresse y mène, avec la session (retours de Stripe, de /resilier, de la connexion). */
export const dynamic = "force-dynamic";
export function GET() {
  return new Response(null, { status: 307, headers: { Location: "/api/auth/app-session?from=settings", "Cache-Control": "no-store" } });
}
