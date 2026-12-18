import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { createSmtpServer, listSmtpServers } from "@/features/smtp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json(await listSmtpServers());
}

export async function POST(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const body: unknown = await request.json().catch(() => ({}));
  const result = await createSmtpServer(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.server, { status: 201 });
}
