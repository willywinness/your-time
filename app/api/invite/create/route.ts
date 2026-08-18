import { NextResponse } from "next/server";
import { createInviteCode, displayInviteCode } from "@/lib/invite";
import { isAdminRequest } from "@/lib/admin";

export async function POST() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ ok: false, error: "Owner access required." }, { status: 401 });
  }

  const code = createInviteCode();
  return NextResponse.json({
    ok: true,
    code,
    display: displayInviteCode(code),
    expires: "about 14 days",
  });
}
