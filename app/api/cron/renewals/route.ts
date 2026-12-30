/** GET /api/cron/renewals — une fois par jour (vercel.json). Vercel envoie CRON_SECRET ; sans ce secret, rien ne part. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendRenewalNotices } from "@/lib/renewal";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET, given = Buffer.from(request.headers.get("authorization") ?? ""), wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ skipped: "stripe" });
  try {
    const done = await sendRenewalNotices();
    console.log("[renouvellement]", JSON.stringify(done));
    return NextResponse.json(done, { status: done.errors ? 500 : 200 });
  } catch (err) {
    console.error("[renouvellement]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "FAILED" }, { status: 500 });
  }
}
