import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { deleteHit } from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type HitContext = { params: Promise<{ id: string; hitId: string }> };

export async function DELETE(_request: Request, { params }: HitContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id, hitId } = await params;
  const result = await deleteHit(id, hitId, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Log deleted" });
}
