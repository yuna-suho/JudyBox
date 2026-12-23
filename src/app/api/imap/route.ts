import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { createImapServer, listImapServers } from "@/features/email/accounts/imap";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json(await listImapServers(auth.user));
}

export async function POST(request: Request) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const body: unknown = await request.json().catch(() => ({}));
  const result = await createImapServer(body, String(auth.user._id));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.server, { status: 201 });
}
