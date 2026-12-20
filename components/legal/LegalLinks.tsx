import Link from "next/link";

/** Liens vers les trois pages légales — réutilisé en pied de page, à l'inscription, dans les paramètres. */
export default function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={"flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink " + className}>
      <Link href="/mentions-legales" className="hover:text-gold transition-colors">Mentions légales</Link>
      <Link href="/confidentialite" className="hover:text-gold transition-colors">Confidentialité</Link>
      <Link href="/cgu" className="hover:text-gold transition-colors">CGU</Link>
    </nav>
  );
}
