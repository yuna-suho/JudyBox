import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { removeStored, saveImage } from "@/lib/images";
import type { StoredImage } from "@/types";
import {
  deleteTracker,
  readTag,
  requestOrigin,
  updateTracker,
  validateTag,
} from "@/features/trackers";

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
  const form = await request.formData();
  const tag = readTag(form.get("tag"));
  const tagError = validateTag(tag);
  const file = form.get("image");
  const hasFile = file instanceof File && file.size > 0;
  let image: StoredImage | null = null;
  if (!tagError && hasFile) {
    const saved = await saveImage(file);
    if ("error" in saved) {
      return NextResponse.json({ message: saved.error }, { status: 400 });
    }
    image = saved.image;
  }
  if (tagError) {
    await removeStored(image?.storedName);
    return NextResponse.json({ message: tagError }, { status: 400 });
  }

  const result = await updateTracker(
    id,
    tag,
    image,
    requestOrigin(request),
    auth.user,
  );
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.tracker);
}

export async function DELETE(_request: Request, { params }: IdContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id } = await params;
  const result = await deleteTracker(id, auth.user);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ message: "Image deleted" });
}
