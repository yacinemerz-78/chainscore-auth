/** Ouverture d'un compte, la même pour tous (e-mail, Google, Microsoft, Facebook) : profil et essai gratuit de 30 jours. Serveur uniquement. */
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/server";
import { PRICING } from "@/lib/legal";

/** Nom fourni par le service de connexion, s'il en donne un. Une ligne, 80 caractères. */
export function providerName(user: User): string | null {
  const m = user.user_metadata ?? {};
  const raw = [m.full_name, m.name].find((x) => typeof x === "string" && x.trim());
  return raw ? String(raw).replace(/[\p{Cc}\p{Cf}<>]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80) || null : null;
}

/**
 * Crée ce qui manque, n'écrase jamais rien (ni nom choisi, ni rôle, ni abonnement). Peut être relancée sans risque.
 * Renvoie false si l'essai n'a pas pu être enregistré ; la prochaine connexion réessaiera.
 */
export async function openAccount(user: Pick<User, "id" | "email">, fullName: string | null): Promise<boolean> {
  const service = createAdminClient();
  // Filet de sécurité : le déclencheur Supabase crée normalement le profil. Supabase ne lève pas d'exception, l'échec est dans `error`.
  const profile = await service.from("profiles").upsert({ id: user.id, email: user.email ?? "", full_name: fullName, role: "user" }, { onConflict: "id", ignoreDuplicates: true });
  if (profile.error) console.error(`[compte] ❌ Profil NON créé pour ${user.id} :`, profile.error.code, profile.error.message);
  const trialEnd = new Date(Date.now() + PRICING.trialDays * 86_400_000).toISOString();
  const trial = await service.from("subscriptions").upsert({ user_id: user.id, status: "trialing", trial_end: trialEnd }, { onConflict: "user_id", ignoreDuplicates: true });
  if (trial.error) { console.error(`[compte] ❌ Essai gratuit NON créé pour ${user.id} :`, trial.error.code, trial.error.message); return false; }
  console.log(`[compte] ✅ Essai gratuit créé jusqu'au ${trialEnd} pour ${user.id}`);
  return true;
}
