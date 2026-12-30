"use client";
/**
 * Page d'abonnement : textes selon la situation (calculée côté serveur), puis page de paiement Stripe.
 */
import { useState } from "react";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import ManageSubscription from "@/components/settings/ManageSubscription";
import { amountText, priceText, yearlySaving, type Plan } from "@/lib/plans";
import type { Lang } from "@/lib/lang-rules";

// Uniquement ce que l'abonnement ajoute : les scores et la météo restent gratuits dans l'app
const FEATURES: Record<Lang, string[]> = {
  fr: ["Ton portefeuille synchronisé sur tous tes appareils", "Ton bilan crypto chaque jour par e-mail", "Tes alertes par e-mail : prix, score et santé du portefeuille"],
  en: ["Your portfolio synced across all your devices", "Your crypto summary by email every day", "Your email alerts: price, score and portfolio health"],
};

/** trial : essai en cours, sans carte · trialEnded : essai terminé · ended : abonnement terminé · unpaid : paiement refusé · subscribed : abonné · offered : accès offert */
export type Situation = "trial" | "trialEnded" | "ended" | "unpaid" | "subscribed" | "offered";

export default function CheckoutClient({ lang, yearly, situation, chargeDate, canceled }: { lang: Lang; yearly: boolean; situation: Situation; chargeDate: string | null; canceled: boolean }) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const features = FEATURES[lang];
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const [plan, setPlan]       = useState<Plan>("monthly");
  const plans: Plan[] = yearly ? ["monthly", "yearly"] : ["monthly"];
  const canPay = situation === "trial" || situation === "trialEnded" || situation === "ended";
  const kept = t("Tes positions sont conservées.", "Your positions are kept.");
  const texts: Record<Situation, [string, string, string]> = {
    trial:      ["🚀", t("Abonne-toi sans attendre", "Subscribe now"), t(`Ton essai gratuit continue : rien n'est débité avant le ${chargeDate}.`, `Your free trial continues: nothing is charged before ${chargeDate}.`)],
    trialEnded: ["⏳", t("Ton essai gratuit est terminé", "Your free trial has ended"), t("Abonne-toi pour retrouver ton portefeuille synchronisé, tes alertes et ton bilan.", "Subscribe to get back your synced portfolio, your alerts and your summary.") + " " + kept],
    ended:      ["⏳", t("Ton abonnement est terminé", "Your subscription has ended"), t("Tu peux le reprendre à tout moment.", "You can resume it at any time.") + " " + kept],
    unpaid:     ["💳", t("Ton dernier paiement n'a pas abouti", "Your last payment did not go through"), t("Mets ta carte à jour pour retrouver ton accès complet.", "Update your card to restore full access.") + " " + kept],
    subscribed: ["✅", t("Tu es abonné", "You are subscribed"), chargeDate ? t(`Premier prélèvement le ${chargeDate}.`, `First payment on ${chargeDate}.`) : t("Ton abonnement est actif.", "Your subscription is active.")],
    offered:    ["🎁", t("Ton accès est offert", "Your access is free"), t("Tu n'as rien à payer.", "You have nothing to pay.")],
  };
  const [icon, title, intro] = texts[situation];

  async function startCheckout() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });

      // Lire le texte brut d'abord pour éviter "Unexpected end of JSON input"
      const text = await res.text();
      let data: { url?: string; error?: string; code?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t("Réponse invalide du serveur. Réessaie dans quelques secondes.", "Invalid server response. Please try again in a few seconds."));
      }

      if (data.code === "already") { window.location.assign("/settings"); return; } // abonnement déjà en cours : il se gère là
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? t("Impossible de démarrer le paiement", "Unable to start the payment"));
      }

      // Redirection vers la Checkout Session Stripe
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Erreur inconnue", "Unknown error"));
      setLoading(false);
    }
  }

  return (
    <main lang={lang} style={{
      minHeight: "100vh",
      background: "#0f1117",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "32px 16px",
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div style={{ width: "100%", maxWidth: 440 }}>
        {/* Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 32 }}>
          <Logo size="lg" lang={lang} />
        </div>

        {/* Bannière annulation (si retour depuis Stripe) */}
        {canceled && (
          <div style={{
            background: "rgba(239,68,68,.08)",
            border: "1px solid rgba(239,68,68,.2)",
            borderRadius: 12,
            padding: "12px 16px",
            marginBottom: 20,
            fontSize: 13,
            color: "#ef4444",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span>⚠️</span>
            {t("Paiement annulé. Tu peux réessayer à tout moment.", "Payment cancelled. You can try again at any time.")}
          </div>
        )}

        {/* Card principale */}
        <div style={{
          background: "#161b26",
          border: "1px solid #2a3347",
          borderRadius: 20,
          padding: "28px 28px 24px",
        }}>
          {/* En-tête */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>{icon}</div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#e8ecf2", margin: "0 0 6px" }}>
              {title}
            </h1>
            <p style={{ fontSize: 13.5, color: "#8b95a8", margin: 0 }}>
              {intro}
            </p>
          </div>

          {/* Ce que comprend l'abonnement, et son prix */}
          {canPay && <div style={{
            background: "rgba(245,166,35,.04)",
            border: "1px solid rgba(245,166,35,.15)",
            borderRadius: 14,
            padding: "16px 18px",
            marginBottom: 20,
          }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              {features.map((f) => (
                <li key={f} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13.5, color: "#a8b2c0" }}>
                  <svg width="15" height="15" viewBox="0 0 20 20" fill="#22c55e" style={{ flexShrink: 0, marginTop: 1 }}>
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  {f}
                </li>
              ))}
            </ul>

            {/* Choix de la formule */}
            {plans.length > 1 && (
              <div role="radiogroup" aria-label={t("Formule", "Plan")} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
                {plans.map((p) => (
                  <button key={p} type="button" role="radio" aria-checked={plan === p} disabled={loading} onClick={() => setPlan(p)}
                    style={{ textAlign: "left", padding: "12px 12px", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", color: "#e8ecf2",
                      background: plan === p ? "rgba(245,166,35,.12)" : "transparent", border: `1px solid ${plan === p ? "#f5a623" : "#2a3347"}` }}>
                    <span style={{ display: "block", fontSize: 12.5, color: plan === p ? "#f5a623" : "#a8b2c0", fontWeight: 600 }}>{p === "yearly" ? t("Annuel", "Yearly") : t("Mensuel", "Monthly")}</span>
                    <span style={{ display: "block", fontSize: 15, fontWeight: 700, marginTop: 2 }}>{amountText(p, lang)}</span>
                    <span style={{ display: "block", fontSize: 11.5, color: "#8b95a8", marginTop: 2 }}>{p === "yearly" ? t(`${yearlySaving(lang)} de moins sur l'année`, `${yearlySaving(lang)} less over the year`) : t("sans engagement", "no commitment")}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Prix */}
            <div style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: "1px solid #2a3347",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              <span style={{ fontSize: 12.5, color: "#8b95a8" }}>{situation === "trial" ? t(`À partir du ${chargeDate}`, `From ${chargeDate}`) : t("À partir d'aujourd'hui", "From today")}</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: "#e8ecf2" }}>
                {amountText(plan, lang)} <span style={{ fontSize: 12, fontWeight: 400, color: "#8b95a8" }}>{plan === "yearly" ? t("/ an", "/ year") : t("/ mois", "/ month")}</span>
              </span>
            </div>
          </div>}

          {/* Erreur */}
          {error && (
            <div style={{
              background: "rgba(239,68,68,.08)",
              border: "1px solid rgba(239,68,68,.2)",
              borderRadius: 10,
              padding: "10px 14px",
              marginBottom: 14,
              fontSize: 13,
              color: "#ef4444",
            }}>
              {error}
            </div>
          )}

          {situation === "unpaid" && <div style={{ display: "flex", justifyContent: "center" }}><ManageSubscription lang={lang} label={t("Mettre ma carte à jour", "Update my card")} /></div>}

          {/* CTA */}
          {canPay && <button
            onClick={startCheckout}
            disabled={loading}
            style={{
              width: "100%",
              background: loading ? "rgba(245,166,35,.5)" : "#f5a623",
              color: "#0f1117",
              fontWeight: 700,
              fontSize: 14,
              border: "none",
              borderRadius: 12,
              padding: "13px 20px",
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "inherit",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              transition: "background .15s",
            }}
          >
            {loading ? (
              <>
                <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(0,0,0,.2)", borderTopColor: "#0f1117", animation: "spin 0.7s linear infinite" }} />
                {t("Redirection vers Stripe…", "Redirecting to Stripe…")}
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                  <line x1="1" y1="10" x2="23" y2="10"/>
                </svg>
                {t("S'abonner", "Subscribe")} — {priceText(plan, lang)}
              </>
            )}
          </button>}

          {/* Réassurance */}
          {canPay && <p style={{ fontSize: 11.5, color: "#8b95a8", textAlign: "center", margin: "12px 0 0" }}>
            {plan === "yearly"
              ? t("Paiement sécurisé par Stripe · Renouvelé chaque année, avec un rappel par e-mail avant · Résiliable en ligne", "Secure payment by Stripe · Renewed every year, with an email reminder before · Cancel online")
              : t("Paiement sécurisé par Stripe · Résiliable à tout moment", "Secure payment by Stripe · Cancel anytime")}
          </p>}
        </div>

        {/* Lien retour */}
        <p style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "#8b95a8" }}>
          {/* Lien simple : pas de préchargement, l'adresse ouvre l'application avec la session */}
          <a href="/api/auth/app-session?free=1" style={{ color: "#f5a623", textDecoration: "none" }}>
            {situation === "trialEnded" || situation === "ended" || situation === "unpaid" ? t("Continuer sans abonnement →", "Continue without a subscription →") : t("Aller à l'application →", "Go to the app →")}
          </a>
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}
