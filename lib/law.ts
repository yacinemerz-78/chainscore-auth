/**
 * Articles du Code de la consommation reproduits dans les CGU (obligation : article L. 215-4, contrats à reconduction tacite).
 * NE RIEN REFORMULER : texte de loi, à remplacer mot pour mot si Légifrance publie une nouvelle version.
 * Relevé le 30 décembre 2026 sur french-business-law.com, qui recopie Légifrance (identifiants LEGIARTI ci-dessous), pas sur Légifrance directement.
 */
const url = (id: string) => `https://www.legifrance.gouv.fr/codes/article_lc/${id}`;

export const RENEWAL_LAW = [
  { ref: "Article L215-1", since: "18 août 2022", url: url("LEGIARTI000046194176"), text: [
    "Pour les contrats de prestations de services conclus pour une durée déterminée avec une clause de reconduction tacite, le professionnel prestataire de services informe le consommateur par écrit, par lettre nominative ou courrier électronique dédiés, au plus tôt trois mois et au plus tard un mois avant le terme de la période autorisant le rejet de la reconduction, de la possibilité de ne pas reconduire le contrat qu'il a conclu avec une clause de reconduction tacite. Cette information, délivrée dans des termes clairs et compréhensibles, mentionne, dans un encadré apparent, la date limite de non-reconduction.",
    "Lorsque cette information ne lui a pas été adressée conformément aux dispositions du premier alinéa, le consommateur peut mettre gratuitement un terme au contrat, à tout moment à compter de la date de reconduction.",
    "Les avances effectuées après la dernière date de reconduction ou, s'agissant des contrats à durée indéterminée, après la date de transformation du contrat initial à durée déterminée, sont dans ce cas remboursées dans un délai de trente jours à compter de la date de résiliation, déduction faite des sommes correspondant, jusqu'à celle-ci, à l'exécution du contrat.",
    "Les dispositions du présent article s'appliquent sans préjudice de celles qui soumettent légalement certains contrats à des règles particulières en ce qui concerne l'information du consommateur.",
    "Par exception au premier alinéa du présent article, pour les contrats de fourniture de service de télévision au sens de l'article 2 de la loi n° 86-1067 du 30 septembre 1986 relative à la liberté de communication et pour les contrats de fourniture de services de médias audiovisuels à la demande, le consommateur peut mettre gratuitement un terme au contrat, à tout moment à compter de la première reconduction, dès lors qu'il change de domicile ou que son foyer fiscal évolue.",
  ] },
  { ref: "Article L215-2", since: "1er juin 2023", url: url("LEGIARTI000046194156"), text: [
    "Les dispositions du présent chapitre, à l'exception de l'article L. 215-1-1, ne sont pas applicables aux exploitants des services d'eau potable et d'assainissement.",
  ] },
  { ref: "Article L215-3", since: "1er juillet 2016", url: url("LEGIARTI000032226976"), text: [
    "Les dispositions du présent chapitre sont également applicables aux contrats conclus entre des professionnels et des non-professionnels.",
  ] },
  { ref: "Article L241-3", since: "1er juillet 2016", url: url("LEGIARTI000032226409"), text: [
    "Lorsque le professionnel n'a pas procédé au remboursement dans les conditions prévues à l'article L. 215-1, les sommes dues sont productives d'intérêts au taux légal.",
  ] },
];
