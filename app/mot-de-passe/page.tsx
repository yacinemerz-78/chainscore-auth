/** /mot-de-passe — changer son mot de passe en étant connecté (Mon compte → Sécurité). L'ancien est demandé. */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import { accountMetadata, getLang } from "@/lib/lang";
import { passwordlessProvider } from "@/lib/providers";
import PasswordForm from "./PasswordForm";

export const generateMetadata = accountMetadata;
export const dynamic = "force-dynamic";

export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const lang = await getLang((await searchParams).lang);
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/login?to=motdepasse");
  const provider = passwordlessProvider(user.app_metadata);
  return (
    <main lang={lang} className="relative min-h-screen bg-bg px-4 py-10 text-ink-white">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex justify-center pt-6"><Logo size="lg" lang={lang} /></div>
        <div className="text-center">
          <h1 className="text-2xl font-bold">{lang === "en" ? "Change my password" : "Changer mon mot de passe"}</h1>
          <p className="mt-2 break-all text-sm text-ink">{user.email}</p>
        </div>
        <div className="card">{provider ? (
          <div className="space-y-4 text-sm text-ink-light">
            <p>{lang === "en" ? `You sign in with ${provider}: you have no MyChainScore password. Your password is managed by ${provider}.` : `Tu te connectes avec ${provider} : tu n'as pas de mot de passe MyChainScore. Le tien se gère chez ${provider}.`}</p>
            <a href="/settings" className="block text-center text-gold hover:underline">{lang === "en" ? "← My account" : "← Mon compte"}</a>
          </div>
        ) : <PasswordForm lang={lang} />}</div>
      </div>
    </main>
  );
}
