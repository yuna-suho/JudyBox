import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { readStoredImage } from "@/lib/images";
import { findTracker } from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const tracker = await findTracker(id);
  const image = await readStoredImage(tracker);
  if (!image) {
    return NextResponse.json({ message: "Image not found" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "no-store",
    },
  });
}
