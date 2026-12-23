import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import {
  createAccountMailbox,
  deleteAccountMailbox,
  listAccountMailboxes,
  renameAccountMailbox,
} from "@/features/email/mail/browse";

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
  const result = await listAccountMailboxes(id, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.mailboxes);
}

async function readBody(request: Request) {
  return request.json().catch(() => ({}));
}

export async function POST(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await createAccountMailbox(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Folder created", path: result.path });
}

export async function PATCH(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await renameAccountMailbox(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Folder renamed", path: result.path });
}

export async function DELETE(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await deleteAccountMailbox(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Folder updated" });
}
