/** Formules d'abonnement : mensuelle et annuelle. Montants dans PRICING (lib/legal.ts). Utilisable côté navigateur. */
import { PRICING } from "@/lib/legal";
import type { Lang } from "@/lib/lang-rules";

export type Plan = "monthly" | "yearly";
export const isPlan = (v: unknown): v is Plan => v === "monthly" || v === "yearly";
export const planAmount = (p: Plan) => (p === "yearly" ? PRICING.yearlyAmount : PRICING.monthlyAmount);

const eur = (n: number, lang: Lang) => (lang === "en" ? `€${n.toFixed(2)}` : `${n.toFixed(2).replace(".", ",")} €`);
export const amountText = (p: Plan, lang: Lang) => eur(planAmount(p), lang);
/** « 44,99 € par an » */
export const priceText = (p: Plan, lang: Lang) => `${amountText(p, lang)} ${p === "yearly" ? (lang === "en" ? "per year" : "par an") : lang === "en" ? "per month" : "par mois"}`;
/** Économie de l'annuel par rapport à douze mois, calculée. */
export const yearlySaving = (lang: Lang) => eur(PRICING.monthlyAmount * 12 - PRICING.yearlyAmount, lang);
