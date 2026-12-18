import { NextResponse } from "next/server";
import { publicUser, requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json(publicUser(auth.user));
}
