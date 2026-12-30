"use client";
/**
 * Showreel — section interactive "Comment ça marche en action"
 * 3 étapes animées : formulaire actif → dashboard → e-mail
 * Client Component (état + animations CSS)
 */
import { useState, useEffect, useRef } from "react";
import type { Lang } from "@/lib/lang-rules";

type T = (fr: string, en: string) => string;
const translator = (lang: Lang): T => (fr, en) => (lang === "en" ? en : fr);

// Durée d'affichage de chaque étape : 9 s, soit 27 s pour le tour complet
const STEP_MS = 9000;
const STEP_COUNT = 3;

const steps = (t: T) => [
  {
    id: 1,
    label: t("Ajoute tes actifs", "Add your assets"),
    sublabel: t("2 clics, zéro clé API", "2 clicks, no API key"),
  },
  {
    id: 2,
    label: t("Ton score en direct", "Your live score"),
    sublabel: t("Zéro graphique agressif", "No aggressive charts"),
  },
  {
    id: 3,
    label: t("Bilan par e-mail", "Summary by email"),
    sublabel: t("Chaque matin à 8h00", "Every morning at 8:00 (Paris time)"),
  },
];

/* ── Étape 1 : simulateur d'ajout d'actif ──────────────────────────────── */
function Step1({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const coins = [
    { id: "BTC", name: "Bitcoin",  color: "#f7931a", letter: "₿" },
    { id: "ETH", name: "Ethereum", color: "#627eea", letter: "Ξ" },
    { id: "SOL", name: "Solana",   color: "#9945ff", letter: "◎" },
  ];
  const [selected, setSelected] = useState("BTC");
  const [amount,   setAmount]   = useState("0.5");
  const [price,    setPrice]    = useState(t("62 400", "62,400"));
  const [added,    setAdded]    = useState(false);

  const coin = coins.find((c) => c.id === selected)!;
  const val = (parseFloat(amount || "0") * parseFloat(price.replace(lang === "en" ? /[\s,]/g : /\s/g, ""))).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 0 });

  function handleAdd() {
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      {/* Carte formulaire */}
      <div className="bg-panel-2 border border-line rounded-2xl p-5 space-y-4">

        {/* Sélecteur crypto */}
        <div>
          <p className="text-xs text-ink mb-2 uppercase tracking-wider font-medium">{t("Choisis ta crypto", "Choose your crypto")}</p>
          <div className="flex gap-2">
            {coins.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelected(c.id);
                  setPrice(c.id === "BTC" ? t("62 400", "62,400") : c.id === "ETH" ? t("3 280", "3,280") : "142");
                }}
                className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                  selected === c.id
                    ? "border-gold/60 bg-gold/10 text-ink-white"
                    : "border-line bg-panel text-ink hover:border-line/60"
                }`}
              >
                <span className="text-lg" style={{ color: selected === c.id ? c.color : "#8b95a8" }}>
                  {c.letter}
                </span>
                {c.id}
              </button>
            ))}
          </div>
        </div>

        {/* Quantité */}
        <div>
          <p className="text-xs text-ink mb-2 uppercase tracking-wider font-medium">{t("Quantité achetée", "Quantity purchased")}</p>
          <div className="relative">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-panel border border-line rounded-xl px-4 py-3 text-ink-white text-sm focus:outline-none focus:border-gold/50 transition-colors"
              min="0"
              step="0.01"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ink font-semibold">
              {selected}
            </span>
          </div>
        </div>

        {/* Prix d'achat */}
        <div>
          <p className="text-xs text-ink mb-2 uppercase tracking-wider font-medium">{t("Prix d'achat unitaire (€)", "Purchase price per unit (€)")}</p>
          <div className="relative">
            <input
              type="text"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-panel border border-line rounded-xl px-4 py-3 text-ink-white text-sm focus:outline-none focus:border-gold/50 transition-colors"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ink">€</span>
          </div>
        </div>

        {/* Valeur calculée */}
        <div className="bg-panel rounded-xl px-4 py-3 flex justify-between items-center">
          <span className="text-xs text-ink">{t("Valeur investie", "Amount invested")}</span>
          <span className="text-sm font-bold text-ink-white">{lang === "en" ? `€${val}` : `${val} €`}</span>
        </div>

        {/* Bouton ajouter */}
        <button
          onClick={handleAdd}
          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
            added
              ? "bg-up/20 border border-up/40 text-up"
              : "bg-gold hover:bg-amber-400 text-bg"
          }`}
        >
          {added ? t("✓ Ajouté à ton portefeuille !", "✓ Added to your portfolio!") : `${t("Ajouter", "Add")} ${coin.id}`}
        </button>

        <p className="text-center text-xs text-ink">
          {t("Aucun compte exchange requis · Aucune clé API", "No exchange account needed · No API key")}
        </p>
      </div>
    </div>
  );
}

