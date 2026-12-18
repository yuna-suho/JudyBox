import { NextResponse } from "next/server";
import { ready } from "@/lib/http";
import { hasStoredImage, readStoredImage } from "@/lib/images";
import { findTracker, recordHit, viewerFrom } from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type IdContext = { params: Promise<{ id: string }> };

function fromEmailComposer(request: Request) {
  const referer = request.headers.get("referer");
  if (!referer) {
    return false;
  }
  try {
    const path = new URL(referer).pathname.replace(/\/$/, "") || "/";
    return path === "/email";
  } catch {
    return false;
  }
}

export async function GET(request: Request, { params }: IdContext) {
  await ready();
  const { id } = await params;
  try {
    const tracker = await findTracker(id);
    if (!tracker || !hasStoredImage(tracker)) {
      return NextResponse.json({ message: "Image not found" }, { status: 404 });
    }

    if (!fromEmailComposer(request)) {
      await recordHit(
        tracker._id,
        viewerFrom(request),
        tracker.tag,
        String(tracker.owner || ""),
      );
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
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Could not load image" },
      { status: 500 },
    );
  }
}
