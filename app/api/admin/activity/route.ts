/**
 * GET /api/admin/activity — Journal d'activité (50 dernières entrées)
 */
export const dynamic = "force-dynamic"; // désactive le cache Vercel sur cette route

import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { logAdminError, isMissingTable } from "@/lib/admin-log";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  // Liste ADMIN_EMAILS (même logique que middleware et admin/page.tsx)
  const isAdminByEmail = isAdminEmail(user.email);

  if (!isAdminByEmail) {
    // Fallback : vérification rôle en DB via service_role (bypass RLS)
    const service = createAdminClient();
    const { data: profile } = await service.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const limit  = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 100);

  const service = createAdminClient();
  const { data, error } = await service
    .from("activity_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    logAdminError("admin/activity", "lecture activity_log", error);
    const missing = isMissingTable(error);
    return NextResponse.json(
      { error: missing ? "Le journal d'activité n'existe pas encore en base (migration 006 à exécuter)." : "Lecture du journal impossible : " + error.message, code: error.code ?? null },
      { status: 500 }
    );
  }
  return NextResponse.json({ logs: data ?? [] });
}
