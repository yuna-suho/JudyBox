import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { readMessage } from "@/features/email/mail/inbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type MessageContext = { params: Promise<{ id: string; uid: string }> };

export async function GET(request: Request, { params }: MessageContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id, uid } = await params;
  const url = new URL(request.url);
  const result = await readMessage(
    id,
    uid,
    auth.user,
    url.searchParams.get("mailbox") || "INBOX",
  );
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.message);
}
