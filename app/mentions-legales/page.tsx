import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { Section } from "@/components/legal/LegalShell";
import Todo from "@/components/legal/Todo";
import { PUBLISHER, HOST, SITE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Mentions légales — MyChainScore",
  description: "Éditeur, hébergeur et contact du service MyChainScore.",
  robots: { index: true, follow: true },
};

export default function MentionsLegalesPage() {
  return (
    <LegalShell title="Mentions légales" intro="Informations légales relatives au site et à l'application MyChainScore.">
      <Section title="1. Éditeur">
        <ul className="space-y-1.5">
          <li>Éditeur et directeur de la publication : <strong className="text-ink-white">{PUBLISHER.name}</strong></li>
          <li>Statut : <Todo>{PUBLISHER.status}</Todo></li>
          <li>Adresse : <Todo>{PUBLISHER.address}</Todo></li>
          <li>Immatriculation : <Todo>{PUBLISHER.registration}</Todo></li>
          <li>TVA : <Todo>{PUBLISHER.vat}</Todo></li>
          <li>Contact : <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a></li>
        </ul>
      </Section>

      <Section title="2. Hébergement">
        <p>
          Le site et l&apos;application sont hébergés par <strong className="text-ink-white">{HOST.name}</strong>,
          {" "}{HOST.address} — <a href={HOST.url} className="text-gold hover:underline" target="_blank" rel="noopener noreferrer">{HOST.url}</a>.
        </p>
        <p>
          Les données des comptes (identifiants, abonnement, réglages d&apos;alertes, portefeuille synchronisé) sont stockées
          chez <strong className="text-ink-white">Supabase</strong>. Région d&apos;hébergement de la base : <Todo>[à compléter : région de la base Supabase]</Todo>.
          Les paiements sont traités par <strong className="text-ink-white">Stripe</strong> et les e-mails envoyés par <strong className="text-ink-white">Resend</strong>{" "}
          (voir la <Link href="/confidentialite" className="text-gold hover:underline">politique de confidentialité</Link>).
        </p>
      </Section>

      <Section title="3. Nature du service">
        <p>
          {SITE.name} est un outil d&apos;information et de suivi destiné aux particuliers : scores et indicateurs, météo du marché,
          suivi de portefeuille, simulateurs et alertes par e-mail. <strong className="text-ink-white">Il ne fournit ni conseil en
          investissement, ni conseil fiscal, ni recommandation personnalisée</strong>, et n&apos;exécute aucune opération
          d&apos;achat ou de vente. Les investissements en crypto-actifs comportent un risque de perte en capital. Voir les{" "}
          <Link href="/cgu" className="text-gold hover:underline">conditions générales d&apos;utilisation</Link>.
        </p>
      </Section>

      <Section title="4. Propriété intellectuelle">
        <p>
          La marque, le nom {SITE.name}, le logo, l&apos;interface, les textes et le code du service sont la propriété de l&apos;éditeur,
          sauf mention contraire. Toute reproduction ou réutilisation non autorisée est interdite. Les données de marché affichées
          proviennent de fournisseurs tiers (notamment CoinGecko) et restent soumises à leurs propres conditions.
        </p>
      </Section>

      <Section title="5. Données personnelles et cookies">
        <p>
          Le traitement des données personnelles est décrit dans la{" "}
          <Link href="/confidentialite" className="text-gold hover:underline">politique de confidentialité</Link>.
          Pour exercer vos droits : <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>.
        </p>
      </Section>

      <Section title="6. Signaler un contenu ou un problème">
        <p>
          Pour toute question, réclamation ou signalement : <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>.
        </p>
      </Section>
    </LegalShell>
  );
}
