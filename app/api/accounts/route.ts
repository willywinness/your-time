import { NextRequest, NextResponse } from "next/server";
import { INVITE_COOKIE, getSignupRole, isAdminRequest } from "@/lib/admin";
import { listAccounts, publicAccount, registerAccount } from "@/lib/accounts";

export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ ok: false, error: "Owner access required." }, { status: 401 });
  }
  const accounts = await listAccounts();
  return NextResponse.json({
    ok: true,
    accounts: accounts.map(publicAccount),
  });
}

export async function POST(request: NextRequest) {
  const role = await getSignupRole();
  if (!role) {
    return NextResponse.json(
      { ok: false, error: "Use an invite code or owner key first." },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as { id?: string; name?: string } | null;
  const id = body?.id?.trim() ?? "";
  const name = body?.name?.trim() ?? "";

  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid account." }, { status: 400 });
  }
  if (name.length < 1 || name.length > 40) {
    return NextResponse.json({ ok: false, error: "Enter a name." }, { status: 400 });
  }

  try {
    const account = await registerAccount({ id, name, role });
    const response = NextResponse.json({ ok: true, account: publicAccount(account) });
    response.cookies.set(INVITE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account.";
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}
