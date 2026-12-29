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
import { getLang } from "@/lib/lang";
import { PRICING } from "@/lib/legal";
import { setLang } from "./actions";

const APP_ENTRY = "/api/auth/app-session?from=settings"; // ouvre l'app avec la session du compte (lien <a> : pas de préchargement)

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const lang = await getLang((await searchParams).lang);
  const en = lang === "en";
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
    iso ? new Date(iso).toLocaleDateString(en ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }) : null;
  const subLine = en
    ? (sub?.status === "trialing" ? `Free trial in progress${fmtDate(sub.trial_end) ? ` — until ${fmtDate(sub.trial_end)}` : ""}.` :
       sub?.status === "active"   ? `Subscription active (${PRICING.monthlyEn} per month).` :
       sub?.status                ? `Subscription status: ${sub.status}.` :
       "No subscription found for this account.")
    : (sub?.status === "trialing" ? `Essai gratuit en cours${fmtDate(sub.trial_end) ? ` — jusqu'au ${fmtDate(sub.trial_end)}` : ""}.` :
       sub?.status === "active"   ? `Abonnement actif (${PRICING.monthly} par mois).` :
       sub?.status                ? `Statut de l'abonnement : ${sub.status}.` :
       "Aucun abonnement trouvé pour ce compte.");

  return (
    <div className="min-h-screen bg-bg text-ink-white">
      {/* Header */}
      <header className="border-b border-line">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <a href={APP_ENTRY} className="flex items-center gap-2">
            <Logo size="sm" lang={lang} />
            <span className="font-semibold text-sm text-ink-white">MyChainScore</span>
          </a>
          <a
            href={APP_ENTRY}
            className="text-xs text-ink hover:text-ink-white transition-colors"
          >
            {en ? "← Back to the app" : "← Retour à l'app"}
          </a>
        </div>
      </header>

      {/* Contenu */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-ink-white">{en ? "Settings" : "Paramètres"}</h1>
            <p className="text-sm text-ink mt-1 break-all">{profile.email}</p>
          </div>
          {/* Langue : mémorisée dans un cookie (les deux sites n'ont pas de stockage commun) */}
          <div role="group" aria-label={en ? "Language" : "Langue"} data-testid="lang-toggle"
               className="flex shrink-0 overflow-hidden rounded-lg border border-line">
            {(["fr", "en"] as const).map((l) => (
              <form key={l} action={setLang.bind(null, l)}>
                <button type="submit" aria-pressed={lang === l}
                        className={"px-2.5 py-1.5 text-[11px] font-semibold uppercase transition " + (lang === l ? "bg-gold/15 text-gold" : "text-ink hover:text-ink-white")}>
                  {l}
                </button>
              </form>
            ))}
          </div>
        </div>

        {/* Alertes e-mail : réglées dans l'application */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "E-mail alerts" : "Alertes par e-mail"}</h3>
          <p className="text-sm text-ink leading-relaxed">
            {en
              ? "Your daily crypto summary and your alerts (price thresholds, score, market weather) are sent by e-mail to your account address, or to another address of your choice. The settings are in the app, Portfolio tab, “My alerts” button."
              : "Votre bilan crypto quotidien et vos alertes (seuils de prix, score, météo du marché) arrivent par e-mail à l'adresse de votre compte, ou à une autre adresse de votre choix. Les réglages se trouvent dans l'application, onglet Portfolio, bouton « Mes alertes »."}
          </p>
          <a
            href={APP_ENTRY}
            className="inline-flex items-center rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-bg transition hover:opacity-90"
          >
            {en ? "Set up my alerts" : "Régler mes alertes"}
          </a>
        </div>

        {/* Abonnement : résiliation en un clic via le portail Stripe */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3" data-testid="abonnement">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "Subscription" : "Abonnement"}</h3>
          <p className="text-sm text-ink leading-relaxed">{subLine}</p>
          {sub ? (
            <>
              <ManageSubscription lang={lang} />
              <p className="text-xs text-ink leading-relaxed">
                {en
                  ? "You will be redirected to Stripe's secure billing portal, where you can cancel, update your card and download your invoices."
                  : "Vous serez redirigé vers le portail de facturation sécurisé de Stripe, où vous pouvez résilier, mettre à jour votre carte et télécharger vos factures."}
              </p>
            </>
          ) : (
            <p className="text-xs text-ink leading-relaxed">
              {en ? "A question about your subscription? Write to us at" : "Une question sur votre abonnement ? Écrivez-nous à"}{" "}
              <a href="mailto:yacinemerz@gmail.com" className="text-gold hover:underline">yacinemerz@gmail.com</a>.
            </p>
          )}
        </div>

        {/* Info compte */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "My account" : "Mon compte"}</h3>
          <div className="text-sm text-ink space-y-1">
            <p>{en ? "Email: " : "Email : "}<span className="text-ink-white">{profile.email}</span></p>
            {profile.full_name && (
              <p>{en ? "Name: " : "Nom : "}<span className="text-ink-white">{profile.full_name}</span></p>
            )}
          </div>
        </div>

        <LegalLinks className="pt-2" lang={lang} />
      </main>
    </div>
  );
}
