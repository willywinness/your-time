import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { adminKeyConfigured } from "@/lib/invite";

export async function GET() {
  return NextResponse.json({
    configured: adminKeyConfigured(),
    owner: await isAdminRequest(),
  });
}
