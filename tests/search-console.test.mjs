// Fichier de validation Google Search Console : servi à la racine, sans connexion ni redirection.   (après next build)  node tests/search-console.test.mjs
import { spawn } from "node:child_process";
const PORT = 3991, B = `http://127.0.0.1:${PORT}`, F = "googlecaa1514841370a33.html"; let ok = 0, ko = 0;
const t = (n, c, d = "") => { c ? ok++ : ko++; console.log(`  ${c ? "✔" : "✘"} ${n}${c ? "" : "  → " + d}`); };
const srv = spawn("npx", ["next", "start", "-p", PORT], { detached: true, stdio: "ignore", env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54999", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service" } });
const get = (u) => fetch(B + u, { redirect: "manual" });
try {
  for (let i = 0; i < 60; i++) { try { await get("/" + F); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const r = await get("/" + F), body = await r.text();
  t("servi directement (200, sans redirection)", r.status === 200, r.status + " " + r.headers.get("location"));
  t("contenu exact, une seule ligne", body === "google-site-verification: " + F, JSON.stringify(body));
  t("type HTML", /^text\/html/.test(r.headers.get("content-type")), r.headers.get("content-type"));
  const a = await get("/settings"), b = await get("/admin"), c = await get("/autre.html");
  t("pages protégées : toujours renvoyées vers la connexion", [a, b, c].every((x) => x.status === 307 && /\/login/.test(x.headers.get("location"))), [a, b, c].map((x) => x.status).join());
} finally { process.kill(-srv.pid); }
console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
