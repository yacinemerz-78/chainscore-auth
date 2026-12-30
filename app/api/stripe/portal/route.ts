/**
 * POST /api/stripe/portal
 * Crée une Stripe Billing Portal Session pour permettre à l'utilisateur
 * de gérer ou annuler son abonnement.
 *
 * Retourne : { url: string } — URL de redirection vers le portail Stripe
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/lang";
import { PUBLISHER } from "@/lib/legal";
import { portalUrl } from "@/lib/stripe-admin";
import { visitedUrl } from "@/lib/site-url";

export async function POST() {
  // ── 1. Vérifier l'authentification ────────────────────────────────────────
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  // ── 2. Récupérer le Stripe Customer ID ────────────────────────────────────
  const { data: subscription, error: subError } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (subError || !subscription?.stripe_customer_id) {
    return NextResponse.json(
      { error: "Aucun abonnement Stripe trouvé pour ce compte" },
      { status: 404 }
    );
  }

  // ── 3. Créer la Billing Portal Session ───────────────────────────────────
  // Une erreur Stripe (portail non configuré, client inconnu…) ne doit jamais remonter en page d'erreur brute.
  try {
    return NextResponse.json({ url: await portalUrl(subscription.stripe_customer_id, await getLang(), await visitedUrl()) });
  } catch (err) {
    console.error("[stripe/portal] création de la session échouée :", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: `La gestion de l'abonnement est momentanément indisponible. Réessaie plus tard ou écris à ${PUBLISHER.email}.` },
      { status: 502 }
    );
  }
}
