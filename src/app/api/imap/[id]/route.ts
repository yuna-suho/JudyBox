import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { deleteImapServer, updateImapServer } from "@/features/email/accounts/imap";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const body: unknown = await request.json().catch(() => ({}));
  const result = await updateImapServer(id, body, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.server);
}

export async function DELETE(_request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await deleteImapServer(id, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "IMAP server deleted" });
}
