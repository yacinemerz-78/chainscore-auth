/** robots.txt : 404 tant que SITE_INDEXABLE n'est pas « true ». Les pages privées restent en « noindex » dans tous les cas. */
import { SITE_URL, indexable } from "@/lib/site-url";

export const dynamic = "force-dynamic";
export function GET() {
  if (!indexable()) return new Response("Not found", { status: 404 });
  return new Response(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