/* ── Étape 2 : dashboard simplifié ─────────────────────────────────────── */
function Step2({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [score, setScore] = useState(0);
  const target = 77;

  useEffect(() => {
    let frame: ReturnType<typeof setTimeout>;
    const step = () => {
      setScore((s) => {
        if (s >= target) return target;
        frame = setTimeout(step, 20);
        return s + 1;
      });
    };
    const timer = setTimeout(step, 400);
    return () => { clearTimeout(timer); clearTimeout(frame); };
  }, []);

  const positions = [
    { coin: "₿ Bitcoin",  qty: "0.5",  val: t("31 200 €", "€31,200"), pnl: t("+4 800 €", "+€4,800"), pct: "+18.2%", up: true  },
    { coin: "Ξ Ethereum", qty: "2.0",  val: t("6 560 €", "€6,560"),  pnl: t("-320 €", "-€320"),   pct: "-4.7%",  up: false },
    { coin: "◎ Solana",   qty: "12.0", val: t("1 704 €", "€1,704"),  pnl: t("+244 €", "+€244"),   pct: "+16.7%", up: true  },
  ];

  const scoreColor =
    score >= 70 ? "#22c55e" :
    score >= 45 ? "#f5a623" : "#ef4444";

  return (
    <div className="w-full max-w-sm mx-auto space-y-3">

      {/* Score global */}
      <div className="bg-panel-2 border border-line rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-ink uppercase tracking-wider font-medium mb-1">{t("Score de santé global", "Overall health score")}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black" style={{ color: scoreColor }}>{score}</span>
              <span className="text-lg font-bold text-ink">/100</span>
            </div>
          </div>
          <div
            className="w-16 h-16 rounded-full border-4 flex items-center justify-center text-xs font-bold"
            style={{ borderColor: scoreColor, color: scoreColor }}
          >
            {score >= 70 ? t("Bon", "Good") : score >= 45 ? t("Moyen", "Fair") : t("Risqué", "Risky")}
          </div>
        </div>
        {/* Barre de progression */}
        <div className="h-2 bg-panel rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{ width: `${score}%`, background: scoreColor }}
          />
        </div>
        <div className="flex justify-between text-xs text-ink mt-1.5">
          <span>{t("P&L net total", "Total net P&L")}</span>
          <span className="text-up font-semibold">{t("+4 724 €", "+€4,724")}</span>
        </div>
      </div>

      {/* Tableau positions */}
      <div className="bg-panel-2 border border-line rounded-2xl overflow-hidden">
        {positions.map((p, i) => (
          <div
            key={p.coin}
            className={`flex items-center justify-between px-4 py-3 ${
              i < positions.length - 1 ? "border-b border-line" : ""
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-ink-white">{p.coin}</p>
              <p className="text-xs text-ink">{p.qty} · {p.val}</p>
            </div>
            <div className="text-right">
              <p className={`text-sm font-bold ${p.up ? "text-up" : "text-down"}`}>{p.pnl}</p>
              <p className={`text-xs ${p.up ? "text-up" : "text-down"}`}>{p.pct}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-ink">{t("Mise à jour automatique · Prix en temps réel", "Automatic updates · Real-time prices")}</p>
    </div>
  );
}

/* ── Étape 3 : mockup e-mail ───────────────────────────────────── */
function Step3({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const lines = [
    { delay: 0,    text: t("🌅 Bonjour ! Voici ton briefing crypto du matin.", "🌅 Good morning! Here is your morning crypto briefing.") },
    { delay: 700, text: t("📊 Score de santé : 77/100 — Portefeuille en bonne forme.", "📊 Health score: 77/100 — Portfolio in good shape.") },
    { delay: 1400, text: t("💰 Valeur totale : 39 464 € (+4 724 € depuis l'achat)", "💰 Total value: €39,464 (+€4,724 since purchase)") },
    { delay: 2100, text: t("₿ Bitcoin : +18.2%  ·  Ξ Ethereum : -4.7%  ·  ◎ Solana : +16.7%", "₿ Bitcoin: +18.2%  ·  Ξ Ethereum: -4.7%  ·  ◎ Solana: +16.7%") },
    { delay: 2800, text: t("✅ Rien d'urgent aujourd'hui. Bonne journée !", "✅ Nothing urgent today. Have a good day!") },
  ];

  const [visible, setVisible] = useState<number[]>([]);

  useEffect(() => {
    const timers = lines.map((l, i) =>
      setTimeout(() => setVisible((v) => [...v, i]), l.delay + 400)
    );
    return () => timers.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-sm mx-auto">
      {/* Faux téléphone */}
      <div className="bg-panel-2 border border-line rounded-2xl overflow-hidden">

        {/* En-tête e-mail */}
        <div className="bg-[#1e2535] px-4 py-3 flex items-center gap-3 border-b border-line">
          <div className="w-9 h-9 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center text-sm">
            ✉️
          </div>
          <div>
            <p className="text-sm font-semibold text-ink-white">MyChainScore</p>
            <p className="text-xs text-gold">{t("Ton bilan crypto du jour", "Your daily crypto summary")}</p>
          </div>
          <div className="ml-auto text-xs text-ink">08:00</div>
        </div>

        {/* Messages */}
        <div className="p-4 space-y-2 min-h-[200px] bg-[#0d1117]">
          {lines.map((l, i) => (
            <div
              key={i}
              className="transition-all duration-700"
              style={{
                opacity:   visible.includes(i) ? 1 : 0,
                transform: visible.includes(i) ? "translateY(0)" : "translateY(8px)",
              }}
            >
              <div className="inline-block bg-[#1e2535] rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[90%]">
                <p className="text-sm text-ink-white leading-relaxed">{l.text}</p>
              </div>
            </div>
          ))}

          {/* Indicateur de frappe */}
          {visible.length < lines.length && (
            <div className="flex gap-1 px-4 py-2">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-ink animate-bounce"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-line flex items-center gap-2 bg-[#161b26]">
          <div className="flex-1 bg-panel rounded-full px-4 py-2 text-xs text-ink">
            {t("Reçu chaque matin dans ta boîte e-mail", "In your inbox every morning")}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-ink mt-3">
        {t("Reçu chaque matin à 8h00 · Aucune action requise de ta part", "Every morning at 8:00 (Paris time) · Nothing for you to do")}
      </p>
    </div>
  );
}

/* ── Composant principal ────────────────────────────────────────────────── */
export default function Showreel({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [active, setActive] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function goTo(index: number) {
    setActive(index);
    setAnimKey((k) => k + 1);
    // Réinitialise l'auto-play
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setActive((a) => {
        const next = (a + 1) % STEP_COUNT;
        setAnimKey((k) => k + 1);
        return next;
      });
    }, STEP_MS);
  }

  // Auto-play au montage
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setActive((a) => {
        const next = (a + 1) % STEP_COUNT;
        setAnimKey((k) => k + 1);
        return next;
      });
    }, STEP_MS);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t border-line">

      {/* En-tête */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/20 rounded-full px-4 py-1.5 text-xs font-medium text-gold mb-5">
          {t("Démo interactive · Exemple fictif", "Interactive demo · Fictional example")}
        </div>
        <h2 className="text-3xl font-bold text-ink-white text-balance">
          {t("Comprendre ses cryptos en 3 étapes,", "Understand your cryptos in 3 steps,")}{" "}
          <span className="text-gold">{t("sans jamais connecter ses comptes.", "without ever connecting your accounts.")}</span>
        </h2>
        <p className="mt-3 text-ink max-w-lg mx-auto">
          {t("Vois exactement ce que tu feras — de l'ajout de tes actifs à ton bilan du matin par e-mail.", "See exactly what you will do — from adding your assets to receiving your morning summary by email.")}
        </p>
      </div>

      {/* Layout : onglets gauche + visuel droit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">

        {/* Onglets de navigation */}
        <div className="space-y-3">
          {steps(t).map((step, i) => (
            <button
              key={step.id}
              onClick={() => goTo(i)}
              className={`w-full text-left rounded-2xl border p-5 transition-all duration-300 group ${
                active === i
                  ? "bg-panel-2 border-gold/40 shadow-lg shadow-gold/5"
                  : "bg-panel border-line hover:border-line/60"
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Numéro */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 transition-all duration-300 ${
                    active === i
                      ? "bg-gold text-bg"
                      : "bg-panel-2 text-ink group-hover:text-ink-light"
                  }`}
                >
                  {String(step.id).padStart(2, "0")}
                </div>

                <div className="flex-1 min-w-0">
                  <p className={`font-semibold text-sm transition-colors duration-200 ${
                    active === i ? "text-ink-white" : "text-ink-light"
                  }`}>
                    {step.label}
                  </p>
                  <p className="text-xs text-ink mt-0.5">{step.sublabel}</p>

                  {/* Barre de progression auto-play */}
                  {active === i && (
                    <div className="mt-3 h-0.5 bg-line rounded-full overflow-hidden">
                      <div
                        key={animKey}
                        className="h-full bg-gold rounded-full"
                        style={{
                          animation: `showreel-progress ${STEP_MS}ms linear forwards`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </button>
          ))}

          {/* Keyframe injecté en style global */}
          <style>{`
            @keyframes showreel-progress {
              from { width: 0%; }
              to   { width: 100%; }
            }
          `}</style>
        </div>

        {/* Zone de visualisation */}
        <div
          key={animKey}
          className="transition-all duration-500"
          style={{
            animation: "fadeSlideIn .4s ease both",
          }}
        >
          <style>{`
            @keyframes fadeSlideIn {
              from { opacity: 0; transform: translateY(16px); }
              to   { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {active === 0 && <Step1 lang={lang} />}
          {active === 1 && <Step2 key={animKey} lang={lang} />}
          {active === 2 && <Step3 key={animKey} lang={lang} />}
        </div>
      </div>
    </section>
  );
}
