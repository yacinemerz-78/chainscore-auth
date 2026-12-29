// Présentation toujours visible et liens de retour : site compilé, faux Supabase local (données fictives).
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon npx next build
//   LIBS=<dossier contenant node_modules/playwright-core> CHROME=<chemin> node tests/landing.test.mjs
import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const { chromium } = createRequire(path.join(process.env.LIBS, "x.js"))("playwright-core");
const SB = 54999, PORT = 3996, B = `http://127.0.0.1:${PORT}`, APP = "https://chainscore-app.vercel.app", SHOT = process.env.SHOTS;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = () => Math.floor(Date.now() / 1000);
const user = (id) => ({ id, aud: "authenticated", email: id + "@test.dev", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
let dbDown = false;
const sb = http.createServer((q, r) => { const u = new URL(q.url, "http://x"), s = (c, b) => { r.writeHead(c, { "content-type": "application/json" }); r.end(JSON.stringify(b)); };
  if (u.pathname === "/auth/v1/user") return s(200, user(JSON.parse(Buffer.from(q.headers.authorization.split(".")[1], "base64url")).sub));
  if (dbDown) return s(503, {});
  const id = (u.searchParams.get("user_id") || u.searchParams.get("id") || "").slice(3), one = (x) => (q.headers.accept || "").includes("vnd.pgrst.object") ? (x ? s(200, x) : s(406, { code: "PGRST116" })) : s(200, x ? [x] : []);
  if (u.pathname.endsWith("/subscriptions")) return one(id === "abo" ? { status: "active", trial_end: null } : null);
  if (u.pathname.endsWith("/profiles")) return one({ role: id === "role" ? "admin" : "user", email: id + "@test.dev" });
  s(200, []); }).listen(SB);
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${SB}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service_fictive", ADMIN_EMAILS: "boss@test.dev" }, stdio: "ignore", detached: true });
for (let i = 0; i < 60; i++) { try { await fetch(B + "/login"); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
let pass = 0, fail = 0; const errors = []; const t = (n, c, x) => { c ? pass++ : fail++; console.log((c ? "  ✔ " : "  ✘ ") + n + (c ? "" : "  → " + JSON.stringify(x))); };
const br = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox", "--proxy-server=http://127.0.0.1:1"] /* aucun accès réseau réel */ });
async function visit(id, p = "/", width = 390) {
  const x = await br.newContext({ viewport: { width, height: 844 }, isMobile: width < 600, hasTouch: width < 600 });
  await x.route(APP + "/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>APP</h1>" }));
  if (id) await x.addCookies([{ name: "sb-127-auth-token", value: "base64-" + b64({ access_token: `${b64({ alg: "HS256" })}.${b64({ sub: id, exp: now() + 3500 })}.${b64("s")}`, token_type: "bearer", expires_in: 3500, expires_at: now() + 3500, refresh_token: "r", user: user(id) }), url: B }]);
  const page = await x.newPage(); page.on("pageerror", (e) => errors.push(String(e))); await page.goto(B + p); await page.waitForTimeout(300);
  return { page, x, path: () => new URL(page.url()).pathname, nav: async () => (await page.locator("header nav a").allInnerTexts()).join(" | "), links: async () => page.locator("a").evaluateAll((l) => l.map((a) => a.getAttribute("href"))),
    landing: () => page.getByRole("heading", { level: 1, name: /Pilotez votre portefeuille/ }).isVisible(), wide: () => page.evaluate(() => document.querySelector("header nav").getBoundingClientRect().right <= innerWidth) };
}
try {
  let v = await visit(null); t("visiteur : présentation, « Se connecter | Essai gratuit »", await v.landing() && (await v.nav()) === "Se connecter | Essai gratuit", await v.nav());
  t("visiteur : textes d'accroche inchangés", (await v.page.getByRole("link", { name: "Démarrer mon essai gratuit" }).count()) === 1 && (await v.page.getByRole("link", { name: "J'ai déjà un compte" }).count()) === 1 && (await v.page.getByRole("link", { name: "Commencer gratuitement" }).count()) === 1);
  t("visiteur : aucun lien vers l'admin ni « Mon espace »", !(await v.links()).some((h) => h === "/admin" || /app-session/.test(h))); if (SHOT) await v.page.screenshot({ path: SHOT + "/visiteur.png" }); await v.x.close();
  v = await visit("abo"); t("utilisateur connecté : présentation visible, « Mon espace » seul", v.path() === "/" && await v.landing() && (await v.nav()) === "Mon espace", [v.path(), await v.nav()]);
  t("utilisateur : ni « Admin », ni connexion, ni inscription", !(await v.links()).some((h) => ["/admin", "/login", "/register"].includes(h)), await v.links()); if (SHOT) await v.page.screenshot({ path: SHOT + "/utilisateur.png" });
  await v.page.locator("header nav a").click(); await v.page.waitForURL(APP + "/**"); t("« Mon espace » ouvre l'app avec sa session", /#access_token=/.test(v.page.url()) && !/admin=1/.test(v.page.url()), v.page.url()); await v.x.close();
  v = await visit("rien"); t("abonnement expiré : présentation visible", v.path() === "/" && await v.landing()); await v.page.locator("header nav a").click(); await v.page.waitForURL("**/register/checkout"); t("…« Mon espace » mène à la page d'essai (comme avant)", true); await v.x.close();
  for (const [id, n] of [["boss", "admin (liste)"], ["role", "admin (rôle en base)"]]) { v = await visit(id); t(n + " : présentation visible, « Admin | Mon espace »", v.path() === "/" && await v.landing() && (await v.nav()) === "Admin | Mon espace", [v.path(), await v.nav()]); t("…boutons entiers à 390 px", await v.wide()); if (SHOT && id === "boss") await v.page.screenshot({ path: SHOT + "/admin.png" });
    await v.page.getByRole("link", { name: "Admin", exact: true }).click(); await v.page.waitForURL("**/admin"); t("…« Admin » ouvre l'espace admin", (await v.page.locator("body").innerText()).includes("Vue d'ensemble")); await v.x.close(); }
  // Visiteur : léger débordement déjà présent avant ce lot (17 px à 360 px), non traité ici
  for (const id of ["abo", "boss"]) { v = await visit(id, "/", 360); t("téléphone étroit (360 px), " + (id || "visiteur") + " : boutons entiers", await v.wide(), await v.page.evaluate(() => [document.querySelector("header nav").getBoundingClientRect().right, innerWidth])); await v.x.close(); }
  if (process.env.INFO) for (const id of [null, "abo", "boss"]) { v = await visit(id, "/", 320); console.log("    320 px", id || "visiteur", await v.page.evaluate(() => [document.querySelector("header nav").getBoundingClientRect().right, innerWidth])); await v.x.close(); }
  v = await visit("abo", "/admin"); t("utilisateur simple : /admin toujours refusé", v.path() === "/login", v.path()); await v.x.close();
  dbDown = true; v = await visit("abo"); t("base indisponible : présentation affichée, sans « Admin »", await v.landing() && (await v.nav()) === "Mon espace", await v.nav()); await v.x.close(); dbDown = false;
  for (const p of ["/login", "/register"]) { v = await visit(null, p); if (SHOT) await v.page.screenshot({ path: SHOT + p + ".png", fullPage: true }); await v.page.getByRole("link", { name: /page de présentation/ }).click(); await v.page.waitForURL(B + "/"); t(p + " : le logo ramène à la présentation", await v.landing()); await v.x.close(); }
  v = await visit(null, "/login"); await v.page.getByRole("link", { name: "Découvrir MyChainScore" }).click(); await v.page.waitForURL(B + "/"); t("/login : « Découvrir MyChainScore » mène à la présentation", await v.landing()); await v.x.close();
  v = await visit(null, "/register"); t("/register : aucun autre ajout", (await v.page.getByText("Découvrir MyChainScore").count()) === 0); await v.x.close();
  t("aucune erreur JavaScript", errors.length === 0, errors.slice(0, 3));
} catch (e) { t("déroulé complet", false, String(e).slice(0, 300)); } finally { await br.close(); process.kill(-srv.pid); sb.close(); }
console.log(`\n${pass} réussis, ${fail} échoués`); process.exit(fail ? 1 : 0);
