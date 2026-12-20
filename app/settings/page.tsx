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
