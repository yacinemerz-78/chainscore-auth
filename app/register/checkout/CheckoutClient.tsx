"use client";
/**
 * Page Checkout — Tunnel d'abonnement Stripe
 * Redirige vers Stripe Checkout (30 jours d'essai gratuit, puis prix de lib/legal.ts)
 */
import { useState } from "react";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import Link from "next/link";
import { PRICING } from "@/lib/legal";
import type { Lang } from "@/lib/lang-rules";

const FEATURES: Record<Lang, string[]> = {
  fr: ["Scores automatiques pour vos cryptos", "Bilan crypto quotidien par e-mail", "Météo du marché simplifiée", "Accès complet à l'application", "Aucun débit pendant 30 jours"],
  en: ["Automatic scores for your cryptos", "Daily crypto summary by email", "Simplified market weather", "Full access to the app", "No charge for 30 days"],
};

export default function CheckoutClient({ lang }: { lang: Lang }) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const features = FEATURES[lang];
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  // Paramètre optionnel : ?canceled=1 quand l'utilisateur revient depuis Stripe
  const canceled =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("canceled") === "1";

  async function startCheckout() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });

      // Lire le texte brut d'abord pour éviter "Unexpected end of JSON input"
      const text = await res.text();
      let data: { url?: string; error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t("Réponse invalide du serveur. Réessayez dans quelques secondes.", "Invalid server response. Please try again in a few seconds."));
      }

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
            {t("Paiement annulé. Vous pouvez réessayer à tout moment.", "Payment cancelled. You can try again at any time.")}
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
            <div style={{ fontSize: 36, marginBottom: 8 }}>🚀</div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#e8ecf2", margin: "0 0 6px" }}>
              {t("Lancez votre essai gratuit", "Start your free trial")}
            </h1>
            <p style={{ fontSize: 13.5, color: "#8b95a8", margin: 0 }}>
              {t("30 jours offerts, sans engagement, sans paiement immédiat.", "30 days free, no commitment, no immediate payment.")}
            </p>
          </div>

          {/* Features */}
          <div style={{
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

            {/* Prix */}
            <div style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: "1px solid #2a3347",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              <span style={{ fontSize: 12.5, color: "#8b95a8" }}>{t("Après l'essai", "After the trial")}</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: "#e8ecf2" }}>
                {lang === "en" ? PRICING.monthlyEn : PRICING.monthly} <span style={{ fontSize: 12, fontWeight: 400, color: "#8b95a8" }}>{t("/ mois", "/ month")}</span>
              </span>
            </div>
          </div>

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

          {/* CTA */}
          <button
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
                {t("Commencer — 30 jours gratuits", "Start — 30 days free")}
              </>
            )}
          </button>

          {/* Réassurance */}
          <p style={{ fontSize: 11.5, color: "#6b7280", textAlign: "center", margin: "12px 0 0" }}>
            {t("Paiement sécurisé par Stripe · Résiliable à tout moment", "Secure payment by Stripe · Cancel anytime")}
          </p>
        </div>

        {/* Lien retour */}
        <p style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "#8b95a8" }}>
          <Link href="/login" style={{ color: "#f5a623", textDecoration: "none" }}>
            {t("← Revenir à la connexion", "← Back to sign in")}
          </Link>
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}
