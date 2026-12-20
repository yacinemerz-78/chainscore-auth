/**
 * Journal d'activité — écrit avec la vraie clé service_role (createAdminClient, sans cookies de
 * l'utilisateur) : la table activity_log n'a aucune policy, seul le serveur y écrit.
 * Utilisé par les Server Actions et les API routes.
 */
import { createAdminClient } from "@/lib/supabase/server";
import type { ActivityEventType } from "@/types/supabase";
import { logAdminError } from "@/lib/admin-log";

interface LogActivityParams {
  event_type: ActivityEventType;
  user_id?:   string | null;
  user_email?: string | null;
  metadata?:  Record<string, unknown>;
}

export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const service = createAdminClient();
    const { error } = await service.from("activity_log").insert({
      event_type: params.event_type,
      user_id:    params.user_id ?? null,
      user_email: params.user_email ?? null,
      metadata:   params.metadata ?? {},
    });
    // L'erreur Supabase est un retour (pas une exception) : sans ce test, un échec passait inaperçu.
    if (error) logAdminError("activity", `écriture ${params.event_type}`, error);
  } catch (err) {
    // Non bloquant — le log ne doit jamais faire planter une action auth
    logAdminError("activity", `écriture ${params.event_type}`, err);
  }
}
