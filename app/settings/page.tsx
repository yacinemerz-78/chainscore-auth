/**
 * /settings — Page « Mon compte », ouverte depuis l'application.
 * Abonnement et résiliation, alertes, informations du compte, déconnexion.
 */
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import LegalLinks from "@/components/legal/LegalLinks";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import ManageSubscription from "@/components/settings/ManageSubscription";
import { getLang } from "@/lib/lang";
import { PRICING, PUBLISHER } from "@/lib/legal";
import { hasAccess, isAdminAccount, readSubscription } from "@/lib/access";
import { cancellationDate } from "@/lib/stripe-admin";

const APP_ENTRY = "/api/auth/app-session?from=settings"; // ouvre l'app avec la session du compte (lien <a> : pas de préchargement)

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const lang = await getLang((await searchParams).lang);
  const en = lang === "en";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?to=compte");

  // Chargement du profil
  const service = await createServiceClient();
  const { data: profile } = await service
    .from("profiles")
    .select("email, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const { sub } = await readSubscription(user.id);
  const admin = await isAdminAccount(user);
  const access = hasAccess(sub);
  const subscribed = !!sub?.stripe_subscription_id && sub.status !== "canceled" && sub.status !== "incomplete_expired"; // géré par Stripe
  const price = en ? `${PRICING.monthlyEn} per month` : `${PRICING.monthly} par mois`;
  const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(en ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
  const end = sub?.trial_end ? fmtDay(sub.trial_end) : null;
  const canceled = access && subscribed ? await cancellationDate(sub!.stripe_subscription_id!) : null; // lu chez Stripe : la base ne le note pas
  const t = (fr: string, english: string) => (en ? english : fr);
  const subLine =
    admin && !subscribed ? t("Compte administrateur : aucun abonnement nécessaire.", "Administrator account: no subscription needed.")
    : canceled ? t(`Résiliation enregistrée : plus aucun prélèvement. Ton accès reste ouvert jusqu'au ${fmtDay(canceled)}.`, `Cancellation confirmed: no further payment. Your access stays open until ${fmtDay(canceled)}.`)
    : sub?.status === "active" ? (subscribed ? t(`Abonnement actif (${price}).`, `Subscription active (${price}).`) : t("Accès offert : tu n'as rien à payer.", "Free access: you have nothing to pay."))
    : access && subscribed ? t(`Abonnement enregistré (${price}). Premier prélèvement le ${end}.`, `Subscription confirmed (${price}). First payment on ${end}.`)
    : access ? t(`Essai gratuit en cours${end ? ` — jusqu'au ${end}` : ""}. Aucune carte enregistrée, aucun prélèvement prévu.`, `Free trial in progress${end ? ` — until ${end}` : ""}. No card on file, no payment scheduled.`)
    : subscribed ? t("Ton dernier paiement n'a pas abouti. Mets ta carte à jour pour retrouver ton accès complet.", "Your last payment did not go through. Update your card to restore full access.")
    : sub?.status === "trialing" ? t("Ton essai gratuit est terminé. Tes positions sont conservées.", "Your free trial has ended. Your positions are kept.")
    : t("Aucun abonnement en cours.", "No current subscription.");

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
            <h1 className="text-2xl font-bold text-ink-white">{en ? "My account" : "Mon compte"}</h1>
            <p className="text-sm text-ink mt-1 break-all">{profile.email}</p>
          </div>
          <LangFlags lang={lang} className="shrink-0" />
        </div>

        {/* Abonnement : résiliation en un clic via le portail Stripe */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3" data-testid="abonnement">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "Subscription" : "Abonnement"}</h3>
          <p className="text-sm text-ink leading-relaxed">{subLine}</p>
          {!admin && !subscribed && !(sub?.status === "active") && (
            <a href="/register/checkout" className="inline-flex items-center rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-bg transition hover:opacity-90">
              {t("S'abonner", "Subscribe")} — {price}
            </a>
          )}
          {sub?.stripe_subscription_id ? (
            <>
              {subscribed && (
                <a href="/resilier" className="inline-flex items-center rounded-xl border border-gold/50 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold transition hover:bg-gold/20">
                  {canceled ? t("Ma résiliation", "My cancellation") : t("Résilier mon contrat", "Cancel my contract")}
                </a>
              )}
              <ManageSubscription lang={lang} />
              <p className="text-xs text-ink leading-relaxed">
                {en
                  ? "Your card and invoices are managed on Stripe's secure page."
                  : "Ta carte et tes factures se gèrent sur la page sécurisée de Stripe."}
              </p>
            </>
          ) : (
            <p className="text-xs text-ink leading-relaxed">
              {en ? "A question about your subscription? Write to us at" : "Une question sur ton abonnement ? Écris-nous à"}{" "}
              <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>.
            </p>
          )}
        </div>

        {/* Alertes e-mail : réglées dans l'application */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "E-mail alerts" : "Alertes par e-mail"}</h3>
          <p className="text-sm text-ink leading-relaxed">
            {en
              ? "Your daily crypto summary and your alerts (price thresholds, crypto score, portfolio health) are sent by e-mail to your account address, or to another address of your choice. The settings are in the app, Portfolio tab, “My alerts” button."
              : "Ton bilan crypto quotidien et tes alertes (seuils de prix, score d'une crypto, santé du portefeuille) arrivent par e-mail à l'adresse de ton compte, ou à une autre adresse de ton choix. Les réglages se trouvent dans l'application, onglet Portfolio, bouton « Mes alertes »."}
          </p>
          <a
            href={APP_ENTRY}
            className="inline-flex items-center rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-bg transition hover:opacity-90"
          >
            {en ? "Set up my alerts" : "Régler mes alertes"}
          </a>
        </div>

        {/* Info compte */}
        <div className="bg-panel border border-line rounded-2xl p-6 space-y-3">
          <h3 className="font-semibold text-sm text-ink-white">{en ? "My details" : "Mes informations"}</h3>
          <div className="text-sm text-ink space-y-1">
            <p>{en ? "Email: " : "Email : "}<span className="text-ink-white">{profile.email}</span></p>
            {profile.full_name && (
              <p>{en ? "Name: " : "Nom : "}<span className="text-ink-white">{profile.full_name}</span></p>
            )}
          </div>
          {/* Lien simple : pas de préchargement, l'adresse ferme la session */}
          <a href="/api/auth/logout" data-testid="deconnexion" className="inline-flex items-center rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-white transition hover:border-red-400/60 hover:text-red-400">
            {en ? "Log out" : "Se déconnecter"}
          </a>
          <p className="text-xs text-ink leading-relaxed">
            {en ? "Your portfolio copy is erased from this device. It comes back when you sign in again, as long as your trial or subscription is running." : "La copie de ton portefeuille est effacée de cet appareil. Elle revient quand tu te reconnectes, si ton essai ou ton abonnement est en cours."}
          </p>
        </div>

        <LegalLinks className="pt-2" lang={lang} />
      </main>
    </div>
  );
}
