// Page /auth/confirm (liens reçus par e-mail) : site compilé, faux Supabase local, données fictives.
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon npx next build
//   LIBS=<dossier contenant node_modules/playwright-core> CHROME=<chemin> node tests/confirm-link.test.mjs
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const { chromium } = createRequire(path.join(process.env.LIBS, "x.js"))("playwright-core");
const SB = 54999, PORT = 3995, B = `http://127.0.0.1:${PORT}`, APP = "https://chainscore-app.vercel.app", SHOT = process.env.SHOTS;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = () => Math.floor(Date.now() / 1000);
const user = (id) => ({ id, aud: "authenticated", email: id + "@test.dev", app_metadata: { provider: "email" }, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
const session = (id) => ({ access_token: `${b64({ alg: "HS256" })}.${b64({ sub: id, exp: now() + 3600 })}.${b64("s")}`, token_type: "bearer", expires_in: 3600, expires_at: now() + 3600, refresh_token: "r-" + id, user: user(id) });
let links = {}, verifies = [], down = false, slow = 0, passwords = [], activity = [], logs = "";
const sb = http.createServer((q, r) => { let raw = ""; q.on("data", (d) => raw += d).on("end", async () => {
  const u = new URL(q.url, "http://x"), s = (c, b) => { r.writeHead(c, { "content-type": "application/json" }); r.end(b === undefined ? "" : JSON.stringify(b)); };
  const who = () => { try { return JSON.parse(Buffer.from(q.headers.authorization.split(".")[1], "base64url")).sub; } catch { return null; } };
  if (u.pathname === "/auth/v1/verify") { const b = JSON.parse(raw); verifies.push(b); if (slow) await new Promise((x) => setTimeout(x, slow)); if (down) return s(503, { msg: "down" });
    const l = links[b.token_hash]; if (!l || l.used || l.type !== b.type) return s(403, { code: "otp_expired", error_code: "otp_expired", msg: "Email link is invalid or has expired" }); l.used = true; return s(200, session(l.id)); }
  if (u.pathname === "/auth/v1/user" && q.method === "PUT") { passwords.push([who(), JSON.parse(raw).password]); return s(200, user(who())); }
  if (u.pathname === "/auth/v1/user") return who() ? s(200, user(who())) : s(401, {});
  if (u.pathname === "/auth/v1/logout") return s(204);
  if (u.pathname.endsWith("/activity_log")) { activity.push(JSON.parse(raw)); return s(201); }
  const id = (u.searchParams.get("user_id") || u.searchParams.get("id") || "").slice(3), one = (x) => (q.headers.accept || "").includes("vnd.pgrst.object") ? (x ? s(200, x) : s(406, { code: "PGRST116" })) : s(200, x ? [x] : []);
  if (u.pathname.endsWith("/subscriptions")) return one(["nouveau", "autre"].includes(id) ? { status: "trialing", trial_end: "2099-01-01T00:00:00Z" } : null);
  if (u.pathname.endsWith("/profiles")) return one({ role: "user", email: id + "@test.dev" }); s(200, []); }); }).listen(SB);
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${SB}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service_fictive", ADMIN_EMAILS: "boss@test.dev" }, detached: true });
srv.stdout.on("data", (d) => logs += d); srv.stderr.on("data", (d) => logs += d);
for (let i = 0; i < 60; i++) { try { await fetch(B + "/login"); break; } catch { await new Promise((x) => setTimeout(x, 500)); } }
let pass = 0, fail = 0; const errors = []; const t = (n, c, x) => { c ? pass++ : fail++; console.log((c ? "  ✔ " : "  ✘ ") + n + (c ? "" : "  → " + JSON.stringify(x))); };
const br = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox", "--proxy-server=http://127.0.0.1:1"] });
const reset = () => { verifies = []; activity = []; passwords = []; down = false; slow = 0; links = { "pkce_inscription-0001": { id: "nouveau", type: "email" }, "pkce_motdepasse-0001": { id: "nouveau", type: "recovery" }, "pkce_admin-0000001": { id: "boss", type: "email" }, "pkce_sansessai-0001": { id: "rien", type: "email" } }; };
const url = (h, k = "email") => `${B}/auth/confirm?token_hash=${h}&type=${k}`;
async function open(u, login) { const x = await br.newContext({ locale: "fr-FR", viewport: { width: 390, height: 844 } }); await x.route(APP + "/**", (r) => r.fulfill({ contentType: "text/html", body: "APP" }));
  // Le navigateur de test est coupé du réseau : la redirection vers l'app est rejouée dans la page, pour rester interceptable
  await x.route(B + "/api/auth/app-session", async (r) => { const a = await r.fetch({ maxRedirects: 0 }); await r.fulfill({ contentType: "text/html", body: "<script>location.replace(" + JSON.stringify(a.headers().location) + ")</script>" }); });
  if (login) await x.addCookies([{ name: "sb-127-auth-token", value: "base64-" + b64(session(login)), url: B }]);
  const p = await x.newPage(); p.on("pageerror", (e) => errors.push(String(e))); await p.goto(u); return { x, p, btn: p.locator("main .card button"), body: () => p.locator("main").innerText(), sub: () => { try { return JSON.parse(Buffer.from(new URLSearchParams(new URL(p.url()).hash.slice(1)).get("access_token").split(".")[1], "base64url")).sub; } catch { return null; } } }; }
const H = "pkce_inscription-0001", M = "pkce_motdepasse-0001"; let v;
try {
  reset(); for (const m of ["GET", "HEAD", "GET"]) await fetch(url(H), { method: m });
  t("messagerie qui ouvre le lien 3 fois : rien n'est consommé", verifies.length === 0 && !links[H].used);
  v = await open(url(H)); t("page affichée : titre et bouton, toujours rien de consommé", /Confirmez votre adresse/.test(await v.body()) && (await v.btn.innerText()) === "Confirmer mon adresse" && verifies.length === 0, await v.body());
  t("l'adresse de la page n'est transmise à aucun autre site", (await v.p.locator('meta[name="referrer"]').getAttribute("content")) === "no-referrer"); if (SHOT) await v.p.waitForTimeout(900), await v.p.screenshot({ path: SHOT + "/confirm-inscription.png" });
  await v.btn.click(); await v.p.waitForURL(APP + "/**").catch(() => {}); t("clic, navigateur jamais utilisé : compte validé, app ouverte avec SA session", v.sub() === "nouveau" && verifies.length === 1, v.p.url()); t("validation inscrite au journal", activity.some((a) => a.metadata?.method === "email_confirmation" && a.user_id === "nouveau")); await v.x.close();
  v = await open(url(H)); await v.btn.click(); await v.p.getByRole("heading", { name: "Ce lien n'est plus valable" }).waitFor(); t("lien déjà utilisé : explication, connexion et réinscription proposées", (await v.p.locator('main a[href="/login"]').count()) === 1 && (await v.p.locator('main a[href="/register"]').count()) === 1); if (SHOT) await v.p.waitForTimeout(900), await v.p.screenshot({ path: SHOT + "/confirm-expire.png" }); await v.x.close();
  reset(); slow = 500; v = await open(url(H)); await v.btn.evaluate((b) => { b.click(); b.click(); }); await v.p.waitForTimeout(100); t("bouton inactif pendant la validation", await v.btn.isDisabled()); await v.p.waitForURL(APP + "/**").catch(() => {}); t("double appui : arrivée normale, sans message d'erreur", v.sub() === "nouveau", v.p.url()); await v.x.close();
  reset(); down = true; v = await open(url(H)); await v.btn.click(); await v.p.locator(".alert-error").waitFor({ timeout: 40000 }); t("service indisponible : message, bouton toujours utilisable", await v.btn.isEnabled()); down = false; await v.btn.click(); await v.p.waitForURL(APP + "/**").catch(() => {}); t("…nouvel essai réussi avec le même lien", v.sub() === "nouveau", v.p.url()); await v.x.close();
  reset(); v = await open(url("pkce_admin-0000001")); await v.btn.click(); await v.p.waitForURL("**/admin").catch(() => {}); t("administrateur : mène à l'admin", new URL(v.p.url()).pathname === "/admin", v.p.url()); await v.x.close();
  v = await open(url("pkce_sansessai-0001")); await v.btn.click(); await v.p.waitForURL("**/register/checkout").catch(() => {}); t("compte sans essai : mène à la page d'essai", new URL(v.p.url()).pathname === "/register/checkout", v.p.url()); await v.x.close();
  reset(); v = await open(url(H), "autre"); await v.btn.click(); await v.p.waitForURL(APP + "/**").catch(() => {}); t("un autre compte était connecté : c'est bien le nouveau qui s'ouvre", v.sub() === "nouveau", v.sub()); await v.x.close();

  reset(); v = await open(url(M, "recovery")); t("mot de passe oublié : textes adaptés, rien de consommé", /Nouveau mot de passe/.test(await v.body()) && (await v.btn.innerText()) === "Choisir un nouveau mot de passe" && verifies.length === 0); if (SHOT) await v.p.waitForTimeout(900), await v.p.screenshot({ path: SHOT + "/confirm-motdepasse.png" });
  await v.btn.click(); await v.p.waitForURL("**/reset-password"); await v.p.fill("#new-password", "nouveau-mdp-1"); await v.p.fill("#confirm-password", "nouveau-mdp-1"); await v.p.locator('button[type="submit"]').click(); await v.p.waitForURL("**/login?reset=ok"); t("…nouveau mot de passe enregistré pour le bon compte", passwords.length === 1 && passwords[0].join() === "nouveau,nouveau-mdp-1", passwords); await v.x.close();
  v = await open(url(M, "recovery")); await v.btn.click(); await v.p.getByRole("heading", { name: "Ce lien n'est plus valable" }).waitFor(); t("…lien réutilisé : renvoi vers « Mot de passe oublié ? », pas vers l'inscription", /Mot de passe oublié/.test(await v.body()) && (await v.p.locator('main a[href="/register"]').count()) === 0); await v.x.close();
  reset(); v = await open(url(M, "email")); await v.btn.click(); await v.p.getByRole("heading", { name: "Ce lien n'est plus valable" }).waitFor(); t("lien de mot de passe présenté comme une inscription : refusé", !links[M].used); await v.x.close();
  for (const [n, u] of [["sans jeton", B + "/auth/confirm"], ["jeton en double", B + "/auth/confirm?token_hash=a&token_hash=b"]]) { v = await open(u); t(n + " : message clair, pas de bouton", (await v.btn.count()) === 0 && /plus valable/.test(await v.body())); await v.x.close(); }
  verifies = []; v = await open(B + "/auth/confirm?type=email&token_hash=" + encodeURIComponent('"><img src=x onerror=alert(1)>') + "&redirect=https://evil.test&next=//evil.test"); await v.btn.click(); await v.p.getByRole("heading", { name: "Ce lien n'est plus valable" }).waitFor(); t("lien trafiqué : refusé sans appel à Supabase, aucune sortie du site", verifies.length === 0 && v.p.url().startsWith(B)); await v.x.close();
  t("ni jeton ni adresse dans les journaux d'erreur", !logs.split("\n").some((l) => l.includes("lien ") && /pkce_|@test/.test(l)));
  let r = await fetch(B + "/auth/callback", { redirect: "manual" }); t("ancien lien d'inscription : toujours pris en charge", r.headers.get("location").endsWith("/login?error=no_code")); r = await fetch(B + "/auth/reset", { redirect: "manual" }); t("ancien lien de mot de passe : toujours pris en charge", r.headers.get("location").endsWith("/login?error=reset_failed"));
  for (const [f, k] of [["confirmation", "email"], ["recovery", "recovery"]]) { const h = fs.readFileSync(new URL(`../supabase/templates/${f}.html`, import.meta.url), "utf8"); t(`modèle ${f}.html : bon lien, aucun lien à usage direct`, h.includes(`/auth/confirm?token_hash={{ .TokenHash }}&amp;type=${k}"`) && !/ConfirmationURL/.test(h) && (h.match(/href=/g) || []).length === 1);
    if (SHOT) { v = await open("about:blank"); await v.p.setContent(h.replace(/\{\{ if \$en \}\}.*?\{\{ else \}\}/g, "").replace(/\{\{.*?\}\}/g, "")); await v.p.screenshot({ path: `${SHOT}/mail-${f}.png` }); await v.x.close(); } }
  t("aucune erreur JavaScript", errors.length === 0, errors.slice(0, 3));
} catch (e) { t("déroulé complet", false, String(e).slice(0, 400)); } finally { await br.close(); process.kill(-srv.pid); sb.close(); }
console.log(`\n${pass} réussis, ${fail} échoués`); process.exit(fail ? 1 : 0);
