import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { sendEmail } from "@/features/email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const body: unknown = await request.json().catch(() => ({}));
  const result = await sendEmail(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Email sent" });
}
