// Présentation toujours visible et liens de retour : site compilé, faux Supabase local (données fictives).
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon npx next build
//   LIBS=<dossier contenant node_modules/playwright-core> CHROME=<chemin> node tests/landing.test.mjs
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const { chromium } = createRequire(path.join(process.env.LIBS, "x.js"))("playwright-core");
const SB = 54999, PORT = 3996, B = `http://127.0.0.1:${PORT}`, APP = "https://mychainscore.vercel.app", SHOT = process.env.SHOTS;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = () => Math.floor(Date.now() / 1000);
const user = (id) => ({ id, aud: "authenticated", email: id + "@test.dev", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
let dbDown = false;
const sb = http.createServer((q, r) => { const u = new URL(q.url, "http://x"), s = (c, b) => { r.writeHead(c, { "content-type": "application/json" }); r.end(JSON.stringify(b)); };
  if (u.pathname === "/auth/v1/user") return s(200, user(JSON.parse(Buffer.from(q.headers.authorization.split(".")[1], "base64url")).sub));
  if (dbDown) return s(503, {});
  const id = (u.searchParams.get("user_id") || u.searchParams.get("id") || "").slice(3), one = (x) => (q.headers.accept || "").includes("vnd.pgrst.object") ? (x ? s(200, x) : s(406, { code: "PGRST116" })) : s(200, x ? [x] : []);
  if (u.pathname.endsWith("/subscriptions")) return one(id === "abo" ? { status: "active", trial_end: null, stripe_customer_id: "cus_t", stripe_subscription_id: "sub_t" } : null);
  if (u.pathname.endsWith("/profiles")) return one({ role: id === "role" ? "admin" : "user", email: id + "@test.dev" });
  s(200, []); }).listen(SB);
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${SB}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service_fictive", ADMIN_EMAILS: "boss@test.dev" }, stdio: "ignore", detached: true });
for (let i = 0; i < 60; i++) { try { await fetch(B + "/login"); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
let pass = 0, fail = 0; const errors = []; const t = (n, c, x) => { c ? pass++ : fail++; console.log((c ? "  ✔ " : "  ✘ ") + n + (c ? "" : "  → " + JSON.stringify(x))); };
const br = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox", "--proxy-server=http://127.0.0.1:1"] /* aucun accès réseau réel */ });
async function visit(id, p = "/", width = 390) {
  const x = await br.newContext({ locale: "fr-FR", viewport: { width, height: 844 }, isMobile: width < 600, hasTouch: width < 600 });
  await x.route(APP + "/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>APP</h1>" }));
  if (id) for (const url of [B, B.replace("127.0.0.1", "localhost")]) await x.addCookies([{ name: "sb-127-auth-token", value: "base64-" + b64({ access_token: `${b64({ alg: "HS256" })}.${b64({ sub: id, exp: now() + 3500 })}.${b64("s")}`, token_type: "bearer", expires_in: 3500, expires_at: now() + 3500, refresh_token: "r", user: user(id) }), url }]);
  const page = await x.newPage(); page.on("pageerror", (e) => errors.push(String(e))); await page.goto(B + p); await page.waitForTimeout(300);
  return { page, x, path: () => new URL(page.url()).pathname, nav: async () => (await page.locator("header nav a").allInnerTexts()).join(" | "), links: async () => page.locator("a").evaluateAll((l) => l.map((a) => a.getAttribute("href"))),
    landing: () => page.getByRole("heading", { level: 1, name: /Pilote ton portefeuille/ }).isVisible(), wide: () => page.evaluate(() => document.querySelector("header nav").getBoundingClientRect().right <= innerWidth) };
}
try {
  let v = await visit(null); t("visiteur : présentation, « Se connecter | Essai gratuit »", await v.landing() && (await v.nav()) === "Se connecter | Essai gratuit", await v.nav());
  t("visiteur : textes d'accroche inchangés", (await v.page.getByRole("link", { name: "Démarrer mon essai gratuit" }).count()) === 1 && (await v.page.getByRole("link", { name: "J'ai déjà un compte" }).count()) === 1 && (await v.page.getByRole("link", { name: "Commencer gratuitement" }).count()) === 1);
  t("visiteur : aucun lien vers l'admin ni « Mon espace »", !(await v.links()).some((h) => h === "/admin" || /app-session/.test(h))); if (SHOT) await v.page.screenshot({ path: SHOT + "/visiteur.png" }); await v.x.close();
  v = await visit("abo"); t("utilisateur connecté : présentation visible, « Mon espace » seul", v.path() === "/" && await v.landing() && (await v.nav()) === "Mon espace", [v.path(), await v.nav()]);
  t("utilisateur : ni « Admin », ni connexion, ni inscription", !(await v.links()).some((h) => ["/admin", "/login", "/register"].includes(h)), await v.links()); if (SHOT) await v.page.screenshot({ path: SHOT + "/utilisateur.png" });
  await v.page.locator("header nav a").click(); await v.page.waitForURL(APP + "/**"); t("« Mon espace » ouvre l'app avec sa session", /#access_token=/.test(v.page.url()) && !/admin=1/.test(v.page.url()), v.page.url()); await v.x.close();
  v = await visit("rien"); t("abonnement expiré : présentation visible", v.path() === "/" && await v.landing()); await v.page.locator("header nav a").click(); await v.page.waitForURL("**/register/checkout"); t("…« Mon espace » mène à la page d'abonnement", true); await v.x.close();
  for (const [id, n] of [["boss", "admin (liste)"], ["role", "admin (rôle en base)"]]) { v = await visit(id); t(n + " : présentation visible, « Admin | Mon espace »", v.path() === "/" && await v.landing() && (await v.nav()) === "Admin | Mon espace", [v.path(), await v.nav()]); t("…boutons entiers à 390 px", await v.wide()); if (SHOT && id === "boss") await v.page.screenshot({ path: SHOT + "/admin.png" });
    await v.page.getByRole("link", { name: "Admin", exact: true }).click(); await v.page.waitForURL("**/admin"); t("…« Admin » ouvre l'espace admin", (await v.page.locator("body").innerText()).includes("Vue d'ensemble")); await v.x.close(); }
  for (const w of [412, 390, 360, 320]) for (const id of [null, "abo", "boss"]) { v = await visit(id, "/", w);
    const m = await v.page.evaluate(() => { const a = [...document.querySelectorAll("header nav a")].filter((x) => x.offsetParent); const logo = [...document.querySelectorAll("header .sm\\:hidden")][0].getBoundingClientRect(); return { over: document.querySelector("header nav").getBoundingClientRect().right - innerWidth, gap: a[0].getBoundingClientRect().left - logo.right, lines: Math.max(...a.map((x) => x.getBoundingClientRect().height)) }; });
    t(`en-tête à ${w} px, ${id || "visiteur"} : rien ne dépasse, une seule ligne`, m.over <= 0 && m.gap >= 0 && m.lines <= 40, m); if (SHOT && (w === 360 || w === 320)) await v.page.screenshot({ path: `${SHOT}/entete-${w}-${id || "visiteur"}.png`, clip: { x: 0, y: 0, width: w, height: 150 } }); await v.x.close(); }
  v = await visit(null, "/", 1280); t("ordinateur : en-tête habituel", (await v.nav()) === "Se connecter | Essai gratuit"); if (SHOT) await v.page.screenshot({ path: SHOT + "/ordinateur.png" }); await v.x.close();

  // Prix : 4,99 € partout, plus aucune trace de l'ancien
  for (const [id, p, n] of [[null, "/", 3], [null, "/register", 1], ["rien", "/register/checkout", 1], [null, "/cgu", 1]]) { v = await visit(id, p); const x = (await v.page.locator("body").evaluate((b) => b.textContent)).replace(/<!--.*?-->/g, "").replace(/\u00a0/g, " "); const found = (x.match(/4,99 €|€4\.99/g) || []).length;
    t(`${p} : 4,99 € (${n}), aucun ancien prix`, v.path() === p.split("?")[0] && found >= n && !/(^|[^\d,.])2 €|€2\b|2,99/.test(x), [v.path(), found, x.match(/.{20}(?:2 €|€2\b|2,99).{10}/g)]); await v.x.close(); }

  // CGU : renouvellement annuel, articles de loi en entier et visibles ; confidentialité : connexions
  v = await visit(null, "/cgu"); { const x = (await v.page.locator("main").innerText()).replace(/\s+/g, " "), law = await v.page.locator("#code-de-la-consommation").innerText(), src = fs.readFileSync(new URL("../lib/law.ts", import.meta.url), "utf8"), wanted = [...src.matchAll(/^    "(.+)",$/gm)].map((m) => m[1]);
    t("CGU : rappel avant le renouvellement annuel, texte validé", x.includes("nous t'envoyons un e-mail au plus tôt trois mois et au plus tard un mois avant la date limite pour résilier. Il indique cette date et le prix. Sans résiliation de ta part, l'abonnement est renouvelé pour un an. Si nous oublions ce rappel, tu peux mettre fin gratuitement à ton contrat à tout moment après le renouvellement ; la partie de l'année non utilisée t'est alors remboursée dans les 30 jours"), x.match(/Renouvellement de l.{300}/)?.[0]);
    t("CGU article 3 : compte par e-mail, Google, Microsoft ou Facebook", x.includes("Tu crées un compte avec une adresse e-mail valide et un mot de passe, ou avec ton compte Google, Microsoft ou Facebook."));
    t("CGU : quatre articles de loi, huit alinéas, visibles sans rien déplier", wanted.length === 8 && wanted.every((p) => law.includes(p)) && ["L215-1", "L215-2", "L215-3", "L241-3"].every((a) => law.includes("Article " + a)), [wanted.length, law.slice(0, 200)]);
    await v.page.getByRole("link", { name: /article L215-1 du Code/ }).click(); t("…le lien de l'article 4 y mène", v.page.url().endsWith("#code-de-la-consommation")); t("…lisible sur téléphone, sans débordement", (await v.page.evaluate(() => document.documentElement.scrollWidth)) <= 390); if (SHOT) await v.page.locator("#code-de-la-consommation").screenshot({ path: SHOT + "/cgu-articles.png" }); await v.x.close(); }
  v = await visit(null, "/confidentialite"); t("confidentialité : Google, Microsoft, Facebook ; ni Apple ni Gravatar", (await v.page.locator("main").innerText()).includes("Google, Microsoft, Facebook (Meta) — connexion, seulement si tu choisis leur bouton. Ils nous transmettent ton adresse e-mail et ton nom. Google et Facebook y joignent le lien de ta photo de profil, que nous n'utilisons pas.") && !/gravatar|Apple/.test(await v.page.locator("main").innerText()) && /suppression du\s+compte se demande/.test(await v.page.locator("#suppression").innerText())); await v.x.close();

  // Animation
  v = await visit(null); await v.page.getByRole("button", { name: /Bilan par e-mail/ }).click(); let t0 = Date.now(); await v.page.waitForFunction(() => { const e = [...document.querySelectorAll("p")].find((x) => x.textContent.includes("Rien d'urgent")); return e && +getComputedStyle(e.closest(".transition-all")).opacity > 0.98; }, null, { timeout: 9000 }); let d = Date.now() - t0;
  t("étape 3 : bilan entièrement affiché en moins de 4,3 s", d < 4300, d); console.log("    mesuré : " + d + " ms");
  await v.page.waitForFunction(() => document.body.innerText.toUpperCase().includes("CHOISIS TA CRYPTO"), null, { timeout: 12000 }); d = Date.now() - t0; t("passage automatique à l'étape suivante après 9 s", d > 8500 && d < 9700, d); console.log("    mesuré : " + d + " ms");
  { const ticks = []; for (const w of ["SCORE DE SANTÉ GLOBAL", "TON BILAN CRYPTO DU JOUR", "CHOISIS TA CRYPTO"]) { await v.page.waitForFunction((x) => document.body.innerText.toUpperCase().includes(x), w, { timeout: 12000 }); ticks.push(Date.now() - t0 - d); } t("tour complet des 3 étapes : 27 s", ticks[2] > 26400 && ticks[2] < 27900, ticks); console.log("    mesuré : " + ticks.join(" / ") + " ms"); }
  await v.page.getByRole("button", { name: /Ton score en direct/ }).click(); t0 = Date.now(); await v.page.waitForFunction(() => [...document.querySelectorAll("span")].some((x) => x.textContent === "77"), null, { timeout: 9000 }); d = Date.now() - t0; t("étape 2 : score atteint en moins de 2,6 s", d < 2600, d); console.log("    mesuré : " + d + " ms"); await v.x.close();
  v = await visit("abo", "/admin"); t("utilisateur simple : /admin toujours refusé", v.path() === "/login", v.path()); await v.x.close();
  dbDown = true; v = await visit("abo"); t("base indisponible : présentation affichée, sans « Admin »", await v.landing() && (await v.nav()) === "Mon espace", await v.nav()); await v.x.close(); dbDown = false;
  for (const p of ["/login", "/register"]) { v = await visit(null, p); if (SHOT) await v.page.screenshot({ path: SHOT + p + ".png", fullPage: true }); await v.page.getByRole("link", { name: /page de présentation/ }).click(); await v.page.waitForURL(B + "/"); t(p + " : le logo ramène à la présentation", await v.landing()); await v.x.close(); }
  v = await visit(null, "/login"); await v.page.getByRole("link", { name: "Découvrir MyChainScore" }).click(); await v.page.waitForURL(B + "/"); t("/login : « Découvrir MyChainScore » mène à la présentation", await v.landing()); await v.x.close();
  v = await visit(null, "/register"); t("/register : aucun autre ajout", (await v.page.getByText("Découvrir MyChainScore").count()) === 0); await v.x.close();
  t("aucune erreur JavaScript", errors.length === 0, errors.slice(0, 3));
} catch (e) { t("déroulé complet", false, String(e).slice(0, 300)); } finally { await br.close(); process.kill(-srv.pid); sb.close(); }
console.log(`\n${pass} réussis, ${fail} échoués`); process.exit(fail ? 1 : 0);
