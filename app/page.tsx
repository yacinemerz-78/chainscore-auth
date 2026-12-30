/**
 * Landing page publique — MyChainScore
 *
 * Toujours visible, connecté ou non. Seuls les boutons changent :
 * - Visiteur        → « Se connecter » / « Essai gratuit »
 * - Utilisateur     → « Mon espace »
 * - Administrateur  → « Admin » + « Mon espace »
 *
 * « Mon espace » passe par /api/auth/app-session, qui ouvre l'app avec la session du compte,
 * ou mène à /register/checkout si le compte n'a pas d'abonnement actif.
 */
import Link from "next/link";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import LegalLinks from "@/components/legal/LegalLinks";
import Logo from "@/components/ui/Logo";
import { PRICING, PUBLISHER } from "@/lib/legal";
import { priceText } from "@/lib/plans";
import { yearlyOffered } from "@/lib/stripe-admin";
import { SITE_URL, indexable } from "@/lib/site-url";
import type { Metadata } from "next";
import { getLang } from "@/lib/lang";
import LangFlags from "@/components/ui/LangFlags";
import { CheckCircle2, Zap, Bell, Shield, ArrowRight } from "lucide-react";
import Showreel from "@/components/landing/Showreel";

const SPACE_URL = "/api/auth/app-session"; // liens <a> et non <Link> : pas de préchargement

export async function generateMetadata(): Promise<Metadata> {
  // Visible sur Google seulement à partir du jour du domaine (SITE_INDEXABLE) ; avant, « noindex » vient de app/layout.tsx
  const open: Metadata = indexable() ? { robots: { index: true, follow: true }, alternates: { canonical: `${SITE_URL}/` } } : {};
  if ((await getLang()) !== "en") return open; // français : titre et description du site
  const description = "Crypto analysis made simple for beginners.";
  return { ...open, title: "MyChainScore", description, openGraph: { title: "MyChainScore", description, type: "website" } };
}

