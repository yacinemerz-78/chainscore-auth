// Inscription par e-mail : la vraie page du site compilé, faux Supabase local (données fictives), aucun réseau.
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon npx next build
//   LIBS=<dossier contenant node_modules/playwright-core> CHROME=<chemin> node tests/signup.test.mjs
import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const { chromium } = createRequire(path.join(process.env.LIBS, "x.js"))("playwright-core");
const SB = 54999, PORT = 3998, BASE = `http://127.0.0.1:${PORT}`, UID = "33333333-3333-4333-8333-333333333333";
const db = { profiles: [], subscriptions: [], activity_log: [] }; const broken = {}; let refuse = false, logs = "";
const sb = http.createServer((q, r) => { let raw = ""; q.on("data", (d) => raw += d).on("end", () => {
  const u = new URL(q.url, "http://x"), send = (s, b) => { r.writeHead(s, { "content-type": "application/json" }); r.end(b === undefined ? "" : JSON.stringify(b)); };
  if (u.pathname === "/auth/v1/signup") {
    const b = JSON.parse(raw);
    if (refuse) return send(400, { code: "email_address_not_authorized", error_code: "email_address_not_authorized", msg: "Email address not authorized" });
    return send(200, { id: UID, aud: "authenticated", email: b.email, app_metadata: { provider: "email" }, user_metadata: b.data, identities: [{ id: "i", provider: "email" }], created_at: new Date().toISOString() }); // « Confirm email » activé : pas de session
  }
  const table = u.pathname.replace("/rest/v1/", "");
  if (db[table] && q.method === "POST") {
    if (broken[table]) return send(400, broken[table]);
    const b = JSON.parse(raw), key = u.searchParams.get("on_conflict");
    for (const x of Array.isArray(b) ? b : [b]) if (!key || !db[table].some((y) => y[key] === x[key])) db[table].push(x);
    return send(201);
  }
  if (u.pathname.startsWith("/auth/")) return send(401, { msg: "no session" });
  send(200, []);
}); }).listen(SB);
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${SB}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service_fictive" }, detached: true });
srv.stdout.on("data", (d) => logs += d); srv.stderr.on("data", (d) => logs += d);
for (let i = 0; i < 60; i++) { try { await fetch(BASE + "/login"); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
let pass = 0, fail = 0; const t = (n, c, x) => { c ? pass++ : fail++; console.log((c ? "  ✔ " : "  ✘ ") + n + (c ? "" : "  → " + JSON.stringify(x))); };
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
const reset = () => { for (const k in db) db[k].length = 0; for (const k in broken) delete broken[k]; refuse = false; logs = ""; };
async function signup() {
  const ctx = await browser.newContext({ locale: "fr-FR" }), p = await ctx.newPage(); await p.goto(BASE + "/register");
  await p.fill("#email", "nouveau@test.dev"); await p.fill("#password", "motdepasse-fictif-1"); await p.check("#accept_terms"); await p.click('button[type="submit"]');
  await p.locator(".alert-success, .alert-error").first().waitFor({ timeout: 15000 }); await p.waitForTimeout(300);
  const out = { ok: await p.locator(".alert-success").count() > 0, text: await p.locator(".alert-success, .alert-error").first().innerText() }; await ctx.close(); return out;
}
const OK = "Un e-mail de confirmation vous a été envoyé. Vérifiez votre boîte mail.";
try {
  reset(); let r = await signup(); const s = db.subscriptions[0], days = s && (new Date(s.trial_end) - Date.now()) / 864e5;
  t("inscription normale : profil et essai de 30 jours créés", r.ok && db.profiles.length === 1 && s.status === "trialing" && days > 29.9 && days <= 30, [r, db, logs]);
  t("journal : succès annoncé, aucune erreur", /✅ Essai gratuit créé/.test(logs) && !/❌/.test(logs), logs); const seen = r.text;
  reset(); broken.subscriptions = { code: "42P10", message: "there is no unique or exclusion constraint matching the ON CONFLICT specification" }; r = await signup();
  t("essai refusé par la base : échec signalé avec son motif", /❌ Essai gratuit NON créé pour 33333333.*42P10/.test(logs), logs);
  t("…et plus aucun faux succès", !/✅ Essai gratuit créé/.test(logs), logs);
  t("…l'adresse e-mail n'est pas écrite dans l'erreur", !logs.split("\n").some((l) => l.includes("❌") && l.includes("@test.dev")));
  t("…écran inchangé pour l'inscrit", r.ok && r.text === seen && r.text === OK, r);
  reset(); broken.profiles = { code: "42501", message: "permission denied" }; r = await signup();
  t("profil refusé par la base : échec signalé, essai tout de même tenté", /❌ Profil NON créé pour 33333333.*42501/.test(logs) && db.subscriptions.length === 1 && r.ok, logs);
  reset(); db.subscriptions.push({ user_id: UID, status: "active" }); r = await signup();
  t("abonnement déjà présent : jamais écrasé", db.subscriptions.length === 1 && db.subscriptions[0].status === "active" && r.ok);
  reset(); refuse = true; r = await signup();
  t("adresse refusée par l'envoi intégré de Supabase : inscription bloquée (levé au lot de lancement)", !r.ok && db.subscriptions.length === 0, r); console.log("    message affiché : " + r.text);
} finally { await browser.close(); process.kill(-srv.pid); sb.close(); }
console.log(`\n${pass} réussis, ${fail} échoués`); process.exit(fail ? 1 : 0);
