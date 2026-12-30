import { Suspense } from "react";
import { accountMetadata, getLang } from "@/lib/lang";
import { enabledProviders } from "@/lib/providers";
import { yearlyOffered } from "@/lib/stripe-admin";
import RegisterClient from "./RegisterClient";

export const generateMetadata = accountMetadata;

/** La langue est décidée côté serveur (choix, sinon téléphone) : la page arrive directement dans la bonne langue. */
export default async function RegisterPage() {
  const lang = await getLang();
  return (
    <Suspense>
      <RegisterClient lang={lang} providers={enabledProviders()} yearly={yearlyOffered()} />
    </Suspense>
  );
}
