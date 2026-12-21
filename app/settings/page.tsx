/**
 * /settings — Page paramètres utilisateur
 *
 * Accessible à tout utilisateur connecté avec un abonnement actif.
 * Affiche les infos du compte et renvoie vers les alertes e-mail de l'application.
 */
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import LegalLinks from "@/components/legal/LegalLinks";
import Logo from "@/components/ui/Logo";
import ManageSubscription from "@/components/settings/ManageSubscription";
import Link from "next/link";

const MAIN_APP_URL = process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://chainscore-app.vercel.app";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Chargement du profil
  const service = await createServiceClient();
  const { data: profile } = await service
    .from("profiles")
    .select("email, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  // Abonnement (lecture avec la session de l'utilisateur : la policy RLS ne laisse voir que le sien)
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("status, trial_end")   // colonnes réellement présentes en production (pas de current_period_end)
    .eq("user_id", user.id)
    .maybeSingle();
  const fmtDate = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }) : null;
  const subLine =
    sub?.status === "trialing" ? `Essai gratuit en cours${fmtDate(sub.trial_end) ? ` — jusqu'au ${fmtDate(sub.trial_end)}` : ""}.` :
    sub?.status === "active"   ? "Abonnement actif (2 € par mois)." :
    sub?.status                ? `Statut de l'abonnement : ${sub.status}.` :
    "Aucun abonnement trouvé pour ce compte.";

  return (
    <div className="min-h-screen bg-bg text-ink-white">
      {/* Header */}
      <header className="border-b border-line">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href={MAIN_APP_URL} className="flex items-center gap-2">
            <Logo size="sm" />
            <span className="font-semibold text-sm text-ink-white">MyChainScore</span>
          </Link>
          <Link
            href={MAIN_APP_URL}
            className="text-xs text-ink hover:text-ink-white transition-colors"
          >
            ← Retour à l'app
          </Link>
        </div>
      </header>

      {/* Contenu */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink-white">Paramètres</h1>
          <p className="text-sm text-ink mt-1">{profile.email}</p>
        </div>

        {/* Alertes e-mail : réglées dans l'application */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">Alertes par e-mail</h3>
          <p className="text-sm text-ink leading-relaxed">
            Votre bilan crypto quotidien et vos alertes (seuils de prix, score, météo du marché)
            arrivent par e-mail à l&apos;adresse de votre compte, ou à une autre adresse de votre choix.
            Les réglages se trouvent dans l&apos;application, onglet Portfolio, bouton « Mes alertes ».
          </p>
          <Link
            href={MAIN_APP_URL}
            className="inline-flex items-center rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-bg transition hover:opacity-90"
          >
            Régler mes alertes
          </Link>
        </div>

        {/* Abonnement : résiliation en un clic via le portail Stripe */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3" data-testid="abonnement">
          <h3 className="font-semibold text-sm text-ink-white">Abonnement</h3>
          <p className="text-sm text-ink leading-relaxed">{subLine}</p>
          {sub ? (
            <>
              <ManageSubscription />
              <p className="text-xs text-ink leading-relaxed">
                Vous serez redirigé vers le portail de facturation sécurisé de Stripe, où vous pouvez résilier,
                mettre à jour votre carte et télécharger vos factures.
              </p>
            </>
          ) : (
            <p className="text-xs text-ink leading-relaxed">
              Une question sur votre abonnement ? Écrivez-nous à{" "}
              <a href="mailto:yacinemerz@gmail.com" className="text-gold hover:underline">yacinemerz@gmail.com</a>.
            </p>
          )}
        </div>

        {/* Info compte */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">Mon compte</h3>
          <div className="text-sm text-ink space-y-1">
            <p>Email : <span className="text-ink-white">{profile.email}</span></p>
            {profile.full_name && (
              <p>Nom : <span className="text-ink-white">{profile.full_name}</span></p>
            )}
          </div>
        </div>

        <LegalLinks className="pt-2" />
      </main>
    </div>
  );
}
