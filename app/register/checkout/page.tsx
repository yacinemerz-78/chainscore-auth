import { Suspense } from "react";
import { accountMetadata, getLang } from "@/lib/lang";
import CheckoutClient from "./CheckoutClient";

export const generateMetadata = accountMetadata;

/** La langue est décidée côté serveur (choix, sinon téléphone) : la page arrive directement dans la bonne langue. */
export default async function CheckoutPage() {
  const lang = await getLang();
  return (
    <Suspense>
      <CheckoutClient lang={lang} />
    </Suspense>
  );
}
