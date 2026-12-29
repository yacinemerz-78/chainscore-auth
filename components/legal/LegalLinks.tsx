import Link from "next/link";

/** Liens vers les trois pages légales et vers la fin de contrat (accès permanent exigé par la loi) — réutilisé en pied de page, à l'inscription, dans les paramètres. */
export default function LegalLinks({ className = "", lang = "fr" }: { className?: string; lang?: "fr" | "en" }) {
  const en = lang === "en";
  return (
    <nav aria-label={en ? "Legal information" : "Informations légales"} className={"flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink " + className}>
      <Link href="/mentions-legales" className="hover:text-gold transition-colors">{en ? "Legal notice" : "Mentions légales"}</Link>
      <Link href="/confidentialite" className="hover:text-gold transition-colors">{en ? "Privacy" : "Confidentialité"}</Link>
      <Link href="/cgu" className="hover:text-gold transition-colors">{en ? "Terms" : "CGU"}</Link>
      <Link href="/resilier" prefetch={false} className="hover:text-gold transition-colors">{en ? "Cancel my contract" : "Résilier mon contrat"}</Link>
    </nav>
  );
}
