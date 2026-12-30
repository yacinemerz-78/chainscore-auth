/**
 * Middleware Next.js — Session Supabase + protection des routes
 *
 * Logique de routage :
 * - /admin/* → réservé role='admin' (vérifié via DB avec service_role) + liste ADMIN_EMAILS
 * - Routes protégées non-admin → redirige vers /login si non connecté
 * - Routes publiques → toujours accessibles
 *
 * Note : createServiceClient() de lib/supabase/server.ts utilise cookies() de
 * next/headers, indisponible dans le Edge Runtime du middleware. Le service client
 * est donc instancié directement ici avec SUPABASE_SERVICE_ROLE_KEY.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminEmails, isAdminEmail } from "@/lib/admin";
import { LANG_COOKIE, LANG_COOKIE_OPTIONS, cleanLang } from "@/lib/lang-rules";

const MAIN_APP_URL = process.env.NEXT_PUBLIC_MAIN_APP_URL ?? "https://mychainscore.vercel.app";

if (getAdminEmails().length === 0) {
  console.error("[middleware] ⛔ ADMIN_EMAILS manquant — seuls les profils role='admin' en base accèdent à /admin. Configure cette variable sur Vercel.");
}

// Routes toujours accessibles sans auth
const PUBLIC_PATHS = [
  "/",           // landing page publique
  "/login",
  "/register",
  "/mentions-legales",     // pages légales : toujours lisibles, connecté ou non
  "/confidentialite",
  "/cgu",
  "/auth/callback",
  "/auth/confirm",         // page à bouton ouverte par les liens reçus par e-mail (rien n'est validé avant le clic)
  "/auth/reset",           // retour du lien « mot de passe oublié » (échange du code, pas encore de session)
  "/api/webauthn",
  "/api/auth",
  "/api/cron",              // tâche planifiée : secret vérifié par la route elle-même
  "/sitemap.xml", "/robots.txt",
  "/api/account",          // « Mon compte » de l'application : jeton vérifié par la route elle-même
  "/api/stripe/webhook",   // webhook Stripe — signature HMAC propre
  "/_next",
  "/favicon",
  "/googlecaa1514841370a33.html", // validation Google Search Console : lue par Google, sans connexion
];

export async function middleware(request: NextRequest) {
  // Langue choisie dans l'application (?lang=fr|en) : mémorisée pour toute la suite du parcours
  const chosenLang = cleanLang(request.nextUrl.searchParams.get("lang"));
  if (chosenLang) request.cookies.set(LANG_COOKIE, chosenLang);

  let supabaseResponse = NextResponse.next({ request });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = createServerClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet: { name: string; value: string; options?: Parameters<typeof supabaseResponse.cookies.set>[2] }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Rafraîchir la session (obligatoire — ne pas supprimer)
  const { data: { user } } = await supabase.auth.getUser();
  if (chosenLang) supabaseResponse.cookies.set(LANG_COOKIE, chosenLang, LANG_COOKIE_OPTIONS);

  const { pathname } = request.nextUrl;

  // Routes publiques — laisser passer
  // Note : "/" est vérifié en comparaison exacte pour éviter que startsWith("/")
  // ne matche TOUTES les routes et bypasse la protection complète.
  const isPublic =
    pathname === "/" ||
    PUBLIC_PATHS.filter((p) => p !== "/").some((p) => pathname.startsWith(p));
  if (isPublic) return supabaseResponse;

  // ── Protection /admin ────────────────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (!user) {
      console.warn("[middleware] /admin — non connecté → /login");
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }

    // Court-circuit : adresse présente dans la liste ADMIN_EMAILS → on laisse passer sans query DB
    // (la query DB peut échouer en Edge Runtime ou sur RLS). Le contrôle fin est refait par app/admin/page.tsx.
    if (isAdminEmail(user.email)) {
      console.log(`[middleware] ✅ Admin (liste ADMIN_EMAILS) — accès /admin accordé`);
      return supabaseResponse;
    }

    // Vérification rôle en base via service_role pour les admins hors liste
    // (cas où le rôle est 'admin' en DB mais l'adresse n'est pas dans ADMIN_EMAILS)
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const serviceSupabase = createServerClient<any>(  // eslint-disable-line @typescript-eslint/no-explicit-any
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
          cookies: {
            getAll() { return []; },
            setAll() {},
          },
        }
      );

      const { data: profile, error: profileError } = await serviceSupabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("[middleware] Erreur lecture profil DB :", profileError.message);
      } else if (profile?.role === "admin") {
        console.log(`[middleware] ✅ Admin rôle DB — accès /admin accordé`);
        return supabaseResponse;
      } else {
        console.warn(`[middleware] /admin refusé — user ${user.email} role=${profile?.role ?? "null"}`);
      }
    } else {
      console.error("[middleware] ⛔ SUPABASE_SERVICE_ROLE_KEY absent — vérification DB impossible");
    }

    // Ni email admin ni rôle admin → refus
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // ── Protection routes utilisateur ────────────────────────────────────────
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (pathname === "/settings") url.searchParams.set("to", "compte"); // retour à la page demandée après la connexion
    if (pathname === "/resilier") url.searchParams.set("to", "resilier");
    if (pathname === "/mot-de-passe") url.searchParams.set("to", "motdepasse");
    return NextResponse.redirect(url);
  }

  // ── Vérification essai / abonnement ──────────────────────────────────────
  // Intentionnellement absente du middleware Edge (timeout trop court pour
  // deux requêtes réseau séquentielles sur Vercel Hobby).
  // Elle est faite à la connexion et à l'ouverture de l'app (lib/access.ts).

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
