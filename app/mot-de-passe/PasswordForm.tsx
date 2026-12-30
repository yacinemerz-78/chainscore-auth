"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { changePassword } from "@/app/api/auth/actions";
import type { Lang } from "@/lib/lang-rules";

export default function PasswordForm({ lang }: { lang: Lang }) {
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const [pending, start] = useTransition();
  const [v, setV] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const back = <a href="/settings" className="block text-center text-sm text-gold hover:underline">{t("← Mon compte", "← My account")}</a>;

  if (done) return (
    <div role="status" className="space-y-4 text-sm">
      <p className="font-semibold text-green-400">{t("✓ Ton mot de passe est changé", "✓ Your password has been changed")}</p>
      <p className="text-ink-light">{t("Tes autres appareils devront se reconnecter avec le nouveau.", "Your other devices will have to sign in again with the new one.")}</p>
      {back}
    </div>
  );
  const field = (k: keyof typeof v, label: string, auto: string) => (
    <label className="block space-y-1.5 text-xs text-ink-light"><span>{label}</span>
      <input name={k} type="password" required autoComplete={auto} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="input-base" /></label>
  );
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); setError(null); start(async () => { const r = await changePassword(v.current, v.next, v.confirm); if ("error" in r) setError(r.error); else setDone(true); }); }}>
      {error && <div className="alert-error" role="alert">{error}</div>}
      {field("current", t("Mot de passe actuel", "Current password"), "current-password")}
      {field("next", t("Nouveau mot de passe (8 caractères minimum)", "New password (at least 8 characters)"), "new-password")}
      {field("confirm", t("Confirmer le nouveau mot de passe", "Confirm new password"), "new-password")}
      <button type="submit" disabled={pending || !v.current || !v.next || !v.confirm} className="btn-primary flex items-center justify-center gap-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}{t("Enregistrer", "Save")}
      </button>
      {back}
    </form>
  );
}
