// Redirige les appels Stripe du serveur testé vers un faux Stripe local (NODE_OPTIONS=--import). Aucun appel réel possible.
import https from "node:https"; import http from "node:http"; import { syncBuiltinESMExports } from "node:module";
const real = https.request;
https.request = (o, cb) => {
  if ((o?.host ?? o?.hostname) !== "api.stripe.com") return real(o, cb);
  const req = http.request({ host: "127.0.0.1", port: +process.env.STRIPE_MOCK_PORT, path: o.path, method: o.method, headers: o.headers, agent: false }, cb);
  req.prependOnceListener("socket", (s) => s.once("connect", () => s.emit("secureConnect"))); // la bibliothèque Stripe attend la connexion sécurisée
  return req;
};
syncBuiltinESMExports();
