/**
 * /auth/confirm?token_hash=…&type=email|recovery — page ouverte par les liens reçus par e-mail.
 *
 * Ouvrir la page ne valide RIEN : les messageries qui analysent les liens ne consomment donc pas le jeton.
 * La validation a lieu au clic sur le bouton (Server Action confirmEmailLink), depuis n'importe quel appareil.
 */
import type { Metadata } from "next";
import Logo from "@/components/ui/Logo";
import LangFlags from "@/components/ui/LangFlags";
import LegalLinks from "@/components/legal/LegalLinks";
import { accountMetadata, getLang } from "@/lib/lang";
import ConfirmLink from "./ConfirmLink";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { ...(await accountMetadata()), referrer: "no-referrer" }; // l'adresse de la page contient le jeton
}

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const lang = await getLang();
  const tokenHash = typeof params.token_hash === "string" ? params.token_hash : "";
  const kind = params.type === "recovery" ? "recovery" : "email";

  return (
    <main lang={lang} className="min-h-screen bg-bg bg-grid-pattern flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <LangFlags lang={lang} className="absolute right-3 top-3 z-10" />
      <div className="w-full max-w-md animate-slide-up">
        <div className="flex justify-center mb-8"><Logo size="lg" lang={lang} /></div>
        <ConfirmLink tokenHash={tokenHash} kind={kind} lang={lang} />
        <LegalLinks className="mt-6" lang={lang} />
      </div>
    </main>
  );
}
