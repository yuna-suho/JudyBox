import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import {
  deleteAccountMessages,
  listAccountMessages,
  moveAccountMessages,
  setAccountMessageFlags,
} from "@/features/email/mail/browse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const url = new URL(request.url);
  const result = await listAccountMessages(id, auth.user, {
    mailbox: url.searchParams.get("mailbox") || "",
    page: url.searchParams.get("page") || "1",
  });
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.page);
}

async function readBody(request: Request) {
  return request.json().catch(() => ({}));
}

export async function PATCH(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await setAccountMessageFlags(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Messages updated" });
}

export async function POST(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await moveAccountMessages(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Messages moved" });
}

export async function DELETE(request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await deleteAccountMessages(id, auth.user, await readBody(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Messages deleted" });
}
