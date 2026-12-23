import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { addBlockedIp, listBlockedIps } from "@/features/ips";
import { viewerFrom } from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json({
    ips: await listBlockedIps(auth.user),
    currentIp: viewerFrom(request).ip,
  });
}

export async function POST(request: Request) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const body: unknown = await request.json().catch(() => ({}));
  const result = await addBlockedIp(body, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.ip, { status: 201 });
}
