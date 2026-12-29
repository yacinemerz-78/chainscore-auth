import { Suspense } from "react";
import { accountMetadata, getLang } from "@/lib/lang";
import RegisterClient from "./RegisterClient";

export const generateMetadata = accountMetadata;

/** La langue est décidée côté serveur (choix, sinon téléphone) : la page arrive directement dans la bonne langue. */
export default async function RegisterPage() {
  const lang = await getLang();
  return (
    <Suspense>
      <RegisterClient lang={lang} />
    </Suspense>
  );
}
