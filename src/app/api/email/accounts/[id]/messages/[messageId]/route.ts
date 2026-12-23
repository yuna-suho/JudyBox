import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { readAccountMessage } from "@/features/email/mail/browse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type MessageContext = {
  params: Promise<{ id: string; messageId: string }>;
};

export async function GET(request: Request, { params }: MessageContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id, messageId } = await params;
  const url = new URL(request.url);
  const result = await readAccountMessage(
    id,
    messageId,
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
