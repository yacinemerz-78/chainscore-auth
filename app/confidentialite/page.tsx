import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { Section } from "@/components/legal/LegalShell";
import { PUBLISHER, SITE, DB_REGION } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité — MyChainScore",
  description: "Quelles données MyChainScore collecte, pourquoi, chez qui, et comment exercer tes droits.",
  robots: { index: true, follow: true },
};

const Mail = () => <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>;

export default function ConfidentialitePage() {
  return (
    <LegalShell
      title="Politique de confidentialité"
      intro="Cette page explique, simplement, quelles données personnelles MyChainScore traite, pourquoi, avec quels prestataires, et comment exercer tes droits. Nous ne revendons aucune donnée."
    >
      <Section title="1. Qui est responsable ?">
        <p>
          Le responsable du traitement est <strong className="text-ink-white">{PUBLISHER.name}</strong> (marque {PUBLISHER.brand}), {PUBLISHER.status} (voir les{" "}
          <Link href="/mentions-legales" className="text-gold hover:underline">mentions légales</Link>). Contact pour toute question
          relative à tes données : <Mail />.
        </p>
      </Section>

      <Section title="2. Quelles données, pour quoi ?">
        <div>
          <table className="block sm:table w-full text-left text-xs border border-line" data-testid="traitements">
            <thead className="hidden sm:table-header-group bg-panel text-ink-white">
              <tr>
                <th className="p-2 border-b border-line">Données</th>
                <th className="p-2 border-b border-line">Finalité</th>
                <th className="p-2 border-b border-line">Base légale</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group align-top">
              <tr className="block sm:table-row border-b border-line py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Adresse e-mail, prénom (facultatif), langue (français ou anglais), mot de passe (stocké sous forme chiffrée par le service d&apos;authentification, jamais en clair)</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Créer et sécuriser ton compte, te connecter, t'écrire dans ta langue au sujet de ton compte</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Exécution du contrat</td>
              </tr>
              <tr className="block sm:table-row border-b border-line py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Statut d&apos;abonnement, dates d&apos;essai, identifiants Stripe (client, abonnement). Tes numéros de carte ne passent jamais par nos serveurs.</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Gérer l&apos;essai gratuit de 30 jours et l&apos;abonnement</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Exécution du contrat ; obligations légales (comptabilité)</td>
              </tr>
              <tr className="block sm:table-row border-b border-line py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Positions de portefeuille que tu saisis (actif, quantité, prix d&apos;achat), copiées sur nos serveurs lorsque tu es connecté</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Calculer tes scores, ton bilan et tes alertes e-mail</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Exécution du contrat</td>
              </tr>
              <tr className="block sm:table-row border-b border-line py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Réglages d&apos;alertes (types d&apos;alertes, seuils de prix, adresse e-mail alternative éventuelle)</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">T'envoyer les alertes et le bilan quotidien que tu as choisis</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Exécution du contrat</td>
              </tr>
              <tr className="block sm:table-row border-b border-line py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Journal d&apos;activité : type d&apos;événement (inscription, connexion, changement d&apos;abonnement, erreur), date, adresse e-mail. Notre application n&apos;y enregistre pas ton adresse IP.</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Sécurité, assistance, détection d&apos;anomalies, statistiques d&apos;administration</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Intérêt légitime</td>
              </tr>
              <tr className="block sm:table-row py-1 sm:py-0">
                <td data-label="Données" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Messages que tu nous envoies par e-mail</td>
                <td data-label="Finalité" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Répondre à ta demande</td>
                <td data-label="Base légale" className="block sm:table-cell p-2 before:mb-0.5 before:block before:text-[10px] before:font-semibold before:uppercase before:tracking-wider before:text-gold before:content-[attr(data-label)] sm:before:hidden">Intérêt légitime / exécution du contrat</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Aucune donnée n&apos;est utilisée pour de la publicité, du profilage commercial ou de la revente. Aucune décision automatisée
          produisant des effets juridiques à ton égard n&apos;est prise : les scores et alertes sont des informations, pas des décisions.
        </p>
      </Section>

      <Section title="3. Avec quels prestataires ?">
        <p>Nous faisons appel à des prestataires techniques qui traitent des données pour notre compte :</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong className="text-ink-white">Vercel</strong> — hébergement du site, de l&apos;application et des fonctions serveur.</li>
          <li><strong className="text-ink-white">Supabase</strong> — authentification et base de données (comptes, abonnements, portefeuille synchronisé, réglages, journal). Région : {DB_REGION}.</li>
          <li><strong className="text-ink-white">Stripe</strong> — paiement de l&apos;abonnement (saisie de la carte sur la page sécurisée de Stripe).</li>
          <li><strong className="text-ink-white">Resend</strong> — envoi des e-mails (alertes, bilan quotidien, rappel avant et à la fin de l&apos;essai, e-mail de test).</li>
          <li><strong className="text-ink-white">Google, Microsoft, Facebook (Meta)</strong> — connexion, seulement si tu choisis leur bouton. Ils nous transmettent ton adresse e-mail et ton nom. Google et Facebook y joignent le lien de ta photo de profil, que nous n&apos;utilisons pas.</li>
          <li><strong className="text-ink-white">CoinGecko</strong> — cours et indicateurs de marché. Les requêtes passent par nos serveurs : aucune donnée de compte ni de portefeuille ne leur est transmise.</li>
        </ul>
        <p>
          La base de données est hébergée dans l&apos;Union européenne (Irlande). Certains prestataires (Vercel, Stripe, Resend) peuvent traiter des données aux États-Unis,
          dans le cadre de leurs clauses contractuelles types et du cadre de protection des données UE–États-Unis (Data Privacy Framework) lorsqu&apos;ils y sont certifiés.
        </p>
      </Section>

      <Section title="4. Cookies et stockage dans ton navigateur">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-ink-white">Cookies strictement nécessaires</strong> : le service d&apos;authentification dépose des cookies de session pour
            te garder connecté ; un autre retient la langue choisie. Ils ne servent à aucun suivi publicitaire.
          </li>
          <li>
            <strong className="text-ink-white">Stockage local (localStorage)</strong> : l&apos;application y conserve sur ton appareil tes préférences (langue, devise,
            taux d&apos;imposition), ton portefeuille local et des caches (cours, indice de sentiment). La déconnexion efface la copie de ton portefeuille. Tu peux aussi effacer tout ce stockage depuis les réglages de ton navigateur.
          </li>
          <li>
            <strong className="text-ink-white">Pas de cookie de mesure d&apos;audience ni de publicité.</strong> Nous n&apos;utilisons aucun outil d&apos;analyse tiers à ce jour.
          </li>
        </ul>
        <p>
          Pour s&apos;afficher, l&apos;application charge directement depuis ton navigateur certaines ressources externes (polices Google Fonts, indice Fear &amp;
          Greed d&apos;alternative.me, taux de change de Frankfurter, données de marché à terme de Binance, graphique TradingView). Ces fournisseurs voient alors ton adresse IP,
          comme pour tout site web. Les liens vers des sites d&apos;actualités s&apos;ouvrent dans un nouvel onglet et relèvent de leurs propres politiques.
        </p>
      </Section>

      <Section title="5. Combien de temps ?">
        <p>
          Ton compte, ton portefeuille synchronisé et tes réglages sont conservés jusqu&apos;à la suppression du compte. Le journal d&apos;activité est conservé 12 mois.
          Les justificatifs de paiement et documents comptables sont conservés 10 ans, conformément aux obligations légales.
        </p>
      </Section>

      <Section id="suppression" title="6. Tes droits">
        <p>
          Tu peux demander l&apos;accès à tes données, leur rectification, leur effacement, la limitation ou l&apos;opposition à leur traitement, ainsi que leur
          portabilité. Écris-nous à <Mail /> en indiquant l&apos;adresse e-mail de ton compte ; nous répondons dans un délai d&apos;un mois. La suppression du
          compte se demande par ce même e-mail.
        </p>
        <p>
          Si tu estimes que tes droits ne sont pas respectés, tu peux introduire une réclamation auprès de la CNIL —{" "}
          <a href="https://www.cnil.fr" className="text-gold hover:underline" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.
        </p>
      </Section>

      <Section title="7. Sécurité">
        <p>
          Les échanges sont chiffrés (HTTPS). L&apos;accès aux données est limité par compte (règles de sécurité au niveau de la base) ; les clés d&apos;administration
          ne sont jamais présentes dans le navigateur. Aucun système n&apos;étant infaillible, nous t'invitons à choisir un mot de passe unique et robuste.
        </p>
      </Section>

      <Section title="8. Mineurs">
        <p>
          Le service est réservé aux personnes majeures. Nous ne collectons pas sciemment de données concernant des mineurs.
        </p>
      </Section>

      <Section title="9. Modifications">
        <p>
          Cette politique peut évoluer. La date de version figure en haut de page ; en cas de changement important, nous t'en informerons dans l&apos;application ou par e-mail.
          Version actuelle applicable à {SITE.name}.
        </p>
      </Section>
    </LegalShell>
  );
}
