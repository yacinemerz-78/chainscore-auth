import { Suspense } from "react";
import { accountMetadata, getLang } from "@/lib/lang";
import { enabledProviders } from "@/lib/providers";
import LoginClient from "./LoginClient";

export const generateMetadata = accountMetadata;

/** La langue est décidée côté serveur (choix, sinon téléphone) : la page arrive directement dans la bonne langue. */
export default async function LoginPage() {
  const lang = await getLang();
  return (
    <Suspense>
      <LoginClient lang={lang} providers={enabledProviders()} />
    </Suspense>
  );
}
