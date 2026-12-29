"use client";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { updatePassword } from "@/app/api/auth/actions";
import type { Lang } from "@/lib/lang-rules";

export default function ResetPasswordForm({ lang }: { lang: Lang }) {
  const t = (fr: string, en_: string) => (lang === "en" ? en_ : fr);
  const [isPending, startTransition] = useTransition();
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [show,     setShow]     = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePassword(password, confirm);
      if ("error" in result) { setError(result.error); return; }
      // Session fermée côté serveur : retour à la connexion avec un message de confirmation.
      window.location.replace("/login?reset=ok");
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <div className="alert-error" role="alert">{error}</div>}

      <div className="space-y-1.5">
        <label htmlFor="new-password" className="text-xs font-medium text-ink-light uppercase tracking-wider">{t("Nouveau mot de passe", "New password")}</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
          <input id="new-password" type={show ? "text" : "password"} autoComplete="new-password" required minLength={8}
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-base pl-10 pr-10" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? t("Masquer", "Hide") : t("Afficher", "Show")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink hover:text-ink-light transition-colors">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="confirm-password" className="text-xs font-medium text-ink-light uppercase tracking-wider">{t("Confirmer le mot de passe", "Confirm password")}</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink" />
          <input id="confirm-password" type={show ? "text" : "password"} autoComplete="new-password" required
            value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" className="input-base pl-10" />
        </div>
      </div>

      <button type="submit" disabled={isPending || password.length < 8 || !confirm}
        className="btn-primary flex items-center justify-center gap-2 mt-6">
        {isPending ? <><Loader2 className="w-4 h-4 animate-spin" />{t("Enregistrement...", "Saving...")}</> : t("Enregistrer le mot de passe", "Save password")}
      </button>
    </form>
  );
}
