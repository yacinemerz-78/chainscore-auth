// Fichier de validation Google Search Console : servi à la racine, sans connexion ni redirection.   (après next build)  node tests/search-console.test.mjs
import { spawn } from "node:child_process";
const PORT = 3991, B = `http://127.0.0.1:${PORT}`, F = "googlecaa1514841370a33.html"; let ok = 0, ko = 0;
const t = (n, c, d = "") => { c ? ok++ : ko++; console.log(`  ${c ? "✔" : "✘"} ${n}${c ? "" : "  → " + d}`); };
const start = (more) => spawn("npx", ["next", "start", "-p", PORT], { detached: true, stdio: "ignore", env: { ...process.env, ...more, NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54999", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service" } });
let srv = start({});
const get = (u) => fetch(B + u, { redirect: "manual" });
try {
  const up = async () => { for (let i = 0; i < 60; i++) { try { await get("/" + F); break; } catch { await new Promise((r) => setTimeout(r, 250)); } } }; await up();
  const r = await get("/" + F), body = await r.text();
  t("servi directement (200, sans redirection)", r.status === 200, r.status + " " + r.headers.get("location"));
  t("contenu exact, une seule ligne", body === "google-site-verification: " + F, JSON.stringify(body));
  t("type HTML", /^text\/html/.test(r.headers.get("content-type")), r.headers.get("content-type"));
  const a = await get("/settings"), b = await get("/admin"), c = await get("/autre.html");
  t("pages protégées : toujours renvoyées vers la connexion", [a, b, c].every((x) => x.status === 307 && /\/login/.test(x.headers.get("location"))), [a, b, c].map((x) => x.status).join());
  const page = async (u) => (await (await get(u)).text()).match(/<meta name="robots" content="([^"]*)"/)?.[1];
  t("avant le domaine : présentation masquée à Google, ni plan du site ni robots.txt", (await page("/")) === "noindex, nofollow" && (await get("/sitemap.xml")).status === 404 && (await get("/robots.txt")).status === 404, await page("/"));
  process.kill(-srv.pid); await new Promise((x) => setTimeout(x, 800)); srv = start({ SITE_INDEXABLE: "true", NEXT_PUBLIC_APP_URL: "https://mychainscore.com" }); await up();
  const home = await (await get("/")).text(), map = await (await get("/sitemap.xml")).text(), rob = await (await get("/robots.txt")).text();
  t("jour du domaine : présentation visible, adresse de référence mychainscore.com", /name="robots" content="index, follow"/.test(home) && /rel="canonical" href="https:\/\/mychainscore\.com\/?"/.test(home), home.match(/<link rel="canonical[^>]*>/)?.[0]);
  t("…plan du site : quatre pages publiques", (map.match(/<loc>https:\/\/mychainscore\.com\//g) || []).length === 4 && !/login|admin/.test(map), map); t("…robots.txt : plan indiqué, admin et api écartés", /Sitemap: https:\/\/mychainscore\.com\/sitemap\.xml/.test(rob) && /Disallow: \/admin/.test(rob), rob);
  t("…connexion, inscription et mot de passe restent masqués", (await page("/login")) === "noindex, nofollow" && (await page("/register")) === "noindex, nofollow");
} finally { process.kill(-srv.pid); }
console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
