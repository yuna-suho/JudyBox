import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { defaultTrackerImage, saveImage } from "@/lib/images";
import {
  createTracker,
  listTrackers,
  readTag,
  requestOrigin,
  validateTag,
} from "@/features/trackers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }
  return NextResponse.json(await listTrackers(requestOrigin(request)));
}

export async function POST(request: Request) {
  await ready();
  const auth = await requireAdmin();
  if (!auth.user) {
    return denied(auth);
  }

  const form = await request.formData();
  const tag = readTag(form.get("tag"));
  const tagError = validateTag(tag);
  if (tagError) {
    return NextResponse.json({ message: tagError }, { status: 400 });
  }

  const file = form.get("image");
  const hasFile = file instanceof File && file.size > 0;
  const saved = hasFile ? await saveImage(file) : await defaultTrackerImage();
  if ("error" in saved) {
    return NextResponse.json({ message: saved.error }, { status: 400 });
  }

  const result = await createTracker(tag, saved.image, requestOrigin(request));
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(result.tracker, { status: 201 });
}
