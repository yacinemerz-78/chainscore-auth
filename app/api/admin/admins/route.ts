/**
 * GET  /api/admin/admins — propriétaires et administrateurs
 * POST /api/admin/admins — { action: "add", email } ou { action: "remove", userId } : réservé aux propriétaires
 *
 * Propriétaire : adresse de la variable ADMIN_EMAILS (Vercel). Ne peut pas être retiré depuis l'écran : il reste
 * toujours quelqu'un pour rouvrir l'accès. Administrateur : rôle « admin » en base, donné ici.
 */
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getAdminEmails, isAdminEmail } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin-auth";
import { logAdminError } from "@/lib/admin-log";
import { logActivity } from "@/lib/activity";

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET() {
  const me = await requireAdmin();
  if (!me) return refuse("Accès refusé", 403);
  const { data, error } = await createAdminClient().from("profiles").select("id, email, full_name").eq("role", "admin").order("email");
  if (error) { logAdminError("admin/admins", "lecture", error); return refuse("Liste illisible pour le moment.", 500); }
  return NextResponse.json({ owners: getAdminEmails(), admins: (data ?? []).filter((p) => !isAdminEmail(p.email)), can_edit: me.owner, me: me.email });
}

export async function POST(request: NextRequest) {
  const me = await requireAdmin();
  if (!me) return refuse("Accès refusé", 403);
  if (!me.owner) return refuse("Seuls les propriétaires peuvent ajouter ou retirer un administrateur.", 403);

  const { action, email, userId } = (await request.json().catch(() => ({}))) as { action?: string; email?: string; userId?: string };
  const service = createAdminClient();

  if (action === "add") {
    const wanted = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (wanted.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(wanted)) return refuse("Saisissez une adresse e-mail valide.", 400);
    if (isAdminEmail(wanted)) return refuse("Cette adresse est déjà propriétaire.", 409);

    const { data: profile, error } = await service.from("profiles").select("id, email, role").eq("email", wanted).maybeSingle();
    if (error) { logAdminError("admin/admins", "recherche", error); return refuse("Recherche impossible pour le moment.", 500); }
    if (!profile) return refuse("Aucun compte avec cette adresse. La personne doit d'abord s'inscrire sur MyChainScore.", 404);
    if (profile.role === "admin") return refuse("Cette personne est déjà administrateur.", 409);

    // Le rôle suit l'adresse réellement confirmée du compte, pas seulement celle recopiée dans le profil
    const { data: auth, error: authError } = await service.auth.admin.getUserById(profile.id);
    if (authError) { logAdminError("admin/admins", "lecture du compte", authError); return refuse("Compte illisible pour le moment.", 500); }
    if (!auth.user?.email_confirmed_at || auth.user.email?.toLowerCase() !== wanted) return refuse("Cette personne n'a pas encore confirmé son adresse e-mail.", 409);

    return setRole(profile.id, profile.email, "admin", `${profile.email} est maintenant administrateur.`);
  }

  if (action === "remove") {
    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) return refuse("Compte invalide.", 400);
    const { data: profile, error } = await service.from("profiles").select("id, email, role").eq("id", userId).maybeSingle();
    if (error) { logAdminError("admin/admins", "recherche", error); return refuse("Recherche impossible pour le moment.", 500); }
    if (profile?.role !== "admin") return refuse("Cette personne n'est pas administrateur. Actualisez la liste.", 409);
    if (isAdminEmail(profile.email)) return refuse("Un propriétaire ne peut pas être retiré depuis cet écran.", 403);
    return setRole(profile.id, profile.email, "user", `${profile.email} n'est plus administrateur. Son compte est conservé.`);
  }
  return refuse("Action inconnue", 400);

  async function setRole(id: string, target: string, role: "admin" | "user", message: string) {
    const { error } = await service.from("profiles").update({ role }).eq("id", id);
    if (error) { logAdminError("admin/admins", "changement de rôle", error); return refuse("Changement non enregistré : " + error.message, 502); }
    await logActivity({ event_type: "admin_action", user_id: id, user_email: target, metadata: { action: role === "admin" ? "add_admin" : "remove_admin", by_admin: me!.email } });
    return NextResponse.json({ success: true, message });
  }
}
