import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { Section } from "@/components/legal/LegalShell";
import { PUBLISHER, PRICING, SITE } from "@/lib/legal";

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
      intro={`Ces conditions encadrent l'utilisation de ${SITE.name}. En créant un compte, vous reconnaissez les avoir lues et acceptées.`}
    >
      <Section title="1. Le service">
        <p>
          {SITE.name} propose, en ligne, des scores et indicateurs sur des crypto-actifs, une « météo » du marché, un suivi de portefeuille,
          des simulateurs pédagogiques et des alertes ainsi qu&apos;un bilan quotidien par e-mail. L&apos;éditeur est <strong className="text-ink-white">{PUBLISHER.name}</strong> (marque {PUBLISHER.brand}){" "}
          (voir les <Link href="/mentions-legales" className="text-gold hover:underline">mentions légales</Link>).
        </p>
      </Section>

      <Section title="2. Information, pas conseil">
        <p>
          <strong className="text-ink-white">{SITE.name} ne fournit aucun conseil en investissement, conseil fiscal ou recommandation personnalisée.</strong>{" "}
          Les scores, messages, estimations d&apos;impôt et simulations (y compris le simulateur d&apos;objectifs et le simulateur DCA) sont des
          informations indicatives et pédagogiques, calculées à partir de données de marché publiques ; elles ne tiennent pas compte de votre situation personnelle.
          Les performances passées ne préjugent pas des performances futures. Les crypto-actifs sont très volatils : vous pouvez perdre tout ou partie de votre capital.
          Vous restez seul responsable de vos décisions ; pour votre fiscalité, rapprochez-vous de l&apos;administration ou d&apos;un professionnel.
        </p>
      </Section>

      <Section title="3. Compte">
        <p>
          Vous créez un compte avec une adresse e-mail valide et un mot de passe. Vous êtes responsable de la confidentialité de vos identifiants et de
          l&apos;activité réalisée depuis votre compte ; prévenez-nous sans délai à <Mail /> en cas d&apos;utilisation suspecte. Les informations fournies doivent être exactes.{" "}
          Le service est réservé aux personnes majeures.
        </p>
      </Section>

      <Section title="4. Essai gratuit et abonnement">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Un essai gratuit de <strong className="text-ink-white">{PRICING.trialDays} jours</strong> est proposé à l&apos;inscription, sans carte bancaire. Il n&apos;est accordé qu&apos;une fois et ne se transforme jamais en abonnement sans votre accord.</li>
          <li>
            À la fin de l&apos;essai ou de l&apos;abonnement, l&apos;application reste consultable. Le portefeuille synchronisé, les alertes et le bilan par e-mail sont réservés aux abonnés ; vos positions sont conservées et vous les retrouvez en vous abonnant.
          </li>
          <li>
            Si vous vous abonnez pendant l&apos;essai, le premier prélèvement a lieu à la fin de celui-ci ; après l&apos;essai, il a lieu le jour même.
          </li>
          <li>
            L&apos;abonnement est de <strong className="text-ink-white">{PRICING.monthly} par mois {PRICING.taxNote}</strong>, payable par carte via
            Stripe, avec reconduction mensuelle.
          </li>
          <li>
            Résiliation : vous pouvez résilier à tout moment, en un clic, depuis <strong className="text-ink-white">Paramètres → Abonnement</strong> (portail de facturation sécurisé de Stripe).
            À défaut, écrivez à <Mail /> depuis l&apos;adresse de votre compte.{" "}
            La résiliation prend effet à la fin de la période déjà payée ; aucun remboursement au prorata n&apos;est dû pour la période en cours. L&apos;accès reste ouvert jusqu&apos;à cette date.
          </li>
          <li>
            {/* RÉSERVE (ne pas afficher) : formulation du droit de rétractation fournie par l'éditeur, à faire valider juridiquement. */}
            Droit de rétractation : conformément au Code de la consommation, vous disposez d&apos;un délai de 14 jours pour exercer votre droit de rétractation. Si vous demandez
            expressément l&apos;exécution immédiate du service avant la fin de ce délai, vous reconnaissez perdre ce droit une fois le service pleinement exécuté.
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
          Les alertes et le bilan quotidien par e-mail sont fournis au mieux de nos moyens : un e-mail peut être retardé, filtré par votre messagerie ou ne pas partir
          en cas d&apos;incident. Ne vous reposez pas uniquement sur eux pour une décision urgente. Le service peut être interrompu pour maintenance ou évolution.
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
          Le service, sa marque, son interface et son code restent la propriété de l&apos;éditeur. Vous disposez d&apos;un droit d&apos;usage personnel, non exclusif et non cessible,
          pendant la durée de votre compte. Vos données de portefeuille vous appartiennent.
        </p>
      </Section>

      <Section title="9. Données personnelles">
        <p>
          Le traitement de vos données est décrit dans la <Link href="/confidentialite" className="text-gold hover:underline">politique de confidentialité</Link>.
        </p>
      </Section>

      <Section title="10. Modification des conditions">
        <p>
          Nous pouvons faire évoluer ces conditions. La date de version figure en haut de page ; en cas de changement important, vous en serez informé dans l&apos;application ou par e-mail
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
    </LegalShell>
  );
}
