// Tests de /api/auth/app-session sur le site compilé, avec un faux Supabase local (données fictives).
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon npx next build && node tests/app-session.test.mjs
import http from "node:http"; import { spawn } from "node:child_process";
const SB = 54999, PORT = 3999, BASE = `http://127.0.0.1:${PORT}`, APP = "https://chainscore-app.vercel.app";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);
const users = { sub: "active", trial: "trialing", none: null, boss: null, role: null };
const email = (id) => id + "@test.dev";
const user = (id) => ({ id, aud: "authenticated", email: email(id), app_metadata: { provider: "email" }, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
const jwt = (id, exp) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: id, email: email(id), exp })}.${b64("sig")}`;
const session = (id, ttl) => ({ access_token: jwt(id, now() + ttl), token_type: "bearer", expires_in: ttl, expires_at: now() + ttl, refresh_token: "r-" + id, user: user(id) });
let refreshes = 0;
const sb = http.createServer((q, r) => {
  let raw = ""; q.on("data", d => raw += d).on("end", () => {
    const u = new URL(q.url, "http://x"), send = (s, b) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(b)); };
    const one = (row) => (q.headers.accept || "").includes("vnd.pgrst.object") ? (row ? send(200, row) : send(406, { code: "PGRST116", details: "The result contains 0 rows" })) : send(200, row ? [row] : []);
    if (u.pathname === "/auth/v1/user") { try { return send(200, user(JSON.parse(Buffer.from(q.headers.authorization.split(".")[1], "base64url")).sub)); } catch { return send(401, { msg: "bad jwt" }); } }
    if (u.pathname === "/auth/v1/token") {
      const b = JSON.parse(raw || "{}");
      if (u.searchParams.get("grant_type") === "refresh_token") { refreshes++; return send(200, session(b.refresh_token.slice(2), 3600)); }
      return send(400, { error: "invalid" });
    }
    const id = (u.searchParams.get("user_id") || u.searchParams.get("id") || "").replace("eq.", "");
    if (u.pathname === "/rest/v1/subscriptions") return one(users[id] ? { status: users[id], trial_end: "2099-01-01T00:00:00Z" } : null);
    if (u.pathname === "/rest/v1/profiles") return one({ role: id === "role" ? "admin" : "user" });
    send(200, []);
  });
}).listen(SB);
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${SB}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service_fictive", ADMIN_EMAILS: email("boss") }, stdio: "ignore", detached: true });
for (let i = 0; i < 60; i++) { try { await fetch(BASE + "/login"); break; } catch { await new Promise(r => setTimeout(r, 500)); } }
let pass = 0, fail = 0; const t = (n, c, x) => { c ? pass++ : fail++; console.log((c ? "  ✔ " : "  ✘ ") + n + (c ? "" : "  → " + JSON.stringify(x))); };
const go = async (path, id, ttl = 3600) => { const r = await fetch(BASE + path, { redirect: "manual", headers: id ? { cookie: `sb-127-auth-token=base64-${b64(session(id, ttl))}` } : {} }); return { s: r.status, l: r.headers.get("location") || "", h: r.headers }; };
const R = "/api/auth/app-session", frag = (l) => new URLSearchParams(l.split("#")[1] || ""), sub = (l) => { try { return JSON.parse(Buffer.from(frag(l).get("access_token").split(".")[1], "base64url")).sub; } catch { return null; } };
try {
  let r = await go(R, "sub"); t("abonné : app ouverte avec SA session", r.l.startsWith(APP + "/#") && sub(r.l) === "sub" && +frag(r.l).get("expires_in") > 3500, r.l);
  t("sans repère admin ni jeton de renouvellement", !frag(r.l).get("admin") && !frag(r.l).get("refresh_token")); t("jamais mis en cache", /no-store/.test(r.h.get("cache-control")), r.h.get("cache-control"));
  t("essai en cours : idem", sub((await go(R, "trial")).l) === "trial");
  r = await go(R, "boss"); t("admin (liste) sans abonnement : session + lien « Retour admin »", sub(r.l) === "boss" && frag(r.l).get("admin") === "1", r.l);
  r = await go(R, "role"); t("admin (rôle en base) : idem", sub(r.l) === "role" && frag(r.l).get("admin") === "1", r.l);
  const n = refreshes; r = await go(R + "?renew=1", "sub", 300); t("jeton presque expiré : remplacé par un neuf", refreshes > n && +frag(r.l).get("expires_in") > 3500, [r.l, refreshes - n]);
  r = await go(R + "?renew=1", "sub", -60); t("jeton expiré, session encore valable : renouvelé", sub(r.l) === "sub" && +frag(r.l).get("expires_in") > 3500, r.l);
  r = await go(R + "?renew=1"); t("renouvellement sans session : retour à l'app, sans jeton", r.l === APP + "/#session=none", r.l);
  r = await go(R); t("arrivée sans session : page de connexion", r.l.endsWith("/login"), r.l);
  r = await go(R, "none"); t("sans abonnement : page d'abonnement", r.l.endsWith("/register/checkout"), r.l);
  r = await go(R + "?from=settings", "none"); t("Paramètres sans abonnement : app ouverte en consultation, avec la session", r.l.startsWith(APP + "/#") && sub(r.l) === "none", r.l);
  r = await go(R + "?checkout=success", "none"); t("retour de paiement avant enregistrement de l'abonnement : session transmise", r.l.startsWith(APP + "/?checkout=success#") && sub(r.l) === "none", r.l);
  r = await go(R + "?next=https://evil.test&redirect=https://evil.test", "sub"); t("destination imposée par l'URL ignorée", r.l.startsWith(APP + "/#"), r.l);
  r = await go("/", "sub"); t("page d'accueil, abonné connecté : présentation affichée, sans redirection", r.s === 200 && !r.l, r);
} finally { process.kill(-srv.pid); sb.close(); }
console.log(`\n${pass} réussis, ${fail} échoués`); process.exit(fail ? 1 : 0);
