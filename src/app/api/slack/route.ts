import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { readSlackSettings, saveSlackSettings } from "@/features/slack";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json(await readSlackSettings());
}

export async function PUT(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const body: unknown = await request.json().catch(() => ({}));
  const result = await saveSlackSettings(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.settings);
}
