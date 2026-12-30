import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { Section } from "@/components/legal/LegalShell";
import { PUBLISHER, PRICING, SITE } from "@/lib/legal";
import { priceText } from "@/lib/plans";
import { RENEWAL_LAW } from "@/lib/law";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation — MyChainScore",
  description: "Règles d'utilisation de MyChainScore : service, essai gratuit, abonnement, responsabilités.",
  robots: { index: true, follow: true },
};

const Mail = () => <a href={`mailto:${PUBLISHER.email}`} className="text-gold hover:underline">{PUBLISHER.email}</a>;

export default function CguPage() {
  return (
    <LegalShell
      title="Conditions générales d'utilisation"
      intro={`Ces conditions encadrent l'utilisation de ${SITE.name}. En créant un compte, tu reconnais les avoir lues et acceptées.`}
    >
      <Section title="1. Le service">
        <p>
          {SITE.name} est une application développée et éditée par{" "}
          <a href="https://holdmasto.fr" target="_blank" rel="noopener noreferrer" className="font-semibold text-gold hover:underline">{PUBLISHER.name}</a>{" "}
          (voir les <Link href="/mentions-legales" className="text-gold hover:underline">mentions légales</Link>).
        </p>
        <p>
          Elle propose, en ligne, des scores et indicateurs sur des crypto-actifs, une « météo » du marché, un suivi de portefeuille,
          des simulateurs pédagogiques et des alertes ainsi qu&apos;un bilan quotidien par e-mail.
        </p>
      </Section>

      <Section title="2. Ceci n'est pas un conseil en investissement">
        <p>
          <strong className="text-ink-white">{SITE.name} ne donne aucun conseil en investissement, ni aucun conseil fiscal.</strong>{" "}
          Rien dans l&apos;application, sur le site ou dans les e-mails ne t&apos;incite à acheter, à vendre ou à garder une crypto.
        </p>
        <p>
          Les scores, la météo, les alertes et les simulations sont des informations générales, calculées automatiquement à partir de données publiques.
          Ils ne tiennent compte ni de tes revenus, ni de tes objectifs, ni de ta situation personnelle. Un bon score ne garantit pas que le prix montera.
        </p>
        <p>
          {SITE.name} n&apos;achète et ne vend rien pour toi, ne garde pas tes cryptos et n&apos;a pas accès à tes fonds.
          {" "}{SITE.name} n&apos;est pas agréé par l&apos;Autorité des marchés financiers (AMF) pour fournir du conseil.
        </p>
        <p>
          Une crypto peut perdre toute sa valeur. N&apos;investis jamais de l&apos;argent dont tu as besoin. Tes décisions t&apos;appartiennent.
          En cas de doute, adresse-toi à un professionnel agréé.
        </p>
      </Section>

      <Section title="3. Compte">
        <p>
          Tu crées un compte avec une adresse e-mail valide et un mot de passe, ou avec ton compte Google, Microsoft ou Facebook. Tu es responsable de la confidentialité de tes identifiants et de
          l&apos;activité réalisée depuis ton compte ; préviens-nous sans délai à <Mail /> en cas d&apos;utilisation suspecte. Les informations fournies doivent être exactes.{" "}
          Le service est réservé aux personnes majeures.
        </p>
      </Section>

      <Section title="4. Essai gratuit et abonnement">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Un essai gratuit de <strong className="text-ink-white">{PRICING.trialDays} jours</strong> est proposé à l&apos;inscription, sans carte bancaire. Il n&apos;est accordé qu&apos;une fois et ne se transforme jamais en abonnement sans ton accord.</li>
          <li>
            À la fin de l&apos;essai ou de l&apos;abonnement, l&apos;application reste consultable. Le portefeuille synchronisé, les alertes et le bilan par e-mail sont réservés aux abonnés ; tes positions sont conservées et tu les retrouves en t'abonnant.
          </li>
          <li>
            Si tu t'abonnes pendant l&apos;essai, le premier prélèvement a lieu à la fin de celui-ci ; après l&apos;essai, il a lieu le jour même.
          </li>
          <li>
            L&apos;abonnement est, au choix, de <strong className="text-ink-white">{priceText("monthly", "fr")} {PRICING.taxNote}</strong>, avec reconduction mensuelle,
            ou de <strong className="text-ink-white">{priceText("yearly", "fr")} {PRICING.taxNote}</strong>, avec reconduction annuelle. Il est payable par carte via Stripe.
          </li>
          <li>
            <strong className="text-ink-white">Renouvellement de l&apos;abonnement annuel :</strong> nous t&apos;envoyons un e-mail au plus tôt trois mois et au plus tard un mois avant la date limite
            pour résilier. Il indique cette date et le prix. Sans résiliation de ta part, l&apos;abonnement est renouvelé pour un an. Si nous oublions ce rappel, tu peux mettre fin
            gratuitement à ton contrat à tout moment après le renouvellement ; la partie de l&apos;année non utilisée t&apos;est alors remboursée dans les 30 jours
            (<a href="#code-de-la-consommation" className="text-gold hover:underline">article L215-1 du Code de la consommation</a>).
          </li>
          <li>
            <strong className="text-ink-white">Résiliation :</strong> tu peux résilier à tout moment, gratuitement et en ligne, avec le lien{" "}
            <Link href="/resilier" className="text-gold hover:underline">Résilier mon contrat</Link>, présent en bas des pages et dans Mon compte → Abonnement.
            À défaut, écris à <Mail /> depuis l&apos;adresse de ton compte. Tu reçois un accusé de réception par e-mail. Plus aucun prélèvement n&apos;a lieu et ton accès
            reste ouvert jusqu&apos;à la fin de la période déjà payée, qui n&apos;est pas remboursée au prorata.
          </li>
          <li>
            <strong className="text-ink-white">Rétractation :</strong> tu as 14 jours après la souscription de ton abonnement pour changer d&apos;avis, sans avoir à te justifier.
            Utilise « Renoncer au contrat ici » sur la même page, ou écris à <Mail />. L&apos;abonnement s&apos;arrête immédiatement et tout ce que tu as payé t&apos;est remboursé
            sur ta carte, au plus tard dans les 14 jours.
          </li>
        </ul>
      </Section>

      <Section title="5. Disponibilité et exactitude des données">
        <p>
          Les cours et indicateurs proviennent de fournisseurs tiers (notamment CoinGecko) et peuvent être retardés, interrompus ou erronés. Lorsque les données
          sont indisponibles ou trop anciennes, l&apos;application l&apos;indique et suspend certains calculs plutôt que d&apos;afficher un chiffre faux, mais nous ne
          garantissons ni leur exactitude ni leur disponibilité permanente.
        </p>
        <p>
          Les alertes et le bilan quotidien par e-mail sont fournis au mieux de nos moyens : un e-mail peut être retardé, filtré par ta messagerie ou ne pas partir
          en cas d&apos;incident. Ne te repose pas uniquement sur eux pour une décision urgente. Le service peut être interrompu pour maintenance ou évolution.
        </p>
      </Section>

      <Section title="6. Usage acceptable">
        <p>
          Il est interdit de perturber le service, de chercher à accéder aux données d&apos;un autre utilisateur, de contourner les mesures de sécurité ou les limites d&apos;usage,
          d&apos;extraire massivement les données ou de revendre le service. Nous pouvons suspendre un compte en cas d&apos;usage contraire à ces règles.
        </p>
      </Section>

      <Section title="7. Responsabilité">
        <p>
          Dans les limites permises par la loi, l&apos;éditeur n&apos;est pas responsable des pertes financières ou fiscales résultant de l&apos;utilisation des informations du service,
          ni des dommages indirects. Rien dans ces conditions ne limite les droits que la loi reconnaît au consommateur.
        </p>
      </Section>

      <Section title="8. Propriété intellectuelle">
        <p>
          Le service, sa marque, son interface et son code restent la propriété de l&apos;éditeur. Tu disposes d&apos;un droit d&apos;usage personnel, non exclusif et non cessible,
          pendant la durée de ton compte. Tes données de portefeuille t'appartiennent.
        </p>
      </Section>

      <Section title="9. Données personnelles">
        <p>
          Le traitement de tes données est décrit dans la <Link href="/confidentialite" className="text-gold hover:underline">politique de confidentialité</Link>.
        </p>
      </Section>

      <Section title="10. Modification des conditions">
        <p>
          Nous pouvons faire évoluer ces conditions. La date de version figure en haut de page ; en cas de changement important, tu en seras informé dans l&apos;application ou par e-mail
          avant son entrée en vigueur. Continuer à utiliser le service après cette date vaut acceptation.
        </p>
      </Section>

      <Section title="11. Médiation, droit applicable">
        <p>
          Médiation de la consommation : les coordonnées du médiateur de la consommation seront publiées dès sa désignation.
        </p>
        <p>
          Les présentes conditions sont soumises au droit français. En cas de litige, et après tentative de résolution amiable, les tribunaux français sont compétents,
          sans priver le consommateur des règles de compétence qui lui sont favorables.
        </p>
      </Section>

      <Section title="12. Contact">
        <p>Pour toute question : <Mail />.</p>
      </Section>

      {/* Reproduction intégrale exigée par l'article L. 215-4 : toujours visible, jamais reformulée (lib/law.ts) */}
      <Section id="code-de-la-consommation" title="Annexe. Code de la consommation : renouvellement des contrats">
        <p>Textes de loi reproduits intégralement, applicables à l&apos;abonnement annuel (article 4).</p>
        {RENEWAL_LAW.map((a) => (
          <div key={a.ref} className="space-y-2 border-l-2 border-line pl-4">
            <h3 className="text-sm font-semibold text-ink-white">
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="hover:text-gold hover:underline">{a.ref}</a>
              <span className="font-normal text-ink"> — en vigueur depuis le {a.since}</span>
            </h3>
            {a.text.map((p) => <p key={p}>{p}</p>)}
          </div>
        ))}
      </Section>
    </LegalShell>
  );
}
