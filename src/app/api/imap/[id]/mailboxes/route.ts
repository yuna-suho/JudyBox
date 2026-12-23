import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { listMailboxes } from "@/features/email/mail/inbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await listMailboxes(id, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.mailboxes);
}
