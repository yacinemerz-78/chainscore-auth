/**
 * Dashboard Admin — MyChainScore
 * Accessible uniquement si role='admin' (vérifié en middleware)
 *
 * Stratégie d'accès en deux niveaux :
 * 1. Liste ADMIN_EMAILS : si l'adresse y figure → accès immédiat,
 *    indépendamment du rôle en base (failsafe si profil absent ou mal configuré)
 * 2. Vérification rôle DB : pour les admins dont l'adresse n'est pas dans la liste
 */
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { isAdminEmail } from "@/lib/admin";

export default async function AdminPage() {
  // createClient() pour vérifier la session auth (cookies)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    console.warn("[admin/page] Non connecté → /login");
    redirect("/login");
  }

  // ── Niveau 1 : liste ADMIN_EMAILS ─────────────────────────────────────────
  // Si l'adresse figure dans la liste → accès accordé sans vérifier la DB.
  // Failsafe critique : fonctionne même si public.profiles est absent ou
  // si le rôle n'a pas encore été mis à jour en base.
  if (isAdminEmail(user.email)) {
    console.log(`[admin/page] ✅ Liste ADMIN_EMAILS — accès accordé pour ${user.email}`);
    return <AdminDashboard adminEmail={user.email!} adminName={null} />;
  }

  // ── Niveau 2 : vérification rôle DB ───────────────────────────────────────
  // Pour les admins hors liste (rôle configuré directement en DB)
  const serviceSupabase = createAdminClient();
  const { data: profile, error: profileError } = await serviceSupabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();

  if (profileError) {
    console.error(`[admin/page] Erreur lecture profil DB : ${profileError.message} — user=${user.email}`);
    redirect("/login");
  }

  if (!profile || profile.role !== "admin") {
    console.warn(`[admin/page] Accès refusé — user=${user.email} role=${profile?.role ?? "null"}`);
    redirect("/login");
  }

  console.log(`[admin/page] ✅ Accès accordé via rôle DB — user=${user.email}`);
  return <AdminDashboard adminEmail={profile.email} adminName={null} />;
}
