/** /resilier — résilier son contrat, ou y renoncer pendant les 14 premiers jours. Lien permanent en bas de toutes les pages. */
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { accountMetadata, getLang } from "@/lib/lang";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { readSubscription } from "@/lib/access";
import { liveSubscriptions, planOf } from "@/lib/stripe-admin";
import { canWithdraw, withdrawalEnd } from "@/lib/contract-end";
import type { Plan } from "@/lib/plans";
import EndClient from "./EndClient";

export const generateMetadata = accountMetadata;

export default async function EndPage({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const lang = await getLang((await searchParams).lang);
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect("/login?to=resilier");
  const { data: profile } = await createAdminClient().from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const { sub, failed } = await readSubscription(user.id);
  const day = (d: Date) => d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });

  let state: "none" | "unavailable" | "ready" = failed ? "unavailable" : "none", since = "", until: string | null = null, already = false, plan: Plan = "monthly";
  if (!failed) try {
    const live = await liveSubscriptions(user.id, sub);
    if (live.length > 0) {
      state = "ready";
      plan = planOf(live[0]);
      since = day(new Date(live[0].created * 1000));
      already = live.every((s) => s.cancel_at_period_end || !!s.cancel_at);
      if (live.every((s) => canWithdraw(s)) && !(already && live.every((s) => s.status === "trialing"))) until = day(withdrawalEnd(live[0]));
    }
  } catch { state = "unavailable"; }
  return <EndClient lang={lang} state={state} plan={plan} since={since} withdrawUntil={until} already={already} name={profile?.full_name ?? ""} email={user.email ?? ""} />;
}
