"use client";
/** Trois étapes : choisir, vérifier ses informations, confirmer. L'accusé de réception s'affiche et part par e-mail. */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import LegalLinks from "@/components/legal/LegalLinks";
import { PUBLISHER } from "@/lib/legal";
import { priceText, type Plan } from "@/lib/plans";
import type { Lang } from "@/lib/lang-rules";

type Kind = "resiliation" | "retractation";
interface Props { lang: Lang; state: "none" | "unavailable" | "ready"; plan: Plan; since: string; withdrawUntil: string | null; already: boolean; name: string; email: string }

export default function EndClient({ lang, state, plan, since, withdrawUntil, already, name: name0, email: email0 }: Props) {
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const [kind, setKind] = useState<Kind | null>(null);
  const [name, setName] = useState(name0);
  const [email, setEmail] = useState(email0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ lines: string[]; mailed: boolean } | null>(null);
  const contract = t(`Abonnement MyChainScore, ${priceText(plan, "fr")}, souscrit le ${since}.`, `MyChainScore subscription, ${priceText(plan, "en")}, started on ${since}.`);
  const back = <a href="/settings" className="text-sm text-gold hover:underline">{t("← Mon compte", "← My account")}</a>;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/stripe/end", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, name, email }) });
      const d = await res.json().catch(() => null);
      if (res.ok && Array.isArray(d?.lines)) setDone(d);
      else setError(d?.error ?? t("Ta demande n'a pas pu être confirmée. Réessaie dans un instant.", "Your request could not be confirmed. Please try again in a moment."));
    } catch { setError(t("Connexion impossible. Vérifie ta connexion internet et réessaie.", "Connection failed. Check your internet connection and try again.")); }
    setBusy(false);
  };
  const choice = "w-full rounded-xl border px-4 py-3 text-left transition ";

  return (
    <main lang={lang} className="relative min-h-screen bg-bg px-4 py-10 text-ink-white">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex justify-center pt-6"><a href="/" aria-label="MyChainScore"><Logo size="lg" lang={lang} /></a></div>
        <h1 className="text-center text-2xl font-bold">{t("Mettre fin à mon contrat", "End my contract")}</h1>
        <div className="card space-y-4">
          {error && <div className="alert-error" role="alert">{error}</div>}
          {done ? (
            <div role="status" className="space-y-3 text-sm leading-relaxed" data-testid="accuse">
              <p className="font-semibold text-green-400">{t("✓ C'est fait", "✓ Done")}</p>
              {done.lines.map((l) => <p key={l} className="text-ink-light">{l}</p>)}
              <p className="text-ink">{done.mailed ? t(`L'accusé de réception vient d'être envoyé à ${email}.`, `The acknowledgement has just been sent to ${email}.`) : t(`L'e-mail d'accusé de réception n'est pas parti. Garde une copie de cette page, ou écris-nous à ${PUBLISHER.email}.`, `The acknowledgement email could not be sent. Keep a copy of this page, or write to us at ${PUBLISHER.email}.`)}</p>
              {back}
            </div>
          ) : state !== "ready" ? (
            <div className="space-y-3 text-sm text-ink-light">
              <p>{state === "none" ? t("Tu n'as aucun abonnement en cours : il n'y a rien à résilier et rien ne sera débité.", "You have no current subscription: there is nothing to cancel and nothing will be charged.") : t(`Ton abonnement est illisible pour le moment. Réessaie dans un instant, ou écris-nous à ${PUBLISHER.email}.`, `Your subscription cannot be read right now. Try again in a moment, or write to us at ${PUBLISHER.email}.`)}</p>
              {back}
            </div>
          ) : !kind ? (
            <div className="space-y-3">
              <p className="text-sm text-ink-light">{contract}</p>
              {already ? <p className="text-sm text-green-400">{t("Ta résiliation est déjà enregistrée : plus aucun prélèvement.", "Your cancellation is already confirmed: no further payment.")}</p> : (
                <button type="button" onClick={() => setKind("resiliation")} className={choice + "border-gold/50 bg-gold/10 hover:bg-gold/20"}>
                  <span className="block text-sm font-semibold text-gold">{t("Résilier mon contrat", "Cancel my contract")}</span>
                  <span className="mt-1 block text-xs text-ink">{t("Plus aucun prélèvement. Ton accès reste ouvert jusqu'à la fin de la période en cours.", "No further payment. Your access stays open until the end of the current period.")}</span>
                </button>)}
              {withdrawUntil && (
                <button type="button" onClick={() => setKind("retractation")} className={choice + "border-line hover:border-gold/40"}>
                  <span className="block text-sm font-semibold">{t("Renoncer au contrat ici", "Withdraw from contract here")}</span>
                  <span className="mt-1 block text-xs text-ink">{t(`Possible jusqu'au ${withdrawUntil} : arrêt immédiat et remboursement intégral, sans avoir à te justifier.`, `Possible until ${withdrawUntil}: immediate end and full refund, with no need to give a reason.`)}</span>
                </button>)}
              {back}
            </div>
          ) : (
            <form onSubmit={send} className="space-y-4">
              <p className="text-sm font-semibold">{kind === "resiliation" ? t("Vérifie, puis confirme ta résiliation", "Check, then confirm your cancellation") : t("Vérifie, puis confirme ta rétractation", "Check, then confirm your withdrawal")}</p>
              <p className="text-sm text-ink-light">{contract}</p>
              <label className="block space-y-1.5 text-xs text-ink-light"><span>{t("Nom et prénom", "First and last name")}</span>
                <input name="name" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="input-base" /></label>
              <label className="block space-y-1.5 text-xs text-ink-light"><span>{t("Adresse e-mail pour l'accusé de réception", "Email address for the acknowledgement")}</span>
                <input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-base" /></label>
              <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-bg transition hover:opacity-90 disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}{kind === "resiliation" ? t("Confirmer la résiliation", "Confirm cancellation") : t("Confirmer la rétractation", "Confirm withdrawal")}
              </button>
              <button type="button" disabled={busy} onClick={() => { setKind(null); setError(null); }} className="w-full text-sm text-ink hover:text-ink-white">{t("Annuler", "Go back")}</button>
            </form>
          )}
        </div>
        <LegalLinks lang={lang} />
      </div>
    </main>
  );
}
