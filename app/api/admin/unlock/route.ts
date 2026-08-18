import { NextRequest, NextResponse } from "next/server";
import { verifyAdminKey } from "@/lib/invite";
import { ADMIN_COOKIE, adminCookieOptions, signAdminToken } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = rateLimit(`admin:${ip}`, 10, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as { key?: string } | null;
  const key = body?.key?.trim() ?? "";
  if (!verifyAdminKey(key)) {
    return NextResponse.json({ ok: false, error: "Wrong owner key." }, { status: 401 });
  }

  const token = await signAdminToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  return response;
}
