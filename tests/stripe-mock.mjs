// Redirige les appels Stripe et Resend du serveur testé vers un faux service local (NODE_OPTIONS=--import). Aucun appel réel possible.
import https from "node:https"; import http from "node:http"; import { syncBuiltinESMExports } from "node:module";
const real = https.request;
https.request = (o, cb) => {
  if ((o?.host ?? o?.hostname) !== "api.stripe.com") return real(o, cb);
  const req = http.request({ host: "127.0.0.1", port: +process.env.STRIPE_MOCK_PORT, path: o.path, method: o.method, headers: o.headers, agent: false }, cb);
  req.prependOnceListener("socket", (s) => s.once("connect", () => s.emit("secureConnect"))); // la bibliothèque Stripe attend la connexion sécurisée
  return req;
};
syncBuiltinESMExports();
const realFetch = globalThis.fetch; // e-mails (Resend) : même faux service, jamais d'envoi réel
globalThis.fetch = (u, o) => String(u?.url ?? u).startsWith("https://gravatar.com/") ? realFetch(`http://127.0.0.1:${process.env.STRIPE_MOCK_PORT}/gravatar?u=${encodeURIComponent(String(u))}`, { cache: "no-store", signal: o?.signal }) : String(u?.url ?? u).startsWith("https://api.resend.com/") ? realFetch(`http://127.0.0.1:${process.env.STRIPE_MOCK_PORT}/resend`, { method: "POST", body: o.body }) : realFetch(u, o);
