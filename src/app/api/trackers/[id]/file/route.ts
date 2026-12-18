import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { ownsRecord } from "@/lib/access";
import { readStoredImage } from "@/lib/images";
import { findTracker } from "@/features/trackers";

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
  const tracker = await findTracker(id);
  if (!tracker || !ownsRecord(tracker.owner, auth.user)) {
    return NextResponse.json({ message: "Image not found" }, { status: 404 });
  }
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
