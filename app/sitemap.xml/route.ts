/** Plan du site : 404 tant que SITE_INDEXABLE n'est pas « true » (jour du domaine). */
import { SITE_URL, indexable } from "@/lib/site-url";

export const dynamic = "force-dynamic";
const PAGES = ["/", "/cgu", "/confidentialite", "/mentions-legales"];

export function GET() {
  if (!indexable()) return new Response("Not found", { status: 404 });
  const urls = PAGES.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
