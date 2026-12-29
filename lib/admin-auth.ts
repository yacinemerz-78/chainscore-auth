/** Contrôle d'accès commun aux actions d'administration (serveur uniquement). */
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { logAdminError } from "@/lib/admin-log";

/** owner : adresse de la liste ADMIN_EMAILS (propriétaire) ; sinon administrateur par son rôle en base. */
export async function requireAdmin(): Promise<{ id: string; email: string; owner: boolean } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const me = { id: user.id, email: user.email ?? "" };
  if (isAdminEmail(user.email)) return { ...me, owner: true };

  const { data: profile, error } = await createAdminClient().from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error) logAdminError("admin", "lecture du rôle", error);
  return profile?.role === "admin" ? { ...me, owner: false } : null;
}
