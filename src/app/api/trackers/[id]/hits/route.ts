import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { deleteHits, listHits } from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: IdContext) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await listHits(id, request.nextUrl.searchParams.get("page"));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({
    hits: result.hits,
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
  });
}

export async function DELETE(_request: NextRequest, { params }: IdContext) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await deleteHits(id);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Logs deleted" });
}
