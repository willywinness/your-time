import { NextRequest, NextResponse } from "next/server";
import { isAccountActive } from "@/lib/accounts";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = rateLimit(`check:${ip}`, 60, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, active: false }, { status: 400 });
  }

  return NextResponse.json({ ok: true, active: await isAccountActive(id) });
}
