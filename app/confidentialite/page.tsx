import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { Section } from "@/components/legal/LegalShell";
import Todo from "@/components/legal/Todo";
import { PUBLISHER, SITE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité — MyChainScore",
  description: "Quelles données MyChainScore collecte, pourquoi, chez qui, et comment exercer vos droits.",
  robots: { index: true, follow: true },
};

const Mail = () => <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>;

export default function ConfidentialitePage() {
  return (
    <LegalShell
      title="Politique de confidentialité"
      intro="Cette page explique, simplement, quelles données personnelles MyChainScore traite, pourquoi, avec quels prestataires, et comment exercer vos droits. Nous ne revendons aucune donnée."
    >
      <Section title="1. Qui est responsable ?">
        <p>
          Le responsable du traitement est <strong className="text-ink-white">{PUBLISHER.name}</strong> (voir les{" "}
          <Link href="/mentions-legales" className="text-gold hover:underline">mentions légales</Link>). Contact pour toute question
          relative à vos données : <Mail />.
        </p>
      </Section>

      <Section title="2. Quelles données, pour quoi ?">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-xs border border-line">
            <thead className="bg-panel text-ink-white">
              <tr>
                <th className="p-2 border-b border-line">Données</th>
                <th className="p-2 border-b border-line">Finalité</th>
                <th className="p-2 border-b border-line">Base légale <Todo>[à valider]</Todo></th>
              </tr>
            </thead>
            <tbody className="align-top">
              <tr className="border-b border-line">
                <td className="p-2">Adresse e-mail, prénom (facultatif), mot de passe (stocké sous forme chiffrée par le service d&apos;authentification, jamais en clair)</td>
                <td className="p-2">Créer et sécuriser votre compte, vous connecter, vous écrire au sujet de votre compte</td>
                <td className="p-2">Exécution du contrat</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-2">Statut d&apos;abonnement, dates d&apos;essai, identifiants Stripe (client, abonnement). Vos numéros de carte ne passent jamais par nos serveurs.</td>
                <td className="p-2">Gérer l&apos;essai gratuit de 30 jours et l&apos;abonnement</td>
                <td className="p-2">Exécution du contrat ; obligations légales (comptabilité)</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-2">Positions de portefeuille que vous saisissez (actif, quantité, prix d&apos;achat), copiées sur nos serveurs lorsque vous êtes connecté</td>
                <td className="p-2">Calculer vos scores, votre bilan et vos alertes e-mail</td>
                <td className="p-2">Exécution du contrat</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-2">Réglages d&apos;alertes (types d&apos;alertes, seuils de prix, adresse e-mail alternative éventuelle)</td>
                <td className="p-2">Vous envoyer les alertes et le bilan quotidien que vous avez choisis</td>
                <td className="p-2">Exécution du contrat</td>
              </tr>
              <tr className="border-b border-line">
                <td className="p-2">Journal d&apos;activité : type d&apos;événement (inscription, connexion, changement d&apos;abonnement, erreur), date, adresse e-mail. Notre application n&apos;y enregistre pas votre adresse IP.</td>
                <td className="p-2">Sécurité, assistance, détection d&apos;anomalies, statistiques d&apos;administration</td>
                <td className="p-2">Intérêt légitime</td>
              </tr>
              <tr>
                <td className="p-2">Messages que vous nous envoyez par e-mail</td>
                <td className="p-2">Répondre à votre demande</td>
                <td className="p-2">Intérêt légitime / exécution du contrat</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Aucune donnée n&apos;est utilisée pour de la publicité, du profilage commercial ou de la revente. Aucune décision automatisée
          produisant des effets juridiques à votre égard n&apos;est prise : les scores et alertes sont des informations, pas des décisions.
        </p>
      </Section>

      <Section title="3. Avec quels prestataires ?">
        <p>Nous faisons appel à des prestataires techniques qui traitent des données pour notre compte :</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong className="text-ink-white">Vercel</strong> — hébergement du site, de l&apos;application et des fonctions serveur.</li>
          <li><strong className="text-ink-white">Supabase</strong> — authentification et base de données (comptes, abonnements, portefeuille synchronisé, réglages, journal). Région : <Todo>[à compléter : région de la base]</Todo>.</li>
          <li><strong className="text-ink-white">Stripe</strong> — paiement de l&apos;abonnement (saisie de la carte sur la page sécurisée de Stripe).</li>
          <li><strong className="text-ink-white">Resend</strong> — envoi des e-mails (alertes, bilan quotidien, e-mail de test).</li>
          <li><strong className="text-ink-white">CoinGecko</strong> — cours et indicateurs de marché. Les requêtes passent par nos serveurs : aucune donnée de compte ni de portefeuille ne leur est transmise.</li>
        </ul>
        <p>
          Transferts hors Union européenne : certains de ces prestataires peuvent traiter des données hors de l&apos;UE.{" "}
          <Todo>[à compléter : garanties applicables à chaque prestataire — clauses contractuelles types / cadre de protection des données UE-États-Unis — à confirmer dans leurs conditions]</Todo>.
        </p>
      </Section>

      <Section title="4. Cookies et stockage dans votre navigateur">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-ink-white">Cookies strictement nécessaires</strong> : le service d&apos;authentification dépose des cookies de session pour
            vous garder connecté. Ils ne servent à aucun suivi publicitaire.
          </li>
          <li>
            <strong className="text-ink-white">Stockage local (localStorage)</strong> : l&apos;application y conserve sur votre appareil vos préférences (langue, devise,
            taux d&apos;imposition), votre portefeuille local et des caches (cours, actualités, indice de sentiment). Vous pouvez l&apos;effacer depuis les réglages de votre navigateur.
          </li>
          <li>
            <strong className="text-ink-white">Pas de cookie de mesure d&apos;audience ni de publicité.</strong> Nous n&apos;utilisons aucun outil d&apos;analyse tiers à ce jour.
          </li>
        </ul>
        <p>
          Pour s&apos;afficher, l&apos;application charge directement depuis votre navigateur certaines ressources externes (polices Google Fonts, bibliothèques
          cdnjs, indice Fear &amp; Greed d&apos;alternative.me, actualités de CryptoCompare, graphique TradingView). Ces fournisseurs voient alors votre adresse IP,
          comme pour tout site web. Les liens vers des sites d&apos;actualités s&apos;ouvrent dans un nouvel onglet et relèvent de leurs propres politiques.
        </p>
      </Section>

      <Section title="5. Combien de temps ?">
        <p>
          Les données de votre compte sont conservées tant que le compte est actif. À votre demande, nous supprimons votre compte et les données qui y sont rattachées
          (profil, abonnement, portefeuille synchronisé, réglages d&apos;alertes). Certaines informations peuvent être gardées plus longtemps lorsque la loi l&apos;impose
          (par exemple les justificatifs de paiement) ou pour la sécurité (journal d&apos;activité).{" "}
          <Todo>[à compléter : durées précises — compte inactif, journal d&apos;activité, justificatifs comptables]</Todo>.
        </p>
      </Section>

      <Section title="6. Vos droits">
        <p>
          Vous pouvez demander l&apos;accès à vos données, leur rectification, leur effacement, la limitation ou l&apos;opposition à leur traitement, ainsi que leur
          portabilité. Écrivez-nous à <Mail /> en indiquant l&apos;adresse e-mail de votre compte ; nous répondons dans un délai d&apos;un mois. La suppression du
          compte se demande par ce même e-mail.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la CNIL —{" "}
          <a href="https://www.cnil.fr" className="text-gold hover:underline" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.
        </p>
      </Section>

      <Section title="7. Sécurité">
        <p>
          Les échanges sont chiffrés (HTTPS). L&apos;accès aux données est limité par compte (règles de sécurité au niveau de la base) ; les clés d&apos;administration
          ne sont jamais présentes dans le navigateur. Aucun système n&apos;étant infaillible, nous vous invitons à choisir un mot de passe unique et robuste.
        </p>
      </Section>

      <Section title="8. Mineurs">
        <p>
          <Todo>[à confirmer : service réservé aux personnes majeures]</Todo> Nous ne collectons pas sciemment de données concernant des mineurs.
        </p>
      </Section>

      <Section title="9. Modifications">
        <p>
          Cette politique peut évoluer. La date de version figure en haut de page ; en cas de changement important, nous vous en informerons dans l&apos;application ou par e-mail.
          Version actuelle applicable à {SITE.name}.
        </p>
      </Section>
    </LegalShell>
  );
}
