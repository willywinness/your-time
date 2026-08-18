import { NextRequest, NextResponse } from "next/server";
import { verifyAdminKey, verifyInviteCode } from "@/lib/invite";
import { ADMIN_COOKIE, adminCookieOptions, signAdminToken } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = rateLimit(`invite:${ip}`, 20, 15 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as { code?: string; adminKey?: string } | null;
  const adminKey = body?.adminKey?.trim() ?? "";
  const code = body?.code?.trim() ?? "";
  const candidate = adminKey || code;

  if (!candidate) {
    return NextResponse.json({ ok: false, error: "Enter an invite code." }, { status: 400 });
  }

  if (verifyAdminKey(candidate)) {
    const token = await signAdminToken();
    const response = NextResponse.json({ ok: true, owner: true });
    response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
    return response;
  }

  if (!verifyInviteCode(candidate)) {
    return NextResponse.json({ ok: false, error: "That invite code isn’t valid." }, { status: 401 });
  }

  return NextResponse.json({ ok: true, owner: false });
}
