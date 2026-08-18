import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "yt_admin";
export const INVITE_COOKIE = "yt_invite";

function secret() {
  const value = process.env.INVITE_SECRET;
  if (!value) throw new Error("INVITE_SECRET is not set");
  return new TextEncoder().encode(value);
}

export async function signAdminToken() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function isAdminRequest() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function signInviteToken(owner: boolean) {
  return new SignJWT({ role: owner ? "owner-signup" : "invite" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("20m")
    .sign(secret());
}

export async function getSignupRole() {
  const jar = await cookies();
  const invite = jar.get(INVITE_COOKIE)?.value;
  if (invite) {
    try {
      const { payload } = await jwtVerify(invite, secret());
      if (payload.role === "owner-signup") return "owner" as const;
      if (payload.role === "invite") return "member" as const;
    } catch {
      /* ignore */
    }
  }
  if (await isAdminRequest()) return "owner" as const;
  return null;
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function inviteCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 20,
  };
}
