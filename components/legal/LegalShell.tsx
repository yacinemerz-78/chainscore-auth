import Link from "next/link";
import Logo from "@/components/ui/Logo";
import LegalLinks from "@/components/legal/LegalLinks";
import { LEGAL_VERSION_LABEL, PUBLISHER } from "@/lib/legal";

/** Cadre commun des pages légales : en-tête, titre, date de version, corps lisible, pied de page. */
export default function LegalShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-ink-white">
      <header className="border-b border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo size="sm" />
          </Link>
          <Link href="/" className="text-xs text-ink hover:text-ink-white transition-colors">← Accueil</Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="text-2xl sm:text-3xl font-bold text-ink-white">{title}</h1>
        <p className="mt-2 text-xs text-ink">Version du {LEGAL_VERSION_LABEL}</p>
        {intro && <p className="mt-4 text-sm text-ink-light leading-relaxed">{intro}</p>}
        <div className="legal-body mt-8 space-y-8 text-sm text-ink-light leading-relaxed">{children}</div>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-2 text-center">
          <LegalLinks />
          <p className="text-xs text-ink">© 2026 MyChainScore — contact : <a href={`mailto:${PUBLISHER.email}`} className="hover:text-gold">{PUBLISHER.email}</a></p>
        </div>
      </footer>
    </div>
  );
}

export function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="space-y-3">
      <h2 className="text-base font-semibold text-ink-white">{title}</h2>
      {children}
    </section>
  );
}