export default async function LandingPage() {
  const lang = await getLang();
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const price = lang === "en" ? PRICING.monthlyEn : PRICING.monthly;
  const orYearly = yearlyOffered() ? t(` ou ${priceText("yearly", "fr")}`, ` or ${priceText("yearly", "en")}`) : "";
  // ── Vérification session ────────────────────────────────────────────────
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Simple choix d'affichage : l'accès à /admin reste contrôlé par le middleware et par la page elle-même
  const connected = !!user;
  let admin = isAdminEmail(user?.email);
  if (user && !admin) {
    try {
      const serviceSupabase = await createServiceClient();
      const { data: profile } = await serviceSupabase
        .from("profiles").select("role").eq("id", user.id).maybeSingle();
      admin = profile?.role === "admin";
    } catch { /* rôle illisible : affichage utilisateur */ }
  }

  // ── Rendu public ────────────────────────────────────────────────────────
  return (
    <div lang={lang} className="min-h-screen bg-bg text-ink-white overflow-x-hidden">

      {/* Halo de fond */}
      <div
        aria-hidden
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{ background: "radial-gradient(ellipse, #f5a623 0%, transparent 70%)" }}
      />

      {/* ── Navbar ───────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between">
          {/* Petit écran : logo et boutons compacts, pour que rien ne dépasse */}
          <div className="sm:hidden"><Logo size="sm" lang={lang} /></div>
          <div className="hidden sm:block"><Logo size="md" lang={lang} /></div>
          <nav className="flex items-center gap-1 sm:gap-3 whitespace-nowrap">
            <LangFlags lang={lang} className="hidden sm:flex" />
            {connected ? (
              <>
                {admin && (
                  <Link
                    href="/admin"
                    className="text-xs sm:text-sm text-ink-light hover:text-ink-white transition-colors px-1.5 sm:px-3 py-2"
                  >
                    Admin
                  </Link>
                )}
                <a
                  href={SPACE_URL}
                  className="text-xs sm:text-sm font-semibold bg-gold hover:bg-amber-400 text-bg rounded-xl px-2.5 sm:px-4 py-2 transition-all duration-200 active:scale-[0.98]"
                >
                  {t("Mon espace", "My account")}
                </a>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="max-[339px]:hidden text-xs sm:text-sm text-ink-light hover:text-ink-white transition-colors px-1.5 sm:px-3 py-2"
                >
                  {t("Se connecter", "Sign in")}
                </Link>
                <Link
                  href="/register"
                  className="text-xs sm:text-sm font-semibold bg-gold hover:bg-amber-400 text-bg rounded-xl px-2.5 sm:px-4 py-2 transition-all duration-200 active:scale-[0.98]"
                >
                  {t("Essai gratuit", "Free trial")}
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="pt-16">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-20 text-center">

          {/* Petit écran : l'en-tête est plein, les drapeaux sont juste au-dessus de l'accroche */}
          <LangFlags lang={lang} className="sm:hidden justify-center -mt-16 mb-7" />

          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/20 rounded-full px-4 py-1.5 text-xs font-medium text-gold mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            {t("30 jours d'essai gratuit — sans carte bancaire", "30-day free trial — no credit card")}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-white leading-tight tracking-tight max-w-4xl mx-auto">
            {t("Pilote ton portefeuille crypto", "Manage your crypto portfolio")}{" "}
            <span className="text-gold">{t("sans bruit,", "without the noise")}</span>{" "}
            {t("ni complexité.", "or the complexity.")}
          </h1>

          <p className="mt-6 text-lg text-ink leading-relaxed max-w-2xl mx-auto">
            {t("Suis tes positions, analyse tes performances en un coup d'œil et reçois chaque matin ton bilan", "Track your positions, see your performance at a glance and receive your summary every morning")}{" "}
            <span className="text-ink-light font-medium">{t("par e-mail", "by email")}</span>.
          </p>

          {/* CTA */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {connected ? (
              <a
                href={SPACE_URL}
                className="inline-flex items-center gap-2 bg-gold hover:bg-amber-400 text-bg font-semibold rounded-xl px-8 py-4 text-base transition-all duration-200 active:scale-[0.98] shadow-lg shadow-gold/20"
              >
                {t("Mon espace", "My account")}
                <ArrowRight className="w-4 h-4" />
              </a>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-gold hover:bg-amber-400 text-bg font-semibold rounded-xl px-8 py-4 text-base transition-all duration-200 active:scale-[0.98] shadow-lg shadow-gold/20"
              >
                {t("Démarrer mon essai gratuit", "Start my free trial")}
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {!connected && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 bg-panel-2 hover:bg-line border border-line text-ink-white font-medium rounded-xl px-8 py-4 text-base transition-all duration-200"
              >
                {t("J'ai déjà un compte", "I already have an account")}
              </Link>
            )}
          </div>

          {/* Badge réassurance */}
          <p className="mt-5 text-sm text-ink flex items-center justify-center gap-2 flex-wrap">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-up" />
              {t("Configuration en 2 minutes", "Set up in 2 minutes")}
            </span>
            <span className="text-line">•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-up" />
              {t("Alertes e-mail incluses", "Email alerts included")}
            </span>
            <span className="text-line">•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-up" />
              {price} {t(`/ mois${orYearly} après l'essai`, `/ month${orYearly} after the trial`)}
            </span>
          </p>
        </section>

        {/* ── Showreel interactif ──────────────────────────────────────── */}
        <Showreel key={lang} lang={lang} />

        {/* ── Fonctionnalités ───────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-ink-white">
              {t("L'essentiel, sans le superflu", "The essentials, nothing more")}
            </h2>
            <p className="mt-3 text-ink max-w-xl mx-auto">
              {t("MyChainScore est conçu pour les investisseurs qui veulent rester informés sans passer des heures devant des graphiques.", "MyChainScore is designed for investors who want to stay informed without spending hours in front of charts.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Carte 1 */}
            <div className="bg-panel border border-line rounded-2xl p-6 hover:border-gold/30 transition-colors duration-300">
              <div className="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center mb-5">
                <Zap className="w-5 h-5 text-gold" />
              </div>
              <h3 className="text-lg font-semibold text-ink-white mb-3">
                {t("Vue d'ensemble claire", "A clear overview")}
              </h3>
              <p className="text-ink text-sm leading-relaxed">
                {t("Centralise tes jetons, prix d'achat et quantités sur une interface épurée, sans graphiques illisibles.", "Bring together your tokens, purchase prices and quantities in a clean interface, with no unreadable charts.")}
              </p>
            </div>

            {/* Carte 2 */}
            <div className="bg-panel border border-line rounded-2xl p-6 hover:border-gold/30 transition-colors duration-300">
              <div className="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center mb-5">
                <Bell className="w-5 h-5 text-gold" />
              </div>
              <h3 className="text-lg font-semibold text-ink-white mb-3">
                {t("Bilan quotidien par e-mail", "Daily summary by email")}
              </h3>
              <p className="text-ink text-sm leading-relaxed">
                {t("Reçois chaque matin à heure fixe un résumé précis de tes positions directement dans ta boîte e-mail.", "Every morning at a set time, receive a precise summary of your positions straight to your inbox.")}
              </p>
            </div>

            {/* Carte 3 */}
            <div className="bg-panel border border-line rounded-2xl p-6 hover:border-gold/30 transition-colors duration-300">
              <div className="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center mb-5">
                <Shield className="w-5 h-5 text-gold" />
              </div>
              <h3 className="text-lg font-semibold text-ink-white mb-3">
                {t("Zéro distraction", "Zero distractions")}
              </h3>
              <p className="text-ink text-sm leading-relaxed">
                {t("Pas de trading complexe ni de publicités. Un outil conçu pour les investisseurs qui veulent garder le contrôle.", "No complex trading, no ads. A tool designed for investors who want to stay in control.")}
              </p>
            </div>
          </div>
        </section>

        {/* ── Comment ça marche ─────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t border-line">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-ink-white">
              {t("Prêt en 3 étapes", "Ready in 3 steps")}
            </h2>
            <p className="mt-3 text-ink">
              {t("De zéro à ton premier rapport par e-mail en moins de 5 minutes.", "From zero to your first email report in under 5 minutes.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Ligne de connexion (desktop) */}
            <div className="hidden md:block absolute top-8 left-1/4 right-1/4 h-px bg-line" />

            {[
              {
                step: "01",
                title: t("Crée ton compte", "Create your account"),
                desc: t("Inscription en quelques secondes, sans carte bancaire. 30 jours d'essai offerts.", "Sign up in seconds, no credit card needed. 30-day free trial."),
              },
              {
                step: "02",
                title: t("Ajoute tes positions", "Add your positions"),
                desc: t("Renseigne tes cryptos, quantités et prix d'achat. Interface simple et rapide.", "Enter your cryptos, quantities and purchase prices. Quick and simple."),
              },
              {
                step: "03",
                title: t("Active tes alertes e-mail", "Turn on your email alerts"),
                desc: t("Choisis tes alertes et laisse MyChainScore travailler pour toi chaque matin.", "Choose your alerts and let MyChainScore work for you every morning."),
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center mb-5 relative z-10">
                  <span className="text-gold font-bold text-lg">{step}</span>
                </div>
                <h3 className="text-base font-semibold text-ink-white mb-2">{title}</h3>
                <p className="text-ink text-sm leading-relaxed max-w-xs">{desc}</p>
              </div>
            ))}
          </div>

          {/* CTA final */}
          <div className="text-center mt-14">
            {connected ? (
              <a
                href={SPACE_URL}
                className="inline-flex items-center gap-2 bg-gold hover:bg-amber-400 text-bg font-semibold rounded-xl px-8 py-4 text-base transition-all duration-200 active:scale-[0.98] shadow-lg shadow-gold/20"
              >
                {t("Mon espace", "My account")}
                <ArrowRight className="w-4 h-4" />
              </a>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-gold hover:bg-amber-400 text-bg font-semibold rounded-xl px-8 py-4 text-base transition-all duration-200 active:scale-[0.98] shadow-lg shadow-gold/20"
              >
                {t("Commencer gratuitement", "Get started for free")}
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <p className="mt-3 text-xs text-ink">
              {t("Après 30 jours :", "After 30 days:")} {price} {t(`/ mois${orYearly} — résiliable à tout moment.`, `/ month${orYearly} — cancel anytime.`)}
            </p>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────── */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-20 border-t border-line">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-ink-white">
              {t("Questions fréquentes", "Frequently asked questions")}
            </h2>
            <p className="mt-3 text-ink">
              {t("Tout ce que tu veux savoir avant de commencer.", "Everything you want to know before you start.")}
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                q: t("Dois-je connecter mon exchange ou mon wallet ?", "Do I need to connect my exchange or wallet?"),
                a: t("Non, jamais. Tu saisis uniquement tes cryptos, quantités et prix d'achat manuellement. MyChainScore ne touche pas à tes fonds et n'a aucun accès à tes comptes.", "No, never. You only enter your cryptos, quantities and purchase prices by hand. MyChainScore never touches your funds and has no access to your accounts."),
              },
              {
                q: t("Quelles cryptomonnaies sont supportées ?", "Which cryptocurrencies are supported?"),
                a: t("Les principales cryptos du marché sont prises en charge : Bitcoin (BTC), Ethereum (ETH), Solana (SOL), et bien d'autres. La liste s'élargit régulièrement.", "The main cryptos on the market are supported: Bitcoin (BTC), Ethereum (ETH), Solana (SOL) and many more. The list grows regularly."),
              },
              {
                q: t("Comment fonctionne le score de santé ?", "How does the health score work?"),
                a: t("Le score (de 0 à 100) est la moyenne des notes de tes cryptos, selon leur poids dans ton portefeuille. Chaque note tient compte de l'économie du jeton, de sa place sur le marché et de la tendance récente. Pas de jargon technique — juste un indicateur clair pour savoir si ton portefeuille est en bonne forme.", "The score (from 0 to 100) is the average of your cryptos' ratings, weighted by their share of your portfolio. Each rating takes into account the token's economics, its place in the market and its recent trend. No technical jargon — just a clear indicator of whether your portfolio is in good shape."),
              },
              {
                q: t("Le bilan par e-mail est-il vraiment automatique ?", "Is the email summary really automatic?"),
                a: t("Oui. Chaque matin à 8h00, nous t'envoyons par e-mail un résumé de tes positions sans aucune action de ta part. Tu as ton rapport avant même d'ouvrir ton ordinateur.", "Yes. Every morning at 8:00 (Paris time), we email you a summary of your positions, with nothing for you to do. You have your report before you even open your computer."),
              },
              {
                q: t("Est-ce que mes données sont en sécurité ?", "Is my data safe?"),
                a: t("Tes données sont hébergées en Europe et chiffrées. Comme nous n'avons accès à aucun exchange ni wallet, ton argent reste inaccessible depuis notre plateforme, quoi qu'il arrive.", "Your data is hosted in Europe and encrypted. Because we have no access to any exchange or wallet, your money cannot be reached from our platform, whatever happens."),
              },
              {
                q: t("Combien ça coûte après l'essai gratuit ?", "How much does it cost after the free trial?"),
                a: `${price}${t(` par mois seulement, sans engagement${orYearly}. L'essai dure 30 jours et ne nécessite aucune carte bancaire. Tu décides en connaissance de cause.`, ` per month, with no commitment${orYearly}. The trial lasts 30 days and requires no credit card. You decide once you have tried it.`)}`,
              },
              {
                q: t("Je suis débutant en crypto — c'est fait pour moi ?", "I'm new to crypto — is it for me?"),
                a: t("C'est exactement pour toi. MyChainScore est conçu pour les investisseurs qui veulent suivre leur portefeuille sans passer des heures sur des graphiques complexes. Pas de trading, pas de levier, pas de jargon.", "It's made exactly for you. MyChainScore is designed for investors who want to follow their portfolio without spending hours on complex charts. No trading, no leverage, no jargon."),
              },
            ].map(({ q, a }, i) => (
              <details
                key={i}
                className="group bg-panel border border-line rounded-2xl overflow-hidden"
              >
                <summary className="flex items-center justify-between gap-4 px-6 py-5 cursor-pointer list-none select-none hover:bg-panel-2 transition-colors duration-200">
                  <span className="font-semibold text-sm text-ink-white">{q}</span>
                  <span className="flex-shrink-0 w-5 h-5 rounded-full border border-line flex items-center justify-center text-ink group-open:rotate-45 transition-transform duration-300 text-xs">
                    +
                  </span>
                </summary>
                <div className="px-6 pb-5 pt-1">
                  <p className="text-sm text-ink leading-relaxed">{a}</p>
                </div>
              </details>
            ))}
          </div>

          <div className="text-center mt-10">
            <p className="text-sm text-ink">
              {t("Une autre question ?", "Any other question?")}{" "}
              <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">
                {t("Contacte-nous", "Contact us")}
              </a>
            </p>
            <p className="text-xs text-ink mt-1 select-all">{PUBLISHER.email}</p>
          </div>
        </section>

      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-line mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" lang={lang} />
          <p className="text-xs text-ink">
            {t("© 2026 MyChainScore — Tous droits réservés", "© 2026 MyChainScore — All rights reserved")}
          </p>
          {connected ? (
            <a href={SPACE_URL} className="text-xs text-ink hover:text-gold transition-colors">
              {t("Mon espace", "My account")}
            </a>
          ) : (
            <Link href="/login" className="text-xs text-ink hover:text-gold transition-colors">
              {t("Se connecter", "Sign in")}
            </Link>
          )}
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <LegalLinks lang={lang} />
        </div>
      </footer>

    </div>
  );
}
