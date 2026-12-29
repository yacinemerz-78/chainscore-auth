/**
 * /reset-password — choix du nouveau mot de passe.
 * Accessible uniquement avec la session temporaire créée par /auth/reset (getUser côté serveur).
 */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import { accountMetadata, getLang } from "@/lib/lang";
import ResetPasswordForm from "./ResetPasswordForm";

export const generateMetadata = accountMetadata;
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const lang = await getLang();
  const en = lang === "en";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=reset_failed");

  return (
    <main lang={lang} className="min-h-screen bg-bg bg-grid-pattern flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div className="w-full max-w-md animate-slide-up">
        <div className="flex justify-center mb-8"><Logo size="lg" lang={lang} /></div>
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-ink-white">{en ? "New password" : "Nouveau mot de passe"}</h1>
          <p className="text-ink text-sm mt-2">{en ? "Choose a password of at least 8 characters." : "Choisissez un mot de passe d'au moins 8 caractères."}</p>
        </div>
        <div className="card">
          <ResetPasswordForm lang={lang} />
        </div>
      </div>
    </main>
  );
}
